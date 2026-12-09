---
"@features/platform-key-ring": minor
"@features/platform-wallet-sync": minor
---

Add the Ledger Sync trust package, and the watcher and rotation re-encryption on key ring streams, not used by any app yet. `liveSlug` is no longer exported by `@features/platform-wallet-sync/legacy`: the main entry and the new `./slug` entry export it
