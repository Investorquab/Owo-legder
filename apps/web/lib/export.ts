// The disposal list as CSV: one row per sale, raw numbers, every source named.
import {
  cbnNfem,
  computeNg2026,
  computeUk2026,
  computeZa2027,
  hmrcUsdMonthly,
  type PriceSource,
  readLedger,
} from "@owo/core";
import { type BuildInput, ngInputs, ukInputs, zaInputs } from "./report";

const NOTE =
  "Owo Ledger estimate under NRS Information Circular 2026/21 and the Nigeria Tax Act 2025. Not tax advice. Powered by CoinGecko API (https://www.coingecko.com/en/api/); naira rates from the CBN NFEM table.";

/** Quotes a cell, and stops a spreadsheet from reading text as a formula. */
export function cell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  const numeric = /^-?\d+(\.\d+)?$/.test(s);
  if (!numeric && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) || s.startsWith("'") ? `"${s.replaceAll('"', '""')}"` : s;
}

function source(p: PriceSource): string {
  switch (p.kind) {
    case "trade":
      return "trade price";
    case "candle":
      return `pool minute candle ${p.pool} ${new Date(p.minute * 1000).toISOString()}`;
    case "nil":
      return `nil: ${p.evidence}${p.pool ? ` (pool ${p.pool})` : ""}`;
    default:
      return "no price found";
  }
}

export const CSV_HEADER = [
  "date_lagos",
  "time_utc",
  "wallet",
  "wallet_address",
  "token",
  "mint",
  "quantity",
  "proceeds_usd",
  "cost_usd",
  "cost_status",
  "cost_from_wallet",
  "gain_usd",
  "ngn_per_usd",
  "rate_date",
  "gain_ngn",
  "price_source",
  "transaction",
  "rules",
];

const UK_NOTE =
  "Owo Ledger estimate under the HMRC Cryptoassets Manual (same day, 30 day and pool rules) for 6 Apr 2026 to 5 Apr 2027. Not tax advice. Powered by CoinGecko API (https://www.coingecko.com/en/api/); pound rates from HMRC's monthly exchange rates.";

export const UK_CSV_HEADER = [
  "date_uk",
  "time_utc",
  "wallet",
  "wallet_address",
  "token",
  "mint",
  "quantity",
  "proceeds_usd",
  "usd_per_gbp",
  "rate_month",
  "proceeds_gbp",
  "cost_gbp",
  "cost_status",
  "unknown_cost_quantity",
  "gain_gbp",
  "matched_with",
  "price_source",
  "transaction",
  "rules",
];

function ukCsv(input: BuildInput): string {
  const labels = new Map(input.wallets.map((w) => [w.address, w.label]));
  const uk = computeUk2026(
    { wallets: input.wallets, events: input.events, opening: input.opening ?? [] },
    hmrcUsdMonthly(),
    ukInputs(input),
  );
  const lines = [cell(UK_NOTE), UK_CSV_HEADER.join(",")];
  for (const r of [...uk.rows].sort((a, b) => a.disposal.trade.time - b.disposal.trade.time)) {
    const d = r.disposal;
    lines.push(
      [
        r.date,
        new Date(d.trade.time * 1000).toISOString(),
        labels.get(d.trade.wallet) ?? "",
        d.trade.wallet,
        d.trade.symbol,
        d.trade.mint,
        d.trade.qty.toFixed(),
        r.proceedsUsd?.toDecimalPlaces(6).toFixed() ?? null,
        r.rate.rate.toFixed(),
        r.rate.date.slice(0, 7),
        d.trade.gbp?.toDecimalPlaces(6).toFixed() ?? null,
        d.costGbp.toDecimalPlaces(6).toFixed(),
        r.costStatus,
        d.unknownQty.toFixed(),
        d.gainGbp?.toDecimalPlaces(6).toFixed() ?? null,
        [...new Set(d.parts.map((p) => p.rule))].join(" "),
        source(r.price),
        r.sig,
        r.rules.join(" "),
      ]
        .map(cell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export function disposalCsv(input: BuildInput): string {
  if (input.country === "GB") return ukCsv(input);
  if (input.country === "ZA") return zaCsv(input);
  const labels = new Map(input.wallets.map((w) => [w.address, w.label]));
  const reading = readLedger({ wallets: input.wallets, events: input.events, opening: input.opening ?? [] });
  const ng = computeNg2026(reading, cbnNfem(), ngInputs(input));
  const lines = [cell(NOTE), CSV_HEADER.join(",")];
  for (const r of [...ng.rows].sort((a, b) => a.disposal.time - b.disposal.time)) {
    const d = r.disposal;
    const other = d.slices.find((s) => s.wallet !== null && s.wallet !== d.wallet)?.wallet ?? null;
    lines.push(
      [
        r.date,
        new Date(d.time * 1000).toISOString(),
        labels.get(d.wallet) ?? "",
        d.wallet,
        d.symbol,
        d.mint,
        d.qty.toFixed(),
        d.proceedsUsd?.toDecimalPlaces(6).toFixed() ?? null,
        d.costStatus === "unknown" ? null : d.costUsd.toDecimalPlaces(6).toFixed(),
        d.costStatus,
        other ? (labels.get(other) ?? other) : null,
        d.gainUsd?.toDecimalPlaces(6).toFixed() ?? null,
        r.rate.rate.toFixed(),
        r.rate.date,
        r.gainNgn?.toDecimalPlaces(2).toFixed() ?? null,
        source(d.price),
        d.sig,
        r.rules.join(" "),
      ]
        .map(cell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

const ZA_NOTE =
  "Owo Ledger estimate under SARS rules for 1 Mar 2026 to 28 Feb 2027 (barter swaps, first in first out). Not tax advice. Powered by CoinGecko API (https://www.coingecko.com/en/api/); rand at SARS's average rate for the 12 months to November 2026, provisional.";

export const ZA_CSV_HEADER = [
  "date_sa",
  "time_utc",
  "wallet",
  "wallet_address",
  "token",
  "mint",
  "quantity",
  "proceeds_usd",
  "cost_usd",
  "cost_status",
  "cost_from_wallet",
  "gain_usd",
  "zar_per_usd",
  "gain_zar",
  "price_source",
  "transaction",
  "rules",
];

function zaCsv(input: BuildInput): string {
  const labels = new Map(input.wallets.map((w) => [w.address, w.label]));
  const reading = readLedger({ wallets: input.wallets, events: input.events, opening: input.opening ?? [] });
  const za = computeZa2027(reading, zaInputs(input));
  const lines = [cell(ZA_NOTE), ZA_CSV_HEADER.join(",")];
  for (const r of [...za.rows].sort((a, b) => a.disposal.time - b.disposal.time)) {
    const d = r.disposal;
    const other = d.slices.find((s) => s.wallet !== null && s.wallet !== d.wallet)?.wallet ?? null;
    lines.push(
      [
        r.date,
        new Date(d.time * 1000).toISOString(),
        labels.get(d.wallet) ?? "",
        d.wallet,
        d.symbol,
        d.mint,
        d.qty.toFixed(),
        d.proceedsUsd?.toDecimalPlaces(6).toFixed() ?? null,
        d.costStatus === "unknown" ? null : d.costUsd.toDecimalPlaces(6).toFixed(),
        d.costStatus,
        other ? (labels.get(other) ?? other) : null,
        d.gainUsd?.toDecimalPlaces(6).toFixed() ?? null,
        za.rate.rate.toFixed(),
        r.gainZar?.toDecimalPlaces(2).toFixed() ?? null,
        source(d.price),
        d.sig,
        r.rules.join(" "),
      ]
        .map(cell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}
