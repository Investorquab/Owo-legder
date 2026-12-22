import { describe, expect, it } from "vitest";
import { readLedger } from "../src/ledger";
import { computeZa2027 } from "../src/packs/za-2027";
import { BONK, BOT, DEAD, leg, MAIN, move, opening, swap, USDC } from "./build";
import { nil } from "./helpers/ng-2026";
import { buy } from "./helpers/trades";

const wallets = [
  { address: MAIN, label: "Main", proof: "signed" as const },
  { address: BOT, label: "Bot", proof: "signed" as const },
];

describe("South Africa 2027: rule tags per disposal", () => {
  it("tags a nil-priced disposal with 'nil' and a market-priced one without it", () => {
    // Both sales fall in the 2026/27 tax year (1 Mar 2026 to 28 Feb 2027).
    const nilReading = readLedger({
      wallets,
      events: [swap(MAIN, "2026-06-01T10:00:00Z", leg(DEAD, "5", "0", nil), leg(BONK, "1", "0", nil))],
    });
    const nilRow = computeZa2027(nilReading).rows.find((r) => r.disposal.mint === DEAD);
    expect(nilRow?.disposal.price.kind).toBe("nil");
    expect(nilRow?.rules).toContain("nil");

    const pricedReading = readLedger({
      wallets,
      opening: [opening(MAIN, USDC, "100", "100")],
      events: [buy("2026-06-02T10:00:00Z", BONK, "1", "10")],
    });
    const pricedRow = computeZa2027(pricedReading).rows.find((r) => r.disposal.mint === USDC);
    expect(pricedRow?.disposal.price.kind).toBe("trade");
    expect(pricedRow?.rules).not.toContain("nil");
  });

  it("keeps the 'own-move' tag when the cost came from another of your wallets", () => {
    // Bought in Main, moved to Bot, sold from Bot: the cost is from another wallet.
    const reading = readLedger({
      wallets,
      opening: [opening(MAIN, USDC, "100", "100")],
      events: [
        buy("2026-04-01T09:00:00Z", BONK, "1000", "100"),
        ...move(MAIN, BOT, "2026-04-01T09:05:00Z", leg(BONK, "1000", "100")),
        swap(BOT, "2026-06-03T12:00:00Z", leg(BONK, "1000", "150"), leg(USDC, "150", "150")),
      ],
    });
    const sale = computeZa2027(reading).rows.find((r) => r.disposal.wallet === BOT);
    expect(sale?.disposal.costFromOtherWallet).toBe(true);
    expect(sale?.rules).toContain("own-move");
    expect(sale?.rules).not.toContain("nil");
  });
});
