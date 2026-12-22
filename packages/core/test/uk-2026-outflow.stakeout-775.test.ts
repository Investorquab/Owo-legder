import { describe, expect, it } from "vitest";
import { BONK, leg } from "./build";
import { buy, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 outflow rows", () => {
  it("describes a coin sent to a stranger with its own event, value, price and rules", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
    ];
    const r = ukReport(events);
    const row = r.outflows.find((x) => x.disposal.trade.id === "gift-1");

    expect(row).toBeDefined();
    expect(row?.eventId).toBe("gift-1");
    expect(row?.sig).toBe("gift-1");
    expect(row?.proceedsUsd?.toString()).toBe("600");
    expect(row?.price).toEqual({ kind: "trade", ref: "t" });
    expect(row?.rules).toContain("uk-pool");
    expect(row?.rules).not.toContain("uk-swap");
  });
});
