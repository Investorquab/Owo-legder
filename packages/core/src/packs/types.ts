/** One rule a pack applies, with the source a reader can check. Shown on the method page and per row. */
export interface PackRule {
  id: string;
  text: string;
  source: string;
  /** The source's own page, where one was opened and checked. */
  url?: string;
}

export interface PackMeta {
  id: string;
  country: "NG" | "GB" | "ZA";
  name: string;
  taxYear: { start: string; end: string };
  /** The fixed UTC offset used to place an event on a calendar date in this country. */
  utcOffsetMinutes: number;
  homeCurrency: "NGN" | "GBP" | "ZAR";
  rules: PackRule[];
  sources: string[];
}
