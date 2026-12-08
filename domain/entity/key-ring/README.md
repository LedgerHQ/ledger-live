# @domain/entity-key-ring

> [!CAUTION]
> **Status: UNSTABLE.** New package, not published yet.

The key ring state of this instance: the `trustchain` slice, its Zod schema, and the selectors
features read. No app mounts it yet.

- `keyRingSlice`, its reducer (default export) and actions: import, reset, set key tree, set member
  key. The slice keeps the Redux key `trustchain` and the persisted shape of Ledger Sync v1
  (`trustchain: { rootId, walletSyncEncryptionKey, applicationPath }`,
  `memberCredentials: { pubkey, privatekey }`), so app data reloads unchanged. A schema test pins
  the field names and the JSON.
- Semantic selectors for features: `selectIsKeyRingMember`, `selectIsLedgerSyncActive`,
  `selectKeyRingTreeId`, `selectHasKeyRingMemberKey`.
- `selectKeyRingSecrets` returns the member key and the Ledger Sync key. Only the trust package
  reads it.
- `isKeyRingAction` matches the slice's actions, for the persistence trigger.

Key generation and the boot import of persisted data belong to the trust package, which dispatches
this slice's actions.

The slice also reduces the four v1 `TRUSTCHAIN_STORE_*` actions, matched by their type strings, so
the DevTools relay can carry writes from a v1 store into this state, and `isKeyRingAction` matches
them too. This compat goes away when the apps move to this slice.

Mocks: `@domain/entity-key-ring/schema.mock` and `@domain/entity-key-ring/slice.mock`.
