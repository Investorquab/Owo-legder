import { D, type Decimal } from "./money";

export interface RateRow {
  /** YYYY-MM-DD, the business day the rate was published for. */
  date: string;
  rate: Decimal;
}

export interface RateTable {
  id: string;
  /** Home currency units per one unit of the base currency (for example NGN per USD). */
  pair: string;
  source: string;
  /** When the table was downloaded from its source, ISO date. */
  retrieved: string;
  rows: RateRow[];
}

export interface RateUsed {
  table: string;
  /** The date asked for. */
  asked: string;
  /** The date whose rate was used. Earlier than `asked` on weekends and holidays. */
  date: string;
  rate: Decimal;
}

export class RateGapError extends Error {}

/**
 * The rate for a date, or for the last business day before it when the source has no row
 * (weekends and holidays). Refuses gaps longer than `maxGapDays`, so a stale table fails loudly.
 */
export function rateOn(table: RateTable, date: string, maxGapDays = 7): RateUsed {
  let found: RateRow | undefined;
  for (const row of table.rows) {
    if (row.date <= date && (!found || row.date > found.date)) found = row;
  }
  if (!found) throw new RateGapError(`${table.id} has no rate on or before ${date}`);
  const gap = (Date.parse(date) - Date.parse(found.date)) / 86_400_000;
  if (gap > maxGapDays) {
    throw new RateGapError(`${table.id}: last rate before ${date} is ${found.date}, ${gap} days earlier`);
  }
  return { table: table.id, asked: date, date: found.date, rate: found.rate };
}

/** Parses "date,rate" CSV text (header row optional) into a table. */
export function parseRateCsv(text: string, meta: Omit<RateTable, "rows">): RateTable {
  const rows: RateRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    const [date, rate] = line.split(",").map((s) => s.trim());
    if (!date || !rate || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    rows.push({ date, rate: D(rate) });
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : 1));
  return { ...meta, rows };
}

/** The calendar date of a unix time in a fixed UTC offset, as YYYY-MM-DD. */
export function localDate(unixSeconds: number, utcOffsetMinutes: number): string {
  return new Date((unixSeconds + utcOffsetMinutes * 60) * 1000).toISOString().slice(0, 10);
}

/**
 * The rate for the calendar month that holds `date`, from a table with one row per month dated
 * the 1st (HMRC monthly rates). Refuses a month the table does not have, so a missing month is
 * never filled with a neighbour's rate.
 */
export function monthlyRateOn(table: RateTable, date: string): RateUsed {
  const month = `${date.slice(0, 7)}-01`;
  const row = table.rows.find((r) => r.date === month);
  if (!row) throw new RateGapError(`${table.id} has no rate for the month of ${date}`);
  return { table: table.id, asked: date, date: row.date, rate: row.rate };
}

/** The calendar date of a unix time in an IANA time zone (for example Europe/London), as YYYY-MM-DD. */
export function zonedDate(unixSeconds: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(unixSeconds * 1000));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
