import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

const description =
  "One tax estimate for all your Solana wallets. Coins moved between your own wallets keep their cost.";

export const metadata: Metadata = {
  // The public address, so link previews get absolute image URLs. Set OWO_SITE_URL on the host.
  metadataBase: new URL(process.env.OWO_SITE_URL ?? "http://localhost:3000"),
  title: "Owo Ledger",
  description,
  icons: { icon: "/icon.svg" },
  openGraph: { title: "Owo Ledger", description, type: "website", siteName: "Owo Ledger" },
  twitter: { card: "summary_large_image", title: "Owo Ledger", description },
};

export const viewport: Viewport = {
  themeColor: "#F4F5F2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
