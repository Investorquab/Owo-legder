import { afterEach, describe, expect, it } from "vitest";
import { eventsFor } from "../src/group";
import { coingeckoFor } from "./helpers/fixtures";
import { groupRoute, rawWallet } from "./helpers/group";
import { type StandIn, standIn } from "./stand-in";

let server: StandIn | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe("eventsFor returns only event objects", () => {
  it("every returned element is an object with a string kind", async () => {
    server = await standIn(groupRoute);
    const cg = coingeckoFor(server.url);
    const events = await eventsFor(cg, rawWallet());
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) {
      expect(typeof e).toBe("object");
      expect(e).not.toBeNull();
      expect(typeof e.kind).toBe("string");
    }
    expect(events.every((e) => typeof e === "object" && e !== null && "kind" in e)).toBe(true);
    expect(events.filter((e) => e.kind === "swap")).toHaveLength(2);
    expect(events.filter((e) => e.kind === "transfer")).toHaveLength(1);
  });
});
