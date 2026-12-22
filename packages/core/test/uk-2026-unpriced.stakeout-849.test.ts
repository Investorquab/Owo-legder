import { describe, expect, it } from "vitest";
import { BONK, leg, MAIN, opening, swap, USDC } from "./build";
import { sell } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 unpriced sales", () => {
  it("counts one unpriced sale and leaves its gain null", () => {
    const events = [swap(MAIN, "2026-08-20T10:00:00Z", leg(BONK, "1000", null), leg(USDC, "5000", null))];
    const r = ukReport(events, [opening(MAIN, BONK, "1000", "1341.2")]);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]?.status).toBe("unpriced");
    expect(r.rows[0]?.disposal.gainGbp).toBeNull();
    expect(r.counts.unpriced).toBe(1);
    expect(r.counts.sales).toBe(1);
  });

  it("counts only the unpriced sales when priced and unpriced sales coexist", () => {
    const events = [
      sell("2026-08-20T10:00:00Z", BONK, "1000", "1336.7"),
      swap(MAIN, "2026-09-10T10:00:00Z", leg(BONK, "1000", null), leg(USDC, "1000", null)),
      sell("2026-09-15T10:00:00Z", BONK, "500", "668.35"),
    ];
    const r = ukReport(events, [opening(MAIN, BONK, "2500", "3353")]);
    expect(r.counts.sales).toBe(3);
    expect(r.rows.filter((x) => x.status === "counted")).toHaveLength(2);
    expect(r.counts.unpriced).toBe(1);
    expect(r.counts.unpriced).not.toBe(0);
    expect(r.counts.unpriced).not.toBe(r.counts.sales);
  });
});
