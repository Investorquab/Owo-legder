import { type ChainEvent, D } from "@owo/core";
import { describe, expect, it } from "vitest";
import { clipToRates, ratesEnd } from "../lib/rate-window";
import { buildReport } from "../lib/report";

const MAIN = "MainWa11et1111111111111111111111111111111111";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const TOK = "TokenMint1111111111111111111111111111111111";
const leg = (mint: string, n: string) => ({
  mint,
  symbol: mint === USDC ? "USDC" : "TOK",
  amount: D(n),
  usd: D(n),
  price: { kind: "trade" as const, ref: "t" },
});
const swap = (id: string, ms: number, sold: string, bought: string): ChainEvent => ({
  kind: "swap",
  id,
  sig: id,
  wallet: MAIN,
  time: Math.floor(ms / 1000),
  sold: leg(sold, "10"),
  bought: leg(bought, "10"),
});

describe("sales after the rate tables", () => {
  for (const country of ["NG", "GB"] as const) {
    it(`are left out with a notice instead of failing the report (${country})`, () => {
      const end = ratesEnd(country).cutoffMs;
      const events = [
        swap("buy", end - 86_400_000 * 2, USDC, TOK),
        swap("in", end - 3_600_000, TOK, USDC),
        swap("late", end + 3_600_000, USDC, TOK),
      ];
      expect(() =>
        buildReport({
          kind: "live",
          wallets: [{ address: MAIN, label: "Main", proof: "signed" }],
          events,
          country,
        }),
      ).toThrow();
      const clip = clipToRates(events, country);
      expect(clip.cut?.sales).toBe(1);
      expect(clip.events.map((e) => e.id)).toEqual(["buy", "in"]);
      const v = buildReport({
        kind: "live",
        wallets: [{ address: MAIN, label: "Main", proof: "signed" }],
        events: clip.events,
        country,
      });
      expect(v.found.sales).toBeGreaterThan(0);
    });
  }
});
