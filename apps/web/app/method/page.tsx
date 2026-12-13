import { cbnNfem, hmrcUsdMonthly, ng2026, type PackMeta, uk2026, za2027 } from "@owo/core";
import { Footer, Header } from "../../components/chrome";
import { day } from "../../lib/format";

export const metadata = { title: "Method · Owo Ledger" };

function Rules({ pack }: { pack: PackMeta }) {
  return (
    <ul className="rules">
      {pack.rules.map((r) => (
        <li key={r.id} id={r.id}>
          {r.text}
          <span className="src">
            {r.url ? (
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.source}
              </a>
            ) : (
              r.source
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function month(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function Method() {
  const gbp = hmrcUsdMonthly();
  const rates = cbnNfem();
  const first = rates.rows[0]?.date ?? "";
  const last = rates.rows.at(-1)?.date ?? "";
  return (
    <>
      <Header current="method" />
      <main className="wrap" style={{ padding: "32px 20px 56px", maxWidth: 820 }}>
        <h1 className="headline" style={{ fontSize: 36 }}>
          How the estimate is worked out
        </h1>
        <p className="lede">
          A report reads under one of three sets of rules: {ng2026.name}, {uk2026.name} or {za2027.name}. Each
          rule below is applied to every sale, and each sale in a report links back here.
        </p>

        <section className="section">
          <h2>{ng2026.name}, 1 Jan to 31 Dec 2026</h2>
          <Rules pack={ng2026} />
        </section>

        <section className="section">
          <h2>{uk2026.name}, 6 Apr 2026 to 5 Apr 2027</h2>
          <Rules pack={uk2026} />
        </section>

        <section className="section">
          <h2>{za2027.name}, 1 Mar 2026 to 28 Feb 2027</h2>
          <Rules pack={za2027} />
          <p>
            A report shows the tax both ways: as trading income and as a capital gain. SARS decides which by
            how often and how you trade; its draft guide of 1 July 2026 says frequent Solana trading often
            counts as income. The draft may change when SARS finalises it.
          </p>
        </section>

        <section className="section">
          <h2>Your wallets as one person</h2>
          <p>
            A wallet counts as yours only when you sign a short message with it, or mark it as yours with a
            visible label. Coins moved between those wallets are not sales, and the cost you paid travels with
            them. Under the Nigeria rules first in first out runs across all your wallets together; under the
            UK rules each token is one pool across all of them. Coins that arrive from a wallet outside the
            group have no known cost, so their sales are counted at zero cost until you add that wallet.
          </p>
        </section>

        <section className="section">
          <h2>Prices and rates</h2>
          <p>
            Dollar prices come from CoinGecko onchain data: the price on the trade itself, or the close of the
            pool's one-minute candle when the trade has none. A token with no active market is valued at nil,
            and the empty candles are kept as the evidence.
          </p>
          <p>
            Naira rates are the CBN NFEM official rate, read from the Central Bank of Nigeria's exchange rate
            page on {day(rates.retrieved)}. The table holds {rates.rows.length} business days from{" "}
            {day(first)} to {day(last)}. A sale on a weekend or holiday uses the last business day before it.
          </p>
          <p>
            Pound rates are HMRC's monthly exchange rates, read on {day(gbp.retrieved)}: one dollar rate per
            month from {month(gbp.rows[0]?.date ?? "")} to {month(gbp.rows.at(-1)?.date ?? "")}. Every dollar
            value in a month is converted at that month's rate. The UK date of a trade is its date in London,
            summer time included.
          </p>
        </section>

        <section className="section">
          <h2>Sources</h2>
          <ul>
            {[...ng2026.sources, ...uk2026.sources].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
