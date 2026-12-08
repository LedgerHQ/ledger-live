# @domain/entity-account-existence

> [!CAUTION]
> **Status: UNSTABLE** — New package, API still being designed.

One kind, `accountExistence`: whether an account was ever used. Answering it needs the account's history, so a read syncs.

## Scope

- **Answers** whether the account was ever used.
- **Read by** account discovery, which stops on it, and by a screen that warns about an account never used (the Tron inactive-account notice).
- **Out of scope**: what blocks the account or one of its assets (`accountGate`, `assetGate`), balances (`balance`), the receive address (`receive`).

## Model

Every answer mirrors what the app decides today, so a screen moved to this kind behaves the same.

- `accountExistence`, no query, `AccountExistence`:
  - `used`: ever used, a transaction or a balance of any asset: the legacy scan's `Account.used`, what account discovery stops on. A family may rule it otherwise (Kaspa, VeChain).
- The slice keys each `AccountUUID` to `{ revision, existence }`, the older answer never replacing the newer.
- `selectAccountExistence(state, accountUUID)`. Apps mount the slice at `accountExistence`.

Not a fetch status: pending, the last error and the source stay in `accountData`. See [the account data layer](../../../docs/account-models/data-layer.md).
