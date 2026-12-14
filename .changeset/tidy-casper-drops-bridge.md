---
"@ledgerhq/coin-casper": minor
"@ledgerhq/coin-tester-casper": minor
"@ledgerhq/live-common": minor
---

Remove the Casper old bridge and its `config_casper_generic_bridge` kill switch: Casper always uses the generic coin framework bridge. `@ledgerhq/coin-casper` drops the `./bridge` and `./test` exports.
