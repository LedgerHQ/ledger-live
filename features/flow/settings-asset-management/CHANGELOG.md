# @features/flow-settings-asset-management

## 0.3.0-next.0

### Minor Changes

- [#26626](https://github.com/LedgerHQ/ledger-live/pull/26626) [`98a5bdc`](https://github.com/LedgerHQ/ledger-live/commit/98a5bdc908093a8a646ede555588a89b09791bb3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the hidden assets dialog on desktop and a dedicated hidden assets page on mobile, with an unhide action and the empty state

- [#26636](https://github.com/LedgerHQ/ledger-live/pull/26636) [`a1d48b2`](https://github.com/LedgerHQ/ledger-live/commit/a1d48b2b8d67bff7c73e423fdbab51f26f5ac4f7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Rename the Crypto assets row of Asset management to Asset settings, with one settings flow per asset to edit its number of network confirmations and unit

### Patch Changes

- Updated dependencies [[`a1dd6c1`](https://github.com/LedgerHQ/ledger-live/commit/a1dd6c16cffcc5df985ba081c8709d3adfeddbb7), [`728d727`](https://github.com/LedgerHQ/ledger-live/commit/728d727099f24431ea53a89db6c86fab1507f590)]:
  - @features/flow-settings@0.4.0-next.0

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @features/flow-settings@0.3.1

## 0.2.1-next.0

### Patch Changes

- Updated dependencies []:
  - @features/flow-settings@0.3.1-next.0

## 0.2.0

### Minor Changes

- [#25658](https://github.com/LedgerHQ/ledger-live/pull/25658) [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared logic and wording of the Asset management section of the new Settings

- [#25670](https://github.com/LedgerHQ/ledger-live/pull/25670) [`e4e114a`](https://github.com/LedgerHQ/ledger-live/commit/e4e114ad7769c64f36d9cccf8aaefdd20774a4e5) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the desktop view of the Asset management section and its hidden tokens dialog

- [#25678](https://github.com/LedgerHQ/ledger-live/pull/25678) [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Asset management section in the new Settings, behind the newSettings flag

- [#25671](https://github.com/LedgerHQ/ledger-live/pull/25671) [`3904c5a`](https://github.com/LedgerHQ/ledger-live/commit/3904c5abb08f92e4a4b451cbbf9c60f1b353364d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the mobile view of the Asset management section and export the section for both apps

- [#25913](https://github.com/LedgerHQ/ledger-live/pull/25913) [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Asset management section of the new desktop Settings

- [#25782](https://github.com/LedgerHQ/ledger-live/pull/25782) [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Asset Management page

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25947](https://github.com/LedgerHQ/ledger-live/pull/25947) [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on desktop

- [#25961](https://github.com/LedgerHQ/ledger-live/pull/25961) [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on mobile

- [#26030](https://github.com/LedgerHQ/ledger-live/pull/26030) [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Use accounts and assets wording in the new Asset management settings and show the hidden assets in one list with a remove action

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

### Patch Changes

- Updated dependencies [[`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153)]:
  - @features/flow-settings@0.3.0

## 0.2.0-next.0

### Minor Changes

- [#25658](https://github.com/LedgerHQ/ledger-live/pull/25658) [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared logic and wording of the Asset management section of the new Settings

- [#25670](https://github.com/LedgerHQ/ledger-live/pull/25670) [`e4e114a`](https://github.com/LedgerHQ/ledger-live/commit/e4e114ad7769c64f36d9cccf8aaefdd20774a4e5) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the desktop view of the Asset management section and its hidden tokens dialog

- [#25678](https://github.com/LedgerHQ/ledger-live/pull/25678) [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Asset management section in the new Settings, behind the newSettings flag

- [#25671](https://github.com/LedgerHQ/ledger-live/pull/25671) [`3904c5a`](https://github.com/LedgerHQ/ledger-live/commit/3904c5abb08f92e4a4b451cbbf9c60f1b353364d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the mobile view of the Asset management section and export the section for both apps

- [#25913](https://github.com/LedgerHQ/ledger-live/pull/25913) [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Asset management section of the new desktop Settings

- [#25782](https://github.com/LedgerHQ/ledger-live/pull/25782) [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Asset Management page

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25947](https://github.com/LedgerHQ/ledger-live/pull/25947) [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on desktop

- [#25961](https://github.com/LedgerHQ/ledger-live/pull/25961) [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on mobile

- [#26030](https://github.com/LedgerHQ/ledger-live/pull/26030) [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Use accounts and assets wording in the new Asset management settings and show the hidden assets in one list with a remove action

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

### Patch Changes

- Updated dependencies [[`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153)]:
  - @features/flow-settings@0.3.0-next.0
