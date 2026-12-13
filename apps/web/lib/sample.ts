// Example data for the report screen before the real sample trader is wired in.
// Every trade here is made up and the screen says so. The wallets and the KOLA, MOTH and
// FERN tokens do not exist. USDC is valued at one dollar. The engine does the rest.
import {
  type ChainEvent,
  D,
  type GroupWallet,
  type Leg,
  type OpeningLot,
  type SwapEvent,
  type TransferEvent,
} from "@owo/core";

export const EXAMPLE = {
  main: "ExampLeMainWa11et7Kq2pHn4vXyz9RtUmBcD3eFgH5",
  bot: "ExampLeBotWa11et3Jm8sQw2NbVc6ZaYp4TkRdLx9uE",
  old: "ExampLePastWa11et9Pz5hGt7MvWq2XcBn4RsKaYd8j",
} as const;

const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const TOKENS = {
  KOLA: "ExampLeKoLaMint11111111111111111111111111pump",
  MOTH: "ExampLeMothMint11111111111111111111111111pump",
  FERN: "ExampLeFernMint11111111111111111111111111pump",
} as const;
type Sym = keyof typeof TOKENS;

/** Deterministic pseudo-random numbers so the example reads the same on every load. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400;
const START = Math.floor(Date.parse("2026-01-05T09:00:00Z") / 1000);

/** A made-up dollar price path per token, by day of the year. */
function price(sym: Sym, day: number): number {
  const d = day / 330;
  if (sym === "KOLA") return 0.0021 * (1 + 2.4 * d + 0.35 * Math.sin(day / 9));
  if (sym === "MOTH") return 0.48 * (1 + 0.9 * Math.sin(day / 40) + 0.2 * Math.sin(day / 7)) + 0.05;
  return 0.0009 * (1 + 3 * d + 0.5 * Math.sin(day / 5));
}

function usdc(amount: number): Leg {
  const a = D(amount.toFixed(2));
  return { mint: USDC, symbol: "USDC", amount: a, usd: a, price: { kind: "trade", ref: "example" } };
}

function token(sym: Sym, qty: number, day: number): Leg {
  const q = D(Math.round(qty));
  return {
    mint: TOKENS[sym],
    symbol: sym,
    amount: q,
    usd: q.times(price(sym, day).toFixed(6)).toDecimalPlaces(2),
    price: { kind: "trade", ref: "example" },
  };
}

export interface Sample {
  wallets: GroupWallet[];
  events: ChainEvent[];
  opening: OpeningLot[];
}

export function exampleTrader(): Sample {
  const r = rng(20261213);
  const events: ChainEvent[] = [];
  let n = 0;
  const sig = () => `example${String(++n).padStart(5, "0")}`;
  const at = (day: number) => START + day * DAY + Math.floor(r() * 36_000);

  const swap = (wallet: string, day: number, sold: Leg, bought: Leg) => {
    const s = sig();
    const e: SwapEvent = { kind: "swap", id: s, sig: s, wallet, time: at(day), sold, bought };
    events.push(e);
  };
  const move = (from: string, to: string, day: number, leg: Leg) => {
    const s = sig();
    const time = at(day);
    const base = { kind: "transfer" as const, sig: s, time, leg };
    const out: TransferEvent = { ...base, id: `${s}:out`, wallet: from, direction: "out", counterparty: to };
    const inn: TransferEvent = { ...base, id: `${s}:in`, wallet: to, direction: "in", counterparty: from };
    events.push(out, inn);
  };
  const receiveFromOld = (day: number, leg: Leg) => {
    const s = sig();
    events.push({
      kind: "transfer",
      id: `${s}:in`,
      sig: s,
      wallet: EXAMPLE.main,
      time: at(day),
      direction: "in",
      counterparty: EXAMPLE.old,
      leg,
    });
  };

  // Main buys KOLA and MOTH with USDC through the first quarter.
  const held: Record<Sym, number> = { KOLA: 0, MOTH: 0, FERN: 0 };
  for (let day = 2; day < 90; day += 6 + Math.floor(r() * 5)) {
    const sym: Sym = r() < 0.6 ? "KOLA" : "MOTH";
    const spend = 300 + Math.floor(r() * 900);
    const qty = spend / price(sym, day);
    swap(EXAMPLE.main, day, usdc(spend), token(sym, qty, day));
    held[sym] += Math.round(qty);
  }

  // An older wallet, not yet in the group, sends Main some FERN.
  for (const day of [40, 71, 102, 150]) {
    const qty = 120_000 + Math.floor(r() * 200_000);
    receiveFromOld(day, token("FERN", qty, day));
    held.FERN += qty;
  }

  // Main hands most of its KOLA and MOTH to the trading bot.
  const toBot: Record<Sym, number> = { KOLA: 0, MOTH: 0, FERN: 0 };
  for (const [i, day] of [60, 95, 130].entries()) {
    for (const sym of ["KOLA", "MOTH"] as const) {
      const qty = Math.round(held[sym] * (i === 2 ? 0.9 : 0.4));
      if (qty <= 0) continue;
      move(EXAMPLE.main, EXAMPLE.bot, day, token(sym, qty, day));
      held[sym] -= qty;
      toBot[sym] += qty;
    }
  }

  // The bot sells in small pieces from spring to late autumn and sends dollars home.
  let botUsdc = 0;
  for (let day = 66; day < 320; day += 3 + Math.floor(r() * 6)) {
    const sym: Sym = r() < 0.55 ? "KOLA" : "MOTH";
    if (toBot[sym] <= 0) continue;
    const qty = Math.min(toBot[sym], Math.round(toBot[sym] * (0.06 + r() * 0.1)));
    if (qty <= 0) continue;
    const sold = token(sym, qty, day);
    swap(EXAMPLE.bot, day, sold, usdc(Number(sold.usd)));
    toBot[sym] -= qty;
    botUsdc += Number(sold.usd);
    if (botUsdc > 1500) {
      move(EXAMPLE.bot, EXAMPLE.main, day + 1, usdc(Math.floor(botUsdc)));
      botUsdc -= Math.floor(botUsdc);
    }
  }

  // Main sells some of what it kept, the FERN from the older wallet among it.
  for (const day of [140, 175, 210, 260, 300]) {
    const sym: Sym = day % 2 === 0 ? "FERN" : "KOLA";
    const qty = Math.round(held[sym] * 0.3);
    if (qty <= 0) continue;
    const sold = token(sym, qty, day);
    swap(EXAMPLE.main, day, sold, usdc(Number(sold.usd)));
    held[sym] -= qty;
  }

  const wallets: GroupWallet[] = [
    { address: EXAMPLE.main, label: "Main", proof: "signed" },
    { address: EXAMPLE.bot, label: "Bot", proof: "signed" },
    { address: EXAMPLE.old, label: "Old", proof: "unproven" },
  ];
  const opening: OpeningLot[] = [
    {
      wallet: EXAMPLE.main,
      mint: USDC,
      symbol: "USDC",
      qty: D(20_000),
      costUsd: D(20_000),
      acquiredAt: Math.floor(Date.parse("2025-11-02T10:00:00Z") / 1000),
    },
  ];
  return { wallets, events, opening };
}
