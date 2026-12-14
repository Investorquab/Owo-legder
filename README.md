# Owo Ledger

**A crypto tax estimate for people who trade from more than one Solana wallet.** It reads all your wallets as one person, so coins you move from your main wallet to a trading bot keep what you paid for them, then applies the Nigeria 2026, UK 2026 to 2027 or South Africa 2026 to 2027 rules to every sale.

**Live: [owo-ledger.vercel.app](https://owo-ledger.vercel.app)** · [Try the sample trader](https://owo-ledger.vercel.app/r?sample=1) · [Check a signed report](https://owo-ledger.vercel.app/verify)

Built for Superteam's Long Tail hackathon (CoinGecko API x Superteam), Consumer Apps track, from the first commit on 13 Dec 2026. Runs on Solana mainnet data from the CoinGecko onchain API and Solana RPC.

![Owo Ledger landing page](docs/screenshots/1-landing.png)

|           |                                                                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live      | [owo-ledger.vercel.app](https://owo-ledger.vercel.app), on Vercel                                                                                                                 |
| Packs     | Nigeria 2026 (FIFO in dollars, CBN NFEM naira rate); UK 2026 to 2027 (same day, 30 day and section 104 pool, HMRC monthly rate); South Africa 2026 to 2027 (FIFO, SARS rand rate) |
| Data      | CoinGecko onchain API: wallet trades, wallet transfers, pool minute candles, token metadata. Solana RPC: blockhash, memo transactions, optional SOL moves                         |
| On Solana | Free ed25519 signatures prove each wallet is yours; the main wallet signs the report; an optional memo transaction writes the report's fingerprint on chain                       |
| Proof     | The sample trader: 112 of 172 sales have no known cost read one wallet at a time, 60 read as one person (Nigeria); estimated tax ₦1,137,209 becomes ₦244,868                      |
| Tests     | 162 passing: engine and packs 61, data layer 24, web app 77 (`pnpm check`); a 35-step browser test of the wallet flow; internal security audit in [audit.md](audit.md)            |
| Stack     | TypeScript, Next.js 15, React 19, decimal.js, tweetnacl, @solana/web3.js; pnpm workspace                                                                                          |
| Licence   | MIT, Bello Quadri (Owo Ledger)                                                                                                                                                    |

## Contents

- [How it meets the judging criteria](#how-it-meets-the-judging-criteria)
- [Why this exists](#why-this-exists)
- [What it does](#what-it-does)
- [The sample trader, in numbers](#the-sample-trader-in-numbers)
- [How it works](#how-it-works)
- [How CoinGecko API is used](#how-coingecko-api-is-used)
- [How Solana is used](#how-solana-is-used)
- [How the wallet flow was tested](#how-the-wallet-flow-was-tested)
- [What was built from 1 Dec 2026](#what-was-built-from-1-dec-2026)
- [The tax rules](#the-tax-rules)
- [Architecture](#architecture)
- [Security and privacy](#security-and-privacy)
- [Run it locally](#run-it-locally)
- [Extend it](#extend-it)
- [Repository layout](#repository-layout)
- [Limitations](#limitations)
- [Credits and licence](#credits-and-licence)

## How it meets the judging criteria

| Criterion                                                       | Where it shows                                                                                                                                                                                                                     |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Useful to a specific user                                       | A Solana trader with a main wallet and a bot wallet, in Nigeria, the UK or South Africa, who needs a tax figure that does not count every bot sale at zero cost. [Why this exists](#why-this-exists)                               |
| CoinGecko data drives the product                               | Every swap, price, transfer and token name comes from four CoinGecko onchain endpoints; minute candles price the trades that have no dollar price and check those that do. [How CoinGecko API is used](#how-coingecko-api-is-used) |
| Runs end to end from the README                                 | [Live site](https://owo-ledger.vercel.app); [Run it locally](#run-it-locally) is three commands, and the sample needs no key                                                                                                       |
| Meaningful Solana integration                                   | Wallet ownership by signature, a signed report anyone can check on `/verify`, and a memo transaction that puts the fingerprint on chain. [How Solana is used](#how-solana-is-used)                                                 |
| Design and demo                                                 | One direction throughout ("Lot Thread": a thread joins the wallets of one person); works at 360px. [Screenshots](#what-it-does)                                                                                                    |
| Consumer lens: could someone new to crypto use it without help? | One button opens a real sample; plain words on every row ("Cost from Bot script", "Unknown cost"); no account, no key, no transaction needed to get an estimate                                                                    |

## Why this exists

Active Solana traders rarely use one wallet. A typical setup is a main wallet that buys, a bot wallet that trades, and an older wallet that still holds a few positions. Wallet-by-wallet tax tools see the bot wallet sell coins it never bought, so those sales get a cost of zero and the whole sale price is counted as gain.

Nigeria started taxing gains on virtual assets as income under the Nigeria Tax Act 2025, and NRS Information Circular 2026/21 (31 Jul 2026) says how: every swap is a disposal, gains are worked out in dollars, and only the dollar gain is converted to naira at the CBN rate of the day. Moving coins between your own wallets is not a disposal (7.2.2). A tool that cannot tell your wallets apart cannot follow that rule.

The UK has the same problem with different arithmetic: HMRC pools all units of a token a person holds, across every wallet, and matches sales against same-day and next-30-day buys first. South Africa uses first in first out across everything one taxpayer holds.

## What it does

| You do                                             | You see                                                                                                                 |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Paste a Solana address, or connect a wallet        | Every swap in the tax year, each priced in dollars at its minute, with the price source on the row                      |
| Add your other wallets and sign once with each     | Coins moved between them keep their cost; a wallet you neither sign nor mark as yours counts as someone else's          |
| Switch between Nigeria, the UK and South Africa    | The same group worked out under the other country's rules                                                               |
| Enter your other taxable income                    | The tax estimate with your gains in the right band                                                                      |
| Open "Sales at unknown cost"                       | How many sales had no cost reading one wallet at a time, and how many found it once the wallets were read as one person |
| Download the sales CSV or the one-page summary     | One row per sale with its rule, rate and source; totals match the screen                                                |
| Sign the report, and optionally write it on Solana | A link anyone can check on `/verify`: the main wallet's signature, the fingerprint and the memo transaction             |

| Nigeria: the found-cost moment                                            | The same group under the UK pool rules                              |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ![Nigeria report of the sample trader](docs/screenshots/2-found-cost.png) | ![UK report of the sample trader](docs/screenshots/3-uk-switch.png) |

**A signed report checked on /verify**

![Verify page with a signed report and its memo](docs/screenshots/6-verify-test-wallet.png)

The landing page and the two reports are the sample trader on the dated snapshot of 13 Dec 2026. The verify screen is from the browser test below: a throwaway test wallet, signing a group built from recorded trades, not a real person's report. Two more screenshots: [South Africa, both readings of the tax](docs/screenshots/5-south-africa.png) and [the report on a 360px phone](docs/screenshots/4-phone-report.png).

## The sample trader, in numbers

"Try a sample trader" opens two real public Solana wallets, `F9UmMq9J...GnxX` and `9H24jxyB...NgHH`, that sent coins to each other 55 times. They are read as one person but **not proven to be one person**; nobody signed for them, and the site says so on screen. The figures below are from the snapshot of 13 Dec 2026, 15:36 UTC: 172 swaps, history read from 1 Mar 2026. The live site reads the wallets again, so its figures move as they trade. `apps/web/test/proof-numbers.test.ts` checks every figure here against the engine.

| Nigeria 2026                   | Each wallet read alone | Read as one person |
| ------------------------------ | ---------------------- | ------------------ |
| Sales at unknown cost (of 172) | 112                    | 60                 |
| Gain in dollars                | $5,359.49              | $1,741.83          |
| Estimated tax, no other income | ₦1,137,209             | ₦244,868           |

52 sales found their cost in the other wallet. Of the 60 left, 19 have no purchase on record since 1 Mar 2026 and are never counted as found. Under the UK pool, about 86 sales' worth of coins had no known cost alone and 22 read as one person; the net gain drops from £4,046.41 to £1,100.03, inside the £3,000 allowance. Under South Africa's rules, 112 become 60 and the net gain is R28,688, below tax both as trading income and as a capital gain. 12 of 12 sampled trade prices sit inside their pool's one-minute candle.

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
  S->>CG: pool minute candles where a trade has no dollar price
  S->>S: match moves between your wallets, run the country's lot rules
  S-->>B: report: every sale, its cost, rate and rule
  U->>B: sign the report fingerprint, optionally send a memo
  B->>RPC: memo transaction from your own wallet
```

How far a wallet's cost can be trusted: a wallet is proven when it signs, with its own key, a message that names the group's main wallet. The server checks every signature again on every request, so a link cannot claim a signature it does not have. You can also mark a wallet as yours without signing, for a wallet you no longer control; it is read as yours but shown as marked on the report, the summary and the verify page, and the report fingerprint records which wallets were signed and which were marked. A wallet that is neither signed nor marked is not read, and coins sent to it count as leaving you.

## How CoinGecko API is used

<a href="https://www.coingecko.com/en/api/?utm_source=owo-ledger&utm_medium=referral"><img src="docs/brand/coingecko-api.svg" alt="CoinGecko API" height="28"></a>

Data powered by [CoinGecko API](https://www.coingecko.com/en/api/?utm_source=owo-ledger&utm_medium=referral). Every swap, transfer, price and token name in Owo Ledger comes from it.

| Endpoint                                               | Used for                                                                       | Without it                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------ |
| `/onchain/networks/solana/wallets/{address}/trades`    | every swap with dollar prices on both legs                                     | no sales to report             |
| `/onchain/networks/solana/wallets/{address}/transfers` | token and SOL moves between your wallets; suggesting wallets likely yours      | moved coins lose their cost    |
| `/onchain/networks/solana/pools/{pool}/ohlcv/minute`   | pricing a trade that has no dollar price; checking the prices of those that do | long-tail tokens stay unpriced |
| `/onchain/networks/solana/tokens/multi/{addresses}`    | names, symbols and decimals                                                    | rows show raw mint addresses   |

Calls run on the server with the key from `CG_KEY`, in 30 day windows (six at a time) with cursor paging and backoff on rate limits. Responses are cached in memory for a few hours per wallet and not stored.

**Attribution**, following [CoinGecko's attribution guide](https://brand.coingecko.com/resources/attribution-guide):

| Where                                     | What it shows                                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Report, right above the sales list        | "Data powered by" and the CoinGecko API logo, linked to the CoinGecko API page                        |
| Landing page, under the sample's figures  | the same logo and words                                                                               |
| One-page tax summary, under its figures   | the same logo and words, so a printed summary keeps it                                                |
| Footer of every page                      | "Powered by CoinGecko API", linked                                                                    |
| Sales CSV and summary notes, link preview | "Powered by CoinGecko API" with the address, since a CSV or a preview image cannot carry a link       |

The logo is CoinGecko's own file from their brand kit (`CGAPI-Lockup.svg`, the full-colour version for light backgrounds), copied unchanged to `apps/web/public/brand/`. The links carry the optional referral tag the guide suggests (`utm_source=owo-ledger&utm_medium=referral`). Owo Ledger is not a CoinGecko partner and does not say it is.

## How Solana is used

- **Ownership:** each wallet signs a short message with `signMessage`. It costs nothing and sends no transaction. The message names the wallet and the group's main wallet, so a signature copied from someone else's link can only rebuild that same group. The server verifies the ed25519 signature against the wallet's address on every request.
- **Signed report:** the main wallet signs a sha256 fingerprint of the country, the wallets with how each was proven, every sale and the totals, including other income. `/verify` reads the wallets again, recomputes the fingerprint and checks the signature: it says "Signature checks out", "Signed, but the report has changed", or "The signature does not match".
- **Memo transaction:** "Write it on Solana" builds one transaction in the browser, fee paid by the main wallet, with a single Memo program instruction (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`) holding `Owo Ledger report <fingerprint>`. Your wallet shows it and sends it; the blockhash comes from the server so the RPC address stays private. The report and `/verify` read it back with `getTransaction` and accept it only if it succeeded, the main wallet signed it and the text matches.
- **SOL moves:** native SOL transfers come from CoinGecko's transfers endpoint; reading every transaction from Solana RPC instead is an option (`OWO_SOL_FROM=rpc`). Each transaction is counted once.

## How the wallet flow was tested

No browser wallet extension was available for testing, so the wallet flow was tested in real Chrome against the production build with a test wallet: a stand-in for Phantom that answers `connect`, `signMessage` and `signAndSendTransaction` with throwaway keys. 35 of 35 checks passed on 14 Dec 2026:

- connect and sign two wallets; the message shown before signing is the one signed; a pasted address that differs from the connected wallet is refused;
- sign the report with the wrong wallet (refused) and with the main wallet; the signature verifies outside the app;
- "Write it on Solana" builds one Memo transaction, fee payer and only signer the main wallet, with the report's fingerprint; it is read back as written;
- `/verify` says "Signature checks out" on the signed link, and "changed" or "does not match" when the income, the country, a wallet's proof or the signature is altered after signing; a memo signature that does not exist reads as not found;
- the country switch, marking a wallet without signing, and the signed report at 360px.

The trades behind that test were recorded CoinGecko responses, and the Solana side was a local stand-in that checks every signature and blockhash with `@solana/web3.js` and answers in mainnet's format; the memo parser is also tested against a real mainnet Memo transaction (`apps/web/test/memo-mainnet.test.ts`). On the live site, connecting, signing and grouping two wallets passed with real CoinGecko reads. The test found three bugs, all fixed: after a wallet action the page could stay unchanged (now a full page load that stays busy, so a fee cannot be paid twice), the footer named two countries, and `/verify` called a broken link a network problem.

## What was built from 1 Dec 2026

Owo Ledger is not an existing project: nothing of it existed before the hackathon. The first commit is 13 Dec 2026 02:40 UTC (`git log --reverse`), and every commit in this repository was made after 1 Dec 2026. All of it was built in the hackathon window:

| Day       | Built                                                                                                                                                                                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 13 Dec    | The engine (one person across many wallets, first in first out across all lots); the Nigeria 2026 and UK 2026 to 2027 packs with CBN and HMRC rate tables; the CoinGecko client (30 day windows, paging, backoff, minute-candle pricing) and Solana RPC reader; the web app (landing, report, method, sales CSV, one-page summary, signed report, `/verify`, memo transaction); the internal audit and its five fixes; the sample trader from real wallets; the South Africa 2026 to 2027 pack; deploy to Vercel |
| 14 Dec    | The wallet flow tested end to end in Chrome and its fixes; the memo reader checked against real mainnet transactions; the CBN table re-read; the README, screenshots and licence; CoinGecko attribution with their logo on every page that shows data                                                                                                          |

Every step is its own commit; `git log` lists them in order.

## The tax rules

Every row on the report names its rule, and `/method` lists each rule with its source.

**Nigeria 2026.** Gains in dollars, first in first out across all your lots (Circular 2026/21, 9.1 and 9.3). The dollar gain is converted at the CBN NFEM official rate of the sale date, or the last business day before it (9.3.3, 9.4(2)). Net gains join other taxable income at the Nigeria Tax Act 2025 bands: 0%, 15%, 18%, 21%, 23% and 25%. Losses reduce gains in the same year and carry forward against later crypto gains, as read in the PwC and KPMG Nigeria summaries of the circular. Rates: 240 business days, 24 Dec 2025 to 11 Dec 2026, read from the CBN exchange rate page and checked again on 14 Dec 2026 (11 Dec was still the latest published day).

**UK 2026 to 2027.** Disposals are matched to same-day acquisitions, then acquisitions in the next 30 days, then the section 104 pool at average cost (HMRC Cryptoassets Manual CRYPTO22200). Pound values use HMRC's monthly dollar exchange rate for the month, January 2025 to December 2026. Annual exempt amount £3,000; 18% within the basic rate band and 24% above (GOV.UK, Capital Gains Tax rates and allowances). The matching code reproduces HMRC's worked examples CRYPTO22251, CRYPTO22252, CRYPTO22253 and CRYPTO22256 in `packages/core/test/uk-match.test.ts`.

**South Africa 2026 to 2027.** The SARS year 1 Mar 2026 to 28 Feb 2027, first in first out, every swap a disposal. Rand at SARS's average US dollar rate for the 12 months to November 2026 (16.4703, provisional). The report shows the tax both as trading income at the 2027 brackets after the primary rebate, and as a capital gain after the R50,000 annual exclusion at 40% inclusion, because SARS decides which applies case by case.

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

- `packages/core`: pure TypeScript, no network. Event model, lot engine, transfer matching, the Nigeria, UK and South Africa packs, rate tables generated from dated CSV files, the found-cost comparison.
- `packages/sources`: CoinGecko and Solana RPC clients, the group fetch, wallet suggestions, price checks and a fixture recorder.
- `apps/web`: the app. No database and no accounts: the group and its signatures live in the link. A server is needed because the CoinGecko key and the RPC address must not reach the browser.

## Security and privacy

- The CoinGecko key and the RPC URL are read on the server only; a search of the built browser scripts finds neither.
- Nothing is stored: no database and no accounts, and the app writes no logs of its own. Wallet histories are cached in server memory for up to three hours. The group, the income you enter and the signatures live in the report link, so anyone you send the link to sees the report, and a host's request logs can hold it.
- The app never asks for a private key or seed phrase. Signing a message sends nothing; the memo transaction is built in the browser and signed in your wallet, where you see it before approving.
- CSV cells that start with `=`, `+`, `-` or `@` are escaped so a spreadsheet does not run them.
- Each request's cost is bounded: at most 8 wallets per group, 40 pages per CoinGecko window, SOL moves from the newest 500 transactions per wallet, and 16 new wallets per visitor and 300 in total per hour (`OWO_WALLETS_PER_VISITOR`, `OWO_WALLETS_PER_HOUR`).
- Pages send `Referrer-Policy: no-referrer` and refuse to be framed.
- An internal audit, with its findings and fixes, is in [audit.md](audit.md). No independent audit has been done.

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

Open `http://localhost:3000/r?sample=1`. Without a key, the sample trader opens on its dated snapshot. Live wallets need `CG_KEY` (a paid CoinGecko plan for wallet trades and transfers) and `SOLANA_RPC_URL`; every variable is explained in [apps/web/.env.example](apps/web/.env.example).

Run every check (lint, types, tests, build):

```bash
pnpm check
```

## Extend it

A country is a pack: a rules list with sources, a rate table and a compute function in `packages/core/src/packs/`. To add one, add its dated rate CSV under `packages/core/rates/` and a line for it in `packages/core/scripts/gen-rates.mjs`, generate the table with `pnpm --filter @owo/core rates`, write the pack with a test that reproduces the tax authority's own worked examples, and add it to the country switch in `apps/web/lib/report.ts`.

## Repository layout

```
apps/web/            Next.js app: pages, server routes, components, tests
packages/core/       engine, packs, rate tables and their sources
packages/sources/    CoinGecko and Solana RPC clients, recorded fixtures
docs/screenshots/    screenshots used in this README
docs/brand/          the CoinGecko API logo, as supplied in their brand kit
```

## Limitations

- An estimate, not tax advice. It is not a filing.
- Solana only. Other chains and centralised exchanges are not read.
- CoinGecko's wallet history starts around March 2026, so each wallet is read from 1 Mar 2026 (`OWO_HISTORY_FROM`). Anything bought before then shows as "unknown cost"; those sales are counted apart and never count toward the found-cost number. Nigeria's 2026 year is therefore read from March; the UK year (from 6 Apr 2026) is read in full.
- The CBN table ends on 11 Dec 2026 and the HMRC table covers up to December 2026. Sales more than 7 days past the last CBN rate (Nigeria) or after 31 Dec 2026 (UK) are left out of the report, with a notice saying how many, until the tables are refreshed.
- Nigeria: you enter other income after reliefs yourself; reliefs, deductions and losses from earlier years are not worked out. UK: income from crypto (airdrops, rewards) is listed but not taxed, and losses from earlier years are not entered yet.
- South Africa: the rand rate is provisional until SARS publishes the 2027 year average, around March 2027, and SARS's crypto guide of 1 July 2026 is a draft. The 45-day loss rule and the ring-fencing of trading losses are not applied, and the report shows both readings rather than deciding which applies.
- Wallet trades and transfers need a paid CoinGecko plan.
- A wallet with more than 500 transactions in the period has only its newest 500 read for SOL moves, and the report says so. A wallet with more than 12,000 trades in one month is not read.
- The wallet budget and caches live in each server instance's memory, so on a serverless host they reset when an instance does.
- The wallet flow has been tested with a test wallet that stands in for Phantom, not with a browser extension, and the memo transaction has not yet been sent on mainnet: its bytes, signing and reading back are tested, not its run on a live cluster. Labels are not part of the signed fingerprint, so renaming a wallet in a signed link still checks out; addresses and how each was proven are.

## Credits and licence

- Data powered by [CoinGecko API](https://www.coingecko.com/en/api/?utm_source=owo-ledger&utm_medium=referral); logo from the [CoinGecko brand kit](https://brand.coingecko.com/resources/brand-kit), used as supplied.
- Rates: Central Bank of Nigeria NFEM official rate; HMRC monthly exchange rates; SARS average exchange rates.
- Libraries: Next.js, React, decimal.js, tweetnacl, bs58, @solana/web3.js, Biome, Vitest.
- Font: Schibsted Grotesk (SIL Open Font License), through Fontsource.
- MIT licence, copyright Bello Quadri (Owo Ledger), see [LICENSE](LICENSE).
