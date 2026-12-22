import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { airdrop, BONK, DEAD, leg, MAIN } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2026-01-02,1500", "2026-03-06,1500");

describe("Nigeria 2026 airdrop rules", () => {
  it("tags a priced airdrop with the airdrop rule only, and a nil airdrop with nil too", () => {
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
    expect(priced).toBeDefined();
    expect(priced?.rules).toEqual(["airdrop"]);
    expect(priced?.rules).not.toContain("nil");

    const nilRow = ng.income.find((i) => i.income.mint === DEAD);
    expect(nilRow).toBeDefined();
    expect(nilRow?.rules).toEqual(["airdrop", "nil"]);
  });
});
