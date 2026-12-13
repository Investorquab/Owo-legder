import { describe, expect, it } from "vitest";
import { buildReport } from "../lib/report";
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
