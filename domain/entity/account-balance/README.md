# @domain/entity-account-balance

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

The `balance` kind: what each asset of an account holds, in crypto only.

## Data

```ts
// AccountDataRegistry
balance: { query: undefined; result: AccountAssetBalance[] };

type AccountAssetBalance = {
  assetId: CryptoOrTokenCurrencyId; // the native coin first, then its tokens
  balance: AmountStr; // integer string, the asset's smallest unit
  spendableBalance: AmountStr;
};

// state.accountBalances
{
  "6f1c…": [
    { assetId: "ethereum", balance: "1250000000000000000", spendableBalance: "1250000000000000000" },
    { assetId: "ethereum/erc20/usd__coin", balance: "42000000", spendableBalance: "42000000" },
  ],
}
```

## Usages

### Account page: its balance, in fiat

```mermaid
sequenceDiagram
  participant VM as account page VM
  participant H as useAccountData
  participant S as accountBalances
  participant CV as market-countervalues
  VM->>H: ("balance", accountUUID)
  H-->>S: rows of the account, replaced on each read
  VM->>S: selectAccountBalances(accountUUID)
  S-->>VM: AccountAssetBalance[]
  VM->>CV: rate of each assetId
  CV-->>VM: fiat value, joined by the VM
```

### Token page: one asset row

```mermaid
sequenceDiagram
  participant VM as token page VM
  participant H as useAccountData
  participant S as accountBalances
  VM->>H: ("balance", accountUUID)
  VM->>S: selectAccountAssetBalance(accountUUID, assetId)
  S-->>VM: { assetId, balance, spendableBalance }
```

### Add account: the balance of each scanned account

```mermaid
sequenceDiagram
  participant F as add account flow
  participant H as useAccountDataBatch
  participant R as portfolio source
  participant S as accountBalances
  F->>H: ("balance", discovered accountUUIDs)
  H->>R: one readBatch per chunk of accounts
  R-->>S: rows per accountUUID
  F->>S: selectAccountBalances(accountUUID) per row
```

Mounted at `accountBalances`. Read status in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
