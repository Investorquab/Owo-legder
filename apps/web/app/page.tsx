import Link from "next/link";
import { CoinGeckoCredit, Footer, Header } from "../components/chrome";
import { landingProof } from "../lib/landing-proof";
import { buildReport } from "../lib/report";
import { snapshotRead } from "../lib/sample-trader";

const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export default function Landing() {
  const sample = buildReport({ kind: "sample", ...snapshotRead() });
  const f = sample.found;
  const proof = landingProof();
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
              2026, the UK 2026 to 2027 or South Africa 2026 to 2027.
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
              found their cost in the other wallet. Real trades, snapshot of {dayOf(proof.asOf)}.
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

        <section className="band" aria-labelledby="why-title">
          <div className="band-text">
            <h2 id="why-title">One person, many wallets</h2>
            <p>
              Most Solana traders buy in a main wallet and sell from a trading bot. A tool that reads one
              wallet at a time sees the bot sell coins it never bought, so it counts the whole sale price as
              gain. The law looks at the person, not the wallet: moving coins between your own wallets is not
              a sale in Nigeria (NRS circular 7.2.2), and HMRC pools every unit you hold in the UK.
            </p>
            <p>
              Owo Ledger reads all your wallets as one person, so coins you move keep what you paid for them.
            </p>
          </div>
          <div className="card statement">
            <p className="statement-title">
              Sample trader, Nigeria 2026 <span>real trades, snapshot of {dayOf(proof.asOf)}</span>
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col" />
                  <th scope="col">One wallet at a time</th>
                  <th scope="col">As one person</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Sales at unknown cost</th>
                  <td className="num">
                    {proof.before} of {proof.sales}
                  </td>
                  <td className="num strong">
                    {proof.after} of {proof.sales}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Gain in dollars</th>
                  <td className="num">{proof.gainBefore}</td>
                  <td className="num strong">{proof.gainAfter}</td>
                </tr>
                <tr>
                  <th scope="row">Tax estimate</th>
                  <td className="num">{proof.taxBefore}</td>
                  <td className="num strong">{proof.taxAfter}</td>
                </tr>
              </tbody>
            </table>
            <Link className="btn ghost small" href="/r?sample=1&show=found#sales">
              See the {proof.found} sales that found their cost
            </Link>
            <CoinGeckoCredit />
          </div>
        </section>

        <section className="section" aria-labelledby="who-title">
          <h2 id="who-title">Who it is for</h2>
          <ul className="cards-3">
            <li className="card">
              <h3>Traders in Nigeria</h3>
              <p>
                Since 2026 every swap is a disposal under the Nigeria Tax Act 2025, and DEX trades are
                self-assessed. Owo works out the gain in dollars, turns it into naira at the CBN rate of each
                sale day and places it in your income band.
              </p>
            </li>
            <li className="card">
              <h3>Traders in the UK</h3>
              <p>
                Same day, 30 day and pool rules across every wallet you hold, the £3,000 allowance and the 18%
                and 24% rates for 2026 to 2027, ready before the 31 January deadline.
              </p>
            </li>
            <li className="card">
              <h3>Their accountants</h3>
              <p>
                One link holds the wallets, the signatures and the figures. Open it, download the sales list
                or print the one-page summary; nothing to install and no account.
              </p>
            </li>
          </ul>
        </section>

        <section className="section" aria-labelledby="countries-title">
          <h2 id="countries-title">Countries</h2>
          <ul className="cards-2">
            <li className="card country-card">
              <h3>Nigeria 2026</h3>
              <ul>
                <li>Every swap is a sale; moves between your wallets are not</li>
                <li>First in first out, in dollars</li>
                <li>CBN NFEM rate of the sale day</li>
                <li>Income bands from 0% to 25%</li>
                <li>Tokens with no market at nil</li>
              </ul>
            </li>
            <li className="card country-card">
              <h3>UK 2026 to 2027</h3>
              <ul>
                <li>Same day, then 30 days, then the pool</li>
                <li>One pool per token across every wallet</li>
                <li>HMRC monthly exchange rates</li>
                <li>£3,000 allowance, 18% and 24%</li>
                <li>Each rule linked to the HMRC manual</li>
              </ul>
            </li>
            <li className="card country-card">
              <h3>South Africa 2026 to 2027</h3>
              <ul>
                <li>Every swap is a barter, so a disposal</li>
                <li>First in first out, as SARS requires for crypto</li>
                <li>Read both ways: trading income and capital gain</li>
                <li>R50,000 exclusion and 40% inclusion</li>
                <li>Brackets from 18% to 45%, each rule linked to SARS</li>
              </ul>
            </li>
            <li className="card country-card next">
              <h3>Next</h3>
              <p>
                Each country is one rules file on the same engine, checked against its tax authority's own
                pages and examples. Kenya and Ghana are next.
              </p>
            </li>
          </ul>
        </section>

        <section className="section" aria-labelledby="checks-title">
          <h2 id="checks-title">How every number is made</h2>
          <ul className="cards-2">
            <li className="card">
              <h3>Prices from CoinGecko, to the minute</h3>
              <p>
                Each swap carries its price from CoinGecko's onchain data. A token with no price is priced
                from its pool's one-minute candle; one with no market at all is valued at nil, with the empty
                pool shown as evidence.
              </p>
            </li>
            <li className="card">
              <h3>Prices checked against the market</h3>
              <p>
                A sample of trades in every report is checked against its pool's one-minute candle. On the
                sample trader, {proof.checks.inside} of {proof.checks.total} sit inside it.
              </p>
            </li>
            <li className="card">
              <h3>Official exchange rates</h3>
              <p>
                Naira at the Central Bank of Nigeria's NFEM rate of each sale day, pounds at HMRC's monthly
                rate. Every row says which rate it used.
              </p>
            </li>
            <li className="card">
              <h3>The rule behind every row</h3>
              <p>
                Open any sale to see its price, cost, rate and the rules that produced it, each linked to the{" "}
                <Link href="/method">method page</Link> and its source.
              </p>
            </li>
          </ul>
        </section>

        <section className="section" aria-labelledby="trust-title">
          <h2 id="trust-title">Your wallets stay yours</h2>
          <ul className="cards-2">
            <li className="card">
              <h3>Read only, no keys</h3>
              <p>
                Owo reads public chain data. It never asks for a seed phrase or a private key, holds no money
                and files nothing.
              </p>
            </li>
            <li className="card">
              <h3>A free signature proves a wallet is yours</h3>
              <p>
                Signing a short message costs nothing and sends no transaction. A wallet nobody signs for
                counts as someone else's, so a stranger's wallet cannot lower your tax.
              </p>
            </li>
            <li className="card">
              <h3>No account, nothing stored</h3>
              <p>Your group lives in the link you hold. There is no login and no database of your wallets.</p>
            </li>
            <li className="card">
              <h3>A report anyone can check</h3>
              <p>
                Sign the finished report with your main wallet and, if you like, write its fingerprint on
                Solana from your own wallet. <Link href="/verify">Verify</Link> rechecks both.
              </p>
            </li>
          </ul>
        </section>

        <section className="section" aria-labelledby="limits-title">
          <h2 id="limits-title">Limits</h2>
          <ul className="limits">
            <li>An estimate, not tax advice and not a filing.</li>
            <li>Solana wallets only. Exchanges and other chains are not read yet.</li>
            <li>
              CoinGecko's wallet history starts around March 2026; anything bought before then shows as
              unknown cost and is never counted as found.
            </li>
            <li>
              UK crypto income is listed but not taxed, and losses from earlier years are not entered yet.
            </li>
            <li>
              South Africa uses SARS's latest published average dollar rate until the 2027 average is out, and
              its crypto guide is still a draft.
            </li>
          </ul>
        </section>

        <section className="close" aria-labelledby="close-title">
          <h2 id="close-title">See your wallets as one person</h2>
          <div className="ctas">
            <Link className="btn" href="/r?sample=1">
              Try a sample trader
            </Link>
            <Link className="btn ghost" href="/r">
              Add your wallet
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
