import { afterEach, describe, expect, it } from "vitest";
import { BONK, candlesResponse, coingeckoFor, POOL } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("pool minute candles request", () => {
  it("asks for empty intervals when includeEmpty is not given", async () => {
    server = await standIn(() => ({ json: candlesResponse() }));
    const cg = coingeckoFor(server.url);
    await cg.poolMinuteCandles("solana", POOL, { beforeTimestamp: 1767348000, token: BONK });
    expect(server.hits).toHaveLength(1);
    expect(server.hits[0]?.query.get("include_empty_intervals")).toBe("true");
  });

  it("sends include_empty_intervals=true when includeEmpty is true", async () => {
    server = await standIn(() => ({ json: candlesResponse() }));
    const cg = coingeckoFor(server.url);
    await cg.poolMinuteCandles("solana", POOL, {
      beforeTimestamp: 1767348000,
      token: BONK,
      includeEmpty: true,
    });
    expect(server.hits[0]?.query.get("include_empty_intervals")).toBe("true");
  });

  it("sends include_empty_intervals=false when includeEmpty is false", async () => {
    server = await standIn(() => ({ json: candlesResponse() }));
    const cg = coingeckoFor(server.url);
    await cg.poolMinuteCandles("solana", POOL, {
      beforeTimestamp: 1767348000,
      token: BONK,
      includeEmpty: false,
    });
    expect(server.hits[0]?.query.get("include_empty_intervals")).toBe("false");
  });
});
