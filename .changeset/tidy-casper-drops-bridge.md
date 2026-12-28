---
"@ledgerhq/coin-casper": major
"@ledgerhq/coin-tester-casper": minor
"@ledgerhq/live-common": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Remove the Casper old bridge and its `config_casper_generic_bridge` kill switch, so Casper always uses the generic coin framework bridge. `@ledgerhq/coin-casper` drops the `./bridge` and `./test` exports. The Casper transaction, device fields, signer and message signing move from `@ledgerhq/coin-casper` into live-common.
