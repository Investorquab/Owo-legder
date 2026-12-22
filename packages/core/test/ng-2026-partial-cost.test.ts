import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2025-12-31,1450", "2026-01-02,1500", "2026-02-01,1500", "2026-03-01,1500");

describe("Nigeria 2026 pack, partial-cost counts", () => {
  it("counts only the sales at partial cost, and fewer than all sales", () => {
    // USDC sale of 40 has a known cost (the opening lot covers it).
    // BONK sale of 10 has only 4 BONK on record at cost, so 6 is at unknown cost: partial.
    const r = readLedger({
      wallets: me,
      events: [buy("2026-02-01T10:00:00Z", BONK, "4", "40"), sell("2026-03-01T10:00:00Z", BONK, "10", "200")],
      opening: [opening(MAIN, USDC, "40", "40")],
    });
    expect(r.disposals.map((d) => d.costStatus).sort()).toEqual(["known", "partial"]);

    const ng = computeNg2026(r, nfem);
    const partialSales = r.disposals.filter((d) => d.costStatus === "partial").length;

    expect(ng.counts.sales).toBe(2);
    expect(ng.counts.partialCost).toBe(partialSales);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.counts.partialCost).toBeLessThan(ng.counts.sales);
    expect(ng.counts.unknownCost).toBe(0);
  });
});
