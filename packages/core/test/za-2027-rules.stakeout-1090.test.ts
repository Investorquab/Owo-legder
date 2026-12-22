import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { BONK, DEAD, leg, MAIN, opening, swap } from "./build";
import { nil } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { TOK, zaWallets as wallets } from "./helpers/za-2027";

describe("South Africa 2027: per-disposal rules", () => {
  it("tags only a nil-priced disposal with the nil rule", () => {
    const r = readLedger({
      wallets,
      opening: [opening(MAIN, DEAD, "5", "0"), opening(MAIN, TOK, "1000", "1000")],
      events: [
        // Nil-priced sale of DEAD for nil-priced BONK, inside 2026/27.
        swap(MAIN, "2026-04-01T10:00:00Z", leg(DEAD, "5", "0", nil), leg(BONK, "1", "0", nil)),
        // Priced sale of TOK for USDC, inside 2026/27.
        sell("2026-06-01T10:00:00Z", TOK, "1000", "1500"),
      ],
    });
    const report = computeZa2027(r);

    const nilRow = report.rows.find((row) => row.disposal.mint === DEAD);
    const pricedRow = report.rows.find((row) => row.disposal.mint === TOK);
    expect(nilRow?.disposal.price.kind).toBe("nil");
    expect(pricedRow?.disposal.price.kind).toBe("trade");

    expect(nilRow?.rules).toEqual(["za-swap", "za-fifo", "za-rate", "nil"]);
    expect(pricedRow?.rules).toEqual(["za-swap", "za-fifo", "za-rate"]);
    expect(nilRow?.rules).toContain("nil");
    expect(pricedRow?.rules).not.toContain("nil");
  });
});
