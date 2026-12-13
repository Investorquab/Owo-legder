# Owo Ledger

**A crypto tax estimate for people who trade from more than one Solana wallet.** It reads all your wallets as one person, so coins you move from your main wallet to a trading bot keep what you paid for them, then applies the Nigeria 2026 or UK 2026 to 2027 rules to every sale.

Built for Superteam's Long Tail hackathon (CoinGecko API x Superteam), Consumer Apps track. Runs on Solana mainnet data from the CoinGecko onchain API and Solana RPC.

|           |                                                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Packs     | Nigeria 2026 (FIFO in dollars, CBN NFEM naira rate, Nigeria Tax Act 2025 bands); UK 2026 to 2027 (same day, 30 day and section 104 pool, HMRC monthly pound rate) |
| Data      | CoinGecko onchain API: wallet trades, wallet transfers, pool minute candles, token metadata. Solana RPC: SOL moves, memo transactions                             |
| On Solana | Free ed25519 signatures prove each wallet is yours; an optional memo transaction writes the report's fingerprint on chain                                         |
| Tests     | 115 passing: engine and packs 50, data layer 14, web app 51 (`pnpm check`); internal security audit in [audit.md](audit.md)                                       |
| Stack     | TypeScript, Next.js 15, React 19, decimal.js, tweetnacl, @solana/web3.js; pnpm workspace                                                                          |
| Licence   | MIT                                                                                                                                                               |

## Contents

- [Why this exists](#why-this-exists)
- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [How CoinGecko API is used](#how-coingecko-api-is-used)
- [How Solana is used](#how-solana-is-used)
- [The tax rules](#the-tax-rules)
- [Architecture](#architecture)
- [Security and privacy](#security-and-privacy)
- [Run it locally](#run-it-locally)
- [Extend it](#extend-it)
- [Repository layout](#repository-layout)
- [Limitations](#limitations)
- [Credits and licence](#credits-and-licence)

## Why this exists

Active Solana traders rarely use one wallet. A typical setup is a main wallet that buys, a bot wallet that trades, and an older wallet that still holds a few positions. Wallet-by-wallet tax tools see the bot wallet sell coins it never bought, so those sales get a cost of zero and the whole sale price is counted as gain.

Nigeria started taxing gains on virtual assets as income under the Nigeria Tax Act 2025, and NRS Information Circular 2026/21 (31 Jul 2026) says how: every swap is a disposal, gains are worked out in dollars, and only the dollar gain is converted to naira at the CBN rate of the day. Moving coins between your own wallets is not a disposal (7.2.2). A tool that cannot tell your wallets apart cannot follow that rule.

The UK has the same problem with different arithmetic: HMRC pools all units of a token a person holds, across every wallet, and matches sales against same-day and next-30-day buys first.

## What it does

| You do                                             | You see                                                                                                                 |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Paste a Solana address, or connect a wallet        | Every swap in the tax year, each priced in dollars at its minute, with the price source on the row                      |
| Add your other wallets and sign once with each     | Coins moved between them keep their cost; a wallet you neither sign nor mark as yours counts as someone else's          |
| Switch between Nigeria 2026 and UK 2026 to 2027    | The same group worked out under the other country's rules                                                               |
| Enter your other taxable income                    | The tax estimate with your gains in the right band                                                                      |
| Open "Sales at unknown cost"                       | How many sales had no cost reading one wallet at a time, and how many found it once the wallets were read as one person |
| Download the sales CSV or the one-page summary     | One row per sale with its rule, rate and source; totals match the screen                                                |
| Sign the report, and optionally write it on Solana | A link anyone can check on `/verify`: the main wallet's signature, the fingerprint and the memo transaction             |

The example report (`/r?sample=1`) runs the real engine on made-up trades for a main wallet and a bot wallet, and says so on screen. On that example, reading the wallets one at a time leaves 50 sales at unknown cost under the Nigeria rules; reading them as one person leaves 4. Source: `apps/web/test/report.test.ts`.

## How it works

```mermaid
sequenceDiagram
  participant U as You
  participant B as Browser
  participant S as Owo Ledger server
  participant CG as CoinGecko API
  participant RPC as Solana RPC
  U->>B: add wallets, sign one message with each
  B->>S: group and signatures in the link
  S->>S: check every signature (ed25519)
  S->>CG: trades and transfers per wallet, 30 day windows
  S->>RPC: SOL moves
  S->>CG: pool minute candles where a trade has no dollar price
  S->>S: match moves between signed wallets, run the country's lot rules
  S-->>B: report: every sale, its cost, rate and rule
  U->>B: sign the report fingerprint, optionally send a memo
  B->>RPC: memo transaction from your own wallet
```

How far a wallet's cost can be trusted: a wallet is proven when it signs, with its own key, a message that names the group's main wallet. The server checks every signature again on every request, so a link cannot claim a signature it does not have. You can also mark a wallet as yours without signing, for a wallet you no longer control; it is read as yours but shown as marked on the report, the summary and the verify page, and the report fingerprint records which wallets were signed and which were marked. A wallet that is neither signed nor marked is not read, and coins sent to it count as leaving you.

## How CoinGecko API is used

| Endpoint                                               | Used for                                                                      | Without it                     |
| ------------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------ |
| `/onchain/networks/solana/wallets/{address}/trades`    | every swap with dollar prices on both legs                                    | no sales to report             |
| `/onchain/networks/solana/wallets/{address}/transfers` | token moves between your wallets; suggesting wallets that are likely yours    | moved coins lose their cost    |
| `/onchain/networks/solana/pools/{pool}/ohlcv/minute`   | pricing a trade that has no dollar price; evidence that a token had no market | long-tail tokens stay unpriced |
| `/onchain/networks/solana/tokens/multi/{addresses}`    | names, symbols and decimals                                                   | rows show raw mint addresses   |

Calls run on the server with the key from `CG_KEY`, in 30 day windows with cursor paging and backoff on rate limits. Responses are cached in memory for a few hours per wallet and not stored. Every page carries "Data by CoinGecko API".

## How Solana is used

- **Ownership:** each wallet signs a short message with `signMessage`. It costs nothing and sends no transaction. The server verifies the ed25519 signature against the wallet's address.
- **Signed report:** the main wallet signs a sha256 fingerprint of the wallets, every sale and the totals. `/verify` recomputes the fingerprint from the link and checks the signature.
- **Memo transaction:** "Write it on Solana" sends one transaction from your own wallet to the Memo program (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`) with the text `Owo Ledger report <fingerprint>`. The report and `/verify` read it back with `getTransaction` and check that the main wallet signed it and the text matches.
- **SOL moves:** native SOL transfers come from Solana RPC, and from CoinGecko's transfers endpoint, which also returns them. Each transaction is counted once.

## The tax rules

Every row on the report names its rule, and `/method` lists each rule with its source.

**Nigeria 2026.** Gains in dollars, first in first out across all your lots (Circular 2026/21, 9.1 and 9.3). The dollar gain is converted at the CBN NFEM official rate of the sale date, or the last business day before it (9.3.3, 9.4(2)). Net gains join other taxable income at the Nigeria Tax Act 2025 bands: 0%, 15%, 18%, 21%, 23% and 25%. Losses reduce gains in the same year and carry forward against later crypto gains, as read in the PwC and KPMG Nigeria summaries of the circular. Rates: 240 business days, 24 Dec 2025 to 11 Dec 2026, read from the CBN exchange rate page.

**UK 2026 to 2027.** Disposals are matched to same-day acquisitions, then acquisitions in the next 30 days, then the section 104 pool at average cost (HMRC Cryptoassets Manual CRYPTO22200). Pound values use HMRC's monthly dollar exchange rate for the month, January 2025 to December 2026. Annual exempt amount £3,000; 18% within the basic rate band and 24% above (GOV.UK, Capital Gains Tax rates and allowances). The matching code reproduces HMRC's worked examples CRYPTO22251, CRYPTO22252, CRYPTO22253 and CRYPTO22256 in `packages/core/test/uk-match.test.ts`.

## Architecture

```mermaid
flowchart LR
  subgraph web["apps/web (Next.js)"]
    pages["pages: /, /r, /r/summary, /verify, /method"]
    routes["server: report build, sales.csv, /api/blockhash"]
  end
  sources["packages/sources"]
  core["packages/core"]
  pages --> routes
  routes --> sources
  routes --> core
  sources --> cg["CoinGecko API"]
  sources --> rpc["Solana RPC"]
```

- `packages/core`: pure TypeScript, no network. Event model, lot engine, transfer matching, the Nigeria and UK packs, rate tables generated from dated CSV files, the found-cost comparison.
- `packages/sources`: CoinGecko and Solana RPC clients, the group fetch, wallet suggestions and a fixture recorder.
- `apps/web`: the app. No database and no accounts: the group and its signatures live in the link.

## Security and privacy

- The CoinGecko key and the RPC URL are read on the server only.
- Nothing is stored: no database and no accounts, and the app writes no logs of its own. Wallet histories are cached in server memory for up to three hours. The group, the income you enter and the signatures live in the report link, so anyone you send the link to sees the report, and a host's request logs can hold it.
- The app never asks for a private key or seed phrase. Signing a message sends nothing; the memo transaction is built in the browser and signed in your wallet, where you see it before approving.
- CSV cells that start with `=`, `+`, `-` or `@` are escaped so a spreadsheet does not run them.
- Each request's cost is bounded: at most 8 wallets per group, 40 pages per CoinGecko window, SOL moves from the newest 500 transactions per wallet, and 16 new wallets per visitor and 300 in total per hour (set with `OWO_WALLETS_PER_VISITOR` and `OWO_WALLETS_PER_HOUR`).
- An internal audit, with its five findings and fixes, is in [audit.md](audit.md). No independent audit has been done.

## Run it locally

Requirements: Node 22 and pnpm 10.

```bash
pnpm install
```

```bash
cp apps/web/.env.example apps/web/.env.local
```

```bash
pnpm --filter @owo/web dev
```

Open `http://localhost:3000/r?sample=1` for the example report, which needs no key. Live wallets need `CG_KEY` (a paid CoinGecko plan for wallet trades and transfers) and `SOLANA_RPC_URL`.

Run every check (lint, types, tests, build):

```bash
pnpm check
```

## Extend it

A country is a pack: a rules list with sources, a rate table and a compute function in `packages/core/src/packs/`. To add one, add its dated rate CSV under `packages/core/rates/` and a line for it in `packages/core/scripts/gen-rates.mjs`, generate the table with `pnpm --filter @owo/core rates`, write the pack with a test that reproduces the tax authority's own worked examples, and add it to the country switch in `apps/web/lib/report.ts`.

## Repository layout

```
apps/web/            Next.js app: pages, server routes, components
packages/core/       engine, packs, rate tables and their sources
packages/sources/    CoinGecko and Solana RPC clients
```

## Limitations

- An estimate, not tax advice. It is not a filing.
- Solana only. Other chains and centralised exchanges are not read.
- Nigeria: you enter other income after reliefs yourself; reliefs, deductions and losses from earlier years are not worked out. UK: income from crypto (airdrops, rewards) is listed but not taxed, and losses from earlier years are not entered yet.
- The CBN rate table ends on 11 Dec 2026 and the HMRC table covers up to December 2026. Sales after 18 Dec 2026 (Nigeria, 7 days past the last CBN rate) or after 31 Dec 2026 (UK) are left out of the report, with a notice saying how many, until the tables are refreshed.
- Wallet trades and transfers need a paid CoinGecko plan.
- South Africa: rand at SARS's average US dollar rate for the 12 months to November 2026 (16.4703), provisional until SARS publishes the 2027 year average around March 2027. SARS's crypto guide of 1 July 2026 is a draft. The 45-day loss rule and the ring-fencing of trading losses are not applied, and the report shows the tax both as trading income and as a capital gain rather than deciding which applies.
- CoinGecko's wallet history starts around March 2026, so each wallet is read from 1 Mar 2026 (`OWO_HISTORY_FROM`). Anything bought before then shows as "unknown cost". Those sales are counted apart, as having no purchase on record, and never count toward the found-cost number. Nigeria's 2026 year is therefore read from March, not January; the UK 2026 to 2027 year (from 6 Apr 2026) is read in full.
- A wallet with more than 500 transactions in the period has only its newest 500 read for SOL moves, and the report says so. A wallet with more than 12,000 trades in one month is not read.
- The memo transaction has been built and signed in tests, not yet sent from a wallet on mainnet.

## Credits and licence

- Data by [CoinGecko API](https://www.coingecko.com/en/api).
- Rates: Central Bank of Nigeria NFEM official rate; HMRC monthly exchange rates.
- Libraries: Next.js, React, decimal.js, tweetnacl, bs58, @solana/web3.js, Biome, Vitest.
- MIT licence, see [LICENSE](LICENSE).
