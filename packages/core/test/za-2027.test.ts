import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { D } from "../src/money";
import { computeZa2027, ZA_USD_RATE, za2027, zaIncomeTax } from "../src/packs/za-2027";
import { leg, MAIN, opening, swap, USDC } from "./build";

const TOK = "TokenMint1111111111111111111111111111111111";
const wallets = [{ address: MAIN, label: "Main", proof: "signed" as const }];

/** Buys 1,000 TOK for $1,000, then sells them for a gain of `gainZar` rand at the pack's rate. */
function yearWith(gainZar: number, sellAt = "2026-06-01T10:00:00Z") {
  const gainUsd = D(gainZar).div(ZA_USD_RATE.rate);
  const proceeds = D(1000).plus(gainUsd).toString();
  return readLedger({
    wallets,
    // The dollars spent were held at cost, so only the token sale makes a gain.
    opening: [opening(MAIN, USDC, "1000", "1000")],
    events: [
      swap(MAIN, "2026-04-01T10:00:00Z", leg(USDC, "1000", "1000"), leg(TOK, "1000", "1000")),
      swap(MAIN, sellAt, leg(TOK, "1000", proceeds), leg(USDC, proceeds, proceeds)),
    ],
  });
}

describe("South Africa 2027: income tax", () => {
  // Worked by hand from the SARS 2027 table, less the R17,820 primary rebate.
  it.each([
    [90_000, "0"], // 16,200 less the rebate is below zero
    [300_000, "40572"], // 44,118 + 26% of 54,900 = 58,392
    [320_000, "45772"], // 44,118 + 26% of 74,900 = 63,592
    [400_000, "67417"], // 79,998 + 31% of 16,900 = 85,237
  ])("on R%i", (income, tax) => {
    expect(zaIncomeTax(D(income)).toFixed(0)).toBe(tax);
  });
  it("matches the cumulative amount at the top bracket", () => {
    // 666,339 + 45% x (2,000,000 - 1,878,600) = 720,969; less 17,820 = 703,149.
    expect(zaIncomeTax(D(2_000_000)).toFixed(0)).toBe("703149");
  });
});

describe("South Africa 2027: a year of gains read both ways", () => {
  it("as a capital gain: less R50,000, 40% included; as trading income: in full", () => {
    const r = computeZa2027(yearWith(100_000), { otherIncomeZar: D(300_000) });
    expect(r.totals.netZar.toFixed(2)).toBe("100000.00");
    // (100,000 - 50,000) x 40% = 20,000 at 26%.
    expect(r.totals.capital.includedZar.toFixed(2)).toBe("20000.00");
    expect(r.totals.capital.taxZar.toFixed(0)).toBe("5200");
    // 400,000 taxed: 67,417 less 40,572 on the other income.
    expect(r.totals.revenue.taxZar.toFixed(0)).toBe("26845");
  });
  it("carries a net loss forward after the exclusion, with no tax either way", () => {
    const r = computeZa2027(yearWith(-70_000));
    expect(r.totals.capital.lossCarriedZar.toFixed(0)).toBe("20000");
    expect(r.totals.capital.taxZar.toFixed(0)).toBe("0");
    expect(r.totals.revenue.taxZar.toFixed(0)).toBe("0");
  });
  it("counts sales in South African time, 1 Mar 2026 to 28 Feb 2027", () => {
    // 22:30 UTC on 28 Feb 2027 is 00:30 on 1 Mar in South Africa: the next year.
    const tokenSales = (at: string) =>
      computeZa2027(yearWith(10_000, at)).rows.filter((r) => r.disposal.mint === TOK);
    expect(tokenSales("2027-02-28T21:30:00Z")).toHaveLength(1);
    expect(tokenSales("2027-02-28T22:30:00Z")).toHaveLength(0);
  });
  it("links every rule to a SARS page", () => {
    for (const r of za2027.rules) expect(r.url, r.id).toMatch(/^https:\/\/www\.sars\.gov\.za\//);
  });
});
