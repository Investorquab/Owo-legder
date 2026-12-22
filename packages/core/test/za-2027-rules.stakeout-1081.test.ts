import { describe, expect, it } from "vitest";
import { computeZa2027 } from "../src/packs/za-2027";
import { TOK, yearWith } from "./helpers/za-2027";

describe("South Africa 2027: rules tagged on each disposal row", () => {
  it("gives a plain disposal exactly the three base rules", () => {
    const r = computeZa2027(yearWith(10_000));
    const row = r.rows.find((x) => x.disposal.mint === TOK);
    expect(row).toBeDefined();
    expect(row?.disposal.costFromOtherWallet).toBeFalsy();
    expect(row?.disposal.price.kind).not.toBe("nil");
    expect(row?.rules).toEqual(["za-swap", "za-fifo", "za-rate"]);
  });
});
