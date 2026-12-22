import { afterEach, describe, expect, it, vi } from "vitest";
import { eventsFor } from "../src/group";
import { coingeckoFor } from "./helpers/fixtures";
import { groupRoute, rawWallet } from "./helpers/group";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  vi.restoreAllMocks();
});

describe("network used when pricing a group", () => {
  it("defaults to solana for token names and candle lookups when no network is given", async () => {
    server = await standIn(groupRoute);
    const cg = coingeckoFor(server.url);
    const tokensSpy = vi.spyOn(cg, "tokens");
    const candlesSpy = vi.spyOn(cg, "poolMinuteCandles");

    await eventsFor(cg, rawWallet());

    expect(tokensSpy).toHaveBeenCalled();
    expect(tokensSpy.mock.calls.every((args) => args[0] === "solana")).toBe(true);
    expect(candlesSpy).toHaveBeenCalled();
    expect(candlesSpy.mock.calls.every((args) => args[0] === "solana")).toBe(true);
  });
});
