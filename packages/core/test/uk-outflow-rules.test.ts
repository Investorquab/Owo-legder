import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 outflow rules", () => {
  it("keeps the pool and GBP rate rules on a coin sent to a stranger, and drops only the swap rule", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
    ];
    const r = ukReport(events);
    expect(r.outflows).toHaveLength(1);
    const row = r.outflows[0];
    const matchedRules = [
      ...new Set((row?.disposal.parts ?? []).filter((p) => p.rule !== "no-holding").map((p) => p.rule)),
    ];
    expect(row?.rules).toEqual(["uk-pool", ...matchedRules, "gbp-rate"]);
    expect(row?.rules).toContain("uk-pool");
    expect(row?.rules).toContain("gbp-rate");
    expect(row?.rules).not.toContain("uk-swap");
  });
});
