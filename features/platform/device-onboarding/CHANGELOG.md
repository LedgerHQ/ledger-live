# @features/platform-device-onboarding

## 0.10.0

### Minor Changes

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26333](https://github.com/LedgerHQ/ledger-live/pull/26333) [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Speed up the OS update check in the device onboarding by resolving the update path instead of fetching the full device metadata

- [#26216](https://github.com/LedgerHQ/ledger-live/pull/26216) [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the device firmware version with every onboarding event: `onboardingDeviceVersion` is the version read when the onboarding starts, and `updatedDeviceVersion` is the new version after an OS update.

## 0.10.0-next.0

### Minor Changes

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26333](https://github.com/LedgerHQ/ledger-live/pull/26333) [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Speed up the OS update check in the device onboarding by resolving the update path instead of fetching the full device metadata

- [#26216](https://github.com/LedgerHQ/ledger-live/pull/26216) [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the device firmware version with every onboarding event: `onboardingDeviceVersion` is the version read when the onboarding starts, and `updatedDeviceVersion` is the new version after an OS update.

## 0.9.0

### Minor Changes

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25843](https://github.com/LedgerHQ/ledger-live/pull/25843) [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the device onboarding run hook and the firmware update handover into the platform package: the app provides a connector, a ports factory and a firmware update opener

## 0.9.0-next.0

### Minor Changes

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25843](https://github.com/LedgerHQ/ledger-live/pull/25843) [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the device onboarding run hook and the firmware update handover into the platform package: the app provides a connector, a ports factory and a firmware update opener

## 0.8.0

### Minor Changes

- [#24871](https://github.com/LedgerHQ/ledger-live/pull/24871) [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Apply the Nano firmware rules to device onboarding. Every Nano S, an unseeded Nano X below 2.2.0 and an unseeded Nano S Plus below 1.1.0 go to the legacy flow. An unseeded Nano X from 2.2.0 to 2.7.0 or Nano S Plus from 1.1.0 to 1.6.0 runs the genuine check, then gets its firmware update once it is seeded, in the new `postSetupFirmware` state.

- [#25394](https://github.com/LedgerHQ/ledger-live/pull/25394) [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Route the sync onboarding link to the new device flow, then pick seeded or unseeded by its own flag

- [#25405](https://github.com/LedgerHQ/ledger-live/pull/25405) [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Track the unseeded device onboarding funnel. Seeded and unseeded events share the same props

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
