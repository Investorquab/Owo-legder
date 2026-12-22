import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { BONK, MAIN, opening } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { sell } from "./helpers/trades";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2026-01-02,1500", "2026-03-06,1500");

describe("Nigeria 2026 pack identity", () => {
  it("reports the pack id ng-2026 on every report", () => {
    const r = readLedger({
      wallets: me,
      events: [sell("2026-03-06T10:00:00Z", BONK, "10", "1100")],
      opening: [opening(MAIN, BONK, "10", "100")],
    });
    expect(computeNg2026(r, nfem).pack).toBe("ng-2026");
  });

  it("reports the pack id ng-2026 for an empty ledger", () => {
    const r = readLedger({ wallets: me, events: [] });
    expect(computeNg2026(r, nfem).pack).toBe("ng-2026");
  });
});
