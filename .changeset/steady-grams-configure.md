---
"@ledgerhq/coin-ton": major
"@ledgerhq/live-common": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.
