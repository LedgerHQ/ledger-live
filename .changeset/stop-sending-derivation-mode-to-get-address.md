---
"@ledgerhq/ledger-wallet-framework": minor
"@ledgerhq/live-common": minor
"@ledgerhq/coin-bitcoin": minor
"@ledgerhq/coin-canton": minor
"@ledgerhq/coin-celo": minor
"@ledgerhq/coin-hedera": minor
"@ledgerhq/coin-kaspa": minor
"@ledgerhq/live-cli": minor
---

Deprecate derivationMode in getAddress options: only the legacy seed-identifier probe still sends it, and the CLI getAddress takes --cashaddr instead of --derivationMode
