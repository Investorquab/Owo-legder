import { D, SOL_MINT } from "@owo/core";
import { expect } from "vitest";
import { CoinGecko } from "../../src/coingecko";
import { SolanaRpc } from "../../src/rpc";
import type { StandIn } from "../stand-in";

export const MAIN = "MainWa11et1111111111111111111111111111111111";
export const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
export const POOL = "PoolBonkUsdc111111111111111111111111111111";
export const MINUTE = 1767348000;

export const noWait = (retries = 0) => ({ retries, baseDelayMs: 1, sleep: async () => {} });

export const coingeckoFor = (baseUrl: string, retries = 0) =>
  new CoinGecko({ apiKey: "k", plan: "pro", baseUrl, retry: noWait(retries) });

export const solanaFor = (baseUrl: string) => new SolanaRpc(baseUrl, { retry: noWait() });

export const candlesResponse = (list: number[][] = []) => ({ data: { attributes: { ohlcv_list: list } } });
export const minuteCandle = [MINUTE, 1, 1.1, 0.9, 1, 100];

export const swapEvent = (id: string, pool: string | undefined) => ({
  kind: "swap" as const,
  id,
  sig: id,
  wallet: MAIN,
  time: MINUTE + 20,
  pool,
  sold: {
    mint: BONK,
    symbol: "BONK",
    amount: D(10),
    usd: D("10.5"),
    price: { kind: "trade" as const, ref: id },
  },
  bought: {
    mint: SOL_MINT,
    symbol: "SOL",
    amount: D(1),
    usd: D("10.5"),
    price: { kind: "trade" as const, ref: id },
  },
});

export const transferEvent = {
  kind: "transfer" as const,
  id: "moveSig:sol:0",
  wallet: MAIN,
  time: MINUTE + 20,
  sig: "moveSig",
  direction: "out" as const,
  counterparty: "Elsewhere111111111111111111111111111111111",
  leg: {
    mint: SOL_MINT,
    symbol: "SOL",
    amount: D(1),
    usd: null,
    price: { kind: "missing" as const },
  },
};

export const rpcResult = (result: unknown) => ({ json: { jsonrpc: "2.0", id: 1, result } });

export type SigEntry = { signature: string; blockTime: number | null; err: null };
export const sigEntry = (signature: string, blockTime: number | null): SigEntry => ({
  signature,
  blockTime,
  err: null,
});

export const beforeOf = (body: string) =>
  (JSON.parse(body) as { params: [string, { before?: string }] }).params[1].before;

// Signature pages keyed by the `before` cursor the request carried; "first" answers the first request.
export const sigPages = (pages: Record<string, SigEntry[]>) => (_url: URL, body: string) =>
  rpcResult(pages[beforeOf(body) ?? "first"] ?? []);

export function expectGetTransaction(server: StandIn, signature: string): void {
  expect(server.hits).toHaveLength(1);
  const req = JSON.parse(server.hits[0]?.body ?? "{}") as { method: string; params: unknown[] };
  expect(req.method).toBe("getTransaction");
  expect(req.params).toEqual([
    signature,
    { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" },
  ]);
}
