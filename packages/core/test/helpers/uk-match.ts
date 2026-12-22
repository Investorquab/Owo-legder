import { D } from "../../src/money";
import type { UkTrade } from "../../src/packs/uk-match";

// Builds a hand-written trade maker. Each maker numbers its trades from 1, and the number
// also orders trades that fall on the same date (noon UTC plus n seconds).
export function ukTrader(prefix: string, mint: string, symbol = "TOK") {
  let n = 0;
  return (date: string, side: "buy" | "sell", qty: string, gbp: string | null, wallet = "W"): UkTrade => {
    n += 1;
    return {
      id: `${prefix}${n}`,
      mint,
      symbol,
      date,
      time: Date.parse(`${date}T12:00:00Z`) / 1000 + n,
      wallet,
      side,
      qty: D(qty),
      gbp: gbp === null ? null : D(gbp),
    };
  };
}

// A trade with every field that orders disposals given explicitly.
export function ukTrade(
  id: string,
  mint: string,
  side: "buy" | "sell",
  date: string,
  time: number,
  qty: string,
  gbp: string,
): UkTrade {
  return { id, mint, symbol: "TOK", date, time, wallet: "W", side, qty: D(qty), gbp: D(gbp) };
}
