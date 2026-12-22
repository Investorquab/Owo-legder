import type { ReadInput } from "../../src/ledger";
import { D } from "../../src/money";
import { computeUk2026 } from "../../src/packs/uk-2026";
import { hmrcUsdMonthly } from "../../src/rates/hmrc-monthly";
import type { GroupWallet } from "../../src/types";
import { BOT, MAIN, OLD } from "../build";

// The three-wallet UK group shared by the UK 2026 rule and outflow tests.
export const ukGroup: GroupWallet[] = [
  { address: MAIN, label: "Main", proof: "signed" },
  { address: BOT, label: "Bot", proof: "signed" },
  { address: OLD, label: "Old", proof: "unproven" },
];

export const ukRates = hmrcUsdMonthly();

// The UK 2026 pack report for the three-wallet group at HMRC rates.
export const ukReport = (events: ReadInput["events"], opening?: ReadInput["opening"]) =>
  computeUk2026({ wallets: ukGroup, events, opening }, ukRates);

// HMRC's table stops at December 2026. Extend it with April 2027 so the sales either side of
// the 5 April 2027 year end can be priced.
export const ukRatesToApril2027 = {
  ...ukRates,
  rows: [...ukRates.rows, { date: "2027-04-01", rate: D("1.34") }],
};
