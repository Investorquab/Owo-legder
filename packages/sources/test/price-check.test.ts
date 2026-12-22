import { afterEach, describe, expect, it } from "vitest";
import { checkTradePrices } from "../src/pricing";
import { candlesResponse, coingeckoFor, minuteCandle, swapEvent, transferEvent } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("checkTradePrices leaves unchecked events untouched", () => {
  it("returns the same object for a swap whose minute candle is missing", async () => {
    server = await standIn((url) => ({
      json: url.pathname.includes("/pools/PoolChecked/")
        ? candlesResponse([minuteCandle])
        : candlesResponse(),
    }));
    const cg = coingeckoFor(server.url, 3);
    const checked = swapEvent("checked", "PoolChecked");
    const unchecked = swapEvent("unchecked", "PoolEmpty");
    const out = await checkTradePrices(cg, "solana", [checked, unchecked, transferEvent]);

    const [a, b, t] = out;
    if (a?.kind !== "swap" || b?.kind !== "swap") throw new Error("expected swaps");
    expect(a.priceCheck?.inside).toBe(true);
    expect(b).toBe(unchecked);
    expect("priceCheck" in b).toBe(false);
    expect(t).toBe(transferEvent);
    expect(server.hits).toHaveLength(2);
  });

  it("returns the same object for a swap whose candle request throws", async () => {
    server = await standIn((url) => ({
      status: url.pathname.includes("/pools/PoolBroken/") ? 500 : 200,
      json: url.pathname.includes("/pools/PoolBroken/") ? { error: "boom" } : candlesResponse([minuteCandle]),
    }));
    const cg = coingeckoFor(server.url, 3);
    const checked = swapEvent("checked", "PoolChecked");
    const broken = swapEvent("broken", "PoolBroken");
    const out = await checkTradePrices(cg, "solana", [checked, broken]);

    const [a, b] = out;
    if (a?.kind !== "swap" || b?.kind !== "swap") throw new Error("expected swaps");
    expect(a.priceCheck?.inside).toBe(true);
    expect(b).toBe(broken);
    expect("priceCheck" in b).toBe(false);
  });
});
