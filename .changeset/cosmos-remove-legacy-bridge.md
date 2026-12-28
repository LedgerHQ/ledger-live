---
"@ledgerhq/coin-cosmos": minor
"@ledgerhq/coin-tester-cosmos": minor
"@ledgerhq/live-common": minor
---

Remove the Cosmos legacy bridge, now that the family is served by the generic coin framework: the account and currency bridges, the preload, the synchronisation, `getTransactionStatus`, `signOperation`, `prepareTransaction`, `updateTransaction`, `estimateMaxSpendable`, the formatters and the history helpers of `CosmosAPI` only they used are deleted. `axios` goes with them. `@ledgerhq/live-common/families/cosmos/setup` no longer exports `bridge` and keeps installing the Cosmos coin config. The deterministic tester runs the generic adapter alone.
