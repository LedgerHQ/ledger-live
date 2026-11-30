# @domain/entity-account-tron

> [!WARNING]
> **Status: UNSTABLE** — Family-specific account-data entity for Tron resources.

Family-declared kind (`tronResources`) holding Tron bandwidth, energy, and frozen TRX for Account Detail, keyed by `AccountUUID`.

## Main exports

- `TronAccountResourcesSchema`, `TronAccountResources`
- `accountTronSlice`, default reducer, `selectTronAccountResources`
- `./schema.mock`, `./slice.mock`
