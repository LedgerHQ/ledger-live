---
"@ledgerhq/ledger-wallet-framework": minor
"@ledgerhq/live-common": minor
---

Count the deposit alone as delegated for EVM staking: coin-evm's `Stake.amount` now includes the pending rewards, shown apart as `pendingRewards`. Adds the optional `BridgeApi.getDelegatedAmount`.
