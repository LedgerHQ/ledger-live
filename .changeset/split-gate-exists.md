---
"@domain/entity-account-existence": minor
"@domain/entity-account-gate": minor
"@features/flow-receive": minor
"@features/platform-account-discovery": minor
"@features/platform-account-source-coin-module": minor
"@devtools/mock-accounts": minor
"@devtools/bindings": minor
"@devtools/account-existence": minor
"@devtools/account-gate": minor
"@devtools/account-discovery": minor
"@ledgerhq/live-common": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule
