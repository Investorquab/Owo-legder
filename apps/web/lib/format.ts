import { D, type Decimal } from "@owo/core";

function grouped(int: string): string {
  let out = "";
  for (let i = 0; i < int.length; i++) {
    if (i > 0 && (int.length - i) % 3 === 0) out += ",";
    out += int[i];
  }
  return out;
}

function fixed(v: Decimal, dp: number): string {
  const [int = "0", frac] = v.abs().toFixed(dp).split(".");
  return frac === undefined ? grouped(int) : `${grouped(int)}.${frac}`;
}

/** $1,234.56, with a minus sign in front for losses. */
export function usd(v: Decimal | string | null): string {
  if (v === null) return "Not priced";
  const d = D(v);
  return `${d.lt(0) ? "-" : ""}$${fixed(d, 2)}`;
}

/** £1,234.56, with a minus sign in front for losses. */
export function gbp(v: Decimal | string | null): string {
  if (v === null) return "Not priced";
  const d = D(v);
  return `${d.lt(0) ? "-" : ""}£${fixed(d, 2)}`;
}

/** ₦1,234,567 in whole naira. */
export function ngn(v: Decimal | string | null): string {
  if (v === null) return "Not priced";
  const d = D(v).toDecimalPlaces(0);
  return `${d.lt(0) ? "-" : ""}₦${fixed(d, 0)}`;
}

/** R1,234,567 in whole rand. */
export function zar(v: Decimal | string | null): string {
  if (v === null) return "Not priced";
  const d = D(v).toDecimalPlaces(0);
  return `${d.lt(0) ? "-" : ""}R${fixed(d, 0)}`;
}

/** A CBN rate as published, ₦1,396.4937. */
export function ngnRate(v: string): string {
  const [int = "0", frac] = v.split(".");
  return `₦${grouped(int)}${frac ? `.${frac}` : ""}`;
}

/** A token quantity: large amounts as whole numbers, small ones to four significant figures. */
export function qty(v: Decimal | string): string {
  const d = D(v);
  if (d.abs().gte(1000)) return fixed(d.toDecimalPlaces(0), 0);
  if (d.abs().gte(1)) return fixed(d.toDecimalPlaces(2), 2).replace(/\.00$/, "");
  return d.toSignificantDigits(4).toString();
}

/** First four and last four characters of an address. */
export function short(address: string): string {
  return address.length <= 10 ? address : `${address.slice(0, 4)}…${address.slice(-4)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 2026-03-09 as 9 Mar 2026. */
export function day(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? ""} ${y}`;
}
