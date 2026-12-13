import { cbnNfem, ng2026 } from "@owo/core";
import { Footer, Header } from "../../components/chrome";
import { day } from "../../lib/format";

export const metadata = { title: "Method · Owo Ledger" };

export default function Method() {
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
          {ng2026.name}. Each rule below is applied to every sale, and each sale in a report links back here.
        </p>

        <section className="section">
          <h2>Rules</h2>
          <ul className="rules">
            {ng2026.rules.map((r) => (
              <li key={r.id} id={r.id}>
                {r.text}
                <span className="src">{r.source}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section">
          <h2>Your wallets as one person</h2>
          <p>
            A wallet counts as yours only when you sign a short message with it, or mark it as yours with a
            visible label. Coins moved between those wallets are not sales, and the cost you paid travels with
            them. First in first out runs across all your wallets together. Coins that arrive from a wallet
            outside the group have no known cost, so their sales are counted at zero cost until you add that
            wallet.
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
        </section>

        <section className="section">
          <h2>Sources</h2>
          <ul>
            {ng2026.sources.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
