// The browser wallet, through the provider that Phantom, Solflare and Backpack inject.
// signMessage proves a wallet is yours and costs nothing. The one transaction, writeMemo,
// only runs when the person presses the button for it, and their wallet asks them first.
import { MEMO_PROGRAM, memoText } from "./memo";

interface SolanaProvider {
  publicKey?: { toString(): string } | null;
  connect(): Promise<{ publicKey?: { toString(): string } } | undefined>;
  signMessage(message: Uint8Array, display?: "utf8"): Promise<{ signature: Uint8Array } | Uint8Array>;
  signAndSendTransaction?(tx: unknown): Promise<{ signature: string } | string>;
}

declare global {
  interface Window {
    phantom?: { solana?: SolanaProvider };
    solflare?: SolanaProvider;
    backpack?: SolanaProvider;
    solana?: SolanaProvider;
  }
}

export class NoWallet extends Error {
  constructor() {
    super(
      "No Solana wallet was found in this browser. Open this page in your wallet's browser, or mark the wallet as yours without signing.",
    );
  }
}

export interface Connected {
  address: string;
  sign(text: string): Promise<Uint8Array>;
  /** Writes the report fingerprint on Solana from this wallet. Returns the transaction signature. */
  writeMemo(hash: string): Promise<string>;
}

export async function connectWallet(): Promise<Connected> {
  const p = window.phantom?.solana ?? window.solflare ?? window.backpack ?? window.solana;
  if (!p) throw new NoWallet();
  const res = await p.connect();
  const address = (res?.publicKey ?? p.publicKey)?.toString() ?? "";
  if (!address) throw new Error("The wallet did not share its address.");
  return {
    address,
    async sign(text: string) {
      const out = await p.signMessage(new TextEncoder().encode(text), "utf8");
      return out instanceof Uint8Array ? out : out.signature;
    },
    async writeMemo(hash: string) {
      if (!p.signAndSendTransaction) throw new Error("This wallet cannot send a transaction from the page.");
      const res = await fetch("/api/blockhash", { cache: "no-store" });
      if (!res.ok) throw new Error("Owo Ledger could not reach the Solana network. Try again in a minute.");
      const { blockhash } = (await res.json()) as { blockhash: string };
      const { PublicKey, Transaction, TransactionInstruction } = await import("@solana/web3.js");
      const payer = new PublicKey(address);
      const tx = new Transaction({ feePayer: payer, recentBlockhash: blockhash }).add(
        new TransactionInstruction({
          programId: new PublicKey(MEMO_PROGRAM),
          keys: [{ pubkey: payer, isSigner: true, isWritable: false }],
          data: new TextEncoder().encode(memoText(hash)) as unknown as Buffer,
        }),
      );
      const sent = await p.signAndSendTransaction(tx);
      return typeof sent === "string" ? sent : sent.signature;
    },
  };
}
