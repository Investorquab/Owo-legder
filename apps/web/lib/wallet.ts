// The browser wallet, through the provider that Phantom, Solflare and Backpack inject.
// Only signMessage is used: nothing here can send a transaction.
interface SolanaProvider {
  publicKey?: { toString(): string } | null;
  connect(): Promise<{ publicKey?: { toString(): string } } | undefined>;
  signMessage(message: Uint8Array, display?: "utf8"): Promise<{ signature: Uint8Array } | Uint8Array>;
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
  };
}
