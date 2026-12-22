import { afterEach, describe, expect, it } from "vitest";
import { MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("SOL signature window boundaries", () => {
  it("includes a signature at exactly fromSec and excludes one just below it", async () => {
    server = await standIn(sigPages({ first: [sigEntry("atFrom", 200), sigEntry("justBelow", 199)] }));
    const rpc = solanaFor(server.url);
    const sigs = await rpc.signatures(MAIN, 200, 400);
    expect(sigs.map((s) => s.signature)).toEqual(["atFrom"]);
  });
});
