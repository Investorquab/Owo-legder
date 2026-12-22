import { describe, expect, it } from "vitest";
import { computeZa2027 } from "../src/packs/za-2027";
import { TOK, yearWith } from "./helpers/za-2027";

describe("South Africa 2027: rule labels on disposal rows", () => {
  it("labels a priced token sale with swap, FIFO and rate rules, in that order", () => {
    const rows = computeZa2027(yearWith(100_000)).rows.filter((r) => r.disposal.mint === TOK);
    expect(rows).toHaveLength(1);
    if (!rows[0]) throw new Error("rows[0] is missing");
    expect(rows[0].status).toBe("counted");
    expect(rows[0].rules).toEqual(["za-swap", "za-fifo", "za-rate"]);
  });
});
