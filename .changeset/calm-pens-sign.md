---
"@ledgerhq/coin-filecoin": minor
---

Sign the sequence and the gas the caller provides; fee estimation now returns the gas limit as `filecoinGasLimit` instead of `gasLimit`, and its fallback carries no gas to sign and fails validation. The native balance locks what is not spendable, and validation only counts spendable funds
