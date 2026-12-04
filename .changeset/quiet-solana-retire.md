---
"@ledgerhq/live-signer-solana": minor
"@ledgerhq/live-common": minor
"@ledgerhq/types-live": minor
"@shared/feature-flags": minor
"ledger-live-desktop": minor
"live-mobile": minor
"@ledgerhq/wallet-cli": minor
---

Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise
