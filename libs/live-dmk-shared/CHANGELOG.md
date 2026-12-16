# @ledgerhq/live-dmk

## 0.44.0

### Minor Changes

- [#26239](https://github.com/LedgerHQ/ledger-live/pull/26239) [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an opt-in autoConnect input to connectNewDevice that connects to the only available device

- [#25928](https://github.com/LedgerHQ/ledger-live/pull/25928) [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Locked, Device Busy and Disconnected screens for Connect App errors that showed the generic error screen, and track the error that reported a disconnection

- [#26301](https://github.com/LedgerHQ/ledger-live/pull/26301) [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a) Thanks [@Justkant](https://github.com/Justkant)! - Support `allowNonOnboardedDevice` and `requireSecureConnection` in `ensureAppReady` and `ConnectAppDeviceAction`

- [#25846](https://github.com/LedgerHQ/ledger-live/pull/25846) [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Track device flow errors after the app is ready with `deviceflow_intent_failed` and `deviceflow_intent_aborted`, and add the error to the Unknown Intent Error and Invalid State page events

## 0.44.0-next.0

### Minor Changes

- [#26239](https://github.com/LedgerHQ/ledger-live/pull/26239) [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an opt-in autoConnect input to connectNewDevice that connects to the only available device

- [#25928](https://github.com/LedgerHQ/ledger-live/pull/25928) [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Locked, Device Busy and Disconnected screens for Connect App errors that showed the generic error screen, and track the error that reported a disconnection

- [#26301](https://github.com/LedgerHQ/ledger-live/pull/26301) [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a) Thanks [@Justkant](https://github.com/Justkant)! - Support `allowNonOnboardedDevice` and `requireSecureConnection` in `ensureAppReady` and `ConnectAppDeviceAction`

- [#25846](https://github.com/LedgerHQ/ledger-live/pull/25846) [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Track device flow errors after the app is ready with `deviceflow_intent_failed` and `deviceflow_intent_aborted`, and add the error to the Unknown Intent Error and Invalid State page events

## 0.43.0

### Minor Changes

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25752](https://github.com/LedgerHQ/ledger-live/pull/25752) [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the DMK secure channel error type as `subErrorCause`, so a network failure and a server error are told apart

- [#25748](https://github.com/LedgerHQ/ledger-live/pull/25748) [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the cause of wrapped device errors as `subErrorCause` on `deviceflow_failed` and `deviceflow_aborted`

## 0.43.0-next.0

### Minor Changes

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25752](https://github.com/LedgerHQ/ledger-live/pull/25752) [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the DMK secure channel error type as `subErrorCause`, so a network failure and a server error are told apart

- [#25748](https://github.com/LedgerHQ/ledger-live/pull/25748) [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the cause of wrapped device errors as `subErrorCause` on `deviceflow_failed` and `deviceflow_aborted`

## 0.42.0

### Minor Changes

- [#25367](https://github.com/LedgerHQ/ledger-live/pull/25367) [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the Device UX V2 analytics events of the connectivity screen, alone and in the Add mode of the device list

- [#25368](https://github.com/LedgerHQ/ledger-live/pull/25368) [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the Device UX V2 analytics events of the My Wallet device list

- [#25205](https://github.com/LedgerHQ/ledger-live/pull/25205) [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - `connectKnownOrNewDevice` takes an optional `onAddNewDevice`: Add calls it instead of opening the Add mode

### Patch Changes

- Updated dependencies [[`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad)]:
  - @domain/entity-client-identity@0.7.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
