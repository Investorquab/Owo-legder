// Generated from rates/hmrc-monthly-usdgbp.csv by scripts/gen-rates.mjs. Do not edit by hand.
import { parseRateCsv, type RateTable } from "../fx";

export const HMRC_USD_CSV =
  "# HMRC monthly exchange rate, US dollars per £1, for the whole calendar month\n# Source: HMRC, https://www.trade-tariff.service.gov.uk/exchange_rates?type=monthly (USA, Dollar, USD)\n# Read from the monthly view pages on 2026-12-13. Each row's date is the first day of the month it covers.\ndate,rate\n2025-01-01,1.2707\n2025-02-01,1.2357\n2025-03-01,1.2585\n2025-04-01,1.2978\n2025-05-01,1.3271\n2025-06-01,1.3412\n2025-07-01,1.3451\n2025-08-01,1.3541\n2025-09-01,1.3473\n2025-10-01,1.3647\n2025-11-01,1.3328\n2025-12-01,1.3126\n2026-01-01,1.3329\n2026-02-01,1.3410\n2026-03-01,1.3573\n2026-04-01,1.3361\n2026-05-01,1.3502\n2026-06-01,1.3399\n2026-07-01,1.3404\n2026-08-01,1.3367\n2026-09-01,1.3554\n2026-10-01,1.3456\n2026-11-01,1.3396\n2026-12-01,1.3158\n";

export const HMRC_USD_META = {
  id: "hmrc-monthly-usdgbp",
  pair: "USD per GBP",
  source: "HMRC monthly exchange rates, trade-tariff.service.gov.uk",
  retrieved: "2026-12-13",
} as const;

let cached: RateTable | null = null;

/** HMRC's monthly US dollar rate (dollars per £1), one row per calendar month. */
export function hmrcUsdMonthly(): RateTable {
  cached ??= parseRateCsv(HMRC_USD_CSV, HMRC_USD_META);
  return cached;
}
