import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sell, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 rule labels per list", () => {
  it("labels sales with uk-swap, but not coins sent to a stranger", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
      sell("2026-08-20T10:00:00Z", BONK, "200", "1336.7"),
    ];
    const r = ukReport(events);

    const bonkSales = r.rows.filter((x) => x.disposal.trade.mint === BONK);
    expect(bonkSales).toHaveLength(1);
    for (const sale of r.rows) {
      expect(sale.rules).toContain("uk-swap");
    }

    expect(r.outflows).toHaveLength(1);
    for (const row of r.outflows) {
      expect(row.rules).not.toContain("uk-swap");
      expect(row.rules).toContain("uk-pool");
      expect(row.rules).toContain("gbp-rate");
    }
  });
});
