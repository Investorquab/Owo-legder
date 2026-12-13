import { type Decimal, ZERO } from "../money";

/** A band: the width of income it covers (null for "everything above") and its rate. */
export type Band = readonly [width: number | null, rate: number];

export interface BandLine {
  from: Decimal;
  to: Decimal | null;
  rate: number;
  taxed: Decimal;
  tax: Decimal;
}

/** Progressive tax on `income`, band by band. */
export function bandTax(income: Decimal, bands: readonly Band[]): { tax: Decimal; lines: BandLine[] } {
  let floor = ZERO;
  let tax = ZERO;
  const lines: BandLine[] = [];
  for (const [width, rate] of bands) {
    const top = width === null ? null : floor.plus(width);
    const taxed = income.lte(floor)
      ? ZERO
      : top === null || income.lt(top)
        ? income.minus(floor)
        : top.minus(floor);
    const t = taxed.times(rate);
    lines.push({ from: floor, to: top, rate, taxed, tax: t });
    tax = tax.plus(t);
    if (top === null) break;
    floor = top;
  }
  return { tax, lines };
}
