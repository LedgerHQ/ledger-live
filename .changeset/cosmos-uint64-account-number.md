---
"@ledgerhq/coin-cosmos": patch
---

Sign transactions for accounts numbered above 2^53 - 1. `CosmosAPI.getAccount` returns `accountNumber` as its exact decimal string instead of a rounded `number`, and `craftTransaction` writes it into the Amino sign doc as a uint64, where `makeSignDoc` from `@cosmjs/amino` 0.36 threw "Input not in int53 range". XION numbers every account created since its v32 upgrade from 2^63.
