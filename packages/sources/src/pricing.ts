import { type ChainEvent, D, type Decimal, type Leg, type PriceCheck, type SwapEvent } from "@owo/core";
import type { Candle, CoinGecko } from "./coingecko";

/** The candle whose minute contains `time`, from a newest-first list. */
export function candleAt(list: Candle[], time: number): Candle | undefined {
  const minute = time - (time % 60);
  return list.find((c) => c[0] === minute) ?? list.find((c) => c[0] <= time);
}

/**
 * Fills a leg with no usable trade price from the close of its pool's one-minute candle,
 * priced in USD for that token (NRS 9.2(2): priced through its trading pair).
 */
export async function priceFromCandle(
  cg: CoinGecko,
  network: string,
  pool: string,
  leg: Leg,
  time: number,
): Promise<Leg> {
  const res = await cg.poolMinuteCandles(network, pool, { beforeTimestamp: time, limit: 3, token: leg.mint });
  const c = candleAt(res.data.attributes.ohlcv_list, time);
  if (!c) return leg;
  const unit: Decimal = D(c[4]);
  return { ...leg, usd: leg.amount.times(unit), price: { kind: "candle", pool, minute: c[0] } };
}

/**
 * A leg still without a price after its candle: if the token had no active market at the time,
 * it is valued at nil (NRS 9.6(6)) with the evidence on the row; otherwise it stays unpriced.
 */
async function nilIfNoMarket(cg: CoinGecko, network: string, leg: Leg, time: number): Promise<Leg> {
  if (leg.usd !== null) return leg;
  const found = await noMarketEvidence(cg, network, leg.mint, time);
  if (!found) return leg;
  return { ...leg, usd: D(0), price: { kind: "nil", ...found } };
}

/**
 * Prices every swap leg that has no trade price: from the pool's minute candle, else nil with
 * evidence when the token had no market. Legs with a market but no candle stay unpriced.
 */
export async function fillSwapPrices(
  cg: CoinGecko,
  network: string,
  swaps: SwapEvent[],
): Promise<SwapEvent[]> {
  const out: SwapEvent[] = [];
  for (const s of swaps) {
    if (!s.pool || (s.sold.usd !== null && s.bought.usd !== null)) {
      out.push(s);
      continue;
    }
    const sold = s.sold.usd === null ? await priceFromCandle(cg, network, s.pool, s.sold, s.time) : s.sold;
    const bought =
      s.bought.usd === null ? await priceFromCandle(cg, network, s.pool, s.bought, s.time) : s.bought;
    out.push({
      ...s,
      sold: await nilIfNoMarket(cg, network, sold, s.time),
      bought: await nilIfNoMarket(cg, network, bought, s.time),
    });
  }
  return out;
}

/**
 * Evidence that a token had no active market around a time: either no pool at all, or its
 * deepest pool had no trades in the 1,000 minutes before (an empty run of one-minute candles,
 * the most one call returns). Returns null when
 * a market existed.
 */
export async function noMarketEvidence(
  cg: CoinGecko,
  network: string,
  mint: string,
  time: number,
): Promise<{ pool?: string; evidence: string } | null> {
  const pools = await cg.tokenPools(network, mint);
  const top = pools[0];
  if (!top) return { evidence: "CoinGecko lists no pool for this token" };
  const res = await cg.poolMinuteCandles(network, top.attributes.address, {
    beforeTimestamp: time,
    limit: 1000,
    token: mint,
    includeEmpty: true,
  });
  const list = res.data.attributes.ohlcv_list.filter((c) => c[0] > time - 60_000);
  if (list.length === 0 || list.every((c) => c[5] === 0)) {
    return {
      pool: top.attributes.address,
      evidence: "no trades in its deepest pool in the 1,000 minutes before",
    };
  }
  return null;
}

/**
 * Checks up to `max` swaps priced from the trade itself against their pool's one-minute candle:
 * the sold token's dollar price per unit should sit between the candle's low and high. The
 * swaps checked are spread evenly over the list. Returns the events with `priceCheck` set.
 */
export async function checkTradePrices(
  cg: CoinGecko,
  network: string,
  events: ChainEvent[],
  max = 12,
): Promise<ChainEvent[]> {
  const candidates = events.filter(
    (e): e is SwapEvent =>
      e.kind === "swap" &&
      !!e.pool &&
      e.sold.price.kind === "trade" &&
      e.sold.usd !== null &&
      e.sold.amount.gt(0),
  );
  const step = Math.max(1, Math.floor(candidates.length / max));
  const picked = new Set(candidates.filter((_, i) => i % step === 0).slice(0, max));
  const checks = new Map<SwapEvent, PriceCheck>();
  for (const s of picked) {
    const minute = s.time - (s.time % 60);
    try {
      const res = await cg.poolMinuteCandles(network, s.pool as string, {
        beforeTimestamp: minute + 60,
        limit: 2,
        token: s.sold.mint,
        includeEmpty: false,
      });
      const c = res.data.attributes.ohlcv_list.find((x) => x[0] === minute);
      if (!c) continue;
      const price = (s.sold.usd as Decimal).div(s.sold.amount);
      const low = D(c[3]);
      const high = D(c[2]);
      const inside = price.gte(low.times(0.99)) && price.lte(high.times(1.01));
      checks.set(s, {
        minute,
        price: price.toSignificantDigits(6).toString(),
        low: low.toString(),
        high: high.toString(),
        inside,
      });
    } catch {
      // A check that cannot be made is not shown; it never blocks the report.
    }
  }
  return events.map((e) => (e.kind === "swap" && checks.has(e) ? { ...e, priceCheck: checks.get(e) } : e));
}
