import { describe, expect, it } from "vitest";
import { foundCost } from "../src/found-cost";
import type { GroupWallet } from "../src/types";
import { BONK, BOT, leg, MAIN, move, OLD, opening, swap, t, USDC } from "./build";

describe("found-cost counter", () => {
  // Main buys, sends half to Bot and half to Old. Each sells there. Bot also buys and sells
  // on its own, which a single-wallet reading prices correctly.
  const events = [
    swap(MAIN, "2026-02-01T00:00:00Z", leg(USDC, "100", "100"), leg(BONK, "100", "100")),
    ...move(MAIN, BOT, "2026-02-01T00:10:00Z", leg(BONK, "50", "50")),
    ...move(MAIN, OLD, "2026-02-01T00:20:00Z", leg(BONK, "50", "50")),
    swap(BOT, "2026-02-02T00:00:00Z", leg(BONK, "50", "80"), leg(USDC, "80", "80")),
    swap(OLD, "2026-02-03T00:00:00Z", leg(BONK, "50", "90"), leg(USDC, "90", "90")),
  ];
  const wallets: GroupWallet[] = [
    { address: MAIN, label: "Main", proof: "signed" },
    { address: BOT, label: "Bot", proof: "signed" },
    { address: OLD, label: "Old", proof: "marked" },
  ];
  const inYear = (s: number) => s >= t("2026-01-01T00:00:00Z") && s < t("2027-01-01T00:00:00Z");

  it("counts sales at unknown cost alone, then as each wallet joins", () => {
    const f = foundCost(wallets, events, inYear, [opening(MAIN, USDC, "100", "100")]);
    // Alone: the BONK sales in Bot and Old have unknown cost; the USDC spent in Main
    // has a known cost. So 2 of 3 sales are at unknown cost.
    expect(f.singleWallet.unknownCostSales).toBe(2);
    expect(f.singleWallet.gainUsd).toBe("170");
    expect(f.steps.map((s) => s.unknownCostSales)).toEqual([2, 1, 0]);
    expect(f.steps.map((s) => s.found)).toEqual([0, 1, 1]);
    expect(f.group.unknownCostSales).toBe(0);
    // Group gain: (80 - 50) + (90 - 50) = 70.
    expect(f.group.gainUsd).toBe("70");
  });

  it("keeps sales with no purchase on record apart, and never counts them as found", () => {
    // Main sends Bot BONK it has no record of buying (bought before the history read), then
    // Bot sells it. Alone, Bot's sale has unknown cost (received from outside). As one
    // person it is still unknown: nobody in the group has a purchase on record.
    const evs = [
      ...move(MAIN, BOT, "2026-04-01T00:00:00Z", leg(BONK, "40", "40")),
      swap(BOT, "2026-04-02T00:00:00Z", leg(BONK, "40", "60"), leg(USDC, "60", "60")),
    ];
    const wallets: GroupWallet[] = [
      { address: MAIN, label: "Main", proof: "signed" },
      { address: BOT, label: "Bot", proof: "signed" },
    ];
    const f = foundCost(wallets, evs, inYear);
    expect(f.singleWallet.unknownCostSales).toBe(1);
    expect(f.singleWallet.noRecordSales).toBe(0);
    expect(f.group.unknownCostSales).toBe(1);
    expect(f.group.noRecordSales).toBe(1);
    expect(f.steps.map((s) => s.found)).toEqual([0, 0]);
  });
});
