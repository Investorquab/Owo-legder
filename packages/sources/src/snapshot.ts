// A dated copy of one report's events, kept so a demo still opens when the APIs do not answer.
// Short and per-report: two wallets' events for one run, not a price store or a feed.
import { type ChainEvent, D, type GroupWallet, type Leg } from "@owo/core";

export interface Snapshot {
  /** When the run was made, ISO time. */
  takenAt: string;
  /** Where the history read started, ISO time. */
  historyFrom: string;
  wallets: GroupWallet[];
  events: ChainEvent[];
  /** Wallets whose SOL moves were read only in part. */
  partialSol: string[];
}

type Json = Record<string, unknown>;

function legOut(l: Leg): Json {
  return { ...l, amount: l.amount.toString(), usd: l.usd === null ? null : l.usd.toString() };
}

function legIn(l: Json): Leg {
  return {
    ...(l as unknown as Leg),
    amount: D(String(l.amount)),
    usd: l.usd === null || l.usd === undefined ? null : D(String(l.usd)),
  };
}

export function encodeSnapshot(s: Snapshot): string {
  const events = s.events.map((e): Json => {
    if (e.kind === "swap")
      return {
        ...e,
        sold: legOut(e.sold),
        bought: legOut(e.bought),
        ...(e.feeUsd ? { feeUsd: e.feeUsd.toString() } : {}),
      };
    return { ...e, leg: legOut(e.leg) };
  });
  return `${JSON.stringify({ ...s, events })}\n`;
}

export function decodeSnapshot(text: string): Snapshot {
  return reviveSnapshot(JSON.parse(text));
}

/** The same, from JSON already parsed (an imported .json file). */
export function reviveSnapshot(parsed: unknown): Snapshot {
  const raw = parsed as Omit<Snapshot, "events"> & { events: Json[] };
  const events = raw.events.map((e): ChainEvent => {
    if (e.kind === "swap")
      return {
        ...(e as unknown as ChainEvent),
        sold: legIn(e.sold as Json),
        bought: legIn(e.bought as Json),
        ...(e.feeUsd ? { feeUsd: D(String(e.feeUsd)) } : {}),
      } as ChainEvent;
    return { ...(e as unknown as ChainEvent), leg: legIn(e.leg as Json) } as ChainEvent;
  });
  return { ...raw, events };
}
