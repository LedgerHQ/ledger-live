---
"@ledgerhq/wallet-cli": minor
---

`agent-intent recover` checks the agent's Ledger Sync account access once recovered and reports it as `ledgerSyncAccess` (`present`, `removed`, `unchecked` or `none`), instead of saying it is unchanged: removing an agent takes that access away, and recovery doesn't give it back.
