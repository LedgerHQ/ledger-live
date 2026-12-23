# @domain/entity-account-operation

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

The `operations` kind: the operations of an account, newest first, page by page.

## Data

```ts
// AccountDataRegistry
operations: {
  query: { limit?: number; filterAsset?: CryptoOrTokenCurrencyId; countervalue?: FiatCurrencyTicker } | undefined;
  result: { operations: AccountOperation[]; nextCursor?: string }; // no nextCursor = the end
};

type AccountOperation = {
  id: OperationId;
  hash: TransactionHash;
  type: OperationType; // "IN" | "OUT" | "DELEGATE" | … as @ledgerhq/types-live
  assetId: CryptoOrTokenCurrencyId; // the asset value and fee are in
  value: AmountStr;
  fee: AmountStr;
  senders: Address[];
  recipients: Address[];
  confirmed: boolean;
  date: DateTimeIso;
  hasFailed?: boolean;
  parentId?: OperationId; // a token or internal operation is its own row
  countervalues?: { [fiat]: AmountStr }; // value at date, for the query's countervalue
};

// state.accountOperations: each row once, one window of ids per query
{
  "6f1c…": {
    byId: { "op-1": { id: "op-1", type: "IN", assetId: "ethereum/erc20/usd__coin", value: "42000000", … } },
    windows: { "": ["op-2", "op-1"], '{"filterAsset":"ethereum/erc20/usd__coin"}': ["op-1"] },
    countervalues: { "": { "op-1": { USD: "4200" } } },
    revisionById: { "op-1": 7 },
  },
}
```

## Usages

### Account page: infinite list

```mermaid
sequenceDiagram
  participant VM as account page VM
  participant H as useAccountData
  participant R as source
  participant S as accountOperations
  VM->>H: ("operations", accountUUID, { query: { limit: 20, countervalue: "USD" } })
  H->>R: head read
  R-->>S: page 1, window replaced
  VM->>S: selectAccountOperations(accountUUID, query)
  S-->>VM: AccountOperation[] with countervalues.USD
  Note over VM: scrolled to the bottom and hasMore
  VM->>H: loadMore()
  H->>R: same query, nextCursor, same source only
  R-->>S: page 2 appended to the window
```

### Token page: the operations of one asset

```mermaid
sequenceDiagram
  participant VM as token page VM
  participant H as useAccountData
  participant S as accountOperations
  VM->>H: ("operations", accountUUID, { query: { filterAsset: assetId } })
  Note over H,S: its own window, status and cursor, the account page's stays untouched
  VM->>S: selectAccountOperations(accountUUID, { filterAsset: assetId })
```

### Operation details

```mermaid
sequenceDiagram
  participant VM as operation details VM
  participant S as accountOperations
  VM->>S: selectAccountOperation(accountUUID, operationId)
  S-->>VM: the row, whatever query read it, without countervalues
```

Mounted at `accountOperations`. Read status and `nextCursor` in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
