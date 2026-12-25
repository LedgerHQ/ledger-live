---
"@ledgerhq/coin-tron": minor
---

Report in `listOperations` the TRX and TRC10 moved to or from the account by smart contract calls: the value a successful call attaches, as an `OUT` operation of the sender carrying the transaction's fee, and the value contracts move, read from TronGrid's internal-transactions endpoint (one receipt per transaction, entries that move nothing skipped), as `IN`/`OUT` operations with no fee, including in transactions the account did not send (a contract's SELFDESTRUCT naming it as beneficiary). Only the TRX ones moved by contracts carry `details.internal: true`; a TRC10 one is a plain operation of its token (`details.ledgerOpType`), since consumers add every `internal` operation to the native balance. Creation endowments are reported by `getBlock` only
