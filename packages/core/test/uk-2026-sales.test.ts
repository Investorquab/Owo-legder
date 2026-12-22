import { describe, expect, it } from "vitest";
import { BONK, leg, MAIN, opening, swap, USDC } from "./build";
import { ukReport } from "./helpers/uk-2026";

describe("UK 2026 to 2027 sales rows", () => {
  it("keeps each swap's own event, signature, proceeds and price on its disposal row", () => {
    const first = swap(
      MAIN,
      "2026-05-10T10:00:00Z",
      leg(BONK, "400", "1336.1", { kind: "trade", ref: "first-sale" }),
      leg(USDC, "1336.1", "1336.1"),
    );
    const second = swap(
      MAIN,
      "2026-08-20T10:00:00Z",
      leg(BONK, "300", "2673.4", { kind: "trade", ref: "second-sale" }),
      leg(USDC, "2673.4", "2673.4"),
    );
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const r = ukReport([first, second], [held]);

    expect(r.rows).toHaveLength(2);
    const rowA = r.rows.find((x) => x.eventId === first.id);
    const rowB = r.rows.find((x) => x.eventId === second.id);
    expect(rowA).toBeDefined();
    expect(rowB).toBeDefined();

    // Each row carries its own swap's signature, proceeds and price.
    expect(rowA?.sig).toBe(first.sig);
    expect(rowA?.proceedsUsd?.toFixed(2)).toBe("1336.10");
    expect(rowA?.price).toEqual({ kind: "trade", ref: "first-sale" });
    expect(rowB?.sig).toBe(second.sig);
    expect(rowB?.proceedsUsd?.toFixed(2)).toBe("2673.40");
    expect(rowB?.price).toEqual({ kind: "trade", ref: "second-sale" });

    // The two sell trades are distinct, each with a real id.
    const tradeIds = r.rows.map((x) => x.disposal.trade.id);
    expect(tradeIds.every((id) => id.length > 0)).toBe(true);
    expect(new Set(tradeIds).size).toBe(2);
  });
});
