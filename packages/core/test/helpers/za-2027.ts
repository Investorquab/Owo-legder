import { readLedger } from "../../src/ledger";
import { D } from "../../src/money";
import { ZA_USD_RATE } from "../../src/packs/za-2027";
import { MAIN, opening, USDC } from "../build";
import { buy, sell } from "./trades";

// The single signed wallet and test token shared by the South Africa 2027 tests.
export const zaWallets = [{ address: MAIN, label: "Main", proof: "signed" as const }];

export const TOK = "TokenMint1111111111111111111111111111111111";

/** Buys 1,000 TOK for $1,000, then sells them for a gain of `gainZar` rand at the pack's rate. */
export function yearWith(gainZar: number, sellAt = "2026-06-01T10:00:00Z") {
  const gainUsd = D(gainZar).div(ZA_USD_RATE.rate);
  const proceeds = D(1000).plus(gainUsd).toString();
  return readLedger({
    wallets: zaWallets,
    opening: [opening(MAIN, USDC, "1000", "1000")],
    events: [buy("2026-04-01T10:00:00Z", TOK, "1000", "1000"), sell(sellAt, TOK, "1000", proceeds)],
  });
}
