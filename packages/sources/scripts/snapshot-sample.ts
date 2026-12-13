// Reads the sample group live and writes a dated snapshot for the web app's fallback.
// The key comes from the environment only, never from disk by this script:
//
//   node --env-file=../../apps/web/.env --import tsx scripts/snapshot-sample.ts
//
// Writes apps/web/lib/sample-snapshot.json. Only public chain data and CoinGecko prices for
// these two wallets' own trades go in it.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { GroupWallet } from "@owo/core";
import { CoinGecko } from "../src/coingecko";
import { eventsFor, fetchWallet, type RawWallet } from "../src/group";
import { checkTradePrices } from "../src/pricing";
import { SolanaRpc } from "../src/rpc";
import { encodeSnapshot } from "../src/snapshot";

const key = process.env.CG_KEY ?? "";
if (!key) {
  console.error("CG_KEY is not set.");
  process.exit(1);
}
const wallets: GroupWallet[] = [
  { address: "F9UmMq9JHLpSTdYT3oJSFBr3Eys6Y2DLBGtp7ZivGnxx", label: "Wallet A", proof: "marked" },
  { address: "9H24jxyBCR8z8wdkng2ZG6tp6PUSGdiseBojAMxVNgHH", label: "Wallet B", proof: "marked" },
];
const historyFrom = process.env.OWO_HISTORY_FROM ?? "2026-03-01T00:00:00Z";
const cg = new CoinGecko({ apiKey: key, plan: process.env.CG_PLAN === "demo" ? "demo" : "pro" });
// SOL_FROM=coingecko skips the RPC read: CoinGecko's transfers already carry native SOL, and the
// public RPC answers 429 to most getTransaction calls.
const rpcUrl = process.env.SOL_FROM === "coingecko" ? undefined : process.env.SOLANA_RPC_URL;
const rpc = rpcUrl ? new SolanaRpc(rpcUrl) : null;
console.log(
  `history from ${historyFrom}; SOL moves from ${rpc ? "Solana RPC and CoinGecko" : "CoinGecko only"}`,
);
const takenAt = new Date();
const raws: RawWallet[] = [];
for (const w of wallets) {
  const started = Date.now();
  raws.push(
    await fetchWallet(cg, rpc, w.address, {
      fromMs: Date.parse(historyFrom),
      toMs: takenAt.getTime(),
      onProgress: (p) => console.log(`${w.label}: ${p.step}`),
    }),
  );
  console.log(`${w.label}: read in ${Math.round((Date.now() - started) / 1000)}s`);
}
const events = await checkTradePrices(cg, "solana", await eventsFor(cg, raws));
const checked = events.filter((e) => e.kind === "swap" && e.priceCheck);
console.log(
  `price checks: ${checked.length}, inside the candle: ${checked.filter((e) => e.kind === "swap" && e.priceCheck?.inside).length}`,
);
const out = join(import.meta.dirname, "..", "..", "..", "apps", "web", "lib", "sample-snapshot.json");
writeFileSync(
  out,
  encodeSnapshot({
    takenAt: takenAt.toISOString(),
    historyFrom,
    wallets,
    events,
    partialSol: raws.filter((r) => !r.solComplete).map((r) => r.address),
  }),
);
console.log(
  `events ${events.length}, SOL moves from RPC ${raws.reduce((n, r) => n + r.sol.length, 0)}, CoinGecko calls ${cg.calls}, partial SOL ${raws.filter((r) => !r.solComplete).length}`,
);
