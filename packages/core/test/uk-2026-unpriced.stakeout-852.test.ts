import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, leg, MAIN, opening, swap, USDC } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 unpriced sales", () => {
  it("counts unpriced sales separately from counted ones", () => {
    // 3000 BONK held from before the tax year, costing $4,000 in total.
    const held = opening(MAIN, BONK, "3000", "4000");
    const events = [
      // Two sales with a USD price: counted.
      sell("2026-05-10T10:00:00Z", BONK, "1000", "1336.1"),
      sell("2026-06-10T10:00:00Z", BONK, "1000", "1339.9"),
      // One sale with no price on either leg: unpriced, so no gain in pounds.
      swap(MAIN, "2026-08-20T10:00:00Z", leg(BONK, "1000", null), leg(USDC, "1000", null)),
    ];

    const report = computeUk2026({ wallets: group, events, opening: [held] }, rates);

    const unpricedRows = report.rows.filter((r) => r.status === "unpriced");
    const countedRows = report.rows.filter((r) => r.status === "counted");
    expect(report.rows).toHaveLength(3);
    expect(unpricedRows).toHaveLength(1);
    expect(countedRows).toHaveLength(2);
    expect(unpricedRows[0]?.disposal.gainGbp).toBeNull();

    expect(report.counts.sales).toBe(3);
    expect(report.counts.unpriced).toBe(unpricedRows.length);
    expect(report.counts.unpriced).toBe(1);
    expect(report.counts.unpriced).not.toBe(countedRows.length);
  });
});
