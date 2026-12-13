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
