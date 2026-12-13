import { D, type Decimal, isDust, sum, ZERO } from "./money";
import type {
  ChainEvent,
  GroupWallet,
  IncomeType,
  Leg,
  Mint,
  OpeningLot,
  PriceSource,
  SwapEvent,
  TransferEvent,
} from "./types";

export type LotOrigin = "opening" | "swap" | "income" | "received";

export interface Lot {
  id: string;
  mint: Mint;
  symbol: string;
  qty: Decimal;
  /** Total USD cost of the remaining quantity, or null when the cost is unknown. */
  costUsd: Decimal | null;
  acquiredAt: number;
  /** The wallet where the coin was acquired. It does not change when the coin moves. */
  wallet: string;
  origin: LotOrigin;
  eventId: string | null;
}

/** The part of one lot used by a disposal or an outflow. */
export interface Slice {
  lotId: string | null;
  qty: Decimal;
  costUsd: Decimal | null;
  acquiredAt: number | null;
  wallet: string | null;
  origin: LotOrigin | "none";
}

export type CostStatus = "known" | "partial" | "unknown";

export interface Disposal {
  eventId: string;
  wallet: string;
  time: number;
  sig: string;
  mint: Mint;
  symbol: string;
  qty: Decimal;
  /** USD proceeds, or null when neither leg could be priced. */
  proceedsUsd: Decimal | null;
  price: PriceSource;
  /** Cost of the slices whose cost is known. */
  costUsd: Decimal;
  /** Quantity sold whose cost could not be found. Counted at zero cost in the gain. */
  unknownQty: Decimal;
  /**
   * Part of `unknownQty` with no purchase on record at all in the history read, usually coins
   * bought before that history starts. It stays unknown however many wallets are added.
   */
  noRecordQty: Decimal;
  costStatus: CostStatus;
  /** Proceeds minus known cost; null when unpriced. */
  gainUsd: Decimal | null;
  slices: Slice[];
  /** True when at least part of the cost was paid in another wallet of the group. */
  costFromOtherWallet: boolean;
}

export interface IncomeRow {
  eventId: string;
  wallet: string;
  time: number;
  sig: string;
  incomeType: IncomeType;
  mint: Mint;
  symbol: string;
  qty: Decimal;
  valueUsd: Decimal | null;
  price: PriceSource;
}

/** Coins sent to a wallet outside the group. The person labels these (gift, payment, mine). */
export interface Outflow {
  eventId: string;
  wallet: string;
  time: number;
  sig: string;
  counterparty: string;
  mint: Mint;
  symbol: string;
  qty: Decimal;
  valueUsd: Decimal | null;
  slices: Slice[];
}

/** Coins received from outside the group. Their cost is unknown until labelled. */
export interface Received {
  eventId: string;
  wallet: string;
  time: number;
  sig: string;
  counterparty: string;
  mint: Mint;
  symbol: string;
  qty: Decimal;
  valueUsd: Decimal | null;
}

/** A move between two wallets of the group. Not a disposal (NRS 7.2.2; HMRC CRYPTO22200). */
export interface Move {
  from: string;
  to: string;
  mint: Mint;
  symbol: string;
  qty: Decimal;
  time: number;
  sig: string;
  /** Both sides were seen in the data. False when only one wallet's record had it. */
  paired: boolean;
}

export interface Reading {
  /** Wallets whose events were read, in the order given. */
  wallets: string[];
  disposals: Disposal[];
  income: IncomeRow[];
  outflows: Outflow[];
  received: Received[];
  moves: Move[];
  lotsLeft: Lot[];
}

export interface ReadInput {
  /** The group. Only signed and marked wallets are read; unproven ones count as someone else's. */
  wallets: GroupWallet[];
  events: ChainEvent[];
  opening?: OpeningLot[];
}

export function provenWallets(wallets: GroupWallet[]): string[] {
  return wallets.filter((w) => w.proof !== "unproven").map((w) => w.address);
}

/** Reads one wallet on its own, the way a single-wallet tool does. */
export function readSingle(address: string, events: ChainEvent[], opening: OpeningLot[] = []): Reading {
  return readLedger({
    wallets: [{ address, label: address, proof: "signed" }],
    events,
    opening: opening.filter((l) => l.wallet === address),
  });
}

/**
 * Reads the events of the proven wallets as one person, with FIFO across all of the
 * person's lots (NRS circular 9.3). Moves between the person's wallets change nothing,
 * so a coin bought in one wallet and sold in another keeps its cost.
 */
export function readLedger(input: ReadInput): Reading {
  const group = new Set(provenWallets(input.wallets));
  const order = provenWallets(input.wallets);
  const book = new FifoBook();
  const reading: Reading = {
    wallets: order,
    disposals: [],
    income: [],
    outflows: [],
    received: [],
    moves: [],
    lotsLeft: [],
  };

  const opening = (input.opening ?? [])
    .filter((l) => group.has(l.wallet))
    .sort((a, b) => a.acquiredAt - b.acquiredAt);
  opening.forEach((l, i) => {
    book.add({
      id: `opening:${i}`,
      mint: l.mint,
      symbol: l.symbol,
      qty: l.qty,
      costUsd: l.costUsd,
      acquiredAt: l.acquiredAt,
      wallet: l.wallet,
      origin: "opening",
      eventId: null,
    });
  });

  const events = input.events.filter((e) => group.has(e.wallet)).sort(byTimeThenId);
  const moveTransfers: TransferEvent[] = [];

  for (const e of events) {
    if (e.kind === "swap") {
      applySwap(book, reading, e);
    } else if (e.kind === "income") {
      const value = legValue(e.leg);
      reading.income.push({
        eventId: e.id,
        wallet: e.wallet,
        time: e.time,
        sig: e.sig,
        incomeType: e.incomeType,
        mint: e.leg.mint,
        symbol: e.leg.symbol,
        qty: e.leg.amount,
        valueUsd: value,
        price: e.leg.price,
      });
      book.add(lotFrom(e.id, e.wallet, e.time, e.leg, value, "income"));
    } else if (group.has(e.counterparty)) {
      moveTransfers.push(e);
    } else if (e.direction === "in") {
      const value = legValue(e.leg);
      reading.received.push({
        eventId: e.id,
        wallet: e.wallet,
        time: e.time,
        sig: e.sig,
        counterparty: e.counterparty,
        mint: e.leg.mint,
        symbol: e.leg.symbol,
        qty: e.leg.amount,
        valueUsd: value,
      });
      book.add(lotFrom(e.id, e.wallet, e.time, e.leg, null, "received"));
    } else {
      const slices = book.take(e.leg.mint, e.leg.amount);
      reading.outflows.push({
        eventId: e.id,
        wallet: e.wallet,
        time: e.time,
        sig: e.sig,
        counterparty: e.counterparty,
        mint: e.leg.mint,
        symbol: e.leg.symbol,
        qty: e.leg.amount,
        valueUsd: legValue(e.leg),
        slices,
      });
    }
  }

  reading.moves = pairMoves(moveTransfers);
  reading.lotsLeft = book.remaining();
  return reading;
}

function applySwap(book: FifoBook, reading: Reading, e: SwapEvent): void {
  const proceeds = swapProceeds(e);
  const slices = book.take(e.sold.mint, e.sold.amount);
  const known = slices.filter((s) => s.costUsd !== null);
  const costUsd = sum(known.map((s) => s.costUsd as Decimal));
  const unknownQty = sum(slices.filter((s) => s.costUsd === null).map((s) => s.qty));
  const noRecordQty = sum(slices.filter((s) => s.origin === "none").map((s) => s.qty));
  const costStatus: CostStatus = isDust(unknownQty)
    ? "known"
    : unknownQty.gte(e.sold.amount.minus(D("1e-9")))
      ? "unknown"
      : "partial";
  reading.disposals.push({
    eventId: e.id,
    wallet: e.wallet,
    time: e.time,
    sig: e.sig,
    mint: e.sold.mint,
    symbol: e.sold.symbol,
    qty: e.sold.amount,
    proceedsUsd: proceeds.usd,
    price: proceeds.price,
    costUsd,
    unknownQty: isDust(unknownQty) ? ZERO : unknownQty,
    noRecordQty: isDust(noRecordQty) ? ZERO : noRecordQty,
    costStatus,
    gainUsd: proceeds.usd === null ? null : proceeds.usd.minus(costUsd),
    slices,
    costFromOtherWallet: known.some((s) => s.wallet !== null && s.wallet !== e.wallet),
  });

  book.add(lotFrom(e.id, e.wallet, e.time, e.bought, swapCostUsd(e), "swap"));
}

/** The USD cost of what a swap bought: its own market value, else the proceeds, plus the fee. */
export function swapCostUsd(e: SwapEvent): Decimal | null {
  const value = isMarketPriced(e.bought) ? e.bought.usd : swapProceeds(e).usd;
  return value === null ? null : value.plus(e.feeUsd ?? ZERO);
}

/**
 * The value of what was given up. The sold leg's own market price comes first; a leg with
 * no market takes the value of what was received; nil stays nil (9.6(6)).
 */
export function swapProceeds(e: SwapEvent): { usd: Decimal | null; price: PriceSource } {
  if (isMarketPriced(e.sold)) return { usd: e.sold.usd, price: e.sold.price };
  if (isMarketPriced(e.bought)) return { usd: e.bought.usd, price: e.bought.price };
  if (e.sold.price.kind === "nil") return { usd: ZERO, price: e.sold.price };
  return { usd: null, price: { kind: "missing" } };
}

function isMarketPriced(leg: Leg): leg is Leg & { usd: Decimal } {
  return leg.usd !== null && (leg.price.kind === "trade" || leg.price.kind === "candle");
}

/** The USD value of a leg; a nil-priced leg is worth zero. */
export function legValue(leg: Leg): Decimal | null {
  if (leg.price.kind === "nil") return ZERO;
  return leg.usd;
}

function lotFrom(
  eventId: string,
  wallet: string,
  time: number,
  leg: Leg,
  costUsd: Decimal | null,
  origin: LotOrigin,
): Lot {
  return {
    id: `${eventId}:${leg.mint}`,
    mint: leg.mint,
    symbol: leg.symbol,
    qty: leg.amount,
    costUsd,
    acquiredAt: time,
    wallet,
    origin,
    eventId,
  };
}

function byTimeThenId(a: ChainEvent, b: ChainEvent): number {
  return a.time - b.time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** Pairs the two sides of each move, by signature first, then by amount and time. */
export function pairMoves(transfers: TransferEvent[], windowSeconds = 600): Move[] {
  const outs = transfers.filter((t) => t.direction === "out");
  const ins = transfers.filter((t) => t.direction === "in");
  const usedIn = new Set<string>();
  const moves: Move[] = [];

  const pick = (o: TransferEvent): TransferEvent | undefined => {
    const candidates = ins.filter(
      (i) =>
        !usedIn.has(i.id) &&
        i.wallet === o.counterparty &&
        i.counterparty === o.wallet &&
        i.leg.mint === o.leg.mint &&
        i.leg.amount.eq(o.leg.amount),
    );
    return (
      candidates.find((i) => i.sig === o.sig) ??
      candidates
        .filter((i) => Math.abs(i.time - o.time) <= windowSeconds)
        .sort((a, b) => Math.abs(a.time - o.time) - Math.abs(b.time - o.time))[0]
    );
  };

  for (const o of outs) {
    const i = pick(o);
    if (i) usedIn.add(i.id);
    moves.push({
      from: o.wallet,
      to: o.counterparty,
      mint: o.leg.mint,
      symbol: o.leg.symbol,
      qty: o.leg.amount,
      time: o.time,
      sig: o.sig,
      paired: i !== undefined,
    });
  }
  for (const i of ins) {
    if (usedIn.has(i.id)) continue;
    moves.push({
      from: i.counterparty,
      to: i.wallet,
      mint: i.leg.mint,
      symbol: i.leg.symbol,
      qty: i.leg.amount,
      time: i.time,
      sig: i.sig,
      paired: false,
    });
  }
  return moves.sort((a, b) => a.time - b.time);
}

/** First in, first out across all of one person's lots of a token. */
export class FifoBook {
  private readonly queues = new Map<Mint, Lot[]>();

  add(lot: Lot): void {
    if (lot.qty.lte(0)) return;
    const q = this.queues.get(lot.mint) ?? [];
    q.push({ ...lot });
    this.queues.set(lot.mint, q);
  }

  /** Removes `qty` oldest-first. Any shortfall comes back as one slice with no lot and unknown cost. */
  take(mint: Mint, qty: Decimal): Slice[] {
    const q = this.queues.get(mint) ?? [];
    const slices: Slice[] = [];
    let left = qty;
    while (left.gt(0) && !isDust(left) && q.length > 0) {
      const lot = q[0] as Lot;
      const used = minDec(lot.qty, left);
      const share = lot.costUsd === null ? null : lot.costUsd.times(used).div(lot.qty);
      slices.push({
        lotId: lot.id,
        qty: used,
        costUsd: share,
        acquiredAt: lot.acquiredAt,
        wallet: lot.wallet,
        origin: lot.origin,
      });
      lot.qty = lot.qty.minus(used);
      lot.costUsd = lot.costUsd === null || share === null ? lot.costUsd : lot.costUsd.minus(share);
      left = left.minus(used);
      if (isDust(lot.qty)) q.shift();
    }
    if (left.gt(0) && !isDust(left)) {
      slices.push({ lotId: null, qty: left, costUsd: null, acquiredAt: null, wallet: null, origin: "none" });
    }
    return slices;
  }

  remaining(): Lot[] {
    return [...this.queues.values()].flat().filter((l) => !isDust(l.qty));
  }
}

function minDec(a: Decimal, b: Decimal): Decimal {
  return a.lt(b) ? a : b;
}
