---
"@ledgerhq/live-common": minor
"@ledgerhq/types-live": minor
---

Sign the exact bytes of an EVM personal_sign message that is not valid UTF-8 instead of a lossy re-encoding, and reject such messages for families that cannot sign raw bytes
