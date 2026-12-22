import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRatesToApril2027 as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 year end boundary", () => {
  it("includes a disposal on 5 April 2027 and excludes one on 6 April 2027", () => {
    // 2000 BONK held from June 2025 at £2,000 in total (cost $2,682.40 at 1.3412).
    const held = opening(MAIN, BONK, "2000", "2682.4");
    const events = [
      // Last day of the tax year: 1000 BONK sold for $2,680 = £2,000, cost £1,000, gain £1,000.
      sell("2027-04-05T10:00:00Z", BONK, "1000", "2680"),
      // First day after the tax year: 500 BONK sold for $1,340 = £1,000, cost £500, gain £500.
      sell("2027-04-06T10:00:00Z", BONK, "500", "1340"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);

    expect(r.rows.map((x) => x.date)).toEqual(["2027-04-05"]);
    expect(r.rows[0]?.disposal.gainGbp?.toFixed(2)).toBe("1000.00");
    expect(r.counts.sales).toBe(1);
    expect(r.totals.gainsGbp.toFixed(2)).toBe("1000.00");
    expect(r.totals.netGbp.toFixed(2)).toBe("1000.00");
  });
});
