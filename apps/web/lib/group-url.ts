// The wallet group lives in the link: no accounts and no database. The link is only a claim;
// the server checks every signature again before it treats a wallet as proven.
import type { GroupWallet } from "@owo/core";
import { isAddress, verifyOwnership } from "./ownership";

export const MAX_WALLETS = 8;
const MAX_LABEL = 24;

export interface LinkWallet {
  /** Address. */
  a: string;
  /** Label the person gave it. */
  l: string;
  /** Signature over the ownership message, base58. */
  s?: string;
  /** Marked as theirs without a signature. */
  m?: true;
}

export interface LinkGroup {
  v: 1;
  w: LinkWallet[];
}

// Works in the browser and on the server, without Buffer.
function toBase64Url(text: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): string {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error("not base64url");
  const bin = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function cleanLabel(label: string, fallback: string): string {
  const s = label
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .trim()
    .slice(0, MAX_LABEL);
  return s.length > 0 ? s : fallback;
}

export function encodeGroup(g: LinkGroup): string {
  return toBase64Url(JSON.stringify(g));
}

/** Reads a group from a link. Returns null for anything malformed rather than guessing. */
export function decodeGroup(param: string | undefined): LinkGroup | null {
  if (!param || param.length > 4000) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(fromBase64Url(param));
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null) return null;
  const g = raw as { v?: unknown; w?: unknown };
  if (g.v !== 1 || !Array.isArray(g.w) || g.w.length === 0 || g.w.length > MAX_WALLETS) return null;
  const seen = new Set<string>();
  const w: LinkWallet[] = [];
  for (const [i, item] of g.w.entries()) {
    if (typeof item !== "object" || item === null) return null;
    const { a, l, s, m } = item as Record<string, unknown>;
    if (typeof a !== "string" || !isAddress(a) || seen.has(a)) return null;
    seen.add(a);
    const entry: LinkWallet = { a, l: cleanLabel(typeof l === "string" ? l : "", `Wallet ${i + 1}`) };
    if (typeof s === "string" && s.length <= 100) entry.s = s;
    if (m === true) entry.m = true;
    w.push(entry);
  }
  return { v: 1, w };
}

/**
 * Turns a link group into the engine's wallets. The first wallet is the group's main wallet.
 * A wallet is "signed" only when its signature checks out here, "marked" when the person
 * marked it, and otherwise "unproven". The main wallet is read even unsigned, as marked,
 * because a report on one wallet makes no claim about any other.
 */
export function provenGroup(g: LinkGroup): GroupWallet[] {
  const main = g.w[0]?.a ?? "";
  return g.w.map((w, i) => {
    const signed = w.s !== undefined && verifyOwnership(w.a, main, w.s);
    const proof = signed ? "signed" : w.m || i === 0 ? "marked" : "unproven";
    return { address: w.a, label: w.l, proof };
  });
}
