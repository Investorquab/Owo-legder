import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import { BONK } from "./build";
import { buy } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 to 2027 report identity", () => {
  it("labels the report as the uk-2026 pack", () => {
    const events = [buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2")];
    const r = computeUk2026({ wallets: group, events }, rates);
    expect(r.pack).toBe("uk-2026");
  });
});
