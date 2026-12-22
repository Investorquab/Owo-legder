import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, MAIN, opening, USDC } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { buy, sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2025-12-31,1450", "2026-01-02,1500", "2026-03-06,1500");

describe("Nigeria 2026 partial-cost sale counts", () => {
  it("counts one sale whose cost basis is partly unknown", () => {
    // 5 BONK with no cost, then 5 BONK at $10. Selling 8 uses both lots (FIFO): partial cost.
    const r = readLedger({
      wallets: me,
      events: [sell("2026-03-06T10:00:00Z", BONK, "8", "80")],
      opening: [opening(MAIN, BONK, "5", null), opening(MAIN, BONK, "5", "10")],
    });
    expect(r.disposals.map((d) => d.costStatus)).toEqual(["partial"]);
    const ng = computeNg2026(r, nfem);
    expect(ng.counts.sales).toBe(1);
    expect(ng.counts.partialCost).toBe(1);
  });

  it("counts zero partial-cost sales when every sale is fully costed", () => {
    // 10 BONK bought at $10 in total; sale uses only that lot: known cost.
    const r = readLedger({
      wallets: me,
      events: [sell("2026-03-06T10:00:00Z", BONK, "10", "100")],
      opening: [opening(MAIN, BONK, "10", "10")],
    });
    const ng = computeNg2026(r, nfem);
    expect(ng.counts.sales).toBe(1);
    expect(ng.counts.partialCost).toBe(0);
  });

  it("counts two partial-cost sales alongside a fully-costed one", () => {
    // BONK and DEAD each have 5 uncosted units then 5 at $10; each sale of 8 is partial.
    // A third sale of a fully costed lot must not be counted as partial.
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "8", "80"),
        sell("2026-03-06T11:00:00Z", DEAD, "8", "80"),
        buy("2026-03-06T12:00:00Z", BONK, "10", "10"),
      ],
      opening: [
        opening(MAIN, BONK, "5", null),
        opening(MAIN, BONK, "5", "10"),
        opening(MAIN, DEAD, "5", null),
        opening(MAIN, DEAD, "5", "10"),
        opening(MAIN, USDC, "10", "10"),
      ],
    });
    const ng = computeNg2026(r, nfem);
    // Three disposals in all: the USDC sold for BONK is also a sale, and it is fully costed.
    expect(ng.counts.sales).toBe(3);
    expect(ng.counts.partialCost).toBe(2);
  });
});
