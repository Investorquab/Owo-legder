import { explorerUrl, type MemoState } from "../lib/memo";

/** What the memo transaction in a report link says, in plain words. */
export function MemoLine({ memo, mainLabel }: { memo: MemoState; mainLabel: string }) {
  if (memo.state === "none") return null;
  const when =
    "blockTime" in memo && memo.blockTime
      ? ` on ${new Date(memo.blockTime * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`
      : "";
  const text =
    memo.state === "match"
      ? `${mainLabel} wrote this report's fingerprint on Solana${when}.`
      : memo.state === "changed"
        ? `${mainLabel} wrote an earlier version on Solana${when}. The sales have changed since.`
        : memo.state === "missing"
          ? "The Solana transaction in this link was not found."
          : memo.state === "unchecked"
            ? "Solana could not be reached to check the transaction in this link."
            : `The Solana transaction in this link does not hold this report's fingerprint from ${mainLabel}.`;
  return (
    <p className={memo.state === "match" ? "notice signed" : "notice"} style={{ margin: "10px 0 0" }}>
      {text}{" "}
      <a href={explorerUrl(memo.sig)} rel="noopener">
        See the transaction
      </a>
    </p>
  );
}
