// Turns the engine's output into a plain view model: strings only, safe to send to the browser.
import {
  type ChainEvent,
  cbnNfem,
  computeNg2026,
  D,
  foundCost,
  type GroupWallet,
  localDate,
  ng2026,
  type OpeningLot,
  type PriceSource,
  type Proof,
  readLedger,
} from "@owo/core";
import { suggestWallets } from "@owo/sources";
import { day, ngn, ngnRate, qty, short, usd } from "./format";

export type DataKind = "example" | "live";

export interface WalletView {
  address: string;
  short: string;
  label: string;
  proof: Proof;
  /** Sales in the year made from this wallet. */
  sales: number;
}

export interface SuggestionView {
  address: string;
  short: string;
  count: number;
}

export interface StepView {
  label: string;
  found: number;
  unknownAfter: number;
}

export interface RowView {
  id: string;
  date: string;
  dateText: string;
  wallet: string;
  symbol: string;
  qty: string;
  proceeds: string;
  cost: string;
  gainUsd: string;
  gainNgn: string;
  loss: boolean;
  costStatus: "known" | "partial" | "unknown";
  /** Label of the other group wallet where the cost was paid, when it was. */
  costFrom: string | null;
  priceText: string;
  rateText: string;
  rules: string[];
  sig: string;
}

export interface ReportView {
  kind: DataKind;
  country: "NG";
  packName: string;
  period: string;
  wallets: WalletView[];
  suggestions: SuggestionView[];
  found: {
    before: number;
    after: number;
    found: number;
    sales: number;
    gainBefore: string;
    gainAfter: string;
    steps: StepView[];
  };
  tax: {
    cryptoTax: string;
    chargeable: string;
    net: string;
    carried: string;
    otherIncome: string;
    gainUsd: string;
    unpriced: number;
  };
  rows: RowView[];
  rules: Array<{ id: string; text: string; source: string }>;
  rateSource: string;
  moves: number;
}

function priceText(p: PriceSource): string {
  switch (p.kind) {
    case "trade":
      return "Trade price";
    case "candle":
      return "Pool minute candle";
    case "nil":
      return "Nil, no market";
    default:
      return "No price found";
  }
}

export interface BuildInput {
  kind: DataKind;
  wallets: GroupWallet[];
  events: ChainEvent[];
  opening?: OpeningLot[];
  otherIncomeNgn?: string;
}

export function buildReport(input: BuildInput): ReportView {
  const { wallets, events } = input;
  const opening = input.opening ?? [];
  const labels = new Map(wallets.map((w) => [w.address, w.label]));
  const inYear = (t: number) => {
    const d = localDate(t, ng2026.utcOffsetMinutes);
    return d >= ng2026.taxYear.start && d <= ng2026.taxYear.end;
  };

  const fc = foundCost(wallets, events, inYear, opening);
  const reading = readLedger({ wallets, events, opening });
  const ng = computeNg2026(
    reading,
    cbnNfem(),
    input.otherIncomeNgn ? { otherIncomeNgn: D(input.otherIncomeNgn) } : {},
  );

  const salesBy = new Map<string, number>();
  for (const r of ng.rows) salesBy.set(r.disposal.wallet, (salesBy.get(r.disposal.wallet) ?? 0) + 1);

  const rows: RowView[] = ng.rows
    .map((r) => {
      const d = r.disposal;
      const other = d.slices.find((s) => s.wallet !== null && s.wallet !== d.wallet);
      return {
        id: d.eventId,
        date: r.date,
        dateText: day(r.date),
        wallet: labels.get(d.wallet) ?? short(d.wallet),
        symbol: d.symbol,
        qty: qty(d.qty),
        proceeds: usd(d.proceedsUsd),
        cost: d.costStatus === "unknown" ? "Unknown" : usd(d.costUsd),
        gainUsd: usd(d.gainUsd),
        gainNgn: ngn(r.gainNgn),
        loss: d.gainUsd?.lt(0) ?? false,
        costStatus: d.costStatus,
        costFrom: other?.wallet ? (labels.get(other.wallet) ?? short(other.wallet)) : null,
        priceText: priceText(d.price),
        rateText: `${ngnRate(r.rate.rate.toString())} per dollar, CBN rate of ${day(r.rate.date)}`,
        rules: r.rules,
        sig: d.sig,
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return {
    kind: input.kind,
    country: "NG",
    packName: ng2026.name,
    period: "1 Jan to 31 Dec 2026",
    wallets: wallets.map((w) => ({
      address: w.address,
      short: short(w.address),
      label: w.label,
      proof: w.proof,
      sales: salesBy.get(w.address) ?? 0,
    })),
    suggestions: suggestWallets(
      wallets.filter((w) => w.proof !== "unproven"),
      events,
    ).map((s) => ({ address: s.address, short: short(s.address), count: s.count })),
    found: {
      before: fc.singleWallet.unknownCostSales,
      after: fc.group.unknownCostSales,
      found: fc.singleWallet.unknownCostSales - fc.group.unknownCostSales,
      sales: fc.group.sales,
      gainBefore: usd(fc.singleWallet.gainUsd),
      gainAfter: usd(fc.group.gainUsd),
      steps: fc.steps.map((s) => ({
        label: s.wallet.label,
        found: s.found,
        unknownAfter: s.unknownCostSales,
      })),
    },
    tax: {
      cryptoTax: ngn(ng.totals.cryptoTaxNgn),
      chargeable: ngn(ng.totals.chargeableGainsNgn),
      net: ngn(ng.totals.netNgn),
      carried: ngn(ng.totals.lossesCarriedForwardNgn),
      otherIncome: ngn(ng.totals.otherIncomeNgn),
      gainUsd: usd(ng.totals.gainUsd),
      unpriced: ng.counts.unpriced,
    },
    rows,
    rules: ng2026.rules.map((r) => ({ id: r.id, text: r.text, source: r.source })),
    rateSource: `${cbnNfem().source}, read ${cbnNfem().retrieved}`,
    moves: reading.moves.length,
  };
}
