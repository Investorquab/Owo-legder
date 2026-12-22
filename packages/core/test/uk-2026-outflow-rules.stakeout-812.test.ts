import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sell, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 rules on outflows and sales", () => {
  it("leaves uk-swap off a coin sent to a stranger but keeps it on a sale", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-rules-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
      sell("2026-08-20T10:00:00Z", BONK, "200", "1336.7"),
    ];
    const r = ukReport(events);

    const outflow = r.outflows.find((x) => x.eventId === "gift-rules-1");
    expect(outflow).toBeDefined();
    expect(outflow?.rules).not.toContain("uk-swap");
    expect(outflow?.rules).toContain("uk-pool");

    const sale = r.rows.find((x) => x.disposal.trade.mint === BONK);
    expect(sale).toBeDefined();
    expect(sale?.rules).toContain("uk-swap");
  });
});
