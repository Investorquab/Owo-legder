"use client";

import { useState } from "react";
import { connectWallet } from "../lib/wallet";

export function WriteMemo({
  main,
  mainLabel,
  hash,
  signedLink,
}: {
  main: string;
  mainLabel: string;
  hash: string;
  signedLink: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function write() {
    setError(null);
    setBusy(true);
    try {
      const w = await connectWallet();
      if (w.address !== main) {
        throw new Error(
          `Your wallet is connected as ${w.address}. Connect ${mainLabel} to write this report.`,
        );
      }
      const sig = await w.writeMemo(hash);
      // A full page load, not router.push: in testing, the client router fetched the new page after a
      // wallet call and then dropped it, so the person saw nothing happen. The button stays busy until then.
      // Staying busy also means a second click cannot pay the fee twice.
      window.location.assign(`${signedLink}&rm=${sig}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The transaction did not finish.");
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: 10 }}>
      <button type="button" className="btn ghost small" onClick={write} disabled={busy}>
        {busy ? "Waiting for your wallet" : "Write it on Solana"}
      </button>
      <p className="note" style={{ fontSize: 14, color: "var(--muted)", margin: "6px 0 0" }}>
        One transaction from {mainLabel} with this report's fingerprint as a memo. It costs a small network
        fee in SOL and moves no tokens.
      </p>
      {error ? (
        <p role="alert" style={{ color: "var(--thread-ink)", fontSize: 14 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
