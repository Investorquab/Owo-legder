import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, DEAD, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

const UNKNOWN = "Unkn0wnCost1111111111111111111111111111111";

describe("UK 2026 to 2027 cost status counts", () => {
  it("counts a sale that mixes known and unknown cost as partial, not unknown", () => {
    // Two BONK lots bought the same day: 1000 with a known cost, 1000 with none. They share
    // one pool bucket, so selling 1500 takes 1000 known and 500 unknown: partial.
    const held = [
      opening(MAIN, BONK, "1000", "13412"),
      opening(MAIN, BONK, "1000", null),
      opening(MAIN, DEAD, "1000", "500"),
      opening(MAIN, UNKNOWN, "1000", null),
    ];
    const events = [
      sell("2026-08-20T10:00:00Z", BONK, "1500", "2000"),
      sell("2026-08-21T10:00:00Z", DEAD, "1000", "1000"),
      sell("2026-08-22T10:00:00Z", UNKNOWN, "1000", "1000"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: held }, rates);

    expect(r.counts.sales).toBe(3);
    expect(r.counts.partialCost).toBe(1);
    expect(r.counts.unknownCost).toBe(1);
    expect(r.counts.unpriced).toBe(0);
    expect(r.rows.find((x) => x.disposal.trade.mint === BONK)?.costStatus).toBe("partial");
    expect(r.rows.find((x) => x.disposal.trade.mint === DEAD)?.costStatus).toBe("known");
    expect(r.rows.find((x) => x.disposal.trade.mint === UNKNOWN)?.costStatus).toBe("unknown");
  });

  it("reports no partial-cost sales when every sale has known cost", () => {
    const held = [opening(MAIN, BONK, "2000", "2682.4"), opening(MAIN, DEAD, "1000", "500")];
    const events = [
      sell("2026-08-20T10:00:00Z", BONK, "1500", "2000"),
      sell("2026-08-21T10:00:00Z", DEAD, "1000", "1000"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: held }, rates);

    expect(r.counts.sales).toBe(2);
    expect(r.counts.partialCost).toBe(0);
    expect(r.counts.unknownCost).toBe(0);
  });
});
