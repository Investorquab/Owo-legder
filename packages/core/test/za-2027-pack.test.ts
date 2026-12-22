import { describe, expect, it } from "vitest";
import { computeZa2027 } from "../src/packs/za-2027";
import { yearWith } from "./helpers/za-2027";

describe("South Africa 2027: report identity", () => {
  it("labels a report with at least one disposal as the za-2027 pack", () => {
    const r = computeZa2027(yearWith(10_000));
    expect(r.rows.length).toBeGreaterThan(0);
    expect(r.pack).toBe("za-2027");
  });
});
