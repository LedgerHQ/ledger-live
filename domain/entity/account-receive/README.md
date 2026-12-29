# @domain/entity-account-receive

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

The `receive` kind: the address an account receives on, and how the device confirms it. Whether it may receive yet is [`account-gate`](../account-gate)'s.

## Data

The Receive screen reads `receive` to display the address. On Tezos, the coin-module source can
answer from the descriptor alone. The same screen reads `receiveNotices` for the optional
delegation warning. FullSync computes it from locally stored pending and confirmed operations.
An incoming transfer can clear the warning while the screen is open, so the screen watches
the notice and refreshes it independently. The address stays available if that read is slow
or fails. Closing the screen releases the subscription.

Hedera's automatic token association flag travels in `receive` because FullSync reads it from
the same account snapshot as the address.

```ts
// AccountDataRegistry
receive: { query: undefined; result: AccountReceive };
receiveNotices: { query: undefined; result: AccountReceiveNotices };

type AccountReceive = ReceiveAddress & {
  isAutoTokenAssociationEnabled?: boolean; // Hedera
  shielded?: ReceiveAddress; // a private second address (Zcash)
};

type ReceiveAddress = {
  address: Address; // what a sender pays to, rotates on utxo
  verification?: // absent: the device cannot confirm it
    | { type: "address"; path: DerivationPath; address: Address } // device derives and shows it
    | { type: "addressConfirmation"; path: DerivationPath; address: Address } // device is given it (Concordium)
    | { type: "shieldedAddress"; path: DerivationPath; address: Address } // shielded derivation (Zcash)
    | { type: "publicKey"; path: DerivationPath; publicKey: string }; // device only knows a key (Hedera)
  memo?: { type: "text" | "tag" | "typed" }; // XRP tag, Stellar typed memo…
};

// state.accountReceives
{
  "6f1c…": {
    revision: 3,
    receive: {
      address: "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh",
      verification: { type: "address", path: "m/44h/144h/0h/0/0", address: "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh" },
      memo: { type: "tag" },
    },
  },
}
```

## Usages

### Receive screen: show and verify the address

```mermaid
sequenceDiagram
  participant VM as receive screen VM
  participant H as useAccountData
  participant S as accountReceives
  participant D as device action
  VM->>H: ("receive", accountUUID)
  VM->>S: selectAccountReceive(accountUUID)
  S-->>VM: AccountReceive
  Note over VM: address and QR code, memo hint when memo is set
  opt verification present
    VM->>D: verification.type at verification.path
    D-->>VM: user confirmed on device
  end
  Note over VM: no verification: unverified address warning
```

### Zcash: transparent or shielded

```mermaid
sequenceDiagram
  participant VM as receive screen VM
  participant S as accountReceives
  participant D as device action
  VM->>S: selectAccountReceive(accountUUID)
  S-->>VM: { address, verification, shielded }
  Note over VM: user picks shielded
  VM->>D: shielded.verification, type shieldedAddress
```

The receive screen reads this kind with the gates: see [`useReceiveScreenData`](../../../features/flow/receive/src/screens/ReceiveAddress/useReceiveScreenData.ts).

The two kinds are mounted at `accountReceives` and `accountReceiveNotices`. Read status in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
