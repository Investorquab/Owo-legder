/** One rule a pack applies, with the source a reader can check. Shown on the method page and per row. */
export interface PackRule {
  id: string;
  text: string;
  source: string;
}

export interface PackMeta {
  id: string;
  country: "NG" | "GB";
  name: string;
  taxYear: { start: string; end: string };
  /** The fixed UTC offset used to place an event on a calendar date in this country. */
  utcOffsetMinutes: number;
  homeCurrency: "NGN" | "GBP";
  rules: PackRule[];
  sources: string[];
}
