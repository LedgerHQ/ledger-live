# @domain/entity-account-family-tron

> [!WARNING]
> **Status: UNSTABLE** — New account-data entity under active adoption.

Tron-only account data, keyed by `AccountUUID` under the `"tron:resources"` kind of `AccountDataRegistry`: the available energy and bandwidth, the Tron power, the votes (with their Super Representative name when known), the pending reward (in sun) and the dates of the last vote and last reward claim of an account. Frozen TRX is not carried here, it is the locked part of the native `balance` row.

## Main exports

- `ResourceUnitsSchema`, `AccountTronVoteSchema`, `AccountTronResourcesSchema`
- `accountFamilyTronSlice`, default reducer
- `selectAccountTronResources`
- `./schema.mock`
