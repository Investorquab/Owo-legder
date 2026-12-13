import { describe, expect, it } from "vitest";
import { monthlyRateOn, zonedDate } from "../src/fx";
import { D } from "../src/money";
import { computeUk2026, uk2026 } from "../src/packs/uk-2026";
import { hmrcUsdMonthly } from "../src/rates/hmrc-monthly";
import type { GroupWallet } from "../src/types";
import { BONK, BOT, leg, MAIN, move, OLD, opening, STRANGER, swap, USDC } from "./build";

const group: GroupWallet[] = [
  { address: MAIN, label: "Main", proof: "signed" },
  { address: BOT, label: "Bot", proof: "signed" },
  { address: OLD, label: "Old", proof: "unproven" },
];
const rates = hmrcUsdMonthly();

describe("HMRC monthly rate table", () => {
  it("has 24 months, Jan 2025 to Dec 2026, in dollars per pound", () => {
    expect(rates.rows).toHaveLength(24);
    expect(rates.rows[0]?.date).toBe("2025-01-01");
    expect(rates.rows.at(-1)?.date).toBe("2026-12-01");
    expect(monthlyRateOn(rates, "2026-04-17").rate.toString()).toBe("1.3361");
  });

  it("refuses a month it does not have", () => {
    expect(() => monthlyRateOn(rates, "2027-01-02")).toThrow();
  });

  it("places times on the UK calendar, with summer time", () => {
    // 23:30 UTC on 30 June is 00:30 on 1 July in London (BST).
    expect(zonedDate(Date.parse("2026-06-30T23:30:00Z") / 1000, "Europe/London")).toBe("2026-07-01");
    expect(zonedDate(Date.parse("2026-12-01T23:30:00Z") / 1000, "Europe/London")).toBe("2026-12-01");
  });
});

describe("UK 2026 to 2027", () => {
  it("keeps the cost of a coin bought in one wallet and sold in another, in pounds", () => {
    const events = [
      swap(MAIN, "2026-05-10T10:00:00Z", leg(USDC, "1350.2", "1350.2"), leg(BONK, "1000", "1350.2")),
      ...move(MAIN, BOT, "2026-05-12T10:00:00Z", leg(BONK, "1000", "1400")),
      swap(BOT, "2026-08-20T10:00:00Z", leg(BONK, "1000", "2673.4"), leg(USDC, "2673.4", "2673.4")),
    ];
    const r = computeUk2026({ wallets: group, events }, rates);
    const bonk = r.rows.find((x) => x.disposal.trade.mint === BONK);
    // Cost 1350.20 / 1.3502 (May) = 1000.00; proceeds 2673.40 / 1.3367 (Aug) = 2000.00.
    expect(bonk?.disposal.costGbp.toFixed(2)).toBe("1000.00");
    expect(bonk?.disposal.gainGbp?.toFixed(2)).toBe("1000.00");
    expect(bonk?.rules).toContain("pool");
    expect(bonk?.costStatus).toBe("known");
  });

  it("ignores sales before 6 April 2026 but still builds the pool from them", () => {
    const events = [
      swap(MAIN, "2026-02-01T10:00:00Z", leg(USDC, "1341", "1341"), leg(BONK, "1000", "1341")),
      swap(MAIN, "2026-04-05T10:00:00Z", leg(BONK, "500", "1000"), leg(USDC, "1000", "1000")),
      swap(MAIN, "2026-04-06T10:00:00Z", leg(BONK, "500", "1336.1"), leg(USDC, "1336.1", "1336.1")),
    ];
    const r = computeUk2026({ wallets: group, events }, rates);
    const bonk = r.rows.filter((x) => x.disposal.trade.mint === BONK);
    expect(bonk).toHaveLength(1);
    // Pool cost 1341 / 1.3410 = £1000 for 1000; half is £500. Proceeds 1336.10 / 1.3361 = £1000.
    expect(bonk[0]?.disposal.gainGbp?.toFixed(2)).toBe("500.00");
  });

  it("treats an unproven wallet as someone else's", () => {
    const events = [
      ...move(OLD, MAIN, "2026-05-01T10:00:00Z", leg(BONK, "1000", "500")),
      swap(MAIN, "2026-06-01T10:00:00Z", leg(BONK, "1000", "1339.9"), leg(USDC, "1339.9", "1339.9")),
    ];
    const r = computeUk2026({ wallets: group, events }, rates);
    const bonk = r.rows.find((x) => x.disposal.trade.mint === BONK);
    expect(bonk?.costStatus).toBe("unknown");
    expect(bonk?.disposal.gainGbp?.toFixed(2)).toBe("1000.00");
  });

  it("uses the allowance, the basic band and both rates", () => {
    // Bought before the events we read: 1000 at $13,412 in June 2025, £10,000 at 1.3412.
    const held = opening(MAIN, BONK, "1000", "13412");
    const events = [
      swap(MAIN, "2026-08-20T10:00:00Z", leg(BONK, "1000", "40101"), leg(USDC, "40101", "40101")),
    ];
    // Proceeds 40101 / 1.3367 = £30,000, gain £20,000.
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates, {
      taxableIncomeGbp: D(30000),
      lossesBroughtForwardGbp: D(2000),
    });
    expect(r.totals.netGbp.toFixed(2)).toBe("20000.00");
    expect(r.totals.lossesBroughtForwardUsedGbp.toFixed(2)).toBe("2000.00");
    expect(r.totals.chargeableGbp.toFixed(2)).toBe("15000.00");
    // Basic band left: 37,700 - 30,000 = 7,700 at 18%, the other 7,300 at 24%.
    expect(r.totals.at18Gbp.toFixed(2)).toBe("7700.00");
    expect(r.totals.at24Gbp.toFixed(2)).toBe("7300.00");
    expect(r.totals.taxGbp.toFixed(2)).toBe("3138.00");
  });

  it("stops brought forward losses at the allowance and carries the rest", () => {
    const held = opening(MAIN, BONK, "1000", "1341.2");
    const events = [
      swap(MAIN, "2026-08-20T10:00:00Z", leg(BONK, "1000", "6683.5"), leg(USDC, "6683.5", "6683.5")),
    ];
    // Proceeds 6683.50 / 1.3367 = £5,000 less £1,000 cost = £4,000.
    const r = computeUk2026({ wallets: group, events, opening: [held] }, rates, {
      lossesBroughtForwardGbp: D(5000),
    });
    expect(r.totals.lossesBroughtForwardUsedGbp.toFixed(2)).toBe("1000.00");
    expect(r.totals.allowanceUsedGbp.toFixed(2)).toBe("3000.00");
    expect(r.totals.chargeableGbp.toFixed(2)).toBe("0.00");
    expect(r.totals.lossesCarriedForwardGbp.toFixed(2)).toBe("4000.00");
  });

  it("lists coins sent to a stranger apart from sales", () => {
    const events = [
      swap(MAIN, "2026-05-10T10:00:00Z", leg(USDC, "1350.2", "1350.2"), leg(BONK, "1000", "1350.2")),
      {
        kind: "transfer" as const,
        id: "gift-1",
        sig: "gift-1",
        wallet: MAIN,
        time: Date.parse("2026-07-01T10:00:00Z") / 1000,
        direction: "out" as const,
        counterparty: STRANGER,
        leg: leg(BONK, "400", "600"),
      },
    ];
    const r = computeUk2026({ wallets: group, events }, rates);
    expect(r.rows.filter((x) => x.disposal.trade.mint === BONK)).toHaveLength(0);
    expect(r.outflows).toHaveLength(1);
    expect(r.pools.find((p) => p.mint === BONK)?.qty.toString()).toBe("600");
  });
});

describe("UK rule sources", () => {
  it("links every HMRC and gov.uk source to its own page", () => {
    for (const r of uk2026.rules) {
      expect(r.url, r.id).toMatch(/^https:\/\/www\.(gov\.uk|trade-tariff\.service\.gov\.uk)\//);
    }
  });
});
