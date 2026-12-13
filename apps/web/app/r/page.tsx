import Link from "next/link";
import { Footer, Header } from "../../components/chrome";
import { Sales, type Show, Summary, WalletGroup } from "../../components/report";
import { buildReport } from "../../lib/report";
import { exampleTrader } from "../../lib/sample";

export const metadata = { title: "Report · Owo Ledger" };

type Params = Promise<Record<string, string | string[] | undefined>>;

const SHOWS: Show[] = ["all", "found", "unknown"];

export default async function ReportPage({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const show = SHOWS.find((s) => s === p.show) ?? "all";

  if (p.sample !== "1") {
    return (
      <>
        <Header current="report" />
        <main className="wrap" style={{ padding: "32px 20px 56px" }}>
          <div className="card empty">
            <h1>Add your first wallet</h1>
            <p>
              Reports from your own wallets open here once wallet signing is switched on. Until then, the
              example report shows how a group of wallets reads as one person.
            </p>
            <Link className="btn" href="/r?sample=1">
              See the example report
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const view = buildReport({ kind: "example", ...exampleTrader() });
  const base = "/r?sample=1";
  return (
    <>
      <Header current="report" />
      <main className="wrap">
        <p className="notice">
          Example data. The wallets, the KOLA, MOTH and FERN tokens and every trade here are made up to show
          how a report reads. The figures are worked out by the same engine your wallets will use.
        </p>
        <div className="report">
          <WalletGroup view={view} />
          <div>
            <Summary view={view} base={base} />
            <Sales view={view} show={show} base={base} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
