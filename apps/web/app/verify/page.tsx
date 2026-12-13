import Link from "next/link";
import { Footer, Header } from "../../components/chrome";
import { MemoLine } from "../../components/memo-line";
import { loadInput } from "../../lib/load";
import type { MemoState } from "../../lib/memo";
import { checkMemo } from "../../lib/memo-check";
import { countryFrom } from "../../lib/report";
import { checkSignature, walletProofLines } from "../../lib/report-check";

export const metadata = { title: "Verify a report · Owo Ledger" };

type Params = Promise<Record<string, string | string[] | undefined>>;

/** Reads the report parameters out of a pasted Owo Ledger link. Nothing is fetched from the link. */
function paramsOf(link: string): Record<string, string> | null {
  const q = link.indexOf("?");
  if (q < 0) return null;
  const sp = new URLSearchParams(link.slice(q + 1).split("#")[0]);
  const out: Record<string, string> = {};
  for (const k of ["g", "sample", "rh", "rs", "c", "rm"]) {
    const v = sp.get(k);
    if (v !== null) out[k] = v;
  }
  return out.g || out.sample ? out : null;
}

export default async function Verify({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const link = typeof p.link === "string" ? p.link.trim().slice(0, 5000) : "";
  let result: { title: string; text: string; ok: boolean } | null = null;
  let memo: MemoState = { state: "none" };
  let mainLabel = "Main";
  let proofs: string[] = [];

  if (link) {
    const params = paramsOf(link);
    const loaded = params ? await loadInput(params) : null;
    if (!params || !loaded) {
      result = {
        ok: false,
        title: "That is not an Owo Ledger report link",
        text: "Paste the whole link to a report.",
      };
    } else if (!loaded.ok) {
      result = {
        ok: false,
        title: "The report could not be read just now",
        text: "The wallet history did not load, so nothing was checked. Try again in a minute.",
      };
    } else {
      const s = checkSignature({ ...loaded.input, country: countryFrom(params.c) }, params.rh, params.rs);
      const main = loaded.input.wallets[0];
      if (s.state === "match" || s.state === "changed") proofs = walletProofLines(loaded.input.wallets);
      mainLabel = main?.label ?? mainLabel;
      if (main && (s.state === "match" || s.state === "changed"))
        memo = await checkMemo(params.rm, main.address, s.hash);
      const who = main ? `${main.label} (${main.address})` : "the main wallet";
      result =
        s.state === "match"
          ? {
              ok: true,
              title: "Signature checks out",
              text: `${who} signed this report, and the sales read today give the same fingerprint: ${s.hash}.`,
            }
          : s.state === "changed"
            ? {
                ok: false,
                title: "Signed, but the report has changed",
                text: `${who} signed fingerprint ${s.signedHash}. The sales read today give ${s.hash}, so something changed after signing.`,
              }
            : s.state === "invalid"
              ? { ok: false, title: "The signature does not match", text: `It was not made by ${who}.` }
              : {
                  ok: false,
                  title: "This report is not signed",
                  text: "The link has no report signature in it.",
                };
    }
  }

  return (
    <>
      <Header current="verify" />
      <main className="wrap" style={{ padding: "32px 20px 56px", maxWidth: 820 }}>
        <h1 className="headline" style={{ fontSize: 36 }}>
          Check a signed report
        </h1>
        <p className="lede">
          Paste a report link. Owo Ledger reads the same wallets again, works out the report's fingerprint and
          checks it against the signature from the main wallet. If the link names a Solana transaction, it
          reads that too.
        </p>
        <form className="paste" action="/verify" method="get">
          <input name="link" aria-label="Report link" placeholder="Report link" defaultValue={link} />
          <button className="btn" type="submit">
            Check
          </button>
        </form>
        {result ? (
          <div className={`card empty${result.ok ? " signed" : ""}`} style={{ marginTop: 20 }} role="status">
            <h2 style={{ marginTop: 0 }}>{result.title}</h2>
            <p style={{ overflowWrap: "anywhere" }}>{result.text}</p>
            {proofs.length > 0 ? (
              <>
                <p style={{ marginBottom: 4 }}>Wallets in this report:</p>
                <ul style={{ marginTop: 0, overflowWrap: "anywhere" }}>
                  {proofs.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            ) : null}
            <MemoLine memo={memo} mainLabel={mainLabel} />
          </div>
        ) : null}
        <p style={{ marginTop: 24 }}>
          <Link href="/method">How the report is worked out</Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
