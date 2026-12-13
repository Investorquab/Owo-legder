// F-1: a wallet can join a group as "marked" with no signature, and its coins then carry cost
// into the signed report. That is allowed on purpose, but the verify page said only "Signature
// checks out" and the README promised unsigned wallets count as someone else's.
import { describe, expect, it } from "vitest";
import { decodeGroup, encodeGroup, provenGroup } from "../../lib/group-url";
import { walletProofLines } from "../../lib/report-check";

const MAIN = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
const STRANGER = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

describe("marked wallets", () => {
  const g = decodeGroup(
    encodeGroup({
      v: 1,
      w: [
        { a: MAIN, l: "Main" },
        { a: STRANGER, l: "Old", m: true },
      ],
    }),
  );
  const wallets = provenGroup(g as NonNullable<typeof g>);

  it("reads a wallet marked with no signature as the person's (the case the audit found)", () => {
    expect(wallets.map((w) => w.proof)).toEqual(["marked", "marked"]);
  });
  it("tells a checker which wallets were never signed by their own key", () => {
    const lines = walletProofLines(wallets);
    expect(lines[1]).toContain(STRANGER);
    expect(lines[1]).toContain("not signed by its own key");
  });
  it("cannot be signed for a stranger by putting junk in the signature field", () => {
    const forged = decodeGroup(
      encodeGroup({
        v: 1,
        w: [
          { a: MAIN, l: "Main" },
          { a: STRANGER, l: "Old", s: "1".repeat(88) },
        ],
      }),
    );
    expect(provenGroup(forged as NonNullable<typeof forged>)[1]?.proof).toBe("unproven");
  });
});
