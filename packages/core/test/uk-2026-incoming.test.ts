import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { received } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 incoming transfer from outside the group", () => {
  it("adds an unpriced buy to the pool without creating an outflow or a sale", () => {
    const events = [received("gift-in-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600"))];
    const r = ukReport(events);

    expect(r.outflows).toHaveLength(0);
    expect(r.rows).toHaveLength(0);
    const pool = r.pools.find((p) => p.mint === BONK);
    expect(pool?.qty.toString()).toBe("400");
    expect(pool?.costGbp.isZero()).toBe(true);
  });
});
