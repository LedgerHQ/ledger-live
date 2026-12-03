---
"@ledgerhq/coin-cosmos": patch
---

Return `tx.feesPayer` from `listOperations`, as `getBlock` already does (fee granter, else fee payer, else the signer of the first message), so a transaction's fee payer does not depend on which endpoint returns it
