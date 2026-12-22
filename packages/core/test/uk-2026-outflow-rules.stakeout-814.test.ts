import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 outflow rules", () => {
  it("lists the rules of a coin sent to a stranger without the swap rule", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
    ];
    const r = ukReport(events);
    expect(r.outflows).toHaveLength(1);
    // 400 leaves from the pool at its average cost; no same-day or 30-day match applies.
    expect(r.outflows[0]?.rules).toEqual(["uk-pool", "pool", "gbp-rate"]);
    expect(r.outflows[0]?.rules).not.toContain("uk-swap");
  });
});
