import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, leg, MAIN, opening, swap } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2025-12-31,1450", "2026-01-02,1500", "2026-03-06,1500");

describe("Nigeria 2026 unpriced count", () => {
  it("counts only unpriced disposals, not all sales", () => {
    // One priced sale (BONK bought for $100, sold for $150) and one unpriced sale (DEAD, no USD value).
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "150"),
        swap(MAIN, "2026-03-06T11:00:00Z", leg(DEAD, "5", null), leg(BONK, "1", null)),
      ],
      opening: [opening(MAIN, BONK, "10", "100")],
    });
    const ng = computeNg2026(r, nfem);

    const unpricedRows = ng.rows.filter((x) => x.gainNgn === null).length;
    expect(ng.rows).toHaveLength(2);
    expect(unpricedRows).toBe(1);
    expect(ng.counts.sales).toBe(2);
    expect(ng.counts.unpriced).toBe(unpricedRows);
    expect(ng.counts.unpriced).not.toBe(ng.counts.sales);
  });
});
