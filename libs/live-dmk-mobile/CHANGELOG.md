# @ledgerhq/live-dmk-mobile

## 0.38.1

### Patch Changes

- Updated dependencies [[`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52)]:
  - @ledgerhq/live-dmk-shared@0.44.0

## 0.38.1-next.0

### Patch Changes

- Updated dependencies [[`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52)]:
  - @ledgerhq/live-dmk-shared@0.44.0-next.0

## 0.38.0

### Minor Changes

- [#25989](https://github.com/LedgerHQ/ledger-live/pull/25989) [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused dependencies: live-common from live-dmk-desktop, @shared/env from live-dmk-mobile, ledger-wallet-framework from live-signer-evm and live-signer-solana, and types-live from live-signer-solana dev dependencies

- [#25982](https://github.com/LedgerHQ/ledger-live/pull/25982) [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused device code: getBitcoinLikeInfo, openApp, uninstallLanguage, uninstallAllApps, the deviceSDK genuine check, useDeviceHasUpdatesAvailable, the reinstall configuration consent command and getActiveConnectedDevice

- [#25653](https://github.com/LedgerHQ/ledger-live/pull/25653) [`f0ac595`](https://github.com/LedgerHQ/ledger-live/commit/f0ac595bd86ece1a5104372f38358b2317ca19d2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Keep the USB sync onboarding polling when the device still processes a previous APDU, instead of showing "Couldn't connect"

### Patch Changes

- Updated dependencies [[`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791)]:
  - @ledgerhq/live-dmk-shared@0.43.0

## 0.38.0-next.0

### Minor Changes

- [#25989](https://github.com/LedgerHQ/ledger-live/pull/25989) [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused dependencies: live-common from live-dmk-desktop, @shared/env from live-dmk-mobile, ledger-wallet-framework from live-signer-evm and live-signer-solana, and types-live from live-signer-solana dev dependencies

- [#25982](https://github.com/LedgerHQ/ledger-live/pull/25982) [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused device code: getBitcoinLikeInfo, openApp, uninstallLanguage, uninstallAllApps, the deviceSDK genuine check, useDeviceHasUpdatesAvailable, the reinstall configuration consent command and getActiveConnectedDevice

- [#25653](https://github.com/LedgerHQ/ledger-live/pull/25653) [`f0ac595`](https://github.com/LedgerHQ/ledger-live/commit/f0ac595bd86ece1a5104372f38358b2317ca19d2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Keep the USB sync onboarding polling when the device still processes a previous APDU, instead of showing "Couldn't connect"

### Patch Changes

- Updated dependencies [[`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791)]:
  - @ledgerhq/live-dmk-shared@0.43.0-next.0

## 0.37.0

### Minor Changes

- [#25205](https://github.com/LedgerHQ/ledger-live/pull/25205) [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - `connectKnownOrNewDevice` takes an optional `onAddNewDevice`: Add calls it instead of opening the Add mode

- [#25010](https://github.com/LedgerHQ/ledger-live/pull/25010) [`035c34e`](https://github.com/LedgerHQ/ledger-live/commit/035c34ee6c2ccb3259cba746a2b53a3f98cf9096) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The BLE and USB transports reuse the session of a connected device before they scan, so that a legacy flow uses the session that a DMK flow opened

- [#25490](https://github.com/LedgerHQ/ledger-live/pull/25490) [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - `AppDmkSpeculosTransport` reaches Speculos through the DMK of the app for `withDevice` and reuses the session a Device Intent opened, instead of connecting a second DMK session in the middle of the flow. Mobile e2e uses it, and the mobile app DMK normalizes the Speculos OS version

### Patch Changes

- Updated dependencies [[`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1)]:
  - @ledgerhq/live-dmk-shared@0.42.0
  - @ledgerhq/live-dmk-speculos@0.14.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
