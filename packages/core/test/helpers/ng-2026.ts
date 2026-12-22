import { parseRateCsv } from "../../src/fx";

// A CBN NFEM rate table built from "date,rate" rows.
export const nfemTable = (...rows: string[]) =>
  parseRateCsv(["date,rate", ...rows].join("\n"), {
    id: "cbn-nfem-usdngn",
    pair: "NGN per USD",
    source: "CBN NFEM",
    retrieved: "2026-12-13",
  });

// The table with one rate, 6 Mar 2026, shared by the Nigeria 2026 tests.
export const ngNfem = nfemTable("2026-03-06,1500");

export const CIRCULAR =
  "NRS Information Circular 2026/21, Guidelines on the Taxation of Virtual Assets (31 Jul 2026)";

export const nil = { kind: "nil" as const, evidence: "pool had no trades for 30 days" };
