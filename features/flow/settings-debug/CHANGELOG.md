# @features/flow-settings-debug

## 0.4.0-next.0

### Minor Changes

- [#26513](https://github.com/LedgerHQ/ledger-live/pull/26513) [`3600095`](https://github.com/LedgerHQ/ledger-live/commit/36000958648ff0b12e44e9b7ad5e8cce342f4fc9) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the quit confirmation of the unseeded device funnel on desktop, where leaving saves nothing and completing an unseeded setup does not end the funnel

- [#26587](https://github.com/LedgerHQ/ledger-live/pull/26587) [`64f956e`](https://github.com/LedgerHQ/ledger-live/commit/64f956e0f641a4098e3fce919a24c393d495993a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Hide the My Ledger provider row in Debug, and in its search, when Apollo or the newSettings flag hides it

- [#26380](https://github.com/LedgerHQ/ledger-live/pull/26380) [`794ee4c`](https://github.com/LedgerHQ/ledger-live/commit/794ee4c3450e0d1a4a6169a147bd4d517fa28f6d) Thanks [@sarneijim](https://github.com/sarneijim)! - Offer the Ledger OS update during the device checks and reinstall the apps afterwards on desktop

- [#26591](https://github.com/LedgerHQ/ledger-live/pull/26591) [`d257fff`](https://github.com/LedgerHQ/ledger-live/commit/d257fff1d7620e46b02af91659822ba14880b5a4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Generate mock accounts tool to the mobile Debug settings, with the custom currency picker and the presets of desktop

- [#26585](https://github.com/LedgerHQ/ledger-live/pull/26585) [`bf20a74`](https://github.com/LedgerHQ/ledger-live/commit/bf20a74f6a2afeb283f0940a08301c74a71ee278) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Rename the "Wallet Apps" source filter of the analytics console to "Apps"

- [#26643](https://github.com/LedgerHQ/ledger-live/pull/26643) [`6830949`](https://github.com/LedgerHQ/ledger-live/commit/6830949607396d5168eb9aa4f010b3b39cee4bb6) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the "More configuration" row from Settings > Debug > Configuration

### Patch Changes

- Updated dependencies [[`a1dd6c1`](https://github.com/LedgerHQ/ledger-live/commit/a1dd6c16cffcc5df985ba081c8709d3adfeddbb7), [`794ee4c`](https://github.com/LedgerHQ/ledger-live/commit/794ee4c3450e0d1a4a6169a147bd4d517fa28f6d), [`728d727`](https://github.com/LedgerHQ/ledger-live/commit/728d727099f24431ea53a89db6c86fab1507f590)]:
  - @features/flow-settings@0.4.0-next.0
  - @features/platform-device-onboarding@0.11.0-next.0

## 0.3.0

### Minor Changes

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26201](https://github.com/LedgerHQ/ledger-live/pull/26201) [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup screen of the device onboarding, shared ViewModels, and a preview of it in the Device onboarding QA tool

- [#26210](https://github.com/LedgerHQ/ledger-live/pull/26210) [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 32px bottom padding to debug tool pages and DevTools on desktop

- [#26172](https://github.com/LedgerHQ/ledger-live/pull/26172) [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Settings debugging screens to Lumen with the V4 background.

- [#26419](https://github.com/LedgerHQ/ledger-live/pull/26419) [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the experimental header and screen to Lumen in the new Settings, link the header to Developer or Debug, and add a Hide Developer mode banner toggle

- [#26282](https://github.com/LedgerHQ/ledger-live/pull/26282) [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the InfoState debug tool into the Debug settings package for desktop and mobile

- [#26194](https://github.com/LedgerHQ/ledger-live/pull/26194) [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Start tour, Transactions alerts, Videos and Lottie debug tools to Lumen with the V4 background.

- [#26245](https://github.com/LedgerHQ/ledger-live/pull/26245) [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a Connect new device tool to the desktop Debug section that mounts the connect screen

- [#26173](https://github.com/LedgerHQ/ledger-live/pull/26173) [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Large Mover tool to the mobile Settings Debug menu

- [#26192](https://github.com/LedgerHQ/ledger-live/pull/26192) [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Swap, Snackbars, Tooltip and Terms of use debug tools to Lumen with the V4 background.

### Patch Changes

- Updated dependencies [[`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885)]:
  - @features/platform-device-onboarding@0.10.0
  - @shared/ui-queued-bottom-sheet@0.10.0
  - @features/flow-settings@0.3.1
  - @shared/ui-info-state@0.10.1

## 0.3.0-next.0

### Minor Changes

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26201](https://github.com/LedgerHQ/ledger-live/pull/26201) [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup screen of the device onboarding, shared ViewModels, and a preview of it in the Device onboarding QA tool

- [#26210](https://github.com/LedgerHQ/ledger-live/pull/26210) [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 32px bottom padding to debug tool pages and DevTools on desktop

- [#26172](https://github.com/LedgerHQ/ledger-live/pull/26172) [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Settings debugging screens to Lumen with the V4 background.

- [#26419](https://github.com/LedgerHQ/ledger-live/pull/26419) [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the experimental header and screen to Lumen in the new Settings, link the header to Developer or Debug, and add a Hide Developer mode banner toggle

- [#26282](https://github.com/LedgerHQ/ledger-live/pull/26282) [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the InfoState debug tool into the Debug settings package for desktop and mobile

- [#26194](https://github.com/LedgerHQ/ledger-live/pull/26194) [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Start tour, Transactions alerts, Videos and Lottie debug tools to Lumen with the V4 background.

- [#26245](https://github.com/LedgerHQ/ledger-live/pull/26245) [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a Connect new device tool to the desktop Debug section that mounts the connect screen

- [#26173](https://github.com/LedgerHQ/ledger-live/pull/26173) [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Large Mover tool to the mobile Settings Debug menu

- [#26192](https://github.com/LedgerHQ/ledger-live/pull/26192) [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Swap, Snackbars, Tooltip and Terms of use debug tools to Lumen with the V4 background.

### Patch Changes

- Updated dependencies [[`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885)]:
  - @features/platform-device-onboarding@0.10.0-next.0
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0
  - @features/flow-settings@0.3.1-next.0
  - @shared/ui-info-state@0.10.1-next.0

## 0.2.0

### Minor Changes

- [#25724](https://github.com/LedgerHQ/ledger-live/pull/25724) [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Allow Analytics Console and Theme Toggle switches to the Debug section of the new Settings on desktop and mobile

- [#25873](https://github.com/LedgerHQ/ledger-live/pull/25873) [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549) Thanks [@sarneijim](https://github.com/sarneijim)! - Add a developer QA screen for device onboarding on desktop, with a USB connector and a placeholder funnel that records whether the user was read-only at entry

- [#26039](https://github.com/LedgerHQ/ledger-live/pull/26039) [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Tag the restore settings and forget devices debug rows as erasing data, and remove the More mock tools entry

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#26005](https://github.com/LedgerHQ/ledger-live/pull/26005) [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Remove all accounts row to the Debug Mock accounts section and an empty account to mobile Mock accounts by type

- [#25889](https://github.com/LedgerHQ/ledger-live/pull/25889) [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the desktop QA tools of the Developer page to the Features and flows section of the Debug hub, open their mobile screens, and show the Ledger Recover rows of the post-onboarding tool on desktop

- [#26004](https://github.com/LedgerHQ/ledger-live/pull/26004) [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add an App toggles shortcut to the Debug Configuration menu on desktop and mobile.

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25891](https://github.com/LedgerHQ/ledger-live/pull/25891) [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the post-onboarding tool to Features and flows of the new Settings Debug menu

- [#25832](https://github.com/LedgerHQ/ledger-live/pull/25832) [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub screens and an optional tag on the Settings row

- [#25878](https://github.com/LedgerHQ/ledger-live/pull/25878) [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Lotties tool to the Debug hub of the new Settings on desktop, and open the Device Intent Executor, Large-screen upsell, Analytics consent and Post-onboarding tools inside the new Settings under the title and Back arrow of the hub

- [#25960](https://github.com/LedgerHQ/ledger-live/pull/25960) [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Reset onboarding state and Skip onboarding rows to Debug › Configuration on mobile

- [#25844](https://github.com/LedgerHQ/ledger-live/pull/25844) [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Ledger Recover deeplinks environment switch to the Configuration section of the Debug hub

- [#25927](https://github.com/LedgerHQ/ledger-live/pull/25927) [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Mock server transport toggle to the Connectivity section of the Debug hub on desktop

- [#25911](https://github.com/LedgerHQ/ledger-live/pull/25911) [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open Feature flags, Environment variables and Coin config in DevTools from Configuration of the new Settings Debug menu

- [#25791](https://github.com/LedgerHQ/ledger-live/pull/25791) [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add icons to the mobile debug settings rows

- [#25957](https://github.com/LedgerHQ/ledger-live/pull/25957) [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile startup performance screen to Lumen in the Settings debug flow.

- [#25885](https://github.com/LedgerHQ/ledger-live/pull/25885) [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show Mock server and HTTP transport in the Connectivity section of the Debug hub, and drop Command sender from it

- [#26000](https://github.com/LedgerHQ/ledger-live/pull/26000) [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add actions to restore settings and forget known devices in Debugging on desktop and mobile.

- [#25884](https://github.com/LedgerHQ/ledger-live/pull/25884) [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show JS Engine alongside the shared User ID row in mobile Debug settings

- [#25795](https://github.com/LedgerHQ/ledger-live/pull/25795) [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Load app.json tool to the desktop Debug section of the new Settings

- [#26007](https://github.com/LedgerHQ/ledger-live/pull/26007) [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the missing developer settings to the Debug section of the new Settings and remove Device setup from the desktop Help page

- [#26049](https://github.com/LedgerHQ/ledger-live/pull/26049) [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Align the desktop debug menu’s empty search message with the search field.

- [#25833](https://github.com/LedgerHQ/ledger-live/pull/25833) [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub to the new Settings on desktop and mobile

- [#25975](https://github.com/LedgerHQ/ledger-live/pull/25975) [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Unify desktop Debug tool navigation and add counted section headers and scrollable tool menus.

- [#25931](https://github.com/LedgerHQ/ledger-live/pull/25931) [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the mock accounts tool to the desktop Debug section and show it on the legacy Developer page

- [#25942](https://github.com/LedgerHQ/ledger-live/pull/25942) [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS updates tool to the desktop Debug section, with a screen gallery and a live flow on a connected device

- [#25923](https://github.com/LedgerHQ/ledger-live/pull/25923) [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Combine the custom lock-screen tester and graphical previews in the Settings Debug menu.

- [#25998](https://github.com/LedgerHQ/ledger-live/pull/25998) [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the mobile Recover deeplinks environment switch and add padding around the desktop Debug search field.

- [#26042](https://github.com/LedgerHQ/ledger-live/pull/26042) [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Search Debug settings by title with support for skipped letters and adjacent typos.

- [#26008](https://github.com/LedgerHQ/ledger-live/pull/26008) [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop mock account generator on its own settings page and highlight its actions.

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

- [#25962](https://github.com/LedgerHQ/ledger-live/pull/25962) [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the JS thread monitor toggle to Debug › Performance on mobile

- [#25886](https://github.com/LedgerHQ/ledger-live/pull/25886) [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort the tools of the Features and flows Debug category of the new Settings by title, with More features last

- [#26079](https://github.com/LedgerHQ/ledger-live/pull/26079) [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop device onboarding QA tool from Features and flows in Settings Debug.

- [#25958](https://github.com/LedgerHQ/ledger-live/pull/25958) [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Swiper debug tool from the mobile Debug menu

### Patch Changes

- Updated dependencies [[`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153)]:
  - @features/platform-device-onboarding@0.9.0
  - @features/flow-settings@0.3.0

## 0.2.0-next.0

### Minor Changes

- [#25724](https://github.com/LedgerHQ/ledger-live/pull/25724) [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Allow Analytics Console and Theme Toggle switches to the Debug section of the new Settings on desktop and mobile

- [#25873](https://github.com/LedgerHQ/ledger-live/pull/25873) [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549) Thanks [@sarneijim](https://github.com/sarneijim)! - Add a developer QA screen for device onboarding on desktop, with a USB connector and a placeholder funnel that records whether the user was read-only at entry

- [#26039](https://github.com/LedgerHQ/ledger-live/pull/26039) [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Tag the restore settings and forget devices debug rows as erasing data, and remove the More mock tools entry

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#26005](https://github.com/LedgerHQ/ledger-live/pull/26005) [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Remove all accounts row to the Debug Mock accounts section and an empty account to mobile Mock accounts by type

- [#25889](https://github.com/LedgerHQ/ledger-live/pull/25889) [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the desktop QA tools of the Developer page to the Features and flows section of the Debug hub, open their mobile screens, and show the Ledger Recover rows of the post-onboarding tool on desktop

- [#26004](https://github.com/LedgerHQ/ledger-live/pull/26004) [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add an App toggles shortcut to the Debug Configuration menu on desktop and mobile.

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25891](https://github.com/LedgerHQ/ledger-live/pull/25891) [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the post-onboarding tool to Features and flows of the new Settings Debug menu

- [#25832](https://github.com/LedgerHQ/ledger-live/pull/25832) [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub screens and an optional tag on the Settings row

- [#25878](https://github.com/LedgerHQ/ledger-live/pull/25878) [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Lotties tool to the Debug hub of the new Settings on desktop, and open the Device Intent Executor, Large-screen upsell, Analytics consent and Post-onboarding tools inside the new Settings under the title and Back arrow of the hub

- [#25960](https://github.com/LedgerHQ/ledger-live/pull/25960) [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Reset onboarding state and Skip onboarding rows to Debug › Configuration on mobile

- [#25844](https://github.com/LedgerHQ/ledger-live/pull/25844) [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Ledger Recover deeplinks environment switch to the Configuration section of the Debug hub

- [#25927](https://github.com/LedgerHQ/ledger-live/pull/25927) [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Mock server transport toggle to the Connectivity section of the Debug hub on desktop

- [#25911](https://github.com/LedgerHQ/ledger-live/pull/25911) [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open Feature flags, Environment variables and Coin config in DevTools from Configuration of the new Settings Debug menu

- [#25791](https://github.com/LedgerHQ/ledger-live/pull/25791) [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add icons to the mobile debug settings rows

- [#25957](https://github.com/LedgerHQ/ledger-live/pull/25957) [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile startup performance screen to Lumen in the Settings debug flow.

- [#25885](https://github.com/LedgerHQ/ledger-live/pull/25885) [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show Mock server and HTTP transport in the Connectivity section of the Debug hub, and drop Command sender from it

- [#26000](https://github.com/LedgerHQ/ledger-live/pull/26000) [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add actions to restore settings and forget known devices in Debugging on desktop and mobile.

- [#25884](https://github.com/LedgerHQ/ledger-live/pull/25884) [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show JS Engine alongside the shared User ID row in mobile Debug settings

- [#25795](https://github.com/LedgerHQ/ledger-live/pull/25795) [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Load app.json tool to the desktop Debug section of the new Settings

- [#26007](https://github.com/LedgerHQ/ledger-live/pull/26007) [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the missing developer settings to the Debug section of the new Settings and remove Device setup from the desktop Help page

- [#26049](https://github.com/LedgerHQ/ledger-live/pull/26049) [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Align the desktop debug menu’s empty search message with the search field.

- [#25833](https://github.com/LedgerHQ/ledger-live/pull/25833) [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub to the new Settings on desktop and mobile

- [#25975](https://github.com/LedgerHQ/ledger-live/pull/25975) [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Unify desktop Debug tool navigation and add counted section headers and scrollable tool menus.

- [#25931](https://github.com/LedgerHQ/ledger-live/pull/25931) [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the mock accounts tool to the desktop Debug section and show it on the legacy Developer page

- [#25942](https://github.com/LedgerHQ/ledger-live/pull/25942) [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS updates tool to the desktop Debug section, with a screen gallery and a live flow on a connected device

- [#25923](https://github.com/LedgerHQ/ledger-live/pull/25923) [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Combine the custom lock-screen tester and graphical previews in the Settings Debug menu.

- [#25998](https://github.com/LedgerHQ/ledger-live/pull/25998) [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the mobile Recover deeplinks environment switch and add padding around the desktop Debug search field.

- [#26042](https://github.com/LedgerHQ/ledger-live/pull/26042) [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Search Debug settings by title with support for skipped letters and adjacent typos.

- [#26008](https://github.com/LedgerHQ/ledger-live/pull/26008) [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop mock account generator on its own settings page and highlight its actions.

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

- [#25962](https://github.com/LedgerHQ/ledger-live/pull/25962) [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the JS thread monitor toggle to Debug › Performance on mobile

- [#25886](https://github.com/LedgerHQ/ledger-live/pull/25886) [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort the tools of the Features and flows Debug category of the new Settings by title, with More features last

- [#26079](https://github.com/LedgerHQ/ledger-live/pull/26079) [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop device onboarding QA tool from Features and flows in Settings Debug.

- [#25958](https://github.com/LedgerHQ/ledger-live/pull/25958) [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Swiper debug tool from the mobile Debug menu

### Patch Changes

- Updated dependencies [[`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153)]:
  - @features/platform-device-onboarding@0.9.0-next.0
  - @features/flow-settings@0.3.0-next.0
