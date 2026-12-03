# @domain/entity-account-name

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

RTK slice and WalletSync module for user-defined account names.

State shape: `accountNames: Map<AnyAccountId, string>` (accountId → name; keys are branded ids from `@domain/entity-account`, not plain strings). Exports `accountNamesSlice`, actions (`setAccountName`, `bulkSetAccountNames`, `setNamesForAccounts`, `initFromUserData`), selectors (`accountNameSelector`, `accountNameWithDefaultSelector`, `selectAccountNameByUUID`, `selectAccountDisplayNameByUUID`) and `accountNamesSyncModule` — a `CloudSyncDataManager` that syncs account names across devices via `@shared/cloud-sync-module`.

Names stay keyed by legacy id so the Ledger Sync payload is unchanged. `selectAccountNameByUUID` reads one by `AccountUUID` through the `legacyId` the accounts slice (`@domain/entity-account`) holds next to it; an account that only exists remotely has no name yet. `selectAccountDisplayNameByUUID` falls back to the default name of the account's index, derived from its descriptor path.

## Related documentation

- [CloudSyncDataManager](../../../docs/ledger-sync/05-wallet-sync-data-manager.md) — module contract and reconciliation
- [Cookbook: add a module](../../../docs/ledger-sync/cookbook.md) — hands-on guide for new sync modules
- [App integration](../../../docs/ledger-sync/07-app-integration.md) — how account names are wired in Redux
