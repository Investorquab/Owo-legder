// Checks a report signature carried in a link against the report as it reads now.
import type { GroupWallet } from "@owo/core";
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

/**
 * What a checker needs beside the signature: which wallets were proven by their own signature and
 * which the person only marked as theirs. The main wallet's report signature covers both, so a
 * "checks out" alone would hide that a marked wallet's coins may not be theirs.
 */
export function walletProofLines(wallets: GroupWallet[]): string[] {
  return wallets.map((w, i) => {
    const role = i === 0 ? "main wallet" : "wallet";
    const proof =
      w.proof === "signed"
        ? "signed by its own key"
        : w.proof === "marked"
          ? "marked as theirs, not signed by its own key"
          : "not proven, so not read";
    return `${w.label}, ${role} ${w.address}: ${proof}`;
  });
}
