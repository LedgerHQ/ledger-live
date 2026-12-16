# @ledgerhq/live-signer-evm

## 0.26.0

### Minor Changes

- [#26050](https://github.com/LedgerHQ/ledger-live/pull/26050) [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop asking users to enable blind signing when the Ethereum app rejects transaction data with blind signing already on, when signing through DmkSignerEth

### Patch Changes

- Updated dependencies [[`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52)]:
  - @ledgerhq/live-dmk-shared@0.44.0

## 0.26.0-next.0

### Minor Changes

- [#26050](https://github.com/LedgerHQ/ledger-live/pull/26050) [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop asking users to enable blind signing when the Ethereum app rejects transaction data with blind signing already on, when signing through DmkSignerEth

### Patch Changes

- Updated dependencies [[`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52)]:
  - @ledgerhq/live-dmk-shared@0.44.0-next.0

## 0.25.0

### Minor Changes

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25989](https://github.com/LedgerHQ/ledger-live/pull/25989) [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused dependencies: live-common from live-dmk-desktop, @shared/env from live-dmk-mobile, ledger-wallet-framework from live-signer-evm and live-signer-solana, and types-live from live-signer-solana dev dependencies

- [#26021](https://github.com/LedgerHQ/ledger-live/pull/26021) [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the unused legacy EVM signer and its `hw-app-eth` dependency: the EVM signers require a DMK transport and throw `DmkTransportRequired` otherwise, and `EvmSigner` no longer has `setLoadConfig`, `clearSignTransaction` or a resolution config argument

### Patch Changes

- Updated dependencies [[`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791)]:
  - @ledgerhq/live-dmk-shared@0.43.0

## 0.25.0-next.0

### Minor Changes

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25989](https://github.com/LedgerHQ/ledger-live/pull/25989) [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused dependencies: live-common from live-dmk-desktop, @shared/env from live-dmk-mobile, ledger-wallet-framework from live-signer-evm and live-signer-solana, and types-live from live-signer-solana dev dependencies

- [#26021](https://github.com/LedgerHQ/ledger-live/pull/26021) [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the unused legacy EVM signer and its `hw-app-eth` dependency: the EVM signers require a DMK transport and throw `DmkTransportRequired` otherwise, and `EvmSigner` no longer has `setLoadConfig`, `clearSignTransaction` or a resolution config argument

### Patch Changes

- Updated dependencies [[`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791)]:
  - @ledgerhq/live-dmk-shared@0.43.0-next.0

## 0.24.8

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/live-dmk-shared@0.42.0
  - @ledgerhq/hw-app-eth@7.14.1

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
