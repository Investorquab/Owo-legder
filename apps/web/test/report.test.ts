import { type ChainEvent, D, type GroupWallet } from "@owo/core";
import { describe, expect, it } from "vitest";
import { disposalCsv } from "../lib/export";
import { buildReport, incomeFrom } from "../lib/report";
import { reportHash } from "../lib/report-hash";
import { exampleTrader } from "../lib/sample";

describe("example report", () => {
  const sample = exampleTrader();
  const view = buildReport({ kind: "example", ...sample });

  it("finds a cost for sales the bot wallet made with coins bought in Main", () => {
    expect(view.found.before).toBeGreaterThan(view.found.after);
    expect(view.found.found).toBe(view.found.before - view.found.after);
    expect(view.rows.some((r) => r.wallet === "Bot" && r.costFrom === "Main")).toBe(true);
  });
  it("leaves sales of coins from the unproven wallet at unknown cost", () => {
    const fern = view.rows.filter((r) => r.symbol === "FERN");
    expect(fern.length).toBeGreaterThan(0);
    expect(fern.every((r) => r.costStatus === "unknown")).toBe(true);
  });
  it("suggests the wallet that keeps sending coins in", () => {
    expect(view.suggestions[0]?.address).toBe(sample.wallets[2]?.address);
  });
  it("is the same on every load", () => {
    expect(buildReport({ kind: "example", ...exampleTrader() })).toEqual(view);
  });
});

describe("example figures quoted in the README", () => {
  it("reads 50 sales at unknown cost one wallet at a time and 4 as one person (Nigeria)", () => {
    const v = buildReport({ kind: "example", ...exampleTrader() });
    expect([v.found.before, v.found.after]).toEqual([50, 4]);
  });
  it("reads 44 and 4 under the UK rules", () => {
    const v = buildReport({ kind: "example", ...exampleTrader(), country: "GB" });
    expect([v.found.before, v.found.after]).toEqual([44, 4]);
  });
});

describe("other income", () => {
  it("accepts plain amounts only", () => {
    expect(incomeFrom("2500000")).toBe("2500000");
    expect(incomeFrom("1200.50")).toBe("1200.50");
    expect(incomeFrom("0")).toBeUndefined();
    expect(incomeFrom("-5")).toBeUndefined();
    expect(incomeFrom("1e9")).toBeUndefined();
    expect(incomeFrom("1,000")).toBeUndefined();
    expect(incomeFrom(["100"])).toBeUndefined();
  });
  it("moves Nigeria gains into higher bands and changes the fingerprint", () => {
    const base = { kind: "example" as const, ...exampleTrader() };
    const without = buildReport(base);
    const withIncome = buildReport({ ...base, otherIncome: "30000000" });
    expect(withIncome.tax.otherIncome).not.toBe(without.tax.otherIncome);
    expect(withIncome.tax.cryptoTax).not.toBe(without.tax.cryptoTax);
    expect(reportHash({ ...base, otherIncome: "30000000" })).not.toBe(reportHash(base));
  });
  it("uses the UK figure as taxable income", () => {
    const base = { kind: "example" as const, ...exampleTrader(), country: "GB" as const };
    const v = buildReport({ ...base, otherIncome: "45000" });
    expect(v.tax.otherIncome).toBe("£45,000.00");
    expect(reportHash({ ...base, otherIncome: "45000" })).not.toBe(reportHash(base));
  });
});

describe("sales with no purchase on record", () => {
  const MAIN = "MainWa11et1111111111111111111111111111111111";
  const BOT = "BotWa11et22222222222222222222222222222222222";
  const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
  const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const at = (iso: string) => Math.floor(Date.parse(iso) / 1000);
  const legOf = (mint: string, symbol: string, amount: string, usd: string) => ({
    mint,
    symbol,
    amount: D(amount),
    usd: D(usd),
    price: { kind: "trade" as const, ref: "t" },
  });
  const bonk = legOf(BONK, "BONK", "40", "40");
  // Main sends Bot BONK it has no record of buying, then Bot sells it.
  const events: ChainEvent[] = [
    {
      kind: "transfer",
      id: "m:out",
      sig: "m",
      wallet: MAIN,
      time: at("2026-05-01T00:00:00Z"),
      direction: "out",
      counterparty: BOT,
      leg: bonk,
    },
    {
      kind: "transfer",
      id: "m:in",
      sig: "m",
      wallet: BOT,
      time: at("2026-05-01T00:00:00Z"),
      direction: "in",
      counterparty: MAIN,
      leg: bonk,
    },
    {
      kind: "swap",
      id: "s",
      sig: "s",
      wallet: BOT,
      time: at("2026-05-02T00:00:00Z"),
      sold: legOf(BONK, "BONK", "40", "60"),
      bought: legOf(USDC, "USDC", "60", "60"),
    },
  ];
  const wallets: GroupWallet[] = [
    { address: MAIN, label: "Main", proof: "signed" },
    { address: BOT, label: "Bot", proof: "signed" },
  ];

  it("counts them apart and never as found, under both countries", () => {
    for (const country of ["NG", "GB"] as const) {
      const v = buildReport({ kind: "live", wallets, events, country });
      expect(v.found.noRecord).toBe(1);
      expect(v.found.found).toBe(0);
      expect(v.found.historyFrom).toBe("1 Mar 2026");
    }
  });
  it("gives no history date on the example", () => {
    expect(buildReport({ kind: "example", ...exampleTrader() }).found.historyFrom).toBeNull();
  });
});

describe("a token with no market", () => {
  const MAIN = "MainWa11et1111111111111111111111111111111111";
  const DEAD = "Dead111111111111111111111111111111111111pump";
  const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const POOL = "DeadPool1111111111111111111111111111111111";
  const at = (iso: string) => Math.floor(Date.parse(iso) / 1000);
  const nil = {
    kind: "nil" as const,
    pool: POOL,
    evidence: "no trades in its deepest pool in the 1,000 minutes before",
  };
  const events: ChainEvent[] = [
    {
      kind: "swap",
      id: "buy",
      sig: "buy",
      wallet: MAIN,
      time: at("2026-04-01T00:00:00Z"),
      sold: { mint: USDC, symbol: "USDC", amount: D(50), usd: D(50), price: { kind: "trade", ref: "t" } },
      bought: { mint: DEAD, symbol: "DEAD", amount: D(1000), usd: D(50), price: { kind: "trade", ref: "t" } },
    },
    {
      kind: "swap",
      id: "dump",
      sig: "dump",
      wallet: MAIN,
      time: at("2026-06-01T00:00:00Z"),
      sold: { mint: DEAD, symbol: "DEAD", amount: D(1000), usd: D(0), price: nil },
      bought: { mint: USDC, symbol: "USDC", amount: D("0.000001"), usd: null, price: { kind: "missing" } },
    },
  ];
  const wallets: GroupWallet[] = [{ address: MAIN, label: "Main", proof: "signed" }];

  it("shows the evidence and the pool on the row and in the CSV", () => {
    const v = buildReport({ kind: "live", wallets, events });
    const row = v.rows.find((r) => r.symbol === "DEAD");
    expect(row?.priceText).toContain("no trades in its deepest pool");
    expect(row?.priceText).toContain("(pool Dead…1111)");
    expect(disposalCsv({ kind: "live", wallets, events })).toContain(`(pool ${POOL})`);
  });
});
