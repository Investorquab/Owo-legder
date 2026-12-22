import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { D } from "../src/money";
import { computeZa2027 } from "../src/packs/za-2027";
import { BONK, DEAD, leg, MAIN, opening, swap, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

describe("South Africa 2027: totals.gainUsd", () => {
  it("sums only the priced in-year disposals and leaves out the unpriced one", () => {
    const r = readLedger({
      wallets,
      opening: [opening(MAIN, USDC, "1000", "1000"), opening(MAIN, DEAD, "5", "5")],
      events: [
        // Buy 1,000 TOK for $1,000, then sell them for $1,100: a priced gain of $100.
        buy("2026-04-01T10:00:00Z", TOK, "1000", "1000"),
        sell("2026-06-01T10:00:00Z", TOK, "1000", "1100"),
        // Sell 5 DEAD with no price on either leg: an unpriced in-year disposal.
        swap(MAIN, "2026-07-01T10:00:00Z", leg(DEAD, "5", null), leg(BONK, "1", null)),
      ],
    });
    const report = computeZa2027(r);

    // Three in-year disposals: the USDC spent in April (gain 0), the TOK sale and the DEAD sale.
    expect(report.counts.sales).toBe(3);
    expect(report.counts.unpriced).toBe(1);
    expect(report.rows.find((row) => row.disposal.mint === DEAD)?.gainZar).toBeNull();

    // Exactly the priced gain, excluding the null-gain DEAD sale.
    expect(report.totals.gainUsd.toFixed(2)).toBe("100.00");
    expect(report.totals.gainUsd.equals(D("100"))).toBe(true);
  });
});
