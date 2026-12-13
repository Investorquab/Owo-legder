// F-2: one visitor must not be able to make the server read wallets without limit.
import { describe, expect, it } from "vitest";
import { budget } from "../lib/budget";

describe("wallet budget", () => {
  it("stops one visitor at their share and lets them back after the window", () => {
    const b = budget({ perKey: 16, total: 100, windowMs: 1000 });
    expect(b.take("a", 8, 0)).toBe(true);
    expect(b.take("a", 8, 1)).toBe(true);
    expect(b.take("a", 8, 2)).toBe(false);
    expect(b.take("b", 8, 2)).toBe(true);
    expect(b.take("a", 8, 1001)).toBe(true);
  });
  it("stops everyone at the total, so many addresses cannot add up past it", () => {
    const b = budget({ perKey: 16, total: 24, windowMs: 1000 });
    expect(b.take("a", 8, 0)).toBe(true);
    expect(b.take("b", 8, 0)).toBe(true);
    expect(b.take("c", 8, 0)).toBe(true);
    expect(b.take("d", 1, 0)).toBe(false);
  });
  it("costs nothing for wallets already read", () => {
    const b = budget({ perKey: 1, total: 1, windowMs: 1000 });
    expect(b.take("a", 0, 0)).toBe(true);
    expect(b.take("a", 1, 0)).toBe(true);
  });
});
