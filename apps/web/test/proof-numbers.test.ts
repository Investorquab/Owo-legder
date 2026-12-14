// The sample trader's figures quoted in the README and the submission, from the dated snapshot
// (13 Dec 2026, 15:36:30 UTC) through the same engine the site runs. If the engine or the snapshot
// changes, this fails and the README must change with it.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { snapshotRead } = await import("../lib/sample-trader");
const { buildReport } = await import("../lib/report");

const view = (country: "NG" | "GB" | "ZA") => buildReport({ kind: "sample", ...snapshotRead(), country });

describe("proof numbers in the README", () => {
  it("Nigeria 2026: 112 sales at unknown cost become 60, the gain and tax drop", () => {
    const v = view("NG");
    expect([v.found.sales, v.found.before, v.found.after, v.found.found]).toEqual([172, 112, 60, 52]);
    expect([v.found.gainBefore, v.found.gainAfter]).toEqual(["$5,359.49", "$1,741.83"]);
    expect(v.found.noRecord).toBe(19);
    expect(v.tax.cryptoTax).toBe("₦244,868");
  });

  it("Nigeria 2026: the tax with each wallet read alone, as the landing page shows it", async () => {
    const { landingProof } = await import("../lib/landing-proof");
    expect([landingProof().taxBefore, landingProof().taxAfter]).toEqual(["₦1,137,209", "₦244,868"]);
  });

  it("UK 2026 to 2027: about 86 sales' worth become 22, inside the allowance", () => {
    const v = view("GB");
    expect([v.found.before, v.found.after, v.found.found]).toEqual([86, 22, 64]);
    expect([v.found.gainBefore, v.found.gainAfter]).toEqual(["£4,046.41", "£1,100.03"]);
    expect(v.tax.cryptoTax).toBe("£0.00");
  });

  it("South Africa 2026 to 2027: 112 become 60, R28,688 net, no tax either way", () => {
    const v = view("ZA");
    expect([v.found.before, v.found.after, v.found.found]).toEqual([112, 60, 52]);
    expect(v.tax.net).toBe("R28,688");
    expect(v.tax.cryptoTax).toBe("R0");
  });
});
