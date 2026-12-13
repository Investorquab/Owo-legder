// Live data for a wallet group. Runs on the server only: the CoinGecko key never reaches the browser.
import "server-only";
import type { ChainEvent } from "@owo/core";
import {
  CoinGecko,
  checkTradePrices,
  eventsFor,
  fetchWallet,
  type RawWallet,
  SolanaRpc,
  TooMuchHistory,
} from "@owo/sources";
import { walletBudget } from "./budget";
import { historyFromMs } from "./history";

export type LiveError = "not-configured" | "limit" | "too-large" | "failed";

export class LiveUnavailable extends Error {
  constructor(readonly reason: LiveError) {
    super(reason);
  }
}

interface Clients {
  cg: CoinGecko;
  rpc: SolanaRpc | null;
}

function clients(): Clients | null {
  const key = process.env.CG_KEY;
  if (!key) return null;
  const plan = process.env.CG_PLAN === "demo" ? "demo" : "pro";
  const rpcUrl = process.env.SOLANA_RPC_URL;
  return { cg: new CoinGecko({ apiKey: key, plan }), rpc: rpcUrl ? new SolanaRpc(rpcUrl) : null };
}

export function liveConfigured(): boolean {
  return Boolean(process.env.CG_KEY);
}

const HOUR = 3_600_000;
const cache = new Map<string, { at: number; raw: RawWallet }>();
const MAX_CACHE = 200;
const reads = new Map<string, { at: number; read: LiveRead }>();

async function wallet(c: Clients, address: string, fromMs: number, toMs: number): Promise<RawWallet> {
  const hit = cache.get(address);
  if (hit && cached(address)) return hit.raw;
  // CoinGecko's transfers carry native SOL, so reading every transaction from RPC as well is
  // opt-in: on a public RPC most getTransaction calls are refused (429) and a report never ends.
  const raw = await fetchWallet(c.cg, c.rpc, address, {
    fromMs,
    toMs,
    readSol: process.env.OWO_SOL_FROM === "rpc",
  });
  if (cache.size >= MAX_CACHE) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) cache.delete(oldest[0]);
  }
  cache.set(address, { at: Date.now(), raw });
  return raw;
}

const cached = (address: string) => {
  const hit = cache.get(address);
  return hit !== undefined && Date.now() - hit.at < 3 * HOUR;
};

export interface LiveRead {
  events: ChainEvent[];
  /** Wallets whose SOL moves were read only in part, newest first. */
  partialSol: string[];
}

/**
 * Reads every wallet's history from OWO_HISTORY_FROM (default 1 Mar 2026, where CoinGecko's
 * wallet history starts), so purchases before the tax year give their cost.
 * `visitor` identifies who asked, for the wallet budget; wallets already read are free.
 */
export async function liveEvents(addresses: string[], visitor: string | null): Promise<LiveRead> {
  const c = clients();
  if (!c) throw new LiveUnavailable("not-configured");
  // null: the fixed sample group, two known wallets read at most once per cache period.
  if (visitor !== null && !walletBudget.take(visitor, addresses.filter((a) => !cached(a)).length)) {
    throw new LiveUnavailable("limit");
  }
  const fromMs = historyFromMs();
  const toMs = Date.now();
  // A group read in the last three hours is served whole: prices, names and checks included.
  const key = [...addresses].sort().join(",");
  const hit = reads.get(key);
  if (hit && Date.now() - hit.at < 3 * HOUR) return hit.read;
  try {
    const raws: RawWallet[] = [];
    for (const a of addresses) raws.push(await wallet(c, a, fromMs, toMs));
    const events = await checkTradePrices(c.cg, "solana", await eventsFor(c.cg, raws));
    const read = { events, partialSol: raws.filter((r) => !r.solComplete).map((r) => r.address) };
    if (reads.size >= MAX_CACHE) reads.delete(reads.keys().next().value as string);
    reads.set(key, { at: Date.now(), read });
    return read;
  } catch (e) {
    if (e instanceof TooMuchHistory) throw new LiveUnavailable("too-large");
    const status = (e as { status?: number }).status;
    // Type and status only, never the message: an error can carry a request URL.
    console.error(`live read failed: ${e instanceof Error ? e.name : typeof e} ${status ?? ""}`.trim());
    throw new LiveUnavailable(status === 429 ? "limit" : "failed");
  }
}
