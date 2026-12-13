import type { ChainEvent, GroupWallet, SwapEvent, TransferEvent } from "@owo/core";
import type { CgTrade, CgTransfer, CoinGecko } from "./coingecko";
import { learnTokens, type TokenBook, walletEvents } from "./normalize";
import { fillSwapPrices } from "./pricing";
import { type SolanaRpc, solTransfers } from "./rpc";

export interface RawWallet {
  address: string;
  trades: CgTrade[];
  transfers: CgTransfer[];
  sol: TransferEvent[];
  /** False when the wallet had more SOL moves than one report reads; the newest were read. */
  solComplete: boolean;
}

export interface FetchProgress {
  wallet: string;
  step: "trades" | "transfers" | "sol" | "prices";
}

export interface FetchOptions {
  network?: string;
  /** Start of history to read: earlier than the tax year, so older purchases give their cost. */
  fromMs: number;
  toMs: number;
  /** Read SOL moves from RPC. Off by default for wallets with very long histories. */
  readSol?: boolean;
  /** Most transactions read from RPC for SOL moves, newest first. Each costs one RPC call. */
  maxSolTx?: number;
  onProgress?: (p: FetchProgress) => void;
}

/** Reads one wallet's raw history from CoinGecko, and its SOL moves from Solana RPC. */
export async function fetchWallet(
  cg: CoinGecko,
  rpc: SolanaRpc | null,
  address: string,
  opts: FetchOptions,
): Promise<RawWallet> {
  const network = opts.network ?? "solana";
  opts.onProgress?.({ wallet: address, step: "trades" });
  const trades = await cg.walletTrades(network, address, opts.fromMs, opts.toMs);
  opts.onProgress?.({ wallet: address, step: "transfers" });
  const transfers = await cg.walletTransfers(network, address, opts.fromMs, opts.toMs);
  const sol: TransferEvent[] = [];
  let solComplete = true;
  if (rpc && opts.readSol !== false) {
    opts.onProgress?.({ wallet: address, step: "sol" });
    const maxTx = opts.maxSolTx ?? 500;
    const tradeSigs = new Set(trades.map((t) => t.attributes.tx_hash));
    const found = await rpc.signaturesUpTo(
      address,
      Math.floor(opts.fromMs / 1000),
      Math.floor(opts.toMs / 1000),
      maxTx + tradeSigs.size,
    );
    const others = found.list.filter((s) => !tradeSigs.has(s.signature));
    solComplete = found.complete && others.length <= maxTx;
    for (const s of others.slice(0, maxTx)) {
      const tx = await rpc.transaction(s.signature);
      if (tx) sol.push(...solTransfers(address, tx));
    }
  }
  return { address, trades, transfers, sol, solComplete };
}

/**
 * Turns raw wallet histories into priced events: token names from CoinGecko, every swap leg
 * without a usable trade price filled from its pool's minute candle.
 */
export async function eventsFor(
  cg: CoinGecko,
  raw: RawWallet[],
  network = "solana",
  book: TokenBook = new Map(),
): Promise<ChainEvent[]> {
  for (const w of raw) learnTokens(w.transfers, book);
  const mints = new Set<string>();
  for (const w of raw) {
    for (const t of w.trades) {
      mints.add(t.attributes.from_token_address);
      mints.add(t.attributes.to_token_address);
    }
  }
  const unknown = [...mints].filter((m) => !book.has(m));
  if (unknown.length > 0) {
    for (const t of await cg.tokens(network, unknown)) {
      book.set(t.attributes.address, { symbol: t.attributes.symbol ?? "", decimals: t.attributes.decimals });
    }
  }
  const events: ChainEvent[] = [];
  const group = new Set(raw.map((w) => w.address));
  for (const w of raw) {
    const evs = walletEvents(w.address, w.trades, w.transfers, w.sol, book, group);
    const swaps = await fillSwapPrices(
      cg,
      network,
      evs.filter((e): e is SwapEvent => e.kind === "swap"),
    );
    events.push(...swaps, ...evs.filter((e) => e.kind !== "swap"));
  }
  return events;
}

/** Wallets to suggest: addresses outside the group that the group sends to or receives from often. */
export function suggestWallets(
  wallets: GroupWallet[],
  events: ChainEvent[],
  minCount = 3,
): Array<{ address: string; count: number }> {
  const inGroup = new Set(wallets.map((w) => w.address));
  const counts = new Map<string, number>();
  for (const e of events) {
    if (e.kind !== "transfer" || inGroup.has(e.counterparty)) continue;
    counts.set(e.counterparty, (counts.get(e.counterparty) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= minCount)
    .map(([address, count]) => ({ address, count }))
    .sort((a, b) => b.count - a.count);
}
