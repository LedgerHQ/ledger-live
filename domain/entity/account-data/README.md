# @domain/entity-account-data

> [!CAUTION]
> **Status: UNSTABLE** — API may change while the first entities plug in.

The registry of the kinds an account can be asked for, and the status of each read. The data itself lives in each `@domain/entity-account-<kind>`.

## Data

```ts
// Empty here: each entity package adds its kind with `declare module`
interface AccountDataRegistry {
  // balance: { query: undefined; result: AccountAssetBalance[] }   ← account-balance
  // operations: { query: AccountOperationsQuery | undefined; result: AccountOperationsPage }   ← account-operation
}

type AccountDataStatus = {
  request?: { id: string; append: boolean }; // a read in flight, head or next page
  error?: { name: string; message: string }; // of the last read
  sourceId?: AccountDataSourceId; // who answered, the only one to serve the next page
  readAt?: number; // ms, when the stored head was read
  nextCursor?: string; // absent at the end
};

// state.accountData: kind → AccountUUID → accountDataQueryKey(query) → status
{
  balance: { "6f1c…": { "": { sourceId: "coin-module", readAt: 1765443164000 } } },
  operations: {
    "6f1c…": {
      '{"limit":20}': { sourceId: "portfolio", readAt: 1765443164000, nextCursor: "eyJwIjoyfQ" },
      '{"filterAsset":"ethereum/erc20/usd__coin"}': { request: { id: "r-9", append: false } },
    },
  },
}
```

## Usages

### One read: status and data from one action

```mermaid
sequenceDiagram
  participant T as fetchAccountData
  participant A as accountData
  participant E as entity slice
  T->>A: accountDataRequested(kind, accountUUID, queryKey, requestId)
  alt answered
    T->>A: accountDataReceived(…, data, sourceId, revision)
    T->>E: same action, isAccountDataReceived(kind) stores data
    Note over A: request cleared, sourceId, readAt, nextCursor set
  else failed
    T->>A: accountDataFailed(…, error)
  end
  Note over A,E: an answer whose requestId is not current is dropped
```

### Screen: pending, error, hasMore

```mermaid
sequenceDiagram
  participant VM as screen VM
  participant H as useAccountData
  participant A as accountData
  VM->>H: (kind, accountUUID, { query })
  H->>A: selectAccountDataStatus(kind, accountUUID, query)
  A-->>H: AccountDataStatus
  H-->>VM: pending, error, refresh, hasMore, loadMore
```

### A new kind

```mermaid
sequenceDiagram
  participant P as entity-account-kind
  participant R as AccountDataRegistry
  participant App as app reducers
  P->>R: declare module, kind with its query and result
  P->>P: slice matching isAccountDataReceived(kind)
  App->>App: mount the slice next to accountData
```

[`newKind.test.tsx`](../../../features/platform/account-data/src/newKind.test.tsx) does it end to end. Read flow, sources and freshness in [the account data layer](../../../docs/account-models/data-layer.md).
