// F-4: a report signed with other income entered read as "changed" on the verify page,
// because the verify page dropped the income from the link before rebuilding the report.
import { describe, expect, it } from "vitest";
import { buildReport } from "../lib/report";
import { checkSignature, reportParams } from "../lib/report-check";
import { exampleTrader } from "../lib/sample";

describe("verify link", () => {
  it("keeps the income, country and memo from a pasted link", () => {
    const p = reportParams("https://owo.example/r?sample=1&c=uk&oi=45000&rh=ab&rs=cd&rm=ef&show=all#sales");
    expect(p).toEqual({ sample: "1", c: "uk", oi: "45000", rh: "ab", rs: "cd", rm: "ef" });
  });
  it("rebuilds the same fingerprint the report page showed", () => {
    const shown = checkSignature(
      { kind: "example", ...exampleTrader(), otherIncome: "30000000" },
      undefined,
      undefined,
    );
    const p = reportParams("/r?sample=1&oi=30000000") as Record<string, string>;
    const again = checkSignature(
      { kind: "example", ...exampleTrader(), otherIncome: p.oi },
      undefined,
      undefined,
    );
    expect(again.hash).toBe(shown.hash);
    expect(buildReport({ kind: "example", ...exampleTrader(), otherIncome: p.oi }).tax.otherIncome).toBe(
      "₦30,000,000",
    );
  });
  it("is not a report link without a group or the example", () => {
    expect(reportParams("https://owo.example/r?c=uk")).toBeNull();
    expect(reportParams("no query")).toBeNull();
  });
});
