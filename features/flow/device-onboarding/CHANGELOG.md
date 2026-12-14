# @features/flow-device-onboarding

## 0.2.0

### Minor Changes

- [#25693](https://github.com/LedgerHQ/ledger-live/pull/25693) [`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add test ids to the device onboarding Setup stages, the Recover sheet, the counterfeit warning drawer and the Karaoke phrases for the unseeded device onboarding E2E

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25770](https://github.com/LedgerHQ/ledger-live/pull/25770) [`0dda1de`](https://github.com/LedgerHQ/ledger-live/commit/0dda1dee0eeb3d590d7d7861645cfc2844893ce0) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding checks logic into @features/flow-device-onboarding

- [#25769](https://github.com/LedgerHQ/ledger-live/pull/25769) [`a2e461f`](https://github.com/LedgerHQ/ledger-live/commit/a2e461f43c910c983375643aa0c90ca6c32599cb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding sheets and pure logic into @features/flow-device-onboarding

- [#25811](https://github.com/LedgerHQ/ledger-live/pull/25811) [`551f508`](https://github.com/LedgerHQ/ledger-live/commit/551f508e3918ca8b09685622154b4ad25e477f81) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Checks screen and its animations into @features/flow-device-onboarding

- [#25774](https://github.com/LedgerHQ/ledger-live/pull/25774) [`9f66508`](https://github.com/LedgerHQ/ledger-live/commit/9f66508c47d2b6ea3abf410bf137c3f4e2fae9f3) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding karaoke screens and close bar into @features/flow-device-onboarding, with flow ports

- [#25776](https://github.com/LedgerHQ/ledger-live/pull/25776) [`3bdc3e2`](https://github.com/LedgerHQ/ledger-live/commit/3bdc3e24bdbcc1e13c0976d18f1eea0d48fd1317) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Setup screen and checks drawers into @features/flow-device-onboarding

- [#26043](https://github.com/LedgerHQ/ledger-live/pull/26043) [`30af0bf`](https://github.com/LedgerHQ/ledger-live/commit/30af0bf104eb68d474251c8066026076fbb819db) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the web entry of the device onboarding flow with the dialog the funnel sheets share

- [#26035](https://github.com/LedgerHQ/ledger-live/pull/26035) [`6c4954b`](https://github.com/LedgerHQ/ledger-live/commit/6c4954bf17f99516c879efad6dd667185abe3805) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the sibling exports barrel of the device onboarding flow into its entries

### Patch Changes

- Updated dependencies [[`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967), [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c)]:
  - @shared/ui-karaoke@0.5.0
  - @features/platform-device-onboarding@0.9.0
  - @features/platform-device-onboarding-analytics@0.3.0
  - @shared/ui-info-state@0.10.0
  - @shared/ui-queued-bottom-sheet@0.9.0
  - @features/platform-device-action-content@0.6.1

## 0.2.0-next.0

### Minor Changes

- [#25693](https://github.com/LedgerHQ/ledger-live/pull/25693) [`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add test ids to the device onboarding Setup stages, the Recover sheet, the counterfeit warning drawer and the Karaoke phrases for the unseeded device onboarding E2E

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25770](https://github.com/LedgerHQ/ledger-live/pull/25770) [`0dda1de`](https://github.com/LedgerHQ/ledger-live/commit/0dda1dee0eeb3d590d7d7861645cfc2844893ce0) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding checks logic into @features/flow-device-onboarding

- [#25769](https://github.com/LedgerHQ/ledger-live/pull/25769) [`a2e461f`](https://github.com/LedgerHQ/ledger-live/commit/a2e461f43c910c983375643aa0c90ca6c32599cb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding sheets and pure logic into @features/flow-device-onboarding

- [#25811](https://github.com/LedgerHQ/ledger-live/pull/25811) [`551f508`](https://github.com/LedgerHQ/ledger-live/commit/551f508e3918ca8b09685622154b4ad25e477f81) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Checks screen and its animations into @features/flow-device-onboarding

- [#25774](https://github.com/LedgerHQ/ledger-live/pull/25774) [`9f66508`](https://github.com/LedgerHQ/ledger-live/commit/9f66508c47d2b6ea3abf410bf137c3f4e2fae9f3) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding karaoke screens and close bar into @features/flow-device-onboarding, with flow ports

- [#25776](https://github.com/LedgerHQ/ledger-live/pull/25776) [`3bdc3e2`](https://github.com/LedgerHQ/ledger-live/commit/3bdc3e24bdbcc1e13c0976d18f1eea0d48fd1317) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Setup screen and checks drawers into @features/flow-device-onboarding

- [#26043](https://github.com/LedgerHQ/ledger-live/pull/26043) [`30af0bf`](https://github.com/LedgerHQ/ledger-live/commit/30af0bf104eb68d474251c8066026076fbb819db) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the web entry of the device onboarding flow with the dialog the funnel sheets share

- [#26035](https://github.com/LedgerHQ/ledger-live/pull/26035) [`6c4954b`](https://github.com/LedgerHQ/ledger-live/commit/6c4954bf17f99516c879efad6dd667185abe3805) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the sibling exports barrel of the device onboarding flow into its entries

### Patch Changes

- Updated dependencies [[`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967), [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c)]:
  - @shared/ui-karaoke@0.5.0-next.0
  - @features/platform-device-onboarding@0.9.0-next.0
  - @features/platform-device-onboarding-analytics@0.3.0-next.0
  - @shared/ui-info-state@0.10.0-next.0
  - @shared/ui-queued-bottom-sheet@0.9.0-next.0
  - @features/platform-device-action-content@0.6.1-next.0
