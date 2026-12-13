// One place that turns a report link's parameters into the engine's input, for the page and the exports.
import "server-only";
import { headers } from "next/headers";
import { decodeGroup, provenGroup } from "./group-url";
import { type LiveError, LiveUnavailable, liveConfigured, liveEvents } from "./live";
import { clipToRates } from "./rate-window";
import { type BuildInput, countryFrom, incomeFrom } from "./report";
import { sampleRead } from "./sample-trader";

export type LoadResult =
  { ok: true; input: BuildInput } | { ok: false; reason: LiveError | "bad-link" | "no-group" };

export async function loadInput(p: Record<string, string | string[] | undefined>): Promise<LoadResult> {
  const r = await loadUnclipped(p);
  if (!r.ok) return r;
  const clip = clipToRates(r.input.events, countryFrom(p.c));
  return { ok: true, input: { ...r.input, events: clip.events, ratesCut: clip.cut } };
}

async function loadUnclipped(p: Record<string, string | string[] | undefined>): Promise<LoadResult> {
  const income = incomeFrom(p.oi);
  const extra = income ? { otherIncome: income } : {};
  if (p.sample === "1") return { ok: true, input: { kind: "sample", ...(await sampleRead()), ...extra } };
  const g = typeof p.g === "string" ? p.g : undefined;
  if (!g) return { ok: false, reason: "no-group" };
  const group = decodeGroup(g);
  if (!group) return { ok: false, reason: "bad-link" };
  if (!liveConfigured()) return { ok: false, reason: "not-configured" };
  const wallets = provenGroup(group);
  try {
    const read = await liveEvents(
      wallets.filter((w) => w.proof !== "unproven").map((w) => w.address),
      await visitor(),
    );
    const partial = read.partialSol.length > 0 ? { partialSol: read.partialSol } : {};
    return { ok: true, input: { kind: "live", wallets, events: read.events, ...extra, ...partial } };
  } catch (e) {
    return { ok: false, reason: e instanceof LiveUnavailable ? e.reason : "failed" };
  }
}

/** Who asked, for the wallet budget: the address the host saw. Not proof of anything. */
async function visitor(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
