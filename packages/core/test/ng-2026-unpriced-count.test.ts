import { describe, expect, it } from "vitest";
import { parseRateCsv } from "../src/fx";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, leg, MAIN, opening, swap } from "./build";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = parseRateCsv(["date,rate", "2026-01-02,1500", "2026-03-06,1500"].join("\n"), {
  id: "cbn-nfem-usdngn",
  pair: "NGN per USD",
  source: "CBN NFEM",
  retrieved: "2026-03-07",
});

describe("Nigeria 2026 pack, unpriced count", () => {
  it("counts only unpriced sales, not every sale, in counts.unpriced", () => {
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "200"),
        swap(MAIN, "2026-03-06T11:00:00Z", leg(DEAD, "5", null), leg(BONK, "1", null)),
      ],
      opening: [opening(MAIN, BONK, "10", "100"), opening(MAIN, DEAD, "10", "100")],
    });
    const ng = computeNg2026(r, nfem);
    expect(ng.rows).toHaveLength(2);
    expect(ng.rows.filter((x) => x.status === "unpriced")).toHaveLength(1);
    expect(ng.counts.sales).toBe(2);
    expect(ng.counts.unpriced).toBe(1);
  });
});
