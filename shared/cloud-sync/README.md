# @shared/cloud-sync

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Generic cloud sync networking layer for Ledger Live wallet synchronisation.

Provides `CloudSyncSDK`, a protocol-agnostic client that fetches, uploads and deletes encrypted wallet state on the WalletSync atomic API, and listens for real-time push notifications via WebSocket. Encryption/decryption delegates to the `CloudSyncKey` the caller passes (compress → encrypt → base64 on write; reverse on read), and each call authenticates through the `CloudSyncAuth` it passes.

Also exports `getCloudSyncApi` (low-level fetch wrapper) and `makeCipher` (standalone encrypt/decrypt helper) for callers that need finer control.

`CloudSyncKey` (a stream's location and encryption) and `CloudSyncAuth` (a function that runs a call with an access token) are the whole contract with the trust layer, and this package knows no trust protocol. The API is provisional. The v1 callers map their trustchain and SDK to a key and an auth with `v1CloudSyncKey` and `v1CloudSyncAuth` of `@features/platform-wallet-sync/legacy`.

## Related documentation

- [CloudSyncSDK](./../../docs/ledger-sync/04-cloud-sync-sdk.md) — cipher layers, atomic pull/push/delete, versioning
- [TrustchainSDK](./../../docs/ledger-sync/02-trustchain-sdk.md) — auth, members, key rotation (encryption key source)
- [The watch loop](./../../docs/ledger-sync/06-watch-loop.md) — how CloudSyncSDK drives push/pull cycles

## Code location

Moved from `libs/live-wallet/src/cloudsync/` to [`shared/cloud-sync/src/cloudsync/`](src/cloudsync/).
