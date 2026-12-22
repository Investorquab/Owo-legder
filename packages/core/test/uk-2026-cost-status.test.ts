import { describe, expect, it } from "vitest";
import { BONK, leg, MAIN, opening, USDC } from "./build";
import { buy, received, sell } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 cost status counts", () => {
  it("counts only the partly matched sale as partialCost and the cost-less sale as unknownCost", () => {
    // USDC is held at a known cost, so the USDC legs of these swaps are not unknown-cost sales.
    const usdcHeld = opening(MAIN, USDC, "5000", "5000");
    const events = [
      // Known cost: 1000 BONK bought for $1350.20, then sold alone from the pool on 20 May.
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sell("2026-05-20T10:00:00Z", BONK, "1000", "1339.9"),
      // Unknown cost: 1000 BONK arrives from outside the group with no value, and is sold the same day.
      received("gift-in", "2026-07-01T09:00:00Z", leg(BONK, "1000", null)),
      sell("2026-07-01T10:00:00Z", BONK, "1000", "1300"),
      // Partial cost: 500 BONK bought for $669.50 the same day, sell 1000. The other 500 has no holding.
      buy("2026-09-01T10:00:00Z", BONK, "500", "669.5"),
      sell("2026-09-01T12:00:00Z", BONK, "1000", "2600"),
    ];

    const r = ukReport(events, [usdcHeld]);

    const bonk = r.rows.filter((x) => x.disposal.trade.mint === BONK);
    expect(bonk.map((x) => x.costStatus)).toEqual(["known", "unknown", "partial"]);
    expect(r.counts.partialCost).toBe(1);
    expect(r.counts.unknownCost).toBe(1);
  });
});
