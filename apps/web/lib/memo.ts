// The report fingerprint written on Solana with the Memo program, and the check that reads it back.
export const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

export function memoText(hash: string): string {
  return `Owo Ledger report ${hash}`;
}

/** The parts of a jsonParsed getTransaction result that the check reads. */
export interface MemoTx {
  slot?: number;
  blockTime?: number | null;
  meta: { err: unknown } | null;
  transaction: {
    message: {
      accountKeys: Array<string | { pubkey: string; signer?: boolean }>;
      instructions: Array<{ program?: string; programId?: string; parsed?: unknown }>;
    };
  };
}

export type MemoState =
  | { state: "none" }
  | { state: "unchecked"; sig: string }
  | { state: "missing"; sig: string }
  | { state: "match"; sig: string; blockTime: number | null }
  | { state: "changed"; sig: string; blockTime: number | null }
  | { state: "wrong"; sig: string };

const SIG = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;

export function isTxSignature(v: unknown): v is string {
  return typeof v === "string" && SIG.test(v);
}

/**
 * Reads a transaction for a memo from `main`. A match means: the transaction succeeded, `main`
 * signed it, and one Memo instruction holds this report's fingerprint. A memo from `main` with
 * another fingerprint means the report has changed since it was written.
 */
export function readMemo(sig: string, tx: MemoTx | null, main: string, hash: string): MemoState {
  if (!tx) return { state: "missing", sig };
  if (tx.meta?.err) return { state: "wrong", sig };
  const keys = tx.transaction.message.accountKeys.map((k) =>
    typeof k === "string" ? { pubkey: k, signer: false } : { pubkey: k.pubkey, signer: Boolean(k.signer) },
  );
  if (!keys.some((k) => k.pubkey === main && k.signer)) return { state: "wrong", sig };
  const memos = tx.transaction.message.instructions
    .filter((i) => i.programId === MEMO_PROGRAM || i.program === "spl-memo")
    .map((i) => (typeof i.parsed === "string" ? i.parsed : ""));
  const blockTime = tx.blockTime ?? null;
  if (memos.includes(memoText(hash))) return { state: "match", sig, blockTime };
  if (memos.some((m) => /^Owo Ledger report [0-9a-f]{64}$/.test(m)))
    return { state: "changed", sig, blockTime };
  return { state: "wrong", sig };
}

export function explorerUrl(sig: string): string {
  return `https://explorer.solana.com/tx/${sig}`;
}
