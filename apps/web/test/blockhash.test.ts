// F-3: the public blockhash route must not cost one RPC call per request.
import { describe, expect, it } from "vitest";
import { sharedBlockhash } from "../lib/blockhash";

describe("shared blockhash", () => {
  it("calls RPC once per ten seconds however many visitors ask", async () => {
    let calls = 0;
    const get = sharedBlockhash(async () => ({ blockhash: `b${++calls}`, lastValidBlockHeight: 1 }));
    const all = await Promise.all(Array.from({ length: 100 }, () => get(0)));
    expect(calls).toBe(1);
    expect(new Set(all.map((b) => b.blockhash)).size).toBe(1);
    expect((await get(10_001)).blockhash).toBe("b2");
  });
  it("does not keep a failure", async () => {
    let calls = 0;
    const get = sharedBlockhash(async () => {
      calls++;
      if (calls === 1) throw new Error("down");
      return { blockhash: "ok", lastValidBlockHeight: 1 };
    });
    await expect(get(0)).rejects.toThrow();
    expect((await get(1)).blockhash).toBe("ok");
  });
});
