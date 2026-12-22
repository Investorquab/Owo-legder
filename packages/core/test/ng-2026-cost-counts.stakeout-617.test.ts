import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

describe("Nigeria 2026 cost-status counts", () => {
  it("counts partial-cost sales apart from unknown-cost sales", () => {
    // 1. Swap 40 USDC for 4 BONK: a known-cost USDC sale of 40.
    // 2. Sell 10 BONK for 200 USDC: only 4 BONK have a purchase cost, so the sale is partial.
    // 3. Sell 5 DEAD for 50 USDC with no purchase on record: the sale is unknown cost.
    const r = readLedger({
      wallets: me,
      events: [
        buy("2026-03-06T10:00:00Z", BONK, "4", "40"),
        sell("2026-03-06T11:00:00Z", BONK, "10", "200"),
        sell("2026-03-06T12:00:00Z", DEAD, "5", "50"),
      ],
      opening: [opening(MAIN, USDC, "40", "40")],
    });

    expect(r.disposals.find((d) => d.mint === BONK)?.costStatus).toBe("partial");
    expect(r.disposals.find((d) => d.mint === DEAD)?.costStatus).toBe("unknown");
    expect(r.disposals.find((d) => d.mint === USDC)?.costStatus).toBe("known");

    const ng = computeNg2026(r, nfem);
    const partialRows = ng.rows.filter((row) => row.disposal.costStatus === "partial");
    const unknownRows = ng.rows.filter((row) => row.disposal.costStatus === "unknown");

    expect(partialRows).toHaveLength(1);
    expect(unknownRows).toHaveLength(1);
    expect(ng.counts.sales).toBe(3);
    expect(ng.counts.partialCost).toBe(partialRows.length);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.counts.unknownCost).toBe(unknownRows.length);
    expect(ng.counts.unknownCost).toBe(1);
  });
});
