import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { D } from "../src/money";
import { computeZa2027, ZA_USD_RATE } from "../src/packs/za-2027";
import { MAIN, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

/** Buys 1,000 TOK for $1,000 in 2025, then sells them at `sellAt` for a gain of `gainZar` rand. */
function sellAfterBuying(gainZar: number, sellAt: string) {
  const gainUsd = D(gainZar).div(ZA_USD_RATE.rate);
  const proceeds = D(1000).plus(gainUsd).toString();
  return readLedger({
    wallets,
    opening: [opening(MAIN, USDC, "1000", "1000")],
    events: [buy("2025-06-01T10:00:00Z", TOK, "1000", "1000"), sell(sellAt, TOK, "1000", proceeds)],
  });
}

describe("South Africa 2027: the first day of the year is included", () => {
  // 22:30 UTC on 28 Feb 2026 is 00:30 on 1 Mar 2026 in South Africa: the first day of the year.
  const FIRST_DAY = "2026-02-28T22:30:00Z";

  it("counts a sale dated 1 Mar 2026 as a capital gain", () => {
    const r = computeZa2027(sellAfterBuying(100_000, FIRST_DAY));
    const row = r.rows.find((x) => x.disposal.mint === TOK);
    expect(row?.date).toBe("2026-03-01");
    expect(r.totals.netZar.toFixed(2)).toBe("100000.00");
    // (100,000 - 50,000) x 40% = 20,000 included in taxable income.
    expect(r.totals.capital.includedZar.toFixed(2)).toBe("20000.00");
  });

  it("counts a sale dated 1 Mar 2026 as trading income, in full", () => {
    const r = computeZa2027(sellAfterBuying(100_000, FIRST_DAY));
    expect(r.totals.revenue.addedZar.toFixed(2)).toBe("100000.00");
  });
});
