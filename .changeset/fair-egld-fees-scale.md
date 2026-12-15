---
"@ledgerhq/coin-multiversx": minor
"@ledgerhq/live-common": minor
---

Fix the MultiversX fee estimate to apply the gas price modifier and the per-byte data cost, so staking and ESDT fees are no longer overestimated, and report a custom gas limit below the data cost as a gas limit error
