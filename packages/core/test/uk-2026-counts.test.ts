import { describe, expect, it } from "vitest";
import { computeUk2026 } from "../src/packs/uk-2026";
import type { GroupWallet } from "../src/types";
import { BONK, leg, MAIN, move, OLD, opening, swap, USDC } from "./build";
import { sell } from "./helpers/trades";
import { ukRates as rates } from "./helpers/uk-2026";

const MEME = "Meme1111111111111111111111111111111111111111";
const TOKENX = "TokenX11111111111111111111111111111111111111";
const UNP = "Unpriced1111111111111111111111111111111111111";

const group: GroupWallet[] = [
  { address: MAIN, label: "Main", proof: "signed" },
  { address: OLD, label: "Old", proof: "unproven" },
];

describe("UK 2026 to 2027 report counts", () => {
  it("counts sales by cost status and pricing", () => {
    const events = [
      // Known cost: 1000 BONK held since 2025 at $1,341, sell 100 in the tax year.
      sell("2026-05-10T10:00:00Z", BONK, "100", "134.1"),
      // Partial cost: 1000 bought at $1,341, plus 1000 received from an unproven wallet with no cost;
      // selling 1000 uses the pool at average cost, so half is unknown.
      ...move(OLD, MAIN, "2025-09-01T10:00:00Z", leg(MEME, "1000", "0")),
      sell("2026-05-10T11:00:00Z", MEME, "1000", "1350.2"),
      // Unknown cost: 1000 received from an unproven wallet only, sold for a priced amount.
      ...move(OLD, MAIN, "2025-09-02T10:00:00Z", leg(TOKENX, "1000", "0")),
      sell("2026-05-11T10:00:00Z", TOKENX, "1000", "1350.2"),
      // Unpriced: a sale whose proceeds cannot be valued at all.
      swap(
        MAIN,
        "2026-05-12T10:00:00Z",
        { ...leg(UNP, "100", null), price: { kind: "missing" } },
        { ...leg(USDC, "100", null), price: { kind: "missing" } },
      ),
    ];
    const held = [
      opening(MAIN, BONK, "1000", "1341"),
      opening(MAIN, MEME, "1000", "1341"),
      opening(MAIN, UNP, "1000", "1341"),
    ];

    const r = computeUk2026({ wallets: group, events, opening: held }, rates);

    expect(r.rows).toHaveLength(4);
    expect(r.counts).toEqual({ sales: 4, unknownCost: 1, partialCost: 1, unpriced: 1 });
    expect(r.rows.find((x) => x.disposal.trade.mint === BONK)?.costStatus).toBe("known");
    expect(r.rows.find((x) => x.disposal.trade.mint === MEME)?.costStatus).toBe("partial");
    expect(r.rows.find((x) => x.disposal.trade.mint === TOKENX)?.costStatus).toBe("unknown");
    expect(r.rows.find((x) => x.disposal.trade.mint === UNP)?.status).toBe("unpriced");
  });
});
