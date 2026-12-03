---
"@shared/key-store": minor
"@shared/cloud-sync": minor
"@features/platform-key-ring": minor
"@features/platform-wallet-sync": minor
"@features/platform-ledger-sync": minor
"@devtools/cloud-sync": minor
"@ledgerhq/web-tools": minor
"@ledgerhq/wallet-cli": minor
"@ledgerhq/live-e2e-shared": minor
---

Cloud Sync takes an EncryptionKey of @shared/key-store instead of CloudSyncKey; a key ring stream is EncryptionKey & KeyRingAuth and passes as the key with no mapping
