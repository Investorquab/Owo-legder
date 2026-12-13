import Link from "next/link";
import { Footer, Header } from "../components/chrome";
import { buildReport } from "../lib/report";
import { snapshotRead } from "../lib/sample-trader";

const snapshotDay = () => {
  const d = new Date(snapshotRead().sample.asOf);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

export default function Landing() {
  const sample = buildReport({ kind: "sample", ...snapshotRead() });
  const f = sample.found;
  return (
    <>
      <Header />
      <main className="wrap">
        <section className="hero">
          <div>
            <h1>Your wallets are one person. Your tax should be too.</h1>
            <p>
              Owo Ledger reads all your Solana wallets as one person, so coins you move from your main wallet
              to a trading bot keep what you paid for them. Then it works out your tax estimate for Nigeria
              2026 or the UK 2026 to 2027.
            </p>
            <div className="ctas">
              <Link className="btn" href="/r?sample=1">
                Try a sample trader
              </Link>
              <Link className="btn ghost" href="/r">
                Add your wallet
              </Link>
            </div>
          </div>
          <Link className="card stat" href="/r?sample=1&show=found#sales" style={{ padding: 24 }}>
            <p className="k">Sample trader: two public wallets that send coins to each other</p>
            <p className="v num" style={{ fontSize: 40 }}>
              <span className="was">{f.before}</span>
              {f.after}
            </p>
            <p className="note">
              Sales at unknown cost, reading one wallet at a time and then both as one person. {f.found} sales
              found their cost in the other wallet. Real trades, snapshot of {snapshotDay()}.
            </p>
          </Link>
        </section>

        <ol className="steps">
          <li className="card">
            <span className="n">1</span>
            <h3>Add your wallets</h3>
            <p>Paste a Solana address or connect a wallet. Add the bot wallet and the old one too.</p>
          </li>
          <li className="card">
            <span className="n">2</span>
            <h3>Sign to show they are yours</h3>
            <p>
              One free signature per wallet, no transaction. A wallet you neither sign nor mark as yours
              counts as someone else's.
            </p>
          </li>
          <li className="card">
            <span className="n">3</span>
            <h3>Read the estimate</h3>
            <p>Every sale with its price, its cost, the naira rate of the day and the rule behind it.</p>
          </li>
        </ol>

        <section className="section">
          <h2>What it checks</h2>
          <ul>
            <li>
              Each swap priced at its minute from CoinGecko onchain data, or from its pool's minute candle.
            </li>
            <li>The dollar gain turned into naira at the CBN NFEM rate of the sale day.</li>
            <li>
              The rule behind every row, from NRS Information Circular 2026/21 and the Nigeria Tax Act 2025.
            </li>
          </ul>
        </section>

        <section className="section">
          <h2>Limits</h2>
          <p>
            This is an estimate, not tax advice. It covers Solana wallets, the Nigeria 2026 rules and the UK
            rules for 2026 to 2027. UK crypto income is listed but not taxed, and the UK estimate assumes your
            whole basic rate band is free.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
