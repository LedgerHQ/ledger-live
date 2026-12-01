---
"@ledgerhq/coin-internet_computer": major
"@ledgerhq/live-common": major
"@ledgerhq/coin-tester-internet_computer": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.
