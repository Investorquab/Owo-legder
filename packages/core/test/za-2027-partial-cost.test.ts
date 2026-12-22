import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { D } from "../src/money";
import { computeZa2027 } from "../src/packs/za-2027";
import { MAIN, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

describe("South Africa 2027: partial-cost sales are counted separately", () => {
  it("counts only the sales whose cost is partly unknown as partial", () => {
    // 500 TOK held from before the history starts, with no known cost; FIFO takes them first.
    const reading = readLedger({
      wallets,
      opening: [opening(MAIN, USDC, "1000", "1000"), opening(MAIN, TOK, "500", null)],
      events: [
        // Buys 500 TOK at a known cost of 500 USDC (sells 500 USDC held at known cost).
        buy("2026-04-01T10:00:00Z", TOK, "500", "500"),
        // Sells 1,000 TOK: 500 unknown-cost lots plus 500 known-cost lots, so partial.
        sell("2026-06-01T10:00:00Z", TOK, "1000", "1100"),
        // Sells 100 USDC held at known cost: fully known.
        buy("2026-07-01T10:00:00Z", TOK, "100", "100"),
      ],
    });

    const report = computeZa2027(reading);
    const partial = reading.disposals.filter((d) => d.costStatus === "partial");
    const known = reading.disposals.filter((d) => d.costStatus === "known");

    expect(partial).toHaveLength(1);
    expect(known.length).toBeGreaterThan(0);
    if (!partial[0]) throw new Error("partial[0] is missing");
    expect(partial[0].mint).toBe(TOK);
    expect(report.counts.partialCost).toBe(partial.length);
    expect(report.counts.partialCost).toBeLessThan(report.counts.sales);
    expect(report.counts.sales).toBe(reading.disposals.length);
    expect(D(report.counts.unknownCost).isZero()).toBe(true);
  });
});
