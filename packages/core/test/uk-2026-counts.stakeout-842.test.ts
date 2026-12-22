import { describe, expect, it } from "vitest";
import { BONK, leg, MAIN, opening } from "./build";
import { received, sell } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 sale counts", () => {
  it("counts a fully known-cost sale and a partially-costed sale separately", () => {
    // Held from before the tax year: 1500 BONK, all with known cost.
    const held = opening(MAIN, BONK, "1500", "2011.5");
    const events = [
      // Sale A: 1000 BONK from the known-cost pool. Fully known.
      sell("2026-08-01T10:00:00Z", BONK, "1000", "2673.4"),
      // 500 BONK arrives with no known cost, more than 30 days after sale A.
      received("gift-in-1", "2026-10-01T10:00:00Z", leg(BONK, "500", null)),
      // Sale B: 1000 BONK, 500 from known cost and 500 from the unknown-cost arrival.
      sell("2026-11-01T10:00:00Z", BONK, "1000", "2000"),
    ];
    const r = ukReport(events, [held]);

    expect(r.rows).toHaveLength(2);
    expect(r.counts.sales).toBe(2);
    expect(r.counts.partialCost).toBe(1);
    expect(r.counts.unknownCost).toBe(0);
    expect(r.counts.unpriced).toBe(0);

    const known = r.rows.find((x) => x.date === "2026-08-01");
    const partial = r.rows.find((x) => x.date === "2026-11-01");
    expect(known?.costStatus).toBe("known");
    expect(partial?.costStatus).toBe("partial");
  });
});
