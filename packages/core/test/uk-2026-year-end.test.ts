import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRatesToApril2027 as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 year end", () => {
  it("counts a sale on 5 April 2027 and excludes one on 6 April 2027", () => {
    // 1000 BONK held from June 2025 at $1,341.20, which is £1,000 at 1.3412.
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const events = [
      // 5 April 2027: last day of the tax year, inside it. $1,474 at 1.34 is £1,100 against a £100 cost.
      sell("2027-04-05T10:00:00Z", BONK, "100", "1474"),
      // 6 April 2027: first day of the next tax year, outside it. Same size, so it would add another £1,000 gain.
      sell("2027-04-06T10:00:00Z", BONK, "100", "1474"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);

    expect(r.rows.map((x) => x.date)).toEqual(["2027-04-05"]);
    expect(r.rows[0]?.disposal.gainGbp?.toFixed(2)).toBe("1000.00");
    expect(r.counts.sales).toBe(1);
    expect(r.totals.gainsGbp.toFixed(2)).toBe("1000.00");
    expect(r.totals.netGbp.toFixed(2)).toBe("1000.00");
  });
});
