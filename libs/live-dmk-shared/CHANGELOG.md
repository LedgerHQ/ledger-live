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

## 0.42.0-next.0

### Minor Changes

- [#25367](https://github.com/LedgerHQ/ledger-live/pull/25367) [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the Device UX V2 analytics events of the connectivity screen, alone and in the Add mode of the device list

- [#25368](https://github.com/LedgerHQ/ledger-live/pull/25368) [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the Device UX V2 analytics events of the My Wallet device list

- [#25205](https://github.com/LedgerHQ/ledger-live/pull/25205) [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - `connectKnownOrNewDevice` takes an optional `onAddNewDevice`: Add calls it instead of opening the Add mode

### Patch Changes

- Updated dependencies [[`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad)]:
  - @domain/entity-client-identity@0.7.0-next.0

## 0.41.0

### Minor Changes

- [#24692](https://github.com/LedgerHQ/ledger-live/pull/24692) [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f) Thanks [@benruseau](https://github.com/benruseau)! - Mobile runs the OS update through `@features/flow-device-os-update` and `@features/platform-device-os-update`. `live-dmk-shared` no longer exports the os-update API and `live-common` drops `os-update/*`.

- [#24850](https://github.com/LedgerHQ/ledger-live/pull/24850) [`a1f1062`](https://github.com/LedgerHQ/ledger-live/commit/a1f1062c50e1093d09dc5c20bd7bd9b2678f8b37) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an embedded mode to the connect new device state machine (`embedded: true`), so that a parent state machine can run it with its own discovery service, and add `EmbeddedConnectNewDeviceUIState`

- [#24866](https://github.com/LedgerHQ/ledger-live/pull/24866) [`3d9e16e`](https://github.com/LedgerHQ/ledger-live/commit/3d9e16e2de416fabd1a06e74dfc1235e4cb5c48d) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the connect known or new device state machine: it lists the known, connected and discovered devices, connects, disconnects and removes a device, and embeds the connect new device state machine to add a new device

- [#24875](https://github.com/LedgerHQ/ledger-live/pull/24875) [`cbb1cc6`](https://github.com/LedgerHQ/ledger-live/commit/cbb1cc65fb0ac744eac9fd46eee90f3fd87595fd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `connectKnownOrNewDeviceUseCase`: it returns the UI states of the connect known or new device state machine as an `Observable`, with `pause` and `resume`

- [#25009](https://github.com/LedgerHQ/ledger-live/pull/25009) [`c98e265`](https://github.com/LedgerHQ/ledger-live/commit/c98e2659c3236ec7c4664ea28393cfb1eab0e8b0) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The connectDevice and connectNewDevice state machines start the disconnection of the other devices' sessions when they connect, so that Ledger Wallet keeps one DMK session at a time. The connectNewDevice state machine uses the open session of the selected device instead of opening a second one, and no longer disconnects a session that it opened when it stops before calling onConnected

- [#24835](https://github.com/LedgerHQ/ledger-live/pull/24835) [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Save the last use time of each known device when the app saves a connection to it

- [#24884](https://github.com/LedgerHQ/ledger-live/pull/24884) [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the React exports of live-dmk-shared to a `@ledgerhq/live-dmk-shared/react` entry point so the root entry imports no React

- [#25107](https://github.com/LedgerHQ/ledger-live/pull/25107) [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: delete a token from Manage assets on mobile

## 0.41.0-next.0

### Minor Changes

- [#24692](https://github.com/LedgerHQ/ledger-live/pull/24692) [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f) Thanks [@benruseau](https://github.com/benruseau)! - Mobile runs the OS update through `@features/flow-device-os-update` and `@features/platform-device-os-update`. `live-dmk-shared` no longer exports the os-update API and `live-common` drops `os-update/*`.

- [#24850](https://github.com/LedgerHQ/ledger-live/pull/24850) [`a1f1062`](https://github.com/LedgerHQ/ledger-live/commit/a1f1062c50e1093d09dc5c20bd7bd9b2678f8b37) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an embedded mode to the connect new device state machine (`embedded: true`), so that a parent state machine can run it with its own discovery service, and add `EmbeddedConnectNewDeviceUIState`

- [#24866](https://github.com/LedgerHQ/ledger-live/pull/24866) [`3d9e16e`](https://github.com/LedgerHQ/ledger-live/commit/3d9e16e2de416fabd1a06e74dfc1235e4cb5c48d) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the connect known or new device state machine: it lists the known, connected and discovered devices, connects, disconnects and removes a device, and embeds the connect new device state machine to add a new device

- [#24875](https://github.com/LedgerHQ/ledger-live/pull/24875) [`cbb1cc6`](https://github.com/LedgerHQ/ledger-live/commit/cbb1cc65fb0ac744eac9fd46eee90f3fd87595fd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `connectKnownOrNewDeviceUseCase`: it returns the UI states of the connect known or new device state machine as an `Observable`, with `pause` and `resume`

- [#25009](https://github.com/LedgerHQ/ledger-live/pull/25009) [`c98e265`](https://github.com/LedgerHQ/ledger-live/commit/c98e2659c3236ec7c4664ea28393cfb1eab0e8b0) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The connectDevice and connectNewDevice state machines start the disconnection of the other devices' sessions when they connect, so that Ledger Wallet keeps one DMK session at a time. The connectNewDevice state machine uses the open session of the selected device instead of opening a second one, and no longer disconnects a session that it opened when it stops before calling onConnected

- [#24835](https://github.com/LedgerHQ/ledger-live/pull/24835) [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Save the last use time of each known device when the app saves a connection to it

- [#24884](https://github.com/LedgerHQ/ledger-live/pull/24884) [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the React exports of live-dmk-shared to a `@ledgerhq/live-dmk-shared/react` entry point so the root entry imports no React

- [#25107](https://github.com/LedgerHQ/ledger-live/pull/25107) [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: delete a token from Manage assets on mobile

## 0.40.0

### Minor Changes

- [#24832](https://github.com/LedgerHQ/ledger-live/pull/24832) [`3374abb`](https://github.com/LedgerHQ/ledger-live/commit/3374abbb9491f94fb98417b696b4e30c1bced021) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `isRunning` and `ignoredTransportIds` to `DeviceDiscoveryService`, and make the connect device and connect new device state machines read the discovery state from the service, so that two state machines can share one service

- [#24811](https://github.com/LedgerHQ/ledger-live/pull/24811) [`13a6d68`](https://github.com/LedgerHQ/ledger-live/commit/13a6d687f486e1fcb3001a15f437a84b26ea5609) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Emit the unknown error when a connection state machine fails while it runs, instead of freezing the UI

- [#24827](https://github.com/LedgerHQ/ledger-live/pull/24827) [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Match devices with one findMatchingDevice for connectDevice and the known devices, a BLE match by id before a match by name

### Patch Changes

- Updated dependencies [[`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b)]:
  - @domain/entity-client-identity@0.6.0

## 0.40.0-next.0

### Minor Changes

- [#24832](https://github.com/LedgerHQ/ledger-live/pull/24832) [`3374abb`](https://github.com/LedgerHQ/ledger-live/commit/3374abbb9491f94fb98417b696b4e30c1bced021) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `isRunning` and `ignoredTransportIds` to `DeviceDiscoveryService`, and make the connect device and connect new device state machines read the discovery state from the service, so that two state machines can share one service

- [#24811](https://github.com/LedgerHQ/ledger-live/pull/24811) [`13a6d68`](https://github.com/LedgerHQ/ledger-live/commit/13a6d687f486e1fcb3001a15f437a84b26ea5609) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Emit the unknown error when a connection state machine fails while it runs, instead of freezing the UI

- [#24827](https://github.com/LedgerHQ/ledger-live/pull/24827) [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Match devices with one findMatchingDevice for connectDevice and the known devices, a BLE match by id before a match by name

### Patch Changes

- Updated dependencies [[`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b)]:
  - @domain/entity-client-identity@0.6.0-next.0

## 0.39.0

### Minor Changes

- [#24607](https://github.com/LedgerHQ/ledger-live/pull/24607) [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9) Thanks [@benruseau](https://github.com/benruseau)! - Bump `@ledgerhq/device-management-kit` to 1.11.1 and `@ledgerhq/dmk-ledger-wallet` to 0.9.0, so the OS update restore ends with an out-of-memory status when the app storage restore (0x6733) or the custom lock screen upload (0x5102) runs out of memory

- [#24527](https://github.com/LedgerHQ/ledger-live/pull/24527) [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync add member and remove member Device Intents, which run the Ledger Sync SDK on the Device Intent Executor session, a `ledger_sync` source flow, and the `lwmLedgerSyncDie` and `lwdLedgerSyncDie` flags, off by default

- [#24310](https://github.com/LedgerHQ/ledger-live/pull/24310) [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade) Thanks [@benruseau](https://github.com/benruseau)! - Show when the existing backup was saved in the OS update backup selection sheet, and update its wording and icon

- [#24301](https://github.com/LedgerHQ/ledger-live/pull/24301) [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96) Thanks [@benruseau](https://github.com/benruseau)! - Offer to restart the OS update or send a report once the device has stayed disconnected for 60 seconds, and track the connection timeout

- [#24451](https://github.com/LedgerHQ/ledger-live/pull/24451) [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144) Thanks [@benruseau](https://github.com/benruseau)! - Align the OS update screens with the latest designs and add an OS update screen gallery to the debug menu

- [#24355](https://github.com/LedgerHQ/ledger-live/pull/24355) [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82) Thanks [@benruseau](https://github.com/benruseau)! - Show the OS update success screen for full, partial and out-of-memory restores, with the installed OS version and a banner about what was not reinstalled, drop the backup in every case, and track an out-of-memory restore with its own `outOfMemory` restore status

- [#24277](https://github.com/LedgerHQ/ledger-live/pull/24277) [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965) Thanks [@benruseau](https://github.com/benruseau)! - Let the user retry the OS update install after refusing it on the device, track the retry, and take the progress bar back to where an install, flash or restore starts when it restarts

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Share the device mock server session client and URL helpers in @features/platform-device-mock-server and the legacy transport in live-dmk-shared, and use them in Ledger Wallet Desktop

### Patch Changes

- Updated dependencies [[`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-client-identity@0.5.0

## 0.39.0-next.0

### Minor Changes

- [#24607](https://github.com/LedgerHQ/ledger-live/pull/24607) [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9) Thanks [@benruseau](https://github.com/benruseau)! - Bump `@ledgerhq/device-management-kit` to 1.11.1 and `@ledgerhq/dmk-ledger-wallet` to 0.9.0, so the OS update restore ends with an out-of-memory status when the app storage restore (0x6733) or the custom lock screen upload (0x5102) runs out of memory

- [#24527](https://github.com/LedgerHQ/ledger-live/pull/24527) [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync add member and remove member Device Intents, which run the Ledger Sync SDK on the Device Intent Executor session, a `ledger_sync` source flow, and the `lwmLedgerSyncDie` and `lwdLedgerSyncDie` flags, off by default

- [#24310](https://github.com/LedgerHQ/ledger-live/pull/24310) [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade) Thanks [@benruseau](https://github.com/benruseau)! - Show when the existing backup was saved in the OS update backup selection sheet, and update its wording and icon

- [#24301](https://github.com/LedgerHQ/ledger-live/pull/24301) [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96) Thanks [@benruseau](https://github.com/benruseau)! - Offer to restart the OS update or send a report once the device has stayed disconnected for 60 seconds, and track the connection timeout

- [#24451](https://github.com/LedgerHQ/ledger-live/pull/24451) [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144) Thanks [@benruseau](https://github.com/benruseau)! - Align the OS update screens with the latest designs and add an OS update screen gallery to the debug menu

- [#24355](https://github.com/LedgerHQ/ledger-live/pull/24355) [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82) Thanks [@benruseau](https://github.com/benruseau)! - Show the OS update success screen for full, partial and out-of-memory restores, with the installed OS version and a banner about what was not reinstalled, drop the backup in every case, and track an out-of-memory restore with its own `outOfMemory` restore status

- [#24277](https://github.com/LedgerHQ/ledger-live/pull/24277) [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965) Thanks [@benruseau](https://github.com/benruseau)! - Let the user retry the OS update install after refusing it on the device, track the retry, and take the progress bar back to where an install, flash or restore starts when it restarts

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Share the device mock server session client and URL helpers in @features/platform-device-mock-server and the legacy transport in live-dmk-shared, and use them in Ledger Wallet Desktop

### Patch Changes

- Updated dependencies [[`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-client-identity@0.5.0-next.0

## 0.38.0

### Minor Changes

- [#24147](https://github.com/LedgerHQ/ledger-live/pull/24147) [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump `@ledgerhq/dmk-ledger-wallet` to 0.8.0 and `@ledgerhq/device-signer-kit-solana` to 1.15.0, and keep the backup and show the out-of-memory screen when the OS update restore ends with an out-of-memory status

## 0.38.0-next.0

### Minor Changes

- [#24147](https://github.com/LedgerHQ/ledger-live/pull/24147) [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump `@ledgerhq/dmk-ledger-wallet` to 0.8.0 and `@ledgerhq/device-signer-kit-solana` to 1.15.0, and keep the backup and show the out-of-memory screen when the OS update restore ends with an out-of-memory status

## 0.37.0

### Minor Changes

- [#22763](https://github.com/LedgerHQ/ledger-live/pull/22763) [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Run device commands against Speculos when `SPECULOS_API_PORT` is set, with stable exit codes when the emulator is unreachable. `live-dmk-shared` now owns the Speculos target parsing and transport factory shared with `live-dmk-desktop`

- [#23693](https://github.com/LedgerHQ/ledger-live/pull/23693) [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c) Thanks [@sarneijim](https://github.com/sarneijim)! - Close a device session that connects after the connection attempt is cancelled

- [#23288](https://github.com/LedgerHQ/ledger-live/pull/23288) [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8) Thanks [@benruseau](https://github.com/benruseau)! - Plug the OS Update Orchestrator into My Ledger on mobile, behind the `ldmkOsUpdates` feature flag.

  - Connecting to My Ledger resolves the OS update path and stores the updates in a new `osUpdate` slice, while the connect bottom sheet stays in its loading state. A resolve failure still lands on My Ledger.
  - The OS update banner (portfolio and My Ledger) is driven by that slice and gated by device model, firmware version and USB/BLE connection. From the portfolio, it redirects to My Ledger, which reconnects the device and opens the What's new page through the `firmwareUpdate` param.
  - Confirming What's new starts the orchestrator. Once the updates are applied the slice is cleared, and a cancel or a crash reconnects through My Ledger, which resolves the path again.
  - `@ledgerhq/live-dmk-mobile` adds `getActiveConnectedDevice`, which returns the connected device of the session the transports are using, as the DMK can hold several sessions at once.
  - `@ledgerhq/live-dmk-shared` exports the `OsUpdate` type.
  - `@ledgerhq/live-common` adds an optional `onCompleted` callback to `OsUpdatesOrchestratorComponent`.

- [#23313](https://github.com/LedgerHQ/ledger-live/pull/23313) [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da) Thanks [@benruseau](https://github.com/benruseau)! - OS updates on mobile (`ldmkOsUpdates`): run the orchestrator from the bootloader sheet in My Ledger, and show a "Backup found" banner to restore or delete the backup left by an interrupted update. `live-dmk-shared` now exports `hasAnythingToRestore`.

- [#23375](https://github.com/LedgerHQ/ledger-live/pull/23375) [`77bc92f`](https://github.com/LedgerHQ/ledger-live/commit/77bc92ff77d029d570f7b2553919222ee0e598ca) Thanks [@benruseau](https://github.com/benruseau)! - Add logs to the OS updates state machines

### Patch Changes

- Updated dependencies [[`6ba7d71`](https://github.com/LedgerHQ/ledger-live/commit/6ba7d7194f8f8e3c96303537ccdf944ac7bf53a7), [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359)]:
  - @domain/entity-client-identity@0.4.0
  - @ledgerhq/types-devices@7.2.0

## 0.37.0-next.0

### Minor Changes

- [#22763](https://github.com/LedgerHQ/ledger-live/pull/22763) [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Run device commands against Speculos when `SPECULOS_API_PORT` is set, with stable exit codes when the emulator is unreachable. `live-dmk-shared` now owns the Speculos target parsing and transport factory shared with `live-dmk-desktop`

- [#23693](https://github.com/LedgerHQ/ledger-live/pull/23693) [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c) Thanks [@sarneijim](https://github.com/sarneijim)! - Close a device session that connects after the connection attempt is cancelled

- [#23288](https://github.com/LedgerHQ/ledger-live/pull/23288) [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8) Thanks [@benruseau](https://github.com/benruseau)! - Plug the OS Update Orchestrator into My Ledger on mobile, behind the `ldmkOsUpdates` feature flag.

  - Connecting to My Ledger resolves the OS update path and stores the updates in a new `osUpdate` slice, while the connect bottom sheet stays in its loading state. A resolve failure still lands on My Ledger.
  - The OS update banner (portfolio and My Ledger) is driven by that slice and gated by device model, firmware version and USB/BLE connection. From the portfolio, it redirects to My Ledger, which reconnects the device and opens the What's new page through the `firmwareUpdate` param.
  - Confirming What's new starts the orchestrator. Once the updates are applied the slice is cleared, and a cancel or a crash reconnects through My Ledger, which resolves the path again.
  - `@ledgerhq/live-dmk-mobile` adds `getActiveConnectedDevice`, which returns the connected device of the session the transports are using, as the DMK can hold several sessions at once.
  - `@ledgerhq/live-dmk-shared` exports the `OsUpdate` type.
  - `@ledgerhq/live-common` adds an optional `onCompleted` callback to `OsUpdatesOrchestratorComponent`.

- [#23313](https://github.com/LedgerHQ/ledger-live/pull/23313) [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da) Thanks [@benruseau](https://github.com/benruseau)! - OS updates on mobile (`ldmkOsUpdates`): run the orchestrator from the bootloader sheet in My Ledger, and show a "Backup found" banner to restore or delete the backup left by an interrupted update. `live-dmk-shared` now exports `hasAnythingToRestore`.

- [#23375](https://github.com/LedgerHQ/ledger-live/pull/23375) [`77bc92f`](https://github.com/LedgerHQ/ledger-live/commit/77bc92ff77d029d570f7b2553919222ee0e598ca) Thanks [@benruseau](https://github.com/benruseau)! - Add logs to the OS updates state machines

### Patch Changes

- Updated dependencies [[`6ba7d71`](https://github.com/LedgerHQ/ledger-live/commit/6ba7d7194f8f8e3c96303537ccdf944ac7bf53a7), [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359)]:
  - @domain/entity-client-identity@0.4.0-next.0
  - @ledgerhq/types-devices@7.2.0-next.0

## 0.36.0

### Minor Changes

- [#23220](https://github.com/LedgerHQ/ledger-live/pull/23220) [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Support protected Speculinho sessions in E2E. Speculos transports take the session's `bearerToken` (`SpeculosHttpTransportOpts`, `SpeculosSessionTarget`, the mobile `SpeculosTarget`; `DeviceManagementKitTransportSpeculos` and the desktop transport default to `SPECULOS_SESSION_TOKEN`) and keep a separate DMK per token. E2E acquires sessions with `protected: true` and authenticates every operator and Speculos request; the mobile e2e bridge passes the token to the app and now requires a per-run connection token. Bumps `@ledgerhq/device-transport-kit-speculos` to 1.3.0 and `@ledgerhq/speculos-device-controller` to 0.4.0.

## 0.36.0-next.0

### Minor Changes

- [#23220](https://github.com/LedgerHQ/ledger-live/pull/23220) [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Support protected Speculinho sessions in E2E. Speculos transports take the session's `bearerToken` (`SpeculosHttpTransportOpts`, `SpeculosSessionTarget`, the mobile `SpeculosTarget`; `DeviceManagementKitTransportSpeculos` and the desktop transport default to `SPECULOS_SESSION_TOKEN`) and keep a separate DMK per token. E2E acquires sessions with `protected: true` and authenticates every operator and Speculos request; the mobile e2e bridge passes the token to the app and now requires a per-run connection token. Bumps `@ledgerhq/device-transport-kit-speculos` to 1.3.0 and `@ledgerhq/speculos-device-controller` to 0.4.0.

## 0.35.0

### Minor Changes

- [#22776](https://github.com/LedgerHQ/ledger-live/pull/22776) [`d33fd72`](https://github.com/LedgerHQ/ledger-live/commit/d33fd721a5d1a9363f820738f6aadbeb0a8b3cad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the connectNewDevice state machine. It discovers devices, lets the user select one, connects to it, and reports the result, with a device not found delay and a success delay. `DeviceDiscoveryService` now exposes the `transportIds` it discovers on.

- [#22599](https://github.com/LedgerHQ/ledger-live/pull/22599) [`d819300`](https://github.com/LedgerHQ/ledger-live/commit/d819300df11d1e58ad33dbb8d0dbdb6f20c8dd93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add failureType and subError properties to Device Intent Executor deviceflow_failed and deviceflow_aborted events

- [#23178](https://github.com/LedgerHQ/ledger-live/pull/23178) [`e308deb`](https://github.com/LedgerHQ/ledger-live/commit/e308deb3e4f812f01166de17bb28c587a290b9bb) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS updates orchestrator React layer: a generic `OsUpdatesOrchestratorComponent` and `useOsUpdatesOrchestrator` hook in live-common that render platform-injected components for each step

  Add the mobile pre-checks, create backup, apply updates and restore backup components, and persist the device backup in the app storage

  Use the real components in the OS updates orchestrator debug screen

  Fix the OS updates apply step after a bootloader recovery: when the device comes back on an OS, install the first update of the resolved path from its OSU firmware instead of its final firmware, which skipped an update

- [#23121](https://github.com/LedgerHQ/ledger-live/pull/23121) [`3a45eb3`](https://github.com/LedgerHQ/ledger-live/commit/3a45eb3e29f417f24570787e76d977cefa5090d9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the optional `filterListedDevices` input to the connectNewDevice state machine. It selects the listed devices that `Discovering` shows, and a hidden device keeps its position in the list.

- [#22995](https://github.com/LedgerHQ/ledger-live/pull/22995) [`3444d16`](https://github.com/LedgerHQ/ledger-live/commit/3444d16d5159b6e415b4dd0ab4fedfbf4cbeb260) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The connectNewDevice `Connected` and `Done` UI states now carry the connected `device`, so that the UI can show the transport that was used.

- [#22765](https://github.com/LedgerHQ/ledger-live/pull/22765) [`e3e6c22`](https://github.com/LedgerHQ/ledger-live/commit/e3e6c222ddba748a7e9e03e85f5919ce8e5c28bd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Extract the device discovery service and the connectivity types shared by device connection flows into a `deviceConnectivity` folder. The discovery, connection and unknown error UI states now use the shared `ConnectivityUIStateTypes` enum. `ConnectDeviceUIStateTypes` becomes a const object that includes these shared members, so type positions use `typeof ConnectDeviceUIStateTypes.X` or the new `ConnectDeviceUIStateType` type. The device type moves to the shared part as `Device`, and connectDevice keeps `KnownDevice` as an alias of it. connectDevice behaviour is unchanged.

- [#22847](https://github.com/LedgerHQ/ledger-live/pull/22847) [`1a9b21e`](https://github.com/LedgerHQ/ledger-live/commit/1a9b21e6cc971d5e5b069cab968826b15332024b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `connectNewDeviceUseCase`, which exposes the connectNewDevice state machine as an `Observable` of UI states, and the mobile `connectNewDevice`, which discovers on RN_BLE and Speculos on iOS and also on RN_HID on Android.

- [#22950](https://github.com/LedgerHQ/ledger-live/pull/22950) [`8737f89`](https://github.com/LedgerHQ/ledger-live/commit/8737f89e2b515ab518cbcdeacc064641c6f595be) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Keep the DMK firmware distribution salt in sync with the user ID of the identities store, so DMK flows follow the progressive OS rollout on desktop and mobile

- [#22846](https://github.com/LedgerHQ/ledger-live/pull/22846) [`42d4dc2`](https://github.com/LedgerHQ/ledger-live/commit/42d4dc25044dceb9936c1907fb5ea0838fa0a64b) Thanks [@benruseau](https://github.com/benruseau)! - Add the apply updates sub-step to the OS updates orchestrator, covering the OSU install, the MCU flash loop and the final firmware install

  Wait out the device reboots each install and flash leaves behind, reconnecting under the same session id

  Add the restore backup step, which runs as the last tenth of the bar when it follows an update and on its own when there is nothing left to update

  Sync `BASE_SOCKET_URL` to the DMK secure channel WebSocket URL

- [#23056](https://github.com/LedgerHQ/ledger-live/pull/23056) [`9a39ad5`](https://github.com/LedgerHQ/ledger-live/commit/9a39ad5eeeaefff74791ec01db8c62c102b6e54a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The connectNewDevice `Discovering` UI state now keeps the devices in the order in which they were first discovered. A device that discovery no longer reports stays at its position with `isAvailable: false` and no `onSelect`. It becomes available again at the same position when discovery reports it again. The state machine takes a new `getDiscoveredDeviceKey` input to identify a device from one discovery update to the next: on mobile, a Bluetooth device by its id and a USB device by its model. Each device of the list has this `key`, to use as its row key.

### Patch Changes

- Updated dependencies [[`d1eeaab`](https://github.com/LedgerHQ/ledger-live/commit/d1eeaabf43a54a3d2c4796ea1c5b11a0b9202814), [`2b2eee6`](https://github.com/LedgerHQ/ledger-live/commit/2b2eee6a4abfb86615f3e5a628f518b5a9c58dad), [`8737f89`](https://github.com/LedgerHQ/ledger-live/commit/8737f89e2b515ab518cbcdeacc064641c6f595be)]:
  - @domain/entity-client-identity@0.3.0
  - @ledgerhq/types-devices@7.1.0

## 0.35.0-next.0

### Minor Changes

- [#22776](https://github.com/LedgerHQ/ledger-live/pull/22776) [`d33fd72`](https://github.com/LedgerHQ/ledger-live/commit/d33fd721a5d1a9363f820738f6aadbeb0a8b3cad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the connectNewDevice state machine. It discovers devices, lets the user select one, connects to it, and reports the result, with a device not found delay and a success delay. `DeviceDiscoveryService` now exposes the `transportIds` it discovers on.

- [#22599](https://github.com/LedgerHQ/ledger-live/pull/22599) [`d819300`](https://github.com/LedgerHQ/ledger-live/commit/d819300df11d1e58ad33dbb8d0dbdb6f20c8dd93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add failureType and subError properties to Device Intent Executor deviceflow_failed and deviceflow_aborted events

- [#23178](https://github.com/LedgerHQ/ledger-live/pull/23178) [`e308deb`](https://github.com/LedgerHQ/ledger-live/commit/e308deb3e4f812f01166de17bb28c587a290b9bb) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS updates orchestrator React layer: a generic `OsUpdatesOrchestratorComponent` and `useOsUpdatesOrchestrator` hook in live-common that render platform-injected components for each step

  Add the mobile pre-checks, create backup, apply updates and restore backup components, and persist the device backup in the app storage

  Use the real components in the OS updates orchestrator debug screen

  Fix the OS updates apply step after a bootloader recovery: when the device comes back on an OS, install the first update of the resolved path from its OSU firmware instead of its final firmware, which skipped an update

- [#23121](https://github.com/LedgerHQ/ledger-live/pull/23121) [`3a45eb3`](https://github.com/LedgerHQ/ledger-live/commit/3a45eb3e29f417f24570787e76d977cefa5090d9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the optional `filterListedDevices` input to the connectNewDevice state machine. It selects the listed devices that `Discovering` shows, and a hidden device keeps its position in the list.

- [#22995](https://github.com/LedgerHQ/ledger-live/pull/22995) [`3444d16`](https://github.com/LedgerHQ/ledger-live/commit/3444d16d5159b6e415b4dd0ab4fedfbf4cbeb260) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The connectNewDevice `Connected` and `Done` UI states now carry the connected `device`, so that the UI can show the transport that was used.

- [#22765](https://github.com/LedgerHQ/ledger-live/pull/22765) [`e3e6c22`](https://github.com/LedgerHQ/ledger-live/commit/e3e6c222ddba748a7e9e03e85f5919ce8e5c28bd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Extract the device discovery service and the connectivity types shared by device connection flows into a `deviceConnectivity` folder. The discovery, connection and unknown error UI states now use the shared `ConnectivityUIStateTypes` enum. `ConnectDeviceUIStateTypes` becomes a const object that includes these shared members, so type positions use `typeof ConnectDeviceUIStateTypes.X` or the new `ConnectDeviceUIStateType` type. The device type moves to the shared part as `Device`, and connectDevice keeps `KnownDevice` as an alias of it. connectDevice behaviour is unchanged.

- [#22847](https://github.com/LedgerHQ/ledger-live/pull/22847) [`1a9b21e`](https://github.com/LedgerHQ/ledger-live/commit/1a9b21e6cc971d5e5b069cab968826b15332024b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `connectNewDeviceUseCase`, which exposes the connectNewDevice state machine as an `Observable` of UI states, and the mobile `connectNewDevice`, which discovers on RN_BLE and Speculos on iOS and also on RN_HID on Android.

- [#22950](https://github.com/LedgerHQ/ledger-live/pull/22950) [`8737f89`](https://github.com/LedgerHQ/ledger-live/commit/8737f89e2b515ab518cbcdeacc064641c6f595be) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Keep the DMK firmware distribution salt in sync with the user ID of the identities store, so DMK flows follow the progressive OS rollout on desktop and mobile

- [#22846](https://github.com/LedgerHQ/ledger-live/pull/22846) [`42d4dc2`](https://github.com/LedgerHQ/ledger-live/commit/42d4dc25044dceb9936c1907fb5ea0838fa0a64b) Thanks [@benruseau](https://github.com/benruseau)! - Add the apply updates sub-step to the OS updates orchestrator, covering the OSU install, the MCU flash loop and the final firmware install

  Wait out the device reboots each install and flash leaves behind, reconnecting under the same session id

  Add the restore backup step, which runs as the last tenth of the bar when it follows an update and on its own when there is nothing left to update

  Sync `BASE_SOCKET_URL` to the DMK secure channel WebSocket URL

- [#23056](https://github.com/LedgerHQ/ledger-live/pull/23056) [`9a39ad5`](https://github.com/LedgerHQ/ledger-live/commit/9a39ad5eeeaefff74791ec01db8c62c102b6e54a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The connectNewDevice `Discovering` UI state now keeps the devices in the order in which they were first discovered. A device that discovery no longer reports stays at its position with `isAvailable: false` and no `onSelect`. It becomes available again at the same position when discovery reports it again. The state machine takes a new `getDiscoveredDeviceKey` input to identify a device from one discovery update to the next: on mobile, a Bluetooth device by its id and a USB device by its model. Each device of the list has this `key`, to use as its row key.

### Patch Changes

- Updated dependencies [[`d1eeaab`](https://github.com/LedgerHQ/ledger-live/commit/d1eeaabf43a54a3d2c4796ea1c5b11a0b9202814), [`2b2eee6`](https://github.com/LedgerHQ/ledger-live/commit/2b2eee6a4abfb86615f3e5a628f518b5a9c58dad), [`8737f89`](https://github.com/LedgerHQ/ledger-live/commit/8737f89e2b515ab518cbcdeacc064641c6f595be)]:
  - @domain/entity-client-identity@0.3.0-next.0
  - @ledgerhq/types-devices@7.1.0

## 0.34.0

### Minor Changes

- [#22653](https://github.com/LedgerHQ/ledger-live/pull/22653) [`e8d5e1b`](https://github.com/LedgerHQ/ledger-live/commit/e8d5e1bf6eec2a47072ad59762064b24a89701cf) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump DMK dependencies: device-management-kit 1.10.0, device-signer-kit-solana 1.13.3, device-signer-kit-ethereum 1.18.1, context-module 2.6.0, dmk-ledger-wallet 0.6.0, device-contacts-kit 0.5.0, signer-utils 1.3.0, device-transport-kit-mockserver 1.1.2

- [#22503](https://github.com/LedgerHQ/ledger-live/pull/22503) [`33b4952`](https://github.com/LedgerHQ/ledger-live/commit/33b4952ef04d4e0528d2735ba299b4a8073e447e) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Inject the Tron address book into the DMK Tron signer so Tron transactions can clear-sign saved contact names.

  Adds a generic `AddressBookProvider<T>` in `live-dmk-shared` (the EVM provider is refactored onto it), a `tronAddressBookProvider` instance, a pure `toTronAddressBook` mapper (`Contact[] -> TronAddressBook`, Tron-family only, no chain id, `ledgerAccounts` always empty), and registers the source at each app's composition root. An absent or empty book leaves signing behavior unchanged.

## 0.34.0-next.0

### Minor Changes

- [#22653](https://github.com/LedgerHQ/ledger-live/pull/22653) [`e8d5e1b`](https://github.com/LedgerHQ/ledger-live/commit/e8d5e1bf6eec2a47072ad59762064b24a89701cf) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump DMK dependencies: device-management-kit 1.10.0, device-signer-kit-solana 1.13.3, device-signer-kit-ethereum 1.18.1, context-module 2.6.0, dmk-ledger-wallet 0.6.0, device-contacts-kit 0.5.0, signer-utils 1.3.0, device-transport-kit-mockserver 1.1.2

- [#22503](https://github.com/LedgerHQ/ledger-live/pull/22503) [`33b4952`](https://github.com/LedgerHQ/ledger-live/commit/33b4952ef04d4e0528d2735ba299b4a8073e447e) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Inject the Tron address book into the DMK Tron signer so Tron transactions can clear-sign saved contact names.

  Adds a generic `AddressBookProvider<T>` in `live-dmk-shared` (the EVM provider is refactored onto it), a `tronAddressBookProvider` instance, a pure `toTronAddressBook` mapper (`Contact[] -> TronAddressBook`, Tron-family only, no chain id, `ledgerAccounts` always empty), and registers the source at each app's composition root. An absent or empty book leaves signing behavior unchanged.

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
