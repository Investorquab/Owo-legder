// The disposal list as CSV: one row per sale, raw numbers, every source named.
import { cbnNfem, computeNg2026, D, type PriceSource, readLedger } from "@owo/core";
import type { BuildInput } from "./report";

const NOTE =
  "Owo Ledger estimate under NRS Information Circular 2026/21 and the Nigeria Tax Act 2025. Not tax advice. Data by CoinGecko API; naira rates from the CBN NFEM table.";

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
      return `nil: ${p.evidence}`;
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

export function disposalCsv(input: BuildInput): string {
  const labels = new Map(input.wallets.map((w) => [w.address, w.label]));
  const reading = readLedger({ wallets: input.wallets, events: input.events, opening: input.opening ?? [] });
  const ng = computeNg2026(
    reading,
    cbnNfem(),
    input.otherIncomeNgn ? { otherIncomeNgn: D(input.otherIncomeNgn) } : {},
  );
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
