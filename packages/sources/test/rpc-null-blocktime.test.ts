import { afterEach, describe, expect, it } from "vitest";
import { MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("signatures with unknown block time", () => {
  it("drops a signature whose blockTime is null and keeps a normal in-window one", async () => {
    server = await standIn(sigPages({ first: [sigEntry("unknownTime", null), sigEntry("inWindow", 500)] }));
    const rpc = solanaFor(server.url);
    const sigs = await rpc.signatures(MAIN, 0, 1000);
    expect(sigs.map((s) => s.signature)).toEqual(["inWindow"]);
  });
});
