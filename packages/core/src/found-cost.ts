import { type Reading, readLedger, readSingle } from "./ledger";
import { ZERO } from "./money";
import type { ChainEvent, GroupWallet, OpeningLot } from "./types";

export interface Step {
  /** The wallet added at this step. */
  wallet: GroupWallet;
  /** Sales whose cost is fully or partly unknown, with the wallets so far read as one person. */
  unknownCostSales: number;
  /** Sales given a real cost by adding this wallet. */
  found: number;
  /** Sum of USD gains across the readings at this step. */
  gainUsd: string;
}

export interface FoundCost {
  /** Each wallet read on its own, the way a single-wallet tool reads it. */
  singleWallet: Tally;
  /** The proven group read as one person. */
  group: Tally;
  steps: Step[];
}

export interface Tally {
  unknownCostSales: number;
  /**
   * Sales at unknown cost with no purchase on record in the history read. They are unknown in
   * every reading, so they never count as found; shown apart so the found number stays honest.
   */
  noRecordSales: number;
  sales: number;
  gainUsd: string;
}

type InYear = (unixSeconds: number) => boolean;

function tally(readings: Reading[], inYear: InYear): Tally {
  const sales = readings.flatMap((r) => r.disposals).filter((d) => inYear(d.time));
  const gain = sales.reduce((acc, d) => (d.gainUsd === null ? acc : acc.plus(d.gainUsd)), ZERO);
  return {
    unknownCostSales: sales.filter((d) => d.costStatus !== "known").length,
    noRecordSales: sales.filter((d) => !d.noRecordQty.isZero()).length,
    sales: sales.length,
    gainUsd: gain.toString(),
  };
}

/**
 * Counts sales at unknown cost as wallets join the group: first every wallet read alone,
 * then the group growing one proven wallet at a time while the rest are still read alone.
 */
export function foundCost(
  wallets: GroupWallet[],
  events: ChainEvent[],
  inYear: InYear,
  opening: OpeningLot[] = [],
): FoundCost {
  const proven = wallets.filter((w) => w.proof !== "unproven");
  const singles = new Map(proven.map((w) => [w.address, readSingle(w.address, events, opening)]));
  const singleWallet = tally([...singles.values()], inYear);
  const steps: Step[] = [];
  let before = singleWallet.unknownCostSales;
  for (let k = 1; k <= proven.length; k++) {
    const joined = proven.slice(0, k);
    const rest = proven.slice(k).map((w) => singles.get(w.address) as Reading);
    const t = tally([readLedger({ wallets: joined, events, opening }), ...rest], inYear);
    steps.push({
      wallet: proven[k - 1] as GroupWallet,
      unknownCostSales: t.unknownCostSales,
      found: before - t.unknownCostSales,
      gainUsd: t.gainUsd,
    });
    before = t.unknownCostSales;
  }
  const group = tally([readLedger({ wallets: proven, events, opening })], inYear);
  return { singleWallet, group, steps };
}
