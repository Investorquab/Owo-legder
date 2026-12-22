// The transaction lookup must call the RPC method "getTransaction" with jsonParsed options.
import { afterEach, describe, expect, it } from "vitest";
import { expectGetTransaction, rpcResult, solanaFor } from "../helpers/fixtures";
import { type StandIn, standIn } from "../stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("SolanaRpc.transaction", () => {
  it("sends getTransaction with the signature and jsonParsed options", async () => {
    server = await standIn(() => rpcResult(null));
    const rpc = solanaFor(server.url);
    const sig = "5sigExampleSignature";
    await expect(rpc.transaction(sig)).resolves.toBeNull();
    expectGetTransaction(server, sig);
  }, 5000);
});
