import Link from "next/link";
import { CoinGeckoCredit, Footer, Header } from "../../../components/chrome";
import { CopyLink } from "../../../components/copy-link";
import { PrintButton } from "../../../components/print-button";
import { loadInput } from "../../../lib/load";
import { countryFrom } from "../../../lib/report";
import { buildSummary } from "../../../lib/summary";

export const metadata = { title: "Tax summary · Owo Ledger" };

type Params = Promise<Record<string, string | string[] | undefined>>;

export default async function SummaryPage({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const country = countryFrom(p.c);
  const back = `/r?${new URLSearchParams(
    Object.entries(p).filter((e): e is [string, string] => typeof e[1] === "string"),
  ).toString()}`;
  const loaded = await loadInput(p);
  return (
    <>
      <Header current="report" />
      <main className="wrap summary-page" style={{ padding: "32px 20px 56px", maxWidth: 760 }}>
        {!loaded.ok ? (
          <div className="card empty">
            <h1>The summary could not be made</h1>
            <p>The report behind this link did not load. Open the report and try again.</p>
            <Link className="btn" href="/r?sample=1">
              Try the sample trader
            </Link>
          </div>
        ) : (
          (() => {
            const s = buildSummary({ ...loaded.input, country });
            return (
              <>
                <p className="where no-print">
                  <Link href={back}>Back to the report</Link>
                </p>
                <h1 className="headline" style={{ fontSize: 32 }}>
                  {s.title}
                </h1>
                <p className="lede">
                  {s.period}
                  {loaded.input.kind === "sample"
                    ? ". Sample trader: two public wallets linked by transfers, not proven to be one person."
                    : "."}
                  {loaded.input.ratesCut
                    ? ` Sales after ${loaded.input.ratesCut.lastDay} are not counted yet: the ${loaded.input.ratesCut.table} here has no rate for them.`
                    : ""}
                </p>
                <div className="ctas no-print" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <PrintButton />
                  <CopyLink path={back} />
                </div>
                <section className="section">
                  <h2>Wallets read as one person</h2>
                  <ul className="sum-wallets">
                    {s.wallets.map((w) => (
                      <li key={w.address}>
                        <b>{w.label}</b> <span className="num addr">{w.address}</span> <span>{w.proof}</span>
                      </li>
                    ))}
                  </ul>
                </section>
                {s.sections.map((sec) => (
                  <section key={sec.title} className="section">
                    <h2>{sec.title}</h2>
                    <dl className="sum-lines">
                      {sec.lines.map((l) => (
                        <div key={l.label} className={l.strong ? "strong" : undefined}>
                          <dt>{l.label}</dt>
                          <dd className="num">{l.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
                <CoinGeckoCredit />
                <section className="section">
                  <h2>How it was worked out</h2>
                  <ul>
                    {s.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                    <li>Rates: {s.rateSource}.</li>
                    <li>
                      An estimate, not tax advice. Every sale with its price, cost, rate and rule is in the
                      sales CSV from the report.
                    </li>
                  </ul>
                </section>
              </>
            );
          })()
        )}
      </main>
      <Footer />
    </>
  );
}
