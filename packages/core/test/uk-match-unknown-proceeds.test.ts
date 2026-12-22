// A sale whose proceeds are unknown (gbp null) must not throw: its gain is null, and cost and pool still update.
import { describe, expect, it } from "vitest";
import { D } from "../src/money";
import { matchUk } from "../src/packs/uk-match";
import { ukTrader } from "./helpers/uk-match";

const M = "TokenMint2222222222222222222222222222222222";
const tr = ukTrader("u", M);

const gbp = (v: { toFixed: (dp: number) => string }) => v.toFixed(2);

describe("matchUk with unknown proceeds", () => {
  it("gives a null gain for a sale with unknown proceeds, without throwing, and still updates cost and pool", () => {
    const trades = [tr("2026-05-01", "buy", "10", "100"), tr("2026-07-01", "sell", "4", null)];
    let r: ReturnType<typeof matchUk> | undefined;
    expect(() => {
      r = matchUk(trades);
    }).not.toThrow();

    const d = r?.disposals[0];
    expect(d?.trade.gbp).toBeNull();
    expect(d?.gainGbp).toBeNull();
    expect(gbp(d?.costGbp ?? D(0))).toBe("40.00");
    expect(d?.parts.map((p) => p.rule)).toEqual(["pool"]);

    expect(r?.pools).toHaveLength(1);
    expect(r?.pools[0]?.qty.toString()).toBe("6");
    expect(gbp(r?.pools[0]?.costGbp ?? D(0))).toBe("60.00");
  });

  it("prices a later known-proceeds sale from the pool left after an unknown-proceeds sale", () => {
    const r = matchUk([
      tr("2026-05-01", "buy", "10", "100"),
      tr("2026-07-01", "sell", "4", null),
      tr("2026-07-02", "sell", "2", "50"),
    ]);
    const [first, second] = r.disposals;
    expect(first?.gainGbp).toBeNull();
    expect(gbp(second?.costGbp ?? D(0))).toBe("20.00");
    expect(gbp(second?.gainGbp ?? D(0))).toBe("30.00");
    expect(r.pools[0]?.qty.toString()).toBe("4");
    expect(gbp(r.pools[0]?.costGbp ?? D(0))).toBe("40.00");
  });
});
