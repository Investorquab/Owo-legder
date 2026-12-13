// The sample trader behind "Try a sample trader": two public Solana wallets linked by transfers,
// not proven to be one person. Read live, kept for a few hours; until a live read is ready, or
// when it fails, the dated snapshot of a real run is shown and labelled as one.
import "server-only";
import type { ChainEvent, GroupWallet } from "@owo/core";
import { reviveSnapshot } from "@owo/sources";
import { liveConfigured, liveEvents } from "./live";
import snapshotJson from "./sample-snapshot.json";

export interface SampleRead {
  wallets: GroupWallet[];
  events: ChainEvent[];
  partialSol: string[];
  sample: { source: "live" | "snapshot"; asOf: string };
}

const snapshot = reviveSnapshot(snapshotJson);
export const SAMPLE_WALLETS: GroupWallet[] = snapshot.wallets;

export function snapshotRead(): SampleRead {
  return {
    wallets: snapshot.wallets,
    events: snapshot.events,
    partialSol: snapshot.partialSol,
    sample: { source: "snapshot", asOf: snapshot.takenAt },
  };
}

const KEEP_MS = 3 * 3_600_000;
let live: { at: number; read: SampleRead } | null = null;
let pending: Promise<SampleRead> | null = null;

function refresh(): Promise<SampleRead> {
  pending ??= liveEvents(
    SAMPLE_WALLETS.map((w) => w.address),
    null,
  )
    .then((r) => {
      const read: SampleRead = {
        wallets: SAMPLE_WALLETS,
        events: r.events,
        partialSol: r.partialSol,
        sample: { source: "live", asOf: new Date().toISOString() },
      };
      live = { at: Date.now(), read };
      return read;
    })
    .catch((e: unknown) => {
      // The reason only ("limit", "failed", "too-large"); never a URL, which could carry a key.
      console.error(
        `sample trader: live read failed (${e instanceof Error ? e.message.slice(0, 40) : "unknown"})`,
      );
      throw e;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/**
 * The live read when one is ready; otherwise the snapshot at once, while a live read starts in
 * the background for the next visitor. A judge never waits on CoinGecko.
 */
export async function sampleRead(): Promise<SampleRead> {
  if (live && Date.now() - live.at < KEEP_MS) return live.read;
  if (liveConfigured()) refresh().catch(() => undefined);
  return snapshotRead();
}
