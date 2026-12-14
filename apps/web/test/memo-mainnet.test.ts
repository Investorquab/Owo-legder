// The memo check against a real Solana mainnet Memo transaction, recorded with getTransaction
// (jsonParsed) on 14 Dec 2026. The other memo tests use hand-written transactions; this one pins
// the parser to the shape mainnet actually returns.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MEMO_PROGRAM, type MemoTx, memoText, readMemo } from "../lib/memo";

const recorded = JSON.parse(
  readFileSync(join(import.meta.dirname, "fixtures", "memo-mainnet.json"), "utf8"),
) as {
  signature: string;
  transaction: MemoTx;
};
const sig = recorded.signature;
const tx = recorded.transaction;
const keys = tx.transaction.message.accountKeys.map((k) =>
  typeof k === "string" ? { pubkey: k, signer: false } : k,
);
const signer = keys.find((k) => k.signer)?.pubkey as string;
const other = keys.find((k) => !k.signer)?.pubkey as string;
const hash = "c".repeat(64);

/** The same transaction with its memo text replaced, as if the signer had written ours. */
function withMemo(text: string): MemoTx {
  const copy = structuredClone(tx);
  for (const i of copy.transaction.message.instructions)
    if (i.programId === MEMO_PROGRAM || i.program === "spl-memo") i.parsed = text;
  return copy;
}

describe("memo check on a real mainnet transaction", () => {
  it("finds the Memo instruction the way mainnet reports it", () => {
    const memo = tx.transaction.message.instructions.find((i) => i.program === "spl-memo");
    expect(memo?.programId).toBe(MEMO_PROGRAM);
    expect(typeof memo?.parsed).toBe("string");
  });

  it("calls someone else's memo wrong, whoever is named as main", () => {
    expect(readMemo(sig, tx, signer, hash).state).toBe("wrong");
    expect(readMemo(sig, tx, other, hash).state).toBe("wrong");
  });

  it("matches only when the signer wrote this report's fingerprint", () => {
    const ours = withMemo(memoText(hash));
    expect(readMemo(sig, ours, signer, hash)).toEqual({ state: "match", sig, blockTime: tx.blockTime });
    // An account in the transaction that did not sign it cannot be the report's main wallet.
    expect(readMemo(sig, ours, other, hash).state).toBe("wrong");
  });

  it("reads an older fingerprint from the signer as changed", () => {
    expect(readMemo(sig, withMemo(memoText("d".repeat(64))), signer, hash).state).toBe("changed");
  });

  it("calls a failed transaction wrong even with the right memo", () => {
    const failed = { ...withMemo(memoText(hash)), meta: { err: { InstructionError: [0, "Custom"] } } };
    expect(readMemo(sig, failed, signer, hash).state).toBe("wrong");
  });
});
