// Edges of the 30-day matching window (HMRC CRYPTO22200 rule 2): a buy exactly 30 days after a sale is matched, a buy 31 days after is not.
import { describe, expect, it } from "vitest";
import { matchUk } from "../src/packs/uk-match";
import { ukTrader } from "./helpers/uk-match";

const M = "TokenMint2222222222222222222222222222222222";
const tr = ukTrader("w", M);

describe("30-day matching window edges", () => {
  it("matches a buy exactly 30 days after the sale under the thirty-day rule, using its cost", () => {
    // Sale on 2026-01-10; 30 days later is 2026-02-09.
    const r = matchUk([
      tr("2026-01-10", "sell", "10", "100", "W1"),
      tr("2026-02-09", "buy", "10", "60", "W2"),
    ]);
    const d = r.disposals[0];
    expect(d?.parts.map((p) => p.rule)).toEqual(["thirty-day"]);
    expect(d?.parts[0]?.acquiredOn).toBe("2026-02-09");
    expect(d?.costGbp.toFixed(2)).toBe("60.00");
    expect(d?.gainGbp?.toFixed(2)).toBe("40.00");
    expect(r.pools).toHaveLength(0);
  });

  it("does not match a buy 31 days after the sale under the thirty-day rule", () => {
    // Sale on 2026-01-10; 31 days later is 2026-02-10.
    const r = matchUk([tr("2026-01-10", "sell", "10", "100"), tr("2026-02-10", "buy", "10", "60")]);
    const d = r.disposals[0];
    expect(d?.parts.some((p) => p.rule === "thirty-day")).toBe(false);
    expect(d?.parts.map((p) => p.rule)).toEqual(["no-holding"]);
    expect(d?.costGbp.toFixed(2)).toBe("0.00");
    expect(d?.unknownQty.toString()).toBe("10");
    // The later buy stays in the pool.
    expect(r.pools[0]?.qty.toString()).toBe("10");
  });
});
