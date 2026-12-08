---
"@features/platform-key-ring": minor
"@features/platform-wallet-sync": minor
---

Add the Ledger Sync trust package, and the watcher, rotation re-encryption and service status on key ring streams, not used by any app yet. `liveSlug` is no longer exported by `@features/platform-wallet-sync/legacy`: the main entry and the new `./slug` entry export it
