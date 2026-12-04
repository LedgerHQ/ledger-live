---
"@ledgerhq/live-signer-evm": minor
"@ledgerhq/live-common": minor
---

Remove the unused legacy EVM signer and its `hw-app-eth` dependency: the EVM signers require a DMK transport and throw `DmkTransportRequired` otherwise, and `EvmSigner` no longer has `setLoadConfig`, `clearSignTransaction` or a resolution config argument
