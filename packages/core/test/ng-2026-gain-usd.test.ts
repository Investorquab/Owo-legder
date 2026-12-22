import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, leg, MAIN, opening, swap, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const OTHER = "Other1111111111111111111111111111111111111111";

const nfem = nfemTable("2025-12-31,1450", "2026-03-06,1500");

describe("Nigeria 2026 pack, dollar gain total", () => {
  it("sums priced dollar gains, netting losses, and ignores unpriced disposals", () => {
    // BONK: cost $100, sold for $200 -> gain +$100.
    // DEAD: cost $100, sold for $60 -> loss -$40.
    // OTHER: no lot and no price -> unpriced, gainUsd null.
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "200"),
        sell("2026-03-06T11:00:00Z", DEAD, "10", "60"),
        swap(MAIN, "2026-03-06T12:00:00Z", leg(OTHER, "5", null), leg(USDC, "1", null)),
      ],
      opening: [opening(MAIN, BONK, "10", "100"), opening(MAIN, DEAD, "10", "100")],
    });
    const ng = computeNg2026(r, nfem);
    expect(ng.counts.unpriced).toBe(1);
    expect(ng.totals.gainUsd.toString()).toBe("60");
  });
});
