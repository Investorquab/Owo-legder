"use client";

import bs58 from "bs58";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { reportMessageText } from "../lib/report-message";
import { connectWallet } from "../lib/wallet";

export function SignReport({
  main,
  mainLabel,
  hash,
  base,
}: {
  main: string;
  mainLabel: string;
  hash: string;
  base: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sign() {
    setError(null);
    setBusy(true);
    try {
      const w = await connectWallet();
      if (w.address !== main) {
        throw new Error(
          `Your wallet is connected as ${w.address}. Connect ${mainLabel} to sign this report.`,
        );
      }
      const sig = await w.sign(reportMessageText(main, hash));
      router.push(`${base}&rh=${hash}&rs=${bs58.encode(sig)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signing did not finish.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn ghost small" onClick={sign} disabled={busy}>
        {busy ? "Waiting for your wallet" : `Sign this report with ${mainLabel}`}
      </button>
      {error ? (
        <p role="alert" style={{ color: "var(--thread-ink)", fontSize: 14 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
