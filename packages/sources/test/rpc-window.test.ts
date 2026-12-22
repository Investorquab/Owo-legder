import { afterEach, describe, expect, it } from "vitest";
import { MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("signature window bounds", () => {
  it("excludes signatures at or after the window end and keeps only in-window ones", async () => {
    server = await standIn(
      sigPages({
        first: [sigEntry("after", 501), sigEntry("atEnd", 400), sigEntry("inside", 300)],
        inside: [sigEntry("before", 100)],
      }),
    );
    const rpc = solanaFor(server.url);
    const sigs = await rpc.signatures(MAIN, 150, 400);
    expect(sigs.map((s) => s.signature)).toEqual(["inside"]);
  });
});
