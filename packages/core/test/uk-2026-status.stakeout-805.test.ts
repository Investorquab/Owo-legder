import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, leg, MAIN, swap, USDC } from "./build";
import { buy, sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 disposal status", () => {
  it("marks a priced sale as counted and an unpriced sale as unpriced", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      // Priced sale inside the tax year: proceeds 2673.40 USD.
      sell("2026-08-20T10:00:00Z", BONK, "1000", "2673.4"),
      // Unpriced sale inside the tax year: no USD value on either leg.
      swap(MAIN, "2026-09-01T10:00:00Z", leg(BONK, "100", null), leg(USDC, "100", null)),
    ];
    const r = computeUk2026({ wallets: group, events }, rates);

    const priced = r.rows.find((x) => x.date === "2026-08-20");
    expect(priced?.disposal.gainGbp).not.toBeNull();
    expect(priced?.status).toBe("counted");

    const unpriced = r.rows.find((x) => x.date === "2026-09-01");
    expect(unpriced?.disposal.gainGbp).toBeNull();
    expect(unpriced?.status).toBe("unpriced");

    expect(r.counts.unpriced).toBe(1);
  });
});
