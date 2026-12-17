# @domain/entity-account-staking

> [!WARNING]
> **Status: STABLE** — Production-ready; API is considered stable.

The `staking` kind: the staking positions of an account and its redelegations in flight.

## Data

```ts
// AccountDataRegistry
staking: { query: undefined; result: AccountStaking };

type AccountStaking = {
  positions: AccountStakingPosition[];
  redelegations: { validatorSrcAddress: Address; validatorDstAddress: Address; amount: AmountStr; completionDate: DateTimeIso }[];
  actionFeeReserve?: AmountStr; // held back for staking fees (Solana unstake)
};

type AccountStakingPosition = {
  id: StakingPositionId;
  assetId: CryptoOrTokenCurrencyId;
  validatorAddress?: Address;
  validatorId?: string;
  validatorName?: string;
  state: "inactive" | "activating" | "active" | "deactivating" | "withdrawable";
  actions: ("delegate" | "redelegate" | "undelegate" | "claim_reward" | "withdraw")[]; // what the user may do now
  amount: AmountStr;
  pendingRewards?: AmountStr;
  completionDate?: DateTimeIso; // when activating or deactivating ends
  withdrawId?: number;
  activeAmount?: AmountStr;
  inactiveAmount?: AmountStr;
  withdrawableAmount?: AmountStr;
  lockedReserve?: AmountStr;
};

// state.accountStaking
{
  "6f1c…": {
    positions: [{
      id: "cosmos-delegation-1", assetId: "cosmos", validatorAddress: "cosmosvaloper1…", validatorName: "Ledger",
      state: "active", actions: ["redelegate", "undelegate", "claim_reward"], amount: "15000000", pendingRewards: "120334",
    }],
    redelegations: [],
  },
}
```

## Usages

### Account page: staking summary

```mermaid
sequenceDiagram
  participant VM as account page VM
  participant H as useAccountData
  participant S as accountStaking
  VM->>H: ("staking", accountUUID)
  VM->>S: selectAccountStakingSummary(accountUUID)
  S-->>VM: { delegated, activating, unbonding, withdrawable, inactive, pendingRewards }
```

### Delegations list: one row per position, its actions

```mermaid
sequenceDiagram
  participant VM as delegations VM
  participant S as accountStaking
  participant F as staking flow
  VM->>S: selectAccountStakingPositions(accountUUID)
  S-->>VM: AccountStakingPosition[]
  Note over VM: validator, state, amount, completionDate per row
  VM->>F: one of position.actions, e.g. claim_reward
  F-->>VM: operation broadcast
  VM->>VM: refresh()
```

Mounted at `accountStaking`. Read status in [`accountData`](../account-data), flow in [the account data layer](../../../docs/account-models/data-layer.md).
