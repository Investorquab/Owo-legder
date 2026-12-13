// The HMRC pooling examples in the Cryptoassets Manual, CRYPTO22251 to CRYPTO22256, run through the matcher.
import { describe, expect, it } from "vitest";
import { D } from "../src/money";
import { matchUk, type UkTrade } from "../src/packs/uk-match";

const M = "TokenMint1111111111111111111111111111111111";
let n = 0;
function tr(date: string, side: "buy" | "sell", qty: string, gbp: string | null): UkTrade {
  n += 1;
  return {
    id: `t${n}`,
    mint: M,
    symbol: "TOK",
    date,
    time: Date.parse(`${date}T12:00:00Z`) / 1000 + n,
    wallet: "W",
    side,
    qty: D(qty),
    gbp: gbp === null ? null : D(gbp),
  };
}

const gbp = (v: { toFixed: (dp: number) => string }) => v.toFixed(2);

describe("HMRC matching examples", () => {
  it("CRYPTO22251: section 104 pool at average cost", () => {
    const r = matchUk([
      tr("2026-01-10", "buy", "100", "1000"),
      tr("2026-03-01", "buy", "50", "125000"),
      tr("2026-06-01", "sell", "50", "300000"),
    ]);
    const d = r.disposals[0];
    expect(gbp(d?.costGbp ?? D(0))).toBe("42000.00");
    expect(gbp(d?.gainGbp ?? D(0))).toBe("258000.00");
    expect(r.pools[0]?.qty.toString()).toBe("100");
    expect(gbp(r.pools[0]?.costGbp ?? D(0))).toBe("84000.00");
  });

  it("CRYPTO22252: same day disposals combine and match the day's acquisition first", () => {
    const r = matchUk([
      tr("2026-01-10", "buy", "5000", "500"),
      tr("2026-06-23", "sell", "1000", "800"),
      tr("2026-06-23", "buy", "1600", "1000"),
      tr("2026-06-23", "sell", "500", "600"),
    ]);
    const cost = r.disposals.reduce((a, d) => a.plus(d.costGbp), D(0));
    const gain = r.disposals.reduce((a, d) => a.plus(d.gainGbp ?? 0), D(0));
    expect(gbp(cost)).toBe("937.50");
    expect(gbp(gain)).toBe("462.50");
    expect(r.disposals.every((d) => d.parts.every((p) => p.rule === "same-day"))).toBe(true);
    expect(r.pools[0]?.qty.toString()).toBe("5100");
    expect(gbp(r.pools[0]?.costGbp ?? D(0))).toBe("562.50");
  });

  it("CRYPTO22253: the 30 day rule, earliest acquisition first, before the pool", () => {
    const r = matchUk([
      tr("2026-01-10", "buy", "2000", "1000"),
      tr("2026-03-31", "sell", "1000", "400"),
      tr("2026-04-20", "sell", "500", "150"),
      tr("2026-04-21", "buy", "700", "175"),
      tr("2026-04-28", "buy", "500", "100"),
      tr("2026-05-01", "buy", "500", "150"),
    ]);
    const [first, second] = r.disposals;
    expect(gbp(first?.costGbp ?? D(0))).toBe("235.00");
    expect(gbp(first?.gainGbp ?? D(0))).toBe("165.00");
    expect(gbp(second?.costGbp ?? D(0))).toBe("130.00");
    expect(gbp(second?.gainGbp ?? D(0))).toBe("20.00");
    expect(r.disposals.every((d) => d.parts.every((p) => p.rule === "thirty-day"))).toBe(true);
    expect(r.pools[0]?.qty.toString()).toBe("2200");
    expect(gbp(r.pools[0]?.costGbp ?? D(0))).toBe("1060.00");
  });

  it("CRYPTO22256: same day, then 30 days, then the pool", () => {
    const r = matchUk([
      tr("2026-01-10", "buy", "100000", "300000"),
      tr("2026-07-31", "buy", "10000", "45000"),
      tr("2026-07-31", "sell", "30000", "150000"),
      tr("2026-08-05", "sell", "20000", "100000"),
      tr("2026-08-06", "buy", "50000", "225000"),
      tr("2026-08-07", "sell", "100000", "150000"),
    ]);
    const [a, b, c] = r.disposals;
    expect(gbp(a?.gainGbp ?? D(0))).toBe("15000.00");
    expect(a?.parts.map((p) => p.rule)).toEqual(["same-day", "thirty-day"]);
    expect(gbp(b?.gainGbp ?? D(0))).toBe("10000.00");
    expect(c?.costGbp.toFixed(0)).toBe("313636");
    expect(c?.gainGbp?.toFixed(0)).toBe("-163636");
    expect(c?.parts.map((p) => p.rule)).toEqual(["pool"]);
    expect(r.pools[0]?.qty.toString()).toBe("10000");
    expect(r.pools[0]?.costGbp.toFixed(0)).toBe("31364");
  });

  it("counts a sale with no holding at zero cost and flags it", () => {
    const r = matchUk([tr("2026-05-01", "buy", "10", "100"), tr("2026-05-02", "sell", "15", "300")]);
    const d = r.disposals[0];
    expect(gbp(d?.costGbp ?? D(0))).toBe("100.00");
    expect(d?.unknownQty.toString()).toBe("5");
    expect(d?.parts.map((p) => p.rule)).toEqual(["pool", "no-holding"]);
  });

  it("carries unknown cost through the pool in proportion", () => {
    const r = matchUk([
      tr("2026-05-01", "buy", "10", null),
      tr("2026-05-01", "buy", "10", "200"),
      tr("2026-07-01", "sell", "4", "100"),
    ]);
    const d = r.disposals[0];
    expect(gbp(d?.costGbp ?? D(0))).toBe("40.00");
    expect(d?.unknownQty.toString()).toBe("2");
  });
});
