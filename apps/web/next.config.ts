import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@owo/core", "@owo/sources"],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default config;
