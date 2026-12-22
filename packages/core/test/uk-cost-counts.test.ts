import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import type { GroupWallet } from "../src/types";
import { BONK, DEAD, MAIN, OLD, opening } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";

const group: GroupWallet[] = [
  { address: MAIN, label: "Main", proof: "signed" },
  { address: OLD, label: "Old", proof: "unproven" },
];

describe("UK 2026 to 2027 cost counts", () => {
  it("counts sales with no matched cost as unknownCost", () => {
    // MAIN never bought BONK in our history, so both sales have no matched cost at all.
    const events = [
      sell("2026-06-01T10:00:00Z", BONK, "1000", "1339.9"),
      sell("2026-07-01T10:00:00Z", BONK, "200", "267.98"),
    ];
    const r = computeUk2026({ wallets: group, events }, rates);

    expect(r.rows).toHaveLength(2);
    expect(r.rows.every((x) => x.costStatus === "unknown")).toBe(true);
    const unknownRows = r.rows.filter((x) => x.costStatus === "unknown").length;
    expect(unknownRows).toBeGreaterThanOrEqual(1);
    expect(r.counts.unknownCost).toBe(unknownRows);
    expect(r.counts.unknownCost).toBe(2);
    expect(r.counts.partialCost).toBe(0);
  });

  it("counts partly matched sales as partialCost and unmatched ones as unknownCost", () => {
    // 500 BONK are held from before the year, so the 1000 sale is partly matched.
    // DEAD is never bought here, so that sale has no matched cost.
    const held = opening(MAIN, BONK, "500", "670");
    const events = [
      sell("2026-08-20T10:00:00Z", BONK, "1000", "1336.7"),
      sell("2026-09-01T10:00:00Z", DEAD, "100", "133.67"),
    ];
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates);

    const partial = r.rows.filter((x) => x.costStatus === "partial");
    const unknown = r.rows.filter((x) => x.costStatus === "unknown");
    expect(partial).toHaveLength(1);
    expect(unknown).toHaveLength(1);
    expect(r.counts.partialCost).toBe(partial.length);
    expect(r.counts.partialCost).toBe(1);
    expect(r.counts.unknownCost).toBe(unknown.length);
    expect(r.counts.unknownCost).toBe(1);
  });
});
