import bs58 from "bs58";
import nacl from "tweetnacl";
import { describe, expect, it } from "vitest";
import type { BuildInput } from "../lib/report";
import { checkSignature } from "../lib/report-check";
import { reportHash } from "../lib/report-hash";
import { reportMessageText } from "../lib/report-message";
import { exampleTrader } from "../lib/sample";

const key = nacl.sign.keyPair.fromSeed(new Uint8Array(32).fill(7));
const main = bs58.encode(key.publicKey);

function input(): BuildInput {
  const s = exampleTrader();
  const old = s.wallets[0]?.address as string;
  const swap = (a: string) => (a === old ? main : a);
  return {
    kind: "example",
    wallets: s.wallets.map((w) => ({ ...w, address: swap(w.address) })),
    events: s.events.map((e) =>
      e.kind === "transfer"
        ? { ...e, wallet: swap(e.wallet), counterparty: swap(e.counterparty) }
        : { ...e, wallet: swap(e.wallet) },
    ),
    opening: s.opening?.map((l) => ({ ...l, wallet: swap(l.wallet) })),
  };
}
const sign = (hash: string) =>
  bs58.encode(nacl.sign.detached(new TextEncoder().encode(reportMessageText(main, hash)), key.secretKey));

describe("signed report", () => {
  it("hashes the same report the same way", () => {
    expect(reportHash(input())).toBe(reportHash(input()));
    expect(reportHash(input())).toMatch(/^[0-9a-f]{64}$/);
  });
  it("matches when the main wallet signed this report", () => {
    const h = reportHash(input());
    expect(checkSignature(input(), h, sign(h)).state).toBe("match");
  });
  it("says the report changed when the rows differ from what was signed", () => {
    const h = reportHash(input());
    const later = input();
    later.events = later.events.slice(0, -3);
    expect(checkSignature(later, h, sign(h)).state).toBe("changed");
  });
  it("refuses a signature that is not the main wallet's", () => {
    const h = reportHash(input());
    const other = nacl.sign.keyPair.fromSeed(new Uint8Array(32).fill(8));
    const bad = bs58.encode(
      nacl.sign.detached(new TextEncoder().encode(reportMessageText(main, h)), other.secretKey),
    );
    expect(checkSignature(input(), h, bad).state).toBe("invalid");
    expect(checkSignature(input(), undefined, undefined).state).toBe("unsigned");
  });
});
