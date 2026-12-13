// Small builders for hand-worked examples. Addresses and mints are made up for tests.
import { D } from "../src/money";
import type { IncomeEvent, Leg, OpeningLot, PriceSource, SwapEvent, TransferEvent } from "../src/types";

export const MAIN = "MainWa11et1111111111111111111111111111111111";
export const BOT = "BotWa11et22222222222222222222222222222222222";
export const OLD = "O1dWa11et33333333333333333333333333333333333";
export const STRANGER = "Stranger4444444444444444444444444444444444444";
export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
export const DEAD = "Dead111111111111111111111111111111111111pump";

export const t = (iso: string): number => Math.floor(Date.parse(iso) / 1000);

const trade = (ref: string): PriceSource => ({ kind: "trade", ref });

export function leg(mint: string, amount: string, usd: string | null, price?: PriceSource): Leg {
  const symbol = mint === USDC ? "USDC" : mint === BONK ? "BONK" : mint === DEAD ? "DEAD" : "TOKEN";
  return {
    mint,
    symbol,
    amount: D(amount),
    usd: usd === null ? null : D(usd),
    price: price ?? (usd === null ? { kind: "missing" } : trade("t")),
  };
}

let n = 0;
const id = (p: string) => `${p}-${++n}`;

export function swap(wallet: string, at: string, sold: Leg, bought: Leg): SwapEvent {
  const sig = id("sig");
  return { kind: "swap", id: sig, sig, wallet, time: t(at), sold, bought };
}

export function move(from: string, to: string, at: string, l: Leg): TransferEvent[] {
  const sig = id("sig");
  const time = t(at);
  return [
    {
      kind: "transfer",
      id: `${sig}:out`,
      sig,
      wallet: from,
      time,
      direction: "out",
      counterparty: to,
      leg: l,
    },
    { kind: "transfer", id: `${sig}:in`, sig, wallet: to, time, direction: "in", counterparty: from, leg: l },
  ];
}

export function airdrop(wallet: string, at: string, l: Leg): IncomeEvent {
  const sig = id("sig");
  return { kind: "income", incomeType: "airdrop", id: sig, sig, wallet, time: t(at), leg: l };
}

export function opening(wallet: string, mint: string, qty: string, costUsd: string | null): OpeningLot {
  return {
    wallet,
    mint,
    symbol: mint === USDC ? "USDC" : "TOKEN",
    qty: D(qty),
    costUsd: costUsd === null ? null : D(costUsd),
    acquiredAt: t("2025-06-01T00:00:00Z"),
  };
}
