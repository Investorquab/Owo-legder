import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, DEAD, MAIN, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 totals", () => {
  it("keeps losses out of gains and nets them against gains", () => {
    // Opening cost $1341.20 in June 2025 at 1.3412 is £1,000 for each token.
    const heldBonk = opening(MAIN, BONK, "1000", "1341.2");
    const heldDead = opening(MAIN, DEAD, "1000", "1341.2");
    const events = [
      // Winning sale: proceeds $1737.71 at 1.3367 is £1,300, so a gain of £300.
      sell("2026-08-20T10:00:00Z", BONK, "1000", "1737.71"),
      // Losing sale: proceeds $1176.30 at 1.3367 is £880, so a loss of £120.
      sell("2026-08-21T10:00:00Z", DEAD, "1000", "1176.3"),
    ];

    const r = computeUk2026({ wallets: group, events, opening: [heldBonk, heldDead] }, rates);

    expect(r.totals.gainsGbp.toFixed(2)).toBe("300.00");
    expect(r.totals.lossesGbp.toFixed(2)).toBe("-120.00");
    expect(r.totals.netGbp.toFixed(2)).toBe("180.00");
  });
});
