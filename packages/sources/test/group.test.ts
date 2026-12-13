import { afterEach, describe, expect, it } from "vitest";
import { CoinGecko } from "../src/coingecko";
import { eventsFor, suggestWallets } from "../src/group";
import { fixture, type StandIn, standIn } from "./stand-in";

const MAIN = "MainWa11et1111111111111111111111111111111111";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const noWait = { retries: 0, baseDelayMs: 1, sleep: async () => {} };

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
});

describe("building priced events for a group", () => {
  it("names unknown tokens, prices the anomalous swap from its candle, and keeps the transfer", async () => {
    server = await standIn((url) => {
      if (url.pathname.includes("/tokens/multi/"))
        return {
          json: {
            data: [{ id: "u", attributes: { address: USDC, name: "USD Coin", symbol: "USDC", decimals: 6 } }],
          },
        };
      if (url.pathname.includes("/ohlcv/minute")) return { json: fixture("ohlcv.json") };
      return { status: 404, json: {} };
    });
    const cg = new CoinGecko({ apiKey: "k", plan: "pro", baseUrl: server.url, retry: noWait });
    const raw = [
      {
        address: MAIN,
        trades: [
          ...(fixture("trades-page1.json") as { data: never[] }).data,
          ...(fixture("trades-page2.json") as { data: never[] }).data,
        ],
        transfers: (fixture("transfers.json") as { data: never[] }).data,
        sol: [],
        solComplete: true,
      },
    ];
    const events = await eventsFor(cg, raw);
    const swaps = events.filter((e) => e.kind === "swap");
    expect(swaps.map((s) => (s.kind === "swap" ? s.sold.symbol : ""))).toEqual(["USDC", "Bonk"]);
    expect(swaps.every((s) => s.kind === "swap" && s.sold.usd !== null)).toBe(true);
    expect(events.filter((e) => e.kind === "transfer")).toHaveLength(1);
    // Only USDC was unknown: Bonk's name came from the transfer rows.
    expect(server.hits.filter((h) => h.path.includes("/tokens/multi/"))[0]?.path).toContain(USDC);
  });
});

describe("wallet suggestions", () => {
  it("suggests addresses the group sends to often, never ones already in it", () => {
    const tr = (counterparty: string, i: number) => ({
      kind: "transfer" as const,
      id: `t${i}`,
      sig: `t${i}`,
      wallet: MAIN,
      time: i,
      direction: "out" as const,
      counterparty,
      leg: {
        mint: USDC,
        symbol: "USDC",
        amount: {} as never,
        usd: null,
        price: { kind: "missing" as const },
      },
    });
    const events = [
      ...[1, 2, 3, 4].map((i) => tr("Often", i)),
      ...[5, 6].map((i) => tr("Rare", i)),
      ...[7, 8, 9].map((i) => tr(MAIN, i)),
    ];
    expect(suggestWallets([{ address: MAIN, label: "Main", proof: "signed" }], events)).toEqual([
      { address: "Often", count: 4, sent: 4, received: 0 },
    ]);
  });
});
