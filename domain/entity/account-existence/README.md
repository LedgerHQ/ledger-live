# @domain/entity-account-existence

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

The `accountExistence` kind: whether an account was ever used. Answering it syncs the account's history.

## Data

```ts
// AccountDataRegistry
accountExistence: { query: undefined; result: AccountExistence };

type AccountExistence = {
  used: boolean; // a transaction or a balance of any asset, as the legacy Account.used
};

// state.accountExistence
{ "6f1c…": { revision: 2, existence: { used: false } } }
```

## Usages

### Account discovery: the gap rule

```mermaid
sequenceDiagram
  participant D as account discovery
  participant R as account data router
  loop each derived candidate
    D->>R: read("accountExistence", descriptor, { signal })
    R-->>D: { used }
    alt used
      Note over D: emit it, reset the empty count
    else not used
      Note over D: first one offered as the new account, stop at the gap limit
    end
  end
```

Discovery reads the router directly, nothing is stored: see [`existenceThroughRouter`](../../../features/platform/account-discovery/src/host.ts).

### Receive screen: warn about an account never used

```mermaid
sequenceDiagram
  participant VM as receive screen VM
  participant H as useAccountData
  participant S as accountExistence
  Note over VM: only for a family with readsAccountExistence (Tron)
  VM->>H: ("accountExistence", accountUUID)
  VM->>S: selectAccountExistence(accountUUID)
  S-->>VM: { used: false }
  Note over VM: inactive account notice
```

Mounted at `accountExistence`. Read status in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
