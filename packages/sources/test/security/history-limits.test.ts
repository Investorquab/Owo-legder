// F-2: a wallet with an endless history must not make the server page forever.
// Before the fix these calls never returned; now each stops at its cap.
import { afterEach, describe, expect, it } from "vitest";
import { CoinGecko, fetchWallet, SolanaRpc, TooMuchHistory } from "../../src";
import { type StandIn, standIn } from "../stand-in";

const noWait = { retries: 0, baseDelayMs: 1, sleep: async () => {} };
const W = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("history limits", () => {
  it("stops paging CoinGecko when a window never ends", async () => {
    let n = 0;
    server = await standIn(() => ({
      json: { data: [{ id: `t${n++}`, attributes: {} }], meta: { next_cursor: `c${n}` } },
    }));
    const cg = new CoinGecko({
      apiKey: "test",
      plan: "pro",
      baseUrl: server.url,
      retry: noWait,
      maxPagesPerWindow: 5,
    });
    await expect(cg.walletTrades("solana", W, 0, 86_400_000)).rejects.toBeInstanceOf(TooMuchHistory);
    expect(cg.calls).toBe(5);
  }, 5000);

  it("reads only the newest SOL moves of a very busy wallet and says so", async () => {
    let page = 0;
    server = await standIn((url, body) => {
      if (url.pathname !== "/") {
        return { json: { data: [], meta: { next_cursor: null } } };
      }
      const req = JSON.parse(body) as { method: string };
      if (req.method === "getSignaturesForAddress") {
        page++;
        const sigs = Array.from({ length: 1000 }, (_, i) => ({
          signature: `p${page}s${i}`,
          blockTime: 1_000_000 - page,
          err: null,
        }));
        return { json: { jsonrpc: "2.0", id: 1, result: sigs } };
      }
      return { json: { jsonrpc: "2.0", id: 1, result: null } };
    });
    const cg = new CoinGecko({ apiKey: "test", plan: "pro", baseUrl: `${server.url}/cg`, retry: noWait });
    const rpc = new SolanaRpc(server.url, { retry: noWait });
    const raw = await fetchWallet(cg, rpc, W, { fromMs: 0, toMs: 2_000_000_000, maxSolTx: 50 });
    expect(raw.solComplete).toBe(false);
    expect(rpc.calls).toBeLessThanOrEqual(1 + 50);
  }, 5000);
});
