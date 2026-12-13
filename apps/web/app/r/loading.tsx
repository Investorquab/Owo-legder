import { Footer, Header } from "../../components/chrome";

export default function Loading() {
  return (
    <>
      <Header current="report" />
      <main className="wrap">
        <div className="card empty" style={{ margin: "32px 0 56px" }} role="status" aria-live="polite">
          <h1>Reading the wallets</h1>
          <p>
            Each wallet's swaps and transfers come from CoinGecko, and its SOL moves from the Solana network.
            A busy wallet can take up to a minute the first time; after that it opens straight away.
          </p>
          <div className="loading-thread" aria-hidden="true" />
        </div>
      </main>
      <Footer />
    </>
  );
}
