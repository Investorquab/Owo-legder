import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeNg2026 } from "../src/packs/ng-2026";
import { airdrop, BONK, DEAD, leg, MAIN } from "./build";
import { nfemTable } from "./helpers/ng-2026";
import { soloGroup as me } from "./helpers/wallets";

const nfem = nfemTable("2026-01-02,1500", "2026-03-06,1500");

describe("Nigeria 2026 pack, unpriced airdrops", () => {
  it("leaves an airdrop with no dollar value out of crypto income without throwing", () => {
    // BONK airdrop priced at $20 = N30,000 at N1,500. DEAD airdrop has no price at all.
    const r = readLedger({
      wallets: me,
      events: [
        airdrop(MAIN, "2026-03-06T10:00:00Z", leg(BONK, "100", "20")),
        airdrop(MAIN, "2026-03-06T10:00:00Z", leg(DEAD, "100", null)),
      ],
    });

    // An unpriced airdrop must not make the report throw.
    const ng = computeNg2026(r, nfem);

    const unpriced = ng.income.find((i) => i.income.mint === DEAD);
    expect(unpriced).toBeDefined();
    expect(unpriced?.valueNgn).toBeNull();

    const priced = ng.income.find((i) => i.income.mint === BONK);
    expect(priced?.valueNgn?.toString()).toBe("30000");

    // Only the priced airdrop counts toward crypto income.
    expect(ng.totals.cryptoIncomeNgn.toString()).toBe("30000");
  });
});
