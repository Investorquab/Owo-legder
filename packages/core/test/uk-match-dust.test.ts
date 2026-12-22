// A disposal left with only dust after same-day matching must not draw on later acquisitions.
import { describe, expect, it } from "vitest";
import { matchUk } from "../src/packs/uk-match";
import { ukTrader } from "./helpers/uk-match";

const M = "TokenMint1111111111111111111111111111111111";
const tr = ukTrader("d", M);

describe("dust remainder after same-day matching", () => {
  it("leaves a 30-day acquisition untouched and in the pool at full value", () => {
    const r = matchUk([
      tr("2026-03-10", "buy", "1000", "500"),
      // Sells 1000 plus a 1e-13 remainder: after the same-day match only dust is left.
      tr("2026-03-10", "sell", "1000.0000000000001", "600"),
      // Acquired within 30 days after that disposal; must enter the pool intact.
      tr("2026-03-20", "buy", "10", "100"),
      tr("2026-06-01", "sell", "10", "150"),
    ]);
    const [first, second] = r.disposals;
    expect(first?.parts.map((p) => p.rule)).toEqual(["same-day"]);
    expect(second?.parts.map((p) => p.rule)).toEqual(["pool"]);
    expect(second?.costGbp.toFixed(2)).toBe("100.00");
    expect(second?.gainGbp?.toFixed(2)).toBe("50.00");
    expect(r.pools).toHaveLength(0);
  });
});
