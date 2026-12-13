// The sample trader's figures for the landing page, worked out from the committed snapshot by
// the same engine as the report. Nothing here is typed in by hand.
import "server-only";
import { cbnNfem, computeNg2026, readLedger, readSingle } from "@owo/core";
import { ngn } from "./format";
import { clipToRates } from "./rate-window";
import { buildReport } from "./report";
import { snapshotRead } from "./sample-trader";

export interface LandingProof {
  asOf: string;
  sales: number;
  before: number;
  after: number;
  found: number;
  gainBefore: string;
  gainAfter: string;
  taxBefore: string;
  taxAfter: string;
  ukFound: number;
  ukGainBefore: string;
  ukGainAfter: string;
  checks: { total: number; inside: number };
}

export function landingProof(): LandingProof {
  const s = snapshotRead();
  const events = clipToRates(s.events, "NG").events;
  const ng = buildReport({ kind: "sample", ...s, events });
  const uk = buildReport({ kind: "sample", ...s, events: clipToRates(s.events, "GB").events, country: "GB" });
  // What a one-wallet tool would give: every wallet read on its own, taxed as one person's year.
  const singles = s.wallets.map((w) => readSingle(w.address, events, []));
  const merged = { ...singles[0], disposals: singles.flatMap((r) => r.disposals) } as ReturnType<
    typeof readSingle
  >;
  const alone = computeNg2026(merged, cbnNfem());
  const together = computeNg2026(readLedger({ wallets: s.wallets, events }), cbnNfem());
  return {
    asOf: s.sample.asOf,
    sales: ng.found.sales,
    before: ng.found.before,
    after: ng.found.after,
    found: ng.found.found,
    gainBefore: ng.found.gainBefore,
    gainAfter: ng.found.gainAfter,
    taxBefore: ngn(alone.totals.cryptoTaxNgn),
    taxAfter: ngn(together.totals.cryptoTaxNgn),
    ukFound: uk.found.found,
    ukGainBefore: uk.found.gainBefore,
    ukGainAfter: uk.found.gainAfter,
    checks: ng.checks,
  };
}
