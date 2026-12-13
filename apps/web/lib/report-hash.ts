// A fingerprint of a report: the wallets, every sale and the totals, in a fixed order.
// The main wallet signs it; anyone with the link can recompute it and check the signature.
import { createHash } from "node:crypto";
import { cbnNfem, computeNg2026, D, readLedger } from "@owo/core";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { isAddress } from "./ownership";
import type { BuildInput } from "./report";
import { reportMessageText } from "./report-message";

export function reportHash(input: BuildInput): string {
  const reading = readLedger({ wallets: input.wallets, events: input.events, opening: input.opening ?? [] });
  const ng = computeNg2026(
    reading,
    cbnNfem(),
    input.otherIncomeNgn ? { otherIncomeNgn: D(input.otherIncomeNgn) } : {},
  );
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
    },
  };
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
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
