import { describe, expect, it } from "vitest";
import { buildReport } from "../lib/report";
import { exampleTrader } from "../lib/sample";
import { buildSummary } from "../lib/summary";

const strong = (s: ReturnType<typeof buildSummary>) =>
  s.sections.flatMap((x) => x.lines).find((l) => l.strong)?.value;

describe("one-page summary", () => {
  for (const country of ["NG", "GB"] as const) {
    it(`shows the same tax as the report (${country})`, () => {
      const input = { kind: "example" as const, ...exampleTrader(), country };
      expect(strong(buildSummary(input))).toBe(buildReport(input).tax.cryptoTax);
    });
  }
});
