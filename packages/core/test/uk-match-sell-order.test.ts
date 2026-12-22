// Sales recorded out of chronological order must still be matched earliest-dated first.
import { describe, expect, it } from "vitest";
import { matchUk } from "../src/packs/uk-match";
import { ukTrader } from "./helpers/uk-match";

const M = "TokenMint2222222222222222222222222222222222";
const tr = ukTrader("s", M);

describe("sales listed out of chronological order", () => {
  it("matches the earlier-dated sale to the shared 30 day acquisition first", () => {
    const r = matchUk([
      // The later sale is listed first.
      tr("2026-04-01", "sell", "40", "500"),
      tr("2026-03-20", "sell", "40", "900"),
      // Only 60 units are acquired, inside both sales' 30 day windows.
      tr("2026-04-05", "buy", "60", "600"),
    ]);

    const earlier = r.disposals.find((d) => d.trade.date === "2026-03-20");
    const later = r.disposals.find((d) => d.trade.date === "2026-04-01");

    // The 20 March sale takes all 40 units from the 5 April buy: cost 400, gain 500.
    expect(earlier?.parts.map((p) => p.rule)).toEqual(["thirty-day"]);
    expect(earlier?.parts[0]?.acquiredOn).toBe("2026-04-05");
    expect(earlier?.parts[0]?.qty.toString()).toBe("40");
    expect(earlier?.costGbp.toFixed(2)).toBe("400.00");
    expect(earlier?.gainGbp?.toFixed(2)).toBe("500.00");

    // The 1 April sale takes the remaining 20 units (cost 200) and has no holding for the other 20.
    expect(later?.parts.map((p) => p.rule)).toEqual(["thirty-day", "no-holding"]);
    expect(later?.parts[0]?.acquiredOn).toBe("2026-04-05");
    expect(later?.parts[0]?.qty.toString()).toBe("20");
    expect(later?.parts[0]?.costGbp.toFixed(2)).toBe("200.00");
    expect(later?.parts[1]?.qty.toString()).toBe("20");
    expect(later?.costGbp.toFixed(2)).toBe("200.00");
    expect(later?.gainGbp?.toFixed(2)).toBe("300.00");

    // Every acquisition was used by the 30 day rule, so nothing reaches the pool.
    expect(r.pools).toHaveLength(0);
  });
});
