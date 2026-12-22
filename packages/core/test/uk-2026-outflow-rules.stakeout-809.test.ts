import { describe, expect, it } from "vitest";
import { BONK, leg, USDC } from "./build";
import { buy, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 rules on outflows and sales", () => {
  const events = () => [
    buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
    sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
  ];

  it("gives a coin sent to a stranger the pool and rate rules but not the swap rule", () => {
    const r = ukReport(events());
    expect(r.outflows).toHaveLength(1);
    const outflow = r.outflows[0];
    expect(outflow?.disposal.trade.mint).toBe(BONK);
    expect(outflow?.rules).not.toContain("uk-swap");
    expect(outflow?.rules).toContain("uk-pool");
    expect(outflow?.rules).toContain("gbp-rate");
  });

  it("keeps the swap rule on a sale from the same fixture", () => {
    const r = ukReport(events());
    const sale = r.rows.find((x) => x.disposal.trade.mint === USDC);
    expect(sale).toBeDefined();
    expect(sale?.rules).toContain("uk-swap");
  });
});
