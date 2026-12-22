import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 coins sent to a stranger", () => {
  it("records the outflow as a sell in outflows, not rows, and matches its cost from the pool", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-2", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
    ];
    const r = ukReport(events);

    expect(r.rows.filter((x) => x.disposal.trade.mint === BONK)).toHaveLength(0);
    expect(r.outflows).toHaveLength(1);

    const out = r.outflows[0];
    expect(out?.eventId).toBe("gift-2");
    expect(out?.disposal.trade.side).toBe("sell");
    expect(out?.disposal.trade.qty.toString()).toBe("400");
    // Pool cost 1350.20 / 1.3502 (May) = 1000.00 for 1000 BONK, so 400 BONK costs 400.00.
    expect(out?.disposal.costGbp.toFixed(2)).toBe("400.00");
    expect(out?.disposal.gainGbp).not.toBeNull();
  });
});
