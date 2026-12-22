import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2026-01-02,1500", "2026-03-06,1500");

describe("Nigeria 2026 cost status counts", () => {
  it("counts an in-year sale with unknown cost and a partial-cost sale separately", () => {
    const r = readLedger({
      wallets: me,
      events: [
        // Buys 4 BONK for $40 (known cost).
        buy("2026-03-06T10:00:00Z", BONK, "4", "40"),
        // Sells 10 BONK: 4 from the lot above, 6 with no purchase on record: partial.
        sell("2026-03-06T11:00:00Z", BONK, "10", "200"),
        // Sells 5 DEAD with no lot at all: unknown cost.
        sell("2026-03-06T12:00:00Z", DEAD, "5", "50"),
      ],
      opening: [opening(MAIN, USDC, "40", "40")],
    });

    const bonk = r.disposals.find((d) => d.mint === BONK);
    const dead = r.disposals.find((d) => d.mint === DEAD);
    expect(bonk?.costStatus).toBe("partial");
    expect(dead?.costStatus).toBe("unknown");

    const ng = computeNg2026(r, nfem);
    expect(ng.counts.sales).toBe(3);
    expect(ng.counts.unknownCost).toBe(1);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.counts.unpriced).toBe(0);
  });
});
