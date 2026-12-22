// The getTransaction request must ask for jsonParsed output at version 0 and confirmed commitment.
import { afterEach, describe, expect, it } from "vitest";
import { expectGetTransaction, solanaFor } from "./helpers/fixtures";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("SolanaRpc.transaction", () => {
  it("sends getTransaction with jsonParsed encoding, version 0 and confirmed commitment", async () => {
    server = await standIn(() => ({ json: { jsonrpc: "2.0", id: 1, result: null } }));
    const rpc = solanaFor(server.url);
    await expect(rpc.transaction("sig123")).resolves.toBeNull();

    expectGetTransaction(server, "sig123");
  }, 5000);
});
