import { describe, expect, it } from "vitest";
import { day, ngn, ngnRate, qty, short, usd } from "../lib/format";

describe("formatting", () => {
  it("writes dollars with grouping and a sign for losses", () => {
    expect(usd("1234567.891")).toBe("$1,234,567.89");
    expect(usd("-12.5")).toBe("-$12.50");
    expect(usd(null)).toBe("Not priced");
  });
  it("writes naira in whole units", () => {
    expect(ngn("4305172.6")).toBe("₦4,305,173");
    expect(ngnRate("1396.4937")).toBe("₦1,396.4937");
  });
  it("keeps token amounts readable", () => {
    expect(qty("89764.2")).toBe("89,764");
    expect(qty("12.5")).toBe("12.50");
    expect(qty("3")).toBe("3");
    expect(qty("0.000123456")).toBe("0.0001235");
  });
  it("shortens addresses and dates", () => {
    expect(short("ExampLeMainWa11et7Kq2pHn4vXyz9RtUmBcD3eFgH5")).toBe("Exam…FgH5");
    expect(day("2026-03-09")).toBe("9 Mar 2026");
  });
});
