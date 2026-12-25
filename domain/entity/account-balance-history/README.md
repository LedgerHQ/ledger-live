# @domain/entity-account-balance-history

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

The `balanceHistory` kind: the balance of each asset of an account over a range, for graphs and PnL.

## Data

```ts
// AccountDataRegistry
balanceHistory: {
  query: { range: "day" | "week" | "month" | "year" | "all"; countervalue?: FiatCurrencyTicker } | undefined; // undefined = "month"
  result: { range: BalanceHistoryRange; series: AssetBalanceHistory[] }; // native coin first
};

type AssetBalanceHistory = {
  assetId: CryptoOrTokenCurrencyId;
  points: { date: DateTimeIso; balance: AmountStr; countervalues?: { [fiat]: AmountStr } }[]; // oldest first, last = current balance
};

// state.accountBalanceHistories: by account, then by range, each range from the latest answer
{
  "6f1c…": {
    week: {
      revision: 12,
      series: [{ assetId: "bitcoin", points: [
        { date: "2026-12-04T00:00:00Z", balance: "1000000", countervalues: { USD: "98000" } },
        { date: "2026-12-11T09:12:44Z", balance: "1500000", countervalues: { USD: "151500" } },
      ] }],
    },
  },
}
```

## Usages

### Account graph: switching range

```mermaid
sequenceDiagram
  participant VM as account graph VM
  participant H as useAccountData
  participant S as accountBalanceHistories
  VM->>H: ("balanceHistory", accountUUID, { range: "week", countervalue: "USD" })
  H-->>S: week series stored, other ranges kept
  VM->>S: selectAccountBalanceHistory(accountUUID, "week", "USD")
  S-->>VM: AssetBalanceHistory[] valued in USD
  Note over VM: user picks "year"
  VM->>H: ("balanceHistory", accountUUID, { range: "year", countervalue: "USD" })
  Note over H: own status per query, week stays cached
```

### Wallet graph and total balance: every account

```mermaid
sequenceDiagram
  participant VM as portfolio VM
  participant H as useAccountDataBatch
  participant S as accountBalanceHistories
  VM->>H: ("balanceHistory", all accountUUIDs, { range, countervalue })
  H-->>S: one series set per account
  VM->>S: selectWalletBalanceHistory(range, fiat)
  Note over S: undefined until every account is read
  S-->>VM: points summed per hour or day
  Note over VM: total = last point, withheld while pending or on errors
```

The full selector is in [Using account models](../../../docs/account-models/usage.md#every-account-total-balance-and-wallet-graph).

### Token graph: one asset

```mermaid
sequenceDiagram
  participant VM as token page VM
  participant S as accountBalanceHistories
  VM->>S: selectAccountAssetBalanceHistory(accountUUID, range, assetId, fiat)
  S-->>VM: AssetBalanceHistory of that asset
```

Mounted at `accountBalanceHistories`. Read status in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
