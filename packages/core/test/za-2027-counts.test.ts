import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { leg, MAIN, opening, swap, USDC } from "./build";
import { sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

const BONK_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const DEAD_MINT = "Dead111111111111111111111111111111111111pump";

describe("South Africa 2027: sale counts by status", () => {
  it("counts each sale status with a non-zero value for every filter", () => {
    const reading = readLedger({
      wallets,
      opening: [
        // Half of the BONK sold below is costed; the other half has no lot.
        opening(MAIN, BONK_MINT, "500", "500"),
        // DEAD is costed, but its sale has no market price.
        opening(MAIN, DEAD_MINT, "10", "10"),
      ],
      events: [
        // No lot at all: the whole sale has unknown cost.
        sell("2026-06-01T10:00:00Z", TOK, "100", "300"),
        // 1,000 sold with 500 costed: partial cost.
        sell("2026-06-02T10:00:00Z", BONK_MINT, "1000", "2000"),
        // Proceeds unknown on both legs: unpriced.
        swap(MAIN, "2026-06-03T10:00:00Z", leg(DEAD_MINT, "10", null), leg(USDC, "10", null)),
      ],
    });

    const r = computeZa2027(reading);

    expect(r.counts).toEqual({ sales: 3, unknownCost: 1, partialCost: 1, unpriced: 1 });
  });
});
