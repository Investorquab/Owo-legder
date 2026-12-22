import { describe, expect, it } from "vitest";
import { D } from "../src/money";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, DEAD, leg, MAIN, move, OLD, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { ukGroup as group, ukRates as rates } from "./helpers/uk-2026";

describe("UK 2026 to 2027 cost status counts", () => {
  it("counts only the sale with wholly unknown cost as unknownCost", () => {
    // Costed USDC held from before the events, so spending it is a known-cost sale.
    const held = opening(MAIN, USDC, "5000", "5000");
    const events = [
      // Coin received from an unproven wallet: no cost basis is known for it.
      ...move(OLD, MAIN, "2026-04-10T10:00:00Z", leg(DEAD, "1000", "500")),
      // Sold in June: every token sold comes from the no-cost receipt.
      sell("2026-06-01T10:00:00Z", DEAD, "1000", "1339.9"),
      // Normally costed coin: bought for USDC in May, sold in August.
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sell("2026-08-20T10:00:00Z", BONK, "1000", "2673.4"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates, { taxableIncomeGbp: D(0) });

    const unknown = r.rows.find((x) => x.disposal.trade.mint === DEAD);
    const known = r.rows.find((x) => x.disposal.trade.mint === BONK);
    expect(unknown?.costStatus).toBe("unknown");
    expect(known?.costStatus).toBe("known");

    expect(r.counts.sales).toBe(3);
    expect(r.counts.unknownCost).toBe(1);
    expect(r.counts.partialCost).toBe(0);
  });
});
