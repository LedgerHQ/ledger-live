---
"@ledgerhq/coin-tron": minor
---

Report in `getBlock` the TRX and TRC10 a smart contract call moves besides its own transfer: the value its sender attaches (`call_value`, `call_token_value`, a created contract's endowment), as a transfer to the contract, and the value the contracts move during a successful transaction (internal transactions), as transfers between them and their recipients
