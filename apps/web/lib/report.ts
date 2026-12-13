// Turns the engine's output into a plain view model: strings only, safe to send to the browser.
import {
  type ChainEvent,
  cbnNfem,
  computeNg2026,
  computeUk2026,
  computeZa2027,
  D,
  foundCost,
  type GroupWallet,
  hmrcUsdMonthly,
  localDate,
  type NgInputs,
  ng2026,
  type OpeningLot,
  type PriceCheck,
  type PriceSource,
  type Proof,
  readLedger,
  sum,
  type UkInputs,
  type UkReport,
  uk2026,
  ZA_USD_RATE,
  type ZaInputs,
  za2027,
} from "@owo/core";
import { suggestWallets } from "@owo/sources";
import { day, gbp, ngn, ngnRate, qty, short, usd, zar } from "./format";
import { historyFromText } from "./history";

export type DataKind = "example" | "live" | "sample";
export type Country = "NG" | "GB" | "ZA";

/** Reads the country from a report link's c parameter: uk, za, else Nigeria. */
export function countryFrom(c: unknown): Country {
  return c === "uk" ? "GB" : c === "za" ? "ZA" : "NG";
}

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
  /** Times the group sent coins to it, and received coins from it. */
  sent: number;
  received: number;
}

/** A wallet outside the group that coins went to or came from, for the person to label. */
export interface OutsideView {
  address: string;
  short: string;
  sent: number;
  received: number;
  tokens: string[];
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
  /** Gain in the currency the rules work in: dollars for Nigeria, pounds for the UK. */
  gain: string;
  /** Last column: the gain in naira for Nigeria, the matching rule for the UK. */
  home: string;
  loss: boolean;
  costStatus: "known" | "partial" | "unknown";
  /** Label of the other group wallet where the cost was paid, when it was. */
  costFrom: string | null;
  priceText: string;
  rateText: string;
  rules: string[];
  sig: string;
  /** The trade price checked against its pool's minute candle, when it was. */
  check: { inside: boolean; text: string } | null;
}

export interface ReportView {
  kind: DataKind;
  country: Country;
  place: string;
  packName: string;
  period: string;
  columns: { gain: string; home: string; homeShort: string };
  wallets: WalletView[];
  suggestions: SuggestionView[];
  /** Wallets outside the group, busiest first (at most 12), and how many there are in all. */
  outside: { list: OutsideView[]; total: number };
  /** Moves between group wallets where only one side was seen. */
  unpaired: number;
  found: {
    before: number;
    after: number;
    found: number;
    sales: number;
    /** "count": whole sales with any unknown part. "share": each sale by its unknown share (UK pool). */
    measure: "count" | "share";
    /** Sales at unknown cost with no purchase on record in the history read; never counted as found. */
    noRecord: number;
    /** Where the history read starts, for live wallets ("1 Mar 2026"). */
    historyFrom: string | null;
    gainBefore: string;
    gainAfter: string;
    gainLabel: string;
    gainNote: string;
    steps: StepView[];
  };
  tax: {
    cryptoTax: string;
    note: string;
    chargeable: string;
    net: string;
    carried: string;
    otherIncome: string;
    gainUsd: string;
    unpriced: number;
  };
  rows: RowView[];
  /** Trade prices checked against their pool's minute candle, and how many sat inside it. */
  checks: { total: number; inside: number };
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
      return `Nil, no market: ${p.evidence}${p.pool ? ` (pool ${short(p.pool)})` : ""}`;
    default:
      return "No price found";
  }
}

export interface BuildInput {
  kind: DataKind;
  wallets: GroupWallet[];
  events: ChainEvent[];
  opening?: OpeningLot[];
  /** Other taxable income for the year in the pack's home currency: naira for Nigeria, pounds after the personal allowance for the UK. */
  otherIncome?: string;
  /** Wallets whose SOL moves were read only in part. */
  partialSol?: string[];
  country?: Country;
  /** For the sample trader: read live just now, or the dated snapshot. */
  sample?: { source: "live" | "snapshot"; asOf: string };
  /** Sales left out because they fall after the rate table in this copy. */
  ratesCut?: { sales: number; lastDay: string; table: string } | null;
}

/** A plain amount from a link: digits with up to two decimals. Anything else is ignored. */
export function incomeFrom(v: unknown): string | undefined {
  if (typeof v !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(v)) return undefined;
  return D(v).gt(0) ? v : undefined;
}

export function ngInputs(input: BuildInput): NgInputs {
  return input.otherIncome ? { otherIncomeNgn: D(input.otherIncome) } : {};
}

export function ukInputs(input: BuildInput): UkInputs {
  return input.otherIncome ? { taxableIncomeGbp: D(input.otherIncome) } : {};
}

export function zaInputs(input: BuildInput): ZaInputs {
  return input.otherIncome ? { otherIncomeZar: D(input.otherIncome) } : {};
}

export function buildReport(input: BuildInput): ReportView {
  return input.country === "GB" ? buildUk(input) : input.country === "ZA" ? buildZa(input) : buildNg(input);
}

function walletViews(wallets: GroupWallet[], salesBy: Map<string, number>): WalletView[] {
  return wallets.map((w) => ({
    address: w.address,
    short: short(w.address),
    label: w.label,
    proof: w.proof,
    sales: salesBy.get(w.address) ?? 0,
  }));
}

function checksBy(events: ChainEvent[]): Map<string, PriceCheck> {
  const m = new Map<string, PriceCheck>();
  for (const e of events) if (e.kind === "swap" && e.priceCheck) m.set(e.id, e.priceCheck);
  return m;
}

function checkView(c: PriceCheck | undefined): RowView["check"] {
  if (!c) return null;
  return {
    inside: c.inside,
    text: `$${c.price} per token; the pool's candle for that minute ran from $${D(c.low).toSignificantDigits(6)} to $${D(c.high).toSignificantDigits(6)}${c.inside ? "" : ", so this price is outside it"}`,
  };
}

function checkCount(rows: RowView[]): { total: number; inside: number } {
  const checked = rows.filter((r) => r.check);
  return { total: checked.length, inside: checked.filter((r) => r.check?.inside).length };
}

function outsideView(wallets: GroupWallet[], events: ChainEvent[]): { list: OutsideView[]; total: number } {
  const read = wallets.filter((w) => w.proof !== "unproven");
  const all = suggestWallets(read, events, 1);
  const tokens = new Map<string, Set<string>>();
  for (const e of events)
    if (e.kind === "transfer")
      tokens.set(e.counterparty, (tokens.get(e.counterparty) ?? new Set()).add(e.leg.symbol));
  return {
    list: all.slice(0, 12).map((s) => ({
      address: s.address,
      short: short(s.address),
      sent: s.sent,
      received: s.received,
      tokens: [...(tokens.get(s.address) ?? [])].slice(0, 4),
    })),
    total: all.length,
  };
}

function unpairedMoves(wallets: GroupWallet[], events: ChainEvent[], opening: OpeningLot[]): number {
  return readLedger({ wallets, events, opening }).moves.filter((m) => !m.paired).length;
}

function suggestionViews(wallets: GroupWallet[], events: ChainEvent[]): SuggestionView[] {
  return suggestWallets(
    wallets.filter((w) => w.proof !== "unproven"),
    events,
  ).map((s) => ({ ...s, short: short(s.address) }));
}

const byDateDesc = (a: RowView, b: RowView) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

function buildNg(input: BuildInput): ReportView {
  const { wallets, events } = input;
  const opening = input.opening ?? [];
  const labels = new Map(wallets.map((w) => [w.address, w.label]));
  const inYear = (t: number) => {
    const d = localDate(t, ng2026.utcOffsetMinutes);
    return d >= ng2026.taxYear.start && d <= ng2026.taxYear.end;
  };

  const fc = foundCost(wallets, events, inYear, opening);
  const reading = readLedger({ wallets, events, opening });
  const ng = computeNg2026(reading, cbnNfem(), ngInputs(input));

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
        gain: usd(d.gainUsd),
        home: ngn(r.gainNgn),
        loss: d.gainUsd?.lt(0) ?? false,
        costStatus: d.costStatus,
        costFrom: other?.wallet ? (labels.get(other.wallet) ?? short(other.wallet)) : null,
        priceText: priceText(d.price),
        rateText: `${ngnRate(r.rate.rate.toString())} per dollar, CBN rate of ${day(r.rate.date)}`,
        rules: r.rules,
        sig: d.sig,
        check: checkView(checksBy(input.events).get(d.eventId)),
      };
    })
    .sort(byDateDesc);

  return {
    kind: input.kind,
    country: "NG",
    place: "Nigeria",
    packName: ng2026.name,
    period: "1 Jan to 31 Dec 2026",
    columns: { gain: "Gain", home: "Gain in naira", homeShort: "Naira" },
    wallets: walletViews(wallets, salesBy),
    suggestions: suggestionViews(wallets, events),
    outside: outsideView(wallets, events),
    unpaired: unpairedMoves(wallets, events, input.opening ?? []),
    found: {
      before: fc.singleWallet.unknownCostSales,
      after: fc.group.unknownCostSales,
      found: fc.singleWallet.unknownCostSales - fc.group.unknownCostSales,
      sales: fc.group.sales,
      measure: "count",
      noRecord: fc.group.noRecordSales,
      historyFrom: input.kind === "example" ? null : historyFromText(),
      gainBefore: usd(fc.singleWallet.gainUsd),
      gainAfter: usd(fc.group.gainUsd),
      gainLabel: "Gain in dollars",
      gainNote: `Across ${fc.group.sales} ${fc.group.sales === 1 ? "sale" : "sales"}, first in first out over all your wallets.`,
      steps: fc.steps.map((s) => ({
        label: s.wallet.label,
        found: s.found,
        unknownAfter: s.unknownCostSales,
      })),
    },
    tax: {
      cryptoTax: ngn(ng.totals.cryptoTaxNgn),
      note: `On ${ngn(ng.totals.chargeableGainsNgn)} of net gains at the CBN rate of each sale day, with other income of ${ngn(ng.totals.otherIncomeNgn)}.`,
      chargeable: ngn(ng.totals.chargeableGainsNgn),
      net: ngn(ng.totals.netNgn),
      carried: ngn(ng.totals.lossesCarriedForwardNgn),
      otherIncome: ngn(ng.totals.otherIncomeNgn),
      gainUsd: usd(ng.totals.gainUsd),
      unpriced: ng.counts.unpriced,
    },
    rows,
    checks: checkCount(rows),
    rules: ng2026.rules.map((r) => ({ id: r.id, text: r.text, source: r.source })),
    rateSource: `${cbnNfem().source}, read ${cbnNfem().retrieved}`,
    moves: reading.moves.length,
  };
}

function buildZa(input: BuildInput): ReportView {
  const { wallets, events } = input;
  const opening = input.opening ?? [];
  const labels = new Map(wallets.map((w) => [w.address, w.label]));
  const inYear = (t: number) => {
    const d = localDate(t, za2027.utcOffsetMinutes);
    return d >= za2027.taxYear.start && d <= za2027.taxYear.end;
  };
  const fc = foundCost(wallets, events, inYear, opening);
  const reading = readLedger({ wallets, events, opening });
  const za = computeZa2027(reading, zaInputs(input));
  const rate = ZA_USD_RATE.rate.toString();

  const salesBy = new Map<string, number>();
  for (const r of za.rows) salesBy.set(r.disposal.wallet, (salesBy.get(r.disposal.wallet) ?? 0) + 1);

  const rows: RowView[] = za.rows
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
        gain: usd(d.gainUsd),
        home: zar(r.gainZar),
        loss: d.gainUsd?.lt(0) ?? false,
        costStatus: d.costStatus,
        costFrom: other?.wallet ? (labels.get(other.wallet) ?? short(other.wallet)) : null,
        priceText: priceText(d.price),
        rateText: `R${rate} per dollar, ${ZA_USD_RATE.label}`,
        rules: r.rules,
        sig: d.sig,
        check: checkView(checksBy(input.events).get(d.eventId)),
      };
    })
    .sort(byDateDesc);

  const t = za.totals;
  return {
    kind: input.kind,
    country: "ZA",
    place: "South Africa",
    packName: za2027.name,
    period: "1 Mar 2026 to 28 Feb 2027",
    columns: { gain: "Gain", home: "Gain in rand", homeShort: "Rand" },
    wallets: walletViews(wallets, salesBy),
    suggestions: suggestionViews(wallets, events),
    outside: outsideView(wallets, events),
    unpaired: unpairedMoves(wallets, events, opening),
    found: {
      before: fc.singleWallet.unknownCostSales,
      after: fc.group.unknownCostSales,
      found: fc.singleWallet.unknownCostSales - fc.group.unknownCostSales,
      sales: fc.group.sales,
      measure: "count",
      noRecord: fc.group.noRecordSales,
      historyFrom: input.kind === "example" ? null : historyFromText(),
      gainBefore: usd(fc.singleWallet.gainUsd),
      gainAfter: usd(fc.group.gainUsd),
      gainLabel: "Gain in dollars",
      gainNote: `Across ${fc.group.sales} ${fc.group.sales === 1 ? "sale" : "sales"}, first in first out over all your wallets.`,
      steps: fc.steps.map((s) => ({
        label: s.wallet.label,
        found: s.found,
        unknownAfter: s.unknownCostSales,
      })),
    },
    tax: {
      cryptoTax: zar(t.revenue.taxZar),
      note: `As trading income, which SARS's draft guide says frequent Solana trading often is. As a capital gain instead: ${zar(t.capital.taxZar)} (${zar(t.netZar)} net, less R50,000, 40% included). Other income ${zar(t.otherIncomeZar)}.`,
      chargeable: zar(t.revenue.addedZar),
      net: zar(t.netZar),
      carried: zar(t.capital.lossCarriedZar),
      otherIncome: zar(t.otherIncomeZar),
      gainUsd: usd(t.gainUsd),
      unpriced: za.counts.unpriced,
    },
    rows,
    checks: checkCount(rows),
    rules: za2027.rules.map((r) => ({ id: r.id, text: r.text, source: r.source })),
    rateSource: ZA_USD_RATE.label,
    moves: reading.moves.length,
  };
}

const MATCH_TEXT = {
  "same-day": "Same day",
  "thirty-day": "Next 30 days",
  pool: "Pool",
  "no-holding": "Not held",
};

function ukReport(input: BuildInput, wallets: GroupWallet[]): UkReport {
  return computeUk2026(
    { wallets, events: input.events, opening: input.opening ?? [] },
    hmrcUsdMonthly(),
    ukInputs(input),
  );
}

/**
 * Sales at unknown cost under the UK rules, each sale counted by the share of it with no known
 * cost. In the pool most sales are a little unknown when any unit came in from outside, so a
 * whole-sale count would rise as wallets join even while the unknown amount falls.
 */
const unknownShare = (r: UkReport) =>
  Math.round(
    r.rows.reduce(
      (n, x) =>
        x.disposal.trade.qty.isZero() ? n : n + Number(x.disposal.unknownQty.div(x.disposal.trade.qty)),
      0,
    ),
  );

function buildUk(input: BuildInput): ReportView {
  const { wallets, events } = input;
  const labels = new Map(wallets.map((w) => [w.address, w.label]));
  const proven = wallets.filter((w) => w.proof !== "unproven");
  const uk = ukReport(input, wallets);
  // Each proven wallet read alone, the way a single-wallet tool reads it.
  const singles = proven.map((w) => ukReport(input, [{ ...w, proof: "signed" }]));
  const before = singles.reduce((n, r) => n + unknownShare(r), 0);
  const after = unknownShare(uk);
  const netBefore = sum(singles.map((r) => r.totals.netGbp));

  const salesBy = new Map<string, number>();
  for (const r of uk.rows)
    salesBy.set(r.disposal.trade.wallet, (salesBy.get(r.disposal.trade.wallet) ?? 0) + 1);

  const rows: RowView[] = uk.rows
    .map((r) => {
      const d = r.disposal;
      const rules = [...new Set(d.parts.map((p) => MATCH_TEXT[p.rule]))];
      return {
        id: r.eventId,
        date: r.date,
        dateText: day(r.date),
        wallet: labels.get(d.trade.wallet) ?? short(d.trade.wallet),
        symbol: d.trade.symbol,
        qty: qty(d.trade.qty),
        proceeds: gbp(d.trade.gbp),
        cost: r.costStatus === "unknown" ? "Unknown" : gbp(d.costGbp),
        gain: gbp(d.gainGbp),
        home: rules.join(", "),
        loss: d.gainGbp?.lt(0) ?? false,
        costStatus: r.costStatus,
        costFrom: null,
        priceText: `${priceText(r.price)}, ${usd(r.proceedsUsd)}`,
        rateText: `$${r.rate.rate.toString()} per pound, HMRC rate for ${monthName(r.rate.date)}`,
        rules: r.rules,
        sig: r.sig,
        check: checkView(checksBy(input.events).get(r.eventId)),
      };
    })
    .sort(byDateDesc);

  const t = uk.totals;
  const band = t.at24Gbp.gt(0) ? ` (${gbp(t.at18Gbp)} at 18%, ${gbp(t.at24Gbp)} at 24%)` : " at 18%";
  return {
    kind: input.kind,
    country: "GB",
    place: "United Kingdom",
    packName: uk2026.name,
    period: "6 Apr 2026 to 5 Apr 2027",
    columns: { gain: "Gain", home: "Matched with", homeShort: "Matched" },
    wallets: walletViews(wallets, salesBy),
    suggestions: suggestionViews(wallets, events),
    outside: outsideView(wallets, events),
    unpaired: unpairedMoves(wallets, events, input.opening ?? []),
    found: {
      before,
      after,
      found: Math.max(0, before - after),
      sales: uk.rows.length,
      measure: "share",
      noRecord: uk.rows.filter((r) => r.disposal.parts.some((p) => p.rule === "no-holding")).length,
      historyFrom: input.kind === "example" ? null : historyFromText(),
      gainBefore: gbp(netBefore),
      gainAfter: gbp(t.netGbp),
      gainLabel: "Net gain in pounds",
      gainNote: `Across ${uk.rows.length} ${uk.rows.length === 1 ? "sale" : "sales"}, same day, 30 day and pool rules over all your wallets.`,
      steps: [],
    },
    tax: {
      cryptoTax: gbp(t.taxGbp),
      note: t.chargeableGbp.gt(0)
        ? `On ${gbp(t.chargeableGbp)} of gains above the £3,000 allowance${band}, ${t.taxableIncomeGbp.gt(0) ? `, with taxable income of ${gbp(t.taxableIncomeGbp)} entered` : ", with no other income entered"}.`
        : `Net gains of ${gbp(t.netGbp)} are inside the £3,000 allowance.`,
      chargeable: gbp(t.chargeableGbp),
      net: gbp(t.netGbp),
      carried: gbp(t.lossesCarriedForwardGbp),
      otherIncome: gbp(t.taxableIncomeGbp),
      gainUsd: gbp(t.netGbp),
      unpriced: uk.counts.unpriced,
    },
    rows,
    checks: checkCount(rows),
    rules: uk2026.rules.map((r) => ({ id: r.id, text: r.text, source: r.source })),
    rateSource: `${hmrcUsdMonthly().source}, read ${hmrcUsdMonthly().retrieved}`,
    moves: readLedger({ wallets, events, opening: input.opening ?? [] }).moves.length,
  };
}

function monthName(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
