import { describe, expect, it } from "vitest";
import { BONK, MAIN, opening } from "./build";
import { buy, sell } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 partially known cost", () => {
  it("marks a sale partly covered by an unknown-cost holding as partial", () => {
    // Opening lot of 1000 BONK with no cost, then a priced purchase of 1000 BONK in May 2026.
    const held = opening(MAIN, BONK, "1000", null);
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      // Sell 1500 BONK in August 2026: half the pool cost is unknown, so 750 units have unknown cost.
      sell("2026-08-20T10:00:00Z", BONK, "1500", "2005.05"),
    ];
    const r = ukReport(events, [held]);

    const bonkRows = r.rows.filter((x) => x.disposal.trade.mint === BONK);
    expect(bonkRows).toHaveLength(1);
    const row = bonkRows[0];
    expect(row?.disposal.unknownQty.toFixed(2)).toBe("750.00");
    expect(row?.costStatus).toBe("partial");
    expect(r.counts.partialCost).toBe(1);
  });
});
