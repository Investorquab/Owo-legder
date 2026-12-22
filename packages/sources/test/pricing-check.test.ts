import { describe, expect, it, vi } from "vitest";
import type { CoinGecko } from "../src/coingecko";
import { checkTradePrices } from "../src/pricing";
import { BONK, candlesResponse, MINUTE, minuteCandle, swapEvent } from "./helpers/fixtures";

describe("trade price check against the pool's minute candle", () => {
  it("asks the pool's minute candle for the minute after the trade, with the sold token", async () => {
    const poolMinuteCandles = vi.fn(async () => candlesResponse([minuteCandle]));
    const cg = { poolMinuteCandles } as unknown as CoinGecko;
    const swap = swapEvent("in", "PoolX");

    const out = await checkTradePrices(cg, "solana", [swap]);

    expect(poolMinuteCandles).toHaveBeenCalledTimes(1);
    expect(poolMinuteCandles).toHaveBeenCalledWith("solana", "PoolX", {
      beforeTimestamp: MINUTE + 60,
      limit: 2,
      token: BONK,
      includeEmpty: false,
    });
    const checked = out[0];
    expect(checked?.kind === "swap" ? checked.priceCheck?.inside : undefined).toBe(true);
  });
});
