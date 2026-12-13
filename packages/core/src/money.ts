import Decimal from "decimal.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_EVEN });

export { Decimal };
export type Dec = Decimal;

export const ZERO = new Decimal(0);

/** Builds a Decimal from a string or number. Strings are preferred for amounts read from APIs. */
export function D(v: Decimal.Value): Decimal {
  return new Decimal(v);
}

export function sum(values: Iterable<Decimal>): Decimal {
  let total = ZERO;
  for (const v of values) total = total.plus(v);
  return total;
}

/** Quantities below this are treated as dust left over from division. */
export const DUST = new Decimal("1e-12");

export function isDust(v: Decimal): boolean {
  return v.abs().lt(DUST);
}
