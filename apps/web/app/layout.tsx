import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Owo Ledger",
  description:
    "One tax estimate for all your Solana wallets. Coins moved between your own wallets keep their cost.",
  icons: { icon: "/icon.svg" },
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
