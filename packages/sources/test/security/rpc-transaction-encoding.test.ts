// SolanaRpc.transaction must ask for jsonParsed transactions; the SOL-move reader depends on that shape.
import { afterEach, describe, it } from "vitest";
import { expectGetTransaction, rpcResult, solanaFor } from "../helpers/fixtures";
import { type StandIn, standIn } from "../stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("SolanaRpc.transaction request", () => {
  it("asks getTransaction for jsonParsed encoding at confirmed commitment", async () => {
    server = await standIn(() => rpcResult(null));
    const rpc = solanaFor(server.url);
    await rpc.transaction("sig1");

    expectGetTransaction(server, "sig1");
  }, 5000);
});
