# @domain/entity-key-ring

> [!CAUTION]
> **Status: UNSTABLE.** New package, not published yet. Both apps mount it.

The key ring state of this instance, and the state part of Ledger Sync: the `trustchain` slice that
both apps mount and persist, its Zod schema, and the selectors features read. Ledger Sync is
`@features/platform-key-ring` (trust), `@features/platform-wallet-sync` (data) and
`@features/platform-ledger-sync` (product logic) on this package and `@domain/entity-wallet-sync`.
This package depends on none of them: the trust package reads and writes it, the others read it
through its selectors.

- `keyRingSlice`, its reducer (default export) and actions: import, reset, set key tree, set member
  key. The slice keeps the Redux key `trustchain` and the persisted shape of Ledger Sync v1
  (`trustchain: { rootId, walletSyncEncryptionKey, applicationPath }`,
  `memberCredentials: { pubkey, privatekey }`), so app data reloads unchanged. A schema test pins
  the field names and the JSON.
- Semantic selectors for features: `selectIsKeyRingMember`, `selectIsLedgerSyncActive`,
  `selectKeyRingTreeId`, `selectHasKeyRingMemberKey`.
- `selectKeyRingSecrets` returns the member key and the Ledger Sync key. Only
  `@features/platform-key-ring` reads it.
- `isKeyRingAction` matches the slice's actions, for the persistence trigger.

Key generation and the boot import of persisted data belong to `@features/platform-key-ring`,
which dispatches this slice's actions. The slice ignores the v1 `TRUSTCHAIN_STORE_*` actions.

Mocks: `@domain/entity-key-ring/schema.mock` and `@domain/entity-key-ring/slice.mock`.
