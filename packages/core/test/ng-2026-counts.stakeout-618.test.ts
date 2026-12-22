import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2025-12-31,1450", "2026-03-06,1500");

describe("Nigeria 2026 cost-status counts", () => {
  it("counts only partial-cost sales as partialCost", () => {
    // Three sales, one per cost status:
    //  - BONK: 15 sold, 10 from a costed lot and 5 from a lot with no cost -> partial
    //  - DEAD: 5 sold, all from a lot with no cost -> unknown
    //  - USDC: 10 sold, all from a costed lot -> known
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "15", "30"),
        sell("2026-03-06T11:00:00Z", DEAD, "5", "10"),
        buy("2026-03-06T12:00:00Z", BONK, "5", "10"),
      ],
      opening: [
        opening(MAIN, BONK, "10", "10"),
        opening(MAIN, BONK, "5", null),
        opening(MAIN, DEAD, "5", null),
        opening(MAIN, USDC, "10", "10"),
      ],
    });

    const statuses = r.disposals.map((d) => d.costStatus).sort();
    expect(statuses).toEqual(["known", "partial", "unknown"]);

    const ng = computeNg2026(r, nfem);
    expect(ng.counts.sales).toBe(3);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.counts.unknownCost).toBe(1);
    expect(ng.counts.partialCost).toBe(ng.rows.filter((row) => row.disposal.costStatus === "partial").length);
    expect(ng.counts.partialCost).not.toBe(ng.counts.sales - ng.counts.partialCost);
  });
});
