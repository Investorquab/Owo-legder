// Fetches a memo transaction from Solana on the server and checks it against the report.
import "server-only";
import { SolanaRpc } from "@owo/sources";
import { isTxSignature, type MemoState, type MemoTx, readMemo } from "./memo";

const cache = new Map<string, MemoTx | null>();

export async function checkMemo(rm: unknown, main: string, hash: string): Promise<MemoState> {
  if (!isTxSignature(rm)) return { state: "none" };
  const url = process.env.SOLANA_RPC_URL;
  if (!url) return { state: "unchecked", sig: rm };
  try {
    let tx = cache.get(rm);
    if (tx === undefined) {
      tx = (await new SolanaRpc(url).transaction(rm)) as unknown as MemoTx | null;
      if (tx) {
        // Bounded: a link can name any transaction, so the cache must not grow without end.
        if (cache.size >= 500) cache.delete(cache.keys().next().value as string);
        cache.set(rm, tx);
      }
    }
    return readMemo(rm, tx ?? null, main, hash);
  } catch {
    return { state: "unchecked", sig: rm };
  }
}
