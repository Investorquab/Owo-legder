// Records real CoinGecko responses for one wallet into test/fixtures/recorded/, so tests can
// replay real formats. Run on a machine that can reach CoinGecko:
//
//   CG_KEY=... CG_PLAN=pro W=<wallet> FROM=2026-01-01 TO=2026-02-01 pnpm --filter @owo/sources record
//
// The key is read from the environment and never written to disk.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CoinGecko } from "../src/coingecko";

const key = process.env.CG_KEY ?? "";
const wallet = process.env.W ?? "";
if (!key || !wallet) {
  console.error("Set CG_KEY and W (and optionally CG_PLAN, FROM, TO).");
  process.exit(1);
}
const cg = new CoinGecko({ apiKey: key, plan: process.env.CG_PLAN === "demo" ? "demo" : "pro" });
const from = Date.parse(`${process.env.FROM ?? "2026-01-01"}T00:00:00Z`);
const to = Date.parse(`${process.env.TO ?? "2026-01-31"}T00:00:00Z`);
const dir = join(import.meta.dirname, "..", "test", "fixtures", "recorded");
mkdirSync(dir, { recursive: true });

const trades = await cg.walletTrades("solana", wallet, from, to);
writeFileSync(join(dir, `trades-${wallet.slice(0, 6)}.json`), JSON.stringify({ data: trades }, null, 2));
const transfers = await cg.walletTransfers("solana", wallet, from, to);
writeFileSync(
  join(dir, `transfers-${wallet.slice(0, 6)}.json`),
  JSON.stringify({ data: transfers }, null, 2),
);
const pool = trades[0]?.attributes.pool_address;
if (pool) {
  const t = Math.floor(Date.parse(trades[0]?.attributes.block_timestamp ?? "") / 1000);
  const ohlcv = await cg.poolMinuteCandles("solana", pool, { beforeTimestamp: t, limit: 5 });
  writeFileSync(join(dir, `ohlcv-${pool.slice(0, 6)}.json`), JSON.stringify(ohlcv, null, 2));
}
console.log(`trades ${trades.length}, transfers ${transfers.length}, calls ${cg.calls}`);
