import { fixture } from "../stand-in";
import { MAIN } from "./fixtures";

export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

// Serves the token-name and minute-candle lookups a wallet's group needs; anything else is a 404.
export const groupRoute = (url: URL) => {
  if (url.pathname.includes("/tokens/multi/"))
    return {
      json: {
        data: [{ id: "u", attributes: { address: USDC, name: "USD Coin", symbol: "USDC", decimals: 6 } }],
      },
    };
  if (url.pathname.includes("/ohlcv/minute")) return { json: fixture("ohlcv.json") };
  return { status: 404, json: {} };
};

export const rawWallet = () => [
  {
    address: MAIN,
    trades: [
      ...(fixture("trades-page1.json") as { data: never[] }).data,
      ...(fixture("trades-page2.json") as { data: never[] }).data,
    ],
    transfers: (fixture("transfers.json") as { data: never[] }).data,
    sol: [],
    solComplete: true,
  },
];
