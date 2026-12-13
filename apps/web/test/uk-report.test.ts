import { D, sum } from "@owo/core";
import { describe, expect, it } from "vitest";
import { disposalCsv, UK_CSV_HEADER } from "../lib/export";
import { buildReport } from "../lib/report";
import { reportHash } from "../lib/report-hash";
import { exampleTrader } from "../lib/sample";

describe("UK view of the example report", () => {
  const input = { kind: "example" as const, ...exampleTrader(), country: "GB" as const };
  const view = buildReport(input);

  it("uses the UK tax year and pounds", () => {
    expect(view.country).toBe("GB");
    expect(view.period).toBe("6 Apr 2026 to 5 Apr 2027");
    expect(view.rows.length).toBeGreaterThan(0);
    expect(view.rows.every((r) => r.date >= "2026-04-06")).toBe(true);
    expect(view.rows.every((r) => r.gain.includes("£") || r.gain === "Not priced")).toBe(true);
  });

  it("finds costs by reading the wallets as one person", () => {
    expect(view.found.before).toBeGreaterThan(view.found.after);
  });

  it("names the matching rule on every row", () => {
    expect(view.rows.every((r) => /Same day|Next 30 days|Pool|Not held/.test(r.home))).toBe(true);
  });

  it("exports a CSV whose gains add up to the net gain on screen", () => {
    const lines = disposalCsv(input).trim().split("\r\n");
    expect(lines[1]).toBe(UK_CSV_HEADER.join(","));
    const gainCol = UK_CSV_HEADER.indexOf("gain_gbp");
    const total = sum(
      lines
        .slice(2)
        .map((l) => l.split(",")[gainCol])
        .filter((v): v is string => Boolean(v))
        .map((v) => D(v)),
    );
    expect(`£${total.toDecimalPlaces(2).toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")).toBe(
      view.found.gainAfter,
    );
  });

  it("signs a different fingerprint from the Nigeria report", () => {
    const ng = reportHash({ ...input, country: "NG" });
    const uk = reportHash(input);
    expect(uk).toMatch(/^[0-9a-f]{64}$/);
    expect(uk).not.toBe(ng);
    expect(reportHash(input)).toBe(uk);
  });
});
