import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { snapshotRead } = await import("../lib/sample-trader");
const { buildReport, countryFrom } = await import("../lib/report");
const { disposalCsv, ZA_CSV_HEADER } = await import("../lib/export");
const { buildSummary } = await import("../lib/summary");
const { reportHash } = await import("../lib/report-hash");

describe("South Africa on the report", () => {
  const s = snapshotRead();

  it("is chosen by c=za", () => {
    expect(countryFrom("za")).toBe("ZA");
    expect(countryFrom("uk")).toBe("GB");
    expect(countryFrom(undefined)).toBe("NG");
  });

  it("reads the sample in the SARS year, with sales finding their cost", () => {
    const v = buildReport({ kind: "sample", ...s, country: "ZA" });
    expect(v.period).toBe("1 Mar 2026 to 28 Feb 2027");
    expect(v.found.found).toBeGreaterThan(0);
    expect(v.tax.cryptoTax).toMatch(/^R[\d,]+$/);
    expect(v.tax.note).toContain("As a capital gain instead");
    expect(v.rows.every((r) => r.home.startsWith("R") || r.home.startsWith("-R"))).toBe(true);
  });

  it("gives the CSV its own header and notes, and the summary both readings", () => {
    const csv = disposalCsv({ kind: "sample", ...s, country: "ZA" });
    const [note, header] = csv.split("\r\n");
    expect(note).toContain("Not tax advice. Powered by CoinGecko API");
    expect(header).toBe(ZA_CSV_HEADER.join(","));
    const sum = buildSummary({ kind: "sample", ...s, country: "ZA" });
    expect(sum.sections.map((x) => x.title)).toEqual([
      "Sales",
      "Gains in rand",
      "Tax, read as trading income",
      "Tax, read as a capital gain",
    ]);
  });

  it("signs a different fingerprint from Nigeria's, the same on every load", () => {
    const za = reportHash({ kind: "sample", ...s, country: "ZA" });
    expect(za).toBe(reportHash({ kind: "sample", ...s, country: "ZA" }));
    expect(za).not.toBe(reportHash({ kind: "sample", ...s, country: "NG" }));
  });
});
