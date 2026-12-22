// Signature paging must keep going while the last signature on a page is still inside the window.
import { afterEach, describe, expect, it } from "vitest";
import { MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("signature paging", () => {
  it("keeps paging while the last signature on a page is inside the window", async () => {
    server = await standIn(
      sigPages({
        first: [sigEntry("a1", 900), sigEntry("a2", 500)],
        a2: [sigEntry("b1", 400), sigEntry("b2", 300)],
      }),
    );
    const rpc = solanaFor(server.url);
    const out = await rpc.signaturesUpTo(MAIN, 100, 1000, Number.POSITIVE_INFINITY);
    expect(out.list.map((s) => s.signature)).toEqual(["a1", "a2", "b1", "b2"]);
    expect(out.complete).toBe(true);
    expect(server.hits).toHaveLength(3);
  });

  it("keeps paging when the last signature on a page has no block time", async () => {
    server = await standIn(
      sigPages({
        first: [sigEntry("c1", 500), sigEntry("c2", null)],
        c2: [sigEntry("d1", 300)],
      }),
    );
    const rpc = solanaFor(server.url);
    const out = await rpc.signaturesUpTo(MAIN, 100, 1000, Number.POSITIVE_INFINITY);
    expect(out.list.map((s) => s.signature)).toEqual(["c1", "d1"]);
    expect(out.complete).toBe(true);
    expect(server.hits).toHaveLength(3);
  });
});
