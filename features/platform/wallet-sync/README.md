# @features/platform-wallet-sync

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Ledger Sync = `@features/platform-key-ring` (trust) + `@features/platform-wallet-sync` (data) + `@features/platform-ledger-sync` (product logic), with `@domain/entity-key-ring` and `@domain/entity-wallet-sync` (state). This package is the data part. Dependency direction: it depends on `@features/platform-key-ring`, `@domain/entity-wallet-sync`, `@domain/api-cloud-sync-status` and `@shared/cloud-sync*`, never on `@features/platform-ledger-sync`, which depends on it.

Platform-level orchestration for Ledger Live wallet synchronisation.

Wires together `@shared/cloud-sync` (network), `@shared/cloud-sync-module` (aggregation) and the domain entity modules into a runnable watch loop. Exports:

- `useWalletSyncWatcher` / `useKeyRingCloudSync`: the watch loop and the Cloud Sync client both apps share, on the `KeyRingClient` of `@features/platform-key-ring`; app-only pieces (data manager composition, bridge cache, save dispatches, logger) come in as ports
- `createKeyRingCloudSync`: Cloud Sync on a key ring stream: the key ring authenticates and encrypts, this package never sees a key
- `createRotationReencryption`: moves the Cloud Sync data to the new key on a key rotation; `registerRotationReencryption(client, config)` registers it on the key ring lifecycle once, at the composition root
- `useCloudSyncServiceStatus(cloudSyncApiBaseUrl, { enabled })`: the health of the Cloud Sync backend, with a result type of its own: a `state` (`disabled`, `checking` from the first render, `available`, `failed`) and a `CloudSyncServiceStatusError` (kind and HTTP status, never the url or the body); it reads `@domain/api-cloud-sync-status`, so the app registers `cloudSyncService()` of `@shared/api-services` and calls `setupListeners`. It is the one door to Cloud Sync for the Ledger Sync product package
- `makeSaveNewUpdate` / `makeLocalIncrementalUpdate`: helpers for processing incoming sync events and dispatching Redux actions
- `liveSlug`: the Cloud Sync name of the Ledger Wallet document; web-tools and the e2e CLI read it from `@features/platform-wallet-sync/slug`, which loads nothing else
- `createWalletSyncWatchLoop` / `trustchainLifecycle`: the v1 versions, unchanged, also exported by the main entry until the v1 callers are gone

`liveSlug` is declared in one place and no longer exported by `@features/platform-wallet-sync/legacy`; the main entry and `./slug` export it. No app uses the new exports yet.

## `./legacy`

`@features/platform-wallet-sync/legacy` is the single owner of the v1 trustchain mapping for Cloud Sync, which takes a `CloudSyncKey` and a `CloudSyncAuth` and knows no trust protocol:

- `V1Trustchain`, `V1MemberCredentials`, `V1TrustchainSdk`: structural copies of the v1 key ring types the callers hold
- `v1CloudSyncKey(trustchainSdk, trustchain)` / `v1CloudSyncAuth(trustchainSdk, trustchain, memberCredentials)`: the key, and the auth function, of a v1 trustchain
- `createWalletSyncWatchLoop` (takes the `trustchainSdk` next to `trustchain` and `memberCredentials`) and `trustchainLifecycle`, also exported by the main entry until the v1 callers are gone

## Related documentation

- [The watch loop](./../../docs/ledger-sync/06-watch-loop.md) — continuous sync lifecycle inside apps
- [App integration](./../../docs/ledger-sync/07-app-integration.md) — Desktop & Mobile Redux/React wiring
- [User-facing errors](./../../docs/ledger-sync/errors.md) — errors surfaced in sync hooks
- [Test strategy](./../../docs/ledger-sync/test-strategy.md) — layered testing approach

## Code location

Moved from `libs/live-wallet/src/walletsync/` (watch loop, incremental updates, trustchain lifecycle).
