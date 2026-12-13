import { day } from "./format";

/**
 * Where each wallet's history is read from. CoinGecko's wallet trades start around March 2026
 * (no trade older than 21 Mar 2026 was found across nine wallets on 13 Dec 2026), so reading
 * earlier only spends calls on empty windows.
 */
export const DEFAULT_HISTORY_FROM = "2026-03-01T00:00:00Z";

export function historyFromMs(): number {
  const ms = Date.parse(process.env.OWO_HISTORY_FROM ?? DEFAULT_HISTORY_FROM);
  return Number.isNaN(ms) ? Date.parse(DEFAULT_HISTORY_FROM) : ms;
}

/** "1 Mar 2026" */
export function historyFromText(): string {
  return day(new Date(historyFromMs()).toISOString().slice(0, 10));
}
