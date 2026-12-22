import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, leg, MAIN, opening, swap, USDC } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

describe("Nigeria 2026 pack, USD gain total", () => {
  it("sums only the priced disposals' USD gains, including a loss", () => {
    // BONK: cost $100, sold for $60 -> gain -$40 (priced, negative).
    // USDC: cost $10, sold for $150 -> gain +$140 (priced, positive).
    // DEAD: sold with no USD value -> gain unknown (unpriced), excluded.
    // Expected totals.gainUsd = -40 + 140 = 100.
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "60"),
        swap(MAIN, "2026-03-06T11:00:00Z", leg(USDC, "10", "150"), leg(BONK, "150", "150")),
        swap(MAIN, "2026-03-06T12:00:00Z", leg(DEAD, "5", null), leg(BONK, "1", null)),
      ],
      opening: [opening(MAIN, BONK, "10", "100"), opening(MAIN, USDC, "10", "10")],
    });
    const ng = computeNg2026(r, nfem);
    expect(ng.rows.filter((x) => x.disposal.gainUsd === null)).toHaveLength(1);
    expect(ng.totals.gainUsd.toString()).toBe("100");
  });
});
