"use client";

import bs58 from "bs58";
import { useState } from "react";
import { cleanLabel, encodeGroup, type LinkGroup, type LinkWallet, MAX_WALLETS } from "../lib/group-url";
import { isAddress, ownershipMessage } from "../lib/ownership";
import { connectWallet } from "../lib/wallet";

function withWallet(group: LinkGroup | null, w: LinkWallet): LinkGroup {
  const list = [...(group?.w ?? [])];
  const at = list.findIndex((x) => x.a === w.a);
  if (at >= 0) list[at] = { ...w, l: list[at]?.l ?? w.l };
  else list.push(w);
  return { v: 1, w: list };
}

export function AddWallet({ group, presetAddress }: { group: LinkGroup | null; presetAddress?: string }) {
  const [address, setAddress] = useState(presetAddress ?? "");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const count = group?.w.length ?? 0;
  const main = group?.w[0]?.a;
  const full = count >= MAX_WALLETS && !group?.w.some((w) => w.a === address.trim());
  const fallbackLabel = count === 0 ? "Main" : `Wallet ${count + 1}`;
  const shownFor = address.trim() || "(the wallet you connect)";
  const message = ownershipMessage(shownFor, main ?? shownFor);

  // A full page load, not router.push: in testing, the client router fetched the new page after a
  // wallet call and then dropped it, so the person saw nothing happen. The button stays busy until then.
  function go(next: LinkGroup) {
    window.location.assign(`/r?g=${encodeGroup(next)}`);
  }

  async function sign() {
    setError(null);
    setBusy(true);
    try {
      const w = await connectWallet();
      const pk = w.address;
      const typed = address.trim();
      if (!isAddress(pk)) throw new Error("The wallet did not share a Solana address.");
      if (typed && typed !== pk) {
        throw new Error(
          `Your wallet is connected as ${pk}, not the address you pasted. Switch accounts and try again.`,
        );
      }
      const groupMain = main ?? pk;
      const sig = await w.sign(ownershipMessage(pk, groupMain));
      go(withWallet(group, { a: pk, l: cleanLabel(label, fallbackLabel), s: bs58.encode(sig) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signing did not finish.");
      setBusy(false);
    }
  }

  function mark() {
    setError(null);
    const a = address.trim();
    if (!isAddress(a)) {
      setError("That is not a Solana address. It should be 32 to 44 letters and numbers.");
      return;
    }
    go(withWallet(group, { a, l: cleanLabel(label, fallbackLabel), m: true }));
  }

  return (
    <section className="card empty" aria-labelledby="add-title">
      <h2 id="add-title" style={{ marginTop: 0 }}>
        {count === 0 ? "Add your first wallet" : "Add a wallet to this group"}
      </h2>
      {full ? (
        <p>This group has {MAX_WALLETS} wallets, the most one report reads.</p>
      ) : (
        <>
          <p>
            Signing shows the wallet is yours. It is free and sends no transaction. A wallet you mark without
            signing is read as yours but shown as marked, not proven.
          </p>
          <div className="paste" style={{ marginBottom: 10 }}>
            <input
              aria-label="Wallet address"
              placeholder="Solana address, or leave empty and connect"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            <input
              aria-label="Name for this wallet"
              placeholder={`Name, like ${count === 0 ? "Main" : "Bot"}`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              style={{ flex: "0 1 180px" }}
            />
          </div>
          <details style={{ marginBottom: 12, fontSize: 14 }}>
            <summary style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>
              The message your wallet will sign
            </summary>
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0, color: "var(--muted)" }}>
              {message}
            </pre>
          </details>
          <div className="ctas">
            <button type="button" className="btn" onClick={sign} disabled={busy}>
              {busy ? "Waiting for your wallet" : "Connect and sign"}
            </button>
            <button type="button" className="btn ghost" onClick={mark} disabled={busy}>
              Mark as mine without signing
            </button>
          </div>
          {error ? (
            <p role="alert" style={{ color: "var(--thread-ink)", marginTop: 12 }}>
              {error}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
