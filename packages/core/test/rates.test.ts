import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRateCsv, rateOn } from "../src/fx";

const text = readFileSync(fileURLToPath(new URL("../rates/cbn-nfem-usdngn.csv", import.meta.url)), "utf8");
const table = parseRateCsv(text, {
  id: "cbn-nfem-usdngn",
  pair: "NGN per USD",
  source: "CBN NFEM",
  retrieved: "2026-12-13",
});

describe("CBN NFEM table", () => {
  it("covers every business day read from the CBN page", () => {
    expect(table.rows.length).toBe(240);
    expect(table.rows[0]?.date).toBe("2025-12-24");
    expect(table.rows.at(-1)?.date).toBe("2026-12-11");
  });
  it("is sorted with no repeated days", () => {
    const dates = table.rows.map((r) => r.date);
    expect(new Set(dates).size).toBe(dates.length);
    expect([...dates].sort()).toEqual(dates);
  });
  it("never leaves a gap the Nigeria pack would refuse", () => {
    for (let i = 1; i < table.rows.length; i++) {
      const a = Date.parse(table.rows[i - 1]?.date ?? "");
      const b = Date.parse(table.rows[i]?.date ?? "");
      expect((b - a) / 86_400_000).toBeLessThanOrEqual(7);
    }
  });
  it("returns the published rate for a business day", () => {
    expect(rateOn(table, "2026-12-01").rate.toString()).toBe("1380.5496");
    expect(rateOn(table, "2026-12-11").rate.toString()).toBe("1396.4937");
  });
  it("falls back to the previous business day on a holiday", () => {
    const used = rateOn(table, "2026-01-01");
    expect(used.date).toBe("2025-12-31");
    expect(used.rate.toString()).toBe("1435.7571");
  });
});

describe("generated rate module", () => {
  it("holds exactly the committed CSV", async () => {
    const { CBN_NFEM_CSV, cbnNfem } = await import("../src/rates/cbn-nfem");
    expect(CBN_NFEM_CSV).toBe(text);
    expect(cbnNfem().rows.length).toBe(240);
  });
});
