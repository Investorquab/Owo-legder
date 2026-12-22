import { describe, expect, it } from "vitest";
import { computeUk2026, uk2026 } from "../src/packs/uk-2026";
import { BONK } from "./build";
import { buy, sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";
import { soloGroup as group } from "./helpers/wallets";

describe("UK 2026 pack rule ids", () => {
  it("gives every rule a non-empty id", () => {
    for (const rule of uk2026.rules) {
      expect(rule.id.trim()).not.toBe("");
    }
  });

  it("gives every rule a unique id", () => {
    const ids = uk2026.rules.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a gbp-rate rule with its expected text and url", () => {
    const rule = uk2026.rules.find((r) => r.id === "gbp-rate");
    expect(rule).toBeDefined();
    expect(rule?.text).toBe(
      "Dollar values are converted to pounds at HMRC's published monthly rate for the month of the trade.",
    );
    expect(rule?.url).toBe("https://www.trade-tariff.service.gov.uk/exchange_rates");
  });

  it("resolves every rule id a disposal row cites to a pack rule", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sell("2026-08-20T10:00:00Z", BONK, "1000", "2673.4"),
    ];
    const report = computeUk2026({ wallets: group, events }, rates);
    expect(report.rows.length).toBeGreaterThan(0);

    const ids = new Set(uk2026.rules.map((rule) => rule.id));
    for (const row of report.rows) {
      expect(row.rules).toContain("gbp-rate");
      for (const id of row.rules) {
        expect(ids.has(id), `rule id ${JSON.stringify(id)} resolves to a pack rule`).toBe(true);
      }
    }
  });
});
