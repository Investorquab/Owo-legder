import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

describe("Nigeria 2026 pack, cost status counts", () => {
  it("counts one unknown-cost disposal and leaves the known-cost sale out of it", () => {
    // BONK has an opening lot with no cost, so its sale has unknown cost.
    // DEAD has an opening lot costing $100, so its sale has known cost.
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "150"),
        sell("2026-03-06T11:00:00Z", DEAD, "10", "150"),
      ],
      opening: [opening(MAIN, BONK, "10", null), opening(MAIN, DEAD, "10", "100")],
    });

    const bonk = r.disposals.find((d) => d.mint === BONK);
    const dead = r.disposals.find((d) => d.mint === DEAD);
    expect(bonk?.costStatus).toBe("unknown");
    expect(dead?.costStatus).toBe("known");

    const ng = computeNg2026(r, nfem);
    expect(ng.counts.sales).toBe(2);
    expect(ng.counts.unknownCost).toBe(1);
    expect(ng.counts.partialCost).toBe(0);
  });
});
