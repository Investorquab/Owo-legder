import type { TransferEvent } from "../../src/types";
import { leg, MAIN, STRANGER, swap, t, USDC } from "../build";

// MAIN buys `qty` of `mint` for `usd` of USDC.
export const buy = (at: string, mint: string, qty: string, usd: string) =>
  swap(MAIN, at, leg(USDC, usd, usd), leg(mint, qty, usd));

// MAIN sells `qty` of `mint` for `usd` of USDC.
export const sell = (at: string, mint: string, qty: string, usd: string) =>
  swap(MAIN, at, leg(mint, qty, usd), leg(USDC, usd, usd));

// A one-sided transfer between MAIN and a stranger's wallet, with a chosen id.
const strangerTransfer =
  (direction: TransferEvent["direction"]) =>
  (id: string, at: string, moved: TransferEvent["leg"]): TransferEvent => ({
    kind: "transfer",
    id,
    sig: id,
    wallet: MAIN,
    time: t(at),
    direction,
    counterparty: STRANGER,
    leg: moved,
  });

export const sent = strangerTransfer("out");
export const received = strangerTransfer("in");
