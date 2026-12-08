# @features/platform-wallet-sync

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Platform-level orchestration for Ledger Live wallet synchronisation.

Wires together `@shared/cloud-sync` (network), `@shared/cloud-sync-module` (aggregation) and the domain entity modules into a runnable watch loop. Exports:

- `createWalletSyncWatchLoop` — drives push/pull cycles using a `CloudSyncSDKInterface`
- `makeSaveNewUpdate` / `makeLocalIncrementalUpdate` — helpers for processing incoming sync events and dispatching Redux actions
- `trustchainLifecycle` / `liveSlug` — lifecycle hooks called on trustchain rotation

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
