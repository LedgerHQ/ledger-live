# @domain/entity-account-gate

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

Two kinds: `accountGate`, what the account must do on chain before it transacts, and `assetGate`, what it must do before it holds one asset.

## Data

```ts
// AccountDataRegistry
accountGate: { query: undefined; result: { gate: AccountGate | null } };
assetGate: { query: { assetId: CryptoOrTokenCurrencyId }; result: { assetId; gate: AssetGate | null } };

type AccountGate = { type: "onboarding" }; // Canton, Concordium: neither receive nor send yet
type AssetGate = { type: "activation" }; // trustline, opt-in, association: Hedera, Algorand, Stellar, XRP. Never on the native coin

// state.accountGate: one entry per read, the newer answer wins
{
  "6f1c…": {
    account: { revision: 4, gate: null },
    assets: {
      "hedera/hts/usdc_0.0.456858": { revision: 5, gate: { type: "activation" } },
      hedera: { revision: 5, gate: null },
    },
  },
}

receiveGate(accountGate, assetGate?): AccountGate | AssetGate | null; // onboarding first, then the asset
sendGate(accountGate): AccountGate | null;
```

## Usages

### Receive screen: may this asset be received?

```mermaid
sequenceDiagram
  participant VM as receive screen VM
  participant H as useAccountData
  participant S as accountGate
  VM->>H: ("accountGate", accountUUID)
  VM->>H: ("assetGate", accountUUID, { query: { assetId } })
  VM->>S: selectAccountGate, selectAssetGate(accountUUID, assetId)
  S-->>VM: { gate }, { assetId, gate }
  VM->>VM: receiveGate(account, asset)
  alt onboarding
    Note over VM: onboard flow first
  else activation
    Note over VM: activate the token first
  else null
    Note over VM: show the address, see account-receive
  end
```

### After onboarding or activation: wait for the chain

```mermaid
sequenceDiagram
  participant VM as receive screen VM
  participant H as useAccountData
  participant S as accountGate
  Note over VM: user activated the token
  loop every 10 s, up to 6 times, while a gate stays
    VM->>H: refresh() of accountGate and assetGate
    H-->>S: newer revision replaces the entry
  end
  Note over VM: gate null: show the address
```

### Send: is the account allowed to send?

```mermaid
sequenceDiagram
  participant VM as send flow VM
  participant S as accountGate
  VM->>S: selectAccountGate(accountUUID)
  VM->>VM: sendGate(result)
  Note over VM: onboarding blocks the send
```

Mounted at `accountGate`. Read status in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
