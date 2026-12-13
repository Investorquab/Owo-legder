These fixtures are synthetic. They follow the response shapes in CoinGecko's API docs
(wallet trades, wallet transfers, pool OHLCV) and Solana's JSON-RPC docs, with made-up
addresses and amounts. They test parsing and paging only. Recorded real responses go in
`../recorded/` (see `scripts/record-fixtures.ts`) and replace these where they overlap.
