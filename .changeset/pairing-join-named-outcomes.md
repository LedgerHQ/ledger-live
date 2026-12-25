---
"@features/platform-ledger-sync": minor
---

The `start` of `useLedgerSyncPairingJoin` resolves a `LedgerSyncPairingJoinOutcome` for each way it ends: `joined`, `failed`, `dropped` or `superseded`, instead of `true` or `undefined` for success and a handled failure
