import type { Decimal } from "./money";

export type Mint = string;

/** Wrapped SOL. Native SOL moves are normalised to this mint so lots line up. */
export const SOL_MINT = "So11111111111111111111111111111111111111112";

/** Where a USD value came from. Every row in a report keeps one of these. */
export type PriceSource =
  /** The USD price recorded on the trade itself (CoinGecko wallet trades). */
  | { kind: "trade"; ref: string }
  /** The close of the pool's one-minute candle at the time of the event. */
  | { kind: "candle"; pool: string; minute: number }
  /** No active market: valued at nil (NRS circular 9.6(4), 9.6(6)). `evidence` says why. */
  | { kind: "nil"; pool?: string; evidence: string }
  /** No price could be found. The row is listed as unpriced. */
  | { kind: "missing" };

export interface Leg {
  mint: Mint;
  symbol: string;
  amount: Decimal;
  /** USD value of the whole leg, or null when unknown. A nil-priced leg has usd = 0. */
  usd: Decimal | null;
  price: PriceSource;
}

interface EventBase {
  /** Unique per event; stable across runs (signature plus leg index). */
  id: string;
  wallet: string;
  /** Unix seconds. */
  time: number;
  /** Solana transaction signature. */
  sig: string;
}

export interface SwapEvent extends EventBase {
  kind: "swap";
  sold: Leg;
  bought: Leg;
  /** Network fee in USD, added to the cost of what was bought. */
  feeUsd?: Decimal;
  pool?: string;
  /** The trade's price checked against its pool's one-minute candle, when it was checked. */
  priceCheck?: PriceCheck;
}

/** A sold token's dollar price per unit, against the low and high of its pool's minute candle. */
export interface PriceCheck {
  minute: number;
  price: string;
  low: string;
  high: string;
  /** Inside the candle, with 1% leeway for rounding between the trade and the candle. */
  inside: boolean;
}

export interface TransferEvent extends EventBase {
  kind: "transfer";
  direction: "in" | "out";
  /** The other wallet. */
  counterparty: string;
  leg: Leg;
}

export type IncomeType = "airdrop" | "staking" | "reward" | "payment";

export interface IncomeEvent extends EventBase {
  kind: "income";
  incomeType: IncomeType;
  leg: Leg;
}

export type ChainEvent = SwapEvent | TransferEvent | IncomeEvent;

/** How the person has shown a wallet is theirs. Unproven wallets count as someone else's. */
export type Proof = "signed" | "marked" | "unproven";

export interface GroupWallet {
  address: string;
  label: string;
  proof: Proof;
}

/** A holding carried in from before the events we read, with its cost if known. */
export interface OpeningLot {
  mint: Mint;
  symbol: string;
  qty: Decimal;
  costUsd: Decimal | null;
  acquiredAt: number;
  wallet: string;
}
