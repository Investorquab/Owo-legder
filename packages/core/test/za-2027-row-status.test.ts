import { describe, expect, it } from "vitest";
import { computeZa2027 } from "../src/packs/za-2027";
import { yearWith } from "./helpers/za-2027";

describe("South Africa 2027: disposal row status", () => {
  it("marks each priced disposal as counted with a non-null gainZar", () => {
    const r = computeZa2027(yearWith(100_000));
    const priced = r.rows.filter((row) => row.gainZar !== null);
    expect(priced.length).toBeGreaterThan(0);
    for (const row of priced) {
      expect(row.status, row.disposal.mint).toBe("counted");
    }
  });

  it("marks each row with a null gainUsd as unpriced with a null gainZar", () => {
    const r = computeZa2027(yearWith(100_000));
    for (const row of r.rows.filter((row) => row.disposal.gainUsd === null)) {
      expect(row.gainZar, row.disposal.mint).toBeNull();
      expect(row.status, row.disposal.mint).toBe("unpriced");
    }
  });
});
