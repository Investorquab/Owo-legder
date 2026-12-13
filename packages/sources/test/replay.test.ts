// Replays real CoinGecko responses recorded on 13 Dec 2026 (1 Mar to 13 Dec 2026) for two public
// wallets linked by transfers, not proven to be one person. Prices come from the trades themselves.
import { type ChainEvent, foundCost, type GroupWallet, readLedger } from "@owo/core";
import { describe, expect, it } from "vitest";
import type { CgTrade, CgTransfer } from "../src/coingecko";
import { walletEvents } from "../src/normalize";
import { decodeSnapshot, encodeSnapshot } from "../src/snapshot";
import { recorded } from "./stand-in";

const A = "F9UmMq9JHLpSTdYT3oJSFBr3Eys6Y2DLBGtp7ZivGnxx";
const B = "9H24jxyBCR8z8wdkng2ZG6tp6PUSGdiseBojAMxVNgHH";
const trades = (p: string) => (recorded(`trades-${p}.json`) as { data: CgTrade[] }).data;
const transfers = (p: string) => (recorded(`transfers-${p}.json`) as { data: CgTransfer[] }).data;
const inYear = (s: number) => s >= Date.UTC(2026, 0, 1) / 1000 && s < Date.UTC(2027, 0, 1) / 1000;
const wallets: GroupWallet[] = [
  { address: A, label: "Wallet A", proof: "marked" },
  { address: B, label: "Wallet B", proof: "marked" },
];

function events(): ChainEvent[] {
  const book = new Map();
  const group = new Set([A, B]);
  return [
    ...walletEvents(A, trades("F9UmMq"), transfers("F9UmMq"), [], book, group),
    ...walletEvents(B, trades("9H24jx"), transfers("9H24jx"), [], book, group),
  ];
}

describe("recorded real wallets", () => {
  it("parses every trade, with a trade price on both legs", () => {
    const swaps = events().filter((e) => e.kind === "swap");
    expect(swaps).toHaveLength(139);
    expect(swaps.every((s) => s.kind === "swap" && s.sold.usd !== null && s.bought.usd !== null)).toBe(true);
  });

  it("pairs both sides of every move, including sends made inside a swap", () => {
    const r = readLedger({ wallets, events: events() });
    expect(r.moves).toHaveLength(25);
    expect(r.moves.every((m) => m.paired)).toBe(true);
    expect(r.moves.filter((m) => m.from === A)).toHaveLength(14);
  });

  it("finds a cost for 28 sales once the two wallets are read as one", () => {
    const f = foundCost(wallets, events(), inYear);
    expect([f.singleWallet.unknownCostSales, f.group.unknownCostSales]).toEqual([90, 62]);
    expect(f.steps.map((s) => s.found)).toEqual([0, 28]);
    expect(f.group.noRecordSales).toBe(16);
  });
});

describe("snapshot", () => {
  it("gives back the same events, amounts and prices it was given", () => {
    const evs = events();
    const back = decodeSnapshot(
      encodeSnapshot({
        takenAt: "2026-12-13T15:00:00Z",
        historyFrom: "2026-03-01T00:00:00Z",
        wallets,
        events: evs,
        partialSol: [],
      }),
    );
    expect(back.events).toHaveLength(evs.length);
    expect(foundCost(wallets, back.events, inYear)).toEqual(foundCost(wallets, evs, inYear));
    const s = back.events.find((e) => e.kind === "swap");
    if (s?.kind !== "swap") throw new Error("expected a swap");
    expect(s.sold.amount.plus(1).gt(s.sold.amount)).toBe(true);
  });
});
