// Writes the rate modules in src/rates from the CSVs in rates/, so the app ships the tables
// without reading files at run time. Run after changing a CSV: pnpm --filter @owo/core rates
import { readFileSync, writeFileSync } from "node:fs";

const tables = [
  {
    csv: "cbn-nfem-usdngn.csv",
    out: "cbn-nfem.ts",
    prefix: "CBN_NFEM",
    fn: "cbnNfem",
    doc: "The CBN NFEM official USD/NGN rate per business day, as read from the CBN page.",
    meta: {
      id: "cbn-nfem-usdngn",
      pair: "NGN per USD",
      source: "CBN NFEM rate, cbn.gov.ng exchange rates page",
      retrieved: "2026-12-13",
    },
  },
  {
    csv: "hmrc-monthly-usdgbp.csv",
    out: "hmrc-monthly.ts",
    prefix: "HMRC_USD",
    fn: "hmrcUsdMonthly",
    doc: "HMRC's monthly US dollar rate (dollars per £1), one row per calendar month.",
    meta: {
      id: "hmrc-monthly-usdgbp",
      pair: "USD per GBP",
      source: "HMRC monthly exchange rates, trade-tariff.service.gov.uk",
      retrieved: "2026-12-13",
    },
  },
];

for (const t of tables) {
  const csv = readFileSync(new URL(`../rates/${t.csv}`, import.meta.url), "utf8");
  const out = `// Generated from rates/${t.csv} by scripts/gen-rates.mjs. Do not edit by hand.
import { parseRateCsv, type RateTable } from "../fx";

export const ${t.prefix}_CSV =
  ${JSON.stringify(csv)};

export const ${t.prefix}_META = {
  id: "${t.meta.id}",
  pair: "${t.meta.pair}",
  source: "${t.meta.source}",
  retrieved: "${t.meta.retrieved}",
} as const;

let cached: RateTable | null = null;

/** ${t.doc} */
export function ${t.fn}(): RateTable {
  cached ??= parseRateCsv(${t.prefix}_CSV, ${t.prefix}_META);
  return cached;
}
`;
  writeFileSync(new URL(`../src/rates/${t.out}`, import.meta.url), out);
}
