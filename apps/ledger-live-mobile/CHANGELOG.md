# live-mobile

## 4.33.0

### Minor Changes

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position dialog a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position sheet a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#25224](https://github.com/LedgerHQ/ledger-live/pull/25224) [`b58a8d7`](https://github.com/LedgerHQ/ledger-live/commit/b58a8d751a7551adb192990753d1e231f05494ec) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL delegation of the new account page in the stake position sheet from its View details action, behind the `accountPage` parameter of the `ptxEarnSolStaking` feature flag

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Show the SOL stake position sheet from the Earn backend data layer at the app level, sign its exit through the device intent executor with its result in the same sheet, and let Earn fall back to its own menu when the position cannot be shown

- [#26053](https://github.com/LedgerHQ/ledger-live/pull/26053) [`434d0a4`](https://github.com/LedgerHQ/ledger-live/commit/434d0a47558dd6e1cf3d537fe0570e47d9ebef73) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the SOL stake position sheet: its details, then its full deactivation or withdrawal signed on the device. The feature is behind the `ptxEarnSolStaking` feature flag

- [#25001](https://github.com/LedgerHQ/ledger-live/pull/25001) [`a5b3035`](https://github.com/LedgerHQ/ledger-live/commit/a5b30359b550a2cf5320c29d627db01f69d8e443) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Configure the Earn service of the app and host the bottom sheet that the Wallet API stake position request opens

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - LWM opens a SOL stake position from the Earn dashboard in one bottom sheet, then signs the full deactivation or withdraw-all, behind the `ptxEarnSolStaking` feature flag

- [#26257](https://github.com/LedgerHQ/ledger-live/pull/26257) [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

- [#26384](https://github.com/LedgerHQ/ledger-live/pull/26384) [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the addAccountDeviceIntent flag, with a currency list, and send addAccountDeviceIntent in analytics

- [#26415](https://github.com/LedgerHQ/ledger-live/pull/26415) [`ed26faf`](https://github.com/LedgerHQ/ledger-live/commit/ed26faf1b510a9299341aa056bc34c9ab5331ae3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add account: explain server, network, unsupported derivation and unsupported asset scan errors, and hide the empty found count before the first account

- [#26448](https://github.com/LedgerHQ/ledger-live/pull/26448) [`3f854c3`](https://github.com/LedgerHQ/ledger-live/commit/3f854c33fa16d4b83ecef0b791681cd78f19c3a5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Track the new Add Account scan and send addAccountFlow on the new and legacy Add Account events

- [#26168](https://github.com/LedgerHQ/ledger-live/pull/26168) [`da404bf`](https://github.com/LedgerHQ/ledger-live/commit/da404bf57e6e14b1475f7db29b6b923c1ef1f922) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add a Borrow CTA on eligible collateral and borrowed-token asset pages on mobile, gated by the borrowMarkets flag, and open the Borrow deposit flow from it or from ledgerlive://borrow?intent=deposit

- [#24743](https://github.com/LedgerHQ/ledger-live/pull/24743) [`40c1689`](https://github.com/LedgerHQ/ledger-live/commit/40c1689c0a7813c865bb9060130cfdd8236c11ff) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Remove the legacy accounts screen: `ledgerlive://account` now opens the crypto addresses screen, or the matching account or asset page when `currency` and `address` match one. The link is ignored until onboarding is complete.

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26222](https://github.com/LedgerHQ/ledger-live/pull/26222) [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the genuine check screen and its error dialogs to the desktop device onboarding funnel, sharing its props mapping with mobile

- [#26133](https://github.com/LedgerHQ/ledger-live/pull/26133) [`862e395`](https://github.com/LedgerHQ/ledger-live/commit/862e395bff484f78800636448adf108576d5c815) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Rename the device onboarding pause dialog to "Pause setup now?" with a "Leave" button

- [#26167](https://github.com/LedgerHQ/ledger-live/pull/26167) [`ada3310`](https://github.com/LedgerHQ/ledger-live/commit/ada331017e29dcf42be8401ab62e0d0b3e9a96ea) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Gather the saved settings upgrades and add the sections that compose and split the saved settings

- [#26178](https://github.com/LedgerHQ/ledger-live/pull/26178) [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Security settings values (hide balance, MEV protection, auto-lock) out of the apps into their own package

- [#26249](https://github.com/LedgerHQ/ledger-live/pull/26249) [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Privacy settings values (app performance, personalized experience, bug reports and the analytics consent) out of the apps into their own package, and share the "is tracking on" rule between both apps

- [#26387](https://github.com/LedgerHQ/ledger-live/pull/26387) [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Currency settings value out of the apps into its own package

- [#26118](https://github.com/LedgerHQ/ledger-live/pull/26118) [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the device onboarding Flow screen to @features/flow-device-onboarding and give the Connect screen a props-only view

- [#26209](https://github.com/LedgerHQ/ledger-live/pull/26209) [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Remove the PIN info card from the Nano setup screen

- [#26183](https://github.com/LedgerHQ/ledger-live/pull/26183) [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Asset management settings values (token toggles, hidden tokens, crypto assets settings, memo warning skip) out of the apps into their own package

- [#26179](https://github.com/LedgerHQ/ledger-live/pull/26179) [`8507797`](https://github.com/LedgerHQ/ledger-live/commit/8507797eb02caa3c1fa132ec33a1a9d4ba18a3e3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Notifications settings values out of the mobile app into their own package

- [#26253](https://github.com/LedgerHQ/ledger-live/pull/26253) [`3f6f701`](https://github.com/LedgerHQ/ledger-live/commit/3f6f7019ce4688924e7f158e3a5787dbec8ff28c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the "Contacts" profile menu entry point to "Ledger Address Book"

- [#26223](https://github.com/LedgerHQ/ledger-live/pull/26223) [`ef5e0d2`](https://github.com/LedgerHQ/ledger-live/commit/ef5e0d2e5ac3abd40052b6fbaca1bba3a2ff1312) Thanks [@LucHebrard](https://github.com/LucHebrard)! - Hide the iOS keyboard accessory bar (up and down arrows, Done) on text fields inside the Recover webview.

- [#26286](https://github.com/LedgerHQ/ledger-live/pull/26286) [`ea4f1da`](https://github.com/LedgerHQ/ledger-live/commit/ea4f1da343c98fd4bba73b26f4765a06be07d2ee) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Device intent executor, Firmware update, Device simulation and Queued drawers debug screens to Lumen

- [#26306](https://github.com/LedgerHQ/ledger-live/pull/26306) [`c17124f`](https://github.com/LedgerHQ/ledger-live/commit/c17124f9cc0fc8e16b3eed7607b80476cdcc9435) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Share the content logic of the SOL stake position sheet with the shared stake position flow, with no change for the user

- [#26315](https://github.com/LedgerHQ/ledger-live/pull/26315) [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Update mobile onboarding Genuine Check wording

- [#26314](https://github.com/LedgerHQ/ledger-live/pull/26314) [`177a808`](https://github.com/LedgerHQ/ledger-live/commit/177a8089ccf0ec70a7400a1a6e5495f7527151f3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Terms of use update drawer to Lumen and move it to the mvvm layer

- [#26333](https://github.com/LedgerHQ/ledger-live/pull/26333) [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Speed up the OS update check in the device onboarding by resolving the update path instead of fetching the full device metadata

- [#26322](https://github.com/LedgerHQ/ledger-live/pull/26322) [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Theme settings values out of the apps into their own package

- [#26340](https://github.com/LedgerHQ/ledger-live/pull/26340) [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Language and Region settings values out of the apps into their own package

- [#26439](https://github.com/LedgerHQ/ledger-live/pull/26439) [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(wallet-sync): show the Ledger Sync code input after a QR scan and both code steps in full in the Lumen sheet (LIVE-43614)

- [#26375](https://github.com/LedgerHQ/ledger-live/pull/26375) [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a 0.00 balance in the account detail header for testnet accounts without countervalue

- [#26417](https://github.com/LedgerHQ/ledger-live/pull/26417) [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Raise the visibility of the device onboarding Setup stepper and info cards

- [#26424](https://github.com/LedgerHQ/ledger-live/pull/26424) [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Replace the tooltip icon with a chevron on the info card of the new device onboarding

- [#26395](https://github.com/LedgerHQ/ledger-live/pull/26395) [`797a728`](https://github.com/LedgerHQ/ledger-live/commit/797a7288a10bcfef999bbb83f9d2581af413893c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open Asset Detail from the account deeplink and after deleting an account, and remove the legacy asset page

- [#26396](https://github.com/LedgerHQ/ledger-live/pull/26396) [`bc0ed65`](https://github.com/LedgerHQ/ledger-live/commit/bc0ed657e85675e88e09188001ebd88b9e76bad0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add assetWithFunds property to the Asset page event

- [#26411](https://github.com/LedgerHQ/ledger-live/pull/26411) [`2552145`](https://github.com/LedgerHQ/ledger-live/commit/2552145937c3d9ce7280accad37e07fd62fb7b04) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow portfolio on portfolio asset entry points and explore_all on desktop stocks empty state

- [#26439](https://github.com/LedgerHQ/ledger-live/pull/26439) [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(bottom-sheet): keep dynamic sheet content above the keyboard on iOS and Android (LIVE-43702)

- [#26438](https://github.com/LedgerHQ/ledger-live/pull/26438) [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow market banner or asset section and a category property on portfolio entry points

- [#25872](https://github.com/LedgerHQ/ledger-live/pull/25872) [`ede3453`](https://github.com/LedgerHQ/ledger-live/commit/ede3453abcd545eec5e9dff354587c8bda29ba66) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Add test ids to the My Ledger Buy now link and the purchase device screen for e2e

- [#26154](https://github.com/LedgerHQ/ledger-live/pull/26154) [`68ecf43`](https://github.com/LedgerHQ/ledger-live/commit/68ecf431af23ab7328a5f634d88d96c0ed9c4c76) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show the Aleo amount and fee record errors in English in the new mobile send flow

- [#26474](https://github.com/LedgerHQ/ledger-live/pull/26474) [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the lwmAssetAllocationRevamp feature flag

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Follow a pending operation to its confirmed version in the operation details, and show the user's own operation before its fees

- [#25346](https://github.com/LedgerHQ/ledger-live/pull/25346) [`f797fb9`](https://github.com/LedgerHQ/ledger-live/commit/f797fb98b77f912711bf916ac25607584fae09f9) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Rename the Borrow entry point and services tile labels to "Crypto Loan"

- [#25928](https://github.com/LedgerHQ/ledger-live/pull/25928) [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Locked, Device Busy and Disconnected screens for Connect App errors that showed the generic error screen, and track the error that reported a disconnection

- [#26398](https://github.com/LedgerHQ/ledger-live/pull/26398) [`d2e2e0f`](https://github.com/LedgerHQ/ledger-live/commit/d2e2e0f7550331900ac827ce71890118b9cec82c) Thanks [@KVNLS](https://github.com/KVNLS)! - Open iOS secure WebSockets with URLSession so they negotiate TLS 1.3 and send the app's User-Agent

- [#26072](https://github.com/LedgerHQ/ledger-live/pull/26072) [`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a) Thanks [@amaslakov](https://github.com/amaslakov)! - Tell Celo users why the Celo app rejects a transaction instead of always asking to enable blind signing

- [#26206](https://github.com/LedgerHQ/ledger-live/pull/26206) [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS update banners to desktop

- [#26368](https://github.com/LedgerHQ/ledger-live/pull/26368) [`c8ddefc`](https://github.com/LedgerHQ/ledger-live/commit/c8ddefcc50fa48aa45f3ed0f549b09021b5e6ae1) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Bump Lumen UI packages and keep the full recipient text in the mobile Send recipient card

- [#26454](https://github.com/LedgerHQ/ledger-live/pull/26454) [`54735cc`](https://github.com/LedgerHQ/ledger-live/commit/54735ccaa2206432f411b39b787205bd6479359d) Thanks [@benruseau](https://github.com/benruseau)! - Open the new OS update flow for bootloader repair from the onboarding sync and from the device actions used during onboarding

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26126](https://github.com/LedgerHQ/ledger-live/pull/26126) [`55cdea8`](https://github.com/LedgerHQ/ledger-live/commit/55cdea8fb4569a841b91a36eeb1544c48fcf8b01) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Align the XRP add asset and manage assets screens with desktop and the designs: link the asset issuer to the explorer, show the maximum balance limit as the field placeholder with a clear button, and close manage assets after a successful edit

- [#26172](https://github.com/LedgerHQ/ledger-live/pull/26172) [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Settings debugging screens to Lumen with the V4 background.

- [#26341](https://github.com/LedgerHQ/ledger-live/pull/26341) [`5f22685`](https://github.com/LedgerHQ/ledger-live/commit/5f22685e546a561e24faeb1c102f141b124175d2) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Close the keyboard before opening the Send memo help and memo type sheets

- [#26400](https://github.com/LedgerHQ/ledger-live/pull/26400) [`98a6ea7`](https://github.com/LedgerHQ/ledger-live/commit/98a6ea73dda2c9827722ca82c750a2d00a43b67a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the Mock server, HTTP Transport, Custom CAL reference and Load Manifest settings screens to the Lumen header and components

- [#26348](https://github.com/LedgerHQ/ledger-live/pull/26348) [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Perps entry points to the global search and to the asset page behind the entryPointsServices flag

- [#25846](https://github.com/LedgerHQ/ledger-live/pull/25846) [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Track device flow errors after the app is ready with `deviceflow_intent_failed` and `deviceflow_intent_aborted`, and add the error to the Unknown Intent Error and Invalid State page events

- [#26419](https://github.com/LedgerHQ/ledger-live/pull/26419) [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the experimental header and screen to Lumen in the new Settings, link the header to Developer or Debug, and add a Hide Developer mode banner toggle

- [#25945](https://github.com/LedgerHQ/ledger-live/pull/25945) [`a6f17fb`](https://github.com/LedgerHQ/ledger-live/commit/a6f17fb2231d33720eea6cfefb996d01e348945e) Thanks [@ishaba](https://github.com/ishaba)! - Show a spinner on the mobile Send network fees while the Tronify eligibility check is pending

- [#26282](https://github.com/LedgerHQ/ledger-live/pull/26282) [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the InfoState debug tool into the Debug settings package for desktop and mobile

- [#26194](https://github.com/LedgerHQ/ledger-live/pull/26194) [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Start tour, Transactions alerts, Videos and Lottie debug tools to Lumen with the V4 background.

- [#26461](https://github.com/LedgerHQ/ledger-live/pull/26461) [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Keep the Bitcoin receive address unused when two syncs of the same account overlap

- [#26174](https://github.com/LedgerHQ/ledger-live/pull/26174) [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): Describe the live-app manifest dapp per chain family: evm keeps chainID, solana networks use a cluster

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26491](https://github.com/LedgerHQ/ledger-live/pull/26491) [`9d31fd6`](https://github.com/LedgerHQ/ledger-live/commit/9d31fd68e86990ce91430fe3e83db92901b1617c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Make the whole device card pressable in the connect new device screen, not only its Connect button

- [#26293](https://github.com/LedgerHQ/ledger-live/pull/26293) [`5ef80db`](https://github.com/LedgerHQ/ledger-live/commit/5ef80db814fb8e21d5618c513ac25736e5945572) Thanks [@Justkant](https://github.com/Justkant)! - Select dApp injected provider script from `manifest.dapp.provider` on Desktop and Mobile

- [#26186](https://github.com/LedgerHQ/ledger-live/pull/26186) [`dafa2a2`](https://github.com/LedgerHQ/ledger-live/commit/dafa2a287fd037032931fc75e32e112752dbde2d) Thanks [@henri-ly](https://github.com/henri-ly)! - Send `tx_settlement` observability logs to Datadog from Ledger Wallet Mobile

- [#26216](https://github.com/LedgerHQ/ledger-live/pull/26216) [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the device firmware version with every onboarding event: `onboardingDeviceVersion` is the version read when the onboarding starts, and `updatedDeviceVersion` is the new version after an OS update.

- [#26064](https://github.com/LedgerHQ/ledger-live/pull/26064) [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(tracking): track late operations found by an account sync

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26259](https://github.com/LedgerHQ/ledger-live/pull/26259) [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79) Thanks [@semeano](https://github.com/semeano)! - Fix Alpen mainnet explorer URL

- [#26185](https://github.com/LedgerHQ/ledger-live/pull/26185) [`5304ed7`](https://github.com/LedgerHQ/ledger-live/commit/5304ed7e4c50e55a9637c0d847a7a0505c0b0f8e) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Open the XRP add asset review as a regular screen instead of a modal, so its header no longer overlaps the iOS status bar, and open the XRP Select asset sheet below the status bar

- [#26214](https://github.com/LedgerHQ/ledger-live/pull/26214) [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Open the swap details from See details before the provider-sent transaction (1inch Fusion) is synced

- [#26173](https://github.com/LedgerHQ/ledger-live/pull/26173) [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Large Mover tool to the mobile Settings Debug menu

- [#26455](https://github.com/LedgerHQ/ledger-live/pull/26455) [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Select the dApp account from the manifest network currencies for any chain family, ignore an initial account that no manifest network supports, and cover the Desktop and Mobile account gates with a Solana manifest

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

- [#26487](https://github.com/LedgerHQ/ledger-live/pull/26487) [`0fec709`](https://github.com/LedgerHQ/ledger-live/commit/0fec7099cfe0ebafe8b2eead37d522557d208d86) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Translate the Move up and Move down accessibility actions of the card assets drawer

- [#26234](https://github.com/LedgerHQ/ledger-live/pull/26234) [`e9142f2`](https://github.com/LedgerHQ/ledger-live/commit/e9142f21f713abca6b8a98798000810b94c5b5e3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Apply the V4 header to the mobile Settings Debug tools of Features and flows and migrate some of them to Lumen

- [#25902](https://github.com/LedgerHQ/ledger-live/pull/25902) [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0) Thanks [@sarneijim](https://github.com/sarneijim)! - Retry reconnecting to the same device during onboarding for up to 30 seconds and keep app installation pending until the install queue is known.

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Open the native operation details from a live app with custom.openOperationDetails

- [#26207](https://github.com/LedgerHQ/ledger-live/pull/26207) [`1e3c94b`](https://github.com/LedgerHQ/ledger-live/commit/1e3c94b47849d7fc6244b2d76934a74c752f3773) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove unused BenchmarkQRStream debug screen

- [#26344](https://github.com/LedgerHQ/ledger-live/pull/26344) [`480c892`](https://github.com/LedgerHQ/ledger-live/commit/480c89282ad3a28cde064d55ed939323e40bcc76) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix Send info sheets (recipient address, tag help, XRP issuer fee, Aleo estimated time) drawn under the Android navigation bar

- [#26050](https://github.com/LedgerHQ/ledger-live/pull/26050) [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop asking users to enable blind signing when the Ethereum app rejects transaction data with blind signing already on, when signing through DmkSignerEth

- [#25951](https://github.com/LedgerHQ/ledger-live/pull/25951) [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47) Thanks [@qperrot](https://github.com/qperrot)! - Keep each Live App's storage under its own key so store IDs can no longer collide; Recover's saved state carries over, other Live Apps start with empty storage

- [#26111](https://github.com/LedgerHQ/ledger-live/pull/26111) [`368bb8f`](https://github.com/LedgerHQ/ledger-live/commit/368bb8f637f0c30c723ce0f68465641af42e26f7) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Hide frozen XRP tokens from mobile send pickers and tag them Frozen in token lists, wrapping long token names next to the tag

- [#26192](https://github.com/LedgerHQ/ledger-live/pull/26192) [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Swap, Snackbars, Tooltip and Terms of use debug tools to Lumen with the V4 background.

- [#26345](https://github.com/LedgerHQ/ledger-live/pull/26345) [`7289183`](https://github.com/LedgerHQ/ledger-live/commit/7289183d113d3d9b5f9a823f508dd6d6cadf92c9) Thanks [@henri-ly](https://github.com/henri-ly)! - Report a raw signing attempt closed in the device intent drawer, or cut off by a device disconnection, as the SignRawTransaction stack does

- [#26410](https://github.com/LedgerHQ/ledger-live/pull/26410) [`95e40f5`](https://github.com/LedgerHQ/ledger-live/commit/95e40f55b8092e132530c04cf4596be89484c7fe) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.75.0

  - Updated `@typescript-eslint/parser` to `8.75.0`

- [#26480](https://github.com/LedgerHQ/ledger-live/pull/26480) [`be2efc9`](https://github.com/LedgerHQ/ledger-live/commit/be2efc90e8e083a38499772d7853e7ce0f94b45d) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.9`
  - Updated `@rsdoctor/core` to `2.0.4`
  - Updated `@rslib/core` to `1.1.1`
  - Updated `@rspack/cli` to `2.3.7`
  - Updated `@rspack/core` to `2.3.7`
  - Updated `@rspack/plugin-react-refresh` to `2.0.4`

- [#26478](https://github.com/LedgerHQ/ledger-live/pull/26478) [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Restore the tx payload and the clear text error values in the broadcast log events sent to Datadog

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26057](https://github.com/LedgerHQ/ledger-live/pull/26057) [`81ed19b`](https://github.com/LedgerHQ/ledger-live/commit/81ed19b27737f23616030db06c1b31ead4a37db5) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26377](https://github.com/LedgerHQ/ledger-live/pull/26377) [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Key Cardano UTXOs by their on-chain output index and rebuild stored UTXOs once, so a failed transaction's collateral return no longer leaves a phantom balance

- [#26446](https://github.com/LedgerHQ/ledger-live/pull/26446) [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Add an error.group attribute to broadcast failure logs to group them

- [#19509](https://github.com/LedgerHQ/ledger-live/pull/19509) [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d) Thanks [@Justkant](https://github.com/Justkant)! - Split wallet-api `useDappLogic` into granular logic/handlers/react modules mirroring the react.ts/logic.ts split. Internal refactor with no behavior change: the dApp EIP-1193 business logic moves to `wallet-api/logic/dapp`, the JSON-RPC method handlers to `wallet-api/handlers/dapp`, and the hooks (`useDappLogic`, `useDappAccountLogic`, `useDappCurrentAccount`) to `wallet-api/react`. Consumers updated to the new direct module imports.

- [#26114](https://github.com/LedgerHQ/ledger-live/pull/26114) [`3f3b105`](https://github.com/LedgerHQ/ledger-live/commit/3f3b105a8d77be335d6380f03954826a60876644) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Explain why an XRPL token the account isn't approved to send can't be removed. Check the XRP balance limit on its own screen, refuse a limit far longer than the maximum, offer Get XRP when the account isn't activated, ask for XRP with Go to swap when a token removal fee isn't covered while still showing any other refusal, align the add asset copy with the designs, lay out the edit details rows like the review, show the token issuer on the manage assets card, linked to the explorer, and always show the locked amount on the add asset review, with skeletons while the issuer fee and reserve load

- [#15563](https://github.com/LedgerHQ/ledger-live/pull/15563) [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8) Thanks [@Justkant](https://github.com/Justkant)! - Split monolithic wallet-api `react.ts` and `logic.ts` into granular per-handler/per-hook modules with ref-based handler registration. Internal refactor with no behavior change; consumers updated to direct module imports.

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

### Patch Changes

- Updated dependencies [[`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd), [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88), [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76), [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`0138b50`](https://github.com/LedgerHQ/ledger-live/commit/0138b509eee72a56168702745c756e7bd25f4fc6), [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07), [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8), [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0), [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252), [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc), [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a), [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8), [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981), [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0), [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a), [`c786651`](https://github.com/LedgerHQ/ledger-live/commit/c786651ad7947d053ad7f7c081f16f6f17af4598), [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7), [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518), [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e), [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692), [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a), [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5), [`bbb5e01`](https://github.com/LedgerHQ/ledger-live/commit/bbb5e01a58b47cabdaf18bf18b15b5ae18a90f49), [`11fc633`](https://github.com/LedgerHQ/ledger-live/commit/11fc633439186c403f5d0c7478b3295b92de6e12), [`def9d28`](https://github.com/LedgerHQ/ledger-live/commit/def9d28d4ac679c6176f69bbf636c780c5a1945e), [`54e5e8c`](https://github.com/LedgerHQ/ledger-live/commit/54e5e8c8ffee7c521c7ac239972f91a97381057f), [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13), [`8507797`](https://github.com/LedgerHQ/ledger-live/commit/8507797eb02caa3c1fa132ec33a1a9d4ba18a3e3), [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b), [`29ad347`](https://github.com/LedgerHQ/ledger-live/commit/29ad34769bc2ccd25b1f27ec14e686d6a46a2ac8), [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08), [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e), [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d), [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4), [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74), [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a), [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3), [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2), [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558), [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122), [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06), [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843), [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798), [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa), [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871), [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11), [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18), [`6578bc1`](https://github.com/LedgerHQ/ledger-live/commit/6578bc124775daaf0bca385ba41aa5505f8c88b0), [`0fec709`](https://github.com/LedgerHQ/ledger-live/commit/0fec7099cfe0ebafe8b2eead37d522557d208d86), [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268), [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e), [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337), [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`02a3aba`](https://github.com/LedgerHQ/ledger-live/commit/02a3aba0914d2ce98f2506b1f6ac4fa38968618d), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @domain/api-aggregated-assets@0.10.0
  - @features/flow-stake-position@0.3.0
  - @shared/feature-flags@0.35.0
  - @features/platform-borrow@0.2.0
  - @features/flow-borrow-asset-cta@0.2.0
  - @features/flow-settings-debug@0.3.0
  - @features/platform-device-onboarding@0.10.0
  - @features/flow-device-onboarding@0.3.0
  - @domain/entity-settings-security@0.2.0
  - @features/platform-settings-privacy@0.2.0
  - @features/flow-analytics-consent@0.3.0
  - @features/platform-settings-currency@0.2.0
  - @shared/ui-glow@0.3.0
  - @shared/ui-karaoke@0.6.0
  - @devtools/shell@0.18.0
  - @domain/entity-settings-asset-management@0.2.0
  - @domain/entity-settings-notifications@0.2.0
  - @features/platform-settings-theme@0.2.0
  - @features/platform-settings-language@0.2.0
  - @features/flow-account-detail-hero@0.8.0
  - @shared/ui-queued-bottom-sheet@0.10.0
  - @features/platform-aggregated-assets@0.9.0
  - @devtools/bindings@0.20.0
  - @domain/entity-account@0.7.0
  - @features/platform-wallet-api-operation-details@0.2.0
  - @ledgerhq/live-dmk-shared@0.44.0
  - @ledgerhq/coin-bitcoin@1.6.0
  - @features/platform-device-intent@5.7.0
  - @shared/api-services@0.16.0
  - @features/flow-device-os-update@0.6.0
  - @features/platform-intent-wallet-sync@0.5.0
  - @ledgerhq/hw-transport-http@6.39.0
  - @features/flow-perps-asset-entry-points@0.2.0
  - @shared/cloud-sync@0.5.0
  - @features/platform-wallet-sync@0.2.0
  - @ledgerhq/transaction-observability@0.10.0
  - @features/platform-device-onboarding-analytics@0.4.0
  - @domain/entity-currency-crypto@0.23.0
  - @ledgerhq/coin-stacks@0.39.0
  - @ledgerhq/coin-multiversx@1.10.0
  - @ledgerhq/coin-filecoin@3.3.0
  - @ledgerhq/coin-concordium@3.1.0
  - @devtools/wire@0.6.0
  - @features/flow-pay-card-assets@0.10.0
  - @features/platform-coin-observability@0.5.0
  - @ledgerhq/live-signer-evm@0.26.0
  - @domain/entity-account-name@0.7.0
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-gate@0.3.0
  - @features/flow-receive@0.6.0
  - @features/platform-account-source-coin-module@0.7.0
  - @domain/entity-account-receive@0.3.0
  - @domain/api-account-data@0.9.0
  - @ledgerhq/ledger-wallet-framework@4.1.0
  - @ledgerhq/live-send@0.2.5
  - @features/flow-account-analytics@0.4.1
  - @features/flow-account-detail@0.7.1
  - @features/flow-agent-intent-entry-points@0.3.3
  - @features/flow-contacts-add-address@0.11.3
  - @features/flow-large-screen-upsell@2.5.4
  - @features/flow-pay-feature-tour@0.11.3
  - @features/flow-portfolio-services-entry-points@0.4.2
  - @features/flow-settings@0.3.1
  - @features/platform-contacts@0.14.1
  - @features/platform-currencies@0.16.1
  - @features/platform-feature-flags@0.13.4
  - @features/platform-feature-flags-firebase@0.1.9
  - @features/flow-account-detail-balance-summary@0.1.2
  - @features/flow-account-detail-delegations@0.4.2
  - @features/flow-account-detail-settings@0.4.2
  - @features/flow-app-longer-password@0.1.8
  - @features/flow-app-password-removal@0.3.3
  - @features/flow-app-protection-prompt@0.2.3
  - @features/flow-device-mock-server@0.3.1
  - @features/flow-fear-and-greed@0.7.2
  - @features/flow-contacts-detail@0.7.1
  - @features/flow-contacts-edit-address@0.9.1
  - @features/flow-contacts-edit-contact@0.10.1
  - @features/flow-history-export@0.4.1
  - @features/flow-pay-balance@0.13.1
  - @features/flow-pay-bank-transfer@0.7.1
  - @features/flow-pay-card-auth@0.15.1
  - @features/flow-pay-card-details@0.13.1
  - @features/flow-pay-card-transactions@0.9.1
  - @features/flow-pay-card-widget@0.9.1
  - @features/flow-pay-contact@0.12.1
  - @features/flow-pay-deposit@0.8.1
  - @features/flow-predictions@0.5.2
  - @features/flow-settings-general@0.3.1
  - @shared/ui-info-state@0.10.1
  - @domain/api-market-countervalues@0.5.2
  - @domain/entity-account-balance@0.5.1
  - @domain/entity-account-balance-history@0.4.2
  - @domain/entity-account-data@0.7.2
  - @domain/entity-account-operation@0.5.1
  - @domain/entity-account-staking@0.2.1
  - @ledgerhq/live-wallet@1.4.2
  - @ledgerhq/live-dmk-mobile@0.38.1
  - @ledgerhq/live-signer-tron@0.2.10
  - @domain/entity-analytics-consent@0.2.3
  - @domain/entity-contact@0.14.1
  - @domain/entity-interest-rate@0.4.1
  - @features/platform-intent-hyperliquid-sign@0.1.1
  - @features/platform-intent-verify-address@0.5.1
  - @features/platform-predictions@0.5.1
  - @domain/api-card-management@0.10.3
  - @domain/api-currency-fiat@0.6.3
  - @domain/api-currency-token@0.9.3
  - @domain/api-market-chart@0.2.2
  - @domain/api-market-index-altcoin-season@0.5.3
  - @domain/api-market-index-fear-and-greed@0.5.3
  - @domain/api-market-index-global@0.2.2
  - @domain/api-market-trending-categories@0.2.2
  - @domain/api-push-devices@0.3.4
  - @features/platform-card@0.10.4
  - @domain/entity-currency@0.5.4
  - @domain/entity-currency-token@0.6.3
  - @domain/entity-market-countervalues@0.6.3
  - @features/flow-account-detail-notices@0.3.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.3
  - @ledgerhq/wallet-analytics@0.5.10
  - @ledgerhq/wallet-pnl@0.10.4
  - @features/flow-pay-card@0.9.5
  - @ledgerhq/coin-canton@4.1.1
  - @ledgerhq/coin-casper@3.9.3
  - @features/flow-contacts@0.18.5
  - @features/flow-contacts-add-contact@0.10.6
  - @features/flow-contacts-delete-address@0.5.1
  - @features/flow-contacts-delete-contact@0.6.1
  - @features/flow-contacts-list@0.14.1
  - @features/platform-content-ab-tests@0.2.9
  - @features/flow-settings-about@0.3.1
  - @features/flow-settings-asset-management@0.2.1
  - @features/flow-settings-developer@0.2.1
  - @features/flow-settings-help@0.3.1
  - @features/flow-settings-notifications@0.3.1
  - @features/flow-settings-privacy@0.3.1
  - @features/flow-settings-security@0.3.1
  - @features/flow-app-unlock@0.2.6
  - @features/platform-account-add@0.2.1
  - @features/flow-app-availability@0.4.3

## 4.33.0-next.0

### Minor Changes

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position dialog a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position sheet a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#25224](https://github.com/LedgerHQ/ledger-live/pull/25224) [`b58a8d7`](https://github.com/LedgerHQ/ledger-live/commit/b58a8d751a7551adb192990753d1e231f05494ec) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL delegation of the new account page in the stake position sheet from its View details action, behind the `accountPage` parameter of the `ptxEarnSolStaking` feature flag

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Show the SOL stake position sheet from the Earn backend data layer at the app level, sign its exit through the device intent executor with its result in the same sheet, and let Earn fall back to its own menu when the position cannot be shown

- [#26053](https://github.com/LedgerHQ/ledger-live/pull/26053) [`434d0a4`](https://github.com/LedgerHQ/ledger-live/commit/434d0a47558dd6e1cf3d537fe0570e47d9ebef73) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the SOL stake position sheet: its details, then its full deactivation or withdrawal signed on the device. The feature is behind the `ptxEarnSolStaking` feature flag

- [#25001](https://github.com/LedgerHQ/ledger-live/pull/25001) [`a5b3035`](https://github.com/LedgerHQ/ledger-live/commit/a5b30359b550a2cf5320c29d627db01f69d8e443) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Configure the Earn service of the app and host the bottom sheet that the Wallet API stake position request opens

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - LWM opens a SOL stake position from the Earn dashboard in one bottom sheet, then signs the full deactivation or withdraw-all, behind the `ptxEarnSolStaking` feature flag

- [#26257](https://github.com/LedgerHQ/ledger-live/pull/26257) [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

- [#26384](https://github.com/LedgerHQ/ledger-live/pull/26384) [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the addAccountDeviceIntent flag, with a currency list, and send addAccountDeviceIntent in analytics

- [#26415](https://github.com/LedgerHQ/ledger-live/pull/26415) [`ed26faf`](https://github.com/LedgerHQ/ledger-live/commit/ed26faf1b510a9299341aa056bc34c9ab5331ae3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add account: explain server, network, unsupported derivation and unsupported asset scan errors, and hide the empty found count before the first account

- [#26448](https://github.com/LedgerHQ/ledger-live/pull/26448) [`3f854c3`](https://github.com/LedgerHQ/ledger-live/commit/3f854c33fa16d4b83ecef0b791681cd78f19c3a5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Track the new Add Account scan and send addAccountFlow on the new and legacy Add Account events

- [#26168](https://github.com/LedgerHQ/ledger-live/pull/26168) [`da404bf`](https://github.com/LedgerHQ/ledger-live/commit/da404bf57e6e14b1475f7db29b6b923c1ef1f922) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add a Borrow CTA on eligible collateral and borrowed-token asset pages on mobile, gated by the borrowMarkets flag, and open the Borrow deposit flow from it or from ledgerlive://borrow?intent=deposit

- [#24743](https://github.com/LedgerHQ/ledger-live/pull/24743) [`40c1689`](https://github.com/LedgerHQ/ledger-live/commit/40c1689c0a7813c865bb9060130cfdd8236c11ff) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Remove the legacy accounts screen: `ledgerlive://account` now opens the crypto addresses screen, or the matching account or asset page when `currency` and `address` match one. The link is ignored until onboarding is complete.

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26222](https://github.com/LedgerHQ/ledger-live/pull/26222) [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the genuine check screen and its error dialogs to the desktop device onboarding funnel, sharing its props mapping with mobile

- [#26133](https://github.com/LedgerHQ/ledger-live/pull/26133) [`862e395`](https://github.com/LedgerHQ/ledger-live/commit/862e395bff484f78800636448adf108576d5c815) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Rename the device onboarding pause dialog to "Pause setup now?" with a "Leave" button

- [#26167](https://github.com/LedgerHQ/ledger-live/pull/26167) [`ada3310`](https://github.com/LedgerHQ/ledger-live/commit/ada331017e29dcf42be8401ab62e0d0b3e9a96ea) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Gather the saved settings upgrades and add the sections that compose and split the saved settings

- [#26178](https://github.com/LedgerHQ/ledger-live/pull/26178) [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Security settings values (hide balance, MEV protection, auto-lock) out of the apps into their own package

- [#26249](https://github.com/LedgerHQ/ledger-live/pull/26249) [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Privacy settings values (app performance, personalized experience, bug reports and the analytics consent) out of the apps into their own package, and share the "is tracking on" rule between both apps

- [#26387](https://github.com/LedgerHQ/ledger-live/pull/26387) [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Currency settings value out of the apps into its own package

- [#26118](https://github.com/LedgerHQ/ledger-live/pull/26118) [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the device onboarding Flow screen to @features/flow-device-onboarding and give the Connect screen a props-only view

- [#26209](https://github.com/LedgerHQ/ledger-live/pull/26209) [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Remove the PIN info card from the Nano setup screen

- [#26183](https://github.com/LedgerHQ/ledger-live/pull/26183) [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Asset management settings values (token toggles, hidden tokens, crypto assets settings, memo warning skip) out of the apps into their own package

- [#26179](https://github.com/LedgerHQ/ledger-live/pull/26179) [`8507797`](https://github.com/LedgerHQ/ledger-live/commit/8507797eb02caa3c1fa132ec33a1a9d4ba18a3e3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Notifications settings values out of the mobile app into their own package

- [#26253](https://github.com/LedgerHQ/ledger-live/pull/26253) [`3f6f701`](https://github.com/LedgerHQ/ledger-live/commit/3f6f7019ce4688924e7f158e3a5787dbec8ff28c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the "Contacts" profile menu entry point to "Ledger Address Book"

- [#26223](https://github.com/LedgerHQ/ledger-live/pull/26223) [`ef5e0d2`](https://github.com/LedgerHQ/ledger-live/commit/ef5e0d2e5ac3abd40052b6fbaca1bba3a2ff1312) Thanks [@LucHebrard](https://github.com/LucHebrard)! - Hide the iOS keyboard accessory bar (up and down arrows, Done) on text fields inside the Recover webview.

- [#26286](https://github.com/LedgerHQ/ledger-live/pull/26286) [`ea4f1da`](https://github.com/LedgerHQ/ledger-live/commit/ea4f1da343c98fd4bba73b26f4765a06be07d2ee) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Device intent executor, Firmware update, Device simulation and Queued drawers debug screens to Lumen

- [#26306](https://github.com/LedgerHQ/ledger-live/pull/26306) [`c17124f`](https://github.com/LedgerHQ/ledger-live/commit/c17124f9cc0fc8e16b3eed7607b80476cdcc9435) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Share the content logic of the SOL stake position sheet with the shared stake position flow, with no change for the user

- [#26315](https://github.com/LedgerHQ/ledger-live/pull/26315) [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Update mobile onboarding Genuine Check wording

- [#26314](https://github.com/LedgerHQ/ledger-live/pull/26314) [`177a808`](https://github.com/LedgerHQ/ledger-live/commit/177a8089ccf0ec70a7400a1a6e5495f7527151f3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Terms of use update drawer to Lumen and move it to the mvvm layer

- [#26333](https://github.com/LedgerHQ/ledger-live/pull/26333) [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Speed up the OS update check in the device onboarding by resolving the update path instead of fetching the full device metadata

- [#26322](https://github.com/LedgerHQ/ledger-live/pull/26322) [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Theme settings values out of the apps into their own package

- [#26340](https://github.com/LedgerHQ/ledger-live/pull/26340) [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Language and Region settings values out of the apps into their own package

- [#26439](https://github.com/LedgerHQ/ledger-live/pull/26439) [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(wallet-sync): show the Ledger Sync code input after a QR scan and both code steps in full in the Lumen sheet (LIVE-43614)

- [#26375](https://github.com/LedgerHQ/ledger-live/pull/26375) [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a 0.00 balance in the account detail header for testnet accounts without countervalue

- [#26417](https://github.com/LedgerHQ/ledger-live/pull/26417) [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Raise the visibility of the device onboarding Setup stepper and info cards

- [#26424](https://github.com/LedgerHQ/ledger-live/pull/26424) [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Replace the tooltip icon with a chevron on the info card of the new device onboarding

- [#26395](https://github.com/LedgerHQ/ledger-live/pull/26395) [`797a728`](https://github.com/LedgerHQ/ledger-live/commit/797a7288a10bcfef999bbb83f9d2581af413893c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open Asset Detail from the account deeplink and after deleting an account, and remove the legacy asset page

- [#26396](https://github.com/LedgerHQ/ledger-live/pull/26396) [`bc0ed65`](https://github.com/LedgerHQ/ledger-live/commit/bc0ed657e85675e88e09188001ebd88b9e76bad0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add assetWithFunds property to the Asset page event

- [#26411](https://github.com/LedgerHQ/ledger-live/pull/26411) [`2552145`](https://github.com/LedgerHQ/ledger-live/commit/2552145937c3d9ce7280accad37e07fd62fb7b04) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow portfolio on portfolio asset entry points and explore_all on desktop stocks empty state

- [#26439](https://github.com/LedgerHQ/ledger-live/pull/26439) [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(bottom-sheet): keep dynamic sheet content above the keyboard on iOS and Android (LIVE-43702)

- [#26438](https://github.com/LedgerHQ/ledger-live/pull/26438) [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow market banner or asset section and a category property on portfolio entry points

- [#25872](https://github.com/LedgerHQ/ledger-live/pull/25872) [`ede3453`](https://github.com/LedgerHQ/ledger-live/commit/ede3453abcd545eec5e9dff354587c8bda29ba66) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Add test ids to the My Ledger Buy now link and the purchase device screen for e2e

- [#26154](https://github.com/LedgerHQ/ledger-live/pull/26154) [`68ecf43`](https://github.com/LedgerHQ/ledger-live/commit/68ecf431af23ab7328a5f634d88d96c0ed9c4c76) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show the Aleo amount and fee record errors in English in the new mobile send flow

- [#26474](https://github.com/LedgerHQ/ledger-live/pull/26474) [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the lwmAssetAllocationRevamp feature flag

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Follow a pending operation to its confirmed version in the operation details, and show the user's own operation before its fees

- [#25346](https://github.com/LedgerHQ/ledger-live/pull/25346) [`f797fb9`](https://github.com/LedgerHQ/ledger-live/commit/f797fb98b77f912711bf916ac25607584fae09f9) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Rename the Borrow entry point and services tile labels to "Crypto Loan"

- [#25928](https://github.com/LedgerHQ/ledger-live/pull/25928) [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Locked, Device Busy and Disconnected screens for Connect App errors that showed the generic error screen, and track the error that reported a disconnection

- [#26398](https://github.com/LedgerHQ/ledger-live/pull/26398) [`d2e2e0f`](https://github.com/LedgerHQ/ledger-live/commit/d2e2e0f7550331900ac827ce71890118b9cec82c) Thanks [@KVNLS](https://github.com/KVNLS)! - Open iOS secure WebSockets with URLSession so they negotiate TLS 1.3 and send the app's User-Agent

- [#26072](https://github.com/LedgerHQ/ledger-live/pull/26072) [`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a) Thanks [@amaslakov](https://github.com/amaslakov)! - Tell Celo users why the Celo app rejects a transaction instead of always asking to enable blind signing

- [#26206](https://github.com/LedgerHQ/ledger-live/pull/26206) [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS update banners to desktop

- [#26368](https://github.com/LedgerHQ/ledger-live/pull/26368) [`c8ddefc`](https://github.com/LedgerHQ/ledger-live/commit/c8ddefcc50fa48aa45f3ed0f549b09021b5e6ae1) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Bump Lumen UI packages and keep the full recipient text in the mobile Send recipient card

- [#26454](https://github.com/LedgerHQ/ledger-live/pull/26454) [`54735cc`](https://github.com/LedgerHQ/ledger-live/commit/54735ccaa2206432f411b39b787205bd6479359d) Thanks [@benruseau](https://github.com/benruseau)! - Open the new OS update flow for bootloader repair from the onboarding sync and from the device actions used during onboarding

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26126](https://github.com/LedgerHQ/ledger-live/pull/26126) [`55cdea8`](https://github.com/LedgerHQ/ledger-live/commit/55cdea8fb4569a841b91a36eeb1544c48fcf8b01) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Align the XRP add asset and manage assets screens with desktop and the designs: link the asset issuer to the explorer, show the maximum balance limit as the field placeholder with a clear button, and close manage assets after a successful edit

- [#26172](https://github.com/LedgerHQ/ledger-live/pull/26172) [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Settings debugging screens to Lumen with the V4 background.

- [#26341](https://github.com/LedgerHQ/ledger-live/pull/26341) [`5f22685`](https://github.com/LedgerHQ/ledger-live/commit/5f22685e546a561e24faeb1c102f141b124175d2) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Close the keyboard before opening the Send memo help and memo type sheets

- [#26400](https://github.com/LedgerHQ/ledger-live/pull/26400) [`98a6ea7`](https://github.com/LedgerHQ/ledger-live/commit/98a6ea73dda2c9827722ca82c750a2d00a43b67a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the Mock server, HTTP Transport, Custom CAL reference and Load Manifest settings screens to the Lumen header and components

- [#26348](https://github.com/LedgerHQ/ledger-live/pull/26348) [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Perps entry points to the global search and to the asset page behind the entryPointsServices flag

- [#25846](https://github.com/LedgerHQ/ledger-live/pull/25846) [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Track device flow errors after the app is ready with `deviceflow_intent_failed` and `deviceflow_intent_aborted`, and add the error to the Unknown Intent Error and Invalid State page events

- [#26419](https://github.com/LedgerHQ/ledger-live/pull/26419) [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the experimental header and screen to Lumen in the new Settings, link the header to Developer or Debug, and add a Hide Developer mode banner toggle

- [#25945](https://github.com/LedgerHQ/ledger-live/pull/25945) [`a6f17fb`](https://github.com/LedgerHQ/ledger-live/commit/a6f17fb2231d33720eea6cfefb996d01e348945e) Thanks [@ishaba](https://github.com/ishaba)! - Show a spinner on the mobile Send network fees while the Tronify eligibility check is pending

- [#26282](https://github.com/LedgerHQ/ledger-live/pull/26282) [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the InfoState debug tool into the Debug settings package for desktop and mobile

- [#26194](https://github.com/LedgerHQ/ledger-live/pull/26194) [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Start tour, Transactions alerts, Videos and Lottie debug tools to Lumen with the V4 background.

- [#26461](https://github.com/LedgerHQ/ledger-live/pull/26461) [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Keep the Bitcoin receive address unused when two syncs of the same account overlap

- [#26174](https://github.com/LedgerHQ/ledger-live/pull/26174) [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): Describe the live-app manifest dapp per chain family: evm keeps chainID, solana networks use a cluster

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26491](https://github.com/LedgerHQ/ledger-live/pull/26491) [`9d31fd6`](https://github.com/LedgerHQ/ledger-live/commit/9d31fd68e86990ce91430fe3e83db92901b1617c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Make the whole device card pressable in the connect new device screen, not only its Connect button

- [#26293](https://github.com/LedgerHQ/ledger-live/pull/26293) [`5ef80db`](https://github.com/LedgerHQ/ledger-live/commit/5ef80db814fb8e21d5618c513ac25736e5945572) Thanks [@Justkant](https://github.com/Justkant)! - Select dApp injected provider script from `manifest.dapp.provider` on Desktop and Mobile

- [#26186](https://github.com/LedgerHQ/ledger-live/pull/26186) [`dafa2a2`](https://github.com/LedgerHQ/ledger-live/commit/dafa2a287fd037032931fc75e32e112752dbde2d) Thanks [@henri-ly](https://github.com/henri-ly)! - Send `tx_settlement` observability logs to Datadog from Ledger Wallet Mobile

- [#26216](https://github.com/LedgerHQ/ledger-live/pull/26216) [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the device firmware version with every onboarding event: `onboardingDeviceVersion` is the version read when the onboarding starts, and `updatedDeviceVersion` is the new version after an OS update.

- [#26064](https://github.com/LedgerHQ/ledger-live/pull/26064) [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(tracking): track late operations found by an account sync

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26259](https://github.com/LedgerHQ/ledger-live/pull/26259) [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79) Thanks [@semeano](https://github.com/semeano)! - Fix Alpen mainnet explorer URL

- [#26185](https://github.com/LedgerHQ/ledger-live/pull/26185) [`5304ed7`](https://github.com/LedgerHQ/ledger-live/commit/5304ed7e4c50e55a9637c0d847a7a0505c0b0f8e) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Open the XRP add asset review as a regular screen instead of a modal, so its header no longer overlaps the iOS status bar, and open the XRP Select asset sheet below the status bar

- [#26214](https://github.com/LedgerHQ/ledger-live/pull/26214) [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Open the swap details from See details before the provider-sent transaction (1inch Fusion) is synced

- [#26173](https://github.com/LedgerHQ/ledger-live/pull/26173) [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Large Mover tool to the mobile Settings Debug menu

- [#26455](https://github.com/LedgerHQ/ledger-live/pull/26455) [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Select the dApp account from the manifest network currencies for any chain family, ignore an initial account that no manifest network supports, and cover the Desktop and Mobile account gates with a Solana manifest

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

- [#26487](https://github.com/LedgerHQ/ledger-live/pull/26487) [`0fec709`](https://github.com/LedgerHQ/ledger-live/commit/0fec7099cfe0ebafe8b2eead37d522557d208d86) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Translate the Move up and Move down accessibility actions of the card assets drawer

- [#26234](https://github.com/LedgerHQ/ledger-live/pull/26234) [`e9142f2`](https://github.com/LedgerHQ/ledger-live/commit/e9142f21f713abca6b8a98798000810b94c5b5e3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Apply the V4 header to the mobile Settings Debug tools of Features and flows and migrate some of them to Lumen

- [#25902](https://github.com/LedgerHQ/ledger-live/pull/25902) [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0) Thanks [@sarneijim](https://github.com/sarneijim)! - Retry reconnecting to the same device during onboarding for up to 30 seconds and keep app installation pending until the install queue is known.

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Open the native operation details from a live app with custom.openOperationDetails

- [#26207](https://github.com/LedgerHQ/ledger-live/pull/26207) [`1e3c94b`](https://github.com/LedgerHQ/ledger-live/commit/1e3c94b47849d7fc6244b2d76934a74c752f3773) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove unused BenchmarkQRStream debug screen

- [#26344](https://github.com/LedgerHQ/ledger-live/pull/26344) [`480c892`](https://github.com/LedgerHQ/ledger-live/commit/480c89282ad3a28cde064d55ed939323e40bcc76) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix Send info sheets (recipient address, tag help, XRP issuer fee, Aleo estimated time) drawn under the Android navigation bar

- [#26050](https://github.com/LedgerHQ/ledger-live/pull/26050) [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop asking users to enable blind signing when the Ethereum app rejects transaction data with blind signing already on, when signing through DmkSignerEth

- [#25951](https://github.com/LedgerHQ/ledger-live/pull/25951) [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47) Thanks [@qperrot](https://github.com/qperrot)! - Keep each Live App's storage under its own key so store IDs can no longer collide; Recover's saved state carries over, other Live Apps start with empty storage

- [#26111](https://github.com/LedgerHQ/ledger-live/pull/26111) [`368bb8f`](https://github.com/LedgerHQ/ledger-live/commit/368bb8f637f0c30c723ce0f68465641af42e26f7) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Hide frozen XRP tokens from mobile send pickers and tag them Frozen in token lists, wrapping long token names next to the tag

- [#26192](https://github.com/LedgerHQ/ledger-live/pull/26192) [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile Swap, Snackbars, Tooltip and Terms of use debug tools to Lumen with the V4 background.

- [#26345](https://github.com/LedgerHQ/ledger-live/pull/26345) [`7289183`](https://github.com/LedgerHQ/ledger-live/commit/7289183d113d3d9b5f9a823f508dd6d6cadf92c9) Thanks [@henri-ly](https://github.com/henri-ly)! - Report a raw signing attempt closed in the device intent drawer, or cut off by a device disconnection, as the SignRawTransaction stack does

- [#26410](https://github.com/LedgerHQ/ledger-live/pull/26410) [`95e40f5`](https://github.com/LedgerHQ/ledger-live/commit/95e40f55b8092e132530c04cf4596be89484c7fe) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.75.0

  - Updated `@typescript-eslint/parser` to `8.75.0`

- [#26480](https://github.com/LedgerHQ/ledger-live/pull/26480) [`be2efc9`](https://github.com/LedgerHQ/ledger-live/commit/be2efc90e8e083a38499772d7853e7ce0f94b45d) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.9`
  - Updated `@rsdoctor/core` to `2.0.4`
  - Updated `@rslib/core` to `1.1.1`
  - Updated `@rspack/cli` to `2.3.7`
  - Updated `@rspack/core` to `2.3.7`
  - Updated `@rspack/plugin-react-refresh` to `2.0.4`

- [#26478](https://github.com/LedgerHQ/ledger-live/pull/26478) [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Restore the tx payload and the clear text error values in the broadcast log events sent to Datadog

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26057](https://github.com/LedgerHQ/ledger-live/pull/26057) [`81ed19b`](https://github.com/LedgerHQ/ledger-live/commit/81ed19b27737f23616030db06c1b31ead4a37db5) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26377](https://github.com/LedgerHQ/ledger-live/pull/26377) [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Key Cardano UTXOs by their on-chain output index and rebuild stored UTXOs once, so a failed transaction's collateral return no longer leaves a phantom balance

- [#26446](https://github.com/LedgerHQ/ledger-live/pull/26446) [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Add an error.group attribute to broadcast failure logs to group them

- [#19509](https://github.com/LedgerHQ/ledger-live/pull/19509) [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d) Thanks [@Justkant](https://github.com/Justkant)! - Split wallet-api `useDappLogic` into granular logic/handlers/react modules mirroring the react.ts/logic.ts split. Internal refactor with no behavior change: the dApp EIP-1193 business logic moves to `wallet-api/logic/dapp`, the JSON-RPC method handlers to `wallet-api/handlers/dapp`, and the hooks (`useDappLogic`, `useDappAccountLogic`, `useDappCurrentAccount`) to `wallet-api/react`. Consumers updated to the new direct module imports.

- [#26114](https://github.com/LedgerHQ/ledger-live/pull/26114) [`3f3b105`](https://github.com/LedgerHQ/ledger-live/commit/3f3b105a8d77be335d6380f03954826a60876644) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Explain why an XRPL token the account isn't approved to send can't be removed. Check the XRP balance limit on its own screen, refuse a limit far longer than the maximum, offer Get XRP when the account isn't activated, ask for XRP with Go to swap when a token removal fee isn't covered while still showing any other refusal, align the add asset copy with the designs, lay out the edit details rows like the review, show the token issuer on the manage assets card, linked to the explorer, and always show the locked amount on the add asset review, with skeletons while the issuer fee and reserve load

- [#15563](https://github.com/LedgerHQ/ledger-live/pull/15563) [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8) Thanks [@Justkant](https://github.com/Justkant)! - Split monolithic wallet-api `react.ts` and `logic.ts` into granular per-handler/per-hook modules with ref-based handler registration. Internal refactor with no behavior change; consumers updated to direct module imports.

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

### Patch Changes

- Updated dependencies [[`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd), [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88), [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76), [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`0138b50`](https://github.com/LedgerHQ/ledger-live/commit/0138b509eee72a56168702745c756e7bd25f4fc6), [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07), [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8), [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0), [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252), [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc), [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a), [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8), [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981), [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0), [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a), [`c786651`](https://github.com/LedgerHQ/ledger-live/commit/c786651ad7947d053ad7f7c081f16f6f17af4598), [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7), [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518), [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e), [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692), [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a), [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5), [`bbb5e01`](https://github.com/LedgerHQ/ledger-live/commit/bbb5e01a58b47cabdaf18bf18b15b5ae18a90f49), [`11fc633`](https://github.com/LedgerHQ/ledger-live/commit/11fc633439186c403f5d0c7478b3295b92de6e12), [`def9d28`](https://github.com/LedgerHQ/ledger-live/commit/def9d28d4ac679c6176f69bbf636c780c5a1945e), [`54e5e8c`](https://github.com/LedgerHQ/ledger-live/commit/54e5e8c8ffee7c521c7ac239972f91a97381057f), [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13), [`8507797`](https://github.com/LedgerHQ/ledger-live/commit/8507797eb02caa3c1fa132ec33a1a9d4ba18a3e3), [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b), [`29ad347`](https://github.com/LedgerHQ/ledger-live/commit/29ad34769bc2ccd25b1f27ec14e686d6a46a2ac8), [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08), [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e), [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d), [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4), [`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74), [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a), [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3), [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2), [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558), [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122), [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06), [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843), [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798), [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa), [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871), [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11), [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18), [`6578bc1`](https://github.com/LedgerHQ/ledger-live/commit/6578bc124775daaf0bca385ba41aa5505f8c88b0), [`0fec709`](https://github.com/LedgerHQ/ledger-live/commit/0fec7099cfe0ebafe8b2eead37d522557d208d86), [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268), [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e), [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337), [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`02a3aba`](https://github.com/LedgerHQ/ledger-live/commit/02a3aba0914d2ce98f2506b1f6ac4fa38968618d), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @domain/api-aggregated-assets@0.10.0-next.0
  - @features/flow-stake-position@0.3.0-next.0
  - @shared/feature-flags@0.35.0-next.0
  - @features/platform-borrow@0.2.0-next.0
  - @features/flow-borrow-asset-cta@0.2.0-next.0
  - @features/flow-settings-debug@0.3.0-next.0
  - @features/platform-device-onboarding@0.10.0-next.0
  - @features/flow-device-onboarding@0.3.0-next.0
  - @domain/entity-settings-security@0.2.0-next.0
  - @features/platform-settings-privacy@0.2.0-next.0
  - @features/flow-analytics-consent@0.3.0-next.0
  - @features/platform-settings-currency@0.2.0-next.0
  - @shared/ui-glow@0.3.0-next.0
  - @shared/ui-karaoke@0.6.0-next.0
  - @devtools/shell@0.18.0-next.0
  - @domain/entity-settings-asset-management@0.2.0-next.0
  - @domain/entity-settings-notifications@0.2.0-next.0
  - @features/platform-settings-theme@0.2.0-next.0
  - @features/platform-settings-language@0.2.0-next.0
  - @features/flow-account-detail-hero@0.8.0-next.0
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0
  - @features/platform-aggregated-assets@0.9.0-next.0
  - @devtools/bindings@0.20.0-next.0
  - @domain/entity-account@0.7.0-next.0
  - @features/platform-wallet-api-operation-details@0.2.0-next.0
  - @ledgerhq/live-dmk-shared@0.44.0-next.0
  - @ledgerhq/coin-bitcoin@1.6.0-next.0
  - @features/platform-device-intent@5.7.0-next.0
  - @shared/api-services@0.16.0-next.0
  - @features/flow-device-os-update@0.6.0-next.0
  - @features/platform-intent-wallet-sync@0.5.0-next.0
  - @ledgerhq/hw-transport-http@6.39.0-next.0
  - @features/flow-perps-asset-entry-points@0.2.0-next.0
  - @shared/cloud-sync@0.5.0-next.0
  - @features/platform-wallet-sync@0.2.0-next.0
  - @ledgerhq/transaction-observability@0.10.0-next.0
  - @features/platform-device-onboarding-analytics@0.4.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @ledgerhq/coin-stacks@0.39.0-next.0
  - @ledgerhq/coin-multiversx@1.10.0-next.0
  - @ledgerhq/coin-filecoin@3.3.0-next.0
  - @ledgerhq/coin-concordium@3.1.0-next.0
  - @devtools/wire@0.6.0-next.0
  - @features/flow-pay-card-assets@0.10.0-next.0
  - @features/platform-coin-observability@0.5.0-next.0
  - @ledgerhq/live-signer-evm@0.26.0-next.0
  - @domain/entity-account-name@0.7.0-next.0
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-gate@0.3.0-next.0
  - @features/flow-receive@0.6.0-next.0
  - @features/platform-account-source-coin-module@0.7.0-next.0
  - @domain/entity-account-receive@0.3.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0
  - @ledgerhq/live-send@0.2.5-next.0
  - @features/flow-account-analytics@0.4.1-next.0
  - @features/flow-account-detail@0.7.1-next.0
  - @features/flow-agent-intent-entry-points@0.3.3-next.0
  - @features/flow-contacts-add-address@0.11.3-next.0
  - @features/flow-large-screen-upsell@2.5.4-next.0
  - @features/flow-pay-feature-tour@0.11.3-next.0
  - @features/flow-portfolio-services-entry-points@0.4.2-next.0
  - @features/flow-settings@0.3.1-next.0
  - @features/platform-contacts@0.14.1-next.0
  - @features/platform-currencies@0.16.1-next.0
  - @features/platform-feature-flags@0.13.4-next.0
  - @features/platform-feature-flags-firebase@0.1.9-next.0
  - @features/flow-account-detail-balance-summary@0.1.2-next.0
  - @features/flow-account-detail-delegations@0.4.2-next.0
  - @features/flow-account-detail-settings@0.4.2-next.0
  - @features/flow-app-longer-password@0.1.8-next.0
  - @features/flow-app-password-removal@0.3.3-next.0
  - @features/flow-app-protection-prompt@0.2.3-next.0
  - @features/flow-device-mock-server@0.3.1-next.0
  - @features/flow-fear-and-greed@0.7.2-next.0
  - @features/flow-contacts-detail@0.7.1-next.0
  - @features/flow-contacts-edit-address@0.9.1-next.0
  - @features/flow-contacts-edit-contact@0.10.1-next.0
  - @features/flow-history-export@0.4.1-next.0
  - @features/flow-pay-balance@0.13.1-next.0
  - @features/flow-pay-bank-transfer@0.7.1-next.0
  - @features/flow-pay-card-auth@0.15.1-next.0
  - @features/flow-pay-card-details@0.13.1-next.0
  - @features/flow-pay-card-transactions@0.9.1-next.0
  - @features/flow-pay-card-widget@0.9.1-next.0
  - @features/flow-pay-contact@0.12.1-next.0
  - @features/flow-pay-deposit@0.8.1-next.0
  - @features/flow-predictions@0.5.2-next.0
  - @features/flow-settings-general@0.3.1-next.0
  - @shared/ui-info-state@0.10.1-next.0
  - @domain/api-market-countervalues@0.5.2-next.0
  - @domain/entity-account-balance@0.5.1-next.0
  - @domain/entity-account-balance-history@0.4.2-next.0
  - @domain/entity-account-data@0.7.2-next.0
  - @domain/entity-account-operation@0.5.1-next.0
  - @domain/entity-account-staking@0.2.1-next.0
  - @ledgerhq/live-wallet@1.4.2-next.0
  - @ledgerhq/live-dmk-mobile@0.38.1-next.0
  - @ledgerhq/live-signer-tron@0.2.10-next.0
  - @domain/entity-analytics-consent@0.2.3-next.0
  - @domain/entity-contact@0.14.1-next.0
  - @domain/entity-interest-rate@0.4.1-next.0
  - @features/platform-intent-hyperliquid-sign@0.1.1-next.0
  - @features/platform-intent-verify-address@0.5.1-next.0
  - @features/platform-predictions@0.5.1-next.0
  - @domain/api-card-management@0.10.3-next.0
  - @domain/api-currency-fiat@0.6.3-next.0
  - @domain/api-currency-token@0.9.3-next.0
  - @domain/api-market-chart@0.2.2-next.0
  - @domain/api-market-index-altcoin-season@0.5.3-next.0
  - @domain/api-market-index-fear-and-greed@0.5.3-next.0
  - @domain/api-market-index-global@0.2.2-next.0
  - @domain/api-market-trending-categories@0.2.2-next.0
  - @domain/api-push-devices@0.3.4-next.0
  - @features/platform-card@0.10.4-next.0
  - @domain/entity-currency@0.5.4-next.0
  - @domain/entity-currency-token@0.6.3-next.0
  - @domain/entity-market-countervalues@0.6.3-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.3-next.0
  - @ledgerhq/wallet-analytics@0.5.10-next.0
  - @ledgerhq/wallet-pnl@0.10.4-next.0
  - @features/flow-pay-card@0.9.5-next.0
  - @ledgerhq/coin-canton@4.1.1-next.0
  - @ledgerhq/coin-casper@3.9.3-next.0
  - @features/flow-contacts@0.18.5-next.0
  - @features/flow-contacts-add-contact@0.10.6-next.0
  - @features/flow-contacts-delete-address@0.5.1-next.0
  - @features/flow-contacts-delete-contact@0.6.1-next.0
  - @features/flow-contacts-list@0.14.1-next.0
  - @features/platform-content-ab-tests@0.2.9-next.0
  - @features/flow-settings-about@0.3.1-next.0
  - @features/flow-settings-asset-management@0.2.1-next.0
  - @features/flow-settings-developer@0.2.1-next.0
  - @features/flow-settings-help@0.3.1-next.0
  - @features/flow-settings-notifications@0.3.1-next.0
  - @features/flow-settings-privacy@0.3.1-next.0
  - @features/flow-settings-security@0.3.1-next.0
  - @features/flow-app-unlock@0.2.6-next.0
  - @features/platform-account-add@0.2.1-next.0
  - @features/flow-app-availability@0.4.3-next.0

## 4.32.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25797](https://github.com/LedgerHQ/ledger-live/pull/25797) [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA cryptoOrTokenCurrencies item by item, so one malformed or unsynthesisable currency is dropped and counted instead of failing the whole response

- [#24579](https://github.com/LedgerHQ/ledger-live/pull/24579) [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native to 0.86.3 and expo to sdk 57 (LIVE-39331)

  Bump react-native 0.81.6 to 0.86.3, Expo SDK 54 to 57 and React 19.1.4 to 19.2.3, with reanimated 4.5.1, worklets 0.10.1, gesture-handler 2.32.0, screens 4.26.2 and React Navigation 7.5.0. Migrate the Android and iOS native projects, the JS tooling and the Jest preset. Opt out of `expo/fetch` so the app keeps the React Native `fetch`. Repaint the Android navigation bar when the activity resumes. Rebase the react-native patch on 0.86.3, drop the worklets patch and add an expo patch for the SDK 57 type errors. Patch bottom-sheet 5.2.7 to use `StyleSheet.absoluteFill`, because React Native 0.86 removes `absoluteFillObject` and sheets would open below the screen (LIVE-41010). Add `@babel/plugin-transform-parameters` back to the mobile Babel config, because the React Native 0.86 preset drops it and inversify could not create Solana classes that have a default constructor parameter. Patch reanimated 4.5.1 to skip synchronous Android prop updates for unmounted views, because on React Native 0.86 each one logged a full stack trace on the UI thread (LIVE-41251). Patch react-native-image-crop-tools 1.6.4 to let the cropper pick its own output file, because android-image-cropper 4.7.0 (pulled by expo-image-picker 57) rejects `file://` URIs and the custom lock screen crashed on "Confirm crop" (LIVE-42053).

- [#25908](https://github.com/LedgerHQ/ledger-live/pull/25908) [`662f05d`](https://github.com/LedgerHQ/ledger-live/commit/662f05df6053401312f368bfcde3af7a0946bbd1) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): use absoluteFill without flatten (LIVE-39540)

- [#25693](https://github.com/LedgerHQ/ledger-live/pull/25693) [`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add test ids to the device onboarding Setup stages, the Recover sheet, the counterfeit warning drawer and the Karaoke phrases for the unseeded device onboarding E2E

- [#25930](https://github.com/LedgerHQ/ledger-live/pull/25930) [`0cdd71d`](https://github.com/LedgerHQ/ledger-live/commit/0cdd71d9fdec5b9e96f94fb0862ad88d79c45bfc) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump bottom-sheet to 5.2.10 (LIVE-41015)

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25753](https://github.com/LedgerHQ/ledger-live/pull/25753) [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0) Thanks [@deepyjr](https://github.com/deepyjr)! - Lead the legacy Settings deeplinks and links to their new section when the newSettings flag is on

- [#25724](https://github.com/LedgerHQ/ledger-live/pull/25724) [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Allow Analytics Console and Theme Toggle switches to the Debug section of the new Settings on desktop and mobile

- [#25658](https://github.com/LedgerHQ/ledger-live/pull/25658) [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared logic and wording of the Asset management section of the new Settings

- [#25678](https://github.com/LedgerHQ/ledger-live/pull/25678) [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Asset management section in the new Settings, behind the newSettings flag

- [#25701](https://github.com/LedgerHQ/ledger-live/pull/25701) [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the new receive flow's address screen and device verification as Datadog RUM operations, derived with the new useOperationStatus hook

- [#25286](https://github.com/LedgerHQ/ledger-live/pull/25286) [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

- [#25770](https://github.com/LedgerHQ/ledger-live/pull/25770) [`0dda1de`](https://github.com/LedgerHQ/ledger-live/commit/0dda1dee0eeb3d590d7d7861645cfc2844893ce0) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding checks logic into @features/flow-device-onboarding

- [#25769](https://github.com/LedgerHQ/ledger-live/pull/25769) [`a2e461f`](https://github.com/LedgerHQ/ledger-live/commit/a2e461f43c910c983375643aa0c90ca6c32599cb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding sheets and pure logic into @features/flow-device-onboarding

- [#25811](https://github.com/LedgerHQ/ledger-live/pull/25811) [`551f508`](https://github.com/LedgerHQ/ledger-live/commit/551f508e3918ca8b09685622154b4ad25e477f81) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Checks screen and its animations into @features/flow-device-onboarding

- [#25774](https://github.com/LedgerHQ/ledger-live/pull/25774) [`9f66508`](https://github.com/LedgerHQ/ledger-live/commit/9f66508c47d2b6ea3abf410bf137c3f4e2fae9f3) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding karaoke screens and close bar into @features/flow-device-onboarding, with flow ports

- [#25776](https://github.com/LedgerHQ/ledger-live/pull/25776) [`3bdc3e2`](https://github.com/LedgerHQ/ledger-live/commit/3bdc3e24bdbcc1e13c0976d18f1eea0d48fd1317) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Setup screen and checks drawers into @features/flow-device-onboarding

- [#25843](https://github.com/LedgerHQ/ledger-live/pull/25843) [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the device onboarding run hook and the firmware update handover into the platform package: the app provides a connector, a ports factory and a firmware update opener

- [#25786](https://github.com/LedgerHQ/ledger-live/pull/25786) [`d5b9b47`](https://github.com/LedgerHQ/ledger-live/commit/d5b9b47d35246a919b1051c57b70255e79659cc1) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile About page

- [#25782](https://github.com/LedgerHQ/ledger-live/pull/25782) [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Asset Management page

- [#25781](https://github.com/LedgerHQ/ledger-live/pull/25781) [`4f2e707`](https://github.com/LedgerHQ/ledger-live/commit/4f2e7077fb07200c33e3cf07c3bc3cad6d51a0c3) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile General page

- [#25787](https://github.com/LedgerHQ/ledger-live/pull/25787) [`1b9c4bb`](https://github.com/LedgerHQ/ledger-live/commit/1b9c4bb29cdd686ea20468ef971d1f00b4a0742c) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Help page

- [#25784](https://github.com/LedgerHQ/ledger-live/pull/25784) [`41d724d`](https://github.com/LedgerHQ/ledger-live/commit/41d724d0c7cd5d7452061534895a95ac4fb3100e) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Notifications page

- [#25785](https://github.com/LedgerHQ/ledger-live/pull/25785) [`0b0c950`](https://github.com/LedgerHQ/ledger-live/commit/0b0c95088d265e065af54e95cd072938eb618b57) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Privacy page

- [#25783](https://github.com/LedgerHQ/ledger-live/pull/25783) [`f8531dd`](https://github.com/LedgerHQ/ledger-live/commit/f8531dd14467e4a0e2c83ae01e2d8f2d5f839cd9) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Security page

- [#25754](https://github.com/LedgerHQ/ledger-live/pull/25754) [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings tracking plan helpers, send newSettings with every mobile event and stop tracking the Debug page

- [#25738](https://github.com/LedgerHQ/ledger-live/pull/25738) [`8157b82`](https://github.com/LedgerHQ/ledger-live/commit/8157b8208e8392a11b5fc9609a2f97f8cda08926) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): drop unused expo dom-webview from autolinking (LIVE-42612)

  Leave `@expo/dom-webview` out of Expo autolinking: the app has no `"use dom"` components, and its webviews use `react-native-webview`. The app registers one native module fewer at launch.

- [#25738](https://github.com/LedgerHQ/ledger-live/pull/25738) [`8157b82`](https://github.com/LedgerHQ/ledger-live/commit/8157b8208e8392a11b5fc9609a2f97f8cda08926) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - perf(rn-upgrade): patch expo-modules-core to skip ios lookups (LIVE-42612)

  Patch expo-modules-core 57.0.24 with an SDK 57 backport of the expo/expo#51042 fix (upstream: expo/expo#51456 and #51455, in 58.0.19), so module definitions skip most Swift protocol conformance lookups at launch. This removes the iOS startup cost that came with the Expo SDK 57 bump (CI simulator cold start: 265 ms faster than before the bump). Remove with expo-modules-core 58.0.19 or newer (LIVE-42613).

- [#25867](https://github.com/LedgerHQ/ledger-live/pull/25867) [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a token association banner with a button on the Hedera receive address screen

- [#25868](https://github.com/LedgerHQ/ledger-live/pull/25868) [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the receive flow tracking: send `flow: receive` on the asset, network and account selection events, track the gate action (activate asset, onboard account) on the gate page, and send the confirmation page only once the address is shown

- [#25860](https://github.com/LedgerHQ/ledger-live/pull/25860) [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the receive flow network selection description with the design

- [#25866](https://github.com/LedgerHQ/ledger-live/pull/25866) [`2159915`](https://github.com/LedgerHQ/ledger-live/commit/2159915befa06abb6ffd53b52c0428466b489f07) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open the Modular Drawer at a fixed full height with offset and show the receive network help in a sheet above it

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25905](https://github.com/LedgerHQ/ledger-live/pull/25905) [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Copy action to the left of the receive address actions on mobile, before Share and Verify

- [#25906](https://github.com/LedgerHQ/ledger-live/pull/25906) [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pin the Need support and memo cards to the bottom of the mobile receive screen

- [#25932](https://github.com/LedgerHQ/ledger-live/pull/25932) [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump Lumen UI to ui-react 0.1.77 and ui-rnative 0.1.78: larger MediaButton md label and chevron, taller compact TabBar

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25966](https://github.com/LedgerHQ/ledger-live/pull/25966) [`62f921c`](https://github.com/LedgerHQ/ledger-live/commit/62f921caec3adbf53b2e9de3165b824590bd4ad6) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): replace interaction manager calls (LIVE-42963)

- [#25961](https://github.com/LedgerHQ/ledger-live/pull/25961) [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on mobile

- [#26009](https://github.com/LedgerHQ/ledger-live/pull/26009) [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa) Thanks [@thesan](https://github.com/thesan)! - Point Ledger Sync staging at the public trustchain and cloud-sync hosts, which answer outside the Ledger network

- [#26002](https://github.com/LedgerHQ/ledger-live/pull/26002) [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag value with its hidden settings params as a user property and on every event

- [#26001](https://github.com/LedgerHQ/ledger-live/pull/26001) [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Remove the row back to the legacy Settings from the new mobile Settings home

- [#26003](https://github.com/LedgerHQ/ledger-live/pull/26003) [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Ledger Sync activation banner in the Settings behind the newSettings flag until Ledger Sync is activated

- [#26030](https://github.com/LedgerHQ/ledger-live/pull/26030) [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Use accounts and assets wording in the new Asset management settings and show the hidden assets in one list with a remove action

- [#26025](https://github.com/LedgerHQ/ledger-live/pull/26025) [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf) Thanks [@deepyjr](https://github.com/deepyjr)! - Name the App lock row Password in the Security section of the new Settings, and in the biometrics hint

- [#26085](https://github.com/LedgerHQ/ledger-live/pull/26085) [`353755e`](https://github.com/LedgerHQ/ledger-live/commit/353755ec14580a49456bbae0801aaa320d389824) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(rn-upgrade): pin bottom-sheet to 5.2.9 (LIVE-43181)

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25745](https://github.com/LedgerHQ/ledger-live/pull/25745) [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add generic @domain/entity-account-staking entity and FullSync reader

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

- [#26039](https://github.com/LedgerHQ/ledger-live/pull/26039) [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Tag the restore settings and forget devices debug rows as erasing data, and remove the More mock tools entry

- [#25950](https://github.com/LedgerHQ/ledger-live/pull/25950) [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055) Thanks [@deepyjr](https://github.com/deepyjr)! - Wire the shared Developer section of the new Settings on mobile, with the Add a local app and custom CAL reference rows

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#25808](https://github.com/LedgerHQ/ledger-live/pull/25808) [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Name the XRP currency "XRP" again, keeping "XRPL" in its default account names ("XRPL 1")

- [#26071](https://github.com/LedgerHQ/ledger-live/pull/26071) [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949) Thanks [@deepyjr](https://github.com/deepyjr)! - Flip a mobile settings toggle when its whole row is pressed

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25752](https://github.com/LedgerHQ/ledger-live/pull/25752) [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the DMK secure channel error type as `subErrorCause`, so a network failure and a server error are told apart

- [#25987](https://github.com/LedgerHQ/ledger-live/pull/25987) [`9ea6cf3`](https://github.com/LedgerHQ/ledger-live/commit/9ea6cf30f725aa4551fc94325f463c7b0d8d10a1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Track XRP token add, edit and delete: token selection, device confirmation, rejection, errors and completion

- [#26005](https://github.com/LedgerHQ/ledger-live/pull/26005) [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Remove all accounts row to the Debug Mock accounts section and an empty account to mobile Mock accounts by type

- [#25889](https://github.com/LedgerHQ/ledger-live/pull/25889) [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the desktop QA tools of the Developer page to the Features and flows section of the Debug hub, open their mobile screens, and show the Ledger Recover rows of the post-onboarding tool on desktop

- [#26004](https://github.com/LedgerHQ/ledger-live/pull/26004) [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add an App toggles shortcut to the Debug Configuration menu on desktop and mobile.

- [#26081](https://github.com/LedgerHQ/ledger-live/pull/26081) [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523) Thanks [@deepyjr](https://github.com/deepyjr)! - Unlock the mobile developer tools with five taps on the Settings title instead of the About version

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25778](https://github.com/LedgerHQ/ledger-live/pull/25778) [`24c07a2`](https://github.com/LedgerHQ/ledger-live/commit/24c07a22c2fdc548eee8cd314e5d09ee296f75f9) Thanks [@amaslakov](https://github.com/amaslakov)! - Say "Secure Screen" instead of "Secure Touchscreen" on the Send signature step, which Nano devices also show

- [#25883](https://github.com/LedgerHQ/ledger-live/pull/25883) [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the light-mode drop shadow to the receive flow QR code

- [#25891](https://github.com/LedgerHQ/ledger-live/pull/25891) [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the post-onboarding tool to Features and flows of the new Settings Debug menu

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

- [#25960](https://github.com/LedgerHQ/ledger-live/pull/25960) [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Reset onboarding state and Skip onboarding rows to Debug › Configuration on mobile

- [#25876](https://github.com/LedgerHQ/ledger-live/pull/25876) [`5340c4e`](https://github.com/LedgerHQ/ledger-live/commit/5340c4ed4f0e10919f67351f030e8b21afba769b) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add a self transfer to the account's other balance pool in the new send flow, replacing the Aleo account page public to private action when the new send flow is on

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Sign Wallet API `transaction.signRaw` and `bitcoin.signPsbt` requests in a device intent drawer when `llmWalletApiDeviceIntentSign` enables the live app

- [#25844](https://github.com/LedgerHQ/ledger-live/pull/25844) [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Ledger Recover deeplinks environment switch to the Configuration section of the Debug hub

- [#25985](https://github.com/LedgerHQ/ledger-live/pull/25985) [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the new Settings sheets below the top of the screen and above the keyboard, without bouncing, and outline their search field when focused

- [#25823](https://github.com/LedgerHQ/ledger-live/pull/25823) [`c71758e`](https://github.com/LedgerHQ/ledger-live/commit/c71758e5b60cba34da7a42804322236ac3486a63) Thanks [@deepyjr](https://github.com/deepyjr)! - Write the Debug row titles of the new Settings in sentence case

- [#26106](https://github.com/LedgerHQ/ledger-live/pull/26106) [`aa519b4`](https://github.com/LedgerHQ/ledger-live/commit/aa519b45235dd67b96ace68e1f94e1ac75d9d8a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Name the DevTools tools in sentence case, and Env as Environment variables

- [#25779](https://github.com/LedgerHQ/ledger-live/pull/25779) [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800) Thanks [@sarneijim](https://github.com/sarneijim)! - Stop auto-opening the post-onboarding widget after device setup

- [#25723](https://github.com/LedgerHQ/ledger-live/pull/25723) [`2273c7b`](https://github.com/LedgerHQ/ledger-live/commit/2273c7ba3c97c3a3397dcf5976433dc9866ea334) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Update Genuine Check copy in device onboarding

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Categorize coin-module call failures that happen before the chain answers (no response, timeout, rate limit, server and client errors, unusable explorer response), and cap no-response failures with one budget per client

- [#25551](https://github.com/LedgerHQ/ledger-live/pull/25551) [`e651527`](https://github.com/LedgerHQ/ledger-live/commit/e651527215e07d177f0b29683a736308a84d22af) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Compact the main tab bar while scrolling down the Wallet, Pay, Earn and Swap tabs, and expand it when scrolling up

- [#25511](https://github.com/LedgerHQ/ledger-live/pull/25511) [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): cancel pending sign requests when a dApp disconnects

- [#25900](https://github.com/LedgerHQ/ledger-live/pull/25900) [`e8185d4`](https://github.com/LedgerHQ/ledger-live/commit/e8185d45d29dde81be2d3d3c82d47bf1af7d7ced) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Tag frozen XRP assets on the account page, hide them from the desktop Send flow, restore the balance limit clear button, and reword XRP token type and frozen copy

- [#25805](https://github.com/LedgerHQ/ledger-live/pull/25805) [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens on mobile and disable their Send and Receive actions

- [#25003](https://github.com/LedgerHQ/ledger-live/pull/25003) [`b72e11d`](https://github.com/LedgerHQ/ledger-live/commit/b72e11d26bec2454e0e14fefdbd66dc6b9f89623) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Fix NEAR staking amount selection and validation.

- [#25609](https://github.com/LedgerHQ/ledger-live/pull/25609) [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): wait for bridge pending for validating a memo in recipient step

- [#25663](https://github.com/LedgerHQ/ledger-live/pull/25663) [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): add fee selection step to the device-intent sign drawer

- [#26092](https://github.com/LedgerHQ/ledger-live/pull/26092) [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Add platform:full to the Pay Card authorize scope

- [#25911](https://github.com/LedgerHQ/ledger-live/pull/25911) [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open Feature flags, Environment variables and Coin config in DevTools from Configuration of the new Settings Debug menu

- [#25791](https://github.com/LedgerHQ/ledger-live/pull/25791) [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add icons to the mobile debug settings rows

- [#25758](https://github.com/LedgerHQ/ledger-live/pull/25758) [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Wallet Features developer tool into DevTools on desktop and mobile

- [#25851](https://github.com/LedgerHQ/ledger-live/pull/25851) [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Increase the chevron size on the receive address memo and help cards to 24.

- [#25957](https://github.com/LedgerHQ/ledger-live/pull/25957) [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile startup performance screen to Lumen in the Settings debug flow.

- [#25885](https://github.com/LedgerHQ/ledger-live/pull/25885) [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show Mock server and HTTP transport in the Connectivity section of the Debug hub, and drop Command sender from it

- [#25766](https://github.com/LedgerHQ/ledger-live/pull/25766) [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Contacts developer tool into DevTools on desktop and mobile

- [#26000](https://github.com/LedgerHQ/ledger-live/pull/26000) [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add actions to restore settings and forget known devices in Debugging on desktop and mobile.

- [#25884](https://github.com/LedgerHQ/ledger-live/pull/25884) [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show JS Engine alongside the shared User ID row in mobile Debug settings

- [#26065](https://github.com/LedgerHQ/ledger-live/pull/26065) [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Explain the XRP issuer fee with an info tooltip on the send amount screen of desktop and mobile. Keep hidden XRP tokens out of the add token list on desktop and mobile, so adding one no longer overwrites its trust line.

- [#26007](https://github.com/LedgerHQ/ledger-live/pull/26007) [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the missing developer settings to the Debug section of the new Settings and remove Device setup from the desktop Help page

- [#25777](https://github.com/LedgerHQ/ledger-live/pull/25777) [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop showing the Tronify rental fee on the energy rental signature step

- [#25953](https://github.com/LedgerHQ/ledger-live/pull/25953) [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton send or offer action rejected on the device as rejected on device, not as a raw 0x6985 error

- [#25767](https://github.com/LedgerHQ/ledger-live/pull/25767) [`615e9de`](https://github.com/LedgerHQ/ledger-live/commit/615e9dee7cb4aaa87f00fc33e4ab9f5862b2865a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the legacy accounts list screens and open the Wallet 4.0 crypto addresses screen from the accounts deeplink

- [#25833](https://github.com/LedgerHQ/ledger-live/pull/25833) [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub to the new Settings on desktop and mobile

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

- [#25748](https://github.com/LedgerHQ/ledger-live/pull/25748) [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the cause of wrapped device errors as `subErrorCause` on `deviceflow_failed` and `deviceflow_aborted`

- [#25629](https://github.com/LedgerHQ/ledger-live/pull/25629) [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-cardano by the coin config: the bridge takes a Context, the fee ratio and pool page size become required config fields, the Ledger pool ids an optional one, and an invalid value throws `CardanoInvalidConfigError`. The `pools` module, the default `coinConfig` export and `LEDGER_POOL_IDS` are removed: use `getLedgerPoolIds` from live-common or `getLedgerValidators` from `@ledgerhq/coin-cardano/tuning`.

- [#25728](https://github.com/LedgerHQ/ledger-live/pull/25728) [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1) Thanks [@KVNLS](https://github.com/KVNLS)! - Fix the new receive flow briefly showing an account data error left by an earlier read, or before the account status tells the account must onboard

- [#25680](https://github.com/LedgerHQ/ledger-live/pull/25680) [`0125afe`](https://github.com/LedgerHQ/ledger-live/commit/0125afe97db184a154736ebaf1a94ef7c2f2516e) Thanks [@kentoforik](https://github.com/kentoforik)! - Add a meta-currency testID to the modular drawer asset rows

- [#25923](https://github.com/LedgerHQ/ledger-live/pull/25923) [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Combine the custom lock-screen tester and graphical previews in the Settings Debug menu.

- [#26066](https://github.com/LedgerHQ/ledger-live/pull/26066) [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a mobile settings row description link under the row so the row title is no longer cropped

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

- [#25829](https://github.com/LedgerHQ/ledger-live/pull/25829) [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Set the spacing between receive address actions to 16px on desktop and mobile.

- [#25983](https://github.com/LedgerHQ/ledger-live/pull/25983) [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add XRPL opt-in alert to old and new receive flows, show all digits in XRP reserve and fee amounts on desktop, rename "XRP Ledger" to "XRPL" in copy

- [#25998](https://github.com/LedgerHQ/ledger-live/pull/25998) [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the mobile Recover deeplinks environment switch and add padding around the desktop Debug search field.

- [#26131](https://github.com/LedgerHQ/ledger-live/pull/26131) [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove owner tags from the DevTools interface on desktop and mobile.

- [#26042](https://github.com/LedgerHQ/ledger-live/pull/26042) [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Search Debug settings by title with support for skipped letters and adjacent typos.

- [#25895](https://github.com/LedgerHQ/ledger-live/pull/25895) [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d) Thanks [@KVNLS](https://github.com/KVNLS)! - Don't report an account's history as funds received on its first sync

- [#25706](https://github.com/LedgerHQ/ledger-live/pull/25706) [`f871833`](https://github.com/LedgerHQ/ledger-live/commit/f871833d5958c640ad7bdb569ca8a50a034dc59c) Thanks [@martijnhjk](https://github.com/martijnhjk)! - Add e2e and e2ePreRelease Android build types and iOS e2e build targets for WebdriverIO tests, and start the E2E transports and WebView debugging only on E2E builds

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

- [#25722](https://github.com/LedgerHQ/ledger-live/pull/25722) [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive network help: the asset's name in the explanation, and no FAQ link, as in the final copy

- [#25721](https://github.com/LedgerHQ/ledger-live/pull/25721) [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive tracking: the address screen, verify, help, memo and infra warning pages, `flow` and `source` on every receive event, `close`, `addressverification_completed` and the `newReceiveFlow` flag as `newReceive`, as the tracking plan asks

- [#25760](https://github.com/LedgerHQ/ledger-live/pull/25760) [`2ea881a`](https://github.com/LedgerHQ/ledger-live/commit/2ea881ab30fc3d1c27d3f9d154363bb2d2e4a3c2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove unused Learn page staging URL developer setting

- [#25856](https://github.com/LedgerHQ/ledger-live/pull/25856) [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Copy action to the right of the receive address actions on mobile.

- [#25916](https://github.com/LedgerHQ/ledger-live/pull/25916) [`431c7ec`](https://github.com/LedgerHQ/ledger-live/commit/431c7eca836438618330d5610c81c2ab8e2e6731) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Let a coin family require a balance type sync, shown in a bottom sheet after the balance type pick in the new send flow

- [#25719](https://github.com/LedgerHQ/ledger-live/pull/25719) [`615294c`](https://github.com/LedgerHQ/ledger-live/commit/615294cee364d6bd68ffdd6529c5fa65338c21da) Thanks [@deepyjr](https://github.com/deepyjr)! - Track the page view of the Privacy section in the new Settings of mobile, so its privacy policy and consent state events are attributed to the Privacy page

- [#25656](https://github.com/LedgerHQ/ledger-live/pull/25656) [`07da198`](https://github.com/LedgerHQ/ledger-live/commit/07da198616d459ca2bbd32687d46df4a39d9bb5f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Privacy section in the new Settings of mobile, with the legacy behavior of its toggles and the privacy policy link, and space every mobile Settings section like its mockup, with the horizontal margin set once by the section screen

- [#25941](https://github.com/LedgerHQ/ledger-live/pull/25941) [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.

- [#25653](https://github.com/LedgerHQ/ledger-live/pull/25653) [`f0ac595`](https://github.com/LedgerHQ/ledger-live/commit/f0ac595bd86ece1a5104372f38358b2317ca19d2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Keep the USB sync onboarding polling when the device still processes a previous APDU, instead of showing "Couldn't connect"

- [#25547](https://github.com/LedgerHQ/ledger-live/pull/25547) [`7ffb014`](https://github.com/LedgerHQ/ledger-live/commit/7ffb0147ff14d63bfd69f0ee7af20b8f51b62f4e) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - XRP: review an added asset with its balance limit, rippling and locked amount, then sign it from a bottom sheet with a confirmation screen and a Go to swap action when XRP is short

- [#25996](https://github.com/LedgerHQ/ledger-live/pull/25996) [`c8ac8ae`](https://github.com/LedgerHQ/ledger-live/commit/c8ac8ae9a4bdf2a9334eaeb0020910c9d34b2e35) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add custom.exportLogs swap handler so the swap live app can share its logs on mobile

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Let a live app cancel its pending `transaction.signRaw` and `bitcoin.signPsbt` requests through `custom.signature.cancel`, using the `requestGroupId` of the request `meta`

- [#25962](https://github.com/LedgerHQ/ledger-live/pull/25962) [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the JS thread monitor toggle to Debug › Performance on mobile

- [#25863](https://github.com/LedgerHQ/ledger-live/pull/25863) [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Copy the address from a tap on the address text in the receive flow

- [#25976](https://github.com/LedgerHQ/ledger-live/pull/25976) [`bfe666d`](https://github.com/LedgerHQ/ledger-live/commit/bfe666dd5cd6d340bc515c6cb7e4970dbb0406d1) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): Unfocus the send amount input while the device signature is shown and drop the divider under the network fees

- [#25886](https://github.com/LedgerHQ/ledger-live/pull/25886) [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort the tools of the Features and flows Debug category of the new Settings by title, with More features last

- [#25958](https://github.com/LedgerHQ/ledger-live/pull/25958) [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Swiper debug tool from the mobile Debug menu

- [#25732](https://github.com/LedgerHQ/ledger-live/pull/25732) [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4) Thanks [@semeano](https://github.com/semeano)! - Show the network fee of the new send flow in the account's fees currency, so VeChain fees read in VTHO instead of VET

- [#25980](https://github.com/LedgerHQ/ledger-live/pull/25980) [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Group the device onboarding analytics traits under one `deviceOnboarding` object

- [#26062](https://github.com/LedgerHQ/ledger-live/pull/26062) [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153) Thanks [@deepyjr](https://github.com/deepyjr)! - Space the Connect with us rows of the new Settings About page on mobile as in the design

- [#25956](https://github.com/LedgerHQ/ledger-live/pull/25956) [`d4eb62f`](https://github.com/LedgerHQ/ledger-live/commit/d4eb62f92fc47c0231de17090760ed9d917fd78b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Re.Pack (core and plugins) to 5.4.6 and Rspack to 2.3.4

- [#25828](https://github.com/LedgerHQ/ledger-live/pull/25828) [`21a0c5d`](https://github.com/LedgerHQ/ledger-live/commit/21a0c5d6ff56f07e7eb78cdc10cb33a6186e297e) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Show the XRP Add asset and Manage assets screen titles in the navigation bar, keep the account visible behind the XRP Select asset sheet, center the loading spinner of its asset list, add bottom padding to the XRP Rippling sheet on iOS and Android, and fix the bottom spacing of the other XRP token sheets on Android

- [#25725](https://github.com/LedgerHQ/ledger-live/pull/25725) [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRP token flows after dev review and update coin-xrp to 13.11.0

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030), [`662f05d`](https://github.com/LedgerHQ/ledger-live/commit/662f05df6053401312f368bfcde3af7a0946bbd1), [`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28), [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f), [`e4e114a`](https://github.com/LedgerHQ/ledger-live/commit/e4e114ad7769c64f36d9cccf8aaefdd20774a4e5), [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21), [`3904c5a`](https://github.com/LedgerHQ/ledger-live/commit/3904c5abb08f92e4a4b451cbbf9c60f1b353364d), [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410), [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1), [`0dda1de`](https://github.com/LedgerHQ/ledger-live/commit/0dda1dee0eeb3d590d7d7861645cfc2844893ce0), [`a2e461f`](https://github.com/LedgerHQ/ledger-live/commit/a2e461f43c910c983375643aa0c90ca6c32599cb), [`551f508`](https://github.com/LedgerHQ/ledger-live/commit/551f508e3918ca8b09685622154b4ad25e477f81), [`9f66508`](https://github.com/LedgerHQ/ledger-live/commit/9f66508c47d2b6ea3abf410bf137c3f4e2fae9f3), [`3bdc3e2`](https://github.com/LedgerHQ/ledger-live/commit/3bdc3e24bdbcc1e13c0976d18f1eea0d48fd1317), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6), [`89cdb38`](https://github.com/LedgerHQ/ledger-live/commit/89cdb3844717b6dbd721f986000e28f137708c3e), [`f31d632`](https://github.com/LedgerHQ/ledger-live/commit/f31d6322331efa1dfc445ba7668106961ff9eff9), [`e47b700`](https://github.com/LedgerHQ/ledger-live/commit/e47b700ea62426ee716deb8c4c9f072593cb1946), [`82ebabd`](https://github.com/LedgerHQ/ledger-live/commit/82ebabdcc6cee498b879c09f024b6999fe160d2b), [`d5b9b47`](https://github.com/LedgerHQ/ledger-live/commit/d5b9b47d35246a919b1051c57b70255e79659cc1), [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43), [`4f2e707`](https://github.com/LedgerHQ/ledger-live/commit/4f2e7077fb07200c33e3cf07c3bc3cad6d51a0c3), [`1b9c4bb`](https://github.com/LedgerHQ/ledger-live/commit/1b9c4bb29cdd686ea20468ef971d1f00b4a0742c), [`41d724d`](https://github.com/LedgerHQ/ledger-live/commit/41d724d0c7cd5d7452061534895a95ac4fb3100e), [`0b0c950`](https://github.com/LedgerHQ/ledger-live/commit/0b0c95088d265e065af54e95cd072938eb618b57), [`f8531dd`](https://github.com/LedgerHQ/ledger-live/commit/f8531dd14467e4a0e2c83ae01e2d8f2d5f839cd9), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`30af0bf`](https://github.com/LedgerHQ/ledger-live/commit/30af0bf104eb68d474251c8066026076fbb819db), [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549), [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117), [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79), [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9), [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`51c3011`](https://github.com/LedgerHQ/ledger-live/commit/51c3011b76f096a4d9ac662001e5b23e27726fff), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9), [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf), [`1770970`](https://github.com/LedgerHQ/ledger-live/commit/17709708077c0e602fb6778aa2b306bb2796dc71), [`228069e`](https://github.com/LedgerHQ/ledger-live/commit/228069ec82529ea7cb3e969b0e2018df420fdd13), [`62ba950`](https://github.com/LedgerHQ/ledger-live/commit/62ba950aeaef487f71f11c679ed2f457276b77d4), [`c0b53af`](https://github.com/LedgerHQ/ledger-live/commit/c0b53afffbdd42416c40230390740b3c3940edd9), [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055), [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49), [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`487a158`](https://github.com/LedgerHQ/ledger-live/commit/487a158b7d50d8f1fa8d50c53ae7f17bffd07626), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967), [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`73f5822`](https://github.com/LedgerHQ/ledger-live/commit/73f582223511882c1214e0c3996e234ae7d6bfdc), [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d), [`b721c45`](https://github.com/LedgerHQ/ledger-live/commit/b721c454853aacf8339872d9eba02746ee7464b7), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`73f6d3d`](https://github.com/LedgerHQ/ledger-live/commit/73f6d3dec356d54f90491eeccac5a948bb1fb29f), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`e651527`](https://github.com/LedgerHQ/ledger-live/commit/e651527215e07d177f0b29683a736308a84d22af), [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b), [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81), [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`fc80ebd`](https://github.com/LedgerHQ/ledger-live/commit/fc80ebd7d4ca876f4016a45157ba80a49a1d5cc4), [`35da0d1`](https://github.com/LedgerHQ/ledger-live/commit/35da0d1527d0e7e98ee67f44a9e73968df18e1c4), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2), [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623), [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c), [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258), [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f), [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26), [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b), [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2), [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a), [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a), [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295), [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0), [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38), [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86), [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96), [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed), [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff), [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791), [`f3d2841`](https://github.com/LedgerHQ/ledger-live/commit/f3d2841a52d3494a044b509d8db9317b1d877805), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1), [`58327e2`](https://github.com/LedgerHQ/ledger-live/commit/58327e26f0db58a51531a0eafc37a526308fe4b2), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14), [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c), [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643), [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba), [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb), [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6), [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e), [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037), [`07da198`](https://github.com/LedgerHQ/ledger-live/commit/07da198616d459ca2bbd32687d46df4a39d9bb5f), [`0c365b8`](https://github.com/LedgerHQ/ledger-live/commit/0c365b800e244b8f73f76c5c59bd8470aae62b56), [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e), [`6c4954b`](https://github.com/LedgerHQ/ledger-live/commit/6c4954bf17f99516c879efad6dd667185abe3805), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe), [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a), [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6), [`f0ac595`](https://github.com/LedgerHQ/ledger-live/commit/f0ac595bd86ece1a5104372f38358b2317ca19d2), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae), [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c), [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624), [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a), [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3), [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153)]:
  - @domain/entity-interest-rate@0.4.0
  - @domain/api-aggregated-assets@0.9.0
  - @shared/api-services@0.15.0
  - @features/platform-aggregated-assets@0.8.0
  - @features/flow-account-analytics@0.4.0
  - @shared/system-bars@0.2.0
  - @features/flow-device-mock-server@0.3.0
  - @features/flow-pay-card-auth@0.15.0
  - @features/flow-device-os-update@0.5.0
  - @features/flow-pay-card-details@0.13.0
  - @features/flow-device-onboarding@0.2.0
  - @shared/ui-karaoke@0.5.0
  - @features/platform-device-onboarding@0.9.0
  - @features/flow-settings@0.3.0
  - @features/flow-settings-debug@0.2.0
  - @features/flow-settings-asset-management@0.2.0
  - @shared/observability-operations-react@0.3.0
  - @features/flow-receive@0.5.0
  - @features/platform-device-onboarding-analytics@0.3.0
  - @features/flow-settings-help@0.3.0
  - @features/flow-settings-privacy@0.3.0
  - @features/flow-settings-security@0.3.0
  - @features/flow-settings-general@0.3.0
  - @features/flow-settings-about@0.3.0
  - @features/flow-settings-notifications@0.3.0
  - @shared/feature-flags@0.34.0
  - @devtools/bindings@0.19.0
  - @features/flow-account-detail-hero@0.7.0
  - @features/flow-contacts-detail@0.7.0
  - @features/flow-contacts-list@0.14.0
  - @features/flow-history-export@0.4.0
  - @features/flow-pay-balance@0.13.0
  - @features/flow-pay-card-assets@0.9.0
  - @features/flow-pay-contact@0.12.0
  - @features/platform-style@0.7.0
  - @shared/ui-info-state@0.10.0
  - @shared/env@0.15.0
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @domain/entity-account-operation@0.5.0
  - @features/platform-account-source-coin-module@0.6.0
  - @domain/entity-account-balance@0.5.0
  - @domain/entity-account-staking@0.2.0
  - @domain/api-account-data@0.8.0
  - @features/flow-settings-developer@0.2.0
  - @features/platform-currencies@0.16.0
  - @domain/entity-currency-crypto@0.22.0
  - @domain/entity-account-name@0.6.0
  - @ledgerhq/live-dmk-shared@0.43.0
  - @ledgerhq/live-signer-evm@0.25.0
  - @shared/ui-queued-bottom-sheet@0.9.0
  - @ledgerhq/types-live@7.0.0
  - @shared/auth@0.10.0
  - @domain/entity-account@0.6.0
  - @devtools/shell@0.17.0
  - @features/platform-coin-observability@0.4.0
  - @shared/scroll-compaction@0.2.0
  - @ledgerhq/live-dmk-mobile@0.38.0
  - @features/platform-wallet-api-signature-cancel@0.2.0
  - @ledgerhq/coin-multiversx@1.9.0
  - @ledgerhq/transaction-observability@0.9.0
  - @features/platform-contacts@0.14.0
  - @ledgerhq/device-core@0.12.0
  - @ledgerhq/coin-canton@4.1.0
  - @ledgerhq/coin-filecoin@3.2.0
  - @features/flow-account-detail@0.7.0
  - @features/platform-account-add@0.2.0
  - @domain/entity-contact@0.14.0
  - @features/flow-contacts-delete-address@0.5.0
  - @features/flow-contacts-delete-contact@0.6.0
  - @features/flow-contacts-edit-address@0.9.0
  - @features/flow-contacts-edit-contact@0.10.0
  - @features/flow-pay-bank-transfer@0.7.0
  - @features/flow-pay-card-transactions@0.9.0
  - @features/flow-pay-card-widget@0.9.0
  - @features/flow-pay-deposit@0.8.0
  - @ledgerhq/coin-concordium@3.0.0
  - @domain/api-card-management@0.10.2
  - @domain/api-currency-fiat@0.6.2
  - @domain/api-currency-token@0.9.2
  - @domain/api-market-chart@0.2.1
  - @domain/api-market-countervalues@0.5.1
  - @domain/api-market-index-altcoin-season@0.5.2
  - @domain/api-market-index-fear-and-greed@0.5.2
  - @domain/api-market-index-global@0.2.1
  - @domain/api-market-trending-categories@0.2.1
  - @domain/api-push-devices@0.3.3
  - @features/platform-card@0.10.3
  - @features/flow-pay-card@0.9.4
  - @features/flow-agent-intent-entry-points@0.3.2
  - @features/flow-contacts-add-address@0.11.2
  - @features/flow-large-screen-upsell@2.5.3
  - @features/flow-pay-feature-tour@0.11.2
  - @features/flow-portfolio-services-entry-points@0.4.1
  - @features/platform-feature-flags@0.13.3
  - @features/platform-feature-flags-firebase@0.1.8
  - @features/flow-contacts@0.18.4
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.4.1
  - @features/flow-predictions@0.5.1
  - @features/platform-device-action-content@0.6.1
  - @features/flow-app-longer-password@0.1.7
  - @features/flow-app-password-removal@0.3.2
  - @features/flow-app-protection-prompt@0.2.2
  - @features/flow-app-unlock@0.2.5
  - @features/platform-env@0.4.7
  - @ledgerhq/wallet-analytics@0.5.9
  - @ledgerhq/wallet-pnl@0.10.3
  - @ledgerhq/live-send@0.2.4
  - @ledgerhq/coin-bitcoin@1.5.1
  - @ledgerhq/coin-casper@3.9.2
  - @ledgerhq/coin-stacks@0.38.2
  - @ledgerhq/live-wallet@1.4.1
  - @domain/entity-account-balance-history@0.4.1
  - @domain/entity-account-receive@0.2.1
  - @domain/entity-account-status@0.2.1
  - @domain/entity-currency@0.5.3
  - @domain/entity-currency-token@0.6.2
  - @domain/entity-market-countervalues@0.6.2
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.2
  - @ledgerhq/live-signer-tron@0.2.9
  - @features/flow-account-detail-balance-summary@0.1.1
  - @features/flow-account-detail-delegations@0.4.1
  - @features/flow-fear-and-greed@0.7.1
  - @domain/entity-account-data@0.7.1
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-analytics-consent@0.2.17
  - @features/flow-app-availability@0.4.2
  - @features/flow-app-password-setup@0.2.2
  - @features/flow-contacts-add-contact@0.10.5
  - @features/flow-contacts-introduction@1.7.0
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @features/platform-content-ab-tests@0.2.8

## 4.32.0-next.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25797](https://github.com/LedgerHQ/ledger-live/pull/25797) [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA cryptoOrTokenCurrencies item by item, so one malformed or unsynthesisable currency is dropped and counted instead of failing the whole response

- [#24579](https://github.com/LedgerHQ/ledger-live/pull/24579) [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native to 0.86.3 and expo to sdk 57 (LIVE-39331)

  Bump react-native 0.81.6 to 0.86.3, Expo SDK 54 to 57 and React 19.1.4 to 19.2.3, with reanimated 4.5.1, worklets 0.10.1, gesture-handler 2.32.0, screens 4.26.2 and React Navigation 7.5.0. Migrate the Android and iOS native projects, the JS tooling and the Jest preset. Opt out of `expo/fetch` so the app keeps the React Native `fetch`. Repaint the Android navigation bar when the activity resumes. Rebase the react-native patch on 0.86.3, drop the worklets patch and add an expo patch for the SDK 57 type errors. Patch bottom-sheet 5.2.7 to use `StyleSheet.absoluteFill`, because React Native 0.86 removes `absoluteFillObject` and sheets would open below the screen (LIVE-41010). Add `@babel/plugin-transform-parameters` back to the mobile Babel config, because the React Native 0.86 preset drops it and inversify could not create Solana classes that have a default constructor parameter. Patch reanimated 4.5.1 to skip synchronous Android prop updates for unmounted views, because on React Native 0.86 each one logged a full stack trace on the UI thread (LIVE-41251). Patch react-native-image-crop-tools 1.6.4 to let the cropper pick its own output file, because android-image-cropper 4.7.0 (pulled by expo-image-picker 57) rejects `file://` URIs and the custom lock screen crashed on "Confirm crop" (LIVE-42053).

- [#25908](https://github.com/LedgerHQ/ledger-live/pull/25908) [`662f05d`](https://github.com/LedgerHQ/ledger-live/commit/662f05df6053401312f368bfcde3af7a0946bbd1) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): use absoluteFill without flatten (LIVE-39540)

- [#25693](https://github.com/LedgerHQ/ledger-live/pull/25693) [`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add test ids to the device onboarding Setup stages, the Recover sheet, the counterfeit warning drawer and the Karaoke phrases for the unseeded device onboarding E2E

- [#25930](https://github.com/LedgerHQ/ledger-live/pull/25930) [`0cdd71d`](https://github.com/LedgerHQ/ledger-live/commit/0cdd71d9fdec5b9e96f94fb0862ad88d79c45bfc) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump bottom-sheet to 5.2.10 (LIVE-41015)

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25753](https://github.com/LedgerHQ/ledger-live/pull/25753) [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0) Thanks [@deepyjr](https://github.com/deepyjr)! - Lead the legacy Settings deeplinks and links to their new section when the newSettings flag is on

- [#25724](https://github.com/LedgerHQ/ledger-live/pull/25724) [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Allow Analytics Console and Theme Toggle switches to the Debug section of the new Settings on desktop and mobile

- [#25658](https://github.com/LedgerHQ/ledger-live/pull/25658) [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared logic and wording of the Asset management section of the new Settings

- [#25678](https://github.com/LedgerHQ/ledger-live/pull/25678) [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Asset management section in the new Settings, behind the newSettings flag

- [#25701](https://github.com/LedgerHQ/ledger-live/pull/25701) [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the new receive flow's address screen and device verification as Datadog RUM operations, derived with the new useOperationStatus hook

- [#25286](https://github.com/LedgerHQ/ledger-live/pull/25286) [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

- [#25770](https://github.com/LedgerHQ/ledger-live/pull/25770) [`0dda1de`](https://github.com/LedgerHQ/ledger-live/commit/0dda1dee0eeb3d590d7d7861645cfc2844893ce0) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding checks logic into @features/flow-device-onboarding

- [#25769](https://github.com/LedgerHQ/ledger-live/pull/25769) [`a2e461f`](https://github.com/LedgerHQ/ledger-live/commit/a2e461f43c910c983375643aa0c90ca6c32599cb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding sheets and pure logic into @features/flow-device-onboarding

- [#25811](https://github.com/LedgerHQ/ledger-live/pull/25811) [`551f508`](https://github.com/LedgerHQ/ledger-live/commit/551f508e3918ca8b09685622154b4ad25e477f81) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Checks screen and its animations into @features/flow-device-onboarding

- [#25774](https://github.com/LedgerHQ/ledger-live/pull/25774) [`9f66508`](https://github.com/LedgerHQ/ledger-live/commit/9f66508c47d2b6ea3abf410bf137c3f4e2fae9f3) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding karaoke screens and close bar into @features/flow-device-onboarding, with flow ports

- [#25776](https://github.com/LedgerHQ/ledger-live/pull/25776) [`3bdc3e2`](https://github.com/LedgerHQ/ledger-live/commit/3bdc3e24bdbcc1e13c0976d18f1eea0d48fd1317) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding Setup screen and checks drawers into @features/flow-device-onboarding

- [#25843](https://github.com/LedgerHQ/ledger-live/pull/25843) [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the device onboarding run hook and the firmware update handover into the platform package: the app provides a connector, a ports factory and a firmware update opener

- [#25786](https://github.com/LedgerHQ/ledger-live/pull/25786) [`d5b9b47`](https://github.com/LedgerHQ/ledger-live/commit/d5b9b47d35246a919b1051c57b70255e79659cc1) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile About page

- [#25782](https://github.com/LedgerHQ/ledger-live/pull/25782) [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Asset Management page

- [#25781](https://github.com/LedgerHQ/ledger-live/pull/25781) [`4f2e707`](https://github.com/LedgerHQ/ledger-live/commit/4f2e7077fb07200c33e3cf07c3bc3cad6d51a0c3) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile General page

- [#25787](https://github.com/LedgerHQ/ledger-live/pull/25787) [`1b9c4bb`](https://github.com/LedgerHQ/ledger-live/commit/1b9c4bb29cdd686ea20468ef971d1f00b4a0742c) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Help page

- [#25784](https://github.com/LedgerHQ/ledger-live/pull/25784) [`41d724d`](https://github.com/LedgerHQ/ledger-live/commit/41d724d0c7cd5d7452061534895a95ac4fb3100e) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Notifications page

- [#25785](https://github.com/LedgerHQ/ledger-live/pull/25785) [`0b0c950`](https://github.com/LedgerHQ/ledger-live/commit/0b0c95088d265e065af54e95cd072938eb618b57) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Privacy page

- [#25783](https://github.com/LedgerHQ/ledger-live/pull/25783) [`f8531dd`](https://github.com/LedgerHQ/ledger-live/commit/f8531dd14467e4a0e2c83ae01e2d8f2d5f839cd9) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the Settings tracking plan events from the mobile Security page

- [#25754](https://github.com/LedgerHQ/ledger-live/pull/25754) [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings tracking plan helpers, send newSettings with every mobile event and stop tracking the Debug page

- [#25738](https://github.com/LedgerHQ/ledger-live/pull/25738) [`8157b82`](https://github.com/LedgerHQ/ledger-live/commit/8157b8208e8392a11b5fc9609a2f97f8cda08926) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): drop unused expo dom-webview from autolinking (LIVE-42612)

  Leave `@expo/dom-webview` out of Expo autolinking: the app has no `"use dom"` components, and its webviews use `react-native-webview`. The app registers one native module fewer at launch.

- [#25738](https://github.com/LedgerHQ/ledger-live/pull/25738) [`8157b82`](https://github.com/LedgerHQ/ledger-live/commit/8157b8208e8392a11b5fc9609a2f97f8cda08926) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - perf(rn-upgrade): patch expo-modules-core to skip ios lookups (LIVE-42612)

  Patch expo-modules-core 57.0.24 with an SDK 57 backport of the expo/expo#51042 fix (upstream: expo/expo#51456 and #51455, in 58.0.19), so module definitions skip most Swift protocol conformance lookups at launch. This removes the iOS startup cost that came with the Expo SDK 57 bump (CI simulator cold start: 265 ms faster than before the bump). Remove with expo-modules-core 58.0.19 or newer (LIVE-42613).

- [#25867](https://github.com/LedgerHQ/ledger-live/pull/25867) [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a token association banner with a button on the Hedera receive address screen

- [#25868](https://github.com/LedgerHQ/ledger-live/pull/25868) [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the receive flow tracking: send `flow: receive` on the asset, network and account selection events, track the gate action (activate asset, onboard account) on the gate page, and send the confirmation page only once the address is shown

- [#25860](https://github.com/LedgerHQ/ledger-live/pull/25860) [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the receive flow network selection description with the design

- [#25866](https://github.com/LedgerHQ/ledger-live/pull/25866) [`2159915`](https://github.com/LedgerHQ/ledger-live/commit/2159915befa06abb6ffd53b52c0428466b489f07) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open the Modular Drawer at a fixed full height with offset and show the receive network help in a sheet above it

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25905](https://github.com/LedgerHQ/ledger-live/pull/25905) [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Copy action to the left of the receive address actions on mobile, before Share and Verify

- [#25906](https://github.com/LedgerHQ/ledger-live/pull/25906) [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pin the Need support and memo cards to the bottom of the mobile receive screen

- [#25932](https://github.com/LedgerHQ/ledger-live/pull/25932) [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump Lumen UI to ui-react 0.1.77 and ui-rnative 0.1.78: larger MediaButton md label and chevron, taller compact TabBar

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25966](https://github.com/LedgerHQ/ledger-live/pull/25966) [`62f921c`](https://github.com/LedgerHQ/ledger-live/commit/62f921caec3adbf53b2e9de3165b824590bd4ad6) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): replace interaction manager calls (LIVE-42963)

- [#25961](https://github.com/LedgerHQ/ledger-live/pull/25961) [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on mobile

- [#26009](https://github.com/LedgerHQ/ledger-live/pull/26009) [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa) Thanks [@thesan](https://github.com/thesan)! - Point Ledger Sync staging at the public trustchain and cloud-sync hosts, which answer outside the Ledger network

- [#26002](https://github.com/LedgerHQ/ledger-live/pull/26002) [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag value with its hidden settings params as a user property and on every event

- [#26001](https://github.com/LedgerHQ/ledger-live/pull/26001) [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0) Thanks [@deepyjr](https://github.com/deepyjr)! - Remove the row back to the legacy Settings from the new mobile Settings home

- [#26003](https://github.com/LedgerHQ/ledger-live/pull/26003) [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Ledger Sync activation banner in the Settings behind the newSettings flag until Ledger Sync is activated

- [#26030](https://github.com/LedgerHQ/ledger-live/pull/26030) [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Use accounts and assets wording in the new Asset management settings and show the hidden assets in one list with a remove action

- [#26025](https://github.com/LedgerHQ/ledger-live/pull/26025) [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf) Thanks [@deepyjr](https://github.com/deepyjr)! - Name the App lock row Password in the Security section of the new Settings, and in the biometrics hint

- [#26085](https://github.com/LedgerHQ/ledger-live/pull/26085) [`353755e`](https://github.com/LedgerHQ/ledger-live/commit/353755ec14580a49456bbae0801aaa320d389824) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(rn-upgrade): pin bottom-sheet to 5.2.9 (LIVE-43181)

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25745](https://github.com/LedgerHQ/ledger-live/pull/25745) [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add generic @domain/entity-account-staking entity and FullSync reader

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

- [#26039](https://github.com/LedgerHQ/ledger-live/pull/26039) [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Tag the restore settings and forget devices debug rows as erasing data, and remove the More mock tools entry

- [#25950](https://github.com/LedgerHQ/ledger-live/pull/25950) [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055) Thanks [@deepyjr](https://github.com/deepyjr)! - Wire the shared Developer section of the new Settings on mobile, with the Add a local app and custom CAL reference rows

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#25808](https://github.com/LedgerHQ/ledger-live/pull/25808) [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Name the XRP currency "XRP" again, keeping "XRPL" in its default account names ("XRPL 1")

- [#26071](https://github.com/LedgerHQ/ledger-live/pull/26071) [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949) Thanks [@deepyjr](https://github.com/deepyjr)! - Flip a mobile settings toggle when its whole row is pressed

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25752](https://github.com/LedgerHQ/ledger-live/pull/25752) [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the DMK secure channel error type as `subErrorCause`, so a network failure and a server error are told apart

- [#25987](https://github.com/LedgerHQ/ledger-live/pull/25987) [`9ea6cf3`](https://github.com/LedgerHQ/ledger-live/commit/9ea6cf30f725aa4551fc94325f463c7b0d8d10a1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Track XRP token add, edit and delete: token selection, device confirmation, rejection, errors and completion

- [#26005](https://github.com/LedgerHQ/ledger-live/pull/26005) [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Remove all accounts row to the Debug Mock accounts section and an empty account to mobile Mock accounts by type

- [#25889](https://github.com/LedgerHQ/ledger-live/pull/25889) [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the desktop QA tools of the Developer page to the Features and flows section of the Debug hub, open their mobile screens, and show the Ledger Recover rows of the post-onboarding tool on desktop

- [#26004](https://github.com/LedgerHQ/ledger-live/pull/26004) [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add an App toggles shortcut to the Debug Configuration menu on desktop and mobile.

- [#26081](https://github.com/LedgerHQ/ledger-live/pull/26081) [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523) Thanks [@deepyjr](https://github.com/deepyjr)! - Unlock the mobile developer tools with five taps on the Settings title instead of the About version

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25778](https://github.com/LedgerHQ/ledger-live/pull/25778) [`24c07a2`](https://github.com/LedgerHQ/ledger-live/commit/24c07a22c2fdc548eee8cd314e5d09ee296f75f9) Thanks [@amaslakov](https://github.com/amaslakov)! - Say "Secure Screen" instead of "Secure Touchscreen" on the Send signature step, which Nano devices also show

- [#25883](https://github.com/LedgerHQ/ledger-live/pull/25883) [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the light-mode drop shadow to the receive flow QR code

- [#25891](https://github.com/LedgerHQ/ledger-live/pull/25891) [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the post-onboarding tool to Features and flows of the new Settings Debug menu

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

- [#25960](https://github.com/LedgerHQ/ledger-live/pull/25960) [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Reset onboarding state and Skip onboarding rows to Debug › Configuration on mobile

- [#25876](https://github.com/LedgerHQ/ledger-live/pull/25876) [`5340c4e`](https://github.com/LedgerHQ/ledger-live/commit/5340c4ed4f0e10919f67351f030e8b21afba769b) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add a self transfer to the account's other balance pool in the new send flow, replacing the Aleo account page public to private action when the new send flow is on

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Sign Wallet API `transaction.signRaw` and `bitcoin.signPsbt` requests in a device intent drawer when `llmWalletApiDeviceIntentSign` enables the live app

- [#25844](https://github.com/LedgerHQ/ledger-live/pull/25844) [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Ledger Recover deeplinks environment switch to the Configuration section of the Debug hub

- [#25985](https://github.com/LedgerHQ/ledger-live/pull/25985) [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the new Settings sheets below the top of the screen and above the keyboard, without bouncing, and outline their search field when focused

- [#25823](https://github.com/LedgerHQ/ledger-live/pull/25823) [`c71758e`](https://github.com/LedgerHQ/ledger-live/commit/c71758e5b60cba34da7a42804322236ac3486a63) Thanks [@deepyjr](https://github.com/deepyjr)! - Write the Debug row titles of the new Settings in sentence case

- [#26106](https://github.com/LedgerHQ/ledger-live/pull/26106) [`aa519b4`](https://github.com/LedgerHQ/ledger-live/commit/aa519b45235dd67b96ace68e1f94e1ac75d9d8a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Name the DevTools tools in sentence case, and Env as Environment variables

- [#25779](https://github.com/LedgerHQ/ledger-live/pull/25779) [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800) Thanks [@sarneijim](https://github.com/sarneijim)! - Stop auto-opening the post-onboarding widget after device setup

- [#25723](https://github.com/LedgerHQ/ledger-live/pull/25723) [`2273c7b`](https://github.com/LedgerHQ/ledger-live/commit/2273c7ba3c97c3a3397dcf5976433dc9866ea334) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Update Genuine Check copy in device onboarding

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Categorize coin-module call failures that happen before the chain answers (no response, timeout, rate limit, server and client errors, unusable explorer response), and cap no-response failures with one budget per client

- [#25551](https://github.com/LedgerHQ/ledger-live/pull/25551) [`e651527`](https://github.com/LedgerHQ/ledger-live/commit/e651527215e07d177f0b29683a736308a84d22af) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Compact the main tab bar while scrolling down the Wallet, Pay, Earn and Swap tabs, and expand it when scrolling up

- [#25511](https://github.com/LedgerHQ/ledger-live/pull/25511) [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): cancel pending sign requests when a dApp disconnects

- [#25900](https://github.com/LedgerHQ/ledger-live/pull/25900) [`e8185d4`](https://github.com/LedgerHQ/ledger-live/commit/e8185d45d29dde81be2d3d3c82d47bf1af7d7ced) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Tag frozen XRP assets on the account page, hide them from the desktop Send flow, restore the balance limit clear button, and reword XRP token type and frozen copy

- [#25805](https://github.com/LedgerHQ/ledger-live/pull/25805) [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens on mobile and disable their Send and Receive actions

- [#25003](https://github.com/LedgerHQ/ledger-live/pull/25003) [`b72e11d`](https://github.com/LedgerHQ/ledger-live/commit/b72e11d26bec2454e0e14fefdbd66dc6b9f89623) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Fix NEAR staking amount selection and validation.

- [#25609](https://github.com/LedgerHQ/ledger-live/pull/25609) [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): wait for bridge pending for validating a memo in recipient step

- [#25663](https://github.com/LedgerHQ/ledger-live/pull/25663) [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): add fee selection step to the device-intent sign drawer

- [#26092](https://github.com/LedgerHQ/ledger-live/pull/26092) [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Add platform:full to the Pay Card authorize scope

- [#25911](https://github.com/LedgerHQ/ledger-live/pull/25911) [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open Feature flags, Environment variables and Coin config in DevTools from Configuration of the new Settings Debug menu

- [#25791](https://github.com/LedgerHQ/ledger-live/pull/25791) [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add icons to the mobile debug settings rows

- [#25758](https://github.com/LedgerHQ/ledger-live/pull/25758) [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Wallet Features developer tool into DevTools on desktop and mobile

- [#25851](https://github.com/LedgerHQ/ledger-live/pull/25851) [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Increase the chevron size on the receive address memo and help cards to 24.

- [#25957](https://github.com/LedgerHQ/ledger-live/pull/25957) [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the mobile startup performance screen to Lumen in the Settings debug flow.

- [#25885](https://github.com/LedgerHQ/ledger-live/pull/25885) [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show Mock server and HTTP transport in the Connectivity section of the Debug hub, and drop Command sender from it

- [#25766](https://github.com/LedgerHQ/ledger-live/pull/25766) [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Contacts developer tool into DevTools on desktop and mobile

- [#26000](https://github.com/LedgerHQ/ledger-live/pull/26000) [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add actions to restore settings and forget known devices in Debugging on desktop and mobile.

- [#25884](https://github.com/LedgerHQ/ledger-live/pull/25884) [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show JS Engine alongside the shared User ID row in mobile Debug settings

- [#26065](https://github.com/LedgerHQ/ledger-live/pull/26065) [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Explain the XRP issuer fee with an info tooltip on the send amount screen of desktop and mobile. Keep hidden XRP tokens out of the add token list on desktop and mobile, so adding one no longer overwrites its trust line.

- [#26007](https://github.com/LedgerHQ/ledger-live/pull/26007) [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the missing developer settings to the Debug section of the new Settings and remove Device setup from the desktop Help page

- [#25777](https://github.com/LedgerHQ/ledger-live/pull/25777) [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop showing the Tronify rental fee on the energy rental signature step

- [#25953](https://github.com/LedgerHQ/ledger-live/pull/25953) [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton send or offer action rejected on the device as rejected on device, not as a raw 0x6985 error

- [#25767](https://github.com/LedgerHQ/ledger-live/pull/25767) [`615e9de`](https://github.com/LedgerHQ/ledger-live/commit/615e9dee7cb4aaa87f00fc33e4ab9f5862b2865a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the legacy accounts list screens and open the Wallet 4.0 crypto addresses screen from the accounts deeplink

- [#25833](https://github.com/LedgerHQ/ledger-live/pull/25833) [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub to the new Settings on desktop and mobile

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

- [#25748](https://github.com/LedgerHQ/ledger-live/pull/25748) [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the cause of wrapped device errors as `subErrorCause` on `deviceflow_failed` and `deviceflow_aborted`

- [#25629](https://github.com/LedgerHQ/ledger-live/pull/25629) [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-cardano by the coin config: the bridge takes a Context, the fee ratio and pool page size become required config fields, the Ledger pool ids an optional one, and an invalid value throws `CardanoInvalidConfigError`. The `pools` module, the default `coinConfig` export and `LEDGER_POOL_IDS` are removed: use `getLedgerPoolIds` from live-common or `getLedgerValidators` from `@ledgerhq/coin-cardano/tuning`.

- [#25728](https://github.com/LedgerHQ/ledger-live/pull/25728) [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1) Thanks [@KVNLS](https://github.com/KVNLS)! - Fix the new receive flow briefly showing an account data error left by an earlier read, or before the account status tells the account must onboard

- [#25680](https://github.com/LedgerHQ/ledger-live/pull/25680) [`0125afe`](https://github.com/LedgerHQ/ledger-live/commit/0125afe97db184a154736ebaf1a94ef7c2f2516e) Thanks [@kentoforik](https://github.com/kentoforik)! - Add a meta-currency testID to the modular drawer asset rows

- [#25923](https://github.com/LedgerHQ/ledger-live/pull/25923) [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Combine the custom lock-screen tester and graphical previews in the Settings Debug menu.

- [#26066](https://github.com/LedgerHQ/ledger-live/pull/26066) [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a mobile settings row description link under the row so the row title is no longer cropped

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

- [#25829](https://github.com/LedgerHQ/ledger-live/pull/25829) [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Set the spacing between receive address actions to 16px on desktop and mobile.

- [#25983](https://github.com/LedgerHQ/ledger-live/pull/25983) [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add XRPL opt-in alert to old and new receive flows, show all digits in XRP reserve and fee amounts on desktop, rename "XRP Ledger" to "XRPL" in copy

- [#25998](https://github.com/LedgerHQ/ledger-live/pull/25998) [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the mobile Recover deeplinks environment switch and add padding around the desktop Debug search field.

- [#26131](https://github.com/LedgerHQ/ledger-live/pull/26131) [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove owner tags from the DevTools interface on desktop and mobile.

- [#26042](https://github.com/LedgerHQ/ledger-live/pull/26042) [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Search Debug settings by title with support for skipped letters and adjacent typos.

- [#25895](https://github.com/LedgerHQ/ledger-live/pull/25895) [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d) Thanks [@KVNLS](https://github.com/KVNLS)! - Don't report an account's history as funds received on its first sync

- [#25706](https://github.com/LedgerHQ/ledger-live/pull/25706) [`f871833`](https://github.com/LedgerHQ/ledger-live/commit/f871833d5958c640ad7bdb569ca8a50a034dc59c) Thanks [@martijnhjk](https://github.com/martijnhjk)! - Add e2e and e2ePreRelease Android build types and iOS e2e build targets for WebdriverIO tests, and start the E2E transports and WebView debugging only on E2E builds

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

- [#25722](https://github.com/LedgerHQ/ledger-live/pull/25722) [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive network help: the asset's name in the explanation, and no FAQ link, as in the final copy

- [#25721](https://github.com/LedgerHQ/ledger-live/pull/25721) [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive tracking: the address screen, verify, help, memo and infra warning pages, `flow` and `source` on every receive event, `close`, `addressverification_completed` and the `newReceiveFlow` flag as `newReceive`, as the tracking plan asks

- [#25760](https://github.com/LedgerHQ/ledger-live/pull/25760) [`2ea881a`](https://github.com/LedgerHQ/ledger-live/commit/2ea881ab30fc3d1c27d3f9d154363bb2d2e4a3c2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove unused Learn page staging URL developer setting

- [#25856](https://github.com/LedgerHQ/ledger-live/pull/25856) [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Copy action to the right of the receive address actions on mobile.

- [#25916](https://github.com/LedgerHQ/ledger-live/pull/25916) [`431c7ec`](https://github.com/LedgerHQ/ledger-live/commit/431c7eca836438618330d5610c81c2ab8e2e6731) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Let a coin family require a balance type sync, shown in a bottom sheet after the balance type pick in the new send flow

- [#25719](https://github.com/LedgerHQ/ledger-live/pull/25719) [`615294c`](https://github.com/LedgerHQ/ledger-live/commit/615294cee364d6bd68ffdd6529c5fa65338c21da) Thanks [@deepyjr](https://github.com/deepyjr)! - Track the page view of the Privacy section in the new Settings of mobile, so its privacy policy and consent state events are attributed to the Privacy page

- [#25656](https://github.com/LedgerHQ/ledger-live/pull/25656) [`07da198`](https://github.com/LedgerHQ/ledger-live/commit/07da198616d459ca2bbd32687d46df4a39d9bb5f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Privacy section in the new Settings of mobile, with the legacy behavior of its toggles and the privacy policy link, and space every mobile Settings section like its mockup, with the horizontal margin set once by the section screen

- [#25941](https://github.com/LedgerHQ/ledger-live/pull/25941) [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.

- [#25653](https://github.com/LedgerHQ/ledger-live/pull/25653) [`f0ac595`](https://github.com/LedgerHQ/ledger-live/commit/f0ac595bd86ece1a5104372f38358b2317ca19d2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Keep the USB sync onboarding polling when the device still processes a previous APDU, instead of showing "Couldn't connect"

- [#25547](https://github.com/LedgerHQ/ledger-live/pull/25547) [`7ffb014`](https://github.com/LedgerHQ/ledger-live/commit/7ffb0147ff14d63bfd69f0ee7af20b8f51b62f4e) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - XRP: review an added asset with its balance limit, rippling and locked amount, then sign it from a bottom sheet with a confirmation screen and a Go to swap action when XRP is short

- [#25996](https://github.com/LedgerHQ/ledger-live/pull/25996) [`c8ac8ae`](https://github.com/LedgerHQ/ledger-live/commit/c8ac8ae9a4bdf2a9334eaeb0020910c9d34b2e35) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add custom.exportLogs swap handler so the swap live app can share its logs on mobile

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Let a live app cancel its pending `transaction.signRaw` and `bitcoin.signPsbt` requests through `custom.signature.cancel`, using the `requestGroupId` of the request `meta`

- [#25962](https://github.com/LedgerHQ/ledger-live/pull/25962) [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the JS thread monitor toggle to Debug › Performance on mobile

- [#25863](https://github.com/LedgerHQ/ledger-live/pull/25863) [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Copy the address from a tap on the address text in the receive flow

- [#25976](https://github.com/LedgerHQ/ledger-live/pull/25976) [`bfe666d`](https://github.com/LedgerHQ/ledger-live/commit/bfe666dd5cd6d340bc515c6cb7e4970dbb0406d1) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): Unfocus the send amount input while the device signature is shown and drop the divider under the network fees

- [#25886](https://github.com/LedgerHQ/ledger-live/pull/25886) [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort the tools of the Features and flows Debug category of the new Settings by title, with More features last

- [#25958](https://github.com/LedgerHQ/ledger-live/pull/25958) [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Swiper debug tool from the mobile Debug menu

- [#25732](https://github.com/LedgerHQ/ledger-live/pull/25732) [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4) Thanks [@semeano](https://github.com/semeano)! - Show the network fee of the new send flow in the account's fees currency, so VeChain fees read in VTHO instead of VET

- [#25980](https://github.com/LedgerHQ/ledger-live/pull/25980) [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Group the device onboarding analytics traits under one `deviceOnboarding` object

- [#26062](https://github.com/LedgerHQ/ledger-live/pull/26062) [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153) Thanks [@deepyjr](https://github.com/deepyjr)! - Space the Connect with us rows of the new Settings About page on mobile as in the design

- [#25956](https://github.com/LedgerHQ/ledger-live/pull/25956) [`d4eb62f`](https://github.com/LedgerHQ/ledger-live/commit/d4eb62f92fc47c0231de17090760ed9d917fd78b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Re.Pack (core and plugins) to 5.4.6 and Rspack to 2.3.4

- [#25828](https://github.com/LedgerHQ/ledger-live/pull/25828) [`21a0c5d`](https://github.com/LedgerHQ/ledger-live/commit/21a0c5d6ff56f07e7eb78cdc10cb33a6186e297e) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Show the XRP Add asset and Manage assets screen titles in the navigation bar, keep the account visible behind the XRP Select asset sheet, center the loading spinner of its asset list, add bottom padding to the XRP Rippling sheet on iOS and Android, and fix the bottom spacing of the other XRP token sheets on Android

- [#25725](https://github.com/LedgerHQ/ledger-live/pull/25725) [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRP token flows after dev review and update coin-xrp to 13.11.0

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030), [`662f05d`](https://github.com/LedgerHQ/ledger-live/commit/662f05df6053401312f368bfcde3af7a0946bbd1), [`e480b53`](https://github.com/LedgerHQ/ledger-live/commit/e480b5380ae456d031c180a215e58aedcf14914c), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28), [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f), [`e4e114a`](https://github.com/LedgerHQ/ledger-live/commit/e4e114ad7769c64f36d9cccf8aaefdd20774a4e5), [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21), [`3904c5a`](https://github.com/LedgerHQ/ledger-live/commit/3904c5abb08f92e4a4b451cbbf9c60f1b353364d), [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410), [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1), [`0dda1de`](https://github.com/LedgerHQ/ledger-live/commit/0dda1dee0eeb3d590d7d7861645cfc2844893ce0), [`a2e461f`](https://github.com/LedgerHQ/ledger-live/commit/a2e461f43c910c983375643aa0c90ca6c32599cb), [`551f508`](https://github.com/LedgerHQ/ledger-live/commit/551f508e3918ca8b09685622154b4ad25e477f81), [`9f66508`](https://github.com/LedgerHQ/ledger-live/commit/9f66508c47d2b6ea3abf410bf137c3f4e2fae9f3), [`3bdc3e2`](https://github.com/LedgerHQ/ledger-live/commit/3bdc3e24bdbcc1e13c0976d18f1eea0d48fd1317), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6), [`89cdb38`](https://github.com/LedgerHQ/ledger-live/commit/89cdb3844717b6dbd721f986000e28f137708c3e), [`f31d632`](https://github.com/LedgerHQ/ledger-live/commit/f31d6322331efa1dfc445ba7668106961ff9eff9), [`e47b700`](https://github.com/LedgerHQ/ledger-live/commit/e47b700ea62426ee716deb8c4c9f072593cb1946), [`82ebabd`](https://github.com/LedgerHQ/ledger-live/commit/82ebabdcc6cee498b879c09f024b6999fe160d2b), [`d5b9b47`](https://github.com/LedgerHQ/ledger-live/commit/d5b9b47d35246a919b1051c57b70255e79659cc1), [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43), [`4f2e707`](https://github.com/LedgerHQ/ledger-live/commit/4f2e7077fb07200c33e3cf07c3bc3cad6d51a0c3), [`1b9c4bb`](https://github.com/LedgerHQ/ledger-live/commit/1b9c4bb29cdd686ea20468ef971d1f00b4a0742c), [`41d724d`](https://github.com/LedgerHQ/ledger-live/commit/41d724d0c7cd5d7452061534895a95ac4fb3100e), [`0b0c950`](https://github.com/LedgerHQ/ledger-live/commit/0b0c95088d265e065af54e95cd072938eb618b57), [`f8531dd`](https://github.com/LedgerHQ/ledger-live/commit/f8531dd14467e4a0e2c83ae01e2d8f2d5f839cd9), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`30af0bf`](https://github.com/LedgerHQ/ledger-live/commit/30af0bf104eb68d474251c8066026076fbb819db), [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549), [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117), [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79), [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9), [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`51c3011`](https://github.com/LedgerHQ/ledger-live/commit/51c3011b76f096a4d9ac662001e5b23e27726fff), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9), [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf), [`1770970`](https://github.com/LedgerHQ/ledger-live/commit/17709708077c0e602fb6778aa2b306bb2796dc71), [`228069e`](https://github.com/LedgerHQ/ledger-live/commit/228069ec82529ea7cb3e969b0e2018df420fdd13), [`62ba950`](https://github.com/LedgerHQ/ledger-live/commit/62ba950aeaef487f71f11c679ed2f457276b77d4), [`c0b53af`](https://github.com/LedgerHQ/ledger-live/commit/c0b53afffbdd42416c40230390740b3c3940edd9), [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055), [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49), [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`487a158`](https://github.com/LedgerHQ/ledger-live/commit/487a158b7d50d8f1fa8d50c53ae7f17bffd07626), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967), [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`73f5822`](https://github.com/LedgerHQ/ledger-live/commit/73f582223511882c1214e0c3996e234ae7d6bfdc), [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d), [`b721c45`](https://github.com/LedgerHQ/ledger-live/commit/b721c454853aacf8339872d9eba02746ee7464b7), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`73f6d3d`](https://github.com/LedgerHQ/ledger-live/commit/73f6d3dec356d54f90491eeccac5a948bb1fb29f), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`e651527`](https://github.com/LedgerHQ/ledger-live/commit/e651527215e07d177f0b29683a736308a84d22af), [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b), [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81), [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`fc80ebd`](https://github.com/LedgerHQ/ledger-live/commit/fc80ebd7d4ca876f4016a45157ba80a49a1d5cc4), [`35da0d1`](https://github.com/LedgerHQ/ledger-live/commit/35da0d1527d0e7e98ee67f44a9e73968df18e1c4), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2), [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623), [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c), [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258), [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f), [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26), [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b), [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2), [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a), [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a), [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295), [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0), [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38), [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86), [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96), [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed), [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff), [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791), [`f3d2841`](https://github.com/LedgerHQ/ledger-live/commit/f3d2841a52d3494a044b509d8db9317b1d877805), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1), [`58327e2`](https://github.com/LedgerHQ/ledger-live/commit/58327e26f0db58a51531a0eafc37a526308fe4b2), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14), [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c), [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643), [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba), [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb), [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6), [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e), [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037), [`07da198`](https://github.com/LedgerHQ/ledger-live/commit/07da198616d459ca2bbd32687d46df4a39d9bb5f), [`0c365b8`](https://github.com/LedgerHQ/ledger-live/commit/0c365b800e244b8f73f76c5c59bd8470aae62b56), [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e), [`6c4954b`](https://github.com/LedgerHQ/ledger-live/commit/6c4954bf17f99516c879efad6dd667185abe3805), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe), [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a), [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6), [`f0ac595`](https://github.com/LedgerHQ/ledger-live/commit/f0ac595bd86ece1a5104372f38358b2317ca19d2), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae), [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c), [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624), [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a), [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3), [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153)]:
  - @domain/entity-interest-rate@0.4.0-next.0
  - @domain/api-aggregated-assets@0.9.0-next.0
  - @shared/api-services@0.15.0-next.0
  - @features/platform-aggregated-assets@0.8.0-next.0
  - @features/flow-account-analytics@0.4.0-next.0
  - @shared/system-bars@0.2.0-next.0
  - @features/flow-device-mock-server@0.3.0-next.0
  - @features/flow-pay-card-auth@0.15.0-next.0
  - @features/flow-device-os-update@0.5.0-next.0
  - @features/flow-pay-card-details@0.13.0-next.0
  - @features/flow-device-onboarding@0.2.0-next.0
  - @shared/ui-karaoke@0.5.0-next.0
  - @features/platform-device-onboarding@0.9.0-next.0
  - @features/flow-settings@0.3.0-next.0
  - @features/flow-settings-debug@0.2.0-next.0
  - @features/flow-settings-asset-management@0.2.0-next.0
  - @shared/observability-operations-react@0.3.0-next.0
  - @features/flow-receive@0.5.0-next.0
  - @features/platform-device-onboarding-analytics@0.3.0-next.0
  - @features/flow-settings-help@0.3.0-next.0
  - @features/flow-settings-privacy@0.3.0-next.0
  - @features/flow-settings-security@0.3.0-next.0
  - @features/flow-settings-general@0.3.0-next.0
  - @features/flow-settings-about@0.3.0-next.0
  - @features/flow-settings-notifications@0.3.0-next.0
  - @shared/feature-flags@0.34.0-next.0
  - @devtools/bindings@0.19.0-next.0
  - @features/flow-account-detail-hero@0.7.0-next.0
  - @features/flow-contacts-detail@0.7.0-next.0
  - @features/flow-contacts-list@0.14.0-next.0
  - @features/flow-history-export@0.4.0-next.0
  - @features/flow-pay-balance@0.13.0-next.0
  - @features/flow-pay-card-assets@0.9.0-next.0
  - @features/flow-pay-contact@0.12.0-next.0
  - @features/platform-style@0.7.0-next.0
  - @shared/ui-info-state@0.10.0-next.0
  - @shared/env@0.15.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @domain/entity-account-operation@0.5.0-next.0
  - @features/platform-account-source-coin-module@0.6.0-next.0
  - @domain/entity-account-balance@0.5.0-next.0
  - @domain/entity-account-staking@0.2.0-next.0
  - @domain/api-account-data@0.8.0-next.0
  - @features/flow-settings-developer@0.2.0-next.0
  - @features/platform-currencies@0.16.0-next.0
  - @domain/entity-currency-crypto@0.22.0-next.0
  - @domain/entity-account-name@0.6.0-next.0
  - @ledgerhq/live-dmk-shared@0.43.0-next.0
  - @ledgerhq/live-signer-evm@0.25.0-next.0
  - @shared/ui-queued-bottom-sheet@0.9.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0
  - @shared/auth@0.10.0-next.0
  - @domain/entity-account@0.6.0-next.0
  - @devtools/shell@0.17.0-next.0
  - @features/platform-coin-observability@0.4.0-next.0
  - @shared/scroll-compaction@0.2.0-next.0
  - @ledgerhq/live-dmk-mobile@0.38.0-next.0
  - @features/platform-wallet-api-signature-cancel@0.2.0-next.0
  - @ledgerhq/coin-multiversx@1.9.0-next.0
  - @ledgerhq/transaction-observability@0.9.0-next.0
  - @features/platform-contacts@0.14.0-next.0
  - @ledgerhq/device-core@0.12.0-next.0
  - @ledgerhq/coin-canton@4.1.0-next.0
  - @ledgerhq/coin-filecoin@3.2.0-next.0
  - @features/flow-account-detail@0.7.0-next.0
  - @features/platform-account-add@0.2.0-next.0
  - @domain/entity-contact@0.14.0-next.0
  - @features/flow-contacts-delete-address@0.5.0-next.0
  - @features/flow-contacts-delete-contact@0.6.0-next.0
  - @features/flow-contacts-edit-address@0.9.0-next.0
  - @features/flow-contacts-edit-contact@0.10.0-next.0
  - @features/flow-pay-bank-transfer@0.7.0-next.0
  - @features/flow-pay-card-transactions@0.9.0-next.0
  - @features/flow-pay-card-widget@0.9.0-next.0
  - @features/flow-pay-deposit@0.8.0-next.0
  - @ledgerhq/coin-concordium@3.0.0-next.0
  - @domain/api-card-management@0.10.2-next.0
  - @domain/api-currency-fiat@0.6.2-next.0
  - @domain/api-currency-token@0.9.2-next.0
  - @domain/api-market-chart@0.2.1-next.0
  - @domain/api-market-countervalues@0.5.1-next.0
  - @domain/api-market-index-altcoin-season@0.5.2-next.0
  - @domain/api-market-index-fear-and-greed@0.5.2-next.0
  - @domain/api-market-index-global@0.2.1-next.0
  - @domain/api-market-trending-categories@0.2.1-next.0
  - @domain/api-push-devices@0.3.3-next.0
  - @features/platform-card@0.10.3-next.0
  - @features/flow-pay-card@0.9.4-next.0
  - @features/flow-agent-intent-entry-points@0.3.2-next.0
  - @features/flow-contacts-add-address@0.11.2-next.0
  - @features/flow-large-screen-upsell@2.5.3-next.0
  - @features/flow-pay-feature-tour@0.11.2-next.0
  - @features/flow-portfolio-services-entry-points@0.4.1-next.0
  - @features/platform-feature-flags@0.13.3-next.0
  - @features/platform-feature-flags-firebase@0.1.8-next.0
  - @features/flow-contacts@0.18.4-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.4.1-next.0
  - @features/flow-predictions@0.5.1-next.0
  - @features/platform-device-action-content@0.6.1-next.0
  - @features/flow-app-longer-password@0.1.7-next.0
  - @features/flow-app-password-removal@0.3.2-next.0
  - @features/flow-app-protection-prompt@0.2.2-next.0
  - @features/flow-app-unlock@0.2.5-next.0
  - @features/platform-env@0.4.7-next.0
  - @ledgerhq/wallet-analytics@0.5.9-next.0
  - @ledgerhq/wallet-pnl@0.10.3-next.0
  - @ledgerhq/live-send@0.2.4-next.0
  - @ledgerhq/coin-bitcoin@1.5.1-next.0
  - @ledgerhq/coin-casper@3.9.2-next.0
  - @ledgerhq/coin-stacks@0.38.2-next.0
  - @ledgerhq/live-wallet@1.4.1-next.0
  - @domain/entity-account-balance-history@0.4.1-next.0
  - @domain/entity-account-receive@0.2.1-next.0
  - @domain/entity-account-status@0.2.1-next.0
  - @domain/entity-currency@0.5.3-next.0
  - @domain/entity-currency-token@0.6.2-next.0
  - @domain/entity-market-countervalues@0.6.2-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.2-next.0
  - @ledgerhq/live-signer-tron@0.2.9-next.0
  - @features/flow-account-detail-balance-summary@0.1.1-next.0
  - @features/flow-account-detail-delegations@0.4.1-next.0
  - @features/flow-fear-and-greed@0.7.1-next.0
  - @domain/entity-account-data@0.7.1-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-analytics-consent@0.2.17-next.0
  - @features/flow-app-availability@0.4.2-next.0
  - @features/flow-app-password-setup@0.2.2
  - @features/flow-contacts-add-contact@0.10.5-next.0
  - @features/flow-contacts-introduction@1.7.0
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @features/platform-content-ab-tests@0.2.8-next.0

## 4.31.0

### Minor Changes

- [#25318](https://github.com/LedgerHQ/ledger-live/pull/25318) [`9ecbba5`](https://github.com/LedgerHQ/ledger-live/commit/9ecbba58f15ad91596328f2490ac87fca7d70ab6) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add test ids to the device select, add device, firmware update offer and release notes screens for the seeded device onboarding E2E

- [#24686](https://github.com/LedgerHQ/ledger-live/pull/24686) [`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Borrow transaction attempts left pending when the Borrow screen is torn down to the Borrow lifecycle sink on path `borrow`, behind the new `borrowTxLifecycleMonitoring` flag on Desktop and Mobile. Each attempt stays with the product that opened it, so Borrow never closes or reroutes an attempt Earn owns.

- [#24871](https://github.com/LedgerHQ/ledger-live/pull/24871) [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Apply the Nano firmware rules to device onboarding. Every Nano S, an unseeded Nano X below 2.2.0 and an unseeded Nano S Plus below 1.1.0 go to the legacy flow. An unseeded Nano X from 2.2.0 to 2.7.0 or Nano S Plus from 1.1.0 to 1.6.0 runs the genuine check, then gets its firmware update once it is seeded, in the new `postSetupFirmware` state.

- [#24872](https://github.com/LedgerHQ/ledger-live/pull/24872) [`18100e7`](https://github.com/LedgerHQ/ledger-live/commit/18100e7d265af4ebb4533a0c82f7cf8929991faf) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show the firmware update an unseeded Nano held back until setup, once the device is seeded. An unseeded Nano X 2.2.0 to 2.3.x on Bluetooth gets a drawer saying the update is not possible, on Android as on iOS, also after the device was locked. A failed firmware check after setup can be skipped to finish the setup. Closing the screen at that point also finishes the setup, without the quit confirmation.

- [#25365](https://github.com/LedgerHQ/ledger-live/pull/25365) [`f2696b7`](https://github.com/LedgerHQ/ledger-live/commit/f2696b77dadd1c91e85e8f3ddfbe4e39f3abcd64) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Add the operation a live app broadcasts to the account's pending operations, so the swap status drawer opens from swap history for DEX swaps

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

- [#25532](https://github.com/LedgerHQ/ledger-live/pull/25532) [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Security section of the new Settings on mobile, with the biometrics row and both App lock versions

- [#25528](https://github.com/LedgerHQ/ledger-live/pull/25528) [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Notifications section of the new Settings on mobile, behind the newSettings flag

- [#25683](https://github.com/LedgerHQ/ledger-live/pull/25683) [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on mobile behind the newSettings flag

- [#25269](https://github.com/LedgerHQ/ledger-live/pull/25269) [`46908ef`](https://github.com/LedgerHQ/ledger-live/commit/46908efa878b3454dc87b48d0491b80d8e09a1ad) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Default the Perps deposit funding account to the largest USDC or USDT balance on any supported network, else to the account with the highest fiat balance, instead of native Arbitrum USDC only

- [#25824](https://github.com/LedgerHQ/ledger-live/pull/25824) [`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

- [#25339](https://github.com/LedgerHQ/ledger-live/pull/25339) [`050588c`](https://github.com/LedgerHQ/ledger-live/commit/050588c5da832096651a7cbd4f9bd89801c808d7) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(ble-pairing): keep the pairing help link above the system navigation bar (LIVE-42049)

- [#25354](https://github.com/LedgerHQ/ledger-live/pull/25354) [`e3a4316`](https://github.com/LedgerHQ/ledger-live/commit/e3a4316469e9471c7aa0af1ab0142a40035d530b) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Match the Nano setup stepper to the device: setup choice before PIN, the OS version check as the last step when the OS updates after setup, a PIN info card, and the setup and OS update wording from the latest design

- [#25506](https://github.com/LedgerHQ/ledger-live/pull/25506) [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the settings port so the new Settings sections read and change a setting without importing the app, starting with the theme

- [#25591](https://github.com/LedgerHQ/ledger-live/pull/25591) [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Render My Wallet Help on mobile with the Help page of the new Settings, and show the confirmation spot on mobile

- [#25648](https://github.com/LedgerHQ/ledger-live/pull/25648) [`1e94445`](https://github.com/LedgerHQ/ledger-live/commit/1e9444520d0b561f5ecafd9d053c8de2b166d12b) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send onboarding_done at the end of the unseeded device onboarding

- [#25278](https://github.com/LedgerHQ/ledger-live/pull/25278) [`f636e20`](https://github.com/LedgerHQ/ledger-live/commit/f636e205877d535e2f8dfb1817c323a65febea13) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the account id to a test id of the account detail screen

- [#25213](https://github.com/LedgerHQ/ledger-live/pull/25213) [`afbbfb3`](https://github.com/LedgerHQ/ledger-live/commit/afbbfb396173a84a197863b9cf0db65959c9b226) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the add account flow as a Datadog RUM operation, with operation annotations and error attributes

- [#25451](https://github.com/LedgerHQ/ledger-live/pull/25451) [`2af5296`](https://github.com/LedgerHQ/ledger-live/commit/2af5296008d137ce3881978c31dabe79a3f16fda) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build Canton transfer proposal modal wording keys from the action union

- [#25367](https://github.com/LedgerHQ/ledger-live/pull/25367) [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the Device UX V2 analytics events of the connectivity screen, alone and in the Add mode of the device list

- [#25394](https://github.com/LedgerHQ/ledger-live/pull/25394) [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Route the sync onboarding link to the new device flow, then pick seeded or unseeded by its own flag

- [#25485](https://github.com/LedgerHQ/ledger-live/pull/25485) [`edb82f3`](https://github.com/LedgerHQ/ledger-live/commit/edb82f30db924af09901e630d9a8ee58ceefc200) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Market categories hooks to @domain/api-market-trending-categories and remove the live-common trending categories endpoint

- [#25483](https://github.com/LedgerHQ/ledger-live/pull/25483) [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate useGlobalMarketData to @domain/api-market-index-global and remove the live-common hook and its useMarketDataProvider re-export. Use `useGetGlobalMarketDataQuery` from `@domain/api-market-index-global` instead.

- [#25643](https://github.com/LedgerHQ/ledger-live/pull/25643) [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a row to go back to the previous Settings from the new mobile Settings home

- [#25690](https://github.com/LedgerHQ/ledger-live/pull/25690) [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Developer row in the new Settings home only after unlocking the developer tools from the About version, as the Debug row already was

- [#25631](https://github.com/LedgerHQ/ledger-live/pull/25631) [`506012a`](https://github.com/LedgerHQ/ledger-live/commit/506012a5e8ecf126231e11ab1707a5132aa33c55) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Offer the device language on the pairing success screen of the new onboarding for unseeded Stax, Flex and Apex

- [#25469](https://github.com/LedgerHQ/ledger-live/pull/25469) [`aa90a47`](https://github.com/LedgerHQ/ledger-live/commit/aa90a47cd89f44a45a60b5b727c99a4dbfed6b26) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the Recover shield image for the light or dark theme on the device onboarding Recover screen

- [#24845](https://github.com/LedgerHQ/ledger-live/pull/24845) [`449ec68`](https://github.com/LedgerHQ/ledger-live/commit/449ec68e73d22c7d981a9ae1d0e3f17d682ff51e) Thanks [@deepyjr](https://github.com/deepyjr)! - Replace react-native-localize with expo-localization behind the new @shared/device-locale package (LIVE-37316)

- [#25366](https://github.com/LedgerHQ/ledger-live/pull/25366) [`b094d66`](https://github.com/LedgerHQ/ledger-live/commit/b094d66bd09698710255e7a1f754b9bfcaa0a974) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fetch the XRP owner reserve for the Manage assets locked amount instead of a hardcoded 0.2 XRP, and show a skeleton while it and the transfer fee load, or "Couldn't load" if they fail

- [#25140](https://github.com/LedgerHQ/ledger-live/pull/25140) [`389ef03`](https://github.com/LedgerHQ/ledger-live/commit/389ef03db354721a3792edad13d2d8a30ea593d3) Thanks [@benruseau](https://github.com/benruseau)! - Loop back into My Ledger after an OS update without reconnecting the device or reusing a stale update request

- [#25457](https://github.com/LedgerHQ/ledger-live/pull/25457) [`8efa39e`](https://github.com/LedgerHQ/ledger-live/commit/8efa39e005f981b18ffb029800980a6733e30d22) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Title the asset page operations section "Transaction history", as on desktop

- [#25368](https://github.com/LedgerHQ/ledger-live/pull/25368) [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the Device UX V2 analytics events of the My Wallet device list

- [#25500](https://github.com/LedgerHQ/ledger-live/pull/25500) [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Nano S deprecated currencies into the llmNanoSDeprecation params and remove the VTHO graph, token support link and EVM gas prefill leaks from generic Mobile code

- [#25362](https://github.com/LedgerHQ/ledger-live/pull/25362) [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the legacy starred accounts feature: drop `starredIds` from `AccountUserData` and `starred` from `AccountRaw` and `TokenAccountRaw`

- [#25449](https://github.com/LedgerHQ/ledger-live/pull/25449) [`042b36c`](https://github.com/LedgerHQ/ledger-live/commit/042b36c4e555e856d43aa2fb2baa9aa5e57c3ed5) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build market banner, theme and device simulation wording keys from their literal unions

- [#25544](https://github.com/LedgerHQ/ledger-live/pull/25544) [`e29b1be`](https://github.com/LedgerHQ/ledger-live/commit/e29b1be5a8c7b8de29f2e1e602463497df854388) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - XRP: add the Select asset sheet to the new add asset flow, and share the balance limit, info and sign sheets with Manage assets

- [#25720](https://github.com/LedgerHQ/ledger-live/pull/25720) [`37fda02`](https://github.com/LedgerHQ/ledger-live/commit/37fda02901ab1db996271ec842ab7bfb60a5c452) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Update Genuine Check copy in device onboarding

- [#25553](https://github.com/LedgerHQ/ledger-live/pull/25553) [`e009bf7`](https://github.com/LedgerHQ/ledger-live/commit/e009bf73d6262a563d80fc6429e8d00dcc6edf46) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Let the bottom glow show through the device setup stepper card, as in the production design

- [#25580](https://github.com/LedgerHQ/ledger-live/pull/25580) [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the data of accounts discovery found before they are added, through a discoveredAccounts register; move discovery behind the edge-only `@features/platform-account-discovery/descriptor` entry

- [#25329](https://github.com/LedgerHQ/ledger-live/pull/25329) [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(solana): show the network fee, recipient token account deposit and locked reserve apart in the insufficient SOL message of token sends

- [#25618](https://github.com/LedgerHQ/ledger-live/pull/25618) [`27d87de`](https://github.com/LedgerHQ/ledger-live/commit/27d87de711ef01ffe5a21fd9a8f986c455e3c9c7) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Open XRP Manage assets from the account settings of the new account screen on mobile

- [#25325](https://github.com/LedgerHQ/ledger-live/pull/25325) [`79c8ce6`](https://github.com/LedgerHQ/ledger-live/commit/79c8ce6947fa4245079f26ad961d6405b3e04a70) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix forced DIE header background

- [#25636](https://github.com/LedgerHQ/ledger-live/pull/25636) [`3417569`](https://github.com/LedgerHQ/ledger-live/commit/3417569b0752f0deaeca943d660a496c551258c4) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Update device onboarding copy for the Secret Recovery Phrase, Recovery Key, Ledger Recover and final karaoke screens

- [#25252](https://github.com/LedgerHQ/ledger-live/pull/25252) [`1968ce4`](https://github.com/LedgerHQ/ledger-live/commit/1968ce4732cf777c7d1082295af5ca05a4613b30) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - XRP: the Edit button of a trust line on Manage assets opens Edit details, to change its balance limit and rippling and sign the change on the device.

- [#25315](https://github.com/LedgerHQ/ledger-live/pull/25315) [`1663731`](https://github.com/LedgerHQ/ledger-live/commit/1663731fef8a41ea69ed82867f8a28d9da326a50) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused rlp and prop-types dependencies

- [#25369](https://github.com/LedgerHQ/ledger-live/pull/25369) [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Upgrade Lumen to latest

  - Updated `@ledgerhq/lumen-design-core` to `0.1.37`
  - Updated `@ledgerhq/lumen-ui-react` to `0.1.75`
  - Updated `@ledgerhq/lumen-ui-rnative` to `0.1.76`

- [#25374](https://github.com/LedgerHQ/ledger-live/pull/25374) [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Share, Copy and Verify tiles, the verify hint and copy from a press on the QR code to the mobile receive screen; Share sends an image of the address card through the new @shared/share-sheet package, which Pay Tab now uses too

- [#25205](https://github.com/LedgerHQ/ledger-live/pull/25205) [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the new device list in My Wallet behind the lwmMyWalletDeviceList flag, with the lock check and the My Ledger device action after a connection. Add opens Get Started when the unifiedEntryPoints onboarding param is on, and an Explore all Ledger devices row under the list opens the device comparison page of the Ledger shop. With the new device list, everything below the My Wallet header scrolls together

- [#25338](https://github.com/LedgerHQ/ledger-live/pull/25338) [`6753030`](https://github.com/LedgerHQ/ledger-live/commit/6753030e2571185490fd5894655049462fb283ee) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(walletconnect): Queue concurrent Wallet API sign requests and return the real signing error to the dApp instead of UserRefusedOnDevice

- [#25199](https://github.com/LedgerHQ/ledger-live/pull/25199) [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the newSettings flag and the settings flow package for the new Settings, and report the flag in analytics

- [#25211](https://github.com/LedgerHQ/ledger-live/pull/25211) [`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2) Thanks [@benruseau](https://github.com/benruseau)! - Show the target OS version name with its provider suffix in the OS update banner and What's new

- [#25628](https://github.com/LedgerHQ/ledger-live/pull/25628) [`5240be6`](https://github.com/LedgerHQ/ledger-live/commit/5240be608cdd2b3773941b3a5afb13872734f8ba) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pay Tab: Request opens the new receive address screen on the picked stablecoin account; its own receive dialog, verify sheets and Save are removed

- [#25423](https://github.com/LedgerHQ/ledger-live/pull/25423) [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - useAccountData and useAccountDataBatch take the AccountUUID and read the descriptor from the accounts slice

- [#25699](https://github.com/LedgerHQ/ledger-live/pull/25699) [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8) Thanks [@shazzzam](https://github.com/shazzzam)! - Add the LI.FI Intents swap provider terms of use, name and scan.li.fi explorer link

- [#25596](https://github.com/LedgerHQ/ledger-live/pull/25596) [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the zero-address `verifyingContract` to the Predictions account binding's EIP-712 domain, so the device can find its clear signing descriptor in the CAL

- [#25242](https://github.com/LedgerHQ/ledger-live/pull/25242) [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Show a filled Predictions order's market and amounts: `custom.predictions.signOrder` takes a `display` (event and market titles, outcome and its Yes / No side, image on Polymarket's image host only). A filled order's description says what was bought for the amount signed ("You bought 16.13 shares for $5.00", or "You paid $5.00"), with the market under it; other statuses don't show the market

- [#25477](https://github.com/LedgerHQ/ledger-live/pull/25477) [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Sign Predictions sales in the native sheet

- [#25158](https://github.com/LedgerHQ/ledger-live/pull/25158) [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.signOrder` and `custom.predictions.reportOrder`: Ledger Wallet signs the Predictions buy order on the device in its own sheet, accepting only MoonPay's `BoxPolymarketPlaceOrder` authorization for an all-or-nothing buy and refusing to sign it once expired, then shows the order's result: in the same dialog on desktop, and on mobile on its own page once the locked "Placing your order" sheet has gone. `signOrder` answers a `walletOrderId` that `reportOrder` takes with the order's `status`, so a late report can't reach a newer order

- [#25157](https://github.com/LedgerHQ/ledger-live/pull/25157) [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Share the Predictions account binding's signing prompt and the trading wallet setup sheet, ahead of order signing. An unknown or non-EVM account now rejects with `PredictionsAccountNotFound` (was `PredictionsBindingAccountNotFound`)

- [#25464](https://github.com/LedgerHQ/ledger-live/pull/25464) [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Earn live app sign attempts left pending when their webview is torn down as `failure/abandoned` on path `earn`, behind `earnTxLifecycleMonitoring`; each webview only abandons its own attempt, and the mobile Earn tab, which stays mounted, only reports on unmount

- [#25021](https://github.com/LedgerHQ/ledger-live/pull/25021) [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288) Thanks [@CremaFR](https://github.com/CremaFR)! - Sign Perps trading actions with the Device Intent Executor behind the ptxPerpsDeviceIntentSign and ptxPerpsDeviceIntentSignMobile flags

- [#25405](https://github.com/LedgerHQ/ledger-live/pull/25405) [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Track the unseeded device onboarding funnel. Seeded and unseeded events share the same props

- [#25279](https://github.com/LedgerHQ/ledger-live/pull/25279) [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454) Thanks [@KVNLS](https://github.com/KVNLS)! - Share the RUM resource URL redaction between desktop and mobile

- [#25503](https://github.com/LedgerHQ/ledger-live/pull/25503) [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Add a recover param to the deviceOnboarding feature flag, on by default. Turning it off hides the Ledger Recover steps of the unseeded device flow

- [#25487](https://github.com/LedgerHQ/ledger-live/pull/25487) [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add the borrowMarkets flag, off by default, mapping each Borrow stablecoin to its enabled collateral currency ids

- [#25535](https://github.com/LedgerHQ/ledger-live/pull/25535) [`656cae4`](https://github.com/LedgerHQ/ledger-live/commit/656cae4198b30478589940f310b6b0783949104d) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the unused BLE and USB transport mocks of the e2e builds

- [#25137](https://github.com/LedgerHQ/ledger-live/pull/25137) [`43f6c2c`](https://github.com/LedgerHQ/ledger-live/commit/43f6c2c591f57a76117deeedea81830c7f3e3e2f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix 1inch Fusion swaps stuck as processing in the swap history and transaction status, and show expired swaps as finished instead of pending

- [#25633](https://github.com/LedgerHQ/ledger-live/pull/25633) [`a50a5d5`](https://github.com/LedgerHQ/ledger-live/commit/a50a5d5d4622f45f6b14d9618fa6f9d7610700cd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Fix "Unknown error" when connecting an Android USB device that already has an open session

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

- [#25579](https://github.com/LedgerHQ/ledger-live/pull/25579) [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Receive flow holds only the AccountUUID: network from the asset, assetStatus read for every asset, taproot from the legacy account

- [#25331](https://github.com/LedgerHQ/ledger-live/pull/25331) [`42bbf43`](https://github.com/LedgerHQ/ledger-live/commit/42bbf434205f56ceaf2861e1e8c95003df5f31fd) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Restrict device onboarding SyncOffer glow to unseeded devices

- [#25406](https://github.com/LedgerHQ/ledger-live/pull/25406) [`f9c0992`](https://github.com/LedgerHQ/ledger-live/commit/f9c0992d38290552a84f728100753860b9430023) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Keep biometrics on after the legacy password migration, so the next unlock no longer asks for the password

- [#25243](https://github.com/LedgerHQ/ledger-live/pull/25243) [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add Copy, Share and Verify to the receive address screen

- [#25267](https://github.com/LedgerHQ/ledger-live/pull/25267) [`96aa69d`](https://github.com/LedgerHQ/ledger-live/commit/96aa69d2f99943d23e2a95aeef7192f4a8c26927) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Persist the receive verify hint under its own receiveVerifyHint storage key instead of the payCard blob

- [#25323](https://github.com/LedgerHQ/ledger-live/pull/25323) [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify shows the receive address on the device, then Got it: the device check runs before the address is shown, the Verified screen is removed, and a mismatch returned by the device still shows its warning

- [#25360](https://github.com/LedgerHQ/ledger-live/pull/25360) [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The receive address QR code on mobile shows the asset icon without its network badge

- [#25595](https://github.com/LedgerHQ/ledger-live/pull/25595) [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive: soft haptic feedback when the address is copied from Copy or the QR code on mobile

- [#25568](https://github.com/LedgerHQ/ledger-live/pull/25568) [`ddf54f1`](https://github.com/LedgerHQ/ledger-live/commit/ddf54f11f29453675b273e38a9d76ce4c7a9d14e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: the activation state opens the family flow (Hedera association, XRP, Stellar and Algorand add asset)

- [#25554](https://github.com/LedgerHQ/ledger-live/pull/25554) [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: onboarding and activation states, with a port for the app to open the family flow

- [#25679](https://github.com/LedgerHQ/ledger-live/pull/25679) [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address (mobile): "Need support? Get help" sits at the bottom of a short screen

- [#25524](https://github.com/LedgerHQ/ledger-live/pull/25524) [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: help card and FAQ data, with their events. The screen opens its links through `@shared/linking`, support articles in the user's language; `useUrlLocalizer` localizes any URL, and `isSafeUrl` tells whether the opener accepts a URL; incident links it refuses show as text

- [#25533](https://github.com/LedgerHQ/ledger-live/pull/25533) [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: "Need support? Get help" card and its help bottom sheet

- [#25600](https://github.com/LedgerHQ/ledger-live/pull/25600) [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive memo bottom sheet: header row with its close button, and the sheet's own 16px margin

- [#25560](https://github.com/LedgerHQ/ledger-live/pull/25560) [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: "Need a Tag/Memo?" card, with its desktop panel and mobile bottom sheet

- [#25655](https://github.com/LedgerHQ/ledger-live/pull/25655) [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive asset picker: the network step explains which network to pick, with a "How to select the network?" help. Pay Request picks its asset in the receive flow

- [#25504](https://github.com/LedgerHQ/ledger-live/pull/25504) [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen on mobile: notice banners, and a service incident bottom sheet over the screen

- [#25429](https://github.com/LedgerHQ/ledger-live/pull/25429) [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the notices of the receive address screen: the family's notices, the notice that the device cannot show the address, and the service incident warning with its page event

- [#25667](https://github.com/LedgerHQ/ledger-live/pull/25667) [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address: a sanctioned address is never shown, the screen explains why with a link to the support article

- [#25282](https://github.com/LedgerHQ/ledger-live/pull/25282) [`1136543`](https://github.com/LedgerHQ/ledger-live/commit/11365432ded0658ee04e9824df2cf7a7548efc96) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency @formatjs/intl-locale to v3.4.6

  - Updated `@formatjs/intl-locale` to `3.4.6`

- [#25283](https://github.com/LedgerHQ/ledger-live/pull/25283) [`01f0963`](https://github.com/LedgerHQ/ledger-live/commit/01f09639bc5e2b559033136d04313fa861265593) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency @formatjs/intl-pluralrules to v5.2.17

  - Updated `@formatjs/intl-pluralrules` to `5.2.17`

- [#25298](https://github.com/LedgerHQ/ledger-live/pull/25298) [`5cf02e9`](https://github.com/LedgerHQ/ledger-live/commit/5cf02e958a7887d4fe543f425b7071ffa2ce4c6c) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/d3-shape to v3.1.8

  - Updated `@types/d3-shape` to `3.1.8`

- [#25301](https://github.com/LedgerHQ/ledger-live/pull/25301) [`5e76314`](https://github.com/LedgerHQ/ledger-live/commit/5e7631431c3acd6baf4a9747856f81fb43d18946) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/lodash to v4.17.27

  - Updated `@types/lodash` to `4.17.27`

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

- [#25306](https://github.com/LedgerHQ/ledger-live/pull/25306) [`bae613e`](https://github.com/LedgerHQ/ledger-live/commit/bae613e410c4f3e0445a125896bc8e80bcd4d1f0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxfmt to v0.79.0

  - Updated `oxfmt` to `0.79.0`

- [#25307](https://github.com/LedgerHQ/ledger-live/pull/25307) [`6d30714`](https://github.com/LedgerHQ/ledger-live/commit/6d30714c27a4404642599a028613bc5ae32f8bd8) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.94.0

  - Updated `oxlint` to `1.94.0`

- [#25010](https://github.com/LedgerHQ/ledger-live/pull/25010) [`035c34e`](https://github.com/LedgerHQ/ledger-live/commit/035c34ee6c2ccb3259cba746a2b53a3f98cf9096) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The BLE and USB transports reuse the session of a connected device before they scan, so that a legacy flow uses the session that a DMK flow opened

- [#23582](https://github.com/LedgerHQ/ledger-live/pull/23582) [`70c8b31`](https://github.com/LedgerHQ/ledger-live/commit/70c8b31c99c3a3dbabc09b0a24c9627ad8427b80) Thanks [@sarneijim](https://github.com/sarneijim)! - Track the seeded device onboarding funnel

- [#25518](https://github.com/LedgerHQ/ledger-live/pull/25518) [`3c87df2`](https://github.com/LedgerHQ/ledger-live/commit/3c87df2aae7e25b46bc58cf55ade07233181b83b) Thanks [@deepyjr](https://github.com/deepyjr)! - Hide the rows Apollo hides, or the ones the newSettings params turn on, in the new Settings, with a "Simulate an Apollo device" toggle in the mobile DevTools

- [#25559](https://github.com/LedgerHQ/ledger-live/pull/25559) [`6ebc591`](https://github.com/LedgerHQ/ledger-live/commit/6ebc59110d56e13367caae3fd1f0dae3085288ac) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Date format row in the General section of the new mobile Settings, picked in a sheet

- [#25523](https://github.com/LedgerHQ/ledger-live/pull/25523) [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section on the new desktop Settings page: Ledger Sync, theme, language and currency with search, and a region dialog

- [#25530](https://github.com/LedgerHQ/ledger-live/pull/25530) [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section of the new mobile Settings: Ledger Sync, theme, language and currency, each picked in a sheet

- [#25520](https://github.com/LedgerHQ/ledger-live/pull/25520) [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the General section package with its settings port: language and currency on both apps, the options and Ledger Sync each app provides, and the region on desktop

- [#25542](https://github.com/LedgerHQ/ledger-live/pull/25542) [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer and Debug rows to the new mobile Settings home

- [#25497](https://github.com/LedgerHQ/ledger-live/pull/25497) [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the new Settings home on mobile behind newSettings, one row per section opening its screen

- [#25637](https://github.com/LedgerHQ/ledger-live/pull/25637) [`782c205`](https://github.com/LedgerHQ/ledger-live/commit/782c205be7a5d4a844f74741ac469d8b1f189a8b) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Privacy section logic of the new Settings: rows, consent changes, legacy tracking per platform and the wording of both apps

- [#25558](https://github.com/LedgerHQ/ledger-live/pull/25558) [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the end of the new mobile Settings screens clear of the bottom safe area

- [#25410](https://github.com/LedgerHQ/ledger-live/pull/25410) [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings 4.0 sections, their labels, the section block and the hidden rows provider

- [#25510](https://github.com/LedgerHQ/ledger-live/pull/25510) [`e7e5de6`](https://github.com/LedgerHQ/ledger-live/commit/e7e5de62a17c7febdca11d444296379a150ef8c8) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Share the XRP token list, search, trust line transactions and formatting between desktop and mobile, and leave delisted, self-issued and held tokens out of both apps' add token lists

- [#25490](https://github.com/LedgerHQ/ledger-live/pull/25490) [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - `AppDmkSpeculosTransport` reaches Speculos through the DMK of the app for `withDevice` and reuses the session a Device Intent opened, instead of connecting a second DMK session in the middle of the flow. Mobile e2e uses it, and the mobile app DMK normalizes the Speculos OS version

- [#25373](https://github.com/LedgerHQ/ledger-live/pull/25373) [`d4b6a52`](https://github.com/LedgerHQ/ledger-live/commit/d4b6a52b8c3932380c65ae3c2e4ba470c2194d9b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump @ledgerhq/crypto-icons to 2.0.8 for square network badges and drop the XRP Manage Tokens overrides

- [#25398](https://github.com/LedgerHQ/ledger-live/pull/25398) [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wc): Enable device intent signing for the Wallet Connect live app and track it as the wallet_connect flow

- [#25274](https://github.com/LedgerHQ/ledger-live/pull/25274) [`b33aa37`](https://github.com/LedgerHQ/ledger-live/commit/b33aa37a386714ed4d3b41f90ea5ceb7555fd2b2) Thanks [@LL782](https://github.com/LL782)! - Write and read the real account migration version on mobile, so migrations do not run again at each boot

- [#25525](https://github.com/LedgerHQ/ledger-live/pull/25525) [`3e8a28c`](https://github.com/LedgerHQ/ledger-live/commit/3e8a28c5611f24e3833404985ba01733ee64ee10) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Fix the ERC20 and Algorand token support links that pointed to the Tron articles

- [#25341](https://github.com/LedgerHQ/ledger-live/pull/25341) [`1bb9ef9`](https://github.com/LedgerHQ/ledger-live/commit/1bb9ef978967f2ffa7e176cf2b276b4ecfb622fa) Thanks [@KVNLS](https://github.com/KVNLS)! - Add shared operation-tracking packages and send their operations to Datadog RUM on mobile

- [#25257](https://github.com/LedgerHQ/ledger-live/pull/25257) [`6b74045`](https://github.com/LedgerHQ/ledger-live/commit/6b740451bc0a1c698164821d74fc210a4b451dd5) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a content test id to the account detail More sheet

- [#25507](https://github.com/LedgerHQ/ledger-live/pull/25507) [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Read market chart data and supported chart counter currencies from `@domain/api-market-chart` and remove the legacy chart endpoints

- [#25563](https://github.com/LedgerHQ/ledger-live/pull/25563) [`07fd71a`](https://github.com/LedgerHQ/ledger-live/commit/07fd71a94bc8094575451fc2feaa807120dab59b) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Make the Recover shield image bigger on the device onboarding Recover screen

- [#25607](https://github.com/LedgerHQ/ledger-live/pull/25607) [`4639960`](https://github.com/LedgerHQ/ledger-live/commit/4639960920a484814944bd5cd9a3fff45366c8a7) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): Fix the misplaced cursor and the cropped "Network fees" info sheet on the new send flow Amount step on Android

- [#25330](https://github.com/LedgerHQ/ledger-live/pull/25330) [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(hypercore): Hide Swap on HyperCore account pages and tighten the spacing above the Perps banner on desktop

- [#25399](https://github.com/LedgerHQ/ledger-live/pull/25399) [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the contact address actions as a two-column card grid so long translations no longer crop their labels

- [#25448](https://github.com/LedgerHQ/ledger-live/pull/25448) [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build fear-and-greed and contacts introduction wording keys from their literal unions

- [#25555](https://github.com/LedgerHQ/ledger-live/pull/25555) [`f34d661`](https://github.com/LedgerHQ/ledger-live/commit/f34d66159ef4aee8b974426ca9b597839fc0c5aa) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - List token operations in the token operations section of the operation details, with its info icon aligned and no learn more button when the token standard has no support link

- [#25236](https://github.com/LedgerHQ/ledger-live/pull/25236) [`560ce2e`](https://github.com/LedgerHQ/ledger-live/commit/560ce2e0d9199b844a8a5961ca9563b684a8e071) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Show a fee paid in a token in that token in the operation details

### Patch Changes

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e), [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75), [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4), [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9), [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f), [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352), [`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284), [`e3a4316`](https://github.com/LedgerHQ/ledger-live/commit/e3a4316469e9471c7aa0af1ab0142a40035d530b), [`db3d130`](https://github.com/LedgerHQ/ledger-live/commit/db3d1302ae59a086e126d3ee0b8ca013c80f9a77), [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b), [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d), [`1e94445`](https://github.com/LedgerHQ/ledger-live/commit/1e9444520d0b561f5ecafd9d053c8de2b166d12b), [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f), [`7d77452`](https://github.com/LedgerHQ/ledger-live/commit/7d77452fa4ff43e377f781a90223fa86b7cce55e), [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4), [`afbbfb3`](https://github.com/LedgerHQ/ledger-live/commit/afbbfb396173a84a197863b9cf0db65959c9b226), [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a), [`c1d2f34`](https://github.com/LedgerHQ/ledger-live/commit/c1d2f347303382fd6394a9ae8b3746a962bd207c), [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db), [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f), [`4755ff6`](https://github.com/LedgerHQ/ledger-live/commit/4755ff6d1827376a4651c76d640d34089107e2bc), [`449ec68`](https://github.com/LedgerHQ/ledger-live/commit/449ec68e73d22c7d981a9ae1d0e3f17d682ff51e), [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`b1cf70d`](https://github.com/LedgerHQ/ledger-live/commit/b1cf70de872f311f1cc4af884c0cf3875f6e57bf), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`69913ea`](https://github.com/LedgerHQ/ledger-live/commit/69913ea3e54831b7f6ddf731cd43d2857048e365), [`e009bf7`](https://github.com/LedgerHQ/ledger-live/commit/e009bf73d6262a563d80fc6429e8d00dcc6edf46), [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb), [`62afcbf`](https://github.com/LedgerHQ/ledger-live/commit/62afcbf91ddf5c622d670140ce21cd1f34b2992f), [`25ecb6d`](https://github.com/LedgerHQ/ledger-live/commit/25ecb6db88a4a6566cdc4e6259d42369a5335e2f), [`6bb12b6`](https://github.com/LedgerHQ/ledger-live/commit/6bb12b62cf964b8bb137701c5f7d1b5cdc43e6e6), [`06e3668`](https://github.com/LedgerHQ/ledger-live/commit/06e3668c302b4e483774dc661f32e3b49d22e03b), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`27d87de`](https://github.com/LedgerHQ/ledger-live/commit/27d87de711ef01ffe5a21fd9a8f986c455e3c9c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10), [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a), [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2), [`ae89855`](https://github.com/LedgerHQ/ledger-live/commit/ae898555a9637ca2db1853fe34eadfade620b03c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`42d1fd6`](https://github.com/LedgerHQ/ledger-live/commit/42d1fd68d14197b3d490118403cd001305f5860d), [`fcf1dd0`](https://github.com/LedgerHQ/ledger-live/commit/fcf1dd043df3b0ae2089f09af5f27a9865daf765), [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade), [`aec8cf1`](https://github.com/LedgerHQ/ledger-live/commit/aec8cf112d8ab931bc7db1556f200188973d680c), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`3854f2a`](https://github.com/LedgerHQ/ledger-live/commit/3854f2a5178b26b00ec34a347e9f2375892a300d), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5), [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`1860717`](https://github.com/LedgerHQ/ledger-live/commit/1860717a7e6b8017e927a5445e0cf16268aa2172), [`c0f52e3`](https://github.com/LedgerHQ/ledger-live/commit/c0f52e3fca89dd0c2d2fb4ecbb2553e69b7e5c9d), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c), [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97), [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58), [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237), [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9), [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533), [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b), [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c), [`152fccc`](https://github.com/LedgerHQ/ledger-live/commit/152fccc90360e9a937dc39b7d9af985d269c42fa), [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16), [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00), [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb), [`3b1afb5`](https://github.com/LedgerHQ/ledger-live/commit/3b1afb550854b13348417fdc3f20d22153f7088b), [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a), [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342), [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6), [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c), [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae), [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a), [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4), [`035c34e`](https://github.com/LedgerHQ/ledger-live/commit/035c34ee6c2ccb3259cba746a2b53a3f98cf9096), [`70c8b31`](https://github.com/LedgerHQ/ledger-live/commit/70c8b31c99c3a3dbabc09b0a24c9627ad8427b80), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`6ebc591`](https://github.com/LedgerHQ/ledger-live/commit/6ebc59110d56e13367caae3fd1f0dae3085288ac), [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5), [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3), [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35), [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751), [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993), [`4362d4e`](https://github.com/LedgerHQ/ledger-live/commit/4362d4ebec82b299659904f5d296db0ac7ea7c4b), [`138fe55`](https://github.com/LedgerHQ/ledger-live/commit/138fe558249538ac6e8f6c5983b5a1ac08153320), [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c), [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637), [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad), [`9aaa21c`](https://github.com/LedgerHQ/ledger-live/commit/9aaa21c467ee2b37141347a8f4301defd6b9636d), [`24ce1e8`](https://github.com/LedgerHQ/ledger-live/commit/24ce1e804772ca1f3bbdf74143effce4e021821d), [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074), [`cf74268`](https://github.com/LedgerHQ/ledger-live/commit/cf74268e58c112da0f00b5640e7b761bb97b4914), [`1bb9ef9`](https://github.com/LedgerHQ/ledger-live/commit/1bb9ef978967f2ffa7e176cf2b276b4ecfb622fa), [`6b74045`](https://github.com/LedgerHQ/ledger-live/commit/6b740451bc0a1c698164821d74fc210a4b451dd5), [`2bf8c04`](https://github.com/LedgerHQ/ledger-live/commit/2bf8c041f54e6400150a49e78515e7f14680606c), [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa), [`440f25f`](https://github.com/LedgerHQ/ledger-live/commit/440f25f86cc2974d80e2c29f823db526dcc5e178), [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004), [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0), [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71)]:
  - @ledgerhq/transaction-observability@0.8.0
  - @shared/feature-flags@0.33.0
  - @features/platform-device-onboarding@0.8.0
  - @domain/entity-currency-crypto@0.21.0
  - @ledgerhq/coin-bitcoin@1.5.0
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @features/flow-settings@0.2.0
  - @features/flow-settings-help@0.2.0
  - @features/flow-settings-security@0.2.0
  - @features/flow-settings-notifications@0.2.0
  - @features/flow-settings-about@0.2.0
  - @features/platform-device-onboarding-analytics@0.2.0
  - @features/flow-device-onboarding-setup-stage@0.2.0
  - @features/flow-device-onboarding-setup-info@0.3.0
  - @domain/api-market-trending-categories@0.2.0
  - @devtools/bindings@0.18.0
  - @shared/observability-operations@0.2.0
  - @shared/observability-operations-react@0.2.0
  - @ledgerhq/live-dmk-shared@0.42.0
  - @ledgerhq/coin-canton@4.0.0
  - @domain/api-market-index-global@0.2.0
  - @ledgerhq/coin-concordium@2.0.0
  - @features/platform-account-source-coin-module@0.5.0
  - @domain/entity-account-status@0.2.0
  - @features/flow-receive@0.4.0
  - @features/flow-account-detail@0.6.0
  - @features/flow-account-detail-settings@0.4.0
  - @shared/device-locale@0.2.0
  - @features/flow-portfolio-services-entry-points@0.4.0
  - @domain/entity-account@0.5.0
  - @domain/entity-account-balance@0.4.0
  - @domain/entity-account-balance-history@0.4.0
  - @domain/entity-account-data@0.7.0
  - @domain/entity-account-operation@0.4.0
  - @domain/entity-account-receive@0.2.0
  - @domain/api-account-data@0.7.0
  - @domain/api-market-countervalues@0.5.0
  - @ledgerhq/coin-filecoin@3.1.0
  - @ledgerhq/types-live@6.134.0
  - @ledgerhq/live-wallet@1.4.0
  - @features/platform-device-action-content@0.6.0
  - @ledgerhq/live-dmk-mobile@0.37.0
  - @features/flow-account-detail-hero@0.6.0
  - @features/flow-contacts-detail@0.6.0
  - @features/flow-contacts-list@0.13.0
  - @features/flow-history-export@0.3.0
  - @features/flow-pay-balance@0.12.0
  - @features/flow-pay-card-assets@0.8.0
  - @features/flow-pay-contact@0.11.0
  - @features/platform-style@0.6.0
  - @shared/ui-info-state@0.9.0
  - @shared/share-sheet@0.2.0
  - @shared/cloud-sync@0.4.0
  - @domain/entity-device-os-update@0.4.0
  - @features/platform-device-os-update@0.4.0
  - @features/flow-device-os-update@0.4.0
  - @features/platform-predictions@0.5.0
  - @features/flow-predictions@0.5.0
  - @domain/api-market-chart@0.2.0
  - @features/platform-intent-hyperliquid-sign@0.1.0
  - @features/flow-device-onboarding-update-offer@0.3.0
  - @shared/ui-karaoke@0.4.0
  - @features/platform-observability-redaction@0.2.0
  - @domain/entity-client-identity@0.7.0
  - @shared/api-services@0.14.0
  - @features/platform-currencies@0.15.0
  - @domain/api-aggregated-assets@0.8.0
  - @shared/ui-animated-qr-code@0.3.0
  - @shared/linking@0.5.0
  - @features/flow-settings-general@0.2.0
  - @ledgerhq/coin-multiversx@1.8.0
  - @ledgerhq/live-dmk-speculos@0.14.0
  - @features/flow-fear-and-greed@0.7.0
  - @features/flow-contacts-introduction@1.7.0
  - @features/flow-agent-intent-entry-points@0.3.1
  - @features/flow-contacts-add-address@0.11.1
  - @features/flow-large-screen-upsell@2.5.2
  - @features/flow-pay-feature-tour@0.11.1
  - @features/platform-contacts@0.13.2
  - @features/platform-feature-flags@0.13.2
  - @features/platform-feature-flags-firebase@0.1.7
  - @domain/api-currency-token@0.9.1
  - @domain/entity-currency@0.5.2
  - @domain/entity-currency-token@0.6.1
  - @domain/entity-market-countervalues@0.6.1
  - @features/flow-account-analytics@0.3.2
  - @features/flow-account-detail-notices@0.3.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.1
  - @ledgerhq/wallet-analytics@0.5.8
  - @ledgerhq/wallet-pnl@0.10.2
  - @ledgerhq/live-send@0.2.3
  - @ledgerhq/coin-casper@3.9.1
  - @ledgerhq/coin-stacks@0.38.1
  - @ledgerhq/live-signer-evm@0.24.8
  - @ledgerhq/live-signer-tron@0.2.8
  - @domain/entity-account-name@0.5.1
  - @ledgerhq/device-core@0.11.26
  - @features/flow-contacts@0.18.3
  - @features/flow-pay-card@0.9.3
  - @features/flow-pay-card-details@0.12.1
  - @features/flow-pay-card-auth@0.14.1
  - @features/flow-pay-deposit@0.7.1
  - @features/flow-app-longer-password@0.1.6
  - @features/flow-app-password-removal@0.3.1
  - @features/flow-app-protection-prompt@0.2.1
  - @features/flow-app-unlock@0.2.4
  - @features/flow-device-onboarding-reconnect@0.2.1
  - @features/platform-wallet-sync@0.1.4
  - @domain/api-push-devices@0.3.2
  - @domain/api-card-management@0.10.1
  - @domain/api-currency-fiat@0.6.1
  - @domain/api-market-index-altcoin-season@0.5.1
  - @domain/api-market-index-fear-and-greed@0.5.1
  - @features/platform-card@0.10.2
  - @features/platform-aggregated-assets@0.7.3
  - @features/flow-app-availability@0.4.1
  - @devtools/shell@0.16.1
  - @features/flow-contacts-add-contact@0.10.4
  - @features/flow-contacts-delete-address@0.4.4
  - @features/flow-contacts-delete-contact@0.5.4
  - @features/flow-contacts-edit-address@0.8.2
  - @features/flow-contacts-edit-contact@0.9.4
  - @features/flow-analytics-consent@0.2.16
  - @features/platform-content-ab-tests@0.2.7
  - @domain/entity-contact@0.13.2
  - @features/flow-pay-card-widget@0.8.1
  - @features/flow-pay-card-transactions@0.8.1

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
