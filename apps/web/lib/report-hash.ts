// A fingerprint of a report: the wallets, every sale and the totals, in a fixed order.
// The main wallet signs it; anyone with the link can recompute it and check the signature.
import { createHash } from "node:crypto";
import { cbnNfem, computeNg2026, computeUk2026, computeZa2027, hmrcUsdMonthly, readLedger } from "@owo/core";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { isAddress } from "./ownership";
import { type BuildInput, ngInputs, ukInputs, zaInputs } from "./report";
import { reportMessageText } from "./report-message";

export function reportHash(input: BuildInput): string {
  if (input.country === "GB") return digest(ukCanonical(input));
  if (input.country === "ZA") return digest(zaCanonical(input));
  const reading = readLedger({ wallets: input.wallets, events: input.events, opening: input.opening ?? [] });
  const ng = computeNg2026(reading, cbnNfem(), ngInputs(input));
  const canonical = {
    v: 1,
    pack: ng.pack,
    wallets: input.wallets.map((w) => [w.address, w.proof]),
    rows: [...ng.rows]
      .sort((a, b) => a.disposal.time - b.disposal.time || (a.disposal.eventId < b.disposal.eventId ? -1 : 1))
      .map((r) => [
        r.disposal.sig,
        r.disposal.wallet,
        r.disposal.mint,
        r.disposal.qty.toFixed(),
        r.disposal.proceedsUsd?.toFixed() ?? null,
        r.disposal.costUsd.toFixed(),
        r.disposal.costStatus,
        r.rate.date,
        r.rate.rate.toFixed(),
      ]),
    totals: {
      gainUsd: ng.totals.gainUsd.toFixed(),
      chargeableNgn: ng.totals.chargeableGainsNgn.toFixed(),
      cryptoTaxNgn: ng.totals.cryptoTaxNgn.toFixed(),
      otherIncomeNgn: ng.totals.otherIncomeNgn.toFixed(),
    },
  };
  return digest(canonical);
}

function digest(canonical: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function ukCanonical(input: BuildInput) {
  const uk = computeUk2026(
    { wallets: input.wallets, events: input.events, opening: input.opening ?? [] },
    hmrcUsdMonthly(),
    ukInputs(input),
  );
  return {
    v: 1,
    pack: uk.pack,
    wallets: input.wallets.map((w) => [w.address, w.proof]),
    rows: [...uk.rows]
      .sort((a, b) => a.disposal.trade.time - b.disposal.trade.time || (a.eventId < b.eventId ? -1 : 1))
      .map((r) => [
        r.sig,
        r.disposal.trade.wallet,
        r.disposal.trade.mint,
        r.disposal.trade.qty.toFixed(),
        r.proceedsUsd?.toFixed() ?? null,
        r.disposal.costGbp.toFixed(),
        r.costStatus,
        r.rate.date,
        r.rate.rate.toFixed(),
      ]),
    totals: {
      netGbp: uk.totals.netGbp.toFixed(),
      chargeableGbp: uk.totals.chargeableGbp.toFixed(),
      taxGbp: uk.totals.taxGbp.toFixed(),
      taxableIncomeGbp: uk.totals.taxableIncomeGbp.toFixed(),
    },
  };
}

export function verifyReport(main: string, hash: string, signature: string): boolean {
  if (!isAddress(main) || !/^[0-9a-f]{64}$/.test(hash)) return false;
  let sig: Uint8Array;
  try {
    sig = bs58.decode(signature);
  } catch {
    return false;
  }
  if (sig.length !== 64) return false;
  return nacl.sign.detached.verify(
    new TextEncoder().encode(reportMessageText(main, hash)),
    sig,
    bs58.decode(main),
  );
}

function zaCanonical(input: BuildInput) {
  const reading = readLedger({ wallets: input.wallets, events: input.events, opening: input.opening ?? [] });
  const za = computeZa2027(reading, zaInputs(input));
  return {
    v: 1,
    pack: za.pack,
    rate: za.rate.rate.toFixed(),
    wallets: input.wallets.map((w) => [w.address, w.proof]),
    rows: [...za.rows]
      .sort((a, b) => a.disposal.time - b.disposal.time || (a.disposal.eventId < b.disposal.eventId ? -1 : 1))
      .map((r) => [
        r.disposal.sig,
        r.disposal.wallet,
        r.disposal.mint,
        r.disposal.qty.toFixed(),
        r.disposal.proceedsUsd?.toFixed() ?? null,
        r.disposal.costUsd.toFixed(),
        r.disposal.costStatus,
      ]),
    totals: {
      gainUsd: za.totals.gainUsd.toFixed(),
      netZar: za.totals.netZar.toFixed(),
      revenueTaxZar: za.totals.revenue.taxZar.toFixed(),
      capitalTaxZar: za.totals.capital.taxZar.toFixed(),
      otherIncomeZar: za.totals.otherIncomeZar.toFixed(),
    },
  };
}
