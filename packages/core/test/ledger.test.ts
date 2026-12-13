import { describe, expect, it } from "vitest";
import { FifoBook, pairMoves, readLedger, readSingle } from "../src/ledger";
import { D } from "../src/money";
import type { GroupWallet } from "../src/types";
import { BONK, BOT, DEAD, leg, MAIN, move, opening, STRANGER, swap, t, USDC } from "./build";

const signed = (address: string, label = address): GroupWallet => ({ address, label, proof: "signed" });

describe("FIFO across one person's lots", () => {
  it("takes the oldest lot first and splits a lot by quantity", () => {
    // Buy 10 BONK for $100, then 10 for $200, then sell 15 for $450.
    // FIFO cost: 10 at $10 = $100, plus 5 at $20 = $100, so $200; gain $250.
    const events = [
      swap(MAIN, "2026-02-01T10:00:00Z", leg(USDC, "100", "100"), leg(BONK, "10", "100")),
      swap(MAIN, "2026-03-01T10:00:00Z", leg(USDC, "200", "200"), leg(BONK, "10", "200")),
      swap(MAIN, "2026-04-01T10:00:00Z", leg(BONK, "15", "450"), leg(USDC, "450", "450")),
    ];
    const r = readLedger({ wallets: [signed(MAIN)], events, opening: [opening(MAIN, USDC, "300", "300")] });
    const sale = r.disposals.find((d) => d.mint === BONK);
    expect(sale?.costUsd.toString()).toBe("200");
    expect(sale?.gainUsd?.toString()).toBe("250");
    expect(sale?.costStatus).toBe("known");
    expect(sale?.slices.map((s) => s.qty.toString())).toEqual(["10", "5"]);
    // 5 BONK remain at $100.
    const left = r.lotsLeft.find((l) => l.mint === BONK);
    expect(left?.qty.toString()).toBe("5");
    expect(left?.costUsd?.toString()).toBe("100");
  });

  it("treats a stablecoin spent at par as a sale with no gain", () => {
    const r = readLedger({
      wallets: [signed(MAIN)],
      events: [swap(MAIN, "2026-02-01T10:00:00Z", leg(USDC, "100", "100"), leg(BONK, "10", "100"))],
      opening: [opening(MAIN, USDC, "100", "100")],
    });
    expect(r.disposals[0]?.mint).toBe(USDC);
    expect(r.disposals[0]?.gainUsd?.toString()).toBe("0");
  });

  it("reports the part of a sale with no purchase as unknown cost, counted at zero", () => {
    const r = readLedger({
      wallets: [signed(MAIN)],
      events: [
        swap(MAIN, "2026-02-01T10:00:00Z", leg(USDC, "40", "40"), leg(BONK, "4", "40")),
        swap(MAIN, "2026-03-01T10:00:00Z", leg(BONK, "10", "200"), leg(USDC, "200", "200")),
      ],
      opening: [opening(MAIN, USDC, "40", "40")],
    });
    const sale = r.disposals.find((d) => d.mint === BONK);
    expect(sale?.costStatus).toBe("partial");
    expect(sale?.unknownQty.toString()).toBe("6");
    expect(sale?.costUsd.toString()).toBe("40");
    expect(sale?.gainUsd?.toString()).toBe("160");
  });

  it("returns a shortfall slice when the book is empty", () => {
    const book = new FifoBook();
    const slices = book.take(BONK, D("3"));
    expect(slices).toHaveLength(1);
    expect(slices[0]?.costUsd).toBeNull();
    expect(slices[0]?.origin).toBe("none");
  });
});

describe("wallet groups", () => {
  // Bought in the main wallet, moved to the bot wallet, sold there.
  const events = [
    swap(MAIN, "2026-05-01T09:00:00Z", leg(USDC, "100", "100"), leg(BONK, "1000", "100")),
    ...move(MAIN, BOT, "2026-05-01T09:05:00Z", leg(BONK, "1000", "100")),
    swap(BOT, "2026-05-02T12:00:00Z", leg(BONK, "1000", "150"), leg(USDC, "150", "150")),
  ];
  const open = [opening(MAIN, USDC, "100", "100")];

  it("keeps the purchase cost when a coin moves between your own wallets", () => {
    const r = readLedger({ wallets: [signed(MAIN), signed(BOT)], events, opening: open });
    const sale = r.disposals.find((d) => d.mint === BONK);
    expect(sale?.wallet).toBe(BOT);
    expect(sale?.costStatus).toBe("known");
    expect(sale?.costUsd.toString()).toBe("100");
    expect(sale?.gainUsd?.toString()).toBe("50");
    expect(sale?.costFromOtherWallet).toBe(true);
    expect(r.moves).toHaveLength(1);
    expect(r.moves[0]?.paired).toBe(true);
    expect(r.outflows).toHaveLength(0);
  });

  it("reads the bot wallet alone the way a single-wallet tool does: unknown cost, whole proceeds as gain", () => {
    const r = readSingle(BOT, events, open);
    const sale = r.disposals.find((d) => d.mint === BONK);
    expect(sale?.costStatus).toBe("unknown");
    expect(sale?.gainUsd?.toString()).toBe("150");
    expect(r.received).toHaveLength(1);
  });

  it("reads the main wallet alone: the move looks like coins sent to someone else", () => {
    const r = readSingle(MAIN, events, open);
    expect(r.outflows).toHaveLength(1);
    expect(r.outflows[0]?.counterparty).toBe(BOT);
  });

  it("counts an unproven wallet as someone else's", () => {
    const r = readLedger({
      wallets: [signed(MAIN), { address: BOT, label: "Bot", proof: "unproven" }],
      events,
      opening: open,
    });
    expect(r.disposals.filter((d) => d.mint === BONK)).toHaveLength(0);
    expect(r.outflows[0]?.counterparty).toBe(BOT);
  });

  it("accepts a wallet marked as mine like a signed one", () => {
    const r = readLedger({
      wallets: [signed(MAIN), { address: BOT, label: "Bot", proof: "marked" }],
      events,
      opening: open,
    });
    expect(r.disposals.find((d) => d.mint === BONK)?.costStatus).toBe("known");
  });

  it("uses the oldest lot of the person, whichever wallet holds it", () => {
    // Main buys at $1 each, bot buys later at $2 each, bot sells 10: FIFO picks main's lot.
    const ev = [
      swap(MAIN, "2026-01-10T00:00:00Z", leg(USDC, "10", "10"), leg(BONK, "10", "10")),
      swap(BOT, "2026-01-20T00:00:00Z", leg(USDC, "20", "20"), leg(BONK, "10", "20")),
      swap(BOT, "2026-01-30T00:00:00Z", leg(BONK, "10", "30"), leg(USDC, "30", "30")),
    ];
    const r = readLedger({
      wallets: [signed(MAIN), signed(BOT)],
      events: ev,
      opening: [opening(MAIN, USDC, "10", "10"), opening(BOT, USDC, "20", "20")],
    });
    const sale = r.disposals.find((d) => d.mint === BONK);
    expect(sale?.costUsd.toString()).toBe("10");
    expect(sale?.slices[0]?.wallet).toBe(MAIN);
  });

  it("lists coins received from outside the group at unknown cost", () => {
    const ev = [
      {
        kind: "transfer" as const,
        id: "x:in",
        sig: "x",
        wallet: MAIN,
        time: t("2026-01-05T00:00:00Z"),
        direction: "in" as const,
        counterparty: STRANGER,
        leg: leg(BONK, "5", "5"),
      },
      swap(MAIN, "2026-01-06T00:00:00Z", leg(BONK, "5", "6"), leg(USDC, "6", "6")),
    ];
    const r = readLedger({ wallets: [signed(MAIN)], events: ev });
    expect(r.received).toHaveLength(1);
    expect(r.disposals[0]?.costStatus).toBe("unknown");
  });
});

describe("prices", () => {
  it("prices a sold token with no market from what was received", () => {
    const r = readLedger({
      wallets: [signed(MAIN)],
      events: [
        swap(
          MAIN,
          "2026-02-01T00:00:00Z",
          leg(DEAD, "1000000", null, { kind: "missing" }),
          leg(USDC, "3", "3", { kind: "candle", pool: "P", minute: 1 }),
        ),
      ],
    });
    expect(r.disposals[0]?.proceedsUsd?.toString()).toBe("3");
    expect(r.disposals[0]?.price.kind).toBe("candle");
  });

  it("values a nil token at zero (9.6(6))", () => {
    const nil = { kind: "nil" as const, evidence: "pool had no trades for 30 days" };
    const r = readLedger({
      wallets: [signed(MAIN)],
      events: [swap(MAIN, "2026-02-01T00:00:00Z", leg(DEAD, "5", "0", nil), leg(BONK, "1", "0", nil))],
    });
    expect(r.disposals[0]?.proceedsUsd?.toString()).toBe("0");
    expect(r.disposals[0]?.price.kind).toBe("nil");
  });

  it("marks a swap with no price on either leg as unpriced", () => {
    const r = readLedger({
      wallets: [signed(MAIN)],
      events: [swap(MAIN, "2026-02-01T00:00:00Z", leg(DEAD, "5", null), leg(BONK, "1", null))],
    });
    expect(r.disposals[0]?.gainUsd).toBeNull();
    expect(r.lotsLeft[0]?.costUsd).toBeNull();
  });

  it("adds the network fee to the cost of what was bought", () => {
    const e = swap(MAIN, "2026-02-01T00:00:00Z", leg(USDC, "10", "10"), leg(BONK, "10", "10"));
    e.feeUsd = D("0.01");
    const r = readLedger({
      wallets: [signed(MAIN)],
      events: [e],
      opening: [opening(MAIN, USDC, "10", "10")],
    });
    expect(r.lotsLeft.find((l) => l.mint === BONK)?.costUsd?.toString()).toBe("10.01");
  });
});

describe("pairing moves", () => {
  it("pairs by signature first, then by amount within the time window", () => {
    const [out, inn] = move(MAIN, BOT, "2026-01-01T00:00:00Z", leg(BONK, "7", "7"));
    if (!out || !inn) throw new Error("builder");
    const late = { ...inn, id: "other:in", sig: "other", time: inn.time + 120 };
    expect(pairMoves([out, late])[0]?.paired).toBe(true);
    const tooLate = { ...late, time: inn.time + 3600 };
    const m = pairMoves([out, tooLate]);
    expect(m).toHaveLength(2);
    expect(m.every((x) => !x.paired)).toBe(true);
  });
});
