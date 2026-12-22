import { describe, expect, it } from "vitest";
import { BONK, DEAD, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 cost status counts", () => {
  it("counts only the sale with part of its quantity uncosted as partial", () => {
    const held = [
      // Fully costed: 1000 DEAD held with a known cost.
      opening(MAIN, DEAD, "1000", "1350.2"),
      // Partly costed: 500 BONK with no known cost and 500 BONK with a known cost.
      opening(MAIN, BONK, "500", null),
      opening(MAIN, BONK, "500", "675.1"),
    ];
    const events = [
      sell("2026-08-20T10:00:00Z", DEAD, "1000", "2673.4"),
      sell("2026-08-21T10:00:00Z", BONK, "1000", "2673.4"),
    ];
    const r = ukReport(events, held);

    expect(r.counts.sales).toBe(2);
    expect(r.counts.partialCost).toBe(1);
    expect(r.counts.unknownCost).toBe(0);

    expect(r.rows.find((x) => x.disposal.trade.mint === BONK)?.costStatus).toBe("partial");
    expect(r.rows.find((x) => x.disposal.trade.mint === DEAD)?.costStatus).toBe("known");
  });
});
