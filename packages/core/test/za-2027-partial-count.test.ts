import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { BONK, MAIN, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { zaWallets as wallets } from "./helpers/za-2027";

describe("South Africa 2027: sales with partly known cost", () => {
  it("counts a partial-cost sale apart from a known-cost one", () => {
    const r = readLedger({
      wallets,
      events: [
        // Known cost: 40 USDC held at $40 is spent for 4 BONK, so the USDC sale has a known cost.
        buy("2026-04-01T10:00:00Z", BONK, "4", "40"),
        // Partial cost: 10 BONK sold, only 4 of them bought, so 6 have unknown cost.
        sell("2026-05-01T10:00:00Z", BONK, "10", "200"),
      ],
      opening: [opening(MAIN, USDC, "40", "40")],
    });
    expect(r.disposals.find((d) => d.mint === BONK)?.costStatus).toBe("partial");
    expect(r.disposals.find((d) => d.mint === USDC)?.costStatus).toBe("known");

    const report = computeZa2027(r);
    expect(report.counts.sales).toBe(2);
    expect(report.counts.partialCost).toBe(1);
    expect(report.counts.unknownCost).toBe(0);
  });
});
