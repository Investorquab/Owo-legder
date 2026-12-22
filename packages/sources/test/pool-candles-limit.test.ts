import { afterEach, describe, expect, it } from "vitest";
import { BONK, candlesResponse, coingeckoFor, POOL } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("poolMinuteCandles limit query", () => {
  it("defaults the limit to 5 when the caller gives none", async () => {
    server = await standIn(() => ({ json: candlesResponse() }));
    const cg = coingeckoFor(server.url);
    await cg.poolMinuteCandles("solana", POOL, { beforeTimestamp: 1767348000, token: BONK });
    expect(server.hits).toHaveLength(1);
    expect(server.hits[0]?.path).toBe(`/onchain/networks/solana/pools/${POOL}/ohlcv/minute`);
    expect(server.hits[0]?.query.get("limit")).toBe("5");
  });

  it("sends an explicit limit unchanged", async () => {
    server = await standIn(() => ({ json: candlesResponse() }));
    const cg = coingeckoFor(server.url);
    await cg.poolMinuteCandles("solana", POOL, { beforeTimestamp: 1767348000, limit: 12, token: BONK });
    expect(server.hits).toHaveLength(1);
    expect(server.hits[0]?.query.get("limit")).toBe("12");
  });
});
