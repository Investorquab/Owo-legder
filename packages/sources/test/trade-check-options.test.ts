import { afterEach, describe, expect, it } from "vitest";
import { checkTradePrices } from "../src/pricing";
import { BONK, candlesResponse, coingeckoFor, MINUTE, swapEvent } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("trade price check candle request", () => {
  const swap = swapEvent("in", "PoolX");

  it("asks for non-empty candles only, scoped to the sold token and the trade's minute", async () => {
    server = await standIn(() => ({ json: candlesResponse() }));
    const cg = coingeckoFor(server.url, 3);
    await checkTradePrices(cg, "solana", [swap]);
    expect(server.hits).toHaveLength(1);
    const q = server.hits[0]?.query;
    expect(server.hits[0]?.path).toBe("/onchain/networks/solana/pools/PoolX/ohlcv/minute");
    expect(q?.get("include_empty_intervals")).toBe("false");
    expect(q?.get("before_timestamp")).toBe(String(MINUTE + 60));
    expect(q?.get("limit")).toBe("2");
    expect(q?.get("token")).toBe(BONK);
  });

  it("attaches no price check when the only candle for the minute is an empty zero-volume one", async () => {
    // Behaves like the API: empty intervals are only returned when asked for.
    server = await standIn((url) => {
      const empty = url.searchParams.get("include_empty_intervals") === "true";
      const list = empty ? [[MINUTE, 1, 1.1, 0.9, 1, 0]] : [];
      return { json: candlesResponse(list) };
    });
    const cg = coingeckoFor(server.url, 3);
    const [out] = await checkTradePrices(cg, "solana", [swap]);
    expect(out?.kind === "swap" ? out.priceCheck : "missing").toBeUndefined();
  });
});
