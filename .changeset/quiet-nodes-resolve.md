---
"@ledgerhq/coin-sui": major
"@ledgerhq/live-common": major
"@ledgerhq/types-live": minor
"@shared/env": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Drive coin-sui by the coin config: the bridges, the address resolver and the api take a Context, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty. `getPreloadStrategy` may return a promise.
