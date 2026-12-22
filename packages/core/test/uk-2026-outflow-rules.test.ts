import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK, leg, MAIN, opening } from "./build";
import { sent } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 outflows", () => {
  it("reports a coin sent to a stranger as an outflow, not a sale, with its own rules", () => {
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const events = [sent("gift-2", "2026-07-01T10:00:00Z", leg(BONK, "400", "600"))];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);

    const outflow = r.outflows.find((x) => x.eventId === "gift-2");
    expect(outflow).toBeDefined();
    expect(r.rows.find((x) => x.eventId === "gift-2")).toBeUndefined();
    expect(outflow?.rules).not.toContain("uk-swap");
    expect(r.counts.sales).toBe(0);
  });
});
