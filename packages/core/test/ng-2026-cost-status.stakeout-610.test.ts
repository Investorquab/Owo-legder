import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const PEPE = "Pepe1111111111111111111111111111111111111pump";

describe("Nigeria 2026 cost-status counts", () => {
  it("counts only unknown-cost sales as unknown and only partial-cost sales as partial", () => {
    const r = readLedger({
      wallets: me,
      events: [
        // DEAD has no purchase on record: the whole sale has unknown cost.
        sell("2026-03-06T10:00:00Z", DEAD, "10", "100"),
        // BONK bought for $100 and sold for $150: known cost.
        buy("2026-03-06T10:30:00Z", BONK, "10", "100"),
        sell("2026-03-06T11:00:00Z", BONK, "10", "150"),
        // PEPE: 4 bought for $40, then 10 sold: 6 with no cost on record, so partial.
        buy("2026-03-06T12:00:00Z", PEPE, "4", "40"),
        sell("2026-03-06T13:00:00Z", PEPE, "10", "200"),
      ],
      opening: [opening(MAIN, USDC, "140", "140")],
    });

    const ng = computeNg2026(r, nfem);

    expect(ng.rows.find((x) => x.disposal.mint === DEAD)?.disposal.costStatus).toBe("unknown");
    expect(ng.rows.find((x) => x.disposal.mint === BONK)?.disposal.costStatus).toBe("known");
    expect(ng.rows.find((x) => x.disposal.mint === PEPE)?.disposal.costStatus).toBe("partial");

    expect(ng.counts.sales).toBe(ng.rows.length);
    expect(ng.counts.unknownCost).toBe(1);
    expect(ng.counts.partialCost).toBe(1);
    expect(ng.counts.unknownCost).toBeLessThan(ng.counts.sales);
  });
});
