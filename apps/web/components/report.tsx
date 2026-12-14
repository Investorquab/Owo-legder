import Link from "next/link";
import type { ReportView, RowView, WalletView } from "../lib/report";
import { CoinGeckoCredit } from "./chrome";
import { Count } from "./count";

const PROOF_TEXT: Record<WalletView["proof"], string> = {
  signed: "Signed, proven yours",
  marked: "Marked as yours, not signed",
  unproven: "Not proven yours, counted as someone else's",
};

export function WalletGroup({
  view,
  signHref,
}: {
  view: ReportView;
  signHref?: (address: string) => string;
}) {
  const { wallets, suggestions } = view;
  const proven = wallets.filter((w) => w.proof !== "unproven");
  return (
    <section className="card group" aria-labelledby="group-title">
      <h2 id="group-title">Wallet group</h2>
      <p className="sub">
        {proven.length} of {wallets.length} wallets read as one person
      </p>
      <ol className="wallets">
        {wallets.map((w, i) => {
          const next = wallets[i + 1];
          const joined = next && w.proof !== "unproven" && next.proof !== "unproven";
          return (
            <li key={w.address} className={`wallet ${w.proof}`}>
              <span className="node" aria-hidden="true">
                {next ? <span className={joined ? "stitch" : "stitch loose"} /> : null}
              </span>
              <span className="who">
                <span className="name">{w.label}</span>{" "}
                <span className="addr num" title={w.address}>
                  {w.short}
                </span>
                <span className="state" style={{ display: "block" }}>
                  {view.kind === "sample" && w.proof === "marked"
                    ? "Public wallet, read as one person"
                    : PROOF_TEXT[w.proof]}
                </span>
              </span>
              <span className="side num">
                {w.proof === "unproven" ? "Not read" : `${w.sales} ${w.sales === 1 ? "sale" : "sales"}`}
                {signHref && w.proof !== "signed" ? (
                  <Link className="btn ghost small" href={signHref(w.address)} style={{ marginTop: 6 }}>
                    Sign
                  </Link>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      {suggestions[0] ? (
        <p className="hint">
          {suggestionText(suggestions[0])} Is it yours? Adding it can give those coins their cost.{" "}
          {signHref ? <Link href={signHref(suggestions[0].address)}>Add it</Link> : null}
        </p>
      ) : null}
    </section>
  );
}

function times(n: number) {
  return n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
}

function suggestionText(s: { short: string; sent: number; received: number }) {
  if (s.sent > 0 && s.received > 0)
    return `This group sent coins to ${s.short} ${times(s.sent)} and got coins from it ${times(s.received)}.`;
  if (s.sent > 0) return `This group sent coins to ${s.short} ${times(s.sent)}.`;
  return `${s.short} sent coins to this group ${times(s.received)}.`;
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** The query of a report link as hidden fields, minus the ones the form sets or resets. */
function hiddenFields(base: string) {
  const q = new URLSearchParams(base.split("?")[1] ?? "");
  return [...q.entries()]
    .filter(([k]) => k !== "oi" && k !== "show" && k !== "rh" && k !== "rs" && k !== "rm")
    .map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
}

function IncomeForm({ view, base, income }: { view: ReportView; base: string; income?: string }) {
  const uk = view.country === "GB";
  const za = view.country === "ZA";
  return (
    <form className="income no-print" method="get" action="/r">
      {hiddenFields(base)}
      <label htmlFor="oi">
        {uk
          ? "Your taxable income for 2026 to 2027, after the personal allowance, in pounds"
          : za
            ? "Your other taxable income for 1 Mar 2026 to 28 Feb 2027, in rand"
            : "Your other taxable income for 2026, in naira"}
      </label>
      <div className="paste">
        <input
          id="oi"
          name="oi"
          inputMode="decimal"
          pattern="\d{1,12}(\.\d{1,2})?"
          placeholder="0"
          defaultValue={income ?? ""}
          autoComplete="off"
        />
        <button type="submit" className="btn small">
          Work it out again
        </button>
      </div>
      <p className="income-note">
        {uk
          ? "Sets how much of the basic rate band is left for your gains. Leave it empty to use the whole band."
          : "Places your gains in the right tax band. Leave it empty if crypto is your only income."}{" "}
        It goes into this link and nowhere else. A signed report covers the income entered.
      </p>
    </form>
  );
}

export function Summary({
  view,
  base,
  countryHref,
  income,
}: {
  view: ReportView;
  base: string;
  countryHref?: (c: "ng" | "uk" | "za") => string;
  income?: string;
}) {
  const f = view.found;
  const t = view.tax;
  const proven = view.wallets.filter((w) => w.proof !== "unproven").map((w) => w.label);
  const names = proven.length > 1 ? `${proven.slice(0, -1).join(", ")} and ${proven.at(-1)}` : proven[0];
  return (
    <>
      <p className="where">
        {view.place} · {view.period}
        {view.kind === "example" ? " · example data" : view.kind === "sample" ? " · sample trader" : ""}
      </p>
      {countryHref ? (
        <nav className="country" aria-label="Tax rules">
          <Link href={countryHref("ng")} aria-current={view.country === "NG" ? "true" : undefined}>
            Nigeria 2026
          </Link>
          <Link href={countryHref("uk")} aria-current={view.country === "GB" ? "true" : undefined}>
            UK 2026 to 2027
          </Link>
          <Link href={countryHref("za")} aria-current={view.country === "ZA" ? "true" : undefined}>
            South Africa 2026 to 2027
          </Link>
        </nav>
      ) : null}
      <h1 className="headline">
        {f.found > 0 ? (
          <>
            <em className="num">
              <Count from={0} to={f.found} />
            </em>{" "}
            {f.measure === "share"
              ? `${f.found === 1 ? "sale's" : "sales'"} worth of coins found their cost`
              : f.found === 1
                ? "sale found its cost"
                : "sales found their cost"}
          </>
        ) : (
          <>{plural(f.sales, "sale", "sales")} this year</>
        )}
      </h1>
      <p className="lede">
        {f.found > 0
          ? f.measure === "share"
            ? `Read one wallet at a time, about ${f.before} of your ${f.sales} sales' worth of coins have no known cost. Read ${names} as one person, in one pool, ${f.after} are left.`
            : `Read one wallet at a time, ${f.before} of your ${f.sales} sales have no known cost. Read ${names} as one person, coins moved between them keep what you paid, and ${f.after} are left.`
          : `Owo reads ${names ?? "your wallets"} as one person, so coins moved between them keep what you paid.`}
      </p>
      <div className="stats">
        <Link className="card stat" href={`${base}&show=unknown#sales`}>
          <p className="k">Sales at unknown cost</p>
          <p className="v num">
            {f.found > 0 ? <span className="was">{f.before}</span> : null}
            <Count from={f.before} to={f.after} />
          </p>
          <p className="note">
            {f.measure === "share"
              ? "Each sale counted by the share of it with no known cost, since the UK pool mixes every unit you hold. Counted at zero cost until you add the wallet that bought them."
              : "Counted at zero cost until you add the wallet that bought them."}
          </p>
          {f.noRecord > 0 ? (
            <p className="note">
              {f.noRecord === 1 ? "1 of them has" : `${f.noRecord} of them have`} no purchase on record
              {f.historyFrom ? ` since ${f.historyFrom}, where the wallet history starts` : ""}. Adding
              wallets cannot find that cost, so {f.noRecord === 1 ? "it is" : "they are"} not counted as
              found.
            </p>
          ) : null}
        </Link>
        <Link className="card stat" href={`${base}&show=all#sales`}>
          <p className="k">{f.gainLabel}</p>
          <p className="v num">
            {f.gainBefore !== f.gainAfter ? <span className="was">{f.gainBefore}</span> : null}
            {f.gainAfter}
          </p>
          <p className="note">{f.gainNote}</p>
        </Link>
        <Link className="card stat dark" href="/method">
          <p className="k">Tax estimate</p>
          <p className="v num">{t.cryptoTax}</p>
          <p className="note">{t.note}</p>
        </Link>
      </div>
      <IncomeForm view={view} base={base} income={income} />
    </>
  );
}

const RULE_NAMES: Record<string, string> = {
  swap: "Swap is a sale",
  "own-move": "Own wallets",
  "fifo-usd": "First in first out",
  "cbn-rate": "CBN rate",
  "pair-price": "Pair price",
  nil: "Nil value",
  airdrop: "Airdrop income",
  "uk-swap": "Swap is a disposal",
  "uk-pool": "One pool per token",
  "same-day": "Same day",
  "thirty-day": "30 day rule",
  pool: "Pool average",
  "gbp-rate": "HMRC rate",
  "za-swap": "Swap is a disposal",
  "za-fifo": "First in first out",
  "za-rate": "SARS average rate",
  "za-revenue": "Trading income",
  "za-capital": "Capital gain",
  "za-brackets": "Tax brackets",
  "za-losses": "Capital losses",
};

export type Show = "all" | "found" | "unknown";

function costCell(r: RowView) {
  if (r.costStatus === "unknown") return <span className="cost-unknown">Unknown</span>;
  if (r.costFrom)
    return (
      <span className="cost-from">
        {r.cost} from {r.costFrom}
      </span>
    );
  if (r.costStatus === "partial") return <span className="cost-unknown">{r.cost}, part unknown</span>;
  return r.cost;
}

export function Sales({ view, show, base }: { view: ReportView; show: Show; base: string }) {
  const rows = view.rows.filter((r) =>
    show === "found" ? r.costFrom !== null : show === "unknown" ? r.costStatus !== "known" : true,
  );
  const counts = {
    all: view.rows.length,
    found: view.rows.filter((r) => r.costFrom !== null).length,
    unknown: view.rows.filter((r) => r.costStatus !== "known").length,
  };
  const tab = (key: Show, text: string) => (
    <Link href={`${base}&show=${key}#sales`} aria-current={show === key ? "true" : undefined}>
      {text} <span className="num">&nbsp;{counts[key]}</span>
    </Link>
  );
  return (
    <section className="sales" id="sales" aria-labelledby="sales-title">
      <div className="sales-head">
        <h2 id="sales-title">Sales</h2>
        {view.checks.total > 0 ? (
          <p className="checks-line">
            {view.checks.inside} of {view.checks.total} trade prices checked sit inside their pool's
            one-minute candle. Open a sale to see its check.
          </p>
        ) : null}
        <div className="filters">
          {tab("all", "All")}
          {view.country !== "GB" ? tab("found", "Cost from another wallet") : null}
          {tab("unknown", "Unknown cost")}
          <a href={base.replace("/r?", "/r/sales.csv?")} download>
            Download CSV
          </a>
          <Link href={base.replace("/r?", "/r/summary?")}>Tax summary</Link>
        </div>
      </div>
      <CoinGeckoCredit />
      <div className="card">
        <div className="row head" aria-hidden="true">
          <span>Date</span>
          <span>Wallet</span>
          <span>Sold</span>
          <span className="r">Proceeds</span>
          <span className="r">Cost</span>
          <span className="r">Gain</span>
          <span className="r">{view.columns.home}</span>
        </div>
        {rows.length === 0 ? (
          <p className="more">No sales in this view.</p>
        ) : (
          <ul className="rows">
            {rows.map((r) => (
              <li key={r.id} className="row">
                <details>
                  <summary>
                    <span className="num">{r.dateText}</span>
                    <span>{r.wallet}</span>
                    <span className="num">
                      {r.qty} {r.symbol}
                    </span>
                    <span className="r num">
                      <span className="lbl">Proceeds</span>
                      {r.proceeds}
                    </span>
                    <span className="r num">
                      <span className="lbl">Cost</span>
                      {costCell(r)}
                    </span>
                    <span className={`r num${r.loss ? " loss" : ""}`}>
                      <span className="lbl">Gain</span>
                      {r.gain}
                    </span>
                    <span
                      className={`r${view.country !== "GB" ? " num" : ""}${r.loss && view.country !== "GB" ? " loss" : ""}`}
                    >
                      <span className="lbl">{view.columns.homeShort}</span>
                      {r.home}
                    </span>
                  </summary>
                  <div className="more">
                    <span>
                      <b>Price:</b> {r.priceText}
                    </span>
                    {r.check ? (
                      <span className={r.check.inside ? "checked" : "check-off"}>
                        <b>{r.check.inside ? "Checked:" : "Check failed:"}</b> {r.check.text}
                      </span>
                    ) : null}
                    <span>
                      <b>Rate:</b> {r.rateText}
                    </span>
                    <span>
                      <b>Rules:</b>{" "}
                      {r.rules.map((id) => (
                        <Link key={id} className="tag" href={`/method#${id}`}>
                          {RULE_NAMES[id] ?? id}
                        </Link>
                      ))}
                    </span>
                    <span className="num">
                      <b>Transaction:</b> {r.sig}
                    </span>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** Wallets outside the group that coins went to or came from, with a way to add one. */
export function Outside({ view, addHref }: { view: ReportView; addHref?: (address: string) => string }) {
  const { list, total } = view.outside;
  if (list.length === 0 && view.unpaired === 0) return null;
  return (
    <section className="card outside" aria-labelledby="outside-title">
      <h2 id="outside-title">Wallets outside the group</h2>
      <p className="outside-note">
        Coins sent out are not sales, and coins that came in have no known cost. If one of these wallets is
        yours, add it and those coins keep their cost.
        {total > list.length ? ` The ${list.length} busiest of ${total} are shown.` : ""}
      </p>
      <ul className="outside-list">
        {list.map((o) => (
          <li key={o.address}>
            <span className="num addr" title={o.address}>
              {o.short}
            </span>
            <span>
              {[
                o.sent > 0 ? `coins sent to it ${times(o.sent)}` : "",
                o.received > 0 ? `coins from it ${times(o.received)}` : "",
              ]
                .filter(Boolean)
                .join(", ")}
              {o.tokens.length ? ` · ${o.tokens.join(", ")}` : ""}
            </span>
            {addHref ? (
              <Link className="btn ghost small" href={addHref(o.address)}>
                This is also mine
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      {view.unpaired > 0 ? (
        <p className="outside-note">
          {view.unpaired === 1 ? "1 move" : `${view.unpaired} moves`} between your wallets showed only one
          side in the data. {view.unpaired === 1 ? "It is" : "They are"} still treated as your own coins
          moving.
        </p>
      ) : null}
    </section>
  );
}
