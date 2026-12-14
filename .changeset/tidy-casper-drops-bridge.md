---
"@ledgerhq/coin-casper": minor
"@ledgerhq/coin-tester-casper": minor
"@ledgerhq/live-common": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Remove the Casper old bridge and its `config_casper_generic_bridge` kill switch, and move the Casper transaction, device fields, signer and message signing from `@ledgerhq/coin-casper` into live-common.
