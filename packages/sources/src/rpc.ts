import { D, SOL_MINT, type TransferEvent } from "@owo/core";
import { defaultRetry, type Fetch, postJson, type RetryOptions } from "./http";

interface RpcResponse<T> {
  result?: T;
  error?: { code: number; message: string };
}

export interface SignatureInfo {
  signature: string;
  blockTime: number | null;
  err: unknown;
}

interface ParsedInstruction {
  program?: string;
  programId?: string;
  parsed?: { type?: string; info?: Record<string, unknown> };
}

export interface ParsedTransaction {
  blockTime: number | null;
  meta: { err: unknown; innerInstructions?: Array<{ instructions: ParsedInstruction[] }> } | null;
  transaction: { signatures: string[]; message: { instructions: ParsedInstruction[] } };
}

export class RpcError extends Error {}

export class SolanaRpc {
  private readonly fetchFn: Fetch;
  private readonly retry: RetryOptions;
  calls = 0;

  constructor(
    private readonly url: string,
    opts: { fetch?: Fetch; retry?: RetryOptions } = {},
  ) {
    this.fetchFn = opts.fetch ?? ((u, i) => fetch(u, i));
    this.retry = opts.retry ?? defaultRetry;
  }

  async call<T>(method: string, params: unknown[]): Promise<T> {
    this.calls++;
    const res = await postJson<RpcResponse<T>>(
      this.fetchFn,
      this.url,
      { jsonrpc: "2.0", id: this.calls, method, params },
      this.retry,
    );
    if (res.error) throw new RpcError(`${method}: ${res.error.message}`);
    return res.result as T;
  }

  /** Signatures of successful transactions touching `address` between two unix times, newest first. */
  async signatures(address: string, fromSec: number, toSec: number): Promise<SignatureInfo[]> {
    return (await this.signaturesUpTo(address, fromSec, toSec, Number.POSITIVE_INFINITY)).list;
  }

  /**
   * Like `signatures`, but stops once `limit` signatures in the window are found. `complete` is
   * false when the window held more than that, so the caller can say it read only part.
   */
  async signaturesUpTo(
    address: string,
    fromSec: number,
    toSec: number,
    limit: number,
  ): Promise<{ list: SignatureInfo[]; complete: boolean }> {
    const out: SignatureInfo[] = [];
    let before: string | undefined;
    for (;;) {
      if (out.length > limit) return { list: out.slice(0, limit), complete: false };
      const page = await this.call<SignatureInfo[]>("getSignaturesForAddress", [
        address,
        { limit: 1000, ...(before ? { before } : {}) },
      ]);
      if (page.length === 0) break;
      for (const s of page) {
        if (s.err || s.blockTime === null) continue;
        if (s.blockTime >= fromSec && s.blockTime < toSec) out.push(s);
      }
      const last = page[page.length - 1] as SignatureInfo;
      if (last.blockTime !== null && last.blockTime < fromSec) break;
      before = last.signature;
    }
    if (out.length > limit) return { list: out.slice(0, limit), complete: false };
    return { list: out, complete: true };
  }

  async transaction(signature: string): Promise<ParsedTransaction | null> {
    return this.call<ParsedTransaction | null>("getTransaction", [
      signature,
      { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" },
    ]);
  }
}

/**
 * Plain SOL transfers to or from `wallet` in one transaction: system program `transfer`
 * instructions, top level and inner. CoinGecko also returns native SOL; the normaliser keeps one copy per transaction.
 */
export function solTransfers(wallet: string, tx: ParsedTransaction): TransferEvent[] {
  if (!tx.meta || tx.meta.err || tx.blockTime === null) return [];
  const sig = tx.transaction.signatures[0] as string;
  const all = [
    ...tx.transaction.message.instructions,
    ...(tx.meta.innerInstructions ?? []).flatMap((i) => i.instructions),
  ];
  // Wrapping SOL sends it to the wallet's own token account; that is not a transfer to anyone.
  if (all.some((ix) => ix.parsed?.type === "syncNative")) return [];
  const out: TransferEvent[] = [];
  all.forEach((ix, n) => {
    if (ix.program !== "system" || ix.parsed?.type !== "transfer") return;
    const info = ix.parsed.info ?? {};
    const source = String(info.source ?? "");
    const destination = String(info.destination ?? "");
    const lamports = D(String(info.lamports ?? "0"));
    if (lamports.lte(0) || source === destination) return;
    if (source !== wallet && destination !== wallet) return;
    const direction = source === wallet ? "out" : "in";
    out.push({
      kind: "transfer",
      id: `${sig}:sol:${n}`,
      wallet,
      time: tx.blockTime as number,
      sig,
      direction,
      counterparty: direction === "out" ? destination : source,
      leg: {
        mint: SOL_MINT,
        symbol: "SOL",
        amount: lamports.div(1e9),
        usd: null,
        price: { kind: "missing" },
      },
    });
  });
  return out;
}
