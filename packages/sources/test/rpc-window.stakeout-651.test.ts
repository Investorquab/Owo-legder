// The signature window is half-open: fromSec is included, toSec is excluded.
import { afterEach, describe, expect, it } from "vitest";
import { MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

const fromSec = 150;
const toSec = 400;

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("signature window bounds", () => {
  it("includes blockTime fromSec and toSec-1, and excludes blockTime toSec", async () => {
    server = await standIn(
      sigPages({
        first: [sigEntry("at-to", toSec), sigEntry("at-to-minus-1", toSec - 1), sigEntry("at-from", fromSec)],
      }),
    );
    const rpc = solanaFor(server.url);
    const sigs = await rpc.signatures(MAIN, fromSec, toSec);
    const names = sigs.map((s) => s.signature);
    expect(names).toContain("at-from");
    expect(names).toContain("at-to-minus-1");
    expect(names).not.toContain("at-to");
    expect(names).toEqual(["at-to-minus-1", "at-from"]);
  });
});
