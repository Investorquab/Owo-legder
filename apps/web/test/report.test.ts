import { describe, expect, it } from "vitest";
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
