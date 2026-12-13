import { addDays } from "../fx";
import { type Decimal, isDust, sum, ZERO } from "../money";
import type { Mint } from "../types";

/** One acquisition or disposal of one token, already in pounds, on a UK calendar date. */
export interface UkTrade {
  id: string;
  mint: Mint;
  symbol: string;
  /** UK calendar date, YYYY-MM-DD. */
  date: string;
  time: number;
  wallet: string;
  side: "buy" | "sell";
  qty: Decimal;
  /** Cost of a buy or proceeds of a sell, in pounds. Null when unknown. */
  gbp: Decimal | null;
}

/** Which matching rule a part of a disposal came from (HMRC CRYPTO22200). */
export type UkRule = "same-day" | "thirty-day" | "pool" | "no-holding";

export interface UkPart {
  rule: UkRule;
  qty: Decimal;
  /** Known cost of this part in pounds. */
  costGbp: Decimal;
  /** Quantity in this part whose cost could not be found. Counted at zero cost. */
  unknownQty: Decimal;
  /** The acquisition date for same-day and thirty-day parts. */
  acquiredOn: string | null;
}

export interface UkDisposal {
  trade: UkTrade;
  costGbp: Decimal;
  unknownQty: Decimal;
  parts: UkPart[];
  /** Proceeds minus known cost; null when the proceeds are unknown. */
  gainGbp: Decimal | null;
}

export interface UkPool {
  mint: Mint;
  symbol: string;
  qty: Decimal;
  costGbp: Decimal;
  unknownQty: Decimal;
}

export interface UkMatchResult {
  disposals: UkDisposal[];
  pools: UkPool[];
}

/** All of one token's acquisitions on one day, treated as a single acquisition. */
interface Bucket {
  date: string;
  qty: Decimal;
  cost: Decimal;
  unknown: Decimal;
  left: Decimal;
}

interface DayParts {
  date: string;
  qty: Decimal;
  left: Decimal;
  trades: UkTrade[];
  parts: UkPart[];
}

/** The cost and unknown quantity of `q` units of a bucket, in proportion to the whole bucket. */
function share(b: Bucket, q: Decimal): { cost: Decimal; unknown: Decimal } {
  return { cost: b.cost.times(q).div(b.qty), unknown: b.unknown.times(q).div(b.qty) };
}

function minDec(a: Decimal, b: Decimal): Decimal {
  return a.lt(b) ? a : b;
}

/**
 * Matches disposals to acquisitions the way HMRC does for tokens: same day first, then
 * acquisitions in the 30 days after, earliest first, then the section 104 pool at average
 * cost. Acquisitions used by the first two rules never enter the pool (CRYPTO22200).
 * All of one person's wallets share one pool per token.
 */
export function matchUk(trades: UkTrade[]): UkMatchResult {
  const byMint = new Map<Mint, UkTrade[]>();
  for (const t of trades) {
    if (t.qty.lte(0)) continue;
    const list = byMint.get(t.mint) ?? [];
    list.push(t);
    byMint.set(t.mint, list);
  }
  const disposals: UkDisposal[] = [];
  const pools: UkPool[] = [];
  for (const [mint, list] of byMint) {
    const r = matchMint(list);
    disposals.push(...r.disposals);
    if (!isDust(r.pool.qty)) pools.push({ mint, symbol: list[0]?.symbol ?? "", ...r.pool });
  }
  disposals.sort((a, b) => a.trade.time - b.trade.time || (a.trade.id < b.trade.id ? -1 : 1));
  return { disposals, pools };
}

function matchMint(trades: UkTrade[]): {
  disposals: UkDisposal[];
  pool: { qty: Decimal; costGbp: Decimal; unknownQty: Decimal };
} {
  const buys = new Map<string, Bucket>();
  const sells = new Map<string, DayParts>();
  for (const t of trades) {
    if (t.side === "buy") {
      const b = buys.get(t.date) ?? { date: t.date, qty: ZERO, cost: ZERO, unknown: ZERO, left: ZERO };
      b.qty = b.qty.plus(t.qty);
      b.left = b.left.plus(t.qty);
      if (t.gbp === null) b.unknown = b.unknown.plus(t.qty);
      else b.cost = b.cost.plus(t.gbp);
      buys.set(t.date, b);
    } else {
      const s = sells.get(t.date) ?? { date: t.date, qty: ZERO, left: ZERO, trades: [], parts: [] };
      s.qty = s.qty.plus(t.qty);
      s.left = s.left.plus(t.qty);
      s.trades.push(t);
      sells.set(t.date, s);
    }
  }
  const sellDays = [...sells.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  const buyDays = [...buys.values()].sort((a, b) => (a.date < b.date ? -1 : 1));

  const take = (s: DayParts, b: Bucket, rule: UkRule): void => {
    const q = minDec(s.left, b.left);
    if (q.lte(0)) return;
    const { cost, unknown } = share(b, q);
    s.parts.push({ rule, qty: q, costGbp: cost, unknownQty: unknown, acquiredOn: b.date });
    s.left = s.left.minus(q);
    b.left = b.left.minus(q);
  };

  // 1. Same day.
  for (const s of sellDays) {
    const b = buys.get(s.date);
    if (b) take(s, b, "same-day");
  }

  // 2. Acquisitions in the 30 days after the disposal, earliest first; earlier disposals first.
  for (const s of sellDays) {
    if (isDust(s.left)) continue;
    const last = addDays(s.date, 30);
    for (const b of buyDays) {
      if (b.date <= s.date || b.date > last) continue;
      take(s, b, "thirty-day");
      if (isDust(s.left)) break;
    }
  }

  // 3. The section 104 pool, walking the days in order.
  let poolQty = ZERO;
  let poolCost = ZERO;
  let poolUnknown = ZERO;
  const days = [...new Set([...buys.keys(), ...sells.keys()])].sort();
  for (const day of days) {
    const b = buys.get(day);
    if (b && !isDust(b.left)) {
      const { cost, unknown } = share(b, b.left);
      poolQty = poolQty.plus(b.left);
      poolCost = poolCost.plus(cost);
      poolUnknown = poolUnknown.plus(unknown);
      b.left = ZERO;
    }
    const s = sells.get(day);
    if (!s || isDust(s.left)) continue;
    const fromPool = minDec(s.left, poolQty);
    if (fromPool.gt(0)) {
      const cost = poolCost.times(fromPool).div(poolQty);
      const unknown = poolUnknown.times(fromPool).div(poolQty);
      s.parts.push({ rule: "pool", qty: fromPool, costGbp: cost, unknownQty: unknown, acquiredOn: null });
      poolQty = poolQty.minus(fromPool);
      poolCost = poolCost.minus(cost);
      poolUnknown = poolUnknown.minus(unknown);
      s.left = s.left.minus(fromPool);
    }
    if (!isDust(s.left)) {
      s.parts.push({ rule: "no-holding", qty: s.left, costGbp: ZERO, unknownQty: s.left, acquiredOn: null });
      s.left = ZERO;
    }
  }

  // Split each day's matched cost over that day's disposals in proportion to quantity.
  const disposals: UkDisposal[] = [];
  for (const s of sellDays) {
    for (const t of s.trades) {
      const f = t.qty.div(s.qty);
      const parts = s.parts.map((p) => ({
        ...p,
        qty: p.qty.times(f),
        costGbp: p.costGbp.times(f),
        unknownQty: p.unknownQty.times(f),
      }));
      const costGbp = sum(parts.map((p) => p.costGbp));
      const unknown = sum(parts.map((p) => p.unknownQty));
      disposals.push({
        trade: t,
        costGbp,
        unknownQty: isDust(unknown) ? ZERO : unknown,
        parts,
        gainGbp: t.gbp === null ? null : t.gbp.minus(costGbp),
      });
    }
  }
  return {
    disposals,
    pool: { qty: poolQty, costGbp: poolCost, unknownQty: isDust(poolUnknown) ? ZERO : poolUnknown },
  };
}
