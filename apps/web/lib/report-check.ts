// Checks a report signature carried in a link against the report as it reads now.
import type { BuildInput } from "./report";
import { reportHash, verifyReport } from "./report-hash";

export type SignatureState =
  | { state: "unsigned"; hash: string }
  | { state: "match"; hash: string; signer: string }
  | { state: "changed"; hash: string; signedHash: string; signer: string }
  | { state: "invalid"; hash: string };

export function checkSignature(input: BuildInput, rh: unknown, rs: unknown): SignatureState {
  const hash = reportHash(input);
  if (typeof rh !== "string" || typeof rs !== "string") return { state: "unsigned", hash };
  const main = input.wallets[0];
  if (!main || !verifyReport(main.address, rh, rs)) return { state: "invalid", hash };
  return rh === hash
    ? { state: "match", hash, signer: main.label }
    : { state: "changed", hash, signedHash: rh, signer: main.label };
}
