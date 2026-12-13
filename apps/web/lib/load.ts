// One place that turns a report link's parameters into the engine's input, for the page and the exports.
import "server-only";
import { decodeGroup, provenGroup } from "./group-url";
import { type LiveError, LiveUnavailable, liveConfigured, liveEvents } from "./live";
import { type BuildInput, incomeFrom } from "./report";
import { exampleTrader } from "./sample";

export type LoadResult =
  { ok: true; input: BuildInput } | { ok: false; reason: LiveError | "bad-link" | "no-group" };

export async function loadInput(p: Record<string, string | string[] | undefined>): Promise<LoadResult> {
  const income = incomeFrom(p.oi);
  const extra = income ? { otherIncome: income } : {};
  if (p.sample === "1") return { ok: true, input: { kind: "example", ...exampleTrader(), ...extra } };
  const g = typeof p.g === "string" ? p.g : undefined;
  if (!g) return { ok: false, reason: "no-group" };
  const group = decodeGroup(g);
  if (!group) return { ok: false, reason: "bad-link" };
  if (!liveConfigured()) return { ok: false, reason: "not-configured" };
  const wallets = provenGroup(group);
  try {
    const events = await liveEvents(wallets.filter((w) => w.proof !== "unproven").map((w) => w.address));
    return { ok: true, input: { kind: "live", wallets, events, ...extra } };
  } catch (e) {
    return { ok: false, reason: e instanceof LiveUnavailable ? e.reason : "failed" };
  }
}
