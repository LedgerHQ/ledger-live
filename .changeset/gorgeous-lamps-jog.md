---
"@ledgerhq/coin-multiversx": minor
"@ledgerhq/live-common": minor
"ledger-live-desktop": minor
---

- coin-multiversx: add the generic staking mode names to `MultiversXTransactionMode` and persist the delegation contract in the operation `extra`
- live-common: add `useMultiversXProviders` and `useMultiversXRandomizedProviders`, which load the MultiversX providers from the configured delegation API
- desktop: write the generic staking mode names in the MultiversX staking flows, read the providers without the legacy preload, and show the provider from `extra.contract` in the operation details
