import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sell, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 rule tags", () => {
  it("tags a sale with uk-swap but not a coin sent to a stranger", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
      sell("2026-08-20T10:00:00Z", BONK, "200", "800"),
    ];
    const r = ukReport(events);

    expect(r.outflows).toHaveLength(1);
    const outflow = r.outflows[0];
    expect(outflow?.rules).not.toContain("uk-swap");
    expect(outflow?.rules).toContain("uk-pool");
    expect(outflow?.rules).toContain("gbp-rate");

    const sales = r.rows.filter((x) => x.disposal.trade.mint === BONK);
    expect(sales).toHaveLength(1);
    const sale = sales[0];
    expect(sale?.rules).toContain("uk-swap");
    expect(sale?.rules).toContain("uk-pool");
    expect(sale?.rules).toContain("gbp-rate");
  });
});
