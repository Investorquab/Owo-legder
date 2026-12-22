import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { MAIN, opening, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

const PART = "PartMint11111111111111111111111111111111111";

describe("South Africa 2027: cost status counts", () => {
  it("counts each sale of coins with unknown cost, and no others", () => {
    const r = readLedger({
      wallets,
      // Bought 400 PART for $400, then sold 1,000: 600 PART have no recorded purchase (partial).
      // TOK is sold with no purchase at all (unknown cost), inside the 2027 tax year.
      opening: [opening(MAIN, USDC, "1000", "1000")],
      events: [
        buy("2026-04-01T10:00:00Z", PART, "400", "400"),
        sell("2026-06-01T10:00:00Z", PART, "1000", "1000"),
        sell("2026-07-01T10:00:00Z", TOK, "1000", "1000"),
      ],
    });

    const report = computeZa2027(r);
    const unknownRows = report.rows.filter((row) => row.disposal.costStatus === "unknown");

    expect(unknownRows).toHaveLength(1);
    expect(unknownRows[0]?.disposal.mint).toBe(TOK);
    expect(report.counts.unknownCost).toBe(1);
    expect(report.counts.partialCost).toBe(1);
  });
});
