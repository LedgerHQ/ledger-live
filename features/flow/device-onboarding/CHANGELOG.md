# @features/flow-device-onboarding

## 0.4.0-next.0

### Minor Changes

- [#26489](https://github.com/LedgerHQ/ledger-live/pull/26489) [`3fecf88`](https://github.com/LedgerHQ/ledger-live/commit/3fecf88f8619f01e1b9ae67193d3f0a9783e18bc) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Counterfeit warning: new InfoState design. The web intro shows it before the setup, seen in the Setup preview.

- [#26513](https://github.com/LedgerHQ/ledger-live/pull/26513) [`3600095`](https://github.com/LedgerHQ/ledger-live/commit/36000958648ff0b12e44e9b7ad5e8cce342f4fc9) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the quit confirmation of the unseeded device funnel on desktop, where leaving saves nothing and completing an unseeded setup does not end the funnel

- [#26431](https://github.com/LedgerHQ/ledger-live/pull/26431) [`371159e`](https://github.com/LedgerHQ/ledger-live/commit/371159ef0ddce0c1f0a847b57af362aa65e159b2) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Assert on i18n keys instead of literal copy in the device onboarding tests

- [#26380](https://github.com/LedgerHQ/ledger-live/pull/26380) [`794ee4c`](https://github.com/LedgerHQ/ledger-live/commit/794ee4c3450e0d1a4a6169a147bd4d517fa28f6d) Thanks [@sarneijim](https://github.com/sarneijim)! - Offer the Ledger OS update during the device checks and reinstall the apps afterwards on desktop

- [#26645](https://github.com/LedgerHQ/ledger-live/pull/26645) [`e85117f`](https://github.com/LedgerHQ/ledger-live/commit/e85117fd6b13bbc2badda7a874620f61418fd6ae) Thanks [@sarneijim](https://github.com/sarneijim)! - Offer the device OS update in the Setup checks, with a skip confirmation that keeps the device not up-to-date, and show the genuine and safe state once the checks pass

- [#26557](https://github.com/LedgerHQ/ledger-live/pull/26557) [`62c15d2`](https://github.com/LedgerHQ/ledger-live/commit/62c15d2bcc68cf25884c561dc91f4a709a53eeb4) Thanks [@sarneijim](https://github.com/sarneijim)! - Mount the device onboarding funnel host on Desktop in the Developer QA screen with universal FlowScreen, shared CloseBar, and US-04 transient screen suppression.

- [#26501](https://github.com/LedgerHQ/ledger-live/pull/26501) [`b571e37`](https://github.com/LedgerHQ/ledger-live/commit/b571e3743d03a53c6838f0bb0cdcb3ed082b4098) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the Recover pitch after a new seed to the Desktop device onboarding

- [#26416](https://github.com/LedgerHQ/ledger-live/pull/26416) [`79f8460`](https://github.com/LedgerHQ/ledger-live/commit/79f84606f7a6cf7f5a2e485d75f937b8e5f0c4aa) Thanks [@sarneijim](https://github.com/sarneijim)! - Recover a device unplugged while locked at the start of the device onboarding funnel

### Patch Changes

- Updated dependencies [[`794ee4c`](https://github.com/LedgerHQ/ledger-live/commit/794ee4c3450e0d1a4a6169a147bd4d517fa28f6d), [`b571e37`](https://github.com/LedgerHQ/ledger-live/commit/b571e3743d03a53c6838f0bb0cdcb3ed082b4098)]:
  - @features/platform-device-onboarding@0.11.0-next.0
  - @shared/ui-karaoke@0.7.0-next.0
  - @features/platform-device-onboarding-analytics@0.4.1-next.0

## 0.3.0

### Minor Changes

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26222](https://github.com/LedgerHQ/ledger-live/pull/26222) [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the genuine check screen and its error dialogs to the desktop device onboarding funnel, sharing its props mapping with mobile

- [#26217](https://github.com/LedgerHQ/ledger-live/pull/26217) [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the Ledger Sync offer screen and its skip confirmation dialog to the desktop device onboarding funnel

- [#26260](https://github.com/LedgerHQ/ledger-live/pull/26260) [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the synchronizing and success phases to the Ledger Sync screen of the desktop device onboarding funnel

- [#26118](https://github.com/LedgerHQ/ledger-live/pull/26118) [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the device onboarding Flow screen to @features/flow-device-onboarding and give the Connect screen a props-only view

- [#25902](https://github.com/LedgerHQ/ledger-live/pull/25902) [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the reconnection loop and the OS update with apps restore logic of the desktop device onboarding funnel

- [#26109](https://github.com/LedgerHQ/ledger-live/pull/26109) [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the desktop device onboarding funnel exits, seeded completion, Ledger Sync offer eligibility and Ledger Sync activation run, as hooks without views, and export `exitOutcome` from the flow package web entry

- [#26201](https://github.com/LedgerHQ/ledger-live/pull/26201) [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup screen of the device onboarding, shared ViewModels, and a preview of it in the Device onboarding QA tool

- [#26362](https://github.com/LedgerHQ/ledger-live/pull/26362) [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup info card and its dialogs to the device onboarding

- [#26420](https://github.com/LedgerHQ/ledger-live/pull/26420) [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Run the genuine check inside the web device onboarding Setup screen, with its error and not genuine dialogs

- [#26209](https://github.com/LedgerHQ/ledger-live/pull/26209) [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Remove the PIN info card from the Nano setup screen

- [#26405](https://github.com/LedgerHQ/ledger-live/pull/26405) [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the web karaoke: phrases show one by one by themselves, with the glow. The web `UnseededIntroScreen` (same name as mobile) shows the intro karaoke in the Desktop device onboarding QA preview.

- [#26373](https://github.com/LedgerHQ/ledger-live/pull/26373) [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the glow behind the Desktop Setup screen of the device onboarding, and behind the Ledger Sync offer when `showGlow` is set (unseeded device)

- [#26315](https://github.com/LedgerHQ/ledger-live/pull/26315) [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Update mobile onboarding Genuine Check wording

- [#26417](https://github.com/LedgerHQ/ledger-live/pull/26417) [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Raise the visibility of the device onboarding Setup stepper and info cards

- [#26424](https://github.com/LedgerHQ/ledger-live/pull/26424) [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Replace the tooltip icon with a chevron on the info card of the new device onboarding

- [#26216](https://github.com/LedgerHQ/ledger-live/pull/26216) [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the device firmware version with every onboarding event: `onboardingDeviceVersion` is the version read when the onboarding starts, and `updatedDeviceVersion` is the new version after an OS update.

### Patch Changes

- Updated dependencies [[`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`c786651`](https://github.com/LedgerHQ/ledger-live/commit/c786651ad7947d053ad7f7c081f16f6f17af4598), [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885)]:
  - @features/platform-device-onboarding@0.10.0
  - @shared/ui-glow@0.3.0
  - @shared/ui-karaoke@0.6.0
  - @shared/ui-queued-bottom-sheet@0.10.0
  - @features/platform-device-onboarding-analytics@0.4.0
  - @shared/ui-info-state@0.10.1

## 0.3.0-next.0

### Minor Changes

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26222](https://github.com/LedgerHQ/ledger-live/pull/26222) [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the genuine check screen and its error dialogs to the desktop device onboarding funnel, sharing its props mapping with mobile

- [#26217](https://github.com/LedgerHQ/ledger-live/pull/26217) [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the Ledger Sync offer screen and its skip confirmation dialog to the desktop device onboarding funnel

- [#26260](https://github.com/LedgerHQ/ledger-live/pull/26260) [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the synchronizing and success phases to the Ledger Sync screen of the desktop device onboarding funnel

- [#26118](https://github.com/LedgerHQ/ledger-live/pull/26118) [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the device onboarding Flow screen to @features/flow-device-onboarding and give the Connect screen a props-only view

- [#25902](https://github.com/LedgerHQ/ledger-live/pull/25902) [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the reconnection loop and the OS update with apps restore logic of the desktop device onboarding funnel

- [#26109](https://github.com/LedgerHQ/ledger-live/pull/26109) [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the desktop device onboarding funnel exits, seeded completion, Ledger Sync offer eligibility and Ledger Sync activation run, as hooks without views, and export `exitOutcome` from the flow package web entry

- [#26201](https://github.com/LedgerHQ/ledger-live/pull/26201) [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup screen of the device onboarding, shared ViewModels, and a preview of it in the Device onboarding QA tool

- [#26362](https://github.com/LedgerHQ/ledger-live/pull/26362) [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup info card and its dialogs to the device onboarding

- [#26420](https://github.com/LedgerHQ/ledger-live/pull/26420) [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Run the genuine check inside the web device onboarding Setup screen, with its error and not genuine dialogs

- [#26209](https://github.com/LedgerHQ/ledger-live/pull/26209) [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Remove the PIN info card from the Nano setup screen

- [#26405](https://github.com/LedgerHQ/ledger-live/pull/26405) [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the web karaoke: phrases show one by one by themselves, with the glow. The web `UnseededIntroScreen` (same name as mobile) shows the intro karaoke in the Desktop device onboarding QA preview.

- [#26373](https://github.com/LedgerHQ/ledger-live/pull/26373) [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the glow behind the Desktop Setup screen of the device onboarding, and behind the Ledger Sync offer when `showGlow` is set (unseeded device)

- [#26315](https://github.com/LedgerHQ/ledger-live/pull/26315) [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Update mobile onboarding Genuine Check wording

- [#26417](https://github.com/LedgerHQ/ledger-live/pull/26417) [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Raise the visibility of the device onboarding Setup stepper and info cards

- [#26424](https://github.com/LedgerHQ/ledger-live/pull/26424) [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Replace the tooltip icon with a chevron on the info card of the new device onboarding

- [#26216](https://github.com/LedgerHQ/ledger-live/pull/26216) [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the device firmware version with every onboarding event: `onboardingDeviceVersion` is the version read when the onboarding starts, and `updatedDeviceVersion` is the new version after an OS update.

### Patch Changes

- Updated dependencies [[`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`c786651`](https://github.com/LedgerHQ/ledger-live/commit/c786651ad7947d053ad7f7c081f16f6f17af4598), [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885)]:
  - @features/platform-device-onboarding@0.10.0-next.0
  - @shared/ui-glow@0.3.0-next.0
  - @shared/ui-karaoke@0.6.0-next.0
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0
  - @features/platform-device-onboarding-analytics@0.4.0-next.0
  - @shared/ui-info-state@0.10.1-next.0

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
