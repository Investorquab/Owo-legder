import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

// A rate table covering 6 Mar 2026, the only date these sales fall on.
const nfem = nfemTable("2025-12-31,1450", "2026-03-06,1500");

describe("Nigeria 2026 cost-status counts", () => {
  it("counts partial-cost and unknown-cost sales separately from known-cost ones", () => {
    const r = readLedger({
      wallets: me,
      events: [
        // Buys 4 BONK for $40 from the opening USDC lot: a known cost lot of 4 BONK.
        buy("2026-03-06T10:00:00Z", BONK, "4", "40"),
        // Sells 10 BONK: 4 come from the known lot, 6 have no purchase on record. Partial cost.
        sell("2026-03-06T11:00:00Z", BONK, "10", "200"),
        // Spends 10 USDC from the opening lot to buy BONK: known cost.
        buy("2026-03-06T12:00:00Z", BONK, "1", "10"),
        // Sells 5 DEAD with no DEAD purchase on record: unknown cost.
        sell("2026-03-06T13:00:00Z", DEAD, "5", "50"),
      ],
      opening: [opening(MAIN, USDC, "100", "100")],
    });

    const ng = computeNg2026(r, nfem);

    const partial = ng.rows.filter((x) => x.disposal.costStatus === "partial");
    const unknown = ng.rows.filter((x) => x.disposal.costStatus === "unknown");
    const known = ng.rows.filter((x) => x.disposal.costStatus === "known");
    expect(partial).toHaveLength(1);
    expect(partial[0]?.disposal.mint).toBe(BONK);
    expect(unknown).toHaveLength(1);
    expect(unknown[0]?.disposal.mint).toBe(DEAD);
    expect(known.length).toBeGreaterThan(0);

    expect(ng.counts.sales).toBe(ng.rows.length);
    expect(ng.counts.partialCost).toBe(partial.length);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.counts.unknownCost).toBe(unknown.length);
    expect(ng.counts.unknownCost).toBe(1);
  });
});
