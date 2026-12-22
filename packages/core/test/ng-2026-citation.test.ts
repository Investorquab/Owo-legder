import { describe, expect, it } from "vitest";
import { ng2026 } from "../src/packs/ng-2026";
import { CIRCULAR } from "./helpers/ng-2026";

describe("Nigeria 2026 pack citations", () => {
  it("cites the NRS circular by its full title in the sources list", () => {
    expect(ng2026.sources[0]).toBe(CIRCULAR);
  });

  it("prefixes rule sources with the full NRS circular title", () => {
    const swap = ng2026.rules.find((r) => r.id === "swap");
    expect(swap?.source).toBe(`${CIRCULAR}, 9.1.2`);
  });
});
