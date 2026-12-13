import Link from "next/link";
import type { ReactNode } from "react";
import { AddWallet } from "../../components/add-wallet";
import { Footer, Header } from "../../components/chrome";
import { MemoLine } from "../../components/memo-line";
import { Outside, Sales, type Show, Summary, WalletGroup } from "../../components/report";
import { SignReport } from "../../components/sign-report";
import { WriteMemo } from "../../components/write-memo";
import { decodeGroup, type LinkGroup } from "../../lib/group-url";
import { historyFromText } from "../../lib/history";
import { loadInput } from "../../lib/load";
import { isTxSignature } from "../../lib/memo";
import { checkMemo } from "../../lib/memo-check";
import { isAddress } from "../../lib/ownership";
import { buildReport, countryFrom, incomeFrom } from "../../lib/report";
import { checkSignature, type SignatureState } from "../../lib/report-check";

export const metadata = { title: "Report · Owo Ledger" };

type Params = Promise<Record<string, string | string[] | undefined>>;

const SHOWS: Show[] = ["all", "found", "unknown"];

/** "13 Dec 2026, 15:20 UTC" */
function timeText(iso: string): string {
  const d = new Date(iso);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const hm = d.toISOString().slice(11, 16);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hm} UTC`;
}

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

function RatesNotice({ cut }: { cut?: { sales: number; lastDay: string; table: string } | null }) {
  if (!cut) return null;
  return (
    <p className="notice">
      {cut.sales === 1 ? "1 sale" : `${cut.sales} sales`} after {cut.lastDay} {cut.sales === 1 ? "is" : "are"}{" "}
      not counted yet: the {cut.table} in this copy of Owo Ledger has no rate for{" "}
      {cut.sales === 1 ? "it" : "them"}.
    </p>
  );
}

function SignatureLine(props: {
  signature: SignatureState;
  base: string;
  main: string;
  mainLabel: string;
  verifyHref: string;
}) {
  const { signature: s, base, main, mainLabel, verifyHref } = props;
  if (s.state === "unsigned")
    return <SignReport main={main} mainLabel={mainLabel} hash={s.hash} base={base} />;
  const text =
    s.state === "match"
      ? `Signed by ${s.signer}. These sales are the ones that were signed.`
      : s.state === "changed"
        ? `${s.signer} signed an earlier version. The sales have changed since it was signed.`
        : `The signature in this link does not belong to ${mainLabel}.`;
  return (
    <p className={s.state === "match" ? "notice signed" : "notice"} style={{ margin: "14px 0 0" }}>
      {text} <Link href={verifyHref}>How anyone can check this</Link>
    </p>
  );
}

const LIVE_ERRORS = {
  "not-configured": {
    title: "Live reports are not switched on here",
    text: "This copy of Owo Ledger has no CoinGecko connection, so it cannot read wallets yet. The sample trader shows how a report reads.",
  },
  limit: {
    title: "Owo Ledger is reading too many wallets right now",
    text: "There is a limit on how many new wallets this copy reads in an hour, for you and for everyone, because each one costs many CoinGecko calls. Your group is saved in this link, so you can open it again later.",
  },
  "too-large": {
    title: "One of these wallets has more history than a report reads",
    text: "A wallet in this group made more trades in a month than one report reads, so the estimate would be incomplete. Remove that wallet, or try the sample trader to see how a report reads.",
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
  const country = countryFrom(p.c);
  const withCountry = (root: string) => (c: "ng" | "uk" | "za") => (c === "ng" ? root : `${root}&c=${c}`);
  const code = country === "GB" ? "uk" : country === "ZA" ? "za" : "ng";
  // Income is in the pack's own currency, so a switch of country starts without it.
  const income = incomeFrom(p.oi);
  const withIncome = (link: string) => (income ? `${link}&oi=${income}` : link);

  if (p.sample === "1") {
    const loaded = await loadInput(p);
    if (!loaded.ok) {
      return (
        <Page>
          <State title="The sample trader did not load">
            <p>Try again in a minute, or add your own wallet.</p>
            <Link className="btn" href="/r">
              Add your wallet
            </Link>
          </State>
        </Page>
      );
    }
    const view = buildReport({ ...loaded.input, country });
    const countryHref = withCountry("/r?sample=1");
    const base = withIncome(countryHref(code));
    const s = loaded.input.sample;
    return (
      <Page>
        <p className="notice">
          Sample trader: two real public Solana wallets that send coins to each other, read here as one
          person. They are not proven to belong to one person; nobody signed for them.{" "}
          {s?.source === "live"
            ? `Read from CoinGecko at ${timeText(s.asOf)}.`
            : s
              ? `Snapshot from ${timeText(s.asOf)}, shown while the live read is not ready.`
              : ""}
        </p>
        <RatesNotice cut={loaded.input.ratesCut} />
        {loaded.input.partialSol?.length ? (
          <p className="notice">
            SOL sent between these wallets was read for the newest 500 transactions only. Token and coin
            trades are read in full.
          </p>
        ) : null}
        <div className="report">
          <WalletGroup view={view} />
          <div>
            <Summary view={view} base={base} countryHref={countryHref} income={income} />
            <Sales view={view} show={show} base={base} />
            <Outside view={view} />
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
              {group ? "Back to the report" : "Try the sample trader first"}
            </Link>
          </p>
        </div>
      </Page>
    );
  }

  const root = `/r?g=${g}`;
  const countryHref = withCountry(root);
  const base = withIncome(countryHref(code));
  const loaded = await loadInput(p);
  if (!loaded.ok) {
    const e =
      LIVE_ERRORS[
        loaded.reason === "limit" || loaded.reason === "not-configured" || loaded.reason === "too-large"
          ? loaded.reason
          : "failed"
      ];
    return (
      <Page>
        <State title={e.title}>
          <p>{e.text}</p>
          {loaded.reason === "not-configured" ? (
            <Link className="btn" href="/r?sample=1">
              Try the sample trader
            </Link>
          ) : (
            <Link className="btn" href={base}>
              Try again
            </Link>
          )}
        </State>
      </Page>
    );
  }
  const view = buildReport({ ...loaded.input, country });
  const signature = checkSignature({ ...loaded.input, country }, p.rh, p.rs);
  const main = view.wallets[0];
  const signedLink =
    typeof p.rh === "string" && typeof p.rs === "string" ? `${base}&rh=${p.rh}&rs=${p.rs}` : base;
  const memo =
    signature.state === "match" || signature.state === "changed"
      ? await checkMemo(p.rm, main?.address ?? "", signature.hash)
      : ({ state: "none" } as const);
  const fullLink = isTxSignature(p.rm) ? `${signedLink}&rm=${p.rm}` : signedLink;
  const verifyHref = `/verify?link=${encodeURIComponent(fullLink)}`;

  const signHref = (address: string) => `${root}&add=${address}`;
  return (
    <Page>
      <div className="report">
        <div>
          <WalletGroup view={view} signHref={signHref} />
          <p style={{ margin: "12px 0 0" }}>
            <Link className="btn ghost small" href={`${root}&add=`}>
              Add a wallet
            </Link>
          </p>
        </div>
        <div>
          {view.found.sales === 0 ? (
            <State title="No sales in this tax year yet">
              <p>
                Owo Ledger read these wallets from {historyFromText()}, where CoinGecko's wallet history
                starts, and found no swaps out of a token in this tax year. Add the wallet you trade from, or
                check the address.
              </p>
            </State>
          ) : (
            <>
              <Summary view={view} base={base} countryHref={countryHref} income={income} />
              <RatesNotice cut={loaded.input.ratesCut} />
              {loaded.input.partialSol?.length ? (
                <p className="notice" style={{ margin: "14px 0 0" }}>
                  {view.wallets
                    .filter((w) => loaded.input.partialSol?.includes(w.address))
                    .map((w) => w.label)
                    .join(" and ")}{" "}
                  made more transactions than one report reads, so SOL sent between your wallets was read for
                  the newest 500 only. Token and coin trades are read in full.
                </p>
              ) : null}
              <SignatureLine
                signature={signature}
                base={base}
                main={main?.address ?? ""}
                mainLabel={main?.label ?? "Main"}
                verifyHref={verifyHref}
              />
              <MemoLine memo={memo} mainLabel={main?.label ?? "Main"} />
              {signature.state === "match" && memo.state === "none" ? (
                <WriteMemo
                  main={main?.address ?? ""}
                  mainLabel={main?.label ?? "Main"}
                  hash={signature.hash}
                  signedLink={signedLink}
                />
              ) : null}
              <Sales view={view} show={show} base={base} />
              <Outside view={view} addHref={signHref} />
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
