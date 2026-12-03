# @domain/entity-account-status

> [!CAUTION]
> **Status: UNSTABLE** — New package, API still being designed.

Three kinds, read apart: `accountStatus`, whether an account was ever used and what it must do on chain before it transacts; `accountGate`, that gate alone, which most families answer without a sync since `used` may take one; and `assetStatus`, what it must do before it holds one asset.

## Scope

- **Answers** whether the account was ever used, the account gate that blocks receiving or sending, and per asset the gate that blocks holding it.
- **Read by** the receive screen through `accountGate` and `receiveGate`, the send gate through `sendGate`, and account discovery through `used`.
- **Out of scope**: the receive address and its verification (`receive`), balances, Zcash per address included (`balance`), staking and delegation, Tezos delegated included (a staking kind), memo or tag (`receive` or the family).
- **A new gate** is a chain precondition that blocks an action on the account or on an asset, never data nor a display preference.

## Model

Every answer mirrors what the app decides today, so a screen moved to these kinds behaves the same.

- `accountStatus`, no query, `AccountStatus`:
  - `used`: ever used, a transaction or a balance of any asset: the legacy scan's `Account.used`, what account discovery stops on.
  - `gate`, null when none:
    - `{ type: "onboarding" }`: Canton and Concordium while the account is not activated on the network, as their add-account and onboard flows decide. It can neither receive nor send.
    - Not a gate: `Account.readiness` (Tezos `unrevealed`, Sei `activationRequired`). A send reveals a Tezos account; only Perps `getReadinessError` blocks on it.
- `assetStatus`, query `{ assetId }` (a token of the account's network or its native coin), result `{ assetId, status }`, `AssetStatus`:
  - `gate`, null when there is no gate, always for the native coin and for a family without activation:
    - `{ type: "activation" }`, how to activate is the family's (a trustline, an opt-in, an association, an MPT authorization), as coin-modules ADR-079 leaves it:
      - Hedera: `isTokenAssociationRequired`, the receive-with-association condition.
      - Algorand and Stellar: no token account for it, as the opt-in and add-asset selectors decide.
      - XRP: no token account with `xrpResources`, as the add-token `filterTokenOptions` decides. A token of a standard the sync does not read has no gate, as the app offers no activation for it.
  - Known gaps, kept for compatibility until the coin module `getAssetStatus`: a hidden token has no token account, so it answers activation; a generic sync keeps a removed Stellar trustline as a token account, so it answers none; Hedera counts only unlimited automatic association.
  - A token of another network is an error, not a gate.
- Activation can be lost: an account or an asset can go back to a gate, so no answer is final.
- `accountGate`, no query, `AccountGateStatus`: `{ gate }` as in `accountStatus`, stored apart from it.
- The slice keys each `AccountUUID` to `{ account?, gate?, assets }`, each entry with its own revision, the older answer never replacing the newer. `assets` fills one asset read at a time.
- `receiveGate(account, asset?)` stops on onboarding, then on the asset gate. `sendGate(account)` stops on the account gate. Both take an `AccountGateStatus`, so an `AccountStatus` too.
- `selectAccountStatus(state, accountUUID)`, `selectAccountGate(state, accountUUID)` and `selectAssetStatus(state, accountUUID, assetId)`. Apps mount the slice at `accountStatus`.

Not a fetch status: pending, the last error and the source stay in `accountData`. See [the account data layer](../../../docs/account-models/data-layer.md).
