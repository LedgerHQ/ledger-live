---
"@ledgerhq/wallet-cli": minor
---

`agent-intent recover` checks the agent's Ledger Sync account access once recovered and reports it as `ledgerSyncAccess` (`present`, `removed`, `unchecked` or `none`), instead of saying it is unchanged: removing an agent takes that access away, and recovery doesn't give it back.

Ctrl-C or a kill while `agent-intent enroll` or `recover` waits for the approval now reports the error and exits with code 1, instead of killing the process with no output.
