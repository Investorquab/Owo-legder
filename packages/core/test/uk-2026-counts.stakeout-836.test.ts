import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 sale counts", () => {
  it("counts a known-cost sale and a no-holding sale separately", () => {
    // Opening holding of 1000 BONK with a known cost, sold in full in the tax year: known cost.
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const events = [
      sell("2026-05-10T10:00:00Z", BONK, "1000", "1341.2"),
      // Nothing left in the pool and no buy within 30 days: cost is unknown.
      sell("2026-06-10T10:00:00Z", BONK, "500", "670.6"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);

    expect(r.counts.sales).toBe(2);
    expect(r.counts.unknownCost).toBe(1);
    expect(r.counts.partialCost).toBe(0);
    expect(r.counts.unpriced).toBe(0);

    const known = r.rows.find((x) => x.disposal.trade.date === "2026-05-10");
    const unknown = r.rows.find((x) => x.disposal.trade.date === "2026-06-10");
    expect(known?.costStatus).toBe("known");
    expect(unknown?.costStatus).toBe("unknown");
  });
});
