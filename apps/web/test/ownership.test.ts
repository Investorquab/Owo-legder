import bs58 from "bs58";
import nacl from "tweetnacl";
import { describe, expect, it } from "vitest";
import { decodeGroup, encodeGroup, provenGroup } from "../lib/group-url";
import { isAddress, ownershipMessage, verifyOwnership } from "../lib/ownership";

const seeded = (n: number) => nacl.sign.keyPair.fromSeed(new Uint8Array(32).fill(n));
const main = seeded(1);
const bot = seeded(2);
const other = seeded(3);
const addr = (k: nacl.SignKeyPair) => bs58.encode(k.publicKey);
const sign = (k: nacl.SignKeyPair, mainAddr: string) =>
  bs58.encode(nacl.sign.detached(new TextEncoder().encode(ownershipMessage(addr(k), mainAddr)), k.secretKey));

describe("wallet ownership", () => {
  it("accepts a wallet's own signature for its group", () => {
    expect(verifyOwnership(addr(bot), addr(main), sign(bot, addr(main)))).toBe(true);
  });
  it("refuses a signature made for another group", () => {
    expect(verifyOwnership(addr(bot), addr(main), sign(bot, addr(other)))).toBe(false);
  });
  it("refuses another wallet's signature", () => {
    expect(verifyOwnership(addr(bot), addr(main), sign(other, addr(main)))).toBe(false);
  });
  it("refuses junk", () => {
    expect(verifyOwnership(addr(bot), addr(main), "not-base58-0OIl")).toBe(false);
    expect(verifyOwnership(addr(bot), addr(main), bs58.encode(new Uint8Array(10)))).toBe(false);
    expect(isAddress("0x1234")).toBe(false);
  });
});

describe("group link", () => {
  it("round-trips and checks every signature on the server", () => {
    const m = addr(main);
    const link = encodeGroup({
      v: 1,
      w: [
        { a: m, l: "Main", s: sign(main, m) },
        { a: addr(bot), l: "Bot", s: sign(bot, m) },
        { a: addr(other), l: "Friend", s: sign(bot, m) },
      ],
    });
    const g = decodeGroup(link);
    expect(g).not.toBeNull();
    expect(provenGroup(g as NonNullable<typeof g>).map((w) => w.proof)).toEqual([
      "signed",
      "signed",
      "unproven",
    ]);
  });
  it("reads an unsigned main wallet as marked, and a marked one as marked", () => {
    const g = decodeGroup(
      encodeGroup({
        v: 1,
        w: [
          { a: addr(main), l: "Main" },
          { a: addr(bot), l: "Bot", m: true },
        ],
      }),
    );
    expect(provenGroup(g as NonNullable<typeof g>).map((w) => w.proof)).toEqual(["marked", "marked"]);
  });
  it("rejects malformed links instead of guessing", () => {
    expect(decodeGroup(undefined)).toBeNull();
    expect(decodeGroup("%%%")).toBeNull();
    expect(decodeGroup(encodeGroup({ v: 1, w: [] }))).toBeNull();
    expect(decodeGroup(encodeGroup({ v: 1, w: [{ a: "abc", l: "x" }] }))).toBeNull();
    const a = addr(main);
    expect(
      decodeGroup(
        encodeGroup({
          v: 1,
          w: [
            { a, l: "x" },
            { a, l: "y" },
          ],
        }),
      ),
    ).toBeNull();
  });
  it("strips markup from labels", () => {
    const g = decodeGroup(encodeGroup({ v: 1, w: [{ a: addr(main), l: "<script>Main</script>" }] }));
    expect(g?.w[0]?.l).toBe("scriptMainscript");
  });
});
