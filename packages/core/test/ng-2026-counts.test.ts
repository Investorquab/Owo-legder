import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

// A mint that is never acquired in the history read, so any sale of it has unknown cost.
const GHOST = "Ghost1111111111111111111111111111111111111111";

describe("Nigeria 2026 sale counts by cost status", () => {
  it("counts unknown-cost and partial-cost sales separately from known-cost sales", () => {
    const r = readLedger({
      wallets: me,
      events: [
        // Known cost: 10 USDC sold against a 100 USDC lot.
        buy("2026-03-06T10:00:00Z", BONK, "10", "10"),
        // Unknown cost: 10 GHOST sold with no GHOST lot on record.
        sell("2026-03-06T11:00:00Z", GHOST, "10", "100"),
        // Partial cost: 10 DEAD sold against a 5 DEAD lot.
        sell("2026-03-06T12:00:00Z", DEAD, "10", "100"),
      ],
      opening: [opening(MAIN, USDC, "100", "100"), opening(MAIN, DEAD, "5", "50")],
    });

    const ng = computeNg2026(r, nfem);

    expect(ng.counts.sales).toBe(3);
    expect(ng.counts.unknownCost).toBe(1);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.rows.find((x) => x.disposal.mint === GHOST)?.disposal.costStatus).toBe("unknown");
    expect(ng.rows.find((x) => x.disposal.mint === DEAD)?.disposal.costStatus).toBe("partial");
  });
});
