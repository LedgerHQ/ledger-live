---
"@ledgerhq/transaction-observability": minor
---

Report `earn_transaction_*` for the Lombard and Midas stake programs (LIVE-42920).

`lombard` and `midas` are now on the staking-app allow list and in the built-in stake-program list. The Earn live-app redirects BTC deposits to Lombard and Midas deposits to Midas, and never signs them, so no event existed for them. A Bitcoin transaction has no staking action, and the Midas calls are not mapped yet. They report `transaction_type: unknown`, with the selector in `raw_transaction_type` for contract calls. Neither app reports a `staking_method`.
