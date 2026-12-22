import { afterEach, describe, expect, it } from "vitest";
import { beforeOf, MAIN, sigEntry, sigPages, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("signature paging at the window boundary", () => {
  it("keeps paging when page 1 ends exactly at fromSec", async () => {
    server = await standIn(
      sigPages({
        first: [sigEntry("s3", 300), sigEntry("s2", 200)],
        s2: [sigEntry("s2b", 200), sigEntry("s1", 100)],
      }),
    );
    const rpc = solanaFor(server.url);
    const sigs = await rpc.signatures(MAIN, 200, 400);

    expect(sigs.map((s) => s.signature)).toEqual(["s3", "s2", "s2b"]);
    expect(rpc.calls).toBe(2);
    expect(beforeOf(server.hits[1]?.body ?? "{}")).toBe("s2");
  });
});
