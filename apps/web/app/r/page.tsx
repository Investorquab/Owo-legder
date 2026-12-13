import Link from "next/link";
import type { ReactNode } from "react";
import { AddWallet } from "../../components/add-wallet";
import { Footer, Header } from "../../components/chrome";
import { Sales, type Show, Summary, WalletGroup } from "../../components/report";
import { decodeGroup, type LinkGroup, provenGroup } from "../../lib/group-url";
import { LiveUnavailable, liveConfigured, liveEvents } from "../../lib/live";
import { isAddress } from "../../lib/ownership";
import { buildReport } from "../../lib/report";
import { exampleTrader } from "../../lib/sample";

export const metadata = { title: "Report · Owo Ledger" };

type Params = Promise<Record<string, string | string[] | undefined>>;

const SHOWS: Show[] = ["all", "found", "unknown"];

function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <Header current="report" />
      <main className="wrap">{children}</main>
      <Footer />
    </>
  );
}

function State({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card empty" style={{ margin: "32px 0 56px" }}>
      <h1>{title}</h1>
      {children}
    </div>
  );
}

const LIVE_ERRORS = {
  "not-configured": {
    title: "Live reports are not switched on here",
    text: "This copy of Owo Ledger has no CoinGecko connection, so it cannot read wallets yet. The example report shows how one reads.",
  },
  limit: {
    title: "CoinGecko is busy",
    text: "Owo Ledger reached its CoinGecko request limit for the moment. Your group is saved in this link, so you can open it again in a minute.",
  },
  failed: {
    title: "The wallet history did not load",
    text: "CoinGecko or the Solana network did not answer in time. Your group is saved in this link. Try again in a minute.",
  },
} as const;

export default async function ReportPage({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const show = SHOWS.find((s) => s === p.show) ?? "all";
  const g = typeof p.g === "string" ? p.g : undefined;
  const adding = typeof p.add === "string";
  const preset = typeof p.add === "string" && isAddress(p.add) ? p.add : undefined;

  if (p.sample === "1") {
    const view = buildReport({ kind: "example", ...exampleTrader() });
    const base = "/r?sample=1";
    return (
      <Page>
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
      </Page>
    );
  }

  const group: LinkGroup | null = decodeGroup(g);
  if (g && !group) {
    return (
      <Page>
        <State title="This report link is damaged">
          <p>Part of the link is missing or was changed. Ask for the link again, or start a new group.</p>
          <Link className="btn" href="/r">
            Start a new group
          </Link>
        </State>
      </Page>
    );
  }

  if (!group || adding) {
    return (
      <Page>
        <div style={{ padding: "32px 0 56px", maxWidth: 720 }}>
          <AddWallet group={group} presetAddress={preset} />
          <p style={{ marginTop: 16 }}>
            <Link href={group ? `/r?g=${g}` : "/r?sample=1"}>
              {group ? "Back to the report" : "See the example report first"}
            </Link>
          </p>
        </div>
      </Page>
    );
  }

  const wallets = provenGroup(group);
  const base = `/r?g=${g}`;
  if (!liveConfigured()) {
    const e = LIVE_ERRORS["not-configured"];
    return (
      <Page>
        <State title={e.title}>
          <p>{e.text}</p>
          <Link className="btn" href="/r?sample=1">
            See the example report
          </Link>
        </State>
      </Page>
    );
  }

  let view: ReturnType<typeof buildReport>;
  try {
    const events = await liveEvents(wallets.filter((w) => w.proof !== "unproven").map((w) => w.address));
    view = buildReport({ kind: "live", wallets, events });
  } catch (err) {
    const e = LIVE_ERRORS[err instanceof LiveUnavailable ? err.reason : "failed"];
    return (
      <Page>
        <State title={e.title}>
          <p>{e.text}</p>
          <Link className="btn" href={base}>
            Try again
          </Link>
        </State>
      </Page>
    );
  }

  const signHref = (address: string) => `${base}&add=${address}`;
  return (
    <Page>
      <div className="report">
        <div>
          <WalletGroup view={view} signHref={signHref} />
          <p style={{ margin: "12px 0 0" }}>
            <Link className="btn ghost small" href={`${base}&add=`}>
              Add a wallet
            </Link>
          </p>
        </div>
        <div>
          {view.found.sales === 0 ? (
            <State title="No sales in 2026 yet">
              <p>
                Owo Ledger read these wallets and found no swaps out of a token in 2026. Add the wallet you
                trade from, or check the address.
              </p>
            </State>
          ) : (
            <>
              <Summary view={view} base={base} />
              <Sales view={view} show={show} base={base} />
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
