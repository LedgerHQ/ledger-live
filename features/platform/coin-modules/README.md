# @features/platform-coin-modules

> [!CAUTION]
> **Status: UNSTABLE.** Proof of concept for the coin-family registry and contracts.

Provides wallet-side contracts owned by Coin Integration in the new monorepo layers:

- `createCoinFamilyRegistry`: family/currency registry decoupled from `libs/ledger-live-common`.
- `toModuleAccountDescriptor`: maps edge descriptors (`{ key, path }`) to `account-module-framework` descriptors, with the derivation mode and index the caller resolves.
- `CoinSignerPort`: generic hardware signing port keyed by `AccountUUID`.
- `LOCAL_ONLY_NETWORKS` / `isLocalOnlyNetwork` / `AccountSecretProvider`: privacy guards for local-only chains.
- `AccountStoresOf` / `createMemoryAccountStores`: the `StateStore` and `HistoryStore` of each account. The package never calls `@shared/storage`: persisted stores come from the app, through Redux and the shared persistence.
- `accountModuleDataSlice` / `createReduxAccountStores`: the account stores kept in Redux, keyed by `AccountUUID`, as JSON (state as `Versioned`, history as `JsonOperation` by id): the only copy, for the shared persistence to write. `connectAccountModuleData` drops an account's data once the wallet removes the account; data restored before the accounts are listed stays. The apps use these stores while the `accountModuleAccountSource` flag is on, memory stores otherwise.
- `createAccountLock`: runs the tasks of one account one after the other, other accounts in parallel.
