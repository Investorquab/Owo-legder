import { describe, expect, it } from "vitest";
import { BONK, BOT, leg, MAIN, move, swap, USDC } from "./build";
import { buy, sent } from "./helpers/trades";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 rule trail per row", () => {
  it("lists the rules of a sale row, ending with the GBP rate rule and no blank entry", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      ...move(MAIN, BOT, "2026-05-12T10:00:00Z", leg(BONK, "1000", "1400")),
      swap(BOT, "2026-08-20T10:00:00Z", leg(BONK, "1000", "2673.4"), leg(USDC, "2673.4", "2673.4")),
    ];
    const r = ukReport(events);
    const row = r.rows.find((x) => x.disposal.trade.mint === BONK);

    expect(row).toBeDefined();
    expect(row?.rules).toEqual(["uk-swap", "uk-pool", "pool", "gbp-rate"]);
    expect(row?.rules.at(-1)).toBe("gbp-rate");
    expect(row?.rules).not.toContain("");
  });

  it("lists the rules of an outflow row without uk-swap, still ending with the GBP rate rule", () => {
    const events = [
      buy("2026-05-10T10:00:00Z", BONK, "1000", "1350.2"),
      sent("gift-1", "2026-07-01T10:00:00Z", leg(BONK, "400", "600")),
    ];
    const r = ukReport(events);

    expect(r.outflows).toHaveLength(1);
    const row = r.outflows[0];
    expect(row?.rules).toEqual(["uk-pool", "pool", "gbp-rate"]);
    expect(row?.rules).not.toContain("uk-swap");
    expect(row?.rules).not.toContain("");
  });
});
