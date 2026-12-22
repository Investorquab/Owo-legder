import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { airdrop, BONK, DEAD, leg, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2026-01-02,1500", "2026-03-01,1500", "2026-03-06,1500");

describe("Nigeria 2026 cost-status counts", () => {
  it("counts only unknown-cost sales as unknownCost, and partial ones separately", () => {
    const r = readLedger({
      wallets: me,
      events: [
        // Sale 1: BONK from an opening lot with no cost. Fully unknown.
        sell("2026-03-06T10:00:00Z", BONK, "10", "100"),
        // Sale 2: USDC from an opening lot with a known cost. Known.
        buy("2026-03-06T11:00:00Z", BONK, "10", "10"),
        // Sale 3: DEAD with 5 units of no-cost opening lot (earliest) and 5 units
        // from an airdrop with a known value. Partial.
        airdrop(MAIN, "2026-03-01T10:00:00Z", leg(DEAD, "5", "50")),
        sell("2026-03-06T12:00:00Z", DEAD, "10", "120"),
      ],
      opening: [
        opening(MAIN, BONK, "10", null),
        opening(MAIN, USDC, "100", "100"),
        opening(MAIN, DEAD, "5", null),
      ],
    });

    const ng = computeNg2026(r, nfem);

    expect(ng.rows.map((x) => x.disposal.costStatus)).toEqual(["unknown", "known", "partial"]);
    expect(ng.counts.sales).toBe(3);
    expect(ng.counts.unknownCost).toBe(1);
    expect(ng.counts.partialCost).toBe(1);
  });
});
