---
"@ledgerhq/wallet-cli": minor
---

`agent-intent enroll --app-url ledgerwallet://agent-intent/` hands the enrollment to Ledger Wallet and keeps that link on the profile (`appUrl` in `show` and `list --output json`), so its review links and `recover` open Ledger Wallet too; review links stay on the profile's app whatever host the service returns. Update `@ledgerhq/agent-intent-sdk` to 0.6.1.
