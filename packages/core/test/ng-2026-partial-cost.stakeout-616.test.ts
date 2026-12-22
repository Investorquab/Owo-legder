import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2025-12-31,1450", "2026-03-06,1500");

describe("Nigeria 2026 cost status counts", () => {
  it("counts only partial-cost disposals as partialCost", () => {
    // BONK: 5 with known cost, 5 with unknown cost. Selling 10 is partial.
    // DEAD: 10 with unknown cost. Selling 10 is unknown.
    // USDC: 100 with known cost. Selling 10 is known.
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "20"),
        sell("2026-03-06T11:00:00Z", DEAD, "10", "5"),
        buy("2026-03-06T12:00:00Z", BONK, "10", "10"),
      ],
      opening: [
        opening(MAIN, BONK, "5", "10"),
        opening(MAIN, BONK, "5", null),
        opening(MAIN, DEAD, "10", null),
        opening(MAIN, USDC, "100", "100"),
      ],
    });
    const statuses = r.disposals.map((d) => d.costStatus);
    expect(statuses).toEqual(["partial", "unknown", "known"]);

    const ng = computeNg2026(r, nfem);
    expect(ng.counts).toEqual({ sales: 3, unknownCost: 1, partialCost: 1, unpriced: 0 });
  });
});
