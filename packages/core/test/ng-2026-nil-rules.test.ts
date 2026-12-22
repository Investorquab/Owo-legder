import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, leg, MAIN, opening, swap } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

describe("Nigeria 2026 disposal rules for nil-priced sales", () => {
  it("adds the nil rule only to the disposal whose price is nil", () => {
    const nil = { kind: "nil" as const, evidence: "no pool with trades" };
    const r = readLedger({
      wallets: me,
      events: [
        // Sells a token with a nil price (no market, no realisable value).
        swap(MAIN, "2026-03-06T10:00:00Z", leg(DEAD, "5", null, nil), leg(BONK, "1", null)),
        // Sells BONK priced through a trade, for contrast.
        sell("2026-03-06T11:00:00Z", BONK, "10", "100"),
      ],
      opening: [opening(MAIN, BONK, "10", "50"), opening(MAIN, DEAD, "5", "0")],
    });
    const ng = computeNg2026(r, nfem);

    const nilRow = ng.rows.find((x) => x.disposal.mint === DEAD);
    const tradedRow = ng.rows.find((x) => x.disposal.mint === BONK);
    expect(nilRow?.disposal.price.kind).toBe("nil");
    expect(tradedRow?.disposal.price.kind).not.toBe("nil");
    expect(nilRow?.rules).toContain("nil");
    expect(tradedRow?.rules).not.toContain("nil");
  });
});
