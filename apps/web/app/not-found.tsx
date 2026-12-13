import Link from "next/link";
import { Footer, Header } from "../components/chrome";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="wrap">
        <div className="card empty" style={{ margin: "32px 0 56px" }}>
          <h1>There is no page here</h1>
          <p>The link may be cut short. Start from the sample trader or add your own wallet.</p>
          <Link className="btn" href="/r?sample=1">
            Try a sample trader
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
