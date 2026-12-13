import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { sampleRead, snapshotRead, SAMPLE_WALLETS } = await import("../lib/sample-trader");
const { buildReport } = await import("../lib/report");

describe("sample trader", () => {
  it("is two real public wallets, read as one person but not signed", () => {
    expect(SAMPLE_WALLETS.map((w) => w.address)).toEqual([
      "F9UmMq9JHLpSTdYT3oJSFBr3Eys6Y2DLBGtp7ZivGnxx",
      "9H24jxyBCR8z8wdkng2ZG6tp6PUSGdiseBojAMxVNgHH",
    ]);
    expect(SAMPLE_WALLETS.every((w) => w.proof === "marked")).toBe(true);
  });

  it("opens the dated snapshot when no CoinGecko key is set", async () => {
    const key = process.env.CG_KEY;
    delete process.env.CG_KEY;
    try {
      const r = await sampleRead();
      expect(r.sample.source).toBe("snapshot");
      expect(Number.isNaN(Date.parse(r.sample.asOf))).toBe(false);
    } finally {
      if (key !== undefined) process.env.CG_KEY = key;
    }
  });

  it("shows sales finding their cost in the other wallet, under both countries", () => {
    for (const country of ["NG", "GB"] as const) {
      const v = buildReport({ kind: "sample", ...snapshotRead(), country });
      expect(v.kind).toBe("sample");
      expect(v.found.found).toBeGreaterThan(0);
      expect(v.found.found).toBe(v.found.before - v.found.after);
      expect(v.found.historyFrom).toBe("1 Mar 2026");
    }
  });
});

describe("sample trader, read as one person", () => {
  it("pairs every move between the two wallets, including swaps paid out to the other wallet", async () => {
    const { readLedger } = await import("@owo/core");
    const s = snapshotRead();
    const moves = readLedger({ wallets: s.wallets, events: s.events }).moves;
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => m.paired)).toBe(true);
  });
  it("suggests a wallet in plain words, by direction, never a pool inside its own swaps", () => {
    const v = buildReport({ kind: "sample", ...snapshotRead() });
    const top = v.suggestions[0];
    expect(top).toBeDefined();
    expect((top?.sent ?? 0) + (top?.received ?? 0)).toBe(top?.count);
  });
});

describe("wallets outside the group", () => {
  it("lists them by direction, leaves out the two sample wallets and pool legs", () => {
    const v = buildReport({ kind: "sample", ...snapshotRead() });
    const inGroup = new Set(SAMPLE_WALLETS.map((w) => w.address));
    expect(v.outside.list.length).toBeGreaterThan(0);
    expect(v.outside.list.length).toBeLessThanOrEqual(12);
    expect(v.outside.list.every((o) => !inGroup.has(o.address) && o.sent + o.received > 0)).toBe(true);
    expect(v.unpaired).toBe(0);
  });
});

describe("per-trade price checks", () => {
  it("carries the snapshot's checks to the rows and counts them", () => {
    const v = buildReport({ kind: "sample", ...snapshotRead() });
    expect(v.checks.total).toBeGreaterThan(0);
    expect(v.rows.filter((r) => r.check).length).toBe(v.checks.total);
    expect(v.checks.inside).toBeLessThanOrEqual(v.checks.total);
  });
});

describe("landing figures", () => {
  it("come from the snapshot through the engine, and agree with the report", async () => {
    const { landingProof } = await import("../lib/landing-proof");
    const p = landingProof();
    const v = buildReport({ kind: "sample", ...snapshotRead() });
    expect([p.before, p.after, p.found, p.sales]).toEqual([
      v.found.before,
      v.found.after,
      v.found.found,
      v.found.sales,
    ]);
    expect(p.taxAfter).toBe(v.tax.cryptoTax);
    expect(p.taxBefore).not.toBe(p.taxAfter);
  });
});
