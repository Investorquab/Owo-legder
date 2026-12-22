import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, leg, MAIN, opening, swap, USDC } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 unpriced sales", () => {
  it("counts an unpriced sale as unpriced while priced sales are not", () => {
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const events = [
      // Priced sale: USD proceeds present.
      sell("2026-06-01T10:00:00Z", BONK, "500", "1339.9"),
      // Unpriced sale: neither leg has a USD value, so proceeds and gainGbp are null.
      swap(MAIN, "2026-07-01T10:00:00Z", leg(BONK, "300", null), leg(USDC, "1", null)),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);
    expect(r.counts.sales).toBe(2);
    expect(r.counts.unpriced).toBe(1);
  });

  it("reports zero unpriced sales when every sale is priced", () => {
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const events = [
      sell("2026-06-01T10:00:00Z", BONK, "500", "1339.9"),
      sell("2026-07-01T10:00:00Z", BONK, "300", "1000"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);
    expect(r.counts.sales).toBe(2);
    expect(r.counts.unpriced).toBe(0);
  });
});
