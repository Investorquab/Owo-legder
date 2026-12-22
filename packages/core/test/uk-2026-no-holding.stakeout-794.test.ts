import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 disposal rules", () => {
  it("does not list no-holding among the rules of a sale with nothing to match", () => {
    // MAIN sells BONK it never bought: no same-day, 30-day or pool holding, so the part is no-holding.
    const events = [sell("2026-06-01T10:00:00Z", BONK, "1000", "1339.9")];
    const r = computeUk2026({ wallets: group, events }, rates);
    const row = r.rows.find((x) => x.disposal.trade.mint === BONK);
    expect(row).toBeDefined();
    expect(row?.costStatus).toBe("unknown");
    expect(row?.rules).toEqual(["uk-swap", "uk-pool", "gbp-rate"]);
    expect(row?.rules).not.toContain("no-holding");
  });
});
