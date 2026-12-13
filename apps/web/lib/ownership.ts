// Proof that a wallet belongs to the person: an ed25519 signature over a short message.
// Signing costs nothing and sends no transaction. The message names the group's main wallet,
// so a signature copied from someone's link can only rebuild that same group.
import bs58 from "bs58";
import nacl from "tweetnacl";

/** A Solana address is the base58 form of a 32 byte ed25519 public key. */
export function isAddress(s: string): boolean {
  if (s.length < 32 || s.length > 44) return false;
  try {
    return bs58.decode(s).length === 32;
  } catch {
    return false;
  }
}

export function ownershipMessage(wallet: string, main: string): string {
  return [
    "Owo Ledger",
    `I own wallet ${wallet}.`,
    `Add it to the tax group of ${main}.`,
    "This signature costs nothing and sends no transaction.",
  ].join("\n");
}

/** True when `signature` (base58) is `wallet`'s signature over the ownership message. */
export function verifyOwnership(wallet: string, main: string, signature: string): boolean {
  if (!isAddress(wallet) || !isAddress(main)) return false;
  let sig: Uint8Array;
  try {
    sig = bs58.decode(signature);
  } catch {
    return false;
  }
  if (sig.length !== 64) return false;
  const msg = new TextEncoder().encode(ownershipMessage(wallet, main));
  return nacl.sign.detached.verify(msg, sig, bs58.decode(wallet));
}
