import Link from "next/link";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="8" cy="20" r="5.5" fill="none" stroke="#10202B" strokeWidth="2.5" />
      <circle cx="24" cy="12" r="5.5" fill="#10202B" />
      <path
        d="M12.5 17.5 C 16 10, 17 22, 19.5 14.5"
        fill="none"
        stroke="#E0482E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Header({ current }: { current?: "report" | "method" | "verify" }) {
  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="brand">
          <Logo />
          Owo Ledger
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href="/r?sample=1" aria-current={current === "report" ? "page" : undefined}>
            Report
          </Link>
          <Link href="/method" aria-current={current === "method" ? "page" : undefined}>
            Method
          </Link>
          <Link href="/verify" aria-current={current === "verify" ? "page" : undefined}>
            Verify
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <span>
          An estimate under the Nigeria, UK and South Africa rules named on the method page, not tax advice.
        </span>
        <span>
          Data by{" "}
          <a href="https://www.coingecko.com/en/api" rel="noopener">
            CoinGecko API
          </a>
          . Naira rates from the Central Bank of Nigeria, pound rates from HMRC, rand rates from SARS.
        </span>
      </div>
    </footer>
  );
}
