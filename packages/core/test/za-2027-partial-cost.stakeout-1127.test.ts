import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { BONK, MAIN, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

describe("South Africa 2027: cost-status counts", () => {
  it("counts an in-year disposal with part of its cost unknown as partial", () => {
    const r = readLedger({
      wallets,
      // 4 BONK bought for $40; then 10 BONK sold for $200. 6 BONK have no known purchase: partial cost.
      // 5 TOK held from the opening, sold in full at known cost: not partial.
      opening: [opening(MAIN, USDC, "40", "40"), opening(MAIN, TOK, "5", "5")],
      events: [
        buy("2026-02-01T10:00:00Z", BONK, "4", "40"),
        sell("2026-03-01T10:00:00Z", BONK, "10", "200"),
        sell("2026-05-01T10:00:00Z", TOK, "5", "10"),
      ],
    });
    const report = computeZa2027(r);

    const partial = report.rows.filter((row) => row.disposal.costStatus === "partial");
    expect(partial).toHaveLength(1);
    expect(partial[0]?.disposal.mint).toBe(BONK);
    expect(report.counts.partialCost).toBe(1);
  });
});
