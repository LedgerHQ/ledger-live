# @features/flow-settings

## 0.4.0-next.0

### Minor Changes

- [#26648](https://github.com/LedgerHQ/ledger-live/pull/26648) [`a1dd6c1`](https://github.com/LedgerHQ/ledger-live/commit/a1dd6c16cffcc5df985ba081c8709d3adfeddbb7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the sidebar's bottom padding to the Settings page so long lists end with the same spacing, and avoid double padding on DevTools

- [#26604](https://github.com/LedgerHQ/ledger-live/pull/26604) [`728d727`](https://github.com/LedgerHQ/ledger-live/commit/728d727099f24431ea53a89db6c86fab1507f590) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Use a muted background for the dropdowns of the new settings page on desktop

### Patch Changes

- Updated dependencies []:
  - @features/platform-feature-flags@0.13.5-next.0

## 0.3.1

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0
  - @features/platform-feature-flags@0.13.4
  - @shared/ui-info-state@0.10.1

## 0.3.1-next.0

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0
  - @features/platform-feature-flags@0.13.4-next.0
  - @shared/ui-info-state@0.10.1-next.0

## 0.3.0

### Minor Changes

- [#25753](https://github.com/LedgerHQ/ledger-live/pull/25753) [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0) Thanks [@deepyjr](https://github.com/deepyjr)! - Lead the legacy Settings deeplinks and links to their new section when the newSettings flag is on

- [#25754](https://github.com/LedgerHQ/ledger-live/pull/25754) [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings tracking plan helpers, send newSettings with every mobile event and stop tracking the Debug page

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25947](https://github.com/LedgerHQ/ledger-live/pull/25947) [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on desktop

- [#25961](https://github.com/LedgerHQ/ledger-live/pull/25961) [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on mobile

- [#26002](https://github.com/LedgerHQ/ledger-live/pull/26002) [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag value with its hidden settings params as a user property and on every event

- [#26001](https://github.com/LedgerHQ/ledger-live/pull/26001) [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Remove the row back to the legacy Settings from the new mobile Settings home

- [#26003](https://github.com/LedgerHQ/ledger-live/pull/26003) [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Ledger Sync activation banner in the Settings behind the newSettings flag until Ledger Sync is activated

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#25909](https://github.com/LedgerHQ/ledger-live/pull/25909) [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39) Thanks [@deepyjr](https://github.com/deepyjr)! - Add local apps to the Developer tab of the new Settings on desktop, with an actions trailing (buttons and a more menu) in the Settings shell

- [#26071](https://github.com/LedgerHQ/ledger-live/pull/26071) [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949) Thanks [@deepyjr](https://github.com/deepyjr)! - Flip a mobile settings toggle when its whole row is pressed

- [#25831](https://github.com/LedgerHQ/ledger-live/pull/25831) [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer tab to the new Settings on desktop, with Developer mode, Allow debug apps, Allow experimental apps and Mock app update

- [#26081](https://github.com/LedgerHQ/ledger-live/pull/26081) [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523) Thanks [@deepyjr](https://github.com/deepyjr)! - Unlock the mobile developer tools with five taps on the Settings title instead of the About version

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25880](https://github.com/LedgerHQ/ledger-live/pull/25880) [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the catalog apps provider to the Developer tab of the new Settings on desktop, with segmented and full-width field rows in the Settings shell

- [#25832](https://github.com/LedgerHQ/ledger-live/pull/25832) [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub screens and an optional tag on the Settings row

- [#25985](https://github.com/LedgerHQ/ledger-live/pull/25985) [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the new Settings sheets below the top of the screen and above the keyboard, without bouncing, and outline their search field when focused

- [#25975](https://github.com/LedgerHQ/ledger-live/pull/25975) [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Unify desktop Debug tool navigation and add counted section headers and scrollable tool menus.

- [#26026](https://github.com/LedgerHQ/ledger-live/pull/26026) [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 8 px between rows in desktop settings sections.

- [#26066](https://github.com/LedgerHQ/ledger-live/pull/26066) [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a mobile settings row description link under the row so the row title is no longer cropped

- [#26008](https://github.com/LedgerHQ/ledger-live/pull/26008) [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop mock account generator on its own settings page and highlight its actions.

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

- [#25839](https://github.com/LedgerHQ/ledger-live/pull/25839) [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df) Thanks [@deepyjr](https://github.com/deepyjr)! - Add Exchange dev mode to the Developer tab of the new Settings on desktop

- [#26062](https://github.com/LedgerHQ/ledger-live/pull/26062) [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153) Thanks [@deepyjr](https://github.com/deepyjr)! - Space the Connect with us rows of the new Settings About page on mobile as in the design

### Patch Changes

- Updated dependencies [[`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967)]:
  - @shared/ui-info-state@0.10.0
  - @shared/ui-queued-bottom-sheet@0.9.0
  - @features/platform-feature-flags@0.13.3

## 0.3.0-next.0

### Minor Changes

- [#25753](https://github.com/LedgerHQ/ledger-live/pull/25753) [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0) Thanks [@deepyjr](https://github.com/deepyjr)! - Lead the legacy Settings deeplinks and links to their new section when the newSettings flag is on

- [#25754](https://github.com/LedgerHQ/ledger-live/pull/25754) [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings tracking plan helpers, send newSettings with every mobile event and stop tracking the Debug page

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25947](https://github.com/LedgerHQ/ledger-live/pull/25947) [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on desktop

- [#25961](https://github.com/LedgerHQ/ledger-live/pull/25961) [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on mobile

- [#26002](https://github.com/LedgerHQ/ledger-live/pull/26002) [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag value with its hidden settings params as a user property and on every event

- [#26001](https://github.com/LedgerHQ/ledger-live/pull/26001) [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Remove the row back to the legacy Settings from the new mobile Settings home

- [#26003](https://github.com/LedgerHQ/ledger-live/pull/26003) [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Ledger Sync activation banner in the Settings behind the newSettings flag until Ledger Sync is activated

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#25909](https://github.com/LedgerHQ/ledger-live/pull/25909) [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39) Thanks [@deepyjr](https://github.com/deepyjr)! - Add local apps to the Developer tab of the new Settings on desktop, with an actions trailing (buttons and a more menu) in the Settings shell

- [#26071](https://github.com/LedgerHQ/ledger-live/pull/26071) [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949) Thanks [@deepyjr](https://github.com/deepyjr)! - Flip a mobile settings toggle when its whole row is pressed

- [#25831](https://github.com/LedgerHQ/ledger-live/pull/25831) [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer tab to the new Settings on desktop, with Developer mode, Allow debug apps, Allow experimental apps and Mock app update

- [#26081](https://github.com/LedgerHQ/ledger-live/pull/26081) [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523) Thanks [@deepyjr](https://github.com/deepyjr)! - Unlock the mobile developer tools with five taps on the Settings title instead of the About version

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25880](https://github.com/LedgerHQ/ledger-live/pull/25880) [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the catalog apps provider to the Developer tab of the new Settings on desktop, with segmented and full-width field rows in the Settings shell

- [#25832](https://github.com/LedgerHQ/ledger-live/pull/25832) [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub screens and an optional tag on the Settings row

- [#25985](https://github.com/LedgerHQ/ledger-live/pull/25985) [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the new Settings sheets below the top of the screen and above the keyboard, without bouncing, and outline their search field when focused

- [#25975](https://github.com/LedgerHQ/ledger-live/pull/25975) [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Unify desktop Debug tool navigation and add counted section headers and scrollable tool menus.

- [#26026](https://github.com/LedgerHQ/ledger-live/pull/26026) [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 8 px between rows in desktop settings sections.

- [#26066](https://github.com/LedgerHQ/ledger-live/pull/26066) [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a mobile settings row description link under the row so the row title is no longer cropped

- [#26008](https://github.com/LedgerHQ/ledger-live/pull/26008) [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop mock account generator on its own settings page and highlight its actions.

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

- [#25839](https://github.com/LedgerHQ/ledger-live/pull/25839) [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df) Thanks [@deepyjr](https://github.com/deepyjr)! - Add Exchange dev mode to the Developer tab of the new Settings on desktop

- [#26062](https://github.com/LedgerHQ/ledger-live/pull/26062) [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153) Thanks [@deepyjr](https://github.com/deepyjr)! - Space the Connect with us rows of the new Settings About page on mobile as in the design

### Patch Changes

- Updated dependencies [[`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967)]:
  - @shared/ui-info-state@0.10.0-next.0
  - @shared/ui-queued-bottom-sheet@0.9.0-next.0
  - @features/platform-feature-flags@0.13.3-next.0

## 0.2.0

### Minor Changes

- [#25570](https://github.com/LedgerHQ/ledger-live/pull/25570) [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Help page of the new Settings, shown on desktop behind the newSettings flag

- [#25517](https://github.com/LedgerHQ/ledger-live/pull/25517) [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Security section of the new Settings, shown on desktop behind the newSettings flag

- [#25532](https://github.com/LedgerHQ/ledger-live/pull/25532) [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Security section of the new Settings on mobile, with the biometrics row and both App lock versions

- [#25528](https://github.com/LedgerHQ/ledger-live/pull/25528) [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Notifications section of the new Settings on mobile, behind the newSettings flag

- [#25669](https://github.com/LedgerHQ/ledger-live/pull/25669) [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on desktop behind the newSettings flag

- [#25506](https://github.com/LedgerHQ/ledger-live/pull/25506) [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the settings port so the new Settings sections read and change a setting without importing the app, starting with the theme

- [#25591](https://github.com/LedgerHQ/ledger-live/pull/25591) [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Render My Wallet Help on mobile with the Help page of the new Settings, and show the confirmation spot on mobile

- [#25635](https://github.com/LedgerHQ/ledger-live/pull/25635) [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a pointer cursor on the settings row description link on desktop

- [#25643](https://github.com/LedgerHQ/ledger-live/pull/25643) [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a row to go back to the previous Settings from the new mobile Settings home

- [#25690](https://github.com/LedgerHQ/ledger-live/pull/25690) [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Developer row in the new Settings home only after unlocking the developer tools from the About version, as the Debug row already was

- [#25515](https://github.com/LedgerHQ/ledger-live/pull/25515) [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Apply the Wallet 4.0 background to the new Settings pages when the newSettings flag is enabled

- [#25199](https://github.com/LedgerHQ/ledger-live/pull/25199) [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the newSettings flag and the settings flow package for the new Settings, and report the flag in analytics

- [#25509](https://github.com/LedgerHQ/ledger-live/pull/25509) [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9) Thanks [@deepyjr](https://github.com/deepyjr)! - Let the newSettings params choose which rows Apollo hides in the new Settings

- [#25523](https://github.com/LedgerHQ/ledger-live/pull/25523) [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section on the new desktop Settings page: Ledger Sync, theme, language and currency with search, and a region dialog

- [#25530](https://github.com/LedgerHQ/ledger-live/pull/25530) [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section of the new mobile Settings: Ledger Sync, theme, language and currency, each picked in a sheet

- [#25542](https://github.com/LedgerHQ/ledger-live/pull/25542) [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer and Debug rows to the new mobile Settings home

- [#25497](https://github.com/LedgerHQ/ledger-live/pull/25497) [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the new Settings home on mobile behind newSettings, one row per section opening its screen

- [#25412](https://github.com/LedgerHQ/ledger-live/pull/25412) [`4362d4e`](https://github.com/LedgerHQ/ledger-live/commit/4362d4ebec82b299659904f5d296db0ac7ea7c4b) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the desktop Settings page with its title and one tab per section, behind the `./web` entry

- [#25411](https://github.com/LedgerHQ/ledger-live/pull/25411) [`138fe55`](https://github.com/LedgerHQ/ledger-live/commit/138fe558249538ac6e8f6c5983b5a1ac08153320) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared Settings row, with its icon, description link and trailing element, on web and native

- [#25558](https://github.com/LedgerHQ/ledger-live/pull/25558) [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the end of the new mobile Settings screens clear of the bottom safe area

- [#25410](https://github.com/LedgerHQ/ledger-live/pull/25410) [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings 4.0 sections, their labels, the section block and the hidden rows provider

- [#25664](https://github.com/LedgerHQ/ledger-live/pull/25664) [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad) Thanks [@deepyjr](https://github.com/deepyjr)! - Style the scrollbar of the desktop Settings option lists and of the region dialog with the Lumen scrollbar

- [#25416](https://github.com/LedgerHQ/ledger-live/pull/25416) [`9aaa21c`](https://github.com/LedgerHQ/ledger-live/commit/9aaa21c467ee2b37141347a8f4301defd6b9636d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared Settings sheet and confirmation: a bottom sheet on mobile and a dialog on desktop

### Patch Changes

- Updated dependencies [[`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10)]:
  - @shared/ui-info-state@0.9.0
  - @features/platform-feature-flags@0.13.2

## 0.2.0-next.0

### Minor Changes

- [#25570](https://github.com/LedgerHQ/ledger-live/pull/25570) [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Help page of the new Settings, shown on desktop behind the newSettings flag

- [#25517](https://github.com/LedgerHQ/ledger-live/pull/25517) [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Security section of the new Settings, shown on desktop behind the newSettings flag

- [#25532](https://github.com/LedgerHQ/ledger-live/pull/25532) [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Security section of the new Settings on mobile, with the biometrics row and both App lock versions

- [#25528](https://github.com/LedgerHQ/ledger-live/pull/25528) [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Notifications section of the new Settings on mobile, behind the newSettings flag

- [#25669](https://github.com/LedgerHQ/ledger-live/pull/25669) [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on desktop behind the newSettings flag

- [#25506](https://github.com/LedgerHQ/ledger-live/pull/25506) [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the settings port so the new Settings sections read and change a setting without importing the app, starting with the theme

- [#25591](https://github.com/LedgerHQ/ledger-live/pull/25591) [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Render My Wallet Help on mobile with the Help page of the new Settings, and show the confirmation spot on mobile

- [#25635](https://github.com/LedgerHQ/ledger-live/pull/25635) [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a pointer cursor on the settings row description link on desktop

- [#25643](https://github.com/LedgerHQ/ledger-live/pull/25643) [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a row to go back to the previous Settings from the new mobile Settings home

- [#25690](https://github.com/LedgerHQ/ledger-live/pull/25690) [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Developer row in the new Settings home only after unlocking the developer tools from the About version, as the Debug row already was

- [#25515](https://github.com/LedgerHQ/ledger-live/pull/25515) [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Apply the Wallet 4.0 background to the new Settings pages when the newSettings flag is enabled

- [#25199](https://github.com/LedgerHQ/ledger-live/pull/25199) [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the newSettings flag and the settings flow package for the new Settings, and report the flag in analytics

- [#25509](https://github.com/LedgerHQ/ledger-live/pull/25509) [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9) Thanks [@deepyjr](https://github.com/deepyjr)! - Let the newSettings params choose which rows Apollo hides in the new Settings

- [#25523](https://github.com/LedgerHQ/ledger-live/pull/25523) [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section on the new desktop Settings page: Ledger Sync, theme, language and currency with search, and a region dialog

- [#25530](https://github.com/LedgerHQ/ledger-live/pull/25530) [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section of the new mobile Settings: Ledger Sync, theme, language and currency, each picked in a sheet

- [#25542](https://github.com/LedgerHQ/ledger-live/pull/25542) [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer and Debug rows to the new mobile Settings home

- [#25497](https://github.com/LedgerHQ/ledger-live/pull/25497) [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the new Settings home on mobile behind newSettings, one row per section opening its screen

- [#25412](https://github.com/LedgerHQ/ledger-live/pull/25412) [`4362d4e`](https://github.com/LedgerHQ/ledger-live/commit/4362d4ebec82b299659904f5d296db0ac7ea7c4b) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the desktop Settings page with its title and one tab per section, behind the `./web` entry

- [#25411](https://github.com/LedgerHQ/ledger-live/pull/25411) [`138fe55`](https://github.com/LedgerHQ/ledger-live/commit/138fe558249538ac6e8f6c5983b5a1ac08153320) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared Settings row, with its icon, description link and trailing element, on web and native

- [#25558](https://github.com/LedgerHQ/ledger-live/pull/25558) [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the end of the new mobile Settings screens clear of the bottom safe area

- [#25410](https://github.com/LedgerHQ/ledger-live/pull/25410) [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings 4.0 sections, their labels, the section block and the hidden rows provider

- [#25664](https://github.com/LedgerHQ/ledger-live/pull/25664) [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad) Thanks [@deepyjr](https://github.com/deepyjr)! - Style the scrollbar of the desktop Settings option lists and of the region dialog with the Lumen scrollbar

- [#25416](https://github.com/LedgerHQ/ledger-live/pull/25416) [`9aaa21c`](https://github.com/LedgerHQ/ledger-live/commit/9aaa21c467ee2b37141347a8f4301defd6b9636d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared Settings sheet and confirmation: a bottom sheet on mobile and a dialog on desktop

### Patch Changes

- Updated dependencies [[`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10)]:
  - @shared/ui-info-state@0.9.0-next.0
  - @features/platform-feature-flags@0.13.2-next.0
