import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@owo/core", "@owo/sources"],
  poweredByHeader: false,
  reactStrictMode: true,
  // Report links hold wallet addresses, labels and signatures, so no page sends them on as a
  // referrer, and no other site can frame the pages that ask a wallet to sign.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default config;
