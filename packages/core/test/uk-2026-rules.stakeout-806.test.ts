import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sell, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 rule tags per row", () => {
  it("tags a sale with uk-swap, uk-pool and gbp-rate, and an outflow without uk-swap", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-rules", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
      sell("2026-08-20T10:00:00Z", BONK, "400", "1069.36"),
    ];
    const r = ukReport(events);

    const sale = r.rows.find((x) => x.disposal.trade.mint === BONK);
    expect(sale).toBeDefined();
    expect(sale?.rules).toContain("uk-swap");
    expect(sale?.rules).toContain("uk-pool");
    expect(sale?.rules).toContain("gbp-rate");

    const outflow = r.outflows.find((x) => x.disposal.trade.mint === BONK);
    expect(outflow).toBeDefined();
    expect(outflow?.rules).not.toContain("uk-swap");
    expect(outflow?.rules).toContain("uk-pool");
    expect(outflow?.rules).toContain("gbp-rate");
  });
});
