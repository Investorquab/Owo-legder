import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { airdrop, BONK, DEAD, leg, MAIN } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { soloGroup as me } from "./helpers/wallets";

describe("Nigeria 2026 airdrop report rules", () => {
  it("tags a priced airdrop row with airdrop, and a nil airdrop row with airdrop and nil", () => {
    const nil = { kind: "nil" as const, evidence: "no pool with trades" };
    const r = readLedger({
      wallets: me,
      events: [
        airdrop(MAIN, "2026-03-06T10:00:00Z", leg(BONK, "100", "20")),
        airdrop(MAIN, "2026-03-06T10:00:00Z", leg(DEAD, "100", "0", nil)),
      ],
    });
    const ng = computeNg2026(r, nfem);

    const priced = ng.income.find((i) => i.income.mint === BONK);
    expect(priced?.valueNgn?.toString()).toBe("30000");
    expect(priced?.rules).toEqual(["airdrop"]);

    const nilRow = ng.income.find((i) => i.income.mint === DEAD);
    expect(nilRow?.rules).toEqual(["airdrop", "nil"]);
  });
});
