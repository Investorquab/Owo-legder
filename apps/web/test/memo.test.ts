import { describe, expect, it } from "vitest";
import { isTxSignature, MEMO_PROGRAM, type MemoTx, memoText, readMemo } from "../lib/memo";

const MAIN = "ExampLeMainWa11et7Hq2Vd9Kc4Lr8Ty1Pn6Bz3XsFgH5";
const HASH = "a".repeat(64);
const SIG = "5".repeat(88);

function tx(over: { memo?: string; signer?: string; err?: unknown; program?: string }): MemoTx {
  return {
    blockTime: 1_797_000_000,
    meta: { err: over.err ?? null },
    transaction: {
      message: {
        accountKeys: [
          { pubkey: over.signer ?? MAIN, signer: true },
          { pubkey: MEMO_PROGRAM, signer: false },
        ],
        instructions: [
          {
            program: over.program ?? "spl-memo",
            programId: MEMO_PROGRAM,
            parsed: over.memo ?? memoText(HASH),
          },
        ],
      },
    },
  };
}

describe("memo check", () => {
  it("matches a memo with this fingerprint signed by the main wallet", () => {
    expect(readMemo(SIG, tx({}), MAIN, HASH).state).toBe("match");
  });
  it("says changed for an earlier fingerprint from the same wallet", () => {
    expect(readMemo(SIG, tx({ memo: memoText("b".repeat(64)) }), MAIN, HASH).state).toBe("changed");
  });
  it("refuses a memo signed by another wallet", () => {
    expect(
      readMemo(SIG, tx({ signer: "Someone1111111111111111111111111111111111111" }), MAIN, HASH).state,
    ).toBe("wrong");
  });
  it("refuses a failed transaction and reports a missing one", () => {
    expect(readMemo(SIG, tx({ err: { InstructionError: [0, "x"] } }), MAIN, HASH).state).toBe("wrong");
    expect(readMemo(SIG, null, MAIN, HASH).state).toBe("missing");
  });
  it("accepts only base58 transaction signatures from a link", () => {
    expect(isTxSignature(SIG)).toBe(true);
    expect(isTxSignature("javascript:alert(1)")).toBe(false);
    expect(isTxSignature(`${"5".repeat(60)}0OIl`)).toBe(false);
  });
});
