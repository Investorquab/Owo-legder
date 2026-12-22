import { afterEach, describe, expect, it } from "vitest";
import { beforeOf, MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("signature paging past entries without a block time", () => {
  it("keeps paging when a page ends with a null blockTime and returns in-window signatures beyond it", async () => {
    server = await standIn(
      sigPages({
        first: [sigEntry("s2", 300), sigEntry("s1", null)],
        s1: [sigEntry("s0", 200)],
      }),
    );
    const rpc = solanaFor(server.url);
    const sigs = await rpc.signatures(MAIN, 150, 400);

    expect(sigs.map((s) => s.signature)).toEqual(["s2", "s0"]);
    const befores = server.hits.map((h) => beforeOf(h.body));
    expect(befores).toContain("s1");
  });
});
