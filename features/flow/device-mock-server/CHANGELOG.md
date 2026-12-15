# @features/flow-device-mock-server

## 0.3.1

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0

## 0.3.1-next.0

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0

## 0.3.0

### Minor Changes

- [#24579](https://github.com/LedgerHQ/ledger-live/pull/24579) [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native to 0.86.3 and expo to sdk 57 (LIVE-39331)

  Bump react-native 0.81.6 to 0.86.3, Expo SDK 54 to 57 and React 19.1.4 to 19.2.3, with reanimated 4.5.1, worklets 0.10.1, gesture-handler 2.32.0, screens 4.26.2 and React Navigation 7.5.0. Migrate the Android and iOS native projects, the JS tooling and the Jest preset. Opt out of `expo/fetch` so the app keeps the React Native `fetch`. Repaint the Android navigation bar when the activity resumes. Rebase the react-native patch on 0.86.3, drop the worklets patch and add an expo patch for the SDK 57 type errors. Patch bottom-sheet 5.2.7 to use `StyleSheet.absoluteFill`, because React Native 0.86 removes `absoluteFillObject` and sheets would open below the screen (LIVE-41010). Add `@babel/plugin-transform-parameters` back to the mobile Babel config, because the React Native 0.86 preset drops it and inversify could not create Solana classes that have a default constructor parameter. Patch reanimated 4.5.1 to skip synchronous Android prop updates for unmounted views, because on React Native 0.86 each one logged a full stack trace on the UI thread (LIVE-41251). Patch react-native-image-crop-tools 1.6.4 to let the cropper pick its own output file, because android-image-cropper 4.7.0 (pulled by expo-image-picker 57) rejects `file://` URIs and the custom lock screen crashed on "Confirm crop" (LIVE-42053).

### Patch Changes

- Updated dependencies [[`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd)]:
  - @shared/ui-queued-bottom-sheet@0.9.0

## 0.3.0-next.0

### Minor Changes

- [#24579](https://github.com/LedgerHQ/ledger-live/pull/24579) [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native to 0.86.3 and expo to sdk 57 (LIVE-39331)

  Bump react-native 0.81.6 to 0.86.3, Expo SDK 54 to 57 and React 19.1.4 to 19.2.3, with reanimated 4.5.1, worklets 0.10.1, gesture-handler 2.32.0, screens 4.26.2 and React Navigation 7.5.0. Migrate the Android and iOS native projects, the JS tooling and the Jest preset. Opt out of `expo/fetch` so the app keeps the React Native `fetch`. Repaint the Android navigation bar when the activity resumes. Rebase the react-native patch on 0.86.3, drop the worklets patch and add an expo patch for the SDK 57 type errors. Patch bottom-sheet 5.2.7 to use `StyleSheet.absoluteFill`, because React Native 0.86 removes `absoluteFillObject` and sheets would open below the screen (LIVE-41010). Add `@babel/plugin-transform-parameters` back to the mobile Babel config, because the React Native 0.86 preset drops it and inversify could not create Solana classes that have a default constructor parameter. Patch reanimated 4.5.1 to skip synchronous Android prop updates for unmounted views, because on React Native 0.86 each one logged a full stack trace on the UI thread (LIVE-41251). Patch react-native-image-crop-tools 1.6.4 to let the cropper pick its own output file, because android-image-cropper 4.7.0 (pulled by expo-image-picker 57) rejects `file://` URIs and the custom lock screen crashed on "Confirm crop" (LIVE-42053).

### Patch Changes

- Updated dependencies [[`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd)]:
  - @shared/ui-queued-bottom-sheet@0.9.0-next.0

## 0.2.0

### Minor Changes

- [#24957](https://github.com/LedgerHQ/ledger-live/pull/24957) [`21ae1aa`](https://github.com/LedgerHQ/ledger-live/commit/21ae1aac42f7243a7c6461265838f6f7753faf3c) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the mock server overlay selectors into the slice `selectors`, with the same exported names

## 0.2.0-next.0

### Minor Changes

- [#24957](https://github.com/LedgerHQ/ledger-live/pull/24957) [`21ae1aa`](https://github.com/LedgerHQ/ledger-live/commit/21ae1aac42f7243a7c6461265838f6f7753faf3c) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the mock server overlay selectors into the slice `selectors`, with the same exported names

## 0.1.1

### Patch Changes

- Updated dependencies [[`c3dcfd8`](https://github.com/LedgerHQ/ledger-live/commit/c3dcfd821153bf18896eb4a63bb2ed40c55e310b)]:
  - @shared/clipboard@0.2.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies [[`c3dcfd8`](https://github.com/LedgerHQ/ledger-live/commit/c3dcfd821153bf18896eb4a63bb2ed40c55e310b)]:
  - @shared/clipboard@0.2.0-next.0

## 0.1.0

### Minor Changes

- [#24279](https://github.com/LedgerHQ/ledger-live/pull/24279) [`579165e`](https://github.com/LedgerHQ/ledger-live/commit/579165e76df56e62af4d2b220d31df1b1a95e14f) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Join a mock server session from a ledgerlive://mockserver/config deeplink, after a warning that mock devices have no security

- [#24250](https://github.com/LedgerHQ/ledger-live/pull/24250) [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a floating bar to Ledger Wallet Mobile's mock server mode, with the mock server overlay and the live screen of each mocked device

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Run Ledger Wallet Mobile on the device mock server from Settings > Debug > Connectivity > Mock server, with mock devices in DIE, SelectDevice2 and legacy flows

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

### Patch Changes

- Updated dependencies [[`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741), [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad)]:
  - @features/platform-device-mock-server@0.1.0

## 0.1.0-next.0

### Minor Changes

- [#24279](https://github.com/LedgerHQ/ledger-live/pull/24279) [`579165e`](https://github.com/LedgerHQ/ledger-live/commit/579165e76df56e62af4d2b220d31df1b1a95e14f) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Join a mock server session from a ledgerlive://mockserver/config deeplink, after a warning that mock devices have no security

- [#24250](https://github.com/LedgerHQ/ledger-live/pull/24250) [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a floating bar to Ledger Wallet Mobile's mock server mode, with the mock server overlay and the live screen of each mocked device

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Run Ledger Wallet Mobile on the device mock server from Settings > Debug > Connectivity > Mock server, with mock devices in DIE, SelectDevice2 and legacy flows

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

### Patch Changes

- Updated dependencies [[`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741), [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad)]:
  - @features/platform-device-mock-server@0.1.0-next.0
