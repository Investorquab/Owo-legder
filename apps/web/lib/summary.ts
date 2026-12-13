// The one-page tax summary: the year's totals as plain label and value lines, for printing.
import {
  cbnNfem,
  computeNg2026,
  computeUk2026,
  computeZa2027,
  hmrcUsdMonthly,
  ng2026,
  readLedger,
  uk2026,
  ZA_USD_RATE,
  za2027,
} from "@owo/core";
import { gbp, ngn, usd, zar } from "./format";
import { type BuildInput, ngInputs, ukInputs, zaInputs } from "./report";

export interface Line {
  label: string;
  value: string;
  strong?: boolean;
}

export interface SummaryView {
  title: string;
  period: string;
  wallets: Array<{ label: string; address: string; proof: string }>;
  sections: Array<{ title: string; lines: Line[] }>;
  notes: string[];
  rateSource: string;
}

const PROOF = { signed: "signed", marked: "marked as theirs, not signed", unproven: "not proven, not read" };

const pct = (rate: number) => `${Math.round(rate * 100)}%`;

export function buildSummary(input: BuildInput): SummaryView {
  const wallets = input.wallets.map((w) => ({ label: w.label, address: w.address, proof: PROOF[w.proof] }));
  const opening = input.opening ?? [];
  if (input.country === "ZA") {
    const za = computeZa2027(
      readLedger({ wallets: input.wallets, events: input.events, opening }),
      zaInputs(input),
    );
    const t = za.totals;
    return {
      title: `Owo Ledger tax summary, ${za2027.name}`,
      period: "1 Mar 2026 to 28 Feb 2027",
      wallets,
      sections: [
        {
          title: "Sales",
          lines: [
            { label: "Sales counted", value: String(za.counts.sales) },
            {
              label: "Sales with cost not found",
              value: String(za.counts.unknownCost + za.counts.partialCost),
            },
            { label: "Sales with no price", value: String(za.counts.unpriced) },
            { label: "Gain in dollars, first in first out", value: usd(t.gainUsd) },
          ],
        },
        {
          title: "Gains in rand",
          lines: [
            { label: "Gains", value: zar(t.gainsZar) },
            { label: "Losses", value: zar(t.lossesZar) },
            { label: "Net gain", value: zar(t.netZar) },
            { label: "Other taxable income entered", value: zar(t.otherIncomeZar) },
          ],
        },
        {
          title: "Tax, read as trading income",
          lines: [
            { label: "Added to taxable income", value: zar(t.revenue.addedZar) },
            { label: "Estimated tax from crypto", value: zar(t.revenue.taxZar), strong: true },
          ],
        },
        {
          title: "Tax, read as a capital gain",
          lines: [
            { label: "Net gain less the R50,000 annual exclusion", value: zar(t.capital.afterExclusionZar) },
            { label: "Included at 40%", value: zar(t.capital.includedZar) },
            { label: "Estimated tax from crypto", value: zar(t.capital.taxZar), strong: true },
            { label: "Capital loss to carry forward", value: zar(t.capital.lossCarriedZar) },
          ],
        },
      ],
      notes: [
        "SARS decides between trading income and a capital gain by frequency, intent and business-like conduct; its draft crypto guide says frequent Solana trading often points to income.",
        "Gains are worked out in dollars, first in first out across the wallets read as one person; the 45-day loss rule and ring-fencing of trading losses are not applied.",
        "Sales whose cost was not found are counted at zero cost.",
      ],
      rateSource: `${ZA_USD_RATE.label}, R${ZA_USD_RATE.rate.toFixed()} per dollar`,
    };
  }
  if (input.country === "GB") {
    const uk = computeUk2026(
      { wallets: input.wallets, events: input.events, opening },
      hmrcUsdMonthly(),
      ukInputs(input),
    );
    const t = uk.totals;
    return {
      title: `Owo Ledger tax summary, ${uk2026.name}`,
      period: "6 Apr 2026 to 5 Apr 2027",
      wallets,
      sections: [
        {
          title: "Sales",
          lines: [
            { label: "Sales counted", value: String(uk.counts.sales) },
            {
              label: "Sales with cost not found",
              value: String(uk.counts.unknownCost + uk.counts.partialCost),
            },
            { label: "Sales with no price", value: String(uk.counts.unpriced) },
          ],
        },
        {
          title: "Capital gains",
          lines: [
            { label: "Gains", value: gbp(t.gainsGbp) },
            { label: "Losses", value: gbp(t.lossesGbp) },
            { label: "Net gains", value: gbp(t.netGbp) },
            { label: "Losses brought forward used", value: gbp(t.lossesBroughtForwardUsedGbp) },
            { label: "Annual exempt amount used", value: gbp(t.allowanceUsedGbp) },
            { label: "Taxable gains", value: gbp(t.chargeableGbp) },
            { label: "Taxed at 18%", value: gbp(t.at18Gbp) },
            { label: "Taxed at 24%", value: gbp(t.at24Gbp) },
            { label: "Estimated Capital Gains Tax", value: gbp(t.taxGbp), strong: true },
            { label: "Losses to carry forward", value: gbp(t.lossesCarriedForwardGbp) },
          ],
        },
        {
          title: "Listed, not taxed here",
          lines: [
            { label: "Tokens received as income", value: gbp(t.incomeGbp) },
            { label: "Coins sent to wallets outside the group", value: String(uk.outflows.length) },
          ],
        },
      ],
      notes: [
        "Sales are matched same day first, then with buys in the next 30 days, then from the pool at average cost (HMRC Cryptoassets Manual, CRYPTO22200).",
        "The estimate assumes the whole £37,700 basic rate band is free. Other income moves gains into the 24% rate.",
        "Sales whose cost was not found are counted at zero cost.",
      ],
      rateSource: `${hmrcUsdMonthly().source}, read ${hmrcUsdMonthly().retrieved}`,
    };
  }

  const ng = computeNg2026(
    readLedger({ wallets: input.wallets, events: input.events, opening }),
    cbnNfem(),
    ngInputs(input),
  );
  const t = ng.totals;
  return {
    title: `Owo Ledger tax summary, ${ng2026.name}`,
    period: "1 Jan to 31 Dec 2026",
    wallets,
    sections: [
      {
        title: "Sales",
        lines: [
          { label: "Sales counted", value: String(ng.counts.sales) },
          {
            label: "Sales with cost not found",
            value: String(ng.counts.unknownCost + ng.counts.partialCost),
          },
          { label: "Sales with no price", value: String(ng.counts.unpriced) },
          { label: "Gain in dollars, first in first out", value: usd(t.gainUsd) },
        ],
      },
      {
        title: "Gains in naira",
        lines: [
          { label: "Gains", value: ngn(t.gainsNgn) },
          { label: "Losses", value: ngn(t.lossesNgn) },
          { label: "Net gains", value: ngn(t.netNgn) },
          { label: "Losses brought forward used", value: ngn(t.lossesBroughtForwardUsedNgn) },
          { label: "Chargeable gains", value: ngn(t.chargeableGainsNgn) },
          { label: "Losses to carry forward", value: ngn(t.lossesCarriedForwardNgn) },
          { label: "Crypto income", value: ngn(t.cryptoIncomeNgn) },
        ],
      },
      {
        title: "Tax",
        lines: [
          { label: "Other taxable income entered", value: ngn(t.otherIncomeNgn) },
          { label: "Total taxable income", value: ngn(t.totalIncomeNgn) },
          ...ng.bands
            .filter((b) => b.taxed.gt(0))
            .map((b) => ({
              label: `${ngn(b.from)} to ${b.to === null ? "above" : ngn(b.to)} at ${pct(b.rate)}`,
              value: ngn(b.tax),
            })),
          { label: "Tax on total income", value: ngn(t.taxOnTotalNgn) },
          { label: "Tax on other income alone", value: ngn(t.taxOnOtherIncomeNgn) },
          { label: "Estimated tax from crypto", value: ngn(t.cryptoTaxNgn), strong: true },
        ],
      },
    ],
    notes: [
      "Gains are worked out in dollars, first in first out across the wallets read as one person, and each sale's gain is converted at the CBN NFEM rate of its day (NRS Information Circular 2026/21, 9.3).",
      "Sales whose cost was not found are counted at zero cost.",
    ],
    rateSource: `${cbnNfem().source}, read ${cbnNfem().retrieved}`,
  };
}
