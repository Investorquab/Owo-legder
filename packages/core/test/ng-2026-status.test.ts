import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, DEAD, leg, MAIN, opening, swap } from "./build";
import { ngNfem as nfem } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

describe("Nigeria 2026 disposal status", () => {
  it("marks a priced disposal counted and an unpriced one unpriced, counting only the latter", () => {
    const r = readLedger({
      wallets: me,
      events: [
        sell("2026-03-06T10:00:00Z", BONK, "10", "150"),
        swap(MAIN, "2026-03-06T11:00:00Z", leg(DEAD, "5", null), leg(BONK, "1", null)),
      ],
      opening: [opening(MAIN, BONK, "10", "100")],
    });
    const ng = computeNg2026(r, nfem);

    const priced = ng.rows.find((x) => x.disposal.mint === BONK);
    const unpriced = ng.rows.find((x) => x.disposal.mint === DEAD);
    expect(priced?.disposal.gainUsd).not.toBeNull();
    expect(priced?.status).toBe("counted");
    expect(unpriced?.disposal.gainUsd).toBeNull();
    expect(unpriced?.status).toBe("unpriced");
    expect(ng.counts.unpriced).toBe(1);
  });
});
