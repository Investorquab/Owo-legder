import { ImageResponse } from "next/og";

export const alt = "Owo Ledger: one tax estimate for all your Solana wallets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#F4F5F2";
const INK = "#10202B";
const THREAD = "#E0482E";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: PAPER,
        color: INK,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="72" height="72" viewBox="0 0 32 32" role="img" aria-label="Owo Ledger">
          <circle cx="8" cy="20" r="5.5" fill="none" stroke={INK} strokeWidth="2.5" />
          <circle cx="24" cy="12" r="5.5" fill={INK} />
          <path
            d="M12.5 17.5 C 16 10, 17 22, 19.5 14.5"
            fill="none"
            stroke={THREAD}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <div style={{ fontSize: 40, fontWeight: 700 }}>Owo Ledger</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, maxWidth: 980 }}>
          Your wallets are one person. Your tax should be too.
        </div>
        <div style={{ width: 360, height: 6, background: THREAD }} />
      </div>
      <div style={{ display: "flex", fontSize: 28, color: "#4A5A64" }}>
        Solana wallets · Nigeria 2026 · UK 2026 to 2027 · Powered by CoinGecko API
      </div>
    </div>,
    size,
  );
}
