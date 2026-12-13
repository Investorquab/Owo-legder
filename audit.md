# Internal security audit

An internal audit of Owo Ledger, done by the team that built it, not by an independent auditor. It attacked the code and a local production build (`next start`) with exploit tests; it did not attack a deployed site, because none existed when it ran. Every finding below was fixed, and its exploit test now runs in `pnpm check`.

|                 |                                                                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date            | 13 Dec 2026                                                                                                                                        |
| Commit audited  | the commit that adds this file                                                                                                                     |
| Deployed target | none yet                                                                                                                                           |
| Automated tests | 115 passing: engine and packs 50, data layer 14, web app 51                                                                                        |
| Secret scan     | working tree and all 26 commits of history: no hits; production build: only the preview keys Next.js generates per build, which stay on the server |

## Summary

| Area                      | Checks                                                                                                                 | Result                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Wallet ownership          | forged, missing and misplaced signatures; marked wallets                                                               | 1 finding (F-1), fixed       |
| Report signature and memo | replay to another group, changed reports, memo from another signer, failed memo transaction, the verify page's rebuild | 1 finding (F-4), fixed       |
| Cost of a request         | unbounded CoinGecko and RPC paging, wallets per visitor, public RPC route, caches                                      | 2 findings (F-2, F-3), fixed |
| Browser                   | label injection, CSV formulas, framing, referrer                                                                       | hardening (F-5)              |
| Secrets                   | key in the browser bundle, git history, `.env` files                                                                   | no finding                   |

Five findings, all fixed. The worst one (F-2, medium) let any visitor make the server spend the paid CoinGecko plan without limit.

## Threat model

Promises the product makes, each one attacked:

1. Coins keep their cost only when they move between wallets the person proved or marked as theirs.
2. A link cannot claim a signature it does not have; the server checks every one again.
3. A signed report can be checked by anyone, and any change after signing shows.
4. A memo transaction counts only if the main wallet signed it and it holds this report's fingerprint.
5. The CoinGecko key never reaches the browser.
6. Nothing is stored about the person.

Attackers assumed: an anonymous visitor with a crafted link; a person who wants a lower tax figure; someone passing a report to an accountant as more proven than it is; a judge reading the public repository.

## Checks by area

**Ownership** (`apps/web/lib/ownership.ts`, `group-url.ts`). The ownership message names both the wallet and the main wallet, so a signature only rebuilds the group it was made for. A junk or copied signature leaves the wallet unproven and unread (`test/security/marked-wallets.test.ts`, `test/ownership.test.ts`). Groups are capped at 8 wallets, links at 4,000 characters, labels at 24 letters, digits, spaces and `._-`.

**Report signature** (`lib/report-hash.ts`, `report-check.ts`). The fingerprint covers the pack, each wallet with its proof, every sale and the totals, including other income. When the sales behind a signed fingerprint differ, the report reads as changed, and the Nigeria and UK readings of one group give different fingerprints; a signature from another key does not match (`test/report-sign.test.ts`, `test/uk-report.test.ts`).

**Memo** (`lib/memo.ts`). A memo counts only when the transaction succeeded, the main wallet is a signer, and a Memo program instruction holds exactly `Owo Ledger report <fingerprint>` (`test/memo.test.ts`).

**Cost of a request** (`packages/sources`, `lib/budget.ts`, `lib/live.ts`). See F-2 and F-3.

**Browser.** React escapes every label and fingerprint. CSV cells that start with `=`, `+`, `-`, `@`, tab or carriage return get a leading quote (`test/export.test.ts`).

**Secrets.** The CoinGecko key and RPC URL are read only in server modules marked `server-only`; a search of the built browser chunks finds neither.

## Findings

| ID  | Severity | What was wrong and its impact                                                                                                                                                                                                                                                                         | How it was shown                                                                             | Fix                                                                                                                                                                         | Re-verified                                             |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| F-1 | Low      | A wallet marked as the person's without a signature carries cost into a signed report (by design), but `/verify` said only "Signature checks out", and the README and landing page said unsigned wallets count as someone else's. A report leaning on a stranger's wallet could pass as fully proven. | `test/security/marked-wallets.test.ts`: a marked stranger's wallet reads as the person's     | `/verify` lists every wallet with how it was proven; copy says what happens to signed, marked and unproven wallets (dbcc5cb)                                                | test passes; landing page text checked on a local build |
| F-2 | Medium   | Any visitor could open a link with 8 random wallets (marked, no signature needed) and the server paged CoinGecko and Solana RPC without end for each. A busy wallet alone never finished; repeated links could use up the paid plan for everyone.                                                     | `packages/sources/test/security/history-limits.test.ts` hung on endless pages before the fix | 40 pages per 30 day window, SOL moves from the newest 500 transactions with a notice, 16 new wallets per visitor and 300 in total per hour; read wallets are free (bba3e25) | exploit tests pass; `test/budget.test.ts`               |
| F-3 | Low      | `/api/blockhash` made one RPC call per request from anyone, and the memo cache grew with every transaction a link named.                                                                                                                                                                              | read from the code: one `getLatestBlockhash` per request, `Map` with no bound                | one shared blockhash for 10 seconds, failures not kept; memo cache capped at 500 (8a5c2e0)                                                                                  | `test/blockhash.test.ts`: 100 requests, 1 RPC call      |
| F-4 | Medium   | `/verify` dropped the other income parameter from a pasted link, so every report signed with income entered read as "changed after signing".                                                                                                                                                          | `test/verify-link.test.ts`                                                                   | one list of report parameters next to the signature check, including `oi` (10b2cce)                                                                                         | test passes; local build                                |
| F-5 | Info     | Report links hold addresses, labels and signatures; pages that ask a wallet to sign could be framed. Browsers already trim cross-site referrers, so no leak was shown.                                                                                                                                | headers read with curl                                                                       | `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff` (d36befe)                                                                      | curl on a local production build                        |

## Limitations

- No deployed site, real wallet or mainnet transaction was attacked; the memo flow was built and signed in tests only. These need a re-run after deploy.
- The wallet budget lives in one server's memory. It resets on restart and is counted per instance, and the visitor is the address the host reports (`x-real-ip`, then `x-forwarded-for`), which a client can spoof behind some proxies. The total per hour still holds.
- The memo check trusts the configured RPC endpoint and its cluster. Pointed at devnet, a devnet memo would pass.
- A person can enter any other income, and can mark any wallet as theirs. The report shows both; it cannot check them.
- CoinGecko's prices and the CBN and HMRC rate tables are trusted as published.
- No other model or outside scanner was used.
