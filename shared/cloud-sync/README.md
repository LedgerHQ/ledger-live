# @shared/cloud-sync

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Generic cloud sync networking layer for Ledger Live wallet synchronisation.

Provides `CloudSyncSDK` — a protocol-agnostic client that fetches, uploads and deletes encrypted wallet state on the WalletSync atomic API, and listens for real-time push notifications via WebSocket. Each call takes the stream's `EncryptionKey` of `@shared/key-store` (its `id` and `path`, and its `encrypt` and `decrypt`) and a `CloudSyncAuth` (`withAuth`, which hands a token and renews an expired one): compress → encrypt → base64 on write, the reverse on read. The package knows no trust protocol.

Also exports `getCloudSyncApi` (low-level fetch wrapper) and `makeCipher` (standalone encrypt/decrypt helper) for callers that need finer control.

`EncryptionKey` and `CloudSyncAuth` are the whole contract with the trust layer. `CloudSyncAuth` is declared here, structurally, so this package imports no trust package; it is provisional and may change with LKRP v2. A key ring stream (`KeyRingStream` of `@features/platform-key-ring`, `EncryptionKey & KeyRingAuth`) is both as is. Each v1 caller maps its trustchain and SDK to a key (`rootId` to `id`) and an auth itself.

## Related documentation

- [CloudSyncSDK](./../../docs/ledger-sync/04-cloud-sync-sdk.md) — cipher layers, atomic pull/push/delete, versioning
- [TrustchainSDK](./../../docs/ledger-sync/02-trustchain-sdk.md) — auth, members, key rotation (encryption key source)
- [The watch loop](./../../docs/ledger-sync/06-watch-loop.md) — how CloudSyncSDK drives push/pull cycles

## Code location

Moved from `libs/live-wallet/src/cloudsync/` to [`shared/cloud-sync/src/cloudsync/`](src/cloudsync/).
