import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, DEAD, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 unknown-cost count", () => {
  it("counts only sales with no acquisition record as unknown cost", () => {
    const events = [
      // BONK is sold with no prior buy in the pool: every sold unit is unknown-cost.
      sell("2026-05-10T10:00:00Z", BONK, "1000", "2000"),
      // DEAD is held from an opening lot with a known cost: fully known sale.
      sell("2026-06-01T10:00:00Z", DEAD, "1000", "1336.1"),
    ];
    const r = computeUk2026(
      { wallets: group, events, opening: [opening(MAIN, DEAD, "1000", "1350.2")] },
      rates,
    );

    expect(r.counts.sales).toBe(2);
    expect(r.counts.unknownCost).toBe(1);

    const bonk = r.rows.find((x) => x.disposal.trade.mint === BONK);
    const dead = r.rows.find((x) => x.disposal.trade.mint === DEAD);
    expect(bonk?.costStatus).toBe("unknown");
    expect(dead?.costStatus).toBe("known");
  });
});
