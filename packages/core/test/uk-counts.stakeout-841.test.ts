import { describe, expect, it } from "vitest";
import { BONK, DEAD, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 cost status counts", () => {
  it("counts a sale with no known cost basis as unknownCost, and leaves partialCost alone", () => {
    // BONK is sold with no acquisition and no opening lot: entirely unknown cost.
    const unknownSale = sell("2026-05-10T10:00:00Z", BONK, "1000", "1350.2");
    // DEAD: an opening lot of 100 with known cost, then 200 sold. 100 are covered, 100 have no cost.
    const partialSale = sell("2026-06-01T10:00:00Z", DEAD, "200", "270.04");
    const held = opening(MAIN, DEAD, "100", "135.02");

    const r = ukReport([unknownSale, partialSale], [held]);

    const unknownRow = r.rows.find((x) => x.disposal.trade.mint === BONK);
    const partialRow = r.rows.find((x) => x.disposal.trade.mint === DEAD);
    expect(unknownRow?.costStatus).toBe("unknown");
    expect(partialRow?.costStatus).toBe("partial");

    expect(r.counts.sales).toBe(2);
    expect(r.counts.unknownCost).toBe(1);
    expect(r.counts.partialCost).toBe(1);
  });
});
