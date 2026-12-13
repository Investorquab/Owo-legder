// The rate tables in this copy end on a date. A sale after it has no rate, so it is left out
// of the report with a notice, instead of failing the whole page. Refresh the tables to move it.
import { type ChainEvent, cbnNfem, hmrcUsdMonthly } from "@owo/core";
import { day } from "./format";
import type { Country } from "./report";

const DAY_MS = 86_400_000;

function lastDate(rows: { date: string }[]): string {
  return (
    rows
      .map((r) => r.date)
      .sort()
      .at(-1) ?? ""
  );
}

/** The first moment with no usable rate, and the last date that has one, for a country. */
export function ratesEnd(country: Country): { cutoffMs: number; lastDay: string; table: string } {
  if (country === "ZA") {
    // One average rate covers the whole 2027 year of assessment, which ends on 28 Feb 2027.
    const cutoffMs = Date.parse("2027-03-01T00:00:00+02:00");
    return { cutoffMs, lastDay: "28 Feb 2027", table: "SARS average rate" };
  }
  if (country === "GB") {
    const last = lastDate(hmrcUsdMonthly().rows); // first day of the last month covered
    const d = new Date(`${last}T00:00:00Z`);
    const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); // London is on GMT in winter
    return {
      cutoffMs: next,
      lastDay: day(new Date(next - DAY_MS).toISOString().slice(0, 10)),
      table: "HMRC monthly rate table",
    };
  }
  const last = lastDate(cbnNfem().rows);
  // rateOn allows a gap of up to 7 days; Lagos is UTC+1.
  const cutoffMs = Date.parse(`${last}T00:00:00+01:00`) + 8 * DAY_MS;
  return {
    cutoffMs,
    lastDay: day(new Date(cutoffMs - DAY_MS).toISOString().slice(0, 10)),
    table: "CBN rate table",
  };
}

export interface RatesClip {
  events: ChainEvent[];
  /** Set when sales were left out: how many, and the last day counted. */
  cut: { sales: number; lastDay: string; table: string } | null;
}

export function clipToRates(events: ChainEvent[], country: Country): RatesClip {
  const end = ratesEnd(country);
  const kept = events.filter((e) => e.time * 1000 < end.cutoffMs);
  const sales = events.filter((e) => e.kind === "swap" && e.time * 1000 >= end.cutoffMs).length;
  return { events: kept, cut: sales > 0 ? { sales, lastDay: end.lastDay, table: end.table } : null };
}
