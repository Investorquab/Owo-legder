// Writes src/rates/cbn-nfem.ts from rates/cbn-nfem-usdngn.csv, so the app ships the table
// without reading files at run time. Run after changing the CSV: pnpm --filter @owo/core rates
import { readFileSync, writeFileSync } from "node:fs";

const csv = readFileSync(new URL("../rates/cbn-nfem-usdngn.csv", import.meta.url), "utf8");
const out = `// Generated from rates/cbn-nfem-usdngn.csv by scripts/gen-rates.mjs. Do not edit by hand.
import { parseRateCsv, type RateTable } from "../fx";

export const CBN_NFEM_CSV =
  ${JSON.stringify(csv)};

export const CBN_NFEM_META = {
  id: "cbn-nfem-usdngn",
  pair: "NGN per USD",
  source: "CBN NFEM rate, cbn.gov.ng exchange rates page",
  retrieved: "2026-12-13",
} as const;

let cached: RateTable | null = null;

/** The CBN NFEM official USD/NGN rate per business day, as read from the CBN page. */
export function cbnNfem(): RateTable {
  cached ??= parseRateCsv(CBN_NFEM_CSV, CBN_NFEM_META);
  return cached;
}
`;
writeFileSync(new URL("../src/rates/cbn-nfem.ts", import.meta.url), out);
