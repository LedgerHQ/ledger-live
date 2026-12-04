# @domain/entity-account-staking

> [!WARNING]
> **Status: UNSTABLE** — New account-data entity under active adoption.

Normalized staking positions and in-flight redelegations of an account, keyed by `AccountUUID` under the `"staking"` kind of `AccountDataRegistry`.

## Main exports

- `AccountStakingSchema`, `AccountStakingPositionSchema`, `AccountRedelegationSchema`
- `accountStakingSlice`, default reducer
- `selectAccountStaking`, `selectAccountStakingPositions`, `selectAccountStakingSummary`
- `./schema.mock`, `./slice.mock`
