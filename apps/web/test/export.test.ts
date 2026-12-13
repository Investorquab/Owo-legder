import { describe, expect, it } from "vitest";
import { CSV_HEADER, cell, disposalCsv } from "../lib/export";
import { buildReport } from "../lib/report";
import { exampleTrader } from "../lib/sample";

describe("sales CSV", () => {
  const input = { kind: "example" as const, ...exampleTrader() };
  const lines = disposalCsv(input).trimEnd().split("\r\n");

  it("starts with the note and the header, then one line per sale", () => {
    expect(lines[0]).toContain("Not tax advice");
    expect(lines[1]).toBe(CSV_HEADER.join(","));
    expect(lines.length - 2).toBe(buildReport(input).rows.length);
  });
  it("adds up to the same dollar gain as the screen", () => {
    const gainCol = CSV_HEADER.indexOf("gain_usd");
    const total = lines
      .slice(2)
      .map((l) => Number(l.split(",")[gainCol] || 0))
      .reduce((a, b) => a + b, 0);
    expect(`$${total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`).toBe(
      buildReport(input).found.gainAfter,
    );
  });
  it("keeps token names from running as formulas", () => {
    expect(cell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(cell('a"b')).toBe(`"a""b"`);
    expect(cell(-5)).toBe("-5");
    expect(cell("-12.34")).toBe("-12.34");
    expect(cell("-x")).toBe(`"'-x"`);
  });
});
