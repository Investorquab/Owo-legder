import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, leg, MAIN, opening, swap, USDC } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 unpriced sales", () => {
  it("marks an in-year sale with no USD price as unpriced and leaves it out of the totals", () => {
    const held = opening(MAIN, BONK, "1000", "1341");
    const pricedSale = sell("2026-08-20T10:00:00Z", BONK, "500", "1336.7");
    const unpricedSale = swap(MAIN, "2026-08-21T10:00:00Z", leg(BONK, "500", null), leg(USDC, "1", null));

    const pricedOnly = computeUk2026({ wallets: group, events: [pricedSale], opening: [held] }, rates);
    const withUnpriced = computeUk2026(
      { wallets: group, events: [pricedSale, unpricedSale], opening: [held] },
      rates,
    );

    expect(pricedOnly.totals.gainsGbp.gt(0)).toBe(true);
    expect(withUnpriced.rows).toHaveLength(2);
    const unpriced = withUnpriced.rows.filter((r) => r.status === "unpriced");
    expect(unpriced).toHaveLength(1);
    expect(unpriced[0]?.disposal.gainGbp).toBeNull();
    expect(withUnpriced.counts.unpriced).toBe(1);
    expect(withUnpriced.counts.sales).toBe(2);

    expect(withUnpriced.totals.gainsGbp.toFixed(2)).toBe(pricedOnly.totals.gainsGbp.toFixed(2));
    expect(withUnpriced.totals.lossesGbp.toFixed(2)).toBe(pricedOnly.totals.lossesGbp.toFixed(2));
    expect(withUnpriced.totals.netGbp.toFixed(2)).toBe(pricedOnly.totals.netGbp.toFixed(2));
  });
});
