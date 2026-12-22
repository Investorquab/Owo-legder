import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { BONK, MAIN, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

describe("South Africa 2027: cost status counts", () => {
  it("counts only the unknown-cost sales as unknownCost, not every sale", () => {
    const reading = readLedger({
      wallets,
      // USDC held at a known cost: selling it is a known-cost sale.
      opening: [opening(MAIN, USDC, "1000", "1000")],
      events: [
        // Known: sells 1,000 USDC whose cost is on record.
        buy("2026-04-01T10:00:00Z", TOK, "100", "1000"),
        // Unknown: sells BONK with no purchase on record at all.
        sell("2026-05-01T10:00:00Z", BONK, "500", "500"),
        // Partial: sells 150 TOKEN, of which 100 has a known cost and 50 has none.
        sell("2026-06-01T10:00:00Z", TOK, "150", "150"),
      ],
    });
    const report = computeZa2027(reading);

    expect(report.counts.sales).toBe(3);
    expect(report.counts.unknownCost).toBe(1);
    expect(report.counts.partialCost).toBe(1);
  });
});
