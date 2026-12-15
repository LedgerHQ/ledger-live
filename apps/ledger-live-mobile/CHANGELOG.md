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

## 4.31.0-next.2

### Minor Changes

- [#25824](https://github.com/LedgerHQ/ledger-live/pull/25824) [`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

### Patch Changes

- Updated dependencies [[`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284)]:
  - @features/platform-device-onboarding-analytics@0.2.0-next.1

## 4.31.0-next.1

### Minor Changes

- [#25720](https://github.com/LedgerHQ/ledger-live/pull/25720) [`37fda02`](https://github.com/LedgerHQ/ledger-live/commit/37fda02901ab1db996271ec842ab7bfb60a5c452) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Update Genuine Check copy in device onboarding

## 4.31.0-next.0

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

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e), [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75), [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4), [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9), [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f), [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352), [`e3a4316`](https://github.com/LedgerHQ/ledger-live/commit/e3a4316469e9471c7aa0af1ab0142a40035d530b), [`db3d130`](https://github.com/LedgerHQ/ledger-live/commit/db3d1302ae59a086e126d3ee0b8ca013c80f9a77), [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b), [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d), [`1e94445`](https://github.com/LedgerHQ/ledger-live/commit/1e9444520d0b561f5ecafd9d053c8de2b166d12b), [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f), [`7d77452`](https://github.com/LedgerHQ/ledger-live/commit/7d77452fa4ff43e377f781a90223fa86b7cce55e), [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4), [`afbbfb3`](https://github.com/LedgerHQ/ledger-live/commit/afbbfb396173a84a197863b9cf0db65959c9b226), [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a), [`c1d2f34`](https://github.com/LedgerHQ/ledger-live/commit/c1d2f347303382fd6394a9ae8b3746a962bd207c), [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db), [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f), [`4755ff6`](https://github.com/LedgerHQ/ledger-live/commit/4755ff6d1827376a4651c76d640d34089107e2bc), [`449ec68`](https://github.com/LedgerHQ/ledger-live/commit/449ec68e73d22c7d981a9ae1d0e3f17d682ff51e), [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`b1cf70d`](https://github.com/LedgerHQ/ledger-live/commit/b1cf70de872f311f1cc4af884c0cf3875f6e57bf), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`69913ea`](https://github.com/LedgerHQ/ledger-live/commit/69913ea3e54831b7f6ddf731cd43d2857048e365), [`e009bf7`](https://github.com/LedgerHQ/ledger-live/commit/e009bf73d6262a563d80fc6429e8d00dcc6edf46), [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb), [`62afcbf`](https://github.com/LedgerHQ/ledger-live/commit/62afcbf91ddf5c622d670140ce21cd1f34b2992f), [`25ecb6d`](https://github.com/LedgerHQ/ledger-live/commit/25ecb6db88a4a6566cdc4e6259d42369a5335e2f), [`6bb12b6`](https://github.com/LedgerHQ/ledger-live/commit/6bb12b62cf964b8bb137701c5f7d1b5cdc43e6e6), [`06e3668`](https://github.com/LedgerHQ/ledger-live/commit/06e3668c302b4e483774dc661f32e3b49d22e03b), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`27d87de`](https://github.com/LedgerHQ/ledger-live/commit/27d87de711ef01ffe5a21fd9a8f986c455e3c9c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10), [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a), [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2), [`ae89855`](https://github.com/LedgerHQ/ledger-live/commit/ae898555a9637ca2db1853fe34eadfade620b03c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`42d1fd6`](https://github.com/LedgerHQ/ledger-live/commit/42d1fd68d14197b3d490118403cd001305f5860d), [`fcf1dd0`](https://github.com/LedgerHQ/ledger-live/commit/fcf1dd043df3b0ae2089f09af5f27a9865daf765), [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade), [`aec8cf1`](https://github.com/LedgerHQ/ledger-live/commit/aec8cf112d8ab931bc7db1556f200188973d680c), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`3854f2a`](https://github.com/LedgerHQ/ledger-live/commit/3854f2a5178b26b00ec34a347e9f2375892a300d), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5), [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`1860717`](https://github.com/LedgerHQ/ledger-live/commit/1860717a7e6b8017e927a5445e0cf16268aa2172), [`c0f52e3`](https://github.com/LedgerHQ/ledger-live/commit/c0f52e3fca89dd0c2d2fb4ecbb2553e69b7e5c9d), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c), [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97), [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58), [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237), [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9), [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533), [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b), [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c), [`152fccc`](https://github.com/LedgerHQ/ledger-live/commit/152fccc90360e9a937dc39b7d9af985d269c42fa), [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16), [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00), [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb), [`3b1afb5`](https://github.com/LedgerHQ/ledger-live/commit/3b1afb550854b13348417fdc3f20d22153f7088b), [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a), [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342), [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6), [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c), [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae), [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a), [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4), [`035c34e`](https://github.com/LedgerHQ/ledger-live/commit/035c34ee6c2ccb3259cba746a2b53a3f98cf9096), [`70c8b31`](https://github.com/LedgerHQ/ledger-live/commit/70c8b31c99c3a3dbabc09b0a24c9627ad8427b80), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`6ebc591`](https://github.com/LedgerHQ/ledger-live/commit/6ebc59110d56e13367caae3fd1f0dae3085288ac), [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5), [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3), [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35), [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751), [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993), [`4362d4e`](https://github.com/LedgerHQ/ledger-live/commit/4362d4ebec82b299659904f5d296db0ac7ea7c4b), [`138fe55`](https://github.com/LedgerHQ/ledger-live/commit/138fe558249538ac6e8f6c5983b5a1ac08153320), [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c), [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637), [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad), [`9aaa21c`](https://github.com/LedgerHQ/ledger-live/commit/9aaa21c467ee2b37141347a8f4301defd6b9636d), [`24ce1e8`](https://github.com/LedgerHQ/ledger-live/commit/24ce1e804772ca1f3bbdf74143effce4e021821d), [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074), [`cf74268`](https://github.com/LedgerHQ/ledger-live/commit/cf74268e58c112da0f00b5640e7b761bb97b4914), [`1bb9ef9`](https://github.com/LedgerHQ/ledger-live/commit/1bb9ef978967f2ffa7e176cf2b276b4ecfb622fa), [`6b74045`](https://github.com/LedgerHQ/ledger-live/commit/6b740451bc0a1c698164821d74fc210a4b451dd5), [`2bf8c04`](https://github.com/LedgerHQ/ledger-live/commit/2bf8c041f54e6400150a49e78515e7f14680606c), [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa), [`440f25f`](https://github.com/LedgerHQ/ledger-live/commit/440f25f86cc2974d80e2c29f823db526dcc5e178), [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004), [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0), [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71)]:
  - @ledgerhq/transaction-observability@0.8.0-next.0
  - @shared/feature-flags@0.33.0-next.0
  - @features/platform-device-onboarding@0.8.0-next.0
  - @domain/entity-currency-crypto@0.21.0-next.0
  - @ledgerhq/coin-bitcoin@1.5.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.14.0-next.0
  - @features/flow-settings@0.2.0-next.0
  - @features/flow-settings-help@0.2.0-next.0
  - @features/flow-settings-security@0.2.0-next.0
  - @features/flow-settings-notifications@0.2.0-next.0
  - @features/flow-settings-about@0.2.0-next.0
  - @features/flow-device-onboarding-setup-stage@0.2.0-next.0
  - @features/flow-device-onboarding-setup-info@0.3.0-next.0
  - @domain/api-market-trending-categories@0.2.0-next.0
  - @features/platform-device-onboarding-analytics@0.2.0-next.0
  - @devtools/bindings@0.18.0-next.0
  - @shared/observability-operations@0.2.0-next.0
  - @shared/observability-operations-react@0.2.0-next.0
  - @ledgerhq/live-dmk-shared@0.42.0-next.0
  - @ledgerhq/coin-canton@4.0.0-next.0
  - @domain/api-market-index-global@0.2.0-next.0
  - @ledgerhq/coin-concordium@2.0.0-next.0
  - @features/platform-account-source-coin-module@0.5.0-next.0
  - @domain/entity-account-status@0.2.0-next.0
  - @features/flow-receive@0.4.0-next.0
  - @features/flow-account-detail@0.6.0-next.0
  - @features/flow-account-detail-settings@0.4.0-next.0
  - @shared/device-locale@0.2.0-next.0
  - @features/flow-portfolio-services-entry-points@0.4.0-next.0
  - @domain/entity-account@0.5.0-next.0
  - @domain/entity-account-balance@0.4.0-next.0
  - @domain/entity-account-balance-history@0.4.0-next.0
  - @domain/entity-account-data@0.7.0-next.0
  - @domain/entity-account-operation@0.4.0-next.0
  - @domain/entity-account-receive@0.2.0-next.0
  - @domain/api-account-data@0.7.0-next.0
  - @domain/api-market-countervalues@0.5.0-next.0
  - @ledgerhq/coin-filecoin@3.1.0-next.0
  - @ledgerhq/types-live@6.134.0-next.0
  - @ledgerhq/live-wallet@1.4.0-next.0
  - @features/platform-device-action-content@0.6.0-next.0
  - @ledgerhq/live-dmk-mobile@0.37.0-next.0
  - @features/flow-account-detail-hero@0.6.0-next.0
  - @features/flow-contacts-detail@0.6.0-next.0
  - @features/flow-contacts-list@0.13.0-next.0
  - @features/flow-history-export@0.3.0-next.0
  - @features/flow-pay-balance@0.12.0-next.0
  - @features/flow-pay-card-assets@0.8.0-next.0
  - @features/flow-pay-contact@0.11.0-next.0
  - @features/platform-style@0.6.0-next.0
  - @shared/ui-info-state@0.9.0-next.0
  - @shared/share-sheet@0.2.0-next.0
  - @shared/cloud-sync@0.4.0-next.0
  - @domain/entity-device-os-update@0.4.0-next.0
  - @features/platform-device-os-update@0.4.0-next.0
  - @features/flow-device-os-update@0.4.0-next.0
  - @features/platform-predictions@0.5.0-next.0
  - @features/flow-predictions@0.5.0-next.0
  - @domain/api-market-chart@0.2.0-next.0
  - @features/platform-intent-hyperliquid-sign@0.1.0-next.0
  - @features/flow-device-onboarding-update-offer@0.3.0-next.0
  - @shared/ui-karaoke@0.4.0-next.0
  - @features/platform-observability-redaction@0.2.0-next.0
  - @domain/entity-client-identity@0.7.0-next.0
  - @shared/api-services@0.14.0-next.0
  - @features/platform-currencies@0.15.0-next.0
  - @domain/api-aggregated-assets@0.8.0-next.0
  - @shared/ui-animated-qr-code@0.3.0-next.0
  - @shared/linking@0.5.0-next.0
  - @features/flow-settings-general@0.2.0-next.0
  - @ledgerhq/coin-multiversx@1.8.0-next.0
  - @ledgerhq/live-dmk-speculos@0.14.0-next.0
  - @features/flow-fear-and-greed@0.7.0-next.0
  - @features/flow-contacts-introduction@1.7.0-next.0
  - @features/flow-agent-intent-entry-points@0.3.1-next.0
  - @features/flow-contacts-add-address@0.11.1-next.0
  - @features/flow-large-screen-upsell@2.5.2-next.0
  - @features/flow-pay-feature-tour@0.11.1-next.0
  - @features/platform-contacts@0.13.2-next.0
  - @features/platform-feature-flags@0.13.2-next.0
  - @features/platform-feature-flags-firebase@0.1.7-next.0
  - @domain/api-currency-token@0.9.1-next.0
  - @domain/entity-currency@0.5.2-next.0
  - @domain/entity-currency-token@0.6.1-next.0
  - @domain/entity-market-countervalues@0.6.1-next.0
  - @features/flow-account-analytics@0.3.2-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.1-next.0
  - @ledgerhq/wallet-analytics@0.5.8-next.0
  - @ledgerhq/wallet-pnl@0.10.2-next.0
  - @ledgerhq/live-send@0.2.3-next.0
  - @ledgerhq/coin-casper@3.9.1-next.0
  - @ledgerhq/coin-stacks@0.38.1-next.0
  - @ledgerhq/live-signer-evm@0.24.8-next.0
  - @ledgerhq/live-signer-tron@0.2.8-next.0
  - @domain/entity-account-name@0.5.1-next.0
  - @ledgerhq/device-core@0.11.26-next.0
  - @features/flow-contacts@0.18.3-next.0
  - @features/flow-pay-card@0.9.3-next.0
  - @features/flow-pay-card-details@0.12.1-next.0
  - @features/flow-pay-card-auth@0.14.1-next.0
  - @features/flow-pay-deposit@0.7.1
  - @features/flow-app-longer-password@0.1.6-next.0
  - @features/flow-app-password-removal@0.3.1-next.0
  - @features/flow-app-protection-prompt@0.2.1-next.0
  - @features/flow-app-unlock@0.2.4-next.0
  - @features/flow-device-onboarding-reconnect@0.2.1-next.0
  - @features/platform-wallet-sync@0.1.4-next.0
  - @domain/api-push-devices@0.3.2-next.0
  - @domain/api-card-management@0.10.1-next.0
  - @domain/api-currency-fiat@0.6.1-next.0
  - @domain/api-market-index-altcoin-season@0.5.1-next.0
  - @domain/api-market-index-fear-and-greed@0.5.1-next.0
  - @features/platform-card@0.10.2-next.0
  - @features/platform-aggregated-assets@0.7.3-next.0
  - @features/flow-app-availability@0.4.1-next.0
  - @devtools/shell@0.16.1-next.0
  - @features/flow-contacts-add-contact@0.10.4-next.0
  - @features/flow-contacts-delete-address@0.4.4-next.0
  - @features/flow-contacts-delete-contact@0.5.4-next.0
  - @features/flow-contacts-edit-address@0.8.2-next.0
  - @features/flow-contacts-edit-contact@0.9.4-next.0
  - @features/flow-analytics-consent@0.2.16-next.0
  - @features/platform-content-ab-tests@0.2.7-next.0
  - @domain/entity-contact@0.13.2-next.0
  - @features/flow-pay-card-widget@0.8.1-next.0
  - @features/flow-pay-card-transactions@0.8.1-next.0

## 4.30.0

### Minor Changes

- [#25050](https://github.com/LedgerHQ/ledger-live/pull/25050) [`703fd7f`](https://github.com/LedgerHQ/ledger-live/commit/703fd7f354ff61cbbbbefc25c29c58a6ba4c2c3c) Thanks [@deepyjr](https://github.com/deepyjr)! - Render the Receive, Hedera, Concordium and Ledger Sync QR codes with @shared/ui-qr-code and drop react-native-qrcode-svg

- [#23224](https://github.com/LedgerHQ/ledger-live/pull/23224) [`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede) Thanks [@cted-ledger](https://github.com/cted-ledger)! - give the zcash currencies their own zcash family: served by coin-zcash and the desktop zcash family module, and still presented to live apps as bitcoin-family currencies

- [#25044](https://github.com/LedgerHQ/ledger-live/pull/25044) [`995e475`](https://github.com/LedgerHQ/ledger-live/commit/995e475eea830a38203ee992bd3af55adaa1072d) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show reconnecting and reconnect-failed sheets over the unseeded setup screen when the device disconnects, keeping the current stage, from the new @features/flow-device-onboarding-reconnect package

- [#24986](https://github.com/LedgerHQ/ledger-live/pull/24986) [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show an info card and its bottom sheet on the unseeded setup screen, from the new @features/flow-device-onboarding-setup-info package

- [#25112](https://github.com/LedgerHQ/ledger-live/pull/25112) [`1212cce`](https://github.com/LedgerHQ/ledger-live/commit/1212ccec295fecbb8fd023f5a13ded5851b4d208) Thanks [@deepyjr](https://github.com/deepyjr)! - Cap the Asset and Account Detail back history at three pages so Back reaches the entry point

- [#24356](https://github.com/LedgerHQ/ledger-live/pull/24356) [`df9c91e`](https://github.com/LedgerHQ/ledger-live/commit/df9c91e1ebc62d11460f09ecd40b5e70eb81df20) Thanks [@LL782](https://github.com/LL782)! - Stop logging stored values and bulk account keys when a storage operation fails

- [#24874](https://github.com/LedgerHQ/ledger-live/pull/24874) [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Report how a verify-address intent ended as a Result, stop the remaining device requests and the running signer action of a cancelled verification, and give the Device Intent Executor wrappers the error screen the user closed

- [#25124](https://github.com/LedgerHQ/ledger-live/pull/25124) [`b29618e`](https://github.com/LedgerHQ/ledger-live/commit/b29618ecc1c1b2d6ebb36d172b920dc15a45851e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - On the unseeded setup screen, show no "Continue on your device" sheet during the Genuine Check, and fill only the finished steps of the stepper while still showing the current step number

- [#25142](https://github.com/LedgerHQ/ledger-live/pull/25142) [`b5d52ed`](https://github.com/LedgerHQ/ledger-live/commit/b5d52ed80a7438f946a1a62affb536e1176bbf42) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Offer the OS update in a Lumen sheet on the unseeded setup screen and ask "Skip this update?" when the user closes it or leaves the release notes without updating, then show "Your device is not up-to-date" in the stepper after a skip

- [#25127](https://github.com/LedgerHQ/ledger-live/pull/25127) [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify the receive address on the device with the Device Intent Executor, and show whether it matches once the user confirms on the device

- [#24864](https://github.com/LedgerHQ/ledger-live/pull/24864) [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `accountStatus` and `assetStatus` account data kinds: whether an account was ever used and the onboarding it needs before it receives or sends, and per asset the activation it needs before holding it. No source answers them yet

- [#24947](https://github.com/LedgerHQ/ledger-live/pull/24947) [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Agent Intent new badge from the agentIntent flag and track it

- [#24946](https://github.com/LedgerHQ/ledger-live/pull/24946) [`454a870`](https://github.com/LedgerHQ/ledger-live/commit/454a8704eb596edbebf413a1f46ed21d598c7490) Thanks [@deepyjr](https://github.com/deepyjr)! - Fix the mobile tab bar layout when the Agents tab is added

- [#24978](https://github.com/LedgerHQ/ledger-live/pull/24978) [`5cbc2d4`](https://github.com/LedgerHQ/ledger-live/commit/5cbc2d49f4559c49bb8f352866aab068dfb85f74) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): keep the amount quick actions fully visible above the keyboard on small screens

- [#25197](https://github.com/LedgerHQ/ledger-live/pull/25197) [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Baanx manage assets page (`/manage-assets`) from the Pay card Add asset button instead of `/dashboard/accounts/crypto`

- [#24835](https://github.com/LedgerHQ/ledger-live/pull/24835) [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an unknown Bluetooth device to the Bluetooth device list when a device intent connects to it

- [#24360](https://github.com/LedgerHQ/ledger-live/pull/24360) [`9771aa0`](https://github.com/LedgerHQ/ledger-live/commit/9771aa08b031d6855c4917a633ec49d3db69ab42) Thanks [@LL782](https://github.com/LL782)! - Do not block the mobile boot when 1 storage key cannot be read, and stop the boot without writes when accounts, wallet or trustchain cannot be read

- [#24358](https://github.com/LedgerHQ/ledger-live/pull/24358) [`aa65d9c`](https://github.com/LedgerHQ/ledger-live/commit/aa65d9cb9ec03bae96076f5af1923b83f1692ae6) Thanks [@LL782](https://github.com/LL782)! - Fix countervalues load so a missing value no longer puts later rates under the wrong pair

- [#24990](https://github.com/LedgerHQ/ledger-live/pull/24990) [`341a446`](https://github.com/LedgerHQ/ledger-live/commit/341a446d62443fdc4cc87920f87af0b90bc81bdb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open the new seeded device flow on "Access your wallet" when `deviceOnboarding.connectSeededDevice` is on

- [#25042](https://github.com/LedgerHQ/ledger-live/pull/25042) [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Enable the `currencyInjective` flag by default, so Injective stays available when remote config fails to load.

- [#25181](https://github.com/LedgerHQ/ledger-live/pull/25181) [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a close button, the asset and its network with its icon at the top of the new receive address screen

- [#25005](https://github.com/LedgerHQ/ledger-live/pull/25005) [`671a1c8`](https://github.com/LedgerHQ/ledger-live/commit/671a1c822ddbc4d86276cc58c6da54fc55ebb48e) Thanks [@qperrot](https://github.com/qperrot)! - Update @ledgerhq/coin-stellar to 12.2.3: validate a send against the spendable balance, show trustline changes with a zero value and split liquidity pool operations per reserve

- [#24742](https://github.com/LedgerHQ/ledger-live/pull/24742) [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.1, `@ledgerhq/live-currency-format` 0.17.1).

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#24710](https://github.com/LedgerHQ/ledger-live/pull/24710) [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Store CAL token categories and return them in Wallet API currency.list

- [#24786](https://github.com/LedgerHQ/ledger-live/pull/24786) [`99b6ac4`](https://github.com/LedgerHQ/ledger-live/commit/99b6ac42226db15f35b9b2ea26f8d54847741ad7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Show a placeholder for unreadable card amounts and keep crypto address sorting stable when a countervalue is missing

- [#24972](https://github.com/LedgerHQ/ledger-live/pull/24972) [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump color to v5, which ships its own types, and drop @types/color

- [#25229](https://github.com/LedgerHQ/ledger-live/pull/25229) [`eff3aca`](https://github.com/LedgerHQ/ledger-live/commit/eff3acafdcec54390329ec22df0c0a733d5e32ba) Thanks [@benruseau](https://github.com/benruseau)! - Keep the OS update navigation bars below the system status bar on mobile

- [#24933](https://github.com/LedgerHQ/ledger-live/pull/24933) [`0ca351c`](https://github.com/LedgerHQ/ledger-live/commit/0ca351cd87534645d48b7f6350ae77f0894263a6) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton offer in CC or a CAL token's unit only when both its instrument id and admin match, looking a CAL token up in CAL when its sub-account is missing, and label any other offer's amount "Unknown token", with its instrument id and admin in the details

- [#24357](https://github.com/LedgerHQ/ledger-live/pull/24357) [`3fd706e`](https://github.com/LedgerHQ/ledger-live/commit/3fd706e14be01b1343882c77813578ce2a61efb3) Thanks [@LL782](https://github.com/LL782)! - Flush pending storage writes when the app goes to the background

- [#24984](https://github.com/LedgerHQ/ledger-live/pull/24984) [`1965b3b`](https://github.com/LedgerHQ/ledger-live/commit/1965b3bf273684efccf61f389d5affe64a168900) Thanks [@kentoforik](https://github.com/kentoforik)! - Skip the Perps withdraw submit and the deposit swap tracking when transaction broadcast is disabled

- [#24905](https://github.com/LedgerHQ/ledger-live/pull/24905) [`7517a80`](https://github.com/LedgerHQ/ledger-live/commit/7517a800a3d4b2f813c4e155db69bcf417d64e40) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Engagement code and the dead SyncDesktop onboarding scene

- [#25063](https://github.com/LedgerHQ/ledger-live/pull/25063) [`1c9fff0`](https://github.com/LedgerHQ/ledger-live/commit/1c9fff0cf0d461add56e9349790373d5b582625a) Thanks [@semeano](https://github.com/semeano)! - Show the Send "Get {ticker}" CTA on insufficient funds only when Buy is available for the currency

- [#24915](https://github.com/LedgerHQ/ledger-live/pull/24915) [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2) Thanks [@tonykhaov](https://github.com/tonykhaov)! - End an unseeded device restore on the success karaoke, and show the karaoke glow in light mode

- [#25250](https://github.com/LedgerHQ/ledger-live/pull/25250) [`145a11e`](https://github.com/LedgerHQ/ledger-live/commit/145a11ea1ac312ffbacb5af186e0cb29b7394f27) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pin the device intent executor sheet header and stop its content from bouncing

- [#24904](https://github.com/LedgerHQ/ledger-live/pull/24904) [`c6deea6`](https://github.com/LedgerHQ/ledger-live/commit/c6deea63c07bcde78d315bcbdabb73fec24bd09c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Swap, Earn, Card, Borrow, Perps and Wallet API exchange code

- [#25171](https://github.com/LedgerHQ/ledger-live/pull/25171) [`3e494cc`](https://github.com/LedgerHQ/ledger-live/commit/3e494ccccba4eff4acf1bafdf40b405aa48cccf3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Keep the parent account when receiving from a token account page, so the receive screen finds the token account

- [#24953](https://github.com/LedgerHQ/ledger-live/pull/24953) [`4f58ecb`](https://github.com/LedgerHQ/ledger-live/commit/4f58ecb0b7ccff4059975de8be53c8d1d0ffa184) Thanks [@henri-ly](https://github.com/henri-ly)! - Block sends of tokens that CAL tags `non_transferable`, instead of a hardcoded list

- [#24865](https://github.com/LedgerHQ/ledger-live/pull/24865) [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make the `coin_module_call` tiers remotely configurable: a new `methodTiers` param of the `coinObservability` flag moves a coin-module method to the `transaction`, `preparation`, `sync` or `off` tier without a release. `craftTransactionData` moves to the `preparation` tier, since the bridge calls it on every edit of a transaction, and each `coin_module_call` now carries its `tier`. `shouldTransmitCoinModuleCall` is removed: `createCoinModuleCallTransmitter` holds the whole policy.

- [#24782](https://github.com/LedgerHQ/ledger-live/pull/24782) [`a2a5926`](https://github.com/LedgerHQ/ledger-live/commit/a2a5926407deefc147511c80e786ec5298bd0f1c) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Remove the redundant memo field from Cosmos transactions and keep memoType and memoValue

- [#24692](https://github.com/LedgerHQ/ledger-live/pull/24692) [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f) Thanks [@benruseau](https://github.com/benruseau)! - Mobile runs the OS update through `@features/flow-device-os-update` and `@features/platform-device-os-update`. `live-dmk-shared` no longer exports the os-update API and `live-common` drops `os-update/*`.

- [#25020](https://github.com/LedgerHQ/ledger-live/pull/25020) [`cba4e59`](https://github.com/LedgerHQ/ledger-live/commit/cba4e590cd5adbcc11d4cdb809642ad223ac561a) Thanks [@LL782](https://github.com/LL782)! - Read and write the discover record through 1 useDiscoverDB hook in each app

- [#25062](https://github.com/LedgerHQ/ledger-live/pull/25062) [`a26b51a`](https://github.com/LedgerHQ/ledger-live/commit/a26b51afa612776d4b97dcc3b51ede83ec2e6599) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - XRP: add a Manage button on the account screen, shown when the account holds tokens and token standards are enabled, that opens Manage assets, a list of the account's tokens with their transfer fee, locked reserve, limit and rippling

- [#24588](https://github.com/LedgerHQ/ledger-live/pull/24588) [`4fed7cc`](https://github.com/LedgerHQ/ledger-live/commit/4fed7cc1327b5acf32c76b7d43f4509bfce46a9b) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Open the Earn stake-account deeplink once, instead of again after each account update

- [#25086](https://github.com/LedgerHQ/ledger-live/pull/25086) [`0b3bf6b`](https://github.com/LedgerHQ/ledger-live/commit/0b3bf6b17426b5b60e3cbbc9dbca4e2207673c74) Thanks [@deepyjr](https://github.com/deepyjr)! - Export the transaction history as CSV on mobile from the History options menu, behind the lwmHistoryCsvExport flag

- [#25139](https://github.com/LedgerHQ/ledger-live/pull/25139) [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42) Thanks [@LL782](https://github.com/LL782)! - Keep the OFAC blocked screen when a refetch of the check fails after a 451

- [#24901](https://github.com/LedgerHQ/ledger-live/pull/24901) [`ec37034`](https://github.com/LedgerHQ/ledger-live/commit/ec370344705f2be7985729e901879d96138d6e47) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the device action and device intent executor files

- [#24876](https://github.com/LedgerHQ/ledger-live/pull/24876) [`be898a8`](https://github.com/LedgerHQ/ledger-live/commit/be898a8294922579bfe79fddcd5fd4f672956387) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the ConnectKnownOrNewDevice component, the device section of My Wallet: it runs the device list, pauses discovery, saves the connected devices, and shows the Add mode and the error sheets

- [#24881](https://github.com/LedgerHQ/ledger-live/pull/24881) [`11222b1`](https://github.com/LedgerHQ/ledger-live/commit/11222b124182d66d435afb14be6126670643f42b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the Connect Known Or New Device debug screen, which runs the device list component and logs its callback calls

- [#24880](https://github.com/LedgerHQ/ledger-live/pull/24880) [`b785fba`](https://github.com/LedgerHQ/ledger-live/commit/b785fba87b7e5be0122757c44264ba8363ed6581) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the device list of ConnectKnownOrNewDevice as in My Wallet: packshots, status tags, the Disconnect and Remove sheet, the empty state, Show all, and the waiting and connecting sheets

- [#24737](https://github.com/LedgerHQ/ledger-live/pull/24737) [`c594993`](https://github.com/LedgerHQ/ledger-live/commit/c594993da914242b29c7b0caead5cab5b1e5ce09) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Start the large screen upsell cooldown from the latest device setup so the modal no longer opens right after onboarding

- [#24948](https://github.com/LedgerHQ/ledger-live/pull/24948) [`e4a18ca`](https://github.com/LedgerHQ/ledger-live/commit/e4a18ca24913b1aeca07db3148f5ba9e4e073c22) Thanks [@KVNLS](https://github.com/KVNLS)! - Parse only the active language's translations at startup instead of all 12 catalogs

- [#25099](https://github.com/LedgerHQ/ledger-live/pull/25099) [`48d9ad6`](https://github.com/LedgerHQ/ledger-live/commit/48d9ad6f16c3c87eb9d72f58df159d40886fdce8) Thanks [@ysitbon](https://github.com/ysitbon)! - Open the Ledger Sync activation, manage instances and manage key drawers on the Lumen bottom sheet when the Ledger Sync device intents are on, so the device step answers the first tap on Android. The QR code instructions scroll in the sheet, and the "show QR code" tab shows more of its instructions while keeping the sheet height of the "scan" tab

- [#24882](https://github.com/LedgerHQ/ledger-live/pull/24882) [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the Ledger Sync result of an add or remove member run when the device disconnects after the user approved it, unless Ledger Sync was reset in between. Each app orders late results with its own result order, passed in every add and remove member input. Ledger Wallet Desktop tracks the activation when the result arrives, so a late activation is tracked too.

- [#24799](https://github.com/LedgerHQ/ledger-live/pull/24799) [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update @ledgerhq/coin-evm, handle EVM operations with no nonce, and stop including in a native send's amount a fee another account paid, such as a zkSync paymaster

- [#25220](https://github.com/LedgerHQ/ledger-live/pull/25220) [`06767f4`](https://github.com/LedgerHQ/ledger-live/commit/06767f4442ab4cd0c1d074dbdf1a16625938a420) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Run the post onboarding and Recover upsell redirect of My Wallet next to the device content of the My Ledger section, not inside its SelectDevice2 part

- [#24846](https://github.com/LedgerHQ/ledger-live/pull/24846) [`5030038`](https://github.com/LedgerHQ/ledger-live/commit/50300388e60a2afd79f14935309bf44d07de0afa) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit execution between desktop and mobile

- [#24860](https://github.com/LedgerHQ/ledger-live/pull/24860) [`c8b2a04`](https://github.com/LedgerHQ/ledger-live/commit/c8b2a04b0cf138801a9ccea3934c6bdc3f8b0406) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit review details and success params between desktop and mobile

- [#25173](https://github.com/LedgerHQ/ledger-live/pull/25173) [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Name the asset received and its network on the new receive address screen

- [#25208](https://github.com/LedgerHQ/ledger-live/pull/25208) [`e8077a0`](https://github.com/LedgerHQ/ledger-live/commit/e8077a07bb201f682fbdfe7e98504515eebc795a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the top glow on the Ledger Sync offer, synchronizing and success screens of the device onboarding

- [#24994](https://github.com/LedgerHQ/ledger-live/pull/24994) [`5966fd8`](https://github.com/LedgerHQ/ledger-live/commit/5966fd82d7c8740b8c807017d8f4141dc7ce8f33) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open the onboarding device list straight away on "I don't see my device"; back returns to the device search

- [#24945](https://github.com/LedgerHQ/ledger-live/pull/24945) [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive list and deeplink sections to the receive DevTools tool: the bindings list each account and token from the account model, and the apps open receive through their current receive openers

- [#25233](https://github.com/LedgerHQ/ledger-live/pull/25233) [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64) Thanks [@benruseau](https://github.com/benruseau)! - Fix OS update recovery: close an open app, stop unexplained retry loops, fix the error sheet crash

- [#24861](https://github.com/LedgerHQ/ledger-live/pull/24861) [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7) Thanks [@henri-ly](https://github.com/henri-ly)! - Check a Solana transaction's blockhash before simulating it and report an expired one as `SolanaTxBlockhashExpired`, shown as is in the send flows with wording that asks the user to try again. Durable-nonce transactions skip the check, and a simulation that cannot find the blockhash runs once more after 500 ms

- [#25084](https://github.com/LedgerHQ/ledger-live/pull/25084) [`153b1ac`](https://github.com/LedgerHQ/ledger-live/commit/153b1ac595e3cc34db927bf43850f8b4e2b48f1a) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Skip Braze content-card updates that would publish unchanged cards

- [#24835](https://github.com/LedgerHQ/ledger-live/pull/24835) [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Save the last use time of each known device when the app saves a connection to it

- [#24979](https://github.com/LedgerHQ/ledger-live/pull/24979) [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep the checks screen and ask to power the device back on when it switches off during device onboarding

- [#25156](https://github.com/LedgerHQ/ledger-live/pull/25156) [`518d37d`](https://github.com/LedgerHQ/ledger-live/commit/518d37d52e91b2825c89cf7656a5140a0b87f135) Thanks [@benruseau](https://github.com/benruseau)! - Use the new OS update flow in the early security check of a device that is not onboarded, when ldmkOsUpdates is on

- [#25136](https://github.com/LedgerHQ/ledger-live/pull/25136) [`915ff18`](https://github.com/LedgerHQ/ledger-live/commit/915ff18f05bdd1b267d98a3e3793330e2d99cab1) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Read the Celo fee asset from coin-evm: fees in their token's units, a FEES operation for a fee paid in a token, and operation details in that token. `getCeloTransactionFeeCurrency` is deprecated

- [#24885](https://github.com/LedgerHQ/ledger-live/pull/24885) [`f6b0bd4`](https://github.com/LedgerHQ/ledger-live/commit/f6b0bd4699b8e8dad4865b0ee6cfbcd60177ed7c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Send, Canton, Aleo, EVM delegation and Web3 Hub code

- [#25145](https://github.com/LedgerHQ/ledger-live/pull/25145) [`71584ea`](https://github.com/LedgerHQ/ledger-live/commit/71584eaaf26af5cd466f660b7776967cad8e8d73) Thanks [@amaslakov](https://github.com/amaslakov)! - Fix Canton operation details showing internal fields and an undefined memo

- [#24884](https://github.com/LedgerHQ/ledger-live/pull/24884) [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the React exports of live-dmk-shared to a `@ledgerhq/live-dmk-shared/react` entry point so the root entry imports no React

- [#24843](https://github.com/LedgerHQ/ledger-live/pull/24843) [`7dcd783`](https://github.com/LedgerHQ/ledger-live/commit/7dcd783f05b13b8433250c6a9aa48dec6d63ef8e) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: bump coin-xrp to 13.8.0, offer Max when sending a token, show the issuer fee and Receive/Buy for an unactivated account on the review step, add new error messages, list a token settings edit on the XRP account only

- [#25265](https://github.com/LedgerHQ/ledger-live/pull/25265) [`2d249fd`](https://github.com/LedgerHQ/ledger-live/commit/2d249fdeb4732cb146617e960ff9c9ce0488d5f3) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Fix the My Ledger crash after a bootloader repair

- [#24632](https://github.com/LedgerHQ/ledger-live/pull/24632) [`0d2408b`](https://github.com/LedgerHQ/ledger-live/commit/0d2408b512c57c64a1060088181c1eb22205f1c9) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Sign raw Sui transactions through Wallet API

- [#25104](https://github.com/LedgerHQ/ledger-live/pull/25104) [`abecf1a`](https://github.com/LedgerHQ/ledger-live/commit/abecf1a8fa14910523e425b3be642a291445a1e3) Thanks [@benruseau](https://github.com/benruseau)! - Show the "Update on your computer" sheet instead of hiding the OS update when its transport is not supported (LIVE-41614)

- [#25026](https://github.com/LedgerHQ/ledger-live/pull/25026) [`4060186`](https://github.com/LedgerHQ/ledger-live/commit/40601866b3d1903e03be990373f9152ac3418223) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Start the countervalues sync once the OFAC check has settled, so its first response no longer slows the launch gate

- [#25087](https://github.com/LedgerHQ/ledger-live/pull/25087) [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep the pairing and checks screens up for a locked or updating device, ask to power on after 20 seconds then offer to try again, and reconnect only to the updated device after an OS update

- [#24254](https://github.com/LedgerHQ/ledger-live/pull/24254) [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b) Thanks [@qperrot](https://github.com/qperrot)! - Disable speed up and cancel (RBF) on transactions broadcast by a sell flow

- [#25113](https://github.com/LedgerHQ/ledger-live/pull/25113) [`c8bb117`](https://github.com/LedgerHQ/ledger-live/commit/c8bb117cd3ec24ebb8040dfa52a1ca171abe28da) Thanks [@deepyjr](https://github.com/deepyjr)! - Fix the Ledger Sync deeplink opening the activation screen when Ledger Sync is already on

- [#25054](https://github.com/LedgerHQ/ledger-live/pull/25054) [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make `DEFAULT_METHOD_TIERS` a whitelist of the observed coin-module methods: a method it does not list is `off` unless the `coinObservability` flag gives it a tier, and live-common no longer checks at compile time that it names every method of the contract, so a coin-module-framework release that adds a method no longer breaks the build.

- [#25175](https://github.com/LedgerHQ/ledger-live/pull/25175) [`832b6fd`](https://github.com/LedgerHQ/ledger-live/commit/832b6fd06c64a879c95b4baccc6dd8b111e3f4ac) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Show not enough balance for a Sui token amount above its balance, and compute token send max from the token balance

- [#24862](https://github.com/LedgerHQ/ledger-live/pull/24862) [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: opt-out mode for removing a token, its pending row and device fields, a token missing from the balance drops its account, and the opt-out error messages

- [#25133](https://github.com/LedgerHQ/ledger-live/pull/25133) [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Lay out the zones of the new receive address screen

- [#25039](https://github.com/LedgerHQ/ledger-live/pull/25039) [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70) Thanks [@sarneijim](https://github.com/sarneijim)! - Pitch Ledger Recover after an unseeded new seed and offer Ledger Sync before the unseeded success karaoke

- [#25219](https://github.com/LedgerHQ/ledger-live/pull/25219) [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303) Thanks [@sarneijim](https://github.com/sarneijim)! - Show a Wallet screen before restoring with Recover and pause seed polling while the Live App is open

- [#24647](https://github.com/LedgerHQ/ledger-live/pull/24647) [`af01e1d`](https://github.com/LedgerHQ/ledger-live/commit/af01e1d6d4b930c8ad6887e93201d38d4f434940) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.93.0

  - Updated `oxlint` to `1.93.0`

- [#24935](https://github.com/LedgerHQ/ledger-live/pull/24935) [`912521e`](https://github.com/LedgerHQ/ledger-live/commit/912521eb3f46e4b7092750618786d88992875d65) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update jest monorepo to v30.5.1

- [#24936](https://github.com/LedgerHQ/ledger-live/pull/24936) [`92190a5`](https://github.com/LedgerHQ/ledger-live/commit/92190a5c957c3a9336cc58bb35a7cf55210a7853) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update nx monorepo to v24.0.6

  - Updated `nx` to `24.0.6`

- [#24938](https://github.com/LedgerHQ/ledger-live/pull/24938) [`a93c5f7`](https://github.com/LedgerHQ/ledger-live/commit/a93c5f71a19f2459309af5ed67538501bda6f39a) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.2`
  - Updated `@rsdoctor/core` to `2.0.3`
  - Updated `@rslib/core` to `1.0.7`
  - Updated `@rspack/cli` to `2.3.2`
  - Updated `@rspack/core` to `2.3.2`
  - Updated `@rspack/plugin-react-refresh` to `2.0.3`

- [#24987](https://github.com/LedgerHQ/ledger-live/pull/24987) [`2959603`](https://github.com/LedgerHQ/ledger-live/commit/29596039c7129ac7a5dd216e1f1c172936bed43b) Thanks [@KVNLS](https://github.com/KVNLS)! - Restore account balance history from its saved cache and compute only the periods since it was saved, also when the history is shown before the account syncs

- [#24819](https://github.com/LedgerHQ/ledger-live/pull/24819) [`24d4a2b`](https://github.com/LedgerHQ/ledger-live/commit/24d4a2b525d71348b0b33fc031674bbec7787e9c) Thanks [@deepyjr](https://github.com/deepyjr)! - Make the biometrics type wording keys verifiable by the i18n key check, and resolve the biometrics type label with one `useBiometricsTypeLabel` hook from `@features/platform-app-lock/native`. `@features/platform-app-lock` no longer exports `biometricsTypeKey`.

- [#25107](https://github.com/LedgerHQ/ledger-live/pull/25107) [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: delete a token from Manage assets on mobile

- [#25108](https://github.com/LedgerHQ/ledger-live/pull/25108) [`fa0438d`](https://github.com/LedgerHQ/ledger-live/commit/fa0438d5bbad6e77164b5ab10ce2b878205b8b27) Thanks [@semeano](https://github.com/semeano)! - Show a single network fee option in Send when every estimated fee preset costs the same

- [#25061](https://github.com/LedgerHQ/ledger-live/pull/25061) [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Route the receive entry points through one rule that opens the new receive screen behind the newReceiveFlow flag; onboarding keeps the legacy receive screen

- [#25006](https://github.com/LedgerHQ/ledger-live/pull/25006) [`468c163`](https://github.com/LedgerHQ/ledger-live/commit/468c1639848e67c678da04ee99e0b75d5e5a42c3) Thanks [@deepyjr](https://github.com/deepyjr)! - chore(lumen): bump ui-rnative to 0.1.74 and design-core to 0.1.35 (LIVE-41583)

  The Lumen TabBar gains a `density` prop and a fixed height that grows with the system font scale, size-32 `Spot` icons grow from 12 to 16 px, size-32 `DotSymbol` corners from 10 to 12 and decorative `ProgressBar` fills use the new `decorativeStrong*` tokens. design-core 0.1.35 only adds the `background-decorative-strong-*` tokens.

- [#24808](https://github.com/LedgerHQ/ledger-live/pull/24808) [`5e4f9c9`](https://github.com/LedgerHQ/ledger-live/commit/5e4f9c9e446cd6a4af98039c65c3468947cf97b7) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the animated GPU glow (`@shared/ui-glow`) to the karaoke: it moves to the bottom when the action shows, or once the final screen is read

- [#25095](https://github.com/LedgerHQ/ledger-live/pull/25095) [`7566bdf`](https://github.com/LedgerHQ/ledger-live/commit/7566bdfec2a8433895e7c254ffefb5900516d836) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the GPU glow at once when it first appears, and show the karaoke bottom glow on every device setup stepper screen

- [#25192](https://github.com/LedgerHQ/ledger-live/pull/25192) [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the address shown on the new receive address screen, with the Zcash choice between its public and private addresses

- [#25209](https://github.com/LedgerHQ/ledger-live/pull/25209) [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the animated QR card and the address on the new receive address screen, and the Zcash choice between public and private addresses

- [#24883](https://github.com/LedgerHQ/ledger-live/pull/24883) [`bb23f63`](https://github.com/LedgerHQ/ledger-live/commit/bb23f63969464f78d1e736b4d9d95881e7016e73) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Keep the app on screen at launch when a failed OFAC check is sent again

- [#25160](https://github.com/LedgerHQ/ledger-live/pull/25160) [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the new receive screen data from the account model, and tell Tron's inactive account from its account status

- [#24943](https://github.com/LedgerHQ/ledger-live/pull/24943) [`8ba8585`](https://github.com/LedgerHQ/ledger-live/commit/8ba8585e6adff79d164f930e868e1373fb1ed0c7) Thanks [@sarneijim](https://github.com/sarneijim)! - Track a container impression when the notification list is mostly on screen

- [#24952](https://github.com/LedgerHQ/ledger-live/pull/24952) [`6078fe6`](https://github.com/LedgerHQ/ledger-live/commit/6078fe6dd0352e0e5faedb3973db6c3812fb775f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Wait for the Perps withdraw to show in the HyperCore balance, and refresh it when the withdraw form opens

- [#25222](https://github.com/LedgerHQ/ledger-live/pull/25222) [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a skeleton on the new receive address screen while the address loads, and an error with Retry when it cannot be read

- [#24906](https://github.com/LedgerHQ/ledger-live/pull/24906) [`c427db0`](https://github.com/LedgerHQ/ledger-live/commit/c427db084cc4bb1ae3e569fcda564d89555c1bb6) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Wallet XP mobile code: barrel re-exports, reducer selectors, analytics enum members and constants

- [#24903](https://github.com/LedgerHQ/ledger-live/pull/24903) [`e03eb3f`](https://github.com/LedgerHQ/ledger-live/commit/e03eb3f25e8fd4eb3e5d17af6907fbf8a5174e76) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused navigation exports and route names from the apps

- [#24639](https://github.com/LedgerHQ/ledger-live/pull/24639) [`a36827d`](https://github.com/LedgerHQ/ledger-live/commit/a36827d7be2d435960eb1689e9ffda6a5736d6b0) Thanks [@ishaba](https://github.com/ishaba)! - Tronify: say the energy delivery may take up to 2 minutes, and link to the provider terms without a source flag

- [#24306](https://github.com/LedgerHQ/ledger-live/pull/24306) [`d495b95`](https://github.com/LedgerHQ/ledger-live/commit/d495b95cb093f72d513e4a2d203984b6df60d1be) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show one setup screen while an unseeded device runs its checks and seed setup

- [#24940](https://github.com/LedgerHQ/ledger-live/pull/24940) [`3cd826e`](https://github.com/LedgerHQ/ledger-live/commit/3cd826e45ed303ae0d6bb3990bfcf994ca9c4701) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(contact): Hide My addresses from the Send recipient contact list when it has no address on the account network

- [#24962](https://github.com/LedgerHQ/ledger-live/pull/24962) [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Rename the XRP currency to XRPL, after its network like other currencies, so default XRP accounts are named "XRPL 1"

- [#24967](https://github.com/LedgerHQ/ledger-live/pull/24967) [`b004476`](https://github.com/LedgerHQ/ledger-live/commit/b0044764e765d48ff2edabb567a6e71dbd820276) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRPL token issues found in manual testing:

  - XRPL history skips operations newer than the synced ledger, which narrows the gap with the balance
  - Add token: missing XRP shows on the review with a Receive action, instead of as a trust limit error
  - Add token: the review waits for the issuer fee, and says when it can't be fetched with a Try again action
  - Add token: trust limit errors show their description, such as "Use Max to set the highest limit."
  - Add, edit and remove token: the success screen says the request was sent and applies once the network confirms it
  - Send: the issuer fee row shows a placeholder while the fee is computed
  - Send: token refusals have short titles, such as "Token is frozen"
  - Send: a frozen or unauthorized token blocks the recipient step instead of asking the recipient to add the token
  - Receive and empty token accounts name the account's token types (IOU, MPT)
  - Token add, edit and remove rows in history show the token issuer instead of the token code

- [#24855](https://github.com/LedgerHQ/ledger-live/pull/24855) [`a650f44`](https://github.com/LedgerHQ/ledger-live/commit/a650f4490c10c997ea31debe198ab6988a78d1e5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: rippling switch on a trust line and Max switch for the trust limit

- [#24888](https://github.com/LedgerHQ/ledger-live/pull/24888) [`0a659c3`](https://github.com/LedgerHQ/ledger-live/commit/0a659c3a71c902aaf951d76cfd9362f939711487) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP token send: issuer fee row on the send flow's amount step

  Send flow: address warnings that have a support article show a Learn more link, such as the XRP warning when sending a token to its issuer

  XRP recipient errors and warnings: a short title and a description, so the address banners no longer cut them

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`081c422`](https://github.com/LedgerHQ/ledger-live/commit/081c422494180f04d0fbaf9de4d59370d7927863), [`995e475`](https://github.com/LedgerHQ/ledger-live/commit/995e475eea830a38203ee992bd3af55adaa1072d), [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc), [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6), [`a869e8b`](https://github.com/LedgerHQ/ledger-live/commit/a869e8b37d098ba06c01d36516ad7a6abb9aa0a5), [`b5d52ed`](https://github.com/LedgerHQ/ledger-live/commit/b5d52ed80a7438f946a1a62affb536e1176bbf42), [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673), [`15c9095`](https://github.com/LedgerHQ/ledger-live/commit/15c9095eb614c8bda7b5c47f18031667b3047a4a), [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3), [`57fb0bf`](https://github.com/LedgerHQ/ledger-live/commit/57fb0bfb2bbae6f63434c7a5c023244d4d372304), [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41), [`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced), [`99b84d2`](https://github.com/LedgerHQ/ledger-live/commit/99b84d26e7fe249a2d322d54472790afffaa4807), [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294), [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707), [`6ad80e8`](https://github.com/LedgerHQ/ledger-live/commit/6ad80e84789de8da5726d52fc27335655a62c2aa), [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39), [`e3d0630`](https://github.com/LedgerHQ/ledger-live/commit/e3d063017d281be326dbca1a4504ee559a9e9f22), [`f82d808`](https://github.com/LedgerHQ/ledger-live/commit/f82d8080480437ccb351d111cabb1e3ee110d63b), [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7), [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c), [`28984f6`](https://github.com/LedgerHQ/ledger-live/commit/28984f653f0a7e549352e89feea59a634365c62a), [`2e761cc`](https://github.com/LedgerHQ/ledger-live/commit/2e761ccb7416b0ba60b5f325c8237761e75a9b8d), [`4060186`](https://github.com/LedgerHQ/ledger-live/commit/40601866b3d1903e03be990373f9152ac3418223), [`eff3aca`](https://github.com/LedgerHQ/ledger-live/commit/eff3acafdcec54390329ec22df0c0a733d5e32ba), [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2), [`8d983e8`](https://github.com/LedgerHQ/ledger-live/commit/8d983e84c8762207b4af82ef8d877986061d8282), [`40352f0`](https://github.com/LedgerHQ/ledger-live/commit/40352f0168431eb69c44832e80e07e5660bd090f), [`b138196`](https://github.com/LedgerHQ/ledger-live/commit/b138196145d8581a78bfb721151d3eee1d37e071), [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7), [`301aafa`](https://github.com/LedgerHQ/ledger-live/commit/301aafac69656abedfccbf8acbd4634d9eb6f9bb), [`b770536`](https://github.com/LedgerHQ/ledger-live/commit/b77053689b942642434c55e0de68fc987cbb661c), [`21ae1aa`](https://github.com/LedgerHQ/ledger-live/commit/21ae1aac42f7243a7c6461265838f6f7753faf3c), [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f), [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2), [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7), [`a1f1062`](https://github.com/LedgerHQ/ledger-live/commit/a1f1062c50e1093d09dc5c20bd7bd9b2678f8b37), [`dc0e3ad`](https://github.com/LedgerHQ/ledger-live/commit/dc0e3ad24843961f7f71772b288c2dba473e93b0), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`36284d6`](https://github.com/LedgerHQ/ledger-live/commit/36284d633c1961face1500f58fa2fc271cfb8ab5), [`0b3bf6b`](https://github.com/LedgerHQ/ledger-live/commit/0b3bf6b17426b5b60e3cbbc9dbca4e2207673c74), [`291cc2d`](https://github.com/LedgerHQ/ledger-live/commit/291cc2d4bcc47fb69bcc8c7cd62fb6332a68ba4c), [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42), [`74c967e`](https://github.com/LedgerHQ/ledger-live/commit/74c967eb7dda848648df0db683910140b5d6e906), [`3d9e16e`](https://github.com/LedgerHQ/ledger-live/commit/3d9e16e2de416fabd1a06e74dfc1235e4cb5c48d), [`cbb1cc6`](https://github.com/LedgerHQ/ledger-live/commit/cbb1cc65fb0ac744eac9fd46eee90f3fd87595fd), [`114ab5f`](https://github.com/LedgerHQ/ledger-live/commit/114ab5f12a49550b01305bd131db441c472b230c), [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e), [`d5ff357`](https://github.com/LedgerHQ/ledger-live/commit/d5ff357b5df4d890cd22574d1cabd96168d0aa84), [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3), [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434), [`2267444`](https://github.com/LedgerHQ/ledger-live/commit/226744400780b00d6468f890d06a821440fb5608), [`4ef9ecd`](https://github.com/LedgerHQ/ledger-live/commit/4ef9ecde87b79d3667170d74e69443203f4b2280), [`c98e265`](https://github.com/LedgerHQ/ledger-live/commit/c98e2659c3236ec7c4664ea28393cfb1eab0e8b0), [`9300f96`](https://github.com/LedgerHQ/ledger-live/commit/9300f9670ca7e76be132ea6fffc24c04c0f0b3ea), [`d27f68a`](https://github.com/LedgerHQ/ledger-live/commit/d27f68ac780099cbd47e533709ebef83f9345d89), [`9f6f480`](https://github.com/LedgerHQ/ledger-live/commit/9f6f48031fad77047e3a6377838816229ba4da5b), [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6), [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516), [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64), [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7), [`8e67516`](https://github.com/LedgerHQ/ledger-live/commit/8e675166ba8dc7eefef71933a27f3e844e5dabc5), [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed), [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499), [`cdf122f`](https://github.com/LedgerHQ/ledger-live/commit/cdf122fb665e1738355d95cf93d75f3c759a8816), [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da), [`abecf1a`](https://github.com/LedgerHQ/ledger-live/commit/abecf1a8fa14910523e425b3be642a291445a1e3), [`4878776`](https://github.com/LedgerHQ/ledger-live/commit/4878776b5f223d14a0604862b892361a1af88ca5), [`4ea6c56`](https://github.com/LedgerHQ/ledger-live/commit/4ea6c566069a55a0345df95add6dc62e37a30b01), [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5), [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b), [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559), [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b), [`e516034`](https://github.com/LedgerHQ/ledger-live/commit/e5160345b50c0dc9e7c490da72d641c631d2ef7f), [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4), [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9), [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70), [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303), [`2959603`](https://github.com/LedgerHQ/ledger-live/commit/29596039c7129ac7a5dd216e1f1c172936bed43b), [`2cdf737`](https://github.com/LedgerHQ/ledger-live/commit/2cdf737ce9d268e248253d1f98bd614c0e30da3f), [`d77070a`](https://github.com/LedgerHQ/ledger-live/commit/d77070a51ec5e8c3cbb9457044991917b3b33a94), [`24d4a2b`](https://github.com/LedgerHQ/ledger-live/commit/24d4a2b525d71348b0b33fc031674bbec7787e9c), [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815), [`3ee9499`](https://github.com/LedgerHQ/ledger-live/commit/3ee9499c13c4c9f0fa02c396736d8b953c662703), [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da), [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e), [`5e4f9c9`](https://github.com/LedgerHQ/ledger-live/commit/5e4f9c9e446cd6a4af98039c65c3468947cf97b7), [`7566bdf`](https://github.com/LedgerHQ/ledger-live/commit/7566bdfec2a8433895e7c254ffefb5900516d836), [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb), [`c6cc201`](https://github.com/LedgerHQ/ledger-live/commit/c6cc2011f7a2ccc1ac3afd9d3c62195a0fafcedc), [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc), [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea), [`bb23f63`](https://github.com/LedgerHQ/ledger-live/commit/bb23f63969464f78d1e736b4d9d95881e7016e73), [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550), [`aeab021`](https://github.com/LedgerHQ/ledger-live/commit/aeab021a770f44f773a482aef4e84d59f1f8ce74), [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a), [`2e6c630`](https://github.com/LedgerHQ/ledger-live/commit/2e6c630470a92067b3f4e653787b755c21fb433b), [`7fffee2`](https://github.com/LedgerHQ/ledger-live/commit/7fffee2e21d1a9b056d026bd2ff50431a1b2793a), [`79da9a3`](https://github.com/LedgerHQ/ledger-live/commit/79da9a3dd691d66e3d10e63307839964ed740805), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43), [`b004476`](https://github.com/LedgerHQ/ledger-live/commit/b0044764e765d48ff2edabb567a6e71dbd820276)]:
  - @ledgerhq/live-wallet@1.3.0
  - @domain/entity-currency-crypto@0.20.0
  - @ledgerhq/types-live@6.133.0
  - @ledgerhq/ledger-wallet-framework@3.13.0
  - @features/flow-device-onboarding-reconnect@0.2.0
  - @features/platform-device-onboarding@0.7.0
  - @features/flow-device-onboarding-setup-info@0.2.0
  - @features/platform-intent-verify-address@0.5.0
  - @features/flow-device-onboarding-update-offer@0.2.0
  - @features/flow-receive@0.3.0
  - @features/flow-account-detail-hero@0.5.0
  - @domain/entity-account-status@0.1.0
  - @shared/feature-flags@0.32.0
  - @features/flow-agent-intent-entry-points@0.3.0
  - @ledgerhq/coin-canton@3.0.0
  - @features/flow-pay-card-auth@0.14.0
  - @features/flow-pay-card-transactions@0.8.0
  - @domain/api-card-management@0.10.0
  - @shared/ui-animated-qr-code@0.2.0
  - @ledgerhq/coin-bitcoin@1.4.0
  - @ledgerhq/coin-casper@3.9.0
  - @ledgerhq/coin-concordium@1.9.0
  - @ledgerhq/coin-filecoin@3.0.0
  - @ledgerhq/coin-multiversx@1.7.0
  - @ledgerhq/coin-stacks@0.38.0
  - @domain/entity-currency-token@0.6.0
  - @domain/api-currency-token@0.9.0
  - @ledgerhq/native-ui@0.70.0
  - @features/flow-pay-card-details@0.12.0
  - @features/flow-app-availability@0.4.0
  - @features/flow-device-os-update@0.3.0
  - @shared/ui-glow@0.2.0
  - @shared/ui-karaoke@0.3.0
  - @features/platform-coin-observability@0.3.0
  - @features/platform-account-source-coin-module@0.4.0
  - @features/platform-market-countervalues@0.6.0
  - @domain/entity-market-countervalues@0.6.0
  - @features/flow-device-mock-server@0.2.0
  - @domain/entity-device-os-update@0.3.0
  - @ledgerhq/live-dmk-shared@0.41.0
  - @devtools/bindings@0.17.0
  - @features/flow-history-export@0.2.0
  - @devtools/shell@0.16.0
  - @features/flow-contacts-add-address@0.11.0
  - @features/flow-pay-contact@0.10.0
  - @features/platform-device-intent@5.6.0
  - @shared/analytics@0.5.0
  - @ledgerhq/live-dmk-mobile@0.36.0
  - @features/platform-intent-wallet-sync@0.4.0
  - @shared/live-config-overrides@0.3.0
  - @features/flow-predictions@0.4.0
  - @domain/entity-account-name@0.5.0
  - @domain/entity-starred-account@0.2.0
  - @features/flow-pay-card-widget@0.8.0
  - @features/flow-pay-balance@0.11.0
  - @features/platform-device-os-update@0.3.0
  - @ledgerhq/transaction-observability@0.7.0
  - @features/platform-app-lock@0.9.0
  - @features/flow-app-protection-prompt@0.2.0
  - @features/flow-app-password-removal@0.3.0
  - @features/flow-pay-feature-tour@0.11.0
  - @features/flow-pay-bank-transfer@0.6.0
  - @features/flow-account-detail-delegations@0.4.0
  - @ledgerhq/live-send@0.2.2
  - @domain/api-aggregated-assets@0.7.2
  - @domain/api-market-countervalues@0.4.1
  - @domain/entity-currency@0.5.1
  - @features/flow-account-analytics@0.3.1
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.3.3
  - @features/flow-contacts-detail@0.5.1
  - @features/platform-account-analytics@0.2.0
  - @features/platform-contacts@0.13.1
  - @features/platform-currencies@0.14.1
  - @ledgerhq/wallet-analytics@0.5.7
  - @ledgerhq/wallet-pnl@0.10.1
  - @ledgerhq/device-core@0.11.25
  - @ledgerhq/live-signer-evm@0.24.7
  - @features/flow-account-detail@0.5.1
  - @features/flow-large-screen-upsell@2.5.1
  - @features/flow-portfolio-services-entry-points@0.3.2
  - @features/platform-feature-flags@0.13.1
  - @features/platform-feature-flags-firebase@0.1.6
  - @domain/api-account-data@0.6.1
  - @domain/entity-account@0.4.1
  - @domain/entity-account-balance@0.3.2
  - @domain/entity-account-balance-history@0.3.1
  - @domain/entity-account-data@0.6.1
  - @domain/entity-account-operation@0.3.1
  - @domain/entity-account-receive@0.1.1
  - @features/flow-pay-card@0.9.2
  - @features/flow-pay-card-assets@0.7.2
  - @features/platform-card@0.10.1
  - @ledgerhq/live-signer-tron@0.2.7
  - @features/platform-predictions@0.4.2
  - @features/flow-fear-and-greed@0.6.1
  - @features/platform-pay-analytics@0.4.1
  - @shared/analytics-react@0.5.1
  - @features/flow-app-longer-password@0.1.5
  - @features/flow-app-password-setup@0.2.2
  - @features/flow-app-unlock@0.2.3
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-account-detail-balance-summary@0.1.0
  - @features/flow-analytics-consent@0.2.15
  - @features/flow-contacts@0.18.2
  - @features/flow-contacts-add-contact@0.10.3
  - @features/flow-contacts-delete-address@0.4.3
  - @features/flow-contacts-delete-contact@0.5.3
  - @features/flow-contacts-edit-address@0.8.1
  - @features/flow-contacts-edit-contact@0.9.3
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-contacts-list@0.12.3
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @features/flow-pay-deposit@0.7.1
  - @features/flow-pay-request@0.11.1
  - @features/platform-aggregated-assets@0.7.2
  - @domain/entity-contact@0.13.1
  - @features/platform-content-ab-tests@0.2.6

## 4.30.0-next.0

### Minor Changes

- [#25050](https://github.com/LedgerHQ/ledger-live/pull/25050) [`703fd7f`](https://github.com/LedgerHQ/ledger-live/commit/703fd7f354ff61cbbbbefc25c29c58a6ba4c2c3c) Thanks [@deepyjr](https://github.com/deepyjr)! - Render the Receive, Hedera, Concordium and Ledger Sync QR codes with @shared/ui-qr-code and drop react-native-qrcode-svg

- [#23224](https://github.com/LedgerHQ/ledger-live/pull/23224) [`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede) Thanks [@cted-ledger](https://github.com/cted-ledger)! - give the zcash currencies their own zcash family: served by coin-zcash and the desktop zcash family module, and still presented to live apps as bitcoin-family currencies

- [#25044](https://github.com/LedgerHQ/ledger-live/pull/25044) [`995e475`](https://github.com/LedgerHQ/ledger-live/commit/995e475eea830a38203ee992bd3af55adaa1072d) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show reconnecting and reconnect-failed sheets over the unseeded setup screen when the device disconnects, keeping the current stage, from the new @features/flow-device-onboarding-reconnect package

- [#24986](https://github.com/LedgerHQ/ledger-live/pull/24986) [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show an info card and its bottom sheet on the unseeded setup screen, from the new @features/flow-device-onboarding-setup-info package

- [#25112](https://github.com/LedgerHQ/ledger-live/pull/25112) [`1212cce`](https://github.com/LedgerHQ/ledger-live/commit/1212ccec295fecbb8fd023f5a13ded5851b4d208) Thanks [@deepyjr](https://github.com/deepyjr)! - Cap the Asset and Account Detail back history at three pages so Back reaches the entry point

- [#24356](https://github.com/LedgerHQ/ledger-live/pull/24356) [`df9c91e`](https://github.com/LedgerHQ/ledger-live/commit/df9c91e1ebc62d11460f09ecd40b5e70eb81df20) Thanks [@LL782](https://github.com/LL782)! - Stop logging stored values and bulk account keys when a storage operation fails

- [#24874](https://github.com/LedgerHQ/ledger-live/pull/24874) [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Report how a verify-address intent ended as a Result, stop the remaining device requests and the running signer action of a cancelled verification, and give the Device Intent Executor wrappers the error screen the user closed

- [#25124](https://github.com/LedgerHQ/ledger-live/pull/25124) [`b29618e`](https://github.com/LedgerHQ/ledger-live/commit/b29618ecc1c1b2d6ebb36d172b920dc15a45851e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - On the unseeded setup screen, show no "Continue on your device" sheet during the Genuine Check, and fill only the finished steps of the stepper while still showing the current step number

- [#25142](https://github.com/LedgerHQ/ledger-live/pull/25142) [`b5d52ed`](https://github.com/LedgerHQ/ledger-live/commit/b5d52ed80a7438f946a1a62affb536e1176bbf42) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Offer the OS update in a Lumen sheet on the unseeded setup screen and ask "Skip this update?" when the user closes it or leaves the release notes without updating, then show "Your device is not up-to-date" in the stepper after a skip

- [#25127](https://github.com/LedgerHQ/ledger-live/pull/25127) [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify the receive address on the device with the Device Intent Executor, and show whether it matches once the user confirms on the device

- [#24864](https://github.com/LedgerHQ/ledger-live/pull/24864) [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `accountStatus` and `assetStatus` account data kinds: whether an account was ever used and the onboarding it needs before it receives or sends, and per asset the activation it needs before holding it. No source answers them yet

- [#24947](https://github.com/LedgerHQ/ledger-live/pull/24947) [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Agent Intent new badge from the agentIntent flag and track it

- [#24946](https://github.com/LedgerHQ/ledger-live/pull/24946) [`454a870`](https://github.com/LedgerHQ/ledger-live/commit/454a8704eb596edbebf413a1f46ed21d598c7490) Thanks [@deepyjr](https://github.com/deepyjr)! - Fix the mobile tab bar layout when the Agents tab is added

- [#24978](https://github.com/LedgerHQ/ledger-live/pull/24978) [`5cbc2d4`](https://github.com/LedgerHQ/ledger-live/commit/5cbc2d49f4559c49bb8f352866aab068dfb85f74) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): keep the amount quick actions fully visible above the keyboard on small screens

- [#25197](https://github.com/LedgerHQ/ledger-live/pull/25197) [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Baanx manage assets page (`/manage-assets`) from the Pay card Add asset button instead of `/dashboard/accounts/crypto`

- [#24835](https://github.com/LedgerHQ/ledger-live/pull/24835) [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an unknown Bluetooth device to the Bluetooth device list when a device intent connects to it

- [#24360](https://github.com/LedgerHQ/ledger-live/pull/24360) [`9771aa0`](https://github.com/LedgerHQ/ledger-live/commit/9771aa08b031d6855c4917a633ec49d3db69ab42) Thanks [@LL782](https://github.com/LL782)! - Do not block the mobile boot when 1 storage key cannot be read, and stop the boot without writes when accounts, wallet or trustchain cannot be read

- [#24358](https://github.com/LedgerHQ/ledger-live/pull/24358) [`aa65d9c`](https://github.com/LedgerHQ/ledger-live/commit/aa65d9cb9ec03bae96076f5af1923b83f1692ae6) Thanks [@LL782](https://github.com/LL782)! - Fix countervalues load so a missing value no longer puts later rates under the wrong pair

- [#24990](https://github.com/LedgerHQ/ledger-live/pull/24990) [`341a446`](https://github.com/LedgerHQ/ledger-live/commit/341a446d62443fdc4cc87920f87af0b90bc81bdb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open the new seeded device flow on "Access your wallet" when `deviceOnboarding.connectSeededDevice` is on

- [#25042](https://github.com/LedgerHQ/ledger-live/pull/25042) [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Enable the `currencyInjective` flag by default, so Injective stays available when remote config fails to load.

- [#25181](https://github.com/LedgerHQ/ledger-live/pull/25181) [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a close button, the asset and its network with its icon at the top of the new receive address screen

- [#25005](https://github.com/LedgerHQ/ledger-live/pull/25005) [`671a1c8`](https://github.com/LedgerHQ/ledger-live/commit/671a1c822ddbc4d86276cc58c6da54fc55ebb48e) Thanks [@qperrot](https://github.com/qperrot)! - Update @ledgerhq/coin-stellar to 12.2.3: validate a send against the spendable balance, show trustline changes with a zero value and split liquidity pool operations per reserve

- [#24742](https://github.com/LedgerHQ/ledger-live/pull/24742) [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.1, `@ledgerhq/live-currency-format` 0.17.1).

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#24710](https://github.com/LedgerHQ/ledger-live/pull/24710) [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Store CAL token categories and return them in Wallet API currency.list

- [#24786](https://github.com/LedgerHQ/ledger-live/pull/24786) [`99b6ac4`](https://github.com/LedgerHQ/ledger-live/commit/99b6ac42226db15f35b9b2ea26f8d54847741ad7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Show a placeholder for unreadable card amounts and keep crypto address sorting stable when a countervalue is missing

- [#24972](https://github.com/LedgerHQ/ledger-live/pull/24972) [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump color to v5, which ships its own types, and drop @types/color

- [#25229](https://github.com/LedgerHQ/ledger-live/pull/25229) [`eff3aca`](https://github.com/LedgerHQ/ledger-live/commit/eff3acafdcec54390329ec22df0c0a733d5e32ba) Thanks [@benruseau](https://github.com/benruseau)! - Keep the OS update navigation bars below the system status bar on mobile

- [#24933](https://github.com/LedgerHQ/ledger-live/pull/24933) [`0ca351c`](https://github.com/LedgerHQ/ledger-live/commit/0ca351cd87534645d48b7f6350ae77f0894263a6) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton offer in CC or a CAL token's unit only when both its instrument id and admin match, looking a CAL token up in CAL when its sub-account is missing, and label any other offer's amount "Unknown token", with its instrument id and admin in the details

- [#24357](https://github.com/LedgerHQ/ledger-live/pull/24357) [`3fd706e`](https://github.com/LedgerHQ/ledger-live/commit/3fd706e14be01b1343882c77813578ce2a61efb3) Thanks [@LL782](https://github.com/LL782)! - Flush pending storage writes when the app goes to the background

- [#24984](https://github.com/LedgerHQ/ledger-live/pull/24984) [`1965b3b`](https://github.com/LedgerHQ/ledger-live/commit/1965b3bf273684efccf61f389d5affe64a168900) Thanks [@kentoforik](https://github.com/kentoforik)! - Skip the Perps withdraw submit and the deposit swap tracking when transaction broadcast is disabled

- [#24905](https://github.com/LedgerHQ/ledger-live/pull/24905) [`7517a80`](https://github.com/LedgerHQ/ledger-live/commit/7517a800a3d4b2f813c4e155db69bcf417d64e40) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Engagement code and the dead SyncDesktop onboarding scene

- [#25063](https://github.com/LedgerHQ/ledger-live/pull/25063) [`1c9fff0`](https://github.com/LedgerHQ/ledger-live/commit/1c9fff0cf0d461add56e9349790373d5b582625a) Thanks [@semeano](https://github.com/semeano)! - Show the Send "Get {ticker}" CTA on insufficient funds only when Buy is available for the currency

- [#24915](https://github.com/LedgerHQ/ledger-live/pull/24915) [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2) Thanks [@tonykhaov](https://github.com/tonykhaov)! - End an unseeded device restore on the success karaoke, and show the karaoke glow in light mode

- [#25250](https://github.com/LedgerHQ/ledger-live/pull/25250) [`145a11e`](https://github.com/LedgerHQ/ledger-live/commit/145a11ea1ac312ffbacb5af186e0cb29b7394f27) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pin the device intent executor sheet header and stop its content from bouncing

- [#24904](https://github.com/LedgerHQ/ledger-live/pull/24904) [`c6deea6`](https://github.com/LedgerHQ/ledger-live/commit/c6deea63c07bcde78d315bcbdabb73fec24bd09c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Swap, Earn, Card, Borrow, Perps and Wallet API exchange code

- [#25171](https://github.com/LedgerHQ/ledger-live/pull/25171) [`3e494cc`](https://github.com/LedgerHQ/ledger-live/commit/3e494ccccba4eff4acf1bafdf40b405aa48cccf3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Keep the parent account when receiving from a token account page, so the receive screen finds the token account

- [#24953](https://github.com/LedgerHQ/ledger-live/pull/24953) [`4f58ecb`](https://github.com/LedgerHQ/ledger-live/commit/4f58ecb0b7ccff4059975de8be53c8d1d0ffa184) Thanks [@henri-ly](https://github.com/henri-ly)! - Block sends of tokens that CAL tags `non_transferable`, instead of a hardcoded list

- [#24865](https://github.com/LedgerHQ/ledger-live/pull/24865) [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make the `coin_module_call` tiers remotely configurable: a new `methodTiers` param of the `coinObservability` flag moves a coin-module method to the `transaction`, `preparation`, `sync` or `off` tier without a release. `craftTransactionData` moves to the `preparation` tier, since the bridge calls it on every edit of a transaction, and each `coin_module_call` now carries its `tier`. `shouldTransmitCoinModuleCall` is removed: `createCoinModuleCallTransmitter` holds the whole policy.

- [#24782](https://github.com/LedgerHQ/ledger-live/pull/24782) [`a2a5926`](https://github.com/LedgerHQ/ledger-live/commit/a2a5926407deefc147511c80e786ec5298bd0f1c) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Remove the redundant memo field from Cosmos transactions and keep memoType and memoValue

- [#24692](https://github.com/LedgerHQ/ledger-live/pull/24692) [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f) Thanks [@benruseau](https://github.com/benruseau)! - Mobile runs the OS update through `@features/flow-device-os-update` and `@features/platform-device-os-update`. `live-dmk-shared` no longer exports the os-update API and `live-common` drops `os-update/*`.

- [#25020](https://github.com/LedgerHQ/ledger-live/pull/25020) [`cba4e59`](https://github.com/LedgerHQ/ledger-live/commit/cba4e590cd5adbcc11d4cdb809642ad223ac561a) Thanks [@LL782](https://github.com/LL782)! - Read and write the discover record through 1 useDiscoverDB hook in each app

- [#25062](https://github.com/LedgerHQ/ledger-live/pull/25062) [`a26b51a`](https://github.com/LedgerHQ/ledger-live/commit/a26b51afa612776d4b97dcc3b51ede83ec2e6599) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - XRP: add a Manage button on the account screen, shown when the account holds tokens and token standards are enabled, that opens Manage assets, a list of the account's tokens with their transfer fee, locked reserve, limit and rippling

- [#24588](https://github.com/LedgerHQ/ledger-live/pull/24588) [`4fed7cc`](https://github.com/LedgerHQ/ledger-live/commit/4fed7cc1327b5acf32c76b7d43f4509bfce46a9b) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Open the Earn stake-account deeplink once, instead of again after each account update

- [#25086](https://github.com/LedgerHQ/ledger-live/pull/25086) [`0b3bf6b`](https://github.com/LedgerHQ/ledger-live/commit/0b3bf6b17426b5b60e3cbbc9dbca4e2207673c74) Thanks [@deepyjr](https://github.com/deepyjr)! - Export the transaction history as CSV on mobile from the History options menu, behind the lwmHistoryCsvExport flag

- [#25139](https://github.com/LedgerHQ/ledger-live/pull/25139) [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42) Thanks [@LL782](https://github.com/LL782)! - Keep the OFAC blocked screen when a refetch of the check fails after a 451

- [#24901](https://github.com/LedgerHQ/ledger-live/pull/24901) [`ec37034`](https://github.com/LedgerHQ/ledger-live/commit/ec370344705f2be7985729e901879d96138d6e47) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the device action and device intent executor files

- [#24876](https://github.com/LedgerHQ/ledger-live/pull/24876) [`be898a8`](https://github.com/LedgerHQ/ledger-live/commit/be898a8294922579bfe79fddcd5fd4f672956387) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the ConnectKnownOrNewDevice component, the device section of My Wallet: it runs the device list, pauses discovery, saves the connected devices, and shows the Add mode and the error sheets

- [#24881](https://github.com/LedgerHQ/ledger-live/pull/24881) [`11222b1`](https://github.com/LedgerHQ/ledger-live/commit/11222b124182d66d435afb14be6126670643f42b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the Connect Known Or New Device debug screen, which runs the device list component and logs its callback calls

- [#24880](https://github.com/LedgerHQ/ledger-live/pull/24880) [`b785fba`](https://github.com/LedgerHQ/ledger-live/commit/b785fba87b7e5be0122757c44264ba8363ed6581) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the device list of ConnectKnownOrNewDevice as in My Wallet: packshots, status tags, the Disconnect and Remove sheet, the empty state, Show all, and the waiting and connecting sheets

- [#24737](https://github.com/LedgerHQ/ledger-live/pull/24737) [`c594993`](https://github.com/LedgerHQ/ledger-live/commit/c594993da914242b29c7b0caead5cab5b1e5ce09) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Start the large screen upsell cooldown from the latest device setup so the modal no longer opens right after onboarding

- [#24948](https://github.com/LedgerHQ/ledger-live/pull/24948) [`e4a18ca`](https://github.com/LedgerHQ/ledger-live/commit/e4a18ca24913b1aeca07db3148f5ba9e4e073c22) Thanks [@KVNLS](https://github.com/KVNLS)! - Parse only the active language's translations at startup instead of all 12 catalogs

- [#25099](https://github.com/LedgerHQ/ledger-live/pull/25099) [`48d9ad6`](https://github.com/LedgerHQ/ledger-live/commit/48d9ad6f16c3c87eb9d72f58df159d40886fdce8) Thanks [@ysitbon](https://github.com/ysitbon)! - Open the Ledger Sync activation, manage instances and manage key drawers on the Lumen bottom sheet when the Ledger Sync device intents are on, so the device step answers the first tap on Android. The QR code instructions scroll in the sheet, and the "show QR code" tab shows more of its instructions while keeping the sheet height of the "scan" tab

- [#24882](https://github.com/LedgerHQ/ledger-live/pull/24882) [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the Ledger Sync result of an add or remove member run when the device disconnects after the user approved it, unless Ledger Sync was reset in between. Each app orders late results with its own result order, passed in every add and remove member input. Ledger Wallet Desktop tracks the activation when the result arrives, so a late activation is tracked too.

- [#24799](https://github.com/LedgerHQ/ledger-live/pull/24799) [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update @ledgerhq/coin-evm, handle EVM operations with no nonce, and stop including in a native send's amount a fee another account paid, such as a zkSync paymaster

- [#25220](https://github.com/LedgerHQ/ledger-live/pull/25220) [`06767f4`](https://github.com/LedgerHQ/ledger-live/commit/06767f4442ab4cd0c1d074dbdf1a16625938a420) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Run the post onboarding and Recover upsell redirect of My Wallet next to the device content of the My Ledger section, not inside its SelectDevice2 part

- [#24846](https://github.com/LedgerHQ/ledger-live/pull/24846) [`5030038`](https://github.com/LedgerHQ/ledger-live/commit/50300388e60a2afd79f14935309bf44d07de0afa) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit execution between desktop and mobile

- [#24860](https://github.com/LedgerHQ/ledger-live/pull/24860) [`c8b2a04`](https://github.com/LedgerHQ/ledger-live/commit/c8b2a04b0cf138801a9ccea3934c6bdc3f8b0406) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit review details and success params between desktop and mobile

- [#25173](https://github.com/LedgerHQ/ledger-live/pull/25173) [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Name the asset received and its network on the new receive address screen

- [#25208](https://github.com/LedgerHQ/ledger-live/pull/25208) [`e8077a0`](https://github.com/LedgerHQ/ledger-live/commit/e8077a07bb201f682fbdfe7e98504515eebc795a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the top glow on the Ledger Sync offer, synchronizing and success screens of the device onboarding

- [#24994](https://github.com/LedgerHQ/ledger-live/pull/24994) [`5966fd8`](https://github.com/LedgerHQ/ledger-live/commit/5966fd82d7c8740b8c807017d8f4141dc7ce8f33) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open the onboarding device list straight away on "I don't see my device"; back returns to the device search

- [#24945](https://github.com/LedgerHQ/ledger-live/pull/24945) [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive list and deeplink sections to the receive DevTools tool: the bindings list each account and token from the account model, and the apps open receive through their current receive openers

- [#25233](https://github.com/LedgerHQ/ledger-live/pull/25233) [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64) Thanks [@benruseau](https://github.com/benruseau)! - Fix OS update recovery: close an open app, stop unexplained retry loops, fix the error sheet crash

- [#24861](https://github.com/LedgerHQ/ledger-live/pull/24861) [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7) Thanks [@henri-ly](https://github.com/henri-ly)! - Check a Solana transaction's blockhash before simulating it and report an expired one as `SolanaTxBlockhashExpired`, shown as is in the send flows with wording that asks the user to try again. Durable-nonce transactions skip the check, and a simulation that cannot find the blockhash runs once more after 500 ms

- [#25084](https://github.com/LedgerHQ/ledger-live/pull/25084) [`153b1ac`](https://github.com/LedgerHQ/ledger-live/commit/153b1ac595e3cc34db927bf43850f8b4e2b48f1a) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Skip Braze content-card updates that would publish unchanged cards

- [#24835](https://github.com/LedgerHQ/ledger-live/pull/24835) [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Save the last use time of each known device when the app saves a connection to it

- [#24979](https://github.com/LedgerHQ/ledger-live/pull/24979) [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep the checks screen and ask to power the device back on when it switches off during device onboarding

- [#25156](https://github.com/LedgerHQ/ledger-live/pull/25156) [`518d37d`](https://github.com/LedgerHQ/ledger-live/commit/518d37d52e91b2825c89cf7656a5140a0b87f135) Thanks [@benruseau](https://github.com/benruseau)! - Use the new OS update flow in the early security check of a device that is not onboarded, when ldmkOsUpdates is on

- [#25136](https://github.com/LedgerHQ/ledger-live/pull/25136) [`915ff18`](https://github.com/LedgerHQ/ledger-live/commit/915ff18f05bdd1b267d98a3e3793330e2d99cab1) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Read the Celo fee asset from coin-evm: fees in their token's units, a FEES operation for a fee paid in a token, and operation details in that token. `getCeloTransactionFeeCurrency` is deprecated

- [#24885](https://github.com/LedgerHQ/ledger-live/pull/24885) [`f6b0bd4`](https://github.com/LedgerHQ/ledger-live/commit/f6b0bd4699b8e8dad4865b0ee6cfbcd60177ed7c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Send, Canton, Aleo, EVM delegation and Web3 Hub code

- [#25145](https://github.com/LedgerHQ/ledger-live/pull/25145) [`71584ea`](https://github.com/LedgerHQ/ledger-live/commit/71584eaaf26af5cd466f660b7776967cad8e8d73) Thanks [@amaslakov](https://github.com/amaslakov)! - Fix Canton operation details showing internal fields and an undefined memo

- [#24884](https://github.com/LedgerHQ/ledger-live/pull/24884) [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the React exports of live-dmk-shared to a `@ledgerhq/live-dmk-shared/react` entry point so the root entry imports no React

- [#24843](https://github.com/LedgerHQ/ledger-live/pull/24843) [`7dcd783`](https://github.com/LedgerHQ/ledger-live/commit/7dcd783f05b13b8433250c6a9aa48dec6d63ef8e) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: bump coin-xrp to 13.8.0, offer Max when sending a token, show the issuer fee and Receive/Buy for an unactivated account on the review step, add new error messages, list a token settings edit on the XRP account only

- [#25265](https://github.com/LedgerHQ/ledger-live/pull/25265) [`2d249fd`](https://github.com/LedgerHQ/ledger-live/commit/2d249fdeb4732cb146617e960ff9c9ce0488d5f3) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Fix the My Ledger crash after a bootloader repair

- [#24632](https://github.com/LedgerHQ/ledger-live/pull/24632) [`0d2408b`](https://github.com/LedgerHQ/ledger-live/commit/0d2408b512c57c64a1060088181c1eb22205f1c9) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Sign raw Sui transactions through Wallet API

- [#25104](https://github.com/LedgerHQ/ledger-live/pull/25104) [`abecf1a`](https://github.com/LedgerHQ/ledger-live/commit/abecf1a8fa14910523e425b3be642a291445a1e3) Thanks [@benruseau](https://github.com/benruseau)! - Show the "Update on your computer" sheet instead of hiding the OS update when its transport is not supported (LIVE-41614)

- [#25026](https://github.com/LedgerHQ/ledger-live/pull/25026) [`4060186`](https://github.com/LedgerHQ/ledger-live/commit/40601866b3d1903e03be990373f9152ac3418223) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Start the countervalues sync once the OFAC check has settled, so its first response no longer slows the launch gate

- [#25087](https://github.com/LedgerHQ/ledger-live/pull/25087) [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep the pairing and checks screens up for a locked or updating device, ask to power on after 20 seconds then offer to try again, and reconnect only to the updated device after an OS update

- [#24254](https://github.com/LedgerHQ/ledger-live/pull/24254) [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b) Thanks [@qperrot](https://github.com/qperrot)! - Disable speed up and cancel (RBF) on transactions broadcast by a sell flow

- [#25113](https://github.com/LedgerHQ/ledger-live/pull/25113) [`c8bb117`](https://github.com/LedgerHQ/ledger-live/commit/c8bb117cd3ec24ebb8040dfa52a1ca171abe28da) Thanks [@deepyjr](https://github.com/deepyjr)! - Fix the Ledger Sync deeplink opening the activation screen when Ledger Sync is already on

- [#25054](https://github.com/LedgerHQ/ledger-live/pull/25054) [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make `DEFAULT_METHOD_TIERS` a whitelist of the observed coin-module methods: a method it does not list is `off` unless the `coinObservability` flag gives it a tier, and live-common no longer checks at compile time that it names every method of the contract, so a coin-module-framework release that adds a method no longer breaks the build.

- [#25175](https://github.com/LedgerHQ/ledger-live/pull/25175) [`832b6fd`](https://github.com/LedgerHQ/ledger-live/commit/832b6fd06c64a879c95b4baccc6dd8b111e3f4ac) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Show not enough balance for a Sui token amount above its balance, and compute token send max from the token balance

- [#24862](https://github.com/LedgerHQ/ledger-live/pull/24862) [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: opt-out mode for removing a token, its pending row and device fields, a token missing from the balance drops its account, and the opt-out error messages

- [#25133](https://github.com/LedgerHQ/ledger-live/pull/25133) [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Lay out the zones of the new receive address screen

- [#25039](https://github.com/LedgerHQ/ledger-live/pull/25039) [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70) Thanks [@sarneijim](https://github.com/sarneijim)! - Pitch Ledger Recover after an unseeded new seed and offer Ledger Sync before the unseeded success karaoke

- [#25219](https://github.com/LedgerHQ/ledger-live/pull/25219) [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303) Thanks [@sarneijim](https://github.com/sarneijim)! - Show a Wallet screen before restoring with Recover and pause seed polling while the Live App is open

- [#24647](https://github.com/LedgerHQ/ledger-live/pull/24647) [`af01e1d`](https://github.com/LedgerHQ/ledger-live/commit/af01e1d6d4b930c8ad6887e93201d38d4f434940) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.93.0

  - Updated `oxlint` to `1.93.0`

- [#24935](https://github.com/LedgerHQ/ledger-live/pull/24935) [`912521e`](https://github.com/LedgerHQ/ledger-live/commit/912521eb3f46e4b7092750618786d88992875d65) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update jest monorepo to v30.5.1

- [#24936](https://github.com/LedgerHQ/ledger-live/pull/24936) [`92190a5`](https://github.com/LedgerHQ/ledger-live/commit/92190a5c957c3a9336cc58bb35a7cf55210a7853) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update nx monorepo to v24.0.6

  - Updated `nx` to `24.0.6`

- [#24938](https://github.com/LedgerHQ/ledger-live/pull/24938) [`a93c5f7`](https://github.com/LedgerHQ/ledger-live/commit/a93c5f71a19f2459309af5ed67538501bda6f39a) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.2`
  - Updated `@rsdoctor/core` to `2.0.3`
  - Updated `@rslib/core` to `1.0.7`
  - Updated `@rspack/cli` to `2.3.2`
  - Updated `@rspack/core` to `2.3.2`
  - Updated `@rspack/plugin-react-refresh` to `2.0.3`

- [#24987](https://github.com/LedgerHQ/ledger-live/pull/24987) [`2959603`](https://github.com/LedgerHQ/ledger-live/commit/29596039c7129ac7a5dd216e1f1c172936bed43b) Thanks [@KVNLS](https://github.com/KVNLS)! - Restore account balance history from its saved cache and compute only the periods since it was saved, also when the history is shown before the account syncs

- [#24819](https://github.com/LedgerHQ/ledger-live/pull/24819) [`24d4a2b`](https://github.com/LedgerHQ/ledger-live/commit/24d4a2b525d71348b0b33fc031674bbec7787e9c) Thanks [@deepyjr](https://github.com/deepyjr)! - Make the biometrics type wording keys verifiable by the i18n key check, and resolve the biometrics type label with one `useBiometricsTypeLabel` hook from `@features/platform-app-lock/native`. `@features/platform-app-lock` no longer exports `biometricsTypeKey`.

- [#25107](https://github.com/LedgerHQ/ledger-live/pull/25107) [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: delete a token from Manage assets on mobile

- [#25108](https://github.com/LedgerHQ/ledger-live/pull/25108) [`fa0438d`](https://github.com/LedgerHQ/ledger-live/commit/fa0438d5bbad6e77164b5ab10ce2b878205b8b27) Thanks [@semeano](https://github.com/semeano)! - Show a single network fee option in Send when every estimated fee preset costs the same

- [#25061](https://github.com/LedgerHQ/ledger-live/pull/25061) [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Route the receive entry points through one rule that opens the new receive screen behind the newReceiveFlow flag; onboarding keeps the legacy receive screen

- [#25006](https://github.com/LedgerHQ/ledger-live/pull/25006) [`468c163`](https://github.com/LedgerHQ/ledger-live/commit/468c1639848e67c678da04ee99e0b75d5e5a42c3) Thanks [@deepyjr](https://github.com/deepyjr)! - chore(lumen): bump ui-rnative to 0.1.74 and design-core to 0.1.35 (LIVE-41583)

  The Lumen TabBar gains a `density` prop and a fixed height that grows with the system font scale, size-32 `Spot` icons grow from 12 to 16 px, size-32 `DotSymbol` corners from 10 to 12 and decorative `ProgressBar` fills use the new `decorativeStrong*` tokens. design-core 0.1.35 only adds the `background-decorative-strong-*` tokens.

- [#24808](https://github.com/LedgerHQ/ledger-live/pull/24808) [`5e4f9c9`](https://github.com/LedgerHQ/ledger-live/commit/5e4f9c9e446cd6a4af98039c65c3468947cf97b7) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the animated GPU glow (`@shared/ui-glow`) to the karaoke: it moves to the bottom when the action shows, or once the final screen is read

- [#25095](https://github.com/LedgerHQ/ledger-live/pull/25095) [`7566bdf`](https://github.com/LedgerHQ/ledger-live/commit/7566bdfec2a8433895e7c254ffefb5900516d836) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the GPU glow at once when it first appears, and show the karaoke bottom glow on every device setup stepper screen

- [#25192](https://github.com/LedgerHQ/ledger-live/pull/25192) [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the address shown on the new receive address screen, with the Zcash choice between its public and private addresses

- [#25209](https://github.com/LedgerHQ/ledger-live/pull/25209) [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the animated QR card and the address on the new receive address screen, and the Zcash choice between public and private addresses

- [#24883](https://github.com/LedgerHQ/ledger-live/pull/24883) [`bb23f63`](https://github.com/LedgerHQ/ledger-live/commit/bb23f63969464f78d1e736b4d9d95881e7016e73) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Keep the app on screen at launch when a failed OFAC check is sent again

- [#25160](https://github.com/LedgerHQ/ledger-live/pull/25160) [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the new receive screen data from the account model, and tell Tron's inactive account from its account status

- [#24943](https://github.com/LedgerHQ/ledger-live/pull/24943) [`8ba8585`](https://github.com/LedgerHQ/ledger-live/commit/8ba8585e6adff79d164f930e868e1373fb1ed0c7) Thanks [@sarneijim](https://github.com/sarneijim)! - Track a container impression when the notification list is mostly on screen

- [#24952](https://github.com/LedgerHQ/ledger-live/pull/24952) [`6078fe6`](https://github.com/LedgerHQ/ledger-live/commit/6078fe6dd0352e0e5faedb3973db6c3812fb775f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Wait for the Perps withdraw to show in the HyperCore balance, and refresh it when the withdraw form opens

- [#25222](https://github.com/LedgerHQ/ledger-live/pull/25222) [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a skeleton on the new receive address screen while the address loads, and an error with Retry when it cannot be read

- [#24906](https://github.com/LedgerHQ/ledger-live/pull/24906) [`c427db0`](https://github.com/LedgerHQ/ledger-live/commit/c427db084cc4bb1ae3e569fcda564d89555c1bb6) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Wallet XP mobile code: barrel re-exports, reducer selectors, analytics enum members and constants

- [#24903](https://github.com/LedgerHQ/ledger-live/pull/24903) [`e03eb3f`](https://github.com/LedgerHQ/ledger-live/commit/e03eb3f25e8fd4eb3e5d17af6907fbf8a5174e76) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused navigation exports and route names from the apps

- [#24639](https://github.com/LedgerHQ/ledger-live/pull/24639) [`a36827d`](https://github.com/LedgerHQ/ledger-live/commit/a36827d7be2d435960eb1689e9ffda6a5736d6b0) Thanks [@ishaba](https://github.com/ishaba)! - Tronify: say the energy delivery may take up to 2 minutes, and link to the provider terms without a source flag

- [#24306](https://github.com/LedgerHQ/ledger-live/pull/24306) [`d495b95`](https://github.com/LedgerHQ/ledger-live/commit/d495b95cb093f72d513e4a2d203984b6df60d1be) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show one setup screen while an unseeded device runs its checks and seed setup

- [#24940](https://github.com/LedgerHQ/ledger-live/pull/24940) [`3cd826e`](https://github.com/LedgerHQ/ledger-live/commit/3cd826e45ed303ae0d6bb3990bfcf994ca9c4701) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(contact): Hide My addresses from the Send recipient contact list when it has no address on the account network

- [#24962](https://github.com/LedgerHQ/ledger-live/pull/24962) [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Rename the XRP currency to XRPL, after its network like other currencies, so default XRP accounts are named "XRPL 1"

- [#24967](https://github.com/LedgerHQ/ledger-live/pull/24967) [`b004476`](https://github.com/LedgerHQ/ledger-live/commit/b0044764e765d48ff2edabb567a6e71dbd820276) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRPL token issues found in manual testing:

  - XRPL history skips operations newer than the synced ledger, which narrows the gap with the balance
  - Add token: missing XRP shows on the review with a Receive action, instead of as a trust limit error
  - Add token: the review waits for the issuer fee, and says when it can't be fetched with a Try again action
  - Add token: trust limit errors show their description, such as "Use Max to set the highest limit."
  - Add, edit and remove token: the success screen says the request was sent and applies once the network confirms it
  - Send: the issuer fee row shows a placeholder while the fee is computed
  - Send: token refusals have short titles, such as "Token is frozen"
  - Send: a frozen or unauthorized token blocks the recipient step instead of asking the recipient to add the token
  - Receive and empty token accounts name the account's token types (IOU, MPT)
  - Token add, edit and remove rows in history show the token issuer instead of the token code

- [#24855](https://github.com/LedgerHQ/ledger-live/pull/24855) [`a650f44`](https://github.com/LedgerHQ/ledger-live/commit/a650f4490c10c997ea31debe198ab6988a78d1e5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: rippling switch on a trust line and Max switch for the trust limit

- [#24888](https://github.com/LedgerHQ/ledger-live/pull/24888) [`0a659c3`](https://github.com/LedgerHQ/ledger-live/commit/0a659c3a71c902aaf951d76cfd9362f939711487) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP token send: issuer fee row on the send flow's amount step

  Send flow: address warnings that have a support article show a Learn more link, such as the XRP warning when sending a token to its issuer

  XRP recipient errors and warnings: a short title and a description, so the address banners no longer cut them

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`081c422`](https://github.com/LedgerHQ/ledger-live/commit/081c422494180f04d0fbaf9de4d59370d7927863), [`995e475`](https://github.com/LedgerHQ/ledger-live/commit/995e475eea830a38203ee992bd3af55adaa1072d), [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc), [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6), [`a869e8b`](https://github.com/LedgerHQ/ledger-live/commit/a869e8b37d098ba06c01d36516ad7a6abb9aa0a5), [`b5d52ed`](https://github.com/LedgerHQ/ledger-live/commit/b5d52ed80a7438f946a1a62affb536e1176bbf42), [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673), [`15c9095`](https://github.com/LedgerHQ/ledger-live/commit/15c9095eb614c8bda7b5c47f18031667b3047a4a), [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3), [`57fb0bf`](https://github.com/LedgerHQ/ledger-live/commit/57fb0bfb2bbae6f63434c7a5c023244d4d372304), [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41), [`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced), [`99b84d2`](https://github.com/LedgerHQ/ledger-live/commit/99b84d26e7fe249a2d322d54472790afffaa4807), [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294), [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707), [`6ad80e8`](https://github.com/LedgerHQ/ledger-live/commit/6ad80e84789de8da5726d52fc27335655a62c2aa), [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39), [`e3d0630`](https://github.com/LedgerHQ/ledger-live/commit/e3d063017d281be326dbca1a4504ee559a9e9f22), [`f82d808`](https://github.com/LedgerHQ/ledger-live/commit/f82d8080480437ccb351d111cabb1e3ee110d63b), [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7), [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c), [`28984f6`](https://github.com/LedgerHQ/ledger-live/commit/28984f653f0a7e549352e89feea59a634365c62a), [`2e761cc`](https://github.com/LedgerHQ/ledger-live/commit/2e761ccb7416b0ba60b5f325c8237761e75a9b8d), [`4060186`](https://github.com/LedgerHQ/ledger-live/commit/40601866b3d1903e03be990373f9152ac3418223), [`eff3aca`](https://github.com/LedgerHQ/ledger-live/commit/eff3acafdcec54390329ec22df0c0a733d5e32ba), [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2), [`8d983e8`](https://github.com/LedgerHQ/ledger-live/commit/8d983e84c8762207b4af82ef8d877986061d8282), [`40352f0`](https://github.com/LedgerHQ/ledger-live/commit/40352f0168431eb69c44832e80e07e5660bd090f), [`b138196`](https://github.com/LedgerHQ/ledger-live/commit/b138196145d8581a78bfb721151d3eee1d37e071), [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7), [`301aafa`](https://github.com/LedgerHQ/ledger-live/commit/301aafac69656abedfccbf8acbd4634d9eb6f9bb), [`b770536`](https://github.com/LedgerHQ/ledger-live/commit/b77053689b942642434c55e0de68fc987cbb661c), [`21ae1aa`](https://github.com/LedgerHQ/ledger-live/commit/21ae1aac42f7243a7c6461265838f6f7753faf3c), [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f), [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2), [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7), [`a1f1062`](https://github.com/LedgerHQ/ledger-live/commit/a1f1062c50e1093d09dc5c20bd7bd9b2678f8b37), [`dc0e3ad`](https://github.com/LedgerHQ/ledger-live/commit/dc0e3ad24843961f7f71772b288c2dba473e93b0), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`36284d6`](https://github.com/LedgerHQ/ledger-live/commit/36284d633c1961face1500f58fa2fc271cfb8ab5), [`0b3bf6b`](https://github.com/LedgerHQ/ledger-live/commit/0b3bf6b17426b5b60e3cbbc9dbca4e2207673c74), [`291cc2d`](https://github.com/LedgerHQ/ledger-live/commit/291cc2d4bcc47fb69bcc8c7cd62fb6332a68ba4c), [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42), [`74c967e`](https://github.com/LedgerHQ/ledger-live/commit/74c967eb7dda848648df0db683910140b5d6e906), [`3d9e16e`](https://github.com/LedgerHQ/ledger-live/commit/3d9e16e2de416fabd1a06e74dfc1235e4cb5c48d), [`cbb1cc6`](https://github.com/LedgerHQ/ledger-live/commit/cbb1cc65fb0ac744eac9fd46eee90f3fd87595fd), [`114ab5f`](https://github.com/LedgerHQ/ledger-live/commit/114ab5f12a49550b01305bd131db441c472b230c), [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e), [`d5ff357`](https://github.com/LedgerHQ/ledger-live/commit/d5ff357b5df4d890cd22574d1cabd96168d0aa84), [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3), [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434), [`2267444`](https://github.com/LedgerHQ/ledger-live/commit/226744400780b00d6468f890d06a821440fb5608), [`4ef9ecd`](https://github.com/LedgerHQ/ledger-live/commit/4ef9ecde87b79d3667170d74e69443203f4b2280), [`c98e265`](https://github.com/LedgerHQ/ledger-live/commit/c98e2659c3236ec7c4664ea28393cfb1eab0e8b0), [`9300f96`](https://github.com/LedgerHQ/ledger-live/commit/9300f9670ca7e76be132ea6fffc24c04c0f0b3ea), [`d27f68a`](https://github.com/LedgerHQ/ledger-live/commit/d27f68ac780099cbd47e533709ebef83f9345d89), [`9f6f480`](https://github.com/LedgerHQ/ledger-live/commit/9f6f48031fad77047e3a6377838816229ba4da5b), [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6), [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516), [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64), [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7), [`8e67516`](https://github.com/LedgerHQ/ledger-live/commit/8e675166ba8dc7eefef71933a27f3e844e5dabc5), [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed), [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499), [`cdf122f`](https://github.com/LedgerHQ/ledger-live/commit/cdf122fb665e1738355d95cf93d75f3c759a8816), [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da), [`abecf1a`](https://github.com/LedgerHQ/ledger-live/commit/abecf1a8fa14910523e425b3be642a291445a1e3), [`4878776`](https://github.com/LedgerHQ/ledger-live/commit/4878776b5f223d14a0604862b892361a1af88ca5), [`4ea6c56`](https://github.com/LedgerHQ/ledger-live/commit/4ea6c566069a55a0345df95add6dc62e37a30b01), [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5), [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b), [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559), [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b), [`e516034`](https://github.com/LedgerHQ/ledger-live/commit/e5160345b50c0dc9e7c490da72d641c631d2ef7f), [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4), [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9), [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70), [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303), [`2959603`](https://github.com/LedgerHQ/ledger-live/commit/29596039c7129ac7a5dd216e1f1c172936bed43b), [`2cdf737`](https://github.com/LedgerHQ/ledger-live/commit/2cdf737ce9d268e248253d1f98bd614c0e30da3f), [`d77070a`](https://github.com/LedgerHQ/ledger-live/commit/d77070a51ec5e8c3cbb9457044991917b3b33a94), [`24d4a2b`](https://github.com/LedgerHQ/ledger-live/commit/24d4a2b525d71348b0b33fc031674bbec7787e9c), [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815), [`3ee9499`](https://github.com/LedgerHQ/ledger-live/commit/3ee9499c13c4c9f0fa02c396736d8b953c662703), [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da), [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e), [`5e4f9c9`](https://github.com/LedgerHQ/ledger-live/commit/5e4f9c9e446cd6a4af98039c65c3468947cf97b7), [`7566bdf`](https://github.com/LedgerHQ/ledger-live/commit/7566bdfec2a8433895e7c254ffefb5900516d836), [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb), [`c6cc201`](https://github.com/LedgerHQ/ledger-live/commit/c6cc2011f7a2ccc1ac3afd9d3c62195a0fafcedc), [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc), [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea), [`bb23f63`](https://github.com/LedgerHQ/ledger-live/commit/bb23f63969464f78d1e736b4d9d95881e7016e73), [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550), [`aeab021`](https://github.com/LedgerHQ/ledger-live/commit/aeab021a770f44f773a482aef4e84d59f1f8ce74), [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a), [`2e6c630`](https://github.com/LedgerHQ/ledger-live/commit/2e6c630470a92067b3f4e653787b755c21fb433b), [`7fffee2`](https://github.com/LedgerHQ/ledger-live/commit/7fffee2e21d1a9b056d026bd2ff50431a1b2793a), [`79da9a3`](https://github.com/LedgerHQ/ledger-live/commit/79da9a3dd691d66e3d10e63307839964ed740805), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43), [`b004476`](https://github.com/LedgerHQ/ledger-live/commit/b0044764e765d48ff2edabb567a6e71dbd820276)]:
  - @ledgerhq/live-wallet@1.3.0-next.0
  - @domain/entity-currency-crypto@0.20.0-next.0
  - @ledgerhq/types-live@6.133.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.13.0-next.0
  - @features/flow-device-onboarding-reconnect@0.2.0-next.0
  - @features/platform-device-onboarding@0.7.0-next.0
  - @features/flow-device-onboarding-setup-info@0.2.0-next.0
  - @features/platform-intent-verify-address@0.5.0-next.0
  - @features/flow-device-onboarding-update-offer@0.2.0-next.0
  - @features/flow-receive@0.3.0-next.0
  - @features/flow-account-detail-hero@0.5.0-next.0
  - @domain/entity-account-status@0.1.0-next.0
  - @shared/feature-flags@0.32.0-next.0
  - @features/flow-agent-intent-entry-points@0.3.0-next.0
  - @ledgerhq/coin-canton@3.0.0-next.0
  - @features/flow-pay-card-auth@0.14.0-next.0
  - @features/flow-pay-card-transactions@0.8.0-next.0
  - @domain/api-card-management@0.10.0-next.0
  - @shared/ui-animated-qr-code@0.2.0-next.0
  - @ledgerhq/coin-bitcoin@1.4.0-next.0
  - @ledgerhq/coin-casper@3.9.0-next.0
  - @ledgerhq/coin-concordium@1.9.0-next.0
  - @ledgerhq/coin-filecoin@3.0.0-next.0
  - @ledgerhq/coin-multiversx@1.7.0-next.0
  - @ledgerhq/coin-stacks@0.38.0-next.0
  - @domain/entity-currency-token@0.6.0-next.0
  - @domain/api-currency-token@0.9.0-next.0
  - @ledgerhq/native-ui@0.70.0-next.0
  - @features/flow-pay-card-details@0.12.0-next.0
  - @features/flow-app-availability@0.4.0-next.0
  - @features/flow-device-os-update@0.3.0-next.0
  - @shared/ui-glow@0.2.0-next.0
  - @shared/ui-karaoke@0.3.0-next.0
  - @features/platform-coin-observability@0.3.0-next.0
  - @features/platform-account-source-coin-module@0.4.0-next.0
  - @features/platform-market-countervalues@0.6.0-next.0
  - @domain/entity-market-countervalues@0.6.0-next.0
  - @features/flow-device-mock-server@0.2.0-next.0
  - @domain/entity-device-os-update@0.3.0-next.0
  - @ledgerhq/live-dmk-shared@0.41.0-next.0
  - @devtools/bindings@0.17.0-next.0
  - @features/flow-history-export@0.2.0-next.0
  - @devtools/shell@0.16.0-next.0
  - @features/flow-contacts-add-address@0.11.0-next.0
  - @features/flow-pay-contact@0.10.0-next.0
  - @features/platform-device-intent@5.6.0-next.0
  - @shared/analytics@0.5.0-next.0
  - @ledgerhq/live-dmk-mobile@0.36.0-next.0
  - @features/platform-intent-wallet-sync@0.4.0-next.0
  - @shared/live-config-overrides@0.3.0-next.0
  - @features/flow-predictions@0.4.0-next.0
  - @domain/entity-account-name@0.5.0-next.0
  - @domain/entity-starred-account@0.2.0-next.0
  - @features/flow-pay-card-widget@0.8.0-next.0
  - @features/flow-pay-balance@0.11.0-next.0
  - @features/platform-device-os-update@0.3.0-next.0
  - @ledgerhq/transaction-observability@0.7.0-next.0
  - @features/platform-app-lock@0.9.0-next.0
  - @features/flow-app-protection-prompt@0.2.0-next.0
  - @features/flow-app-password-removal@0.3.0-next.0
  - @features/flow-pay-feature-tour@0.11.0-next.0
  - @features/flow-pay-bank-transfer@0.6.0-next.0
  - @features/flow-account-detail-delegations@0.4.0-next.0
  - @ledgerhq/live-send@0.2.2-next.0
  - @domain/api-aggregated-assets@0.7.2-next.0
  - @domain/api-market-countervalues@0.4.1-next.0
  - @domain/entity-currency@0.5.1-next.0
  - @features/flow-account-analytics@0.3.1-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.3.3-next.0
  - @features/flow-contacts-detail@0.5.1-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-contacts@0.13.1-next.0
  - @features/platform-currencies@0.14.1-next.0
  - @ledgerhq/wallet-analytics@0.5.7-next.0
  - @ledgerhq/wallet-pnl@0.10.1-next.0
  - @ledgerhq/device-core@0.11.25-next.0
  - @ledgerhq/live-signer-evm@0.24.7-next.0
  - @features/flow-account-detail@0.5.1-next.0
  - @features/flow-large-screen-upsell@2.5.1-next.0
  - @features/flow-portfolio-services-entry-points@0.3.2-next.0
  - @features/platform-feature-flags@0.13.1-next.0
  - @features/platform-feature-flags-firebase@0.1.6-next.0
  - @domain/api-account-data@0.6.1-next.0
  - @domain/entity-account@0.4.1-next.0
  - @domain/entity-account-balance@0.3.2-next.0
  - @domain/entity-account-balance-history@0.3.1-next.0
  - @domain/entity-account-data@0.6.1-next.0
  - @domain/entity-account-operation@0.3.1-next.0
  - @domain/entity-account-receive@0.1.1-next.0
  - @features/flow-pay-card@0.9.2-next.0
  - @features/flow-pay-card-assets@0.7.2-next.0
  - @features/platform-card@0.10.1-next.0
  - @ledgerhq/live-signer-tron@0.2.7-next.0
  - @features/platform-predictions@0.4.2-next.0
  - @features/flow-fear-and-greed@0.6.1-next.0
  - @features/platform-pay-analytics@0.4.1-next.0
  - @shared/analytics-react@0.5.1-next.0
  - @features/flow-app-longer-password@0.1.5-next.0
  - @features/flow-app-password-setup@0.2.2-next.0
  - @features/flow-app-unlock@0.2.3-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-account-detail-balance-summary@0.1.0
  - @features/flow-analytics-consent@0.2.15-next.0
  - @features/flow-contacts@0.18.2-next.0
  - @features/flow-contacts-add-contact@0.10.3-next.0
  - @features/flow-contacts-delete-address@0.4.3-next.0
  - @features/flow-contacts-delete-contact@0.5.3-next.0
  - @features/flow-contacts-edit-address@0.8.1-next.0
  - @features/flow-contacts-edit-contact@0.9.3-next.0
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-contacts-list@0.12.3-next.0
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @features/flow-pay-deposit@0.7.1-next.0
  - @features/flow-pay-request@0.11.1-next.0
  - @features/platform-aggregated-assets@0.7.2-next.0
  - @domain/entity-contact@0.13.1-next.0
  - @features/platform-content-ab-tests@0.2.6-next.0

## 4.29.0

### Minor Changes

- [#24706](https://github.com/LedgerHQ/ledger-live/pull/24706) [`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Remove the `llmAccountListUI` feature flag: the accounts list is always on, and its legacy fallbacks are deleted.

- [#24839](https://github.com/LedgerHQ/ledger-live/pull/24839) [`2ffe35c`](https://github.com/LedgerHQ/ledger-live/commit/2ffe35c80ed010df56d644ee2178a8994ee98be3) Thanks [@deepyjr](https://github.com/deepyjr)! - Leave room around the chart max and min labels so the scrubber overlay covers them whole

- [#24709](https://github.com/LedgerHQ/ledger-live/pull/24709) [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Read desktop and mobile dust filtering flags through the platform feature-flags hook and selector

- [#24542](https://github.com/LedgerHQ/ledger-live/pull/24542) [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252) Thanks [@may01](https://github.com/may01)! - Do not require the account's app on the device when a live app signs a PSBT with an allowed derived app

- [#24723](https://github.com/LedgerHQ/ledger-live/pull/24723) [`787c324`](https://github.com/LedgerHQ/ledger-live/commit/787c324ff37c5c57a37ac7b08adfe60988fd579c) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Agent Intent entry points on mobile: an Agents tab and a Manage your agents card in My Wallet

- [#24738](https://github.com/LedgerHQ/ledger-live/pull/24738) [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the intro karaoke to a new (unseeded) device before the checks. Each tap shows the next phrase. On a Nano S, Nano S Plus or Nano X with the counterfeit flag on, the last button opens the counterfeit warning first.

  `send` from `useDeviceOnboardingActor` now returns whether the machine took the event, so a caller can let the user retry (for example after a device lock).

- [#24598](https://github.com/LedgerHQ/ledger-live/pull/24598) [`aad85d9`](https://github.com/LedgerHQ/ledger-live/commit/aad85d9b042986dedf9122aaa6f32b1c99fbd4d9) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(rn-upgrade): bump bottom-sheet to 5.2.7 (LIVE-40458)

  Bottom-sheet 5.2.7 guards useBoundingClientRect against a missing unstable_getBoundingClientRect, which React Native 0.86 removes. No change on the current React Native 0.81.

- [#24558](https://github.com/LedgerHQ/ledger-live/pull/24558) [`dc295d0`](https://github.com/LedgerHQ/ledger-live/commit/dc295d0bf733a21897b23c810b9b9c1f44343f4d) Thanks [@deepyjr](https://github.com/deepyjr)! - Filter the mobile Analytics balance, chart and PnL by asset and account behind the account detail flag. The native filter sheet scrolls when it lists many options, and the chart range pill starts on the selected range.

- [#24634](https://github.com/LedgerHQ/ledger-live/pull/24634) [`31c94a3`](https://github.com/LedgerHQ/ledger-live/commit/31c94a368308746f3a8732fc2b855ad5c5bed2f2) Thanks [@deepyjr](https://github.com/deepyjr)! - Track the Analytics banner on the account page: its visibility on Page Account and its CTA click

- [#24642](https://github.com/LedgerHQ/ledger-live/pull/24642) [`fc42919`](https://github.com/LedgerHQ/ledger-live/commit/fc429196afa70da2b727fbd76e58752c7d02b795) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Reuse Device Intent Executor sheets in the device onboarding genuine check and counterfeit warning, and ask for confirmation before leaving the checks of an already set up device

- [#24604](https://github.com/LedgerHQ/ledger-live/pull/24604) [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a Receive DevTools tool to toggle the newReceiveFlow feature flag and its excluded families

- [#24646](https://github.com/LedgerHQ/ledger-live/pull/24646) [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics balance and chart when the countervalue is a crypto

- [#24674](https://github.com/LedgerHQ/ledger-live/pull/24674) [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `receive` account data kind: on which address an account receives and how the device confirms it, read by the full-sync source. The branded `Address` moves from `@domain/entity-account-operation` to `@domain/entity-account-descriptor`, next to the new `DerivationPathSchema`

- [#24614](https://github.com/LedgerHQ/ledger-live/pull/24614) [`de28165`](https://github.com/LedgerHQ/ledger-live/commit/de28165849281e54355fcb1894bf904c2125b2eb) Thanks [@semeano](https://github.com/semeano)! - Add the Alpen mainnet EVM config and move Alpen Testnet to the Ledger node and explorer, through @ledgerhq/coin-evm 16.4.2

- [#24701](https://github.com/LedgerHQ/ledger-live/pull/24701) [`af38489`](https://github.com/LedgerHQ/ledger-live/commit/af38489f16b0972ffdccb5275ca73b3fb9d7d2c9) Thanks [@lewisd5](https://github.com/lewisd5)! - Remove the unused JitPack substitution for `input-mask-android` from the Android build

- [#24767](https://github.com/LedgerHQ/ledger-live/pull/24767) [`f2e613b`](https://github.com/LedgerHQ/ledger-live/commit/f2e613b70e913c959c18c6e0f7062faa91d136d1) Thanks [@lewisd5](https://github.com/lewisd5)! - Stop the Android build from querying the Sonatype snapshots repository that React Native adds for nightlies

- [#24589](https://github.com/LedgerHQ/ledger-live/pull/24589) [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Scale BigNumber amounts down by a power of ten with `shiftedBy` instead of `div`, so the result no longer depends on the global `DECIMAL_PLACES`

- [#24064](https://github.com/LedgerHQ/ledger-live/pull/24064) [`0e38b3f`](https://github.com/LedgerHQ/ledger-live/commit/0e38b3f11db50e89e09aab07536cd90f09b68caa) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(braze): bump react-native sdk 18.0.0 to 24.0.0 (LIVE-37324)

- [#24798](https://github.com/LedgerHQ/ledger-live/pull/24798) [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the receive verify hint state from `@features/flow-pay-request/state` to `@features/flow-receive/state`

- [#24859](https://github.com/LedgerHQ/ledger-live/pull/24859) [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive family contract: notices, support and unsupported device models of the new receive address screen per coin family

- [#24766](https://github.com/LedgerHQ/ledger-live/pull/24766) [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Emit an `addressDisplayed` verify-address intent state once the address request is sent to the device

- [#24763](https://github.com/LedgerHQ/ledger-live/pull/24763) [`2734bf4`](https://github.com/LedgerHQ/ledger-live/commit/2734bf48a141d35b8df665e6112bb01c2fc203ec) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the analytics filter sheet header pinned and stop the list from bouncing

- [#24615](https://github.com/LedgerHQ/ledger-live/pull/24615) [`b6b1006`](https://github.com/LedgerHQ/ledger-live/commit/b6b100678077c98edb5ddd441d5ede9359af55f0) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Fix the new send flow dropping a signed transaction when the account syncs during device signing: the signature screen keeps the request it opened with.

- [#24834](https://github.com/LedgerHQ/ledger-live/pull/24834) [`0603bb5`](https://github.com/LedgerHQ/ledger-live/commit/0603bb5cc8189638776dba2cdc4c65eff0ae6fa6) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Move the waiting and connecting views of the Device Intent Executor to `mvvm/components/DeviceConnection`, so that the device list can reuse them. The waiting view takes a `Device`, the connecting view takes no props, and neither does tracking. The executor keeps thin containers that add the screen tracking. The UI and the analytics events are unchanged.

- [#24658](https://github.com/LedgerHQ/ledger-live/pull/24658) [`290b15d`](https://github.com/LedgerHQ/ledger-live/commit/290b15d0cc602adae6c32ed101a7abecb33eb700) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Show Hedera add-account guidance when every scanned account is already imported, and keep other Bitcoin address types selectable when an empty one already exists.

- [#24426](https://github.com/LedgerHQ/ledger-live/pull/24426) [`889d797`](https://github.com/LedgerHQ/ledger-live/commit/889d79710ad4d15f8ad6465021254b508f53b34d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop react-native-randombytes: the `crypto` polyfill is now crypto-browserify, backed by `crypto.getRandomValues` from expo-crypto

- [#24582](https://github.com/LedgerHQ/ledger-live/pull/24582) [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Count internal native receives in asset cost basis

- [#24592](https://github.com/LedgerHQ/ledger-live/pull/24592) [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync intents DevTool, which runs the add member and remove member intents on the Device Intent Executor of each app and logs every job state, with the app renderers, executor wrappers and session SDK it needs

- [#24665](https://github.com/LedgerHQ/ledger-live/pull/24665) [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193) Thanks [@ysitbon](https://github.com/ysitbon)! - Build every Ledger Sync session SDK with the setup of the app's cached SDK, the one the wallet sync loop uses, through a shared `sessionWithDevice` adapter, so a member added on the device is known to the sync loop even when the flag environment arrives after the app started; the intents DevTool lists members with the app SDK again

- [#24711](https://github.com/LedgerHQ/ledger-live/pull/24711) [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927) Thanks [@LL782](https://github.com/LL782)! - Remove the `llmMmkvMigration` flag, the storage rollback state and the storage performance overlay. The AsyncStorage to MMKV migration still runs from the Portfolio screen

- [#24758](https://github.com/LedgerHQ/ledger-live/pull/24758) [`c25d4ba`](https://github.com/LedgerHQ/ledger-live/commit/c25d4ba8f7de520cfbc2f964e40f60cd407882db) Thanks [@LL782](https://github.com/LL782)! - New installs start on MMKV and skip the AsyncStorage to MMKV migration

- [#24690](https://github.com/LedgerHQ/ledger-live/pull/24690) [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251) Thanks [@ysitbon](https://github.com/ysitbon)! - Run the Ledger Sync activation and instance removal device steps on the Device Intent Executor behind the `lwmLedgerSyncDie` flag, with an optional `onInitialResponse` input on the add member intent

- [#24649](https://github.com/LedgerHQ/ledger-live/pull/24649) [`d56bb00`](https://github.com/LedgerHQ/ledger-live/commit/d56bb00c4d1817b56062a0a36d794b18878910bd) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the Ledger OS update decision screen to device onboarding checks: closing the update drawer no longer skips the update, and Install or Skip are offered instead

- [#24593](https://github.com/LedgerHQ/ledger-live/pull/24593) [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a) Thanks [@deepyjr](https://github.com/deepyjr)! - Gate the Account Detail Analytics banner with the `accountDetail` `analyticsBanner` param, send it to analytics and keep the banner until it is closed

- [#24372](https://github.com/LedgerHQ/ledger-live/pull/24372) [`39b8762`](https://github.com/LedgerHQ/ledger-live/commit/39b87620fce0f123406907372d8250713b0e9416) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Show the Perps deposit errors

- [#24707](https://github.com/LedgerHQ/ledger-live/pull/24707) [`7133d63`](https://github.com/LedgerHQ/ledger-live/commit/7133d632892e8781260212f90e0a2cb4ed5bc885) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Track the Perps withdraw signing failure, the submit, its failure and its settlement on desktop and mobile

- [#24825](https://github.com/LedgerHQ/ledger-live/pull/24825) [`db7418a`](https://github.com/LedgerHQ/ledger-live/commit/db7418ab935c334687af009587df815434f2269a) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(die): make the device deprecation screen text readable in the desktop Device Intent Executor dialog and say Ledger Wallet instead of Ledger Live

- [#24689](https://github.com/LedgerHQ/ledger-live/pull/24689) [`393695d`](https://github.com/LedgerHQ/ledger-live/commit/393695db90c73639ddf7e8d38dc2cf88dad19064) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Hide blocked and unregistered Polkadot validators from the nomination list and reject them before signing

- [#24473](https://github.com/LedgerHQ/ledger-live/pull/24473) [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions DevTool on desktop and mobile to inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup. `@domain/entity-predictions` gets `resetPredictionsIntroSeen`

- [#24769](https://github.com/LedgerHQ/ledger-live/pull/24769) [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a search field to the analytics asset filter on mobile and desktop, and fix the spacing between the filters and the chart on mobile

- [#24827](https://github.com/LedgerHQ/ledger-live/pull/24827) [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Match devices with one findMatchingDevice for connectDevice and the known devices, a BLE match by id before a match by name

- [#24576](https://github.com/LedgerHQ/ledger-live/pull/24576) [`f245cd8`](https://github.com/LedgerHQ/ledger-live/commit/f245cd8f2d3f9b01cfd1833e0da985f73e4d08ac) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Write the startup events and the App startup time to the device log as soon as the startup is over

- [#24684](https://github.com/LedgerHQ/ledger-live/pull/24684) [`91c426d`](https://github.com/LedgerHQ/ledger-live/commit/91c426dc2c52c2250b2929482d93791c558637cb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding flow to its own root route so the iOS swipe can no longer close it and break the portfolio Connect button

- [#24519](https://github.com/LedgerHQ/ledger-live/pull/24519) [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - List perps withdrawals in the swap history, anchored to their payout transaction, and show their payout and Hyperliquid fees on the swap status screen. Keep unknown fields in the perps withdraw payload so the SwapKit submit gets it back unmodified

- [#24627](https://github.com/LedgerHQ/ledger-live/pull/24627) [`92d94b0`](https://github.com/LedgerHQ/ledger-live/commit/92d94b093d8175db88158507d9127dde78e2bec6) Thanks [@lewisd5](https://github.com/lewisd5)! - Inline the package.json version into Detox JS bundles instead of stamping the native version files

- [#24747](https://github.com/LedgerHQ/ledger-live/pull/24747) [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each balance history point in the fiat a query asks for, at its date, with the `countervalue` query

- [#23822](https://github.com/LedgerHQ/ledger-live/pull/23822) [`d4274a3`](https://github.com/LedgerHQ/ledger-live/commit/d4274a341d27324111cef1dec5a30f69211059d9) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Log startup events when the store is ready, the boot remote flags fetch settles, each app readiness condition is met or the readiness wait times out, and the countervalues sync starts and its first load ends

- [#24833](https://github.com/LedgerHQ/ledger-live/pull/24833) [`c0ec0d4`](https://github.com/LedgerHQ/ledger-live/commit/c0ec0d42b96eb3f7885d594403161435a702c973) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Export the connectNewDevice mobile dependencies and let a parent render ConnectNewDeviceView

- [#24643](https://github.com/LedgerHQ/ledger-live/pull/24643) [`10216dd`](https://github.com/LedgerHQ/ledger-live/commit/10216dd420daf71018cbcdcf2e172f9355a62830) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.1`
  - Updated `@rsdoctor/core` to `2.0.2`
  - Updated `@rslib/core` to `1.0.6`
  - Updated `@rspack/cli` to `2.3.1`
  - Updated `@rspack/core` to `2.3.1`

- [#24648](https://github.com/LedgerHQ/ledger-live/pull/24648) [`431165e`](https://github.com/LedgerHQ/ledger-live/commit/431165efb50051c4359808f8ee1ceb1ef7566bbd) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.72.1

  - Updated `@typescript-eslint/parser` to `8.72.1`

- [#24651](https://github.com/LedgerHQ/ledger-live/pull/24651) [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the contact address ENS notice visible while an edited ENS name is revalidated, so the modal no longer blinks on each keystroke.

- [#24597](https://github.com/LedgerHQ/ledger-live/pull/24597) [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Account Detail Analytics banner only to installations that had completed onboarding with a device before the rollout, through a one-time persisted eligibility snapshot

- [#24560](https://github.com/LedgerHQ/ledger-live/pull/24560) [`36434e9`](https://github.com/LedgerHQ/ledger-live/commit/36434e9206d26b18895fd2b4f777d60aaf581b08) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Reuse a recent BTC sync for quotes and show the fee estimation failure on the Perps deposit form

- [#24722](https://github.com/LedgerHQ/ledger-live/pull/24722) [`e16dd7f`](https://github.com/LedgerHQ/ledger-live/commit/e16dd7f37ca1c21cf1f399d372c62779943b1d1d) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add the XRP add token flow and its receive alert on mobile, behind `enabledTokenStandards`

- [#24735](https://github.com/LedgerHQ/ledger-live/pull/24735) [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add the `OPT_EDIT` operation type and `BridgeApi.tokenOptParentRow`. XRP tokens: opt-in and opt-out history rows keep their type, a pending edit is an `OPT_EDIT`, IOU device review fields, IOU amounts from fiat or the 25/50/75 % buttons rounded to 16 significant digits, error texts, send errors on the LWD amount step, and LWD Token settings messages for a limit of 0 and a limit below the balance

### Patch Changes

- Updated dependencies [[`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a), [`4d9a494`](https://github.com/LedgerHQ/ledger-live/commit/4d9a4949a9c03da89241f0163325940217762f7e), [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99), [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252), [`1d97ca7`](https://github.com/LedgerHQ/ledger-live/commit/1d97ca78b8e326c5bdd1af98199dd9e9aa06b4c5), [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc), [`247192c`](https://github.com/LedgerHQ/ledger-live/commit/247192c9749878964e439084cc15dbf79b6784a2), [`dc295d0`](https://github.com/LedgerHQ/ledger-live/commit/dc295d0bf733a21897b23c810b9b9c1f44343f4d), [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf), [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f), [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`45f0819`](https://github.com/LedgerHQ/ledger-live/commit/45f081972c38225dfed314c9d8313cd510629a85), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b), [`d1e1f5f`](https://github.com/LedgerHQ/ledger-live/commit/d1e1f5f156ff95ae5fd7ebdeaec3b5d628d671b7), [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2), [`d5d2516`](https://github.com/LedgerHQ/ledger-live/commit/d5d2516e82d0ee1984fcff0357cc0406eca91c48), [`429170c`](https://github.com/LedgerHQ/ledger-live/commit/429170c6f969a90517696f2d750fc853be91e378), [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7), [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c), [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1), [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9), [`2734bf4`](https://github.com/LedgerHQ/ledger-live/commit/2734bf48a141d35b8df665e6112bb01c2fc203ec), [`4ce1aca`](https://github.com/LedgerHQ/ledger-live/commit/4ce1acad62b9bb4b186a6fba14fce381b699d2c2), [`2ccdc0f`](https://github.com/LedgerHQ/ledger-live/commit/2ccdc0f0b1020daca45dfbd1444a79e2aae0bd36), [`c3dcfd8`](https://github.com/LedgerHQ/ledger-live/commit/c3dcfd821153bf18896eb4a63bb2ed40c55e310b), [`e0cae47`](https://github.com/LedgerHQ/ledger-live/commit/e0cae4765262eb5e58de7b20d348907a4f5a5ccc), [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2), [`3374abb`](https://github.com/LedgerHQ/ledger-live/commit/3374abbb9491f94fb98417b696b4e30c1bced021), [`d593a3d`](https://github.com/LedgerHQ/ledger-live/commit/d593a3d4a21bcdc6e28a193521b949c1323a4a5b), [`13a6d68`](https://github.com/LedgerHQ/ledger-live/commit/13a6d687f486e1fcb3001a15f437a84b26ea5609), [`0413ec3`](https://github.com/LedgerHQ/ledger-live/commit/0413ec3d26b430e0e39a49c3f19cbead2317f855), [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24), [`20484fe`](https://github.com/LedgerHQ/ledger-live/commit/20484fead9eccb0988ed9363466d2dbdd5b3efea), [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806), [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193), [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927), [`f03b96e`](https://github.com/LedgerHQ/ledger-live/commit/f03b96ed3d72e7404eebe2b8b12e42833cf55a1b), [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251), [`e2bb865`](https://github.com/LedgerHQ/ledger-live/commit/e2bb865733ba1ac054b9c35d02cd94fe91ae212e), [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a), [`bd2a285`](https://github.com/LedgerHQ/ledger-live/commit/bd2a285f8548c8cda16cf8960c71fbb82513e18a), [`8d68514`](https://github.com/LedgerHQ/ledger-live/commit/8d6851405315262fdb54a003dcad1d07f2010c31), [`ec49c1a`](https://github.com/LedgerHQ/ledger-live/commit/ec49c1aedabd57b76987f1bd265800fd916772bc), [`83d314d`](https://github.com/LedgerHQ/ledger-live/commit/83d314dcad271f5c7bdc2cf04eea1a37d94f3b5a), [`1ec8aa8`](https://github.com/LedgerHQ/ledger-live/commit/1ec8aa83633767ab20807fea41b76025fd000222), [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9), [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5), [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697), [`4a749db`](https://github.com/LedgerHQ/ledger-live/commit/4a749db93ffbb57b2296315869df761a6a2ed6ec), [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc), [`5c70ad0`](https://github.com/LedgerHQ/ledger-live/commit/5c70ad082840b169ae8a22d196fcc765b779575b), [`91056c1`](https://github.com/LedgerHQ/ledger-live/commit/91056c17c325bf042f6449c3ed74412adcb84899), [`1f907a7`](https://github.com/LedgerHQ/ledger-live/commit/1f907a7d358d3778339fedf84e2ba679d214f9c9), [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03), [`c0ec0d4`](https://github.com/LedgerHQ/ledger-live/commit/c0ec0d42b96eb3f7885d594403161435a702c973), [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3), [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c), [`88c94ff`](https://github.com/LedgerHQ/ledger-live/commit/88c94ffe78402e1789ee70aa8cf1d0cbfeef1aef), [`e0e1e67`](https://github.com/LedgerHQ/ledger-live/commit/e0e1e6706c6cee74a920b296587dfb32c2569ccc), [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab), [`51ce5a0`](https://github.com/LedgerHQ/ledger-live/commit/51ce5a05e95dc02ce0eccc5f9d043d556ba43bbf), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @shared/feature-flags@0.31.0
  - @ledgerhq/types-live@6.132.0
  - @shared/trend@0.2.0
  - @features/platform-feature-flags@0.13.0
  - @ledgerhq/coin-bitcoin@1.3.0
  - @features/flow-agent-intent-entry-points@0.2.0
  - @features/platform-device-onboarding@0.6.0
  - @shared/ui-karaoke@0.2.0
  - @features/flow-account-analytics@0.3.0
  - @devtools/bindings@0.16.0
  - @devtools/shell@0.15.0
  - @domain/api-account-data@0.6.0
  - @features/platform-account-source-coin-module@0.3.0
  - @domain/entity-account@0.4.0
  - @ledgerhq/coin-stacks@0.37.0
  - @features/flow-account-detail@0.5.0
  - @domain/entity-account-receive@0.1.0
  - @domain/entity-account-data@0.6.0
  - @domain/entity-account-operation@0.3.0
  - @domain/entity-client-identity@0.6.0
  - @features/platform-currencies@0.14.0
  - @ledgerhq/ledger-wallet-framework@3.12.0
  - @shared/ui-info-state@0.8.0
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-receive@0.2.0
  - @features/flow-pay-request@0.11.0
  - @features/platform-intent-verify-address@0.4.0
  - @features/platform-card@0.10.0
  - @shared/clipboard@0.2.0
  - @features/platform-device-action-content@0.5.0
  - @ledgerhq/live-dmk-shared@0.40.0
  - @features/flow-fear-and-greed@0.6.0
  - @ledgerhq/wallet-pnl@0.10.0
  - @features/flow-large-screen-upsell@2.5.0
  - @features/platform-intent-wallet-sync@0.3.0
  - @shared/env@0.14.0
  - @shared/lottie@0.2.0
  - @shared/network-status@0.1.0
  - @features/flow-pay-bank-transfer@0.5.0
  - @features/flow-pay-card-auth@0.13.0
  - @features/flow-pay-deposit@0.7.0
  - @features/flow-pay-feature-tour@0.10.0
  - @domain/entity-predictions@0.4.0
  - @features/flow-predictions@0.3.0
  - @ledgerhq/live-dmk-mobile@0.35.0
  - @ledgerhq/coin-canton@2.0.0
  - @features/platform-device-intent@5.5.0
  - @domain/entity-account-balance-history@0.3.0
  - @domain/api-market-countervalues@0.4.0
  - @features/platform-contacts@0.13.0
  - @features/flow-contacts-add-address@0.10.0
  - @features/flow-contacts-edit-address@0.8.0
  - @ledgerhq/live-dmk-speculos@0.13.0
  - @features/flow-contacts-detail@0.5.0
  - @features/flow-portfolio-services-entry-points@0.3.1
  - @features/platform-feature-flags-firebase@0.1.5
  - @ledgerhq/coin-casper@3.8.1
  - @ledgerhq/coin-concordium@1.8.1
  - @ledgerhq/coin-filecoin@2.7.1
  - @ledgerhq/coin-multiversx@1.6.1
  - @ledgerhq/device-core@0.11.24
  - @ledgerhq/live-send@0.2.1
  - @ledgerhq/live-signer-evm@0.24.6
  - @ledgerhq/live-wallet@1.2.1
  - @ledgerhq/transaction-observability@0.6.3
  - @ledgerhq/wallet-analytics@0.5.6
  - @features/flow-analytics-consent@0.2.14
  - @domain/entity-account-balance@0.3.1
  - @domain/entity-account-name@0.4.1
  - @domain/entity-starred-account@0.1.1
  - @domain/api-push-devices@0.3.1
  - @features/flow-account-detail-settings@0.3.2
  - @features/flow-app-longer-password@0.1.4
  - @features/flow-app-password-removal@0.2.2
  - @features/flow-app-protection-prompt@0.1.4
  - @features/flow-app-unlock@0.2.2
  - @features/flow-device-mock-server@0.1.1
  - @features/flow-pay-card-transactions@0.7.3
  - @ledgerhq/live-signer-tron@0.2.6
  - @domain/api-aggregated-assets@0.7.1
  - @features/platform-aggregated-assets@0.7.1
  - @features/platform-env@0.4.6
  - @features/flow-pay-card@0.9.1
  - @features/flow-pay-card-assets@0.7.1
  - @features/flow-pay-card-details@0.11.1
  - @features/platform-predictions@0.4.1
  - @features/platform-market-countervalues@0.5.1
  - @features/flow-contacts@0.18.1
  - @features/flow-contacts-add-contact@0.10.2
  - @features/flow-contacts-delete-address@0.4.2
  - @features/flow-contacts-delete-contact@0.5.2
  - @features/flow-contacts-edit-contact@0.9.2
  - @features/flow-contacts-list@0.12.2
  - @features/flow-pay-contact@0.9.1
  - @features/flow-account-detail-balance-summary@0.1.0
  - @features/flow-account-detail-delegations@0.3.0
  - @features/flow-account-detail-hero@0.4.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-app-availability@0.3.2
  - @features/flow-app-password-setup@0.2.1
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @features/flow-pay-balance@0.10.0
  - @features/flow-pay-card-widget@0.7.0
  - @features/platform-content-ab-tests@0.2.5

## 4.29.0-next.0

### Minor Changes

- [#24706](https://github.com/LedgerHQ/ledger-live/pull/24706) [`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Remove the `llmAccountListUI` feature flag: the accounts list is always on, and its legacy fallbacks are deleted.

- [#24839](https://github.com/LedgerHQ/ledger-live/pull/24839) [`2ffe35c`](https://github.com/LedgerHQ/ledger-live/commit/2ffe35c80ed010df56d644ee2178a8994ee98be3) Thanks [@deepyjr](https://github.com/deepyjr)! - Leave room around the chart max and min labels so the scrubber overlay covers them whole

- [#24709](https://github.com/LedgerHQ/ledger-live/pull/24709) [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Read desktop and mobile dust filtering flags through the platform feature-flags hook and selector

- [#24542](https://github.com/LedgerHQ/ledger-live/pull/24542) [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252) Thanks [@may01](https://github.com/may01)! - Do not require the account's app on the device when a live app signs a PSBT with an allowed derived app

- [#24723](https://github.com/LedgerHQ/ledger-live/pull/24723) [`787c324`](https://github.com/LedgerHQ/ledger-live/commit/787c324ff37c5c57a37ac7b08adfe60988fd579c) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Agent Intent entry points on mobile: an Agents tab and a Manage your agents card in My Wallet

- [#24738](https://github.com/LedgerHQ/ledger-live/pull/24738) [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the intro karaoke to a new (unseeded) device before the checks. Each tap shows the next phrase. On a Nano S, Nano S Plus or Nano X with the counterfeit flag on, the last button opens the counterfeit warning first.

  `send` from `useDeviceOnboardingActor` now returns whether the machine took the event, so a caller can let the user retry (for example after a device lock).

- [#24598](https://github.com/LedgerHQ/ledger-live/pull/24598) [`aad85d9`](https://github.com/LedgerHQ/ledger-live/commit/aad85d9b042986dedf9122aaa6f32b1c99fbd4d9) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(rn-upgrade): bump bottom-sheet to 5.2.7 (LIVE-40458)

  Bottom-sheet 5.2.7 guards useBoundingClientRect against a missing unstable_getBoundingClientRect, which React Native 0.86 removes. No change on the current React Native 0.81.

- [#24558](https://github.com/LedgerHQ/ledger-live/pull/24558) [`dc295d0`](https://github.com/LedgerHQ/ledger-live/commit/dc295d0bf733a21897b23c810b9b9c1f44343f4d) Thanks [@deepyjr](https://github.com/deepyjr)! - Filter the mobile Analytics balance, chart and PnL by asset and account behind the account detail flag. The native filter sheet scrolls when it lists many options, and the chart range pill starts on the selected range.

- [#24634](https://github.com/LedgerHQ/ledger-live/pull/24634) [`31c94a3`](https://github.com/LedgerHQ/ledger-live/commit/31c94a368308746f3a8732fc2b855ad5c5bed2f2) Thanks [@deepyjr](https://github.com/deepyjr)! - Track the Analytics banner on the account page: its visibility on Page Account and its CTA click

- [#24642](https://github.com/LedgerHQ/ledger-live/pull/24642) [`fc42919`](https://github.com/LedgerHQ/ledger-live/commit/fc429196afa70da2b727fbd76e58752c7d02b795) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Reuse Device Intent Executor sheets in the device onboarding genuine check and counterfeit warning, and ask for confirmation before leaving the checks of an already set up device

- [#24604](https://github.com/LedgerHQ/ledger-live/pull/24604) [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a Receive DevTools tool to toggle the newReceiveFlow feature flag and its excluded families

- [#24646](https://github.com/LedgerHQ/ledger-live/pull/24646) [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics balance and chart when the countervalue is a crypto

- [#24674](https://github.com/LedgerHQ/ledger-live/pull/24674) [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `receive` account data kind: on which address an account receives and how the device confirms it, read by the full-sync source. The branded `Address` moves from `@domain/entity-account-operation` to `@domain/entity-account-descriptor`, next to the new `DerivationPathSchema`

- [#24614](https://github.com/LedgerHQ/ledger-live/pull/24614) [`de28165`](https://github.com/LedgerHQ/ledger-live/commit/de28165849281e54355fcb1894bf904c2125b2eb) Thanks [@semeano](https://github.com/semeano)! - Add the Alpen mainnet EVM config and move Alpen Testnet to the Ledger node and explorer, through @ledgerhq/coin-evm 16.4.2

- [#24701](https://github.com/LedgerHQ/ledger-live/pull/24701) [`af38489`](https://github.com/LedgerHQ/ledger-live/commit/af38489f16b0972ffdccb5275ca73b3fb9d7d2c9) Thanks [@lewisd5](https://github.com/lewisd5)! - Remove the unused JitPack substitution for `input-mask-android` from the Android build

- [#24767](https://github.com/LedgerHQ/ledger-live/pull/24767) [`f2e613b`](https://github.com/LedgerHQ/ledger-live/commit/f2e613b70e913c959c18c6e0f7062faa91d136d1) Thanks [@lewisd5](https://github.com/lewisd5)! - Stop the Android build from querying the Sonatype snapshots repository that React Native adds for nightlies

- [#24589](https://github.com/LedgerHQ/ledger-live/pull/24589) [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Scale BigNumber amounts down by a power of ten with `shiftedBy` instead of `div`, so the result no longer depends on the global `DECIMAL_PLACES`

- [#24064](https://github.com/LedgerHQ/ledger-live/pull/24064) [`0e38b3f`](https://github.com/LedgerHQ/ledger-live/commit/0e38b3f11db50e89e09aab07536cd90f09b68caa) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(braze): bump react-native sdk 18.0.0 to 24.0.0 (LIVE-37324)

- [#24798](https://github.com/LedgerHQ/ledger-live/pull/24798) [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the receive verify hint state from `@features/flow-pay-request/state` to `@features/flow-receive/state`

- [#24859](https://github.com/LedgerHQ/ledger-live/pull/24859) [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive family contract: notices, support and unsupported device models of the new receive address screen per coin family

- [#24766](https://github.com/LedgerHQ/ledger-live/pull/24766) [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Emit an `addressDisplayed` verify-address intent state once the address request is sent to the device

- [#24763](https://github.com/LedgerHQ/ledger-live/pull/24763) [`2734bf4`](https://github.com/LedgerHQ/ledger-live/commit/2734bf48a141d35b8df665e6112bb01c2fc203ec) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the analytics filter sheet header pinned and stop the list from bouncing

- [#24615](https://github.com/LedgerHQ/ledger-live/pull/24615) [`b6b1006`](https://github.com/LedgerHQ/ledger-live/commit/b6b100678077c98edb5ddd441d5ede9359af55f0) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Fix the new send flow dropping a signed transaction when the account syncs during device signing: the signature screen keeps the request it opened with.

- [#24834](https://github.com/LedgerHQ/ledger-live/pull/24834) [`0603bb5`](https://github.com/LedgerHQ/ledger-live/commit/0603bb5cc8189638776dba2cdc4c65eff0ae6fa6) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Move the waiting and connecting views of the Device Intent Executor to `mvvm/components/DeviceConnection`, so that the device list can reuse them. The waiting view takes a `Device`, the connecting view takes no props, and neither does tracking. The executor keeps thin containers that add the screen tracking. The UI and the analytics events are unchanged.

- [#24658](https://github.com/LedgerHQ/ledger-live/pull/24658) [`290b15d`](https://github.com/LedgerHQ/ledger-live/commit/290b15d0cc602adae6c32ed101a7abecb33eb700) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Show Hedera add-account guidance when every scanned account is already imported, and keep other Bitcoin address types selectable when an empty one already exists.

- [#24426](https://github.com/LedgerHQ/ledger-live/pull/24426) [`889d797`](https://github.com/LedgerHQ/ledger-live/commit/889d79710ad4d15f8ad6465021254b508f53b34d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop react-native-randombytes: the `crypto` polyfill is now crypto-browserify, backed by `crypto.getRandomValues` from expo-crypto

- [#24582](https://github.com/LedgerHQ/ledger-live/pull/24582) [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Count internal native receives in asset cost basis

- [#24592](https://github.com/LedgerHQ/ledger-live/pull/24592) [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync intents DevTool, which runs the add member and remove member intents on the Device Intent Executor of each app and logs every job state, with the app renderers, executor wrappers and session SDK it needs

- [#24665](https://github.com/LedgerHQ/ledger-live/pull/24665) [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193) Thanks [@ysitbon](https://github.com/ysitbon)! - Build every Ledger Sync session SDK with the setup of the app's cached SDK, the one the wallet sync loop uses, through a shared `sessionWithDevice` adapter, so a member added on the device is known to the sync loop even when the flag environment arrives after the app started; the intents DevTool lists members with the app SDK again

- [#24711](https://github.com/LedgerHQ/ledger-live/pull/24711) [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927) Thanks [@LL782](https://github.com/LL782)! - Remove the `llmMmkvMigration` flag, the storage rollback state and the storage performance overlay. The AsyncStorage to MMKV migration still runs from the Portfolio screen

- [#24758](https://github.com/LedgerHQ/ledger-live/pull/24758) [`c25d4ba`](https://github.com/LedgerHQ/ledger-live/commit/c25d4ba8f7de520cfbc2f964e40f60cd407882db) Thanks [@LL782](https://github.com/LL782)! - New installs start on MMKV and skip the AsyncStorage to MMKV migration

- [#24690](https://github.com/LedgerHQ/ledger-live/pull/24690) [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251) Thanks [@ysitbon](https://github.com/ysitbon)! - Run the Ledger Sync activation and instance removal device steps on the Device Intent Executor behind the `lwmLedgerSyncDie` flag, with an optional `onInitialResponse` input on the add member intent

- [#24649](https://github.com/LedgerHQ/ledger-live/pull/24649) [`d56bb00`](https://github.com/LedgerHQ/ledger-live/commit/d56bb00c4d1817b56062a0a36d794b18878910bd) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the Ledger OS update decision screen to device onboarding checks: closing the update drawer no longer skips the update, and Install or Skip are offered instead

- [#24593](https://github.com/LedgerHQ/ledger-live/pull/24593) [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a) Thanks [@deepyjr](https://github.com/deepyjr)! - Gate the Account Detail Analytics banner with the `accountDetail` `analyticsBanner` param, send it to analytics and keep the banner until it is closed

- [#24372](https://github.com/LedgerHQ/ledger-live/pull/24372) [`39b8762`](https://github.com/LedgerHQ/ledger-live/commit/39b87620fce0f123406907372d8250713b0e9416) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Show the Perps deposit errors

- [#24707](https://github.com/LedgerHQ/ledger-live/pull/24707) [`7133d63`](https://github.com/LedgerHQ/ledger-live/commit/7133d632892e8781260212f90e0a2cb4ed5bc885) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Track the Perps withdraw signing failure, the submit, its failure and its settlement on desktop and mobile

- [#24825](https://github.com/LedgerHQ/ledger-live/pull/24825) [`db7418a`](https://github.com/LedgerHQ/ledger-live/commit/db7418ab935c334687af009587df815434f2269a) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(die): make the device deprecation screen text readable in the desktop Device Intent Executor dialog and say Ledger Wallet instead of Ledger Live

- [#24689](https://github.com/LedgerHQ/ledger-live/pull/24689) [`393695d`](https://github.com/LedgerHQ/ledger-live/commit/393695db90c73639ddf7e8d38dc2cf88dad19064) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Hide blocked and unregistered Polkadot validators from the nomination list and reject them before signing

- [#24473](https://github.com/LedgerHQ/ledger-live/pull/24473) [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions DevTool on desktop and mobile to inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup. `@domain/entity-predictions` gets `resetPredictionsIntroSeen`

- [#24769](https://github.com/LedgerHQ/ledger-live/pull/24769) [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a search field to the analytics asset filter on mobile and desktop, and fix the spacing between the filters and the chart on mobile

- [#24827](https://github.com/LedgerHQ/ledger-live/pull/24827) [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Match devices with one findMatchingDevice for connectDevice and the known devices, a BLE match by id before a match by name

- [#24576](https://github.com/LedgerHQ/ledger-live/pull/24576) [`f245cd8`](https://github.com/LedgerHQ/ledger-live/commit/f245cd8f2d3f9b01cfd1833e0da985f73e4d08ac) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Write the startup events and the App startup time to the device log as soon as the startup is over

- [#24684](https://github.com/LedgerHQ/ledger-live/pull/24684) [`91c426d`](https://github.com/LedgerHQ/ledger-live/commit/91c426dc2c52c2250b2929482d93791c558637cb) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Move the device onboarding flow to its own root route so the iOS swipe can no longer close it and break the portfolio Connect button

- [#24519](https://github.com/LedgerHQ/ledger-live/pull/24519) [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - List perps withdrawals in the swap history, anchored to their payout transaction, and show their payout and Hyperliquid fees on the swap status screen. Keep unknown fields in the perps withdraw payload so the SwapKit submit gets it back unmodified

- [#24627](https://github.com/LedgerHQ/ledger-live/pull/24627) [`92d94b0`](https://github.com/LedgerHQ/ledger-live/commit/92d94b093d8175db88158507d9127dde78e2bec6) Thanks [@lewisd5](https://github.com/lewisd5)! - Inline the package.json version into Detox JS bundles instead of stamping the native version files

- [#24747](https://github.com/LedgerHQ/ledger-live/pull/24747) [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each balance history point in the fiat a query asks for, at its date, with the `countervalue` query

- [#23822](https://github.com/LedgerHQ/ledger-live/pull/23822) [`d4274a3`](https://github.com/LedgerHQ/ledger-live/commit/d4274a341d27324111cef1dec5a30f69211059d9) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Log startup events when the store is ready, the boot remote flags fetch settles, each app readiness condition is met or the readiness wait times out, and the countervalues sync starts and its first load ends

- [#24833](https://github.com/LedgerHQ/ledger-live/pull/24833) [`c0ec0d4`](https://github.com/LedgerHQ/ledger-live/commit/c0ec0d42b96eb3f7885d594403161435a702c973) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Export the connectNewDevice mobile dependencies and let a parent render ConnectNewDeviceView

- [#24643](https://github.com/LedgerHQ/ledger-live/pull/24643) [`10216dd`](https://github.com/LedgerHQ/ledger-live/commit/10216dd420daf71018cbcdcf2e172f9355a62830) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.1`
  - Updated `@rsdoctor/core` to `2.0.2`
  - Updated `@rslib/core` to `1.0.6`
  - Updated `@rspack/cli` to `2.3.1`
  - Updated `@rspack/core` to `2.3.1`

- [#24648](https://github.com/LedgerHQ/ledger-live/pull/24648) [`431165e`](https://github.com/LedgerHQ/ledger-live/commit/431165efb50051c4359808f8ee1ceb1ef7566bbd) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.72.1

  - Updated `@typescript-eslint/parser` to `8.72.1`

- [#24651](https://github.com/LedgerHQ/ledger-live/pull/24651) [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the contact address ENS notice visible while an edited ENS name is revalidated, so the modal no longer blinks on each keystroke.

- [#24597](https://github.com/LedgerHQ/ledger-live/pull/24597) [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Account Detail Analytics banner only to installations that had completed onboarding with a device before the rollout, through a one-time persisted eligibility snapshot

- [#24560](https://github.com/LedgerHQ/ledger-live/pull/24560) [`36434e9`](https://github.com/LedgerHQ/ledger-live/commit/36434e9206d26b18895fd2b4f777d60aaf581b08) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Reuse a recent BTC sync for quotes and show the fee estimation failure on the Perps deposit form

- [#24722](https://github.com/LedgerHQ/ledger-live/pull/24722) [`e16dd7f`](https://github.com/LedgerHQ/ledger-live/commit/e16dd7f37ca1c21cf1f399d372c62779943b1d1d) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add the XRP add token flow and its receive alert on mobile, behind `enabledTokenStandards`

- [#24735](https://github.com/LedgerHQ/ledger-live/pull/24735) [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add the `OPT_EDIT` operation type and `BridgeApi.tokenOptParentRow`. XRP tokens: opt-in and opt-out history rows keep their type, a pending edit is an `OPT_EDIT`, IOU device review fields, IOU amounts from fiat or the 25/50/75 % buttons rounded to 16 significant digits, error texts, send errors on the LWD amount step, and LWD Token settings messages for a limit of 0 and a limit below the balance

### Patch Changes

- Updated dependencies [[`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a), [`4d9a494`](https://github.com/LedgerHQ/ledger-live/commit/4d9a4949a9c03da89241f0163325940217762f7e), [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99), [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252), [`1d97ca7`](https://github.com/LedgerHQ/ledger-live/commit/1d97ca78b8e326c5bdd1af98199dd9e9aa06b4c5), [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc), [`247192c`](https://github.com/LedgerHQ/ledger-live/commit/247192c9749878964e439084cc15dbf79b6784a2), [`dc295d0`](https://github.com/LedgerHQ/ledger-live/commit/dc295d0bf733a21897b23c810b9b9c1f44343f4d), [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf), [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f), [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`45f0819`](https://github.com/LedgerHQ/ledger-live/commit/45f081972c38225dfed314c9d8313cd510629a85), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b), [`d1e1f5f`](https://github.com/LedgerHQ/ledger-live/commit/d1e1f5f156ff95ae5fd7ebdeaec3b5d628d671b7), [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2), [`d5d2516`](https://github.com/LedgerHQ/ledger-live/commit/d5d2516e82d0ee1984fcff0357cc0406eca91c48), [`429170c`](https://github.com/LedgerHQ/ledger-live/commit/429170c6f969a90517696f2d750fc853be91e378), [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7), [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c), [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1), [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9), [`2734bf4`](https://github.com/LedgerHQ/ledger-live/commit/2734bf48a141d35b8df665e6112bb01c2fc203ec), [`4ce1aca`](https://github.com/LedgerHQ/ledger-live/commit/4ce1acad62b9bb4b186a6fba14fce381b699d2c2), [`2ccdc0f`](https://github.com/LedgerHQ/ledger-live/commit/2ccdc0f0b1020daca45dfbd1444a79e2aae0bd36), [`c3dcfd8`](https://github.com/LedgerHQ/ledger-live/commit/c3dcfd821153bf18896eb4a63bb2ed40c55e310b), [`e0cae47`](https://github.com/LedgerHQ/ledger-live/commit/e0cae4765262eb5e58de7b20d348907a4f5a5ccc), [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2), [`3374abb`](https://github.com/LedgerHQ/ledger-live/commit/3374abbb9491f94fb98417b696b4e30c1bced021), [`d593a3d`](https://github.com/LedgerHQ/ledger-live/commit/d593a3d4a21bcdc6e28a193521b949c1323a4a5b), [`13a6d68`](https://github.com/LedgerHQ/ledger-live/commit/13a6d687f486e1fcb3001a15f437a84b26ea5609), [`0413ec3`](https://github.com/LedgerHQ/ledger-live/commit/0413ec3d26b430e0e39a49c3f19cbead2317f855), [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24), [`20484fe`](https://github.com/LedgerHQ/ledger-live/commit/20484fead9eccb0988ed9363466d2dbdd5b3efea), [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806), [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193), [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927), [`f03b96e`](https://github.com/LedgerHQ/ledger-live/commit/f03b96ed3d72e7404eebe2b8b12e42833cf55a1b), [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251), [`e2bb865`](https://github.com/LedgerHQ/ledger-live/commit/e2bb865733ba1ac054b9c35d02cd94fe91ae212e), [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a), [`bd2a285`](https://github.com/LedgerHQ/ledger-live/commit/bd2a285f8548c8cda16cf8960c71fbb82513e18a), [`8d68514`](https://github.com/LedgerHQ/ledger-live/commit/8d6851405315262fdb54a003dcad1d07f2010c31), [`ec49c1a`](https://github.com/LedgerHQ/ledger-live/commit/ec49c1aedabd57b76987f1bd265800fd916772bc), [`83d314d`](https://github.com/LedgerHQ/ledger-live/commit/83d314dcad271f5c7bdc2cf04eea1a37d94f3b5a), [`1ec8aa8`](https://github.com/LedgerHQ/ledger-live/commit/1ec8aa83633767ab20807fea41b76025fd000222), [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9), [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5), [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697), [`4a749db`](https://github.com/LedgerHQ/ledger-live/commit/4a749db93ffbb57b2296315869df761a6a2ed6ec), [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc), [`5c70ad0`](https://github.com/LedgerHQ/ledger-live/commit/5c70ad082840b169ae8a22d196fcc765b779575b), [`91056c1`](https://github.com/LedgerHQ/ledger-live/commit/91056c17c325bf042f6449c3ed74412adcb84899), [`1f907a7`](https://github.com/LedgerHQ/ledger-live/commit/1f907a7d358d3778339fedf84e2ba679d214f9c9), [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03), [`c0ec0d4`](https://github.com/LedgerHQ/ledger-live/commit/c0ec0d42b96eb3f7885d594403161435a702c973), [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3), [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c), [`88c94ff`](https://github.com/LedgerHQ/ledger-live/commit/88c94ffe78402e1789ee70aa8cf1d0cbfeef1aef), [`e0e1e67`](https://github.com/LedgerHQ/ledger-live/commit/e0e1e6706c6cee74a920b296587dfb32c2569ccc), [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab), [`51ce5a0`](https://github.com/LedgerHQ/ledger-live/commit/51ce5a05e95dc02ce0eccc5f9d043d556ba43bbf), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @shared/feature-flags@0.31.0-next.0
  - @ledgerhq/types-live@6.132.0-next.0
  - @shared/trend@0.2.0-next.0
  - @features/platform-feature-flags@0.13.0-next.0
  - @ledgerhq/coin-bitcoin@1.3.0-next.0
  - @features/flow-agent-intent-entry-points@0.2.0-next.0
  - @features/platform-device-onboarding@0.6.0-next.0
  - @shared/ui-karaoke@0.2.0-next.0
  - @features/flow-account-analytics@0.3.0-next.0
  - @devtools/bindings@0.16.0-next.0
  - @devtools/shell@0.15.0-next.0
  - @domain/api-account-data@0.6.0-next.0
  - @features/platform-account-source-coin-module@0.3.0-next.0
  - @domain/entity-account@0.4.0-next.0
  - @ledgerhq/coin-stacks@0.37.0-next.0
  - @features/flow-account-detail@0.5.0-next.0
  - @domain/entity-account-receive@0.1.0-next.0
  - @domain/entity-account-data@0.6.0-next.0
  - @domain/entity-account-operation@0.3.0-next.0
  - @domain/entity-client-identity@0.6.0-next.0
  - @features/platform-currencies@0.14.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.12.0-next.0
  - @shared/ui-info-state@0.8.0-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0-next.0
  - @features/flow-receive@0.2.0-next.0
  - @features/flow-pay-request@0.11.0-next.0
  - @features/platform-intent-verify-address@0.4.0-next.0
  - @features/platform-card@0.10.0-next.0
  - @shared/clipboard@0.2.0-next.0
  - @features/platform-device-action-content@0.5.0-next.0
  - @ledgerhq/live-dmk-shared@0.40.0-next.0
  - @features/flow-fear-and-greed@0.6.0-next.0
  - @ledgerhq/wallet-pnl@0.10.0-next.0
  - @features/flow-large-screen-upsell@2.5.0-next.0
  - @features/platform-intent-wallet-sync@0.3.0-next.0
  - @shared/env@0.14.0-next.0
  - @shared/lottie@0.2.0-next.0
  - @shared/network-status@0.1.0-next.0
  - @features/flow-pay-bank-transfer@0.5.0-next.0
  - @features/flow-pay-card-auth@0.13.0-next.0
  - @features/flow-pay-deposit@0.7.0-next.0
  - @features/flow-pay-feature-tour@0.10.0-next.0
  - @domain/entity-predictions@0.4.0-next.0
  - @features/flow-predictions@0.3.0-next.0
  - @ledgerhq/live-dmk-mobile@0.35.0-next.0
  - @ledgerhq/coin-canton@2.0.0-next.0
  - @features/platform-device-intent@5.5.0-next.0
  - @domain/entity-account-balance-history@0.3.0-next.0
  - @domain/api-market-countervalues@0.4.0-next.0
  - @features/platform-contacts@0.13.0-next.0
  - @features/flow-contacts-add-address@0.10.0-next.0
  - @features/flow-contacts-edit-address@0.8.0-next.0
  - @ledgerhq/live-dmk-speculos@0.13.0-next.0
  - @features/flow-contacts-detail@0.5.0-next.0
  - @features/flow-portfolio-services-entry-points@0.3.1-next.0
  - @features/platform-feature-flags-firebase@0.1.5-next.0
  - @ledgerhq/coin-casper@3.8.1-next.0
  - @ledgerhq/coin-concordium@1.8.1-next.0
  - @ledgerhq/coin-filecoin@2.7.1-next.0
  - @ledgerhq/coin-multiversx@1.6.1-next.0
  - @ledgerhq/device-core@0.11.24-next.0
  - @ledgerhq/live-send@0.2.1-next.0
  - @ledgerhq/live-signer-evm@0.24.6-next.0
  - @ledgerhq/live-wallet@1.2.1-next.0
  - @ledgerhq/transaction-observability@0.6.3-next.0
  - @ledgerhq/wallet-analytics@0.5.6-next.0
  - @features/flow-analytics-consent@0.2.14-next.0
  - @domain/entity-account-balance@0.3.1-next.0
  - @domain/entity-account-name@0.4.1-next.0
  - @domain/entity-starred-account@0.1.1-next.0
  - @domain/api-push-devices@0.3.1-next.0
  - @features/flow-account-detail-settings@0.3.2-next.0
  - @features/flow-app-longer-password@0.1.4-next.0
  - @features/flow-app-password-removal@0.2.2-next.0
  - @features/flow-app-protection-prompt@0.1.4-next.0
  - @features/flow-app-unlock@0.2.2-next.0
  - @features/flow-device-mock-server@0.1.1-next.0
  - @features/flow-pay-card-transactions@0.7.3-next.0
  - @ledgerhq/live-signer-tron@0.2.6-next.0
  - @domain/api-aggregated-assets@0.7.1-next.0
  - @features/platform-aggregated-assets@0.7.1-next.0
  - @features/platform-env@0.4.6-next.0
  - @features/flow-pay-card@0.9.1-next.0
  - @features/flow-pay-card-assets@0.7.1-next.0
  - @features/flow-pay-card-details@0.11.1-next.0
  - @features/platform-predictions@0.4.1-next.0
  - @features/platform-market-countervalues@0.5.1-next.0
  - @features/flow-contacts@0.18.1-next.0
  - @features/flow-contacts-add-contact@0.10.2-next.0
  - @features/flow-contacts-delete-address@0.4.2-next.0
  - @features/flow-contacts-delete-contact@0.5.2-next.0
  - @features/flow-contacts-edit-contact@0.9.2-next.0
  - @features/flow-contacts-list@0.12.2-next.0
  - @features/flow-pay-contact@0.9.1-next.0
  - @features/flow-account-detail-balance-summary@0.1.0
  - @features/flow-account-detail-delegations@0.3.0
  - @features/flow-account-detail-hero@0.4.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-app-availability@0.3.2
  - @features/flow-app-password-setup@0.2.1
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @features/flow-pay-balance@0.10.0
  - @features/flow-pay-card-widget@0.7.0
  - @features/platform-content-ab-tests@0.2.5-next.0

## 4.28.0

### Minor Changes

- [#24189](https://github.com/LedgerHQ/ledger-live/pull/24189) [`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Let users pick the network when they swap a multi-network asset from Market or Asset Detail, also when they have no account for it. Show only the networks of the asset itself, so USDC no longer opens an extra asset step. When the drawer keeps only one network, open the account step on that network.

- [#24195](https://github.com/LedgerHQ/ledger-live/pull/24195) [`1fa3701`](https://github.com/LedgerHQ/ledger-live/commit/1fa3701af2b570706605c2f59964e366b289cbf3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail sends the events of its tracking plan, with the same names and properties on both apps

- [#24262](https://github.com/LedgerHQ/ledger-live/pull/24262) [`4bd0f62`](https://github.com/LedgerHQ/ledger-live/commit/4bd0f62b9480e79e7628d0c918b7191f1087f0bd) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(lumen): bump ui-rnative to 0.1.72 for rn 0.86 (LIVE-39312)

  Bump lumen-ui-rnative to 0.1.72, lumen-ui-react to 0.1.69 and lumen-utils-shared to 0.1.19. The new lumen-ui-rnative peer ranges accept react-native 0.86, react-native-worklets 0.10 and expo-haptics 57. Lumen native inputs now expose their label as the TextInput accessibility label and hide the visual label from accessibility, so mobile tests query these inputs with `getByLabelText`.

- [#24412](https://github.com/LedgerHQ/ledger-live/pull/24412) [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Sample `estimateFees` and `validateIntent` successes in `coin_module_call` with a new `preparationSampleRate` param of the `coinObservability` flag (default 0.1): the bridge calls them on every edit of a transaction, so sending each call made them most of the volume. Their failures are still always sent, and `craftTransaction`, `craftRawTransaction`, `craftTransactionData`, `combine` and `broadcast` stay unsampled. Each `coin_module_call` now carries its tier's `sampleRate` and an `inSample` flag, so dashboards can compute unbiased failure rates and estimate volumes from the sample.

- [#24339](https://github.com/LedgerHQ/ledger-live/pull/24339) [`eac050d`](https://github.com/LedgerHQ/ledger-live/commit/eac050d156808c13da83985ec3ebaed0567caa51) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Cardano delegation and balances with the shared Lumen components

- [#24215](https://github.com/LedgerHQ/ledger-live/pull/24215) [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each operation in the fiat a query asks for, at its date, with the `countervalue` query

- [#24235](https://github.com/LedgerHQ/ledger-live/pull/24235) [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Hide the account detail empty state when a receive updates the balance before operations

- [#24557](https://github.com/LedgerHQ/ledger-live/pull/24557) [`5fda2a0`](https://github.com/LedgerHQ/ledger-live/commit/5fda2a074db7f48061c51e74645bf9e8b75ec9e1) Thanks [@deepyjr](https://github.com/deepyjr)! - Let the mobile Analytics chart and PnL sections take their data as props, keeping the Portfolio-wide screen unchanged, and keep room above a flat chart for its value label.

- [#24352](https://github.com/LedgerHQ/ledger-live/pull/24352) [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics introduction on mobile Account Detail: the package exposes the introduction from a universal entry with a native view, and mobile persists its dismissal locally and passes the account scope (account, native asset, Balance) to Analytics.

- [#24393](https://github.com/LedgerHQ/ledger-live/pull/24393) [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the account-detail DevTools tool on mobile to reset the Account Detail Analytics card

- [#24230](https://github.com/LedgerHQ/ledger-live/pull/24230) [`e0ca3f0`](https://github.com/LedgerHQ/ledger-live/commit/e0ca3f0fd09003a0a08ef84d47133e4a7b9abaaa) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Add test ids to the unlock screen Log in button and the post-onboarding hub step descriptions

- [#24443](https://github.com/LedgerHQ/ledger-live/pull/24443) [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Send `network` instead of `currency` and drop `isTokenAccount` on the account detail page events

- [#24226](https://github.com/LedgerHQ/ledger-live/pull/24226) [`d701bc7`](https://github.com/LedgerHQ/ledger-live/commit/d701bc7564f9f479e0cc867ef76ec40b73f5c49c) Thanks [@qperrot](https://github.com/qperrot)! - fix(coin-bitcoin): do not spend the inputs of pending operations

  `prepareTransaction` and `estimateMaxSpendable` exclude the UTXOs spent by the account's own
  pending operations. When the explorer does not report mempool spends, a sync listed them as
  spendable again and the next send was rejected with `txn-mempool-conflict`. An RBF edit keeps
  the inputs of the operation it replaces.

  `addPendingOperation` keeps every pending UTXO operation (those with `extra.inputs`) instead of
  only the latest one, and removes one only when the new operation spends one of its inputs (an RBF
  replacement). Operations of other coins are unchanged.

  `isOldestBitcoinPendingOperation` takes the operation instead of its date: a pending operation
  can be sped up unless it spends an output of another unconfirmed operation of the account. Pending
  sends of unrelated UTXOs no longer block each other's speed-up.

- [#24520](https://github.com/LedgerHQ/ledger-live/pull/24520) [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead) Thanks [@ysitbon](https://github.com/ysitbon)! - Brand `AggregatedAssetId` and `MarketId`, and replace both copies of `dadaIdToMarketId` with the typed `toMarketId` and `parseMarketRef` bridge in `@domain/api-aggregated-assets`

- [#24318](https://github.com/LedgerHQ/ledger-live/pull/24318) [`fb3956b`](https://github.com/LedgerHQ/ledger-live/commit/fb3956b429b34b35b4b6e3e50b14f6d9bdf2d59b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Sign the Perps SwapKit withdrawal on the Ethereum app and submit it on desktop and mobile

- [#24320](https://github.com/LedgerHQ/ledger-live/pull/24320) [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the native devtools with Lumen and the desktop: tiles for the categories, kind and owner tags, one icon per tool, Lumen inputs, one horizontal gutter

- [#24411](https://github.com/LedgerHQ/ledger-live/pull/24411) [`74beafc`](https://github.com/LedgerHQ/ledger-live/commit/74beafc238a4a8e8c6177f5c2943292b11d26df1) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Dev, nightly and RC builds get push notifications from Braze staging: each build now uses its own Braze staging app ("Dev", "Nightly", "RC"), and the iOS simulator always asks for an APNs token

- [#24350](https://github.com/LedgerHQ/ledger-live/pull/24350) [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the supportDeviceApex feature flag: Apex is always listed in onboarding device selection and BLE pairing

- [#24469](https://github.com/LedgerHQ/ledger-live/pull/24469) [`34b5e47`](https://github.com/LedgerHQ/ledger-live/commit/34b5e4788c61e2a284fa3fe63ae8d516f350334e) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Show a success screen at the end of the seeded Ledger Sync offer

- [#24278](https://github.com/LedgerHQ/ledger-live/pull/24278) [`6a9a001`](https://github.com/LedgerHQ/ledger-live/commit/6a9a0019c8b0b9e417ae33a6c067bd8fcdae660c) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(mobile): bump react-native-video to 6.19.3 (LIVE-40457)

- [#24500](https://github.com/LedgerHQ/ledger-live/pull/24500) [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.2.0, `@ledgerhq/devices` 8.19.0, `@ledgerhq/domain-service` 1.10.0, `@ledgerhq/evm-tools` 2.1.0, `@ledgerhq/hw-ledger-key-ring-protocol` 1.1.0, `@ledgerhq/hw-transport` 6.37.0, `@ledgerhq/hw-transport-mocker` 6.36.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.0, `@ledgerhq/live-config` 3.10.0, `@ledgerhq/live-currency-format` 0.17.0, `@ledgerhq/live-env` 4.2.0, `@ledgerhq/live-network` 3.3.0, `@ledgerhq/live-promise` 0.5.0, `@ledgerhq/logs` 6.20.0, `@ledgerhq/psbtv2` 0.7.0).

- [#24167](https://github.com/LedgerHQ/ledger-live/pull/24167) [`cf6fb55`](https://github.com/LedgerHQ/ledger-live/commit/cf6fb5572ea6584c086e2643606a29520aa05863) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(rn-upgrade): restore native startup time with @shared/native-performance (LIVE-40286)

- [#24607](https://github.com/LedgerHQ/ledger-live/pull/24607) [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9) Thanks [@benruseau](https://github.com/benruseau)! - Bump `@ledgerhq/device-management-kit` to 1.11.1 and `@ledgerhq/dmk-ledger-wallet` to 0.9.0, so the OS update restore ends with an out-of-memory status when the app storage restore (0x6733) or the custom lock screen upload (0x5102) runs out of memory

- [#24345](https://github.com/LedgerHQ/ledger-live/pull/24345) [`9edfe90`](https://github.com/LedgerHQ/ledger-live/commit/9edfe903a3a27c99659b2495b1232a996f627d5c) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Fix the empty screen when the `ledgerlive://sync-onboarding` deep link opens the Bluetooth pairing screen before the app onboarding is complete.

- [#24245](https://github.com/LedgerHQ/ledger-live/pull/24245) [`c533e40`](https://github.com/LedgerHQ/ledger-live/commit/c533e40882433c3e9cdc3dcb462ecda5c34beac4) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Add the Perps withdraw summary screen with an auto-refreshing SwapKit quote on desktop and mobile

- [#24346](https://github.com/LedgerHQ/ledger-live/pull/24346) [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Confirm before leaving an unseeded device setup, and keep onboarding incomplete until the end

- [#24472](https://github.com/LedgerHQ/ledger-live/pull/24472) [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Show the 1D market variation for an unchanged account balance

- [#24437](https://github.com/LedgerHQ/ledger-live/pull/24437) [`716dba7`](https://github.com/LedgerHQ/ledger-live/commit/716dba70f24aea647d9b0fcfec75f315afbe9dbc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the legacy currency distribution and always build the asset distribution

- [#24298](https://github.com/LedgerHQ/ledger-live/pull/24298) [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show mobile transaction history and drop the lwmWallet40 operationsList param

- [#24415](https://github.com/LedgerHQ/ledger-live/pull/24415) [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the coin-config DevTool on desktop and mobile to override LiveConfig values. The overrides slice moves to the new @shared/live-config-overrides package, and mobile now keeps the overrides across restarts

- [#24217](https://github.com/LedgerHQ/ledger-live/pull/24217) [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactDetailActionsMenu` moves to the native platform entry `@features/flow-contacts-detail/native` and reads its bottom inset from the sheet context; `ContactDetailActions` becomes internal. The universal entry is one unconditioned `src/index.ts`, `ContactAddressDetailDialog` and `ContactsEditSignerMismatchDialog` each have one props contract, `ContactDetailView` takes `onOpenLedgerWalletAccounts` and `onOpenAddressDetail`, and the web address detail dialog shows a Share tile when `onShareAddress` is set.

- [#24419](https://github.com/LedgerHQ/ledger-live/pull/24419) [`13609b7`](https://github.com/LedgerHQ/ledger-live/commit/13609b7d633fa5df46551be8c7edf934e29e51f2) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Fix Cosmos staking amount screen enabling Continue with stale fees

- [#24370](https://github.com/LedgerHQ/ledger-live/pull/24370) [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4) Thanks [@ysitbon](https://github.com/ysitbon)! - Add `CryptoOrTokenCurrencyIdSchema` and `CryptoOrTokenCurrencyId` to `@domain/entity-currency`, replacing the duplicated `BalanceAssetIdSchema`, `ContactCurrencyIdSchema` and the send flow's local union. Runtime parsing is unchanged.

- [#24575](https://github.com/LedgerHQ/ledger-live/pull/24575) [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Make `onExecutorStateChanged` and `cancelIntentRequestId` optional on the device intent executor

- [#24237](https://github.com/LedgerHQ/ledger-live/pull/24237) [`57b51f5`](https://github.com/LedgerHQ/ledger-live/commit/57b51f52fafc56baaee24d1ef4b2ca0d15ba6f1f) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Device onboarding: the close button on Check your device and Sync your wallet is at the same height as on Connect new device. The Sync your wallet buttons stay above the Android bottom bar.

- [#24303](https://github.com/LedgerHQ/ledger-live/pull/24303) [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d) Thanks [@ysitbon](https://github.com/ysitbon)! - Split device onboarding by job: `@features/platform-device-onboarding` runs the actor with `useDeviceOnboardingActor`, and `@devtools/bindings` builds the devtool's log, context and next states with `useDeviceOnboardingToolState` and `useDeviceOnboardingToolProps`. The mobile funnel no longer imports `@devtools/*`, and the desktop device onboarding code moves under DevTools

- [#24271](https://github.com/LedgerHQ/ledger-live/pull/24271) [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the CoinGecko market client and keep the USD chart fallback

- [#24297](https://github.com/LedgerHQ/ledger-live/pull/24297) [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts` exposes `ContactsView` and `ContactsButton` from a single `.` entry with shared `ContactsViewProps` and `ContactsButtonProps` contracts. List logic and platform contact hooks are imported from `@features/flow-contacts-list` and `@features/platform-contacts`. Desktop and mobile hosts mount feature and Ledger Sync introduction UI outside `ContactsView`.

- [#24487](https://github.com/LedgerHQ/ledger-live/pull/24487) [`c0c5bff`](https://github.com/LedgerHQ/ledger-live/commit/c0c5bfffdb1aefa91de627f26ea15b75ca6b5107) Thanks [@amaslakov](https://github.com/amaslakov)! - Enable the Tron votes panel earn rewards and desktop vote now actions, routed like the account Earn action

- [#23539](https://github.com/LedgerHQ/ledger-live/pull/23539) [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e) Thanks [@ishaba](https://github.com/ishaba)! - Show the energy provider's terms on the Tronify rent signature step, which the user accepts by signing, and align the rent, polling and transfer step copy with the validated wording

- [#23466](https://github.com/LedgerHQ/ledger-live/pull/23466) [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28) Thanks [@ishaba](https://github.com/ishaba)! - Resolve TRON TRC10 tokens by their CAL token_identifier

- [#24406](https://github.com/LedgerHQ/ledger-live/pull/24406) [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show aggregated assets and drop the lwmWallet40 aggregatedAssets param

- [#24448](https://github.com/LedgerHQ/ledger-live/pull/24448) [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show asset discoverability and drop the lwmWallet40 assetDiscoverability param

- [#24347](https://github.com/LedgerHQ/ledger-live/pull/24347) [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show the mobile asset section and drop the lwmWallet40 assetSection param

- [#24202](https://github.com/LedgerHQ/ledger-live/pull/24202) [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show mobile My Wallet and drop the lwmWallet40 myWallet param

- [#24499](https://github.com/LedgerHQ/ledger-live/pull/24499) [`7228545`](https://github.com/LedgerHQ/ledger-live/commit/72285458759a5a4355930660ad9b40f9b9f066f5) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(settings): ignore empty stored settings on import (LIVE-39321)

  On a fresh install no settings are stored, so `getSettings` returns `null` (AsyncStorage) or `undefined` (MMKV). The `SETTINGS_IMPORT` reducer now treats that as an empty import instead of throwing `Cannot convert null value to object` during startup.

- [#24279](https://github.com/LedgerHQ/ledger-live/pull/24279) [`579165e`](https://github.com/LedgerHQ/ledger-live/commit/579165e76df56e62af4d2b220d31df1b1a95e14f) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Join a mock server session from a ledgerlive://mockserver/config deeplink, after a warning that mock devices have no security

- [#24250](https://github.com/LedgerHQ/ledger-live/pull/24250) [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a floating bar to Ledger Wallet Mobile's mock server mode, with the mock server overlay and the live screen of each mocked device

- [#23473](https://github.com/LedgerHQ/ledger-live/pull/23473) [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624) Thanks [@ishaba](https://github.com/ishaba)! - Keep a paid Tronify rental in mind after Send is closed: a reopened USDT send no longer offers a second rental while the energy is arriving, tells the user it is on its way, and re-estimates the fee on the amount step once it lands. Add the mobile E2E for the Tronify sponsored send. InfoState gives its description a testID derived from its own

- [#24310](https://github.com/LedgerHQ/ledger-live/pull/24310) [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade) Thanks [@benruseau](https://github.com/benruseau)! - Show when the existing backup was saved in the OS update backup selection sheet, and update its wording and icon

- [#24301](https://github.com/LedgerHQ/ledger-live/pull/24301) [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96) Thanks [@benruseau](https://github.com/benruseau)! - Offer to restart the OS update or send a report once the device has stayed disconnected for 60 seconds, and track the connection timeout

- [#24451](https://github.com/LedgerHQ/ledger-live/pull/24451) [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144) Thanks [@benruseau](https://github.com/benruseau)! - Align the OS update screens with the latest designs and add an OS update screen gallery to the debug menu

- [#24355](https://github.com/LedgerHQ/ledger-live/pull/24355) [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82) Thanks [@benruseau](https://github.com/benruseau)! - Show the OS update success screen for full, partial and out-of-memory restores, with the installed OS version and a banner about what was not reinstalled, drop the backup in every case, and track an out-of-memory restore with its own `outOfMemory` restore status

- [#24277](https://github.com/LedgerHQ/ledger-live/pull/24277) [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965) Thanks [@benruseau](https://github.com/benruseau)! - Let the user retry the OS update install after refusing it on the device, track the retry, and take the progress bar back to where an install, flash or restore starts when it restarts

- [#24273](https://github.com/LedgerHQ/ledger-live/pull/24273) [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep polling the device through seed entry before treating the transport as lost

- [#24295](https://github.com/LedgerHQ/ledger-live/pull/24295) [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-pay-contact` exports `PaySuccess` and the address picker from `.`, with `./web` and `./native` platform entries for `Contacts`. `PaySuccess` shares one props contract; suffix imports are removed from the package.

- [#24081](https://github.com/LedgerHQ/ledger-live/pull/24081) [`54191e9`](https://github.com/LedgerHQ/ledger-live/commit/54191e95d99d19e11fa9613f689c566dcb167595) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show Synchronizing instead of Connecting once onboarding is past the connection, and hide the firmware offer while the device is locked

- [#24512](https://github.com/LedgerHQ/ledger-live/pull/24512) [`2be7893`](https://github.com/LedgerHQ/ledger-live/commit/2be78932c1163d8670469a0522d0cd74008b5e80) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Render polkadot nomination addresses in the nominations drawer

- [#24449](https://github.com/LedgerHQ/ledger-live/pull/24449) [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.bindAccount` and `custom.predictions.reportSetup`: Ledger Wallet asks the user to confirm on their device that they own the account picked in Predictions, then shows the trading wallet setup the live app reports. `AnimatedHeight` now counts SVG children, like a loading spinner, so the dialog no longer clips its bottom

- [#24149](https://github.com/LedgerHQ/ledger-live/pull/24149) [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add a Predictions card to the portfolio services entry points and a Predictions screen that opens the live app, behind the `ptxPredictionsLiveAppDesktop` and `ptxPredictionsLiveAppMobile` flags

- [#24407](https://github.com/LedgerHQ/ledger-live/pull/24407) [`9c375d0`](https://github.com/LedgerHQ/ledger-live/commit/9c375d0f17444ff9540e7d59b0b640c36a531c77) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Fix "Cancel set up" in the device onboarding Genuine Check error drawer so it leaves onboarding

- [#24240](https://github.com/LedgerHQ/ledger-live/pull/24240) [`ae675f9`](https://github.com/LedgerHQ/ledger-live/commit/ae675f9479e10b46d1e5f749e35d7640ead4de96) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover the remaining Account Detail integration scenarios on desktop and mobile

- [#24432](https://github.com/LedgerHQ/ledger-live/pull/24432) [`5730f10`](https://github.com/LedgerHQ/ledger-live/commit/5730f1075cf1e1a0a6ed0cff63cef3674ec9a1fa) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the unused Intl.RelativeTimeFormat and Intl.Locale polyfills; keep Intl.PluralRules for i18next plurals

- [#24047](https://github.com/LedgerHQ/ledger-live/pull/24047) [`34df591`](https://github.com/LedgerHQ/ledger-live/commit/34df59135eb462bee5d79f2883a7bdc6c5faffd4) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Add an `importLocalManifests` e2e bridge message that adds local live app manifests under Detox, so mobile e2e can load buy-sell-ui from `BUY_SELL_UI_URL`

- [#23551](https://github.com/LedgerHQ/ledger-live/pull/23551) [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions onboarding sheet behind the custom.predictions.onboard and custom.predictions.close Wallet API methods

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Run Ledger Wallet Mobile on the device mock server from Settings > Debug > Connectivity > Mock server, with mock devices in DIE, SelectDevice2 and legacy flows

- [#24441](https://github.com/LedgerHQ/ledger-live/pull/24441) [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Show the unlock sheet when a device locks during onboarding checks

- [#24110](https://github.com/LedgerHQ/ledger-live/pull/24110) [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4) Thanks [@qperrot](https://github.com/qperrot)! - Remove Fantom, whose network migrated to Sonic

- [#24205](https://github.com/LedgerHQ/ledger-live/pull/24205) [`7647d9b`](https://github.com/LedgerHQ/ledger-live/commit/7647d9b092814564ce8947368f852780582c212f) Thanks [@henri-ly](https://github.com/henri-ly)! - Block sends of known non-transferable ERC-20 tokens with a TokenNonTransferable amount error

- [#24371](https://github.com/LedgerHQ/ledger-live/pull/24371) [`32be7d2`](https://github.com/LedgerHQ/ledger-live/commit/32be7d2b61e9c7c5024b2a155822fb88e76c8ca8) Thanks [@ysitbon](https://github.com/ysitbon)! - Lock the universal-components waiver list empty, remove waiver helpers from enforce-package-structure, and record the rollout as complete in the ADR.

- [#24134](https://github.com/LedgerHQ/ledger-live/pull/24134) [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @ledgerhq/crypto-icons to v2.0.7

  - Updated `@ledgerhq/crypto-icons` to `2.0.7`

- [#24290](https://github.com/LedgerHQ/ledger-live/pull/24290) [`94df3d0`](https://github.com/LedgerHQ/ledger-live/commit/94df3d0acc235f2aa429ffaea4f21bf327469fe3) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - [LWDM] chore(deps): update dependency oxfmt to v0.75.0

  - Updated `oxfmt` to `0.75.0`

- [#24291](https://github.com/LedgerHQ/ledger-live/pull/24291) [`4fc4674`](https://github.com/LedgerHQ/ledger-live/commit/4fc4674c788390588d2d3733fc5928372d2c8382) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.90.0

  - Updated `oxlint` to `1.90.0`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

- [#24438](https://github.com/LedgerHQ/ledger-live/pull/24438) [`bc1d1a6`](https://github.com/LedgerHQ/ledger-live/commit/bc1d1a66f12bc91557349dba061a28e0a8349093) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update repack to v5.4.2

  - Updated `@callstack/repack-plugin-expo-modules` to `5.4.2`
  - Updated `@callstack/repack-plugin-reanimated` to `5.4.2`
  - Updated `@callstack/repack` to `5.4.2`

- [#24480](https://github.com/LedgerHQ/ledger-live/pull/24480) [`351b230`](https://github.com/LedgerHQ/ledger-live/commit/351b2305f553cc9131a67b0d7133bc56a8a6e799) Thanks [@ishaba](https://github.com/ishaba)! - Restore the Intl.Locale polyfill: the Intl.PluralRules polyfill needs it, and without it Sui crashed the app on Hermes

- [#24112](https://github.com/LedgerHQ/ledger-live/pull/24112) [`e2223f5`](https://github.com/LedgerHQ/ledger-live/commit/e2223f57d70646f1af9f0f3622da0539c9ce941c) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(firebase): bump react-native-firebase to 26.4.1 (LIVE-37320)

- [#24157](https://github.com/LedgerHQ/ledger-live/pull/24157) [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Share the account asset picker across desktop and mobile

- [#24568](https://github.com/LedgerHQ/ledger-live/pull/24568) [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98) Thanks [@qperrot](https://github.com/qperrot)! - Remove Stargaze from Ledger Wallet

- [#24362](https://github.com/LedgerHQ/ledger-live/pull/24362) [`8639f2b`](https://github.com/LedgerHQ/ledger-live/commit/8639f2b79256c0552a432dbf1b6d4e3422961a9d) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep the pairing success screen up until onboarding knows the next screen

- [#24351](https://github.com/LedgerHQ/ledger-live/pull/24351) [`ce88f08`](https://github.com/LedgerHQ/ledger-live/commit/ce88f0864667b0a0254a0bde5e042ca06e10f783) Thanks [@LL782](https://github.com/LL782)! - The `StorageMigration` analytics event now reports the correct `to` storage: migration events go from AsyncStorage to MMKV, and rollback events go from MMKV to AsyncStorage.

- [#24431](https://github.com/LedgerHQ/ledger-live/pull/24431) [`41c9607`](https://github.com/LedgerHQ/ledger-live/commit/41c960724990ccc044f959d51b294e66c5fa3f65) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Count staked SUI in the account balance; spend and stake checks use the spendable balance only. Stake operations move the balance by their gas only, and an unstake also by its reward, so the balance history stays consistent.

- [#23599](https://github.com/LedgerHQ/ledger-live/pull/23599) [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec) Thanks [@CremaFR](https://github.com/CremaFR)! - Run the custom.exchange device steps (nonce, Exchange app confirmation, signature) and their errors of wallet-api live apps in the Device Intent Executor drawer, behind the llmWalletApiDeviceIntentExchange flag, and send its A/B assignment to analytics and the swap live app. Keep the httpdebug compat device id of HTTP proxy devices instead of prefixing it with usb|

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24509](https://github.com/LedgerHQ/ledger-live/pull/24509) [`aeb64c8`](https://github.com/LedgerHQ/ledger-live/commit/aeb64c8d92121e56be965febb9f3e019e73c194c) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Open the old onboarding checks above the previous screen when an unseeded device falls back, so back returns to it

- [#24199](https://github.com/LedgerHQ/ledger-live/pull/24199) [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Open the unseeded device funnel from Set up your Ledger, and skip Ledger Sync after setup

### Patch Changes

- Updated dependencies [[`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b), [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78), [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5), [`cd66cae`](https://github.com/LedgerHQ/ledger-live/commit/cd66caee3d913da639911a3cc29024215bf9a2e6), [`cc73a3f`](https://github.com/LedgerHQ/ledger-live/commit/cc73a3f12a1cb7e367bcddaea42680d0c74a62ed), [`2c728a2`](https://github.com/LedgerHQ/ledger-live/commit/2c728a22e6acce91ec50f07bb676114850389d4a), [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4), [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a), [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f), [`59280f5`](https://github.com/LedgerHQ/ledger-live/commit/59280f54cb1b4cf679f926dfeac4848103b0ac42), [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1), [`b77803f`](https://github.com/LedgerHQ/ledger-live/commit/b77803ffbca90848d55bca56b9d8cd3547464620), [`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`d701bc7`](https://github.com/LedgerHQ/ledger-live/commit/d701bc7564f9f479e0cc867ef76ec40b73f5c49c), [`93aef61`](https://github.com/LedgerHQ/ledger-live/commit/93aef61f00e4e65de92695a983bfbca21e156ccb), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f), [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9), [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab), [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b), [`cf6fb55`](https://github.com/LedgerHQ/ledger-live/commit/cf6fb5572ea6584c086e2643606a29520aa05863), [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9), [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa), [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138), [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d), [`6ab5a87`](https://github.com/LedgerHQ/ledger-live/commit/6ab5a87d796726b2fc38b34862209abf82521f72), [`ed8d437`](https://github.com/LedgerHQ/ledger-live/commit/ed8d437ae166be537aa7bf309691691ee56b8ffc), [`360d6c9`](https://github.com/LedgerHQ/ledger-live/commit/360d6c9c4e4c37284397ee3118224767bc49076b), [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372), [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`e051c84`](https://github.com/LedgerHQ/ledger-live/commit/e051c84a8486b78327ea49500c38b6e2138bbc21), [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25), [`b67184a`](https://github.com/LedgerHQ/ledger-live/commit/b67184adc0aa9a2e0871a8a636fa8bdcee846877), [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4), [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898), [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a), [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866), [`579165e`](https://github.com/LedgerHQ/ledger-live/commit/579165e76df56e62af4d2b220d31df1b1a95e14f), [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741), [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624), [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade), [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96), [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144), [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82), [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965), [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b), [`cc6d736`](https://github.com/LedgerHQ/ledger-live/commit/cc6d736fba670fcf5795123eb89f664f01807cff), [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7), [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d), [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24), [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39), [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad), [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`80b6233`](https://github.com/LedgerHQ/ledger-live/commit/80b62337e7e2b754004ca5f93b9f7d569015e1eb), [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178), [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98), [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec), [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e), [`73bd4ee`](https://github.com/LedgerHQ/ledger-live/commit/73bd4ee5567f188c79b70a3f2bd2507e81d2ba85), [`6f71acd`](https://github.com/LedgerHQ/ledger-live/commit/6f71acd2c73b3765aab189da29c5491ba293bfd8), [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775), [`d3f59ae`](https://github.com/LedgerHQ/ledger-live/commit/d3f59ae3fc6b9d9240bd81df9f93c1223cb64ddb)]:
  - @features/platform-aggregated-assets@0.7.0
  - @shared/feature-flags@0.30.0
  - @domain/entity-account-operation@0.2.0
  - @domain/api-market-countervalues@0.3.0
  - @devtools/bindings@0.15.0
  - @features/platform-account-source-coin-module@0.2.0
  - @features/flow-account-detail-hero@0.4.0
  - @features/flow-account-detail-delegations@0.3.0
  - @features/flow-account-detail-analytics-notice@0.3.0
  - @features/flow-account-detail@0.4.0
  - @ledgerhq/types-live@6.131.0
  - @domain/entity-currency-crypto@0.19.0
  - @ledgerhq/coin-bitcoin@1.2.0
  - @ledgerhq/ledger-wallet-framework@3.11.0
  - @domain/entity-currency-fiat@0.6.0
  - @domain/api-aggregated-assets@0.7.0
  - @domain/api-account-data@0.5.0
  - @devtools/shell@0.14.0
  - @ledgerhq/live-wallet@1.2.0
  - @shared/native-performance@0.1.0
  - @ledgerhq/live-dmk-shared@0.39.0
  - @features/platform-device-onboarding@0.5.0
  - @shared/env@0.13.0
  - @features/platform-feature-flags@0.12.0
  - @shared/live-config-overrides@0.2.0
  - @ledgerhq/coin-canton@1.7.0
  - @ledgerhq/coin-casper@3.8.0
  - @ledgerhq/coin-concordium@1.8.0
  - @ledgerhq/coin-filecoin@2.7.0
  - @ledgerhq/coin-multiversx@1.6.0
  - @ledgerhq/coin-stacks@0.36.0
  - @domain/entity-contact@0.13.0
  - @features/flow-contacts-detail@0.4.0
  - @domain/entity-currency@0.5.0
  - @domain/entity-account-balance@0.3.0
  - @domain/entity-account-balance-history@0.2.0
  - @features/platform-device-intent@5.4.0
  - @features/flow-contacts@0.18.0
  - @domain/api-currency-token@0.8.0
  - @features/flow-portfolio-services-entry-points@0.3.0
  - @features/flow-device-mock-server@0.1.0
  - @features/platform-device-mock-server@0.1.0
  - @ledgerhq/live-dmk-mobile@0.34.0
  - @shared/ui-info-state@0.7.0
  - @features/flow-pay-card-assets@0.7.0
  - @features/flow-pay-card-details@0.11.0
  - @features/flow-pay-card@0.9.0
  - @features/flow-pay-contact@0.9.0
  - @features/flow-predictions@0.2.0
  - @features/platform-predictions@0.4.0
  - @domain/entity-predictions@0.3.0
  - @features/flow-pay-balance@0.10.0
  - @features/flow-pay-request@0.10.0
  - @domain/api-card-management@0.9.0
  - @domain/api-currency-fiat@0.6.0
  - @domain/api-market-index-altcoin-season@0.5.0
  - @domain/api-market-index-fear-and-greed@0.5.0
  - @domain/api-push-devices@0.3.0
  - @domain/entity-account@0.3.0
  - @domain/entity-account-data@0.5.0
  - @domain/entity-account-name@0.4.0
  - @domain/entity-client-identity@0.5.0
  - @domain/entity-market-countervalues@0.5.0
  - @domain/entity-recent-addresses@0.3.0
  - @domain/entity-starred-account@0.1.0
  - @domain/entity-wallet-sync@0.2.0
  - @features/flow-large-screen-upsell@2.4.0
  - @features/flow-pay-card-auth@0.12.0
  - @features/flow-pay-card-widget@0.7.0
  - @features/flow-pay-feature-tour@0.9.0
  - @features/platform-app-lock@0.8.0
  - @features/platform-card@0.9.0
  - @features/platform-currencies@0.13.0
  - @features/platform-market-countervalues@0.5.0
  - @ledgerhq/live-engagement@0.2.0
  - @shared/api-services@0.13.0
  - @shared/app-config@0.3.0
  - @shared/auth@0.9.0
  - @ledgerhq/live-send@0.2.0
  - @ledgerhq/wallet-pnl@0.9.0
  - @features/flow-contacts-add-address@0.9.1
  - @features/platform-contacts@0.12.2
  - @features/platform-feature-flags-firebase@0.1.4
  - @ledgerhq/device-core@0.11.23
  - @ledgerhq/live-signer-evm@0.24.5
  - @ledgerhq/transaction-observability@0.6.2
  - @ledgerhq/wallet-analytics@0.5.5
  - @domain/entity-currency-token@0.5.9
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.3.1
  - @features/platform-account-analytics@0.2.0
  - @ledgerhq/live-signer-tron@0.2.5
  - @features/platform-env@0.4.5
  - @features/flow-analytics-consent@0.2.13
  - @features/flow-contacts-add-contact@0.10.1
  - @features/flow-contacts-delete-address@0.4.1
  - @features/flow-contacts-delete-contact@0.5.1
  - @features/flow-contacts-edit-address@0.7.1
  - @features/flow-contacts-edit-contact@0.9.1
  - @features/flow-contacts-list@0.12.1
  - @features/platform-intent-verify-address@0.3.2
  - @features/flow-app-longer-password@0.1.3
  - @features/flow-app-password-removal@0.2.1
  - @features/flow-app-protection-prompt@0.1.3
  - @features/flow-app-unlock@0.2.1
  - @features/flow-pay-card-transactions@0.7.2
  - @features/flow-fear-and-greed@0.5.2
  - @features/flow-app-availability@0.3.2
  - @features/flow-app-password-setup@0.2.1
  - @features/platform-content-ab-tests@0.2.4

## 4.28.0-next.0

### Minor Changes

- [#24189](https://github.com/LedgerHQ/ledger-live/pull/24189) [`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Let users pick the network when they swap a multi-network asset from Market or Asset Detail, also when they have no account for it. Show only the networks of the asset itself, so USDC no longer opens an extra asset step. When the drawer keeps only one network, open the account step on that network.

- [#24195](https://github.com/LedgerHQ/ledger-live/pull/24195) [`1fa3701`](https://github.com/LedgerHQ/ledger-live/commit/1fa3701af2b570706605c2f59964e366b289cbf3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail sends the events of its tracking plan, with the same names and properties on both apps

- [#24262](https://github.com/LedgerHQ/ledger-live/pull/24262) [`4bd0f62`](https://github.com/LedgerHQ/ledger-live/commit/4bd0f62b9480e79e7628d0c918b7191f1087f0bd) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(lumen): bump ui-rnative to 0.1.72 for rn 0.86 (LIVE-39312)

  Bump lumen-ui-rnative to 0.1.72, lumen-ui-react to 0.1.69 and lumen-utils-shared to 0.1.19. The new lumen-ui-rnative peer ranges accept react-native 0.86, react-native-worklets 0.10 and expo-haptics 57. Lumen native inputs now expose their label as the TextInput accessibility label and hide the visual label from accessibility, so mobile tests query these inputs with `getByLabelText`.

- [#24412](https://github.com/LedgerHQ/ledger-live/pull/24412) [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Sample `estimateFees` and `validateIntent` successes in `coin_module_call` with a new `preparationSampleRate` param of the `coinObservability` flag (default 0.1): the bridge calls them on every edit of a transaction, so sending each call made them most of the volume. Their failures are still always sent, and `craftTransaction`, `craftRawTransaction`, `craftTransactionData`, `combine` and `broadcast` stay unsampled. Each `coin_module_call` now carries its tier's `sampleRate` and an `inSample` flag, so dashboards can compute unbiased failure rates and estimate volumes from the sample.

- [#24339](https://github.com/LedgerHQ/ledger-live/pull/24339) [`eac050d`](https://github.com/LedgerHQ/ledger-live/commit/eac050d156808c13da83985ec3ebaed0567caa51) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Cardano delegation and balances with the shared Lumen components

- [#24215](https://github.com/LedgerHQ/ledger-live/pull/24215) [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each operation in the fiat a query asks for, at its date, with the `countervalue` query

- [#24235](https://github.com/LedgerHQ/ledger-live/pull/24235) [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Hide the account detail empty state when a receive updates the balance before operations

- [#24557](https://github.com/LedgerHQ/ledger-live/pull/24557) [`5fda2a0`](https://github.com/LedgerHQ/ledger-live/commit/5fda2a074db7f48061c51e74645bf9e8b75ec9e1) Thanks [@deepyjr](https://github.com/deepyjr)! - Let the mobile Analytics chart and PnL sections take their data as props, keeping the Portfolio-wide screen unchanged, and keep room above a flat chart for its value label.

- [#24352](https://github.com/LedgerHQ/ledger-live/pull/24352) [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics introduction on mobile Account Detail: the package exposes the introduction from a universal entry with a native view, and mobile persists its dismissal locally and passes the account scope (account, native asset, Balance) to Analytics.

- [#24393](https://github.com/LedgerHQ/ledger-live/pull/24393) [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the account-detail DevTools tool on mobile to reset the Account Detail Analytics card

- [#24230](https://github.com/LedgerHQ/ledger-live/pull/24230) [`e0ca3f0`](https://github.com/LedgerHQ/ledger-live/commit/e0ca3f0fd09003a0a08ef84d47133e4a7b9abaaa) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Add test ids to the unlock screen Log in button and the post-onboarding hub step descriptions

- [#24443](https://github.com/LedgerHQ/ledger-live/pull/24443) [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Send `network` instead of `currency` and drop `isTokenAccount` on the account detail page events

- [#24226](https://github.com/LedgerHQ/ledger-live/pull/24226) [`d701bc7`](https://github.com/LedgerHQ/ledger-live/commit/d701bc7564f9f479e0cc867ef76ec40b73f5c49c) Thanks [@qperrot](https://github.com/qperrot)! - fix(coin-bitcoin): do not spend the inputs of pending operations

  `prepareTransaction` and `estimateMaxSpendable` exclude the UTXOs spent by the account's own
  pending operations. When the explorer does not report mempool spends, a sync listed them as
  spendable again and the next send was rejected with `txn-mempool-conflict`. An RBF edit keeps
  the inputs of the operation it replaces.

  `addPendingOperation` keeps every pending UTXO operation (those with `extra.inputs`) instead of
  only the latest one, and removes one only when the new operation spends one of its inputs (an RBF
  replacement). Operations of other coins are unchanged.

  `isOldestBitcoinPendingOperation` takes the operation instead of its date: a pending operation
  can be sped up unless it spends an output of another unconfirmed operation of the account. Pending
  sends of unrelated UTXOs no longer block each other's speed-up.

- [#24520](https://github.com/LedgerHQ/ledger-live/pull/24520) [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead) Thanks [@ysitbon](https://github.com/ysitbon)! - Brand `AggregatedAssetId` and `MarketId`, and replace both copies of `dadaIdToMarketId` with the typed `toMarketId` and `parseMarketRef` bridge in `@domain/api-aggregated-assets`

- [#24318](https://github.com/LedgerHQ/ledger-live/pull/24318) [`fb3956b`](https://github.com/LedgerHQ/ledger-live/commit/fb3956b429b34b35b4b6e3e50b14f6d9bdf2d59b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Sign the Perps SwapKit withdrawal on the Ethereum app and submit it on desktop and mobile

- [#24320](https://github.com/LedgerHQ/ledger-live/pull/24320) [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the native devtools with Lumen and the desktop: tiles for the categories, kind and owner tags, one icon per tool, Lumen inputs, one horizontal gutter

- [#24411](https://github.com/LedgerHQ/ledger-live/pull/24411) [`74beafc`](https://github.com/LedgerHQ/ledger-live/commit/74beafc238a4a8e8c6177f5c2943292b11d26df1) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Dev, nightly and RC builds get push notifications from Braze staging: each build now uses its own Braze staging app ("Dev", "Nightly", "RC"), and the iOS simulator always asks for an APNs token

- [#24350](https://github.com/LedgerHQ/ledger-live/pull/24350) [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the supportDeviceApex feature flag: Apex is always listed in onboarding device selection and BLE pairing

- [#24469](https://github.com/LedgerHQ/ledger-live/pull/24469) [`34b5e47`](https://github.com/LedgerHQ/ledger-live/commit/34b5e4788c61e2a284fa3fe63ae8d516f350334e) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Show a success screen at the end of the seeded Ledger Sync offer

- [#24278](https://github.com/LedgerHQ/ledger-live/pull/24278) [`6a9a001`](https://github.com/LedgerHQ/ledger-live/commit/6a9a0019c8b0b9e417ae33a6c067bd8fcdae660c) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(mobile): bump react-native-video to 6.19.3 (LIVE-40457)

- [#24500](https://github.com/LedgerHQ/ledger-live/pull/24500) [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.2.0, `@ledgerhq/devices` 8.19.0, `@ledgerhq/domain-service` 1.10.0, `@ledgerhq/evm-tools` 2.1.0, `@ledgerhq/hw-ledger-key-ring-protocol` 1.1.0, `@ledgerhq/hw-transport` 6.37.0, `@ledgerhq/hw-transport-mocker` 6.36.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.0, `@ledgerhq/live-config` 3.10.0, `@ledgerhq/live-currency-format` 0.17.0, `@ledgerhq/live-env` 4.2.0, `@ledgerhq/live-network` 3.3.0, `@ledgerhq/live-promise` 0.5.0, `@ledgerhq/logs` 6.20.0, `@ledgerhq/psbtv2` 0.7.0).

- [#24167](https://github.com/LedgerHQ/ledger-live/pull/24167) [`cf6fb55`](https://github.com/LedgerHQ/ledger-live/commit/cf6fb5572ea6584c086e2643606a29520aa05863) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(rn-upgrade): restore native startup time with @shared/native-performance (LIVE-40286)

- [#24607](https://github.com/LedgerHQ/ledger-live/pull/24607) [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9) Thanks [@benruseau](https://github.com/benruseau)! - Bump `@ledgerhq/device-management-kit` to 1.11.1 and `@ledgerhq/dmk-ledger-wallet` to 0.9.0, so the OS update restore ends with an out-of-memory status when the app storage restore (0x6733) or the custom lock screen upload (0x5102) runs out of memory

- [#24345](https://github.com/LedgerHQ/ledger-live/pull/24345) [`9edfe90`](https://github.com/LedgerHQ/ledger-live/commit/9edfe903a3a27c99659b2495b1232a996f627d5c) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Fix the empty screen when the `ledgerlive://sync-onboarding` deep link opens the Bluetooth pairing screen before the app onboarding is complete.

- [#24245](https://github.com/LedgerHQ/ledger-live/pull/24245) [`c533e40`](https://github.com/LedgerHQ/ledger-live/commit/c533e40882433c3e9cdc3dcb462ecda5c34beac4) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Add the Perps withdraw summary screen with an auto-refreshing SwapKit quote on desktop and mobile

- [#24346](https://github.com/LedgerHQ/ledger-live/pull/24346) [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Confirm before leaving an unseeded device setup, and keep onboarding incomplete until the end

- [#24472](https://github.com/LedgerHQ/ledger-live/pull/24472) [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Show the 1D market variation for an unchanged account balance

- [#24437](https://github.com/LedgerHQ/ledger-live/pull/24437) [`716dba7`](https://github.com/LedgerHQ/ledger-live/commit/716dba70f24aea647d9b0fcfec75f315afbe9dbc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the legacy currency distribution and always build the asset distribution

- [#24298](https://github.com/LedgerHQ/ledger-live/pull/24298) [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show mobile transaction history and drop the lwmWallet40 operationsList param

- [#24415](https://github.com/LedgerHQ/ledger-live/pull/24415) [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the coin-config DevTool on desktop and mobile to override LiveConfig values. The overrides slice moves to the new @shared/live-config-overrides package, and mobile now keeps the overrides across restarts

- [#24217](https://github.com/LedgerHQ/ledger-live/pull/24217) [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactDetailActionsMenu` moves to the native platform entry `@features/flow-contacts-detail/native` and reads its bottom inset from the sheet context; `ContactDetailActions` becomes internal. The universal entry is one unconditioned `src/index.ts`, `ContactAddressDetailDialog` and `ContactsEditSignerMismatchDialog` each have one props contract, `ContactDetailView` takes `onOpenLedgerWalletAccounts` and `onOpenAddressDetail`, and the web address detail dialog shows a Share tile when `onShareAddress` is set.

- [#24419](https://github.com/LedgerHQ/ledger-live/pull/24419) [`13609b7`](https://github.com/LedgerHQ/ledger-live/commit/13609b7d633fa5df46551be8c7edf934e29e51f2) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Fix Cosmos staking amount screen enabling Continue with stale fees

- [#24370](https://github.com/LedgerHQ/ledger-live/pull/24370) [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4) Thanks [@ysitbon](https://github.com/ysitbon)! - Add `CryptoOrTokenCurrencyIdSchema` and `CryptoOrTokenCurrencyId` to `@domain/entity-currency`, replacing the duplicated `BalanceAssetIdSchema`, `ContactCurrencyIdSchema` and the send flow's local union. Runtime parsing is unchanged.

- [#24575](https://github.com/LedgerHQ/ledger-live/pull/24575) [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Make `onExecutorStateChanged` and `cancelIntentRequestId` optional on the device intent executor

- [#24237](https://github.com/LedgerHQ/ledger-live/pull/24237) [`57b51f5`](https://github.com/LedgerHQ/ledger-live/commit/57b51f52fafc56baaee24d1ef4b2ca0d15ba6f1f) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Device onboarding: the close button on Check your device and Sync your wallet is at the same height as on Connect new device. The Sync your wallet buttons stay above the Android bottom bar.

- [#24303](https://github.com/LedgerHQ/ledger-live/pull/24303) [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d) Thanks [@ysitbon](https://github.com/ysitbon)! - Split device onboarding by job: `@features/platform-device-onboarding` runs the actor with `useDeviceOnboardingActor`, and `@devtools/bindings` builds the devtool's log, context and next states with `useDeviceOnboardingToolState` and `useDeviceOnboardingToolProps`. The mobile funnel no longer imports `@devtools/*`, and the desktop device onboarding code moves under DevTools

- [#24271](https://github.com/LedgerHQ/ledger-live/pull/24271) [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the CoinGecko market client and keep the USD chart fallback

- [#24297](https://github.com/LedgerHQ/ledger-live/pull/24297) [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts` exposes `ContactsView` and `ContactsButton` from a single `.` entry with shared `ContactsViewProps` and `ContactsButtonProps` contracts. List logic and platform contact hooks are imported from `@features/flow-contacts-list` and `@features/platform-contacts`. Desktop and mobile hosts mount feature and Ledger Sync introduction UI outside `ContactsView`.

- [#24487](https://github.com/LedgerHQ/ledger-live/pull/24487) [`c0c5bff`](https://github.com/LedgerHQ/ledger-live/commit/c0c5bfffdb1aefa91de627f26ea15b75ca6b5107) Thanks [@amaslakov](https://github.com/amaslakov)! - Enable the Tron votes panel earn rewards and desktop vote now actions, routed like the account Earn action

- [#23539](https://github.com/LedgerHQ/ledger-live/pull/23539) [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e) Thanks [@ishaba](https://github.com/ishaba)! - Show the energy provider's terms on the Tronify rent signature step, which the user accepts by signing, and align the rent, polling and transfer step copy with the validated wording

- [#23466](https://github.com/LedgerHQ/ledger-live/pull/23466) [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28) Thanks [@ishaba](https://github.com/ishaba)! - Resolve TRON TRC10 tokens by their CAL token_identifier

- [#24406](https://github.com/LedgerHQ/ledger-live/pull/24406) [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show aggregated assets and drop the lwmWallet40 aggregatedAssets param

- [#24448](https://github.com/LedgerHQ/ledger-live/pull/24448) [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show asset discoverability and drop the lwmWallet40 assetDiscoverability param

- [#24347](https://github.com/LedgerHQ/ledger-live/pull/24347) [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show the mobile asset section and drop the lwmWallet40 assetSection param

- [#24202](https://github.com/LedgerHQ/ledger-live/pull/24202) [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show mobile My Wallet and drop the lwmWallet40 myWallet param

- [#24499](https://github.com/LedgerHQ/ledger-live/pull/24499) [`7228545`](https://github.com/LedgerHQ/ledger-live/commit/72285458759a5a4355930660ad9b40f9b9f066f5) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(settings): ignore empty stored settings on import (LIVE-39321)

  On a fresh install no settings are stored, so `getSettings` returns `null` (AsyncStorage) or `undefined` (MMKV). The `SETTINGS_IMPORT` reducer now treats that as an empty import instead of throwing `Cannot convert null value to object` during startup.

- [#24279](https://github.com/LedgerHQ/ledger-live/pull/24279) [`579165e`](https://github.com/LedgerHQ/ledger-live/commit/579165e76df56e62af4d2b220d31df1b1a95e14f) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Join a mock server session from a ledgerlive://mockserver/config deeplink, after a warning that mock devices have no security

- [#24250](https://github.com/LedgerHQ/ledger-live/pull/24250) [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a floating bar to Ledger Wallet Mobile's mock server mode, with the mock server overlay and the live screen of each mocked device

- [#23473](https://github.com/LedgerHQ/ledger-live/pull/23473) [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624) Thanks [@ishaba](https://github.com/ishaba)! - Keep a paid Tronify rental in mind after Send is closed: a reopened USDT send no longer offers a second rental while the energy is arriving, tells the user it is on its way, and re-estimates the fee on the amount step once it lands. Add the mobile E2E for the Tronify sponsored send. InfoState gives its description a testID derived from its own

- [#24310](https://github.com/LedgerHQ/ledger-live/pull/24310) [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade) Thanks [@benruseau](https://github.com/benruseau)! - Show when the existing backup was saved in the OS update backup selection sheet, and update its wording and icon

- [#24301](https://github.com/LedgerHQ/ledger-live/pull/24301) [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96) Thanks [@benruseau](https://github.com/benruseau)! - Offer to restart the OS update or send a report once the device has stayed disconnected for 60 seconds, and track the connection timeout

- [#24451](https://github.com/LedgerHQ/ledger-live/pull/24451) [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144) Thanks [@benruseau](https://github.com/benruseau)! - Align the OS update screens with the latest designs and add an OS update screen gallery to the debug menu

- [#24355](https://github.com/LedgerHQ/ledger-live/pull/24355) [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82) Thanks [@benruseau](https://github.com/benruseau)! - Show the OS update success screen for full, partial and out-of-memory restores, with the installed OS version and a banner about what was not reinstalled, drop the backup in every case, and track an out-of-memory restore with its own `outOfMemory` restore status

- [#24277](https://github.com/LedgerHQ/ledger-live/pull/24277) [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965) Thanks [@benruseau](https://github.com/benruseau)! - Let the user retry the OS update install after refusing it on the device, track the retry, and take the progress bar back to where an install, flash or restore starts when it restarts

- [#24273](https://github.com/LedgerHQ/ledger-live/pull/24273) [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep polling the device through seed entry before treating the transport as lost

- [#24295](https://github.com/LedgerHQ/ledger-live/pull/24295) [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-pay-contact` exports `PaySuccess` and the address picker from `.`, with `./web` and `./native` platform entries for `Contacts`. `PaySuccess` shares one props contract; suffix imports are removed from the package.

- [#24081](https://github.com/LedgerHQ/ledger-live/pull/24081) [`54191e9`](https://github.com/LedgerHQ/ledger-live/commit/54191e95d99d19e11fa9613f689c566dcb167595) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show Synchronizing instead of Connecting once onboarding is past the connection, and hide the firmware offer while the device is locked

- [#24512](https://github.com/LedgerHQ/ledger-live/pull/24512) [`2be7893`](https://github.com/LedgerHQ/ledger-live/commit/2be78932c1163d8670469a0522d0cd74008b5e80) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Render polkadot nomination addresses in the nominations drawer

- [#24449](https://github.com/LedgerHQ/ledger-live/pull/24449) [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.bindAccount` and `custom.predictions.reportSetup`: Ledger Wallet asks the user to confirm on their device that they own the account picked in Predictions, then shows the trading wallet setup the live app reports. `AnimatedHeight` now counts SVG children, like a loading spinner, so the dialog no longer clips its bottom

- [#24149](https://github.com/LedgerHQ/ledger-live/pull/24149) [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add a Predictions card to the portfolio services entry points and a Predictions screen that opens the live app, behind the `ptxPredictionsLiveAppDesktop` and `ptxPredictionsLiveAppMobile` flags

- [#24407](https://github.com/LedgerHQ/ledger-live/pull/24407) [`9c375d0`](https://github.com/LedgerHQ/ledger-live/commit/9c375d0f17444ff9540e7d59b0b640c36a531c77) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Fix "Cancel set up" in the device onboarding Genuine Check error drawer so it leaves onboarding

- [#24240](https://github.com/LedgerHQ/ledger-live/pull/24240) [`ae675f9`](https://github.com/LedgerHQ/ledger-live/commit/ae675f9479e10b46d1e5f749e35d7640ead4de96) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover the remaining Account Detail integration scenarios on desktop and mobile

- [#24432](https://github.com/LedgerHQ/ledger-live/pull/24432) [`5730f10`](https://github.com/LedgerHQ/ledger-live/commit/5730f1075cf1e1a0a6ed0cff63cef3674ec9a1fa) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the unused Intl.RelativeTimeFormat and Intl.Locale polyfills; keep Intl.PluralRules for i18next plurals

- [#24047](https://github.com/LedgerHQ/ledger-live/pull/24047) [`34df591`](https://github.com/LedgerHQ/ledger-live/commit/34df59135eb462bee5d79f2883a7bdc6c5faffd4) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Add an `importLocalManifests` e2e bridge message that adds local live app manifests under Detox, so mobile e2e can load buy-sell-ui from `BUY_SELL_UI_URL`

- [#23551](https://github.com/LedgerHQ/ledger-live/pull/23551) [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions onboarding sheet behind the custom.predictions.onboard and custom.predictions.close Wallet API methods

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Run Ledger Wallet Mobile on the device mock server from Settings > Debug > Connectivity > Mock server, with mock devices in DIE, SelectDevice2 and legacy flows

- [#24441](https://github.com/LedgerHQ/ledger-live/pull/24441) [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Show the unlock sheet when a device locks during onboarding checks

- [#24110](https://github.com/LedgerHQ/ledger-live/pull/24110) [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4) Thanks [@qperrot](https://github.com/qperrot)! - Remove Fantom, whose network migrated to Sonic

- [#24205](https://github.com/LedgerHQ/ledger-live/pull/24205) [`7647d9b`](https://github.com/LedgerHQ/ledger-live/commit/7647d9b092814564ce8947368f852780582c212f) Thanks [@henri-ly](https://github.com/henri-ly)! - Block sends of known non-transferable ERC-20 tokens with a TokenNonTransferable amount error

- [#24371](https://github.com/LedgerHQ/ledger-live/pull/24371) [`32be7d2`](https://github.com/LedgerHQ/ledger-live/commit/32be7d2b61e9c7c5024b2a155822fb88e76c8ca8) Thanks [@ysitbon](https://github.com/ysitbon)! - Lock the universal-components waiver list empty, remove waiver helpers from enforce-package-structure, and record the rollout as complete in the ADR.

- [#24134](https://github.com/LedgerHQ/ledger-live/pull/24134) [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @ledgerhq/crypto-icons to v2.0.7

  - Updated `@ledgerhq/crypto-icons` to `2.0.7`

- [#24290](https://github.com/LedgerHQ/ledger-live/pull/24290) [`94df3d0`](https://github.com/LedgerHQ/ledger-live/commit/94df3d0acc235f2aa429ffaea4f21bf327469fe3) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - [LWDM] chore(deps): update dependency oxfmt to v0.75.0

  - Updated `oxfmt` to `0.75.0`

- [#24291](https://github.com/LedgerHQ/ledger-live/pull/24291) [`4fc4674`](https://github.com/LedgerHQ/ledger-live/commit/4fc4674c788390588d2d3733fc5928372d2c8382) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.90.0

  - Updated `oxlint` to `1.90.0`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

- [#24438](https://github.com/LedgerHQ/ledger-live/pull/24438) [`bc1d1a6`](https://github.com/LedgerHQ/ledger-live/commit/bc1d1a66f12bc91557349dba061a28e0a8349093) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update repack to v5.4.2

  - Updated `@callstack/repack-plugin-expo-modules` to `5.4.2`
  - Updated `@callstack/repack-plugin-reanimated` to `5.4.2`
  - Updated `@callstack/repack` to `5.4.2`

- [#24480](https://github.com/LedgerHQ/ledger-live/pull/24480) [`351b230`](https://github.com/LedgerHQ/ledger-live/commit/351b2305f553cc9131a67b0d7133bc56a8a6e799) Thanks [@ishaba](https://github.com/ishaba)! - Restore the Intl.Locale polyfill: the Intl.PluralRules polyfill needs it, and without it Sui crashed the app on Hermes

- [#24112](https://github.com/LedgerHQ/ledger-live/pull/24112) [`e2223f5`](https://github.com/LedgerHQ/ledger-live/commit/e2223f57d70646f1af9f0f3622da0539c9ce941c) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(firebase): bump react-native-firebase to 26.4.1 (LIVE-37320)

- [#24157](https://github.com/LedgerHQ/ledger-live/pull/24157) [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Share the account asset picker across desktop and mobile

- [#24568](https://github.com/LedgerHQ/ledger-live/pull/24568) [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98) Thanks [@qperrot](https://github.com/qperrot)! - Remove Stargaze from Ledger Wallet

- [#24362](https://github.com/LedgerHQ/ledger-live/pull/24362) [`8639f2b`](https://github.com/LedgerHQ/ledger-live/commit/8639f2b79256c0552a432dbf1b6d4e3422961a9d) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Keep the pairing success screen up until onboarding knows the next screen

- [#24351](https://github.com/LedgerHQ/ledger-live/pull/24351) [`ce88f08`](https://github.com/LedgerHQ/ledger-live/commit/ce88f0864667b0a0254a0bde5e042ca06e10f783) Thanks [@LL782](https://github.com/LL782)! - The `StorageMigration` analytics event now reports the correct `to` storage: migration events go from AsyncStorage to MMKV, and rollback events go from MMKV to AsyncStorage.

- [#24431](https://github.com/LedgerHQ/ledger-live/pull/24431) [`41c9607`](https://github.com/LedgerHQ/ledger-live/commit/41c960724990ccc044f959d51b294e66c5fa3f65) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Count staked SUI in the account balance; spend and stake checks use the spendable balance only. Stake operations move the balance by their gas only, and an unstake also by its reward, so the balance history stays consistent.

- [#23599](https://github.com/LedgerHQ/ledger-live/pull/23599) [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec) Thanks [@CremaFR](https://github.com/CremaFR)! - Run the custom.exchange device steps (nonce, Exchange app confirmation, signature) and their errors of wallet-api live apps in the Device Intent Executor drawer, behind the llmWalletApiDeviceIntentExchange flag, and send its A/B assignment to analytics and the swap live app. Keep the httpdebug compat device id of HTTP proxy devices instead of prefixing it with usb|

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24509](https://github.com/LedgerHQ/ledger-live/pull/24509) [`aeb64c8`](https://github.com/LedgerHQ/ledger-live/commit/aeb64c8d92121e56be965febb9f3e019e73c194c) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Open the old onboarding checks above the previous screen when an unseeded device falls back, so back returns to it

- [#24199](https://github.com/LedgerHQ/ledger-live/pull/24199) [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Open the unseeded device funnel from Set up your Ledger, and skip Ledger Sync after setup

### Patch Changes

- Updated dependencies [[`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b), [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78), [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5), [`cd66cae`](https://github.com/LedgerHQ/ledger-live/commit/cd66caee3d913da639911a3cc29024215bf9a2e6), [`cc73a3f`](https://github.com/LedgerHQ/ledger-live/commit/cc73a3f12a1cb7e367bcddaea42680d0c74a62ed), [`2c728a2`](https://github.com/LedgerHQ/ledger-live/commit/2c728a22e6acce91ec50f07bb676114850389d4a), [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4), [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a), [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f), [`59280f5`](https://github.com/LedgerHQ/ledger-live/commit/59280f54cb1b4cf679f926dfeac4848103b0ac42), [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1), [`b77803f`](https://github.com/LedgerHQ/ledger-live/commit/b77803ffbca90848d55bca56b9d8cd3547464620), [`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`d701bc7`](https://github.com/LedgerHQ/ledger-live/commit/d701bc7564f9f479e0cc867ef76ec40b73f5c49c), [`93aef61`](https://github.com/LedgerHQ/ledger-live/commit/93aef61f00e4e65de92695a983bfbca21e156ccb), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f), [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9), [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab), [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b), [`cf6fb55`](https://github.com/LedgerHQ/ledger-live/commit/cf6fb5572ea6584c086e2643606a29520aa05863), [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9), [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa), [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138), [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d), [`6ab5a87`](https://github.com/LedgerHQ/ledger-live/commit/6ab5a87d796726b2fc38b34862209abf82521f72), [`ed8d437`](https://github.com/LedgerHQ/ledger-live/commit/ed8d437ae166be537aa7bf309691691ee56b8ffc), [`360d6c9`](https://github.com/LedgerHQ/ledger-live/commit/360d6c9c4e4c37284397ee3118224767bc49076b), [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372), [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`e051c84`](https://github.com/LedgerHQ/ledger-live/commit/e051c84a8486b78327ea49500c38b6e2138bbc21), [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25), [`b67184a`](https://github.com/LedgerHQ/ledger-live/commit/b67184adc0aa9a2e0871a8a636fa8bdcee846877), [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4), [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898), [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a), [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866), [`579165e`](https://github.com/LedgerHQ/ledger-live/commit/579165e76df56e62af4d2b220d31df1b1a95e14f), [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741), [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624), [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade), [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96), [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144), [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82), [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965), [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b), [`cc6d736`](https://github.com/LedgerHQ/ledger-live/commit/cc6d736fba670fcf5795123eb89f664f01807cff), [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7), [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d), [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24), [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39), [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad), [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`80b6233`](https://github.com/LedgerHQ/ledger-live/commit/80b62337e7e2b754004ca5f93b9f7d569015e1eb), [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178), [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98), [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec), [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e), [`73bd4ee`](https://github.com/LedgerHQ/ledger-live/commit/73bd4ee5567f188c79b70a3f2bd2507e81d2ba85), [`6f71acd`](https://github.com/LedgerHQ/ledger-live/commit/6f71acd2c73b3765aab189da29c5491ba293bfd8), [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775), [`d3f59ae`](https://github.com/LedgerHQ/ledger-live/commit/d3f59ae3fc6b9d9240bd81df9f93c1223cb64ddb)]:
  - @features/platform-aggregated-assets@0.7.0-next.0
  - @shared/feature-flags@0.30.0-next.0
  - @domain/entity-account-operation@0.2.0-next.0
  - @domain/api-market-countervalues@0.3.0-next.0
  - @devtools/bindings@0.15.0-next.0
  - @features/platform-account-source-coin-module@0.2.0-next.0
  - @features/flow-account-detail-hero@0.4.0-next.0
  - @features/flow-account-detail-delegations@0.3.0-next.0
  - @features/flow-account-detail-analytics-notice@0.3.0-next.0
  - @features/flow-account-detail@0.4.0-next.0
  - @ledgerhq/types-live@6.131.0-next.0
  - @domain/entity-currency-crypto@0.19.0-next.0
  - @ledgerhq/coin-bitcoin@1.2.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.11.0-next.0
  - @domain/entity-currency-fiat@0.6.0-next.0
  - @domain/api-aggregated-assets@0.7.0-next.0
  - @domain/api-account-data@0.5.0-next.0
  - @devtools/shell@0.14.0-next.0
  - @ledgerhq/live-wallet@1.2.0-next.0
  - @shared/native-performance@0.1.0-next.0
  - @ledgerhq/live-dmk-shared@0.39.0-next.0
  - @features/platform-device-onboarding@0.5.0-next.0
  - @shared/env@0.13.0-next.0
  - @features/platform-feature-flags@0.12.0-next.0
  - @shared/live-config-overrides@0.2.0-next.0
  - @ledgerhq/coin-canton@1.7.0-next.0
  - @ledgerhq/coin-casper@3.8.0-next.0
  - @ledgerhq/coin-concordium@1.8.0-next.0
  - @ledgerhq/coin-filecoin@2.7.0-next.0
  - @ledgerhq/coin-multiversx@1.6.0-next.0
  - @ledgerhq/coin-stacks@0.36.0-next.0
  - @domain/entity-contact@0.13.0-next.0
  - @features/flow-contacts-detail@0.4.0-next.0
  - @domain/entity-currency@0.5.0-next.0
  - @domain/entity-account-balance@0.3.0-next.0
  - @domain/entity-account-balance-history@0.2.0-next.0
  - @features/platform-device-intent@5.4.0-next.0
  - @features/flow-contacts@0.18.0-next.0
  - @domain/api-currency-token@0.8.0-next.0
  - @features/flow-portfolio-services-entry-points@0.3.0-next.0
  - @features/flow-device-mock-server@0.1.0-next.0
  - @features/platform-device-mock-server@0.1.0-next.0
  - @ledgerhq/live-dmk-mobile@0.34.0-next.0
  - @shared/ui-info-state@0.7.0-next.0
  - @features/flow-pay-card-assets@0.7.0-next.0
  - @features/flow-pay-card-details@0.11.0-next.0
  - @features/flow-pay-card@0.9.0-next.0
  - @features/flow-pay-contact@0.9.0-next.0
  - @features/flow-predictions@0.2.0-next.0
  - @features/platform-predictions@0.4.0-next.0
  - @domain/entity-predictions@0.3.0-next.0
  - @features/flow-pay-balance@0.10.0-next.0
  - @features/flow-pay-request@0.10.0-next.0
  - @domain/api-card-management@0.9.0-next.0
  - @domain/api-currency-fiat@0.6.0-next.0
  - @domain/api-market-index-altcoin-season@0.5.0-next.0
  - @domain/api-market-index-fear-and-greed@0.5.0-next.0
  - @domain/api-push-devices@0.3.0-next.0
  - @domain/entity-account@0.3.0-next.0
  - @domain/entity-account-data@0.5.0-next.0
  - @domain/entity-account-name@0.4.0-next.0
  - @domain/entity-client-identity@0.5.0-next.0
  - @domain/entity-market-countervalues@0.5.0-next.0
  - @domain/entity-recent-addresses@0.3.0-next.0
  - @domain/entity-starred-account@0.1.0-next.0
  - @domain/entity-wallet-sync@0.2.0-next.0
  - @features/flow-large-screen-upsell@2.4.0-next.0
  - @features/flow-pay-card-auth@0.12.0-next.0
  - @features/flow-pay-card-widget@0.7.0-next.0
  - @features/flow-pay-feature-tour@0.9.0-next.0
  - @features/platform-app-lock@0.8.0-next.0
  - @features/platform-card@0.9.0-next.0
  - @features/platform-currencies@0.13.0-next.0
  - @features/platform-market-countervalues@0.5.0-next.0
  - @ledgerhq/live-engagement@0.2.0-next.0
  - @shared/api-services@0.13.0-next.0
  - @shared/app-config@0.3.0-next.0
  - @shared/auth@0.9.0-next.0
  - @ledgerhq/live-send@0.2.0-next.0
  - @ledgerhq/wallet-pnl@0.9.0-next.0
  - @features/flow-contacts-add-address@0.9.1-next.0
  - @features/platform-contacts@0.12.2-next.0
  - @features/platform-feature-flags-firebase@0.1.4-next.0
  - @ledgerhq/device-core@0.11.23-next.0
  - @ledgerhq/live-signer-evm@0.24.5-next.0
  - @ledgerhq/transaction-observability@0.6.2-next.0
  - @ledgerhq/wallet-analytics@0.5.5-next.0
  - @domain/entity-currency-token@0.5.9-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.3.1-next.0
  - @features/platform-account-analytics@0.2.0
  - @ledgerhq/live-signer-tron@0.2.5-next.0
  - @features/platform-env@0.4.5-next.0
  - @features/flow-analytics-consent@0.2.13-next.0
  - @features/flow-contacts-add-contact@0.10.1-next.0
  - @features/flow-contacts-delete-address@0.4.1-next.0
  - @features/flow-contacts-delete-contact@0.5.1-next.0
  - @features/flow-contacts-edit-address@0.7.1-next.0
  - @features/flow-contacts-edit-contact@0.9.1-next.0
  - @features/flow-contacts-list@0.12.1-next.0
  - @features/platform-intent-verify-address@0.3.2-next.0
  - @features/flow-app-longer-password@0.1.3-next.0
  - @features/flow-app-password-removal@0.2.1-next.0
  - @features/flow-app-protection-prompt@0.1.3-next.0
  - @features/flow-app-unlock@0.2.1-next.0
  - @features/flow-pay-card-transactions@0.7.2-next.0
  - @features/flow-fear-and-greed@0.5.2-next.0
  - @features/flow-app-availability@0.3.2-next.0
  - @features/flow-app-password-setup@0.2.1-next.0
  - @features/platform-content-ab-tests@0.2.4-next.0

## 4.27.0

### Minor Changes

- [#23894](https://github.com/LedgerHQ/ledger-live/pull/23894) [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` replaces `authApiExtra` with `createAuthMiddleware`: the auth provider is held by a store middleware instead of the thunk `extraArgument`, and `getAuthProvider(dispatch)` reads it.

- [#23950](https://github.com/LedgerHQ/ledger-live/pull/23950) [`bd460c3`](https://github.com/LedgerHQ/ledger-live/commit/bd460c335bd17d382386e6efca34660efecb50f5) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWM Account Detail renders the family custom section in place of the placeholder: the account notices from `@features/flow-account-detail-notices` (currency status, custom banner, Robinhood disclaimer, Perps), then the existing family blocks from the generated maps, without the "Powered by" cards. The section adds no space when it has nothing to show.

- [#24166](https://github.com/LedgerHQ/ledger-live/pull/24166) [`7cb4286`](https://github.com/LedgerHQ/ledger-live/commit/7cb4286473bb5f755a833f874498ed63e71d502f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the address type of an account (Native segwit, Taproot...) as a tag in the account hero, the Asset Detail addresses and the Crypto Addresses table

- [#24111](https://github.com/LedgerHQ/ledger-live/pull/24111) [`c1c388f`](https://github.com/LedgerHQ/ledger-live/commit/c1c388f850e9d045f87acb13b9af8fc71e546b45) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Center the account empty state and show the coins icon without a background

- [#24084](https://github.com/LedgerHQ/ledger-live/pull/24084) [`b279fa5`](https://github.com/LedgerHQ/ledger-live/commit/b279fa5852e1781d533489961bb92a5ce56d1ac1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana stakes with the shared Lumen delegation component

- [#24083](https://github.com/LedgerHQ/ledger-live/pull/24083) [`00e6b35`](https://github.com/LedgerHQ/ledger-live/commit/00e6b35f033ff81ce92365d56b630d3302b49a9c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Tron votes with the shared Lumen delegation component

- [#24082](https://github.com/LedgerHQ/ledger-live/pull/24082) [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the shared delegation section of Account Detail (Lumen table on LWD, list with a bottom sheet on LWM) and the family slot that lets a family use it

- [#24106](https://github.com/LedgerHQ/ledger-live/pull/24106) [`6a57877`](https://github.com/LedgerHQ/ledger-live/commit/6a5787794620a64fc8a1e92edf1325fbbae92046) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail offers a "+ Add" action in the Assets section for Algorand, Stellar and Hedera (Algorand and Stellar on mobile)

- [#24108](https://github.com/LedgerHQ/ledger-live/pull/24108) [`6c4c4bf`](https://github.com/LedgerHQ/ledger-live/commit/6c4c4bf2e840cfff30c8c913082c64b0a668177e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana and Tron balances as Lumen cards with the shared balance summary component

- [#24122](https://github.com/LedgerHQ/ledger-live/pull/24122) [`7cd4567`](https://github.com/LedgerHQ/ledger-live/commit/7cd4567eb848e6fda0e80ea4df177528caa017d7) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail notice banners show their full description instead of cutting it after 5 lines.

- [#24172](https://github.com/LedgerHQ/ledger-live/pull/24172) [`5d8a2c6`](https://github.com/LedgerHQ/ledger-live/commit/5d8a2c6e6054e93e5de7e6afe63f0fe00bf7b55d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail assets are clickable and open the Asset Detail page of the asset

- [#24040](https://github.com/LedgerHQ/ledger-live/pull/24040) [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3) Thanks [@ysitbon](https://github.com/ysitbon)! - `AccountSettings` moves to the web platform entry `@features/flow-account-detail-settings/web` and `AccountSettingsSheet` to the native platform entry `@features/flow-account-detail-settings/native`; `AccountSettingsDialog` becomes internal. The universal entry is one unconditioned `src/index.ts` holding the menu, advanced logs and remove contents and `buildAdvancedLogs`, and imports carry no platform suffix.

- [#23953](https://github.com/LedgerHQ/ledger-live/pull/23953) [`cd14395`](https://github.com/LedgerHQ/ledger-live/commit/cd1439596d45fd4f66a4c778c9a678644078bbca) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - add the balance type step to the new send flow on mobile and reuse the shared balance type copy for Aleo

- [#24037](https://github.com/LedgerHQ/ledger-live/pull/24037) [`80d289e`](https://github.com/LedgerHQ/ledger-live/commit/80d289ec143c40fe6ad315d6e99c21cd04da1d0c) Thanks [@ysitbon](https://github.com/ysitbon)! - List the `@shared/api-services` backends once with `defineApiServices`, which builds their reducers, middlewares and thunk `extraArgument`

- [#24024](https://github.com/LedgerHQ/ledger-live/pull/24024) [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137) Thanks [@qperrot](https://github.com/qperrot)! - Remove Blast and Blast Sepolia, whose chain shut down

- [#24051](https://github.com/LedgerHQ/ledger-live/pull/24051) [`dac5bdb`](https://github.com/LedgerHQ/ledger-live/commit/dac5bdbc08d646a4088508fea7d7a01e83816403) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open Get Started with an entry source from Portfolio, lazy onboarding and My Wallet behind unifiedEntryPoints

- [#23862](https://github.com/LedgerHQ/ledger-live/pull/23862) [`e6d5e3c`](https://github.com/LedgerHQ/ledger-live/commit/e6d5e3c668cabd575edfd44d7dfe47bf7f37e84e) Thanks [@amaslakov](https://github.com/amaslakov)! - List every active Tezos baker instead of a hardcoded whitelist, preselect Ledger by Kiln only when it is listed, and only list bakers that accept staking in the stake flow

- [#24147](https://github.com/LedgerHQ/ledger-live/pull/24147) [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump `@ledgerhq/dmk-ledger-wallet` to 0.8.0 and `@ledgerhq/device-signer-kit-solana` to 1.15.0, and keep the backup and show the out-of-memory screen when the OS update restore ends with an out-of-memory status

- [#24065](https://github.com/LedgerHQ/ledger-live/pull/24065) [`491bb20`](https://github.com/LedgerHQ/ledger-live/commit/491bb20c716d3ecb2737104ce851d85c1bce671f) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Return to the screen that opened device onboarding, and continue adding an account after onboarding opened from the lazy onboarding sheet

- [#24032](https://github.com/LedgerHQ/ledger-live/pull/24032) [`9c2d544`](https://github.com/LedgerHQ/ledger-live/commit/9c2d544e7dbf8bd06d6abff29361f2ccdb7c61e1) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsAddAddressFlowContent` has one props contract on both platforms: it takes the flow `state` and its callbacks, and each platform picks the step to render. On mobile it replaces the per-step `step`, `addressEntryProps`, `addressNameProps` and `addressReviewProps`, takes `onScanQrCode` and `bottomOffset`, and derives the name step action from the entry mode. The step components and their props types are no longer exported, the `.` entry has no `react-native` condition, and `./native` is gone.

- [#24031](https://github.com/LedgerHQ/ledger-live/pull/24031) [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsAddContactContent` of `@features/flow-contacts-add-contact` has one props contract on both platforms: `ContactsAddContactContentProps` gains the native-only `autoFocus`, and `ContactsAddContactContentNativeProps` is gone. The mobile content renders `ContactNameDisclaimer`. `ContactsAddContactDialog` moves to the `./web` entry, and `ContactsAddContactFooter` with `ContactsAddContactFooterProps` to the `./native` entry. The `.` entry has no `react-native` condition.

- [#24030](https://github.com/LedgerHQ/ledger-live/pull/24030) [`0c9ce30`](https://github.com/LedgerHQ/ledger-live/commit/0c9ce30960837b6cf52f5df9be2999a5c7377abf) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsDeleteAddressDialog` takes one props contract, `ContactsDeleteAddressDialogProps`, on both platforms. `ContactsDeleteAddressDrawerProps` and its unused `bottomInset` are gone: the native content reads the inset from its sheet. The `.` entry is one `src/index.ts`, with no `react-native` condition.

- [#24038](https://github.com/LedgerHQ/ledger-live/pull/24038) [`55dc039`](https://github.com/LedgerHQ/ledger-live/commit/55dc0396b8bea844c6b745dc54f8b5b7a01c0ecd) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsDeleteContactDialog` takes one props contract, `ContactsDeleteContactDialogProps`, on both platforms. `ContactsDeleteContactDrawerProps` and its unused `bottomInset` are gone: the native content reads the inset from its sheet. The `.` entry is one `src/index.ts`, with no `react-native` condition, and the package gets a `lint` script.

- [#24144](https://github.com/LedgerHQ/ledger-live/pull/24144) [`d7778b9`](https://github.com/LedgerHQ/ledger-live/commit/d7778b9a6fcaae428e8a4e30e0bcdab13e6b2c1d) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsRenameAddressDialog` takes one props contract, `ContactsRenameAddressDialogProps`, on both platforms, with `autoFocus` as its only native prop. `ContactsRenameAddressDrawerProps` and its `bottomInset` are gone: the native content reads the inset from its sheet. The `.` entry is one `src/index.ts`, with no `react-native` condition.

- [#24152](https://github.com/LedgerHQ/ledger-live/pull/24152) [`1dee328`](https://github.com/LedgerHQ/ledger-live/commit/1dee328bd842dce945aff197ecf14d665b453bfd) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsRenameContactDialog` is one universal component with one props contract, `ContactsRenameContactDialogProps`, which gains the native-only `autoFocus`. On mobile it renders the sheet content that `ContactsRenameContactDrawer` rendered: `ContactsRenameContactDrawer`, `ContactsRenameContactDrawerProps` and `bottomInset` are gone, the content reads the footer inset from its sheet and renders `ContactNameDisclaimer`. `ContactsRenameContactFooter` with `ContactsRenameContactFooterProps` moves to the `./native` entry. The `.` entry is one `src/index.ts`, with no `react-native` condition, and the package gets a `lint` script.

- [#24029](https://github.com/LedgerHQ/ledger-live/pull/24029) [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts-list` exports `ContactsListView` from `./web` and `./native`, each with its own props, and `ContactsAddContactHeaderButton` from `./native`. The `.` entry has no `react-native` condition and exports the list logic plus the universal `ContactsCompactList`, which now calls `onSelectContact` and takes an optional `testID`. `ContactsCompactRow` and `ContactsSearchNoResults` are no longer exported, and `@features/flow-contacts` stops re-exporting `ContactsAddContactHeaderButton`.

- [#24067](https://github.com/LedgerHQ/ledger-live/pull/24067) [`df941ac`](https://github.com/LedgerHQ/ledger-live/commit/df941acce2848e62f2a44f8d27cddf0ff28abe2b) Thanks [@dilaouid](https://github.com/dilaouid)! - testnet accounts have no countervalue, so the amount step only offers the crypto input (no fiat toggle or fiat equivalent) and amounts are always validated

- [#24169](https://github.com/LedgerHQ/ledger-live/pull/24169) [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account balance histories slice, add a Balance history page to the DevTools Accounts section and serve the balanceHistory kind for mock accounts

- [#24071](https://github.com/LedgerHQ/ledger-live/pull/24071) [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account operations slice and add an Operations page to the DevTools Accounts section

- [#24055](https://github.com/LedgerHQ/ledger-live/pull/24055) [`1b6b7b4`](https://github.com/LedgerHQ/ledger-live/commit/1b6b7b4992c299ac4de89316d77d5eb7c4da5399) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Open the Earn deposit and rewards simulator screens again when the Earn live app requests them

- [#24113](https://github.com/LedgerHQ/ledger-live/pull/24113) [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88) Thanks [@dilaouid](https://github.com/dilaouid)! - Add the coin module account data source, reading the balance of an account from its coin module, ranked before the full sync source

- [#24126](https://github.com/LedgerHQ/ledger-live/pull/24126) [`ad043a0`](https://github.com/LedgerHQ/ledger-live/commit/ad043a05221f24079c848075aab4e8b89fd87148) Thanks [@benruseau](https://github.com/benruseau)! - Reword the OS update backup banner and its reinstall and discard confirmations

- [#24115](https://github.com/LedgerHQ/ledger-live/pull/24115) [`22576ce`](https://github.com/LedgerHQ/ledger-live/commit/22576ce22eccf3c4230be1b7d18a308f36f68974) Thanks [@benruseau](https://github.com/benruseau)! - Reword the OS update preparing screen title to "Preparing update..."

- [#24120](https://github.com/LedgerHQ/ledger-live/pull/24120) [`7ea6c6c`](https://github.com/LedgerHQ/ledger-live/commit/7ea6c6c2bc292f61a962626171c28589d2488acb) Thanks [@benruseau](https://github.com/benruseau)! - Update the OS update progress screen wording and layout: show the update index as title, give the updating and restoring descriptions the product name, and space the progress bar from the text

- [#23351](https://github.com/LedgerHQ/ledger-live/pull/23351) [`80325b3`](https://github.com/LedgerHQ/ledger-live/commit/80325b3fe630a0405a8618dfe498ae480f3224e3) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - feat(perps): add the custom.perps.migrateAccount wallet API method, which hands a legacy Perps user the Hyperliquid account at their legacy address, adding it through the standard add account flow when the wallet has none

- [#24013](https://github.com/LedgerHQ/ledger-live/pull/24013) [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the ledgerlive://predictions deep link, which opens the Predictions live app with the link's query params. On mobile, https universal links (ledger.go.link) now go through the same deep link handling as ledgerlive:// links

- [#24179](https://github.com/LedgerHQ/ledger-live/pull/24179) [`52755c2`](https://github.com/LedgerHQ/ledger-live/commit/52755c2351e960dcc200da3885817ca0e6e9c8a2) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - updated styles for Aleo new send flow

- [#24078](https://github.com/LedgerHQ/ledger-live/pull/24078) [`744ea65`](https://github.com/LedgerHQ/ledger-live/commit/744ea654c6f1af9617d1d5fd3eb4706e43b755cc) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Show the Android status bar once the splash screen is hidden instead of during the startup

- [#24023](https://github.com/LedgerHQ/ledger-live/pull/24023) [`5ee3531`](https://github.com/LedgerHQ/ledger-live/commit/5ee353134af44380757863ca650a34ab5db02d8a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a ledgerlive://contacts deeplink that opens Contacts when lwmContacts is enabled

- [#24046](https://github.com/LedgerHQ/ledger-live/pull/24046) [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add unifiedEntryPoints param to the deviceOnboarding feature flag, off by default. Mobile DevTools › Onboarding shows its switch automatically

- [#24069](https://github.com/LedgerHQ/ledger-live/pull/24069) [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show "Device genuine" when onboarding cannot say the firmware is current

- [#24103](https://github.com/LedgerHQ/ledger-live/pull/24103) [`362cd7c`](https://github.com/LedgerHQ/ledger-live/commit/362cd7cf072c2405aa30ea460421123b0fe126fb) Thanks [@benruseau](https://github.com/benruseau)! - Add a link to the device OS release notes on the OS update What's New screen

- [#23978](https://github.com/LedgerHQ/ledger-live/pull/23978) [`604337a`](https://github.com/LedgerHQ/ledger-live/commit/604337ae838d77457b41bf42ad075a3016edf80d) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Skip the account buy sheet when only one asset can be bought

- [#22966](https://github.com/LedgerHQ/ledger-live/pull/22966) [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf) Thanks [@qperrot](https://github.com/qperrot)! - Remove deprecated Moonbeam and Moonriver blockchains and the `currencyMoonriver` feature flag

- [#24018](https://github.com/LedgerHQ/ledger-live/pull/24018) [`72d3162`](https://github.com/LedgerHQ/ledger-live/commit/72d316256abfab15315b90a3343bc1769b687aa5) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Show Aleo estimated signing time on the mobile send Amount step

- [#24258](https://github.com/LedgerHQ/ledger-live/pull/24258) [`16ef2fa`](https://github.com/LedgerHQ/ledger-live/commit/16ef2fab932ca52098c9029467faf627076de0c8) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): keep transactions within the 4 instructions the Nano S app parses, by leaving out the compute-unit limit when it and the price don't both fit (a stake creation with its delegation, a token transfer creating the recipient account with a memo), instead of requiring blind signing

- [#24211](https://github.com/LedgerHQ/ledger-live/pull/24211) [`36e144a`](https://github.com/LedgerHQ/ledger-live/commit/36e144afe57150e76eda4febf2f489c2efebe3ec) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Pay address verification stays on the device when the account syncs.

- [#24034](https://github.com/LedgerHQ/ledger-live/pull/24034) [`45a994e`](https://github.com/LedgerHQ/ledger-live/commit/45a994ec10d023d2bc1e785dde0e8a6e36c1b855) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Keep the genuine-check success screen up and fade into Ledger Sync

- [#24080](https://github.com/LedgerHQ/ledger-live/pull/24080) [`08aafc3`](https://github.com/LedgerHQ/ledger-live/commit/08aafc35e7abe1948b34f149d946d1114d6a39a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade rspack to 2.3.0, rsbuild to 2.3.0 and rslib to 1.0.5

### Patch Changes

- Updated dependencies [[`5be64be`](https://github.com/LedgerHQ/ledger-live/commit/5be64be2b44e1ad7358a2b6db2ab56108ef73fd0), [`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e), [`c1c388f`](https://github.com/LedgerHQ/ledger-live/commit/c1c388f850e9d045f87acb13b9af8fc71e546b45), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6), [`08324bd`](https://github.com/LedgerHQ/ledger-live/commit/08324bd138b45b83dc0b763cddc284411a4e9577), [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3), [`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`8854aff`](https://github.com/LedgerHQ/ledger-live/commit/8854aff9cace72ad17c6d9fd7ee98a4dcd65ecb1), [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c), [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c), [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11), [`9c2d544`](https://github.com/LedgerHQ/ledger-live/commit/9c2d544e7dbf8bd06d6abff29361f2ccdb7c61e1), [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca), [`0c9ce30`](https://github.com/LedgerHQ/ledger-live/commit/0c9ce30960837b6cf52f5df9be2999a5c7377abf), [`55dc039`](https://github.com/LedgerHQ/ledger-live/commit/55dc0396b8bea844c6b745dc54f8b5b7a01c0ecd), [`d7778b9`](https://github.com/LedgerHQ/ledger-live/commit/d7778b9a6fcaae428e8a4e30e0bcdab13e6b2c1d), [`1dee328`](https://github.com/LedgerHQ/ledger-live/commit/1dee328bd842dce945aff197ecf14d665b453bfd), [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6), [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d), [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51), [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb), [`97be95e`](https://github.com/LedgerHQ/ledger-live/commit/97be95ecba1a1989b8d5ccfc5c4bdf96cc60e767), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820), [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88), [`c8c49b0`](https://github.com/LedgerHQ/ledger-live/commit/c8c49b07639f2f855e8acb5af7d3def3c1a69e13), [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c), [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4), [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de), [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9), [`e6382fe`](https://github.com/LedgerHQ/ledger-live/commit/e6382fec7ac8b74c432990ecfe9a49224267bb77), [`604337a`](https://github.com/LedgerHQ/ledger-live/commit/604337ae838d77457b41bf42ad075a3016edf80d), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea), [`c50f3fa`](https://github.com/LedgerHQ/ledger-live/commit/c50f3fac1c822d61332dbb512b21cdda6bb57210)]:
  - @features/flow-account-detail-notices@0.3.0
  - @domain/entity-account-operation@0.1.0
  - @shared/auth@0.8.0
  - @features/flow-account-detail-hero@0.3.0
  - @domain/entity-account-data@0.4.0
  - @domain/api-account-data@0.4.0
  - @domain/entity-account-balance-history@0.1.0
  - @devtools/bindings@0.14.0
  - @features/flow-account-detail-delegations@0.2.0
  - @features/flow-account-detail@0.3.0
  - @features/flow-account-detail-settings@0.3.0
  - @shared/api-services@0.12.0
  - @domain/entity-currency-crypto@0.18.0
  - @features/platform-currencies@0.12.0
  - @shared/feature-flags@0.29.0
  - @ledgerhq/types-live@6.130.0
  - @ledgerhq/ledger-wallet-framework@3.10.0
  - @ledgerhq/live-dmk-shared@0.38.0
  - @features/platform-feature-flags@0.11.0
  - @features/flow-contacts-add-address@0.9.0
  - @features/flow-contacts-add-contact@0.10.0
  - @features/flow-pay-contact@0.8.0
  - @features/flow-contacts-delete-address@0.4.0
  - @features/flow-contacts-delete-contact@0.5.0
  - @features/flow-contacts-edit-address@0.7.0
  - @features/flow-contacts-edit-contact@0.9.0
  - @features/flow-contacts-list@0.12.0
  - @features/flow-contacts@0.17.0
  - @features/flow-portfolio-services-entry-points@0.2.0
  - @devtools/shell@0.13.0
  - @domain/entity-account@0.2.0
  - @features/platform-account-source-coin-module@0.1.0
  - @features/flow-pay-card-assets@0.6.0
  - @features/flow-pay-card-details@0.10.0
  - @features/flow-pay-card@0.8.0
  - @features/platform-predictions@0.3.0
  - @features/platform-device-onboarding@0.4.0
  - @features/platform-aggregated-assets@0.6.0
  - @shared/env@0.12.0
  - @ledgerhq/live-send@0.1.6
  - @domain/entity-account-balance@0.2.2
  - @domain/api-aggregated-assets@0.6.3
  - @domain/api-card-management@0.8.4
  - @domain/api-currency-fiat@0.5.1
  - @domain/api-currency-token@0.7.1
  - @domain/api-market-countervalues@0.2.3
  - @domain/api-market-index-altcoin-season@0.4.4
  - @domain/api-market-index-fear-and-greed@0.4.4
  - @domain/api-push-devices@0.2.11
  - @features/platform-card@0.8.3
  - @domain/entity-contact@0.12.3
  - @domain/entity-currency@0.4.9
  - @domain/entity-currency-token@0.5.8
  - @domain/entity-market-countervalues@0.4.2
  - @features/flow-contacts-detail@0.3.1
  - @features/platform-account-analytics@0.2.0
  - @features/platform-contacts@0.12.1
  - @features/platform-market-countervalues@0.4.1
  - @ledgerhq/coin-bitcoin@1.1.1
  - @ledgerhq/live-wallet@1.1.9
  - @ledgerhq/wallet-analytics@0.5.4
  - @ledgerhq/wallet-pnl@0.8.3
  - @features/flow-large-screen-upsell@2.3.1
  - @features/flow-pay-feature-tour@0.8.3
  - @features/platform-feature-flags-firebase@0.1.3
  - @ledgerhq/coin-canton@1.6.1
  - @ledgerhq/coin-casper@3.7.1
  - @ledgerhq/coin-concordium@1.7.1
  - @ledgerhq/coin-filecoin@2.6.1
  - @ledgerhq/coin-multiversx@1.5.1
  - @ledgerhq/coin-stacks@0.35.1
  - @ledgerhq/device-core@0.11.22
  - @ledgerhq/live-signer-evm@0.24.4
  - @ledgerhq/transaction-observability@0.6.1
  - @ledgerhq/live-dmk-mobile@0.33.1
  - @ledgerhq/live-signer-tron@0.2.4
  - @features/flow-analytics-consent@0.2.12
  - @domain/entity-account-name@0.3.1
  - @domain/entity-starred-account@0.0.4
  - @features/platform-env@0.4.4
  - @features/flow-pay-card-auth@0.11.1
  - @features/flow-pay-card-transactions@0.7.1
  - @features/flow-pay-card-widget@0.6.2
  - @features/flow-fear-and-greed@0.5.1
  - @features/flow-app-availability@0.3.1
  - @features/platform-content-ab-tests@0.2.3

## 4.27.0-next.1

### Minor Changes

- [#24258](https://github.com/LedgerHQ/ledger-live/pull/24258) [`16ef2fa`](https://github.com/LedgerHQ/ledger-live/commit/16ef2fab932ca52098c9029467faf627076de0c8) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): keep transactions within the 4 instructions the Nano S app parses, by leaving out the compute-unit limit when it and the price don't both fit (a stake creation with its delegation, a token transfer creating the recipient account with a memo), instead of requiring blind signing

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-send@0.1.6-next.1

## 4.27.0-next.0

### Minor Changes

- [#23894](https://github.com/LedgerHQ/ledger-live/pull/23894) [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` replaces `authApiExtra` with `createAuthMiddleware`: the auth provider is held by a store middleware instead of the thunk `extraArgument`, and `getAuthProvider(dispatch)` reads it.

- [#23950](https://github.com/LedgerHQ/ledger-live/pull/23950) [`bd460c3`](https://github.com/LedgerHQ/ledger-live/commit/bd460c335bd17d382386e6efca34660efecb50f5) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWM Account Detail renders the family custom section in place of the placeholder: the account notices from `@features/flow-account-detail-notices` (currency status, custom banner, Robinhood disclaimer, Perps), then the existing family blocks from the generated maps, without the "Powered by" cards. The section adds no space when it has nothing to show.

- [#24166](https://github.com/LedgerHQ/ledger-live/pull/24166) [`7cb4286`](https://github.com/LedgerHQ/ledger-live/commit/7cb4286473bb5f755a833f874498ed63e71d502f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the address type of an account (Native segwit, Taproot...) as a tag in the account hero, the Asset Detail addresses and the Crypto Addresses table

- [#24111](https://github.com/LedgerHQ/ledger-live/pull/24111) [`c1c388f`](https://github.com/LedgerHQ/ledger-live/commit/c1c388f850e9d045f87acb13b9af8fc71e546b45) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Center the account empty state and show the coins icon without a background

- [#24084](https://github.com/LedgerHQ/ledger-live/pull/24084) [`b279fa5`](https://github.com/LedgerHQ/ledger-live/commit/b279fa5852e1781d533489961bb92a5ce56d1ac1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana stakes with the shared Lumen delegation component

- [#24083](https://github.com/LedgerHQ/ledger-live/pull/24083) [`00e6b35`](https://github.com/LedgerHQ/ledger-live/commit/00e6b35f033ff81ce92365d56b630d3302b49a9c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Tron votes with the shared Lumen delegation component

- [#24082](https://github.com/LedgerHQ/ledger-live/pull/24082) [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the shared delegation section of Account Detail (Lumen table on LWD, list with a bottom sheet on LWM) and the family slot that lets a family use it

- [#24106](https://github.com/LedgerHQ/ledger-live/pull/24106) [`6a57877`](https://github.com/LedgerHQ/ledger-live/commit/6a5787794620a64fc8a1e92edf1325fbbae92046) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail offers a "+ Add" action in the Assets section for Algorand, Stellar and Hedera (Algorand and Stellar on mobile)

- [#24108](https://github.com/LedgerHQ/ledger-live/pull/24108) [`6c4c4bf`](https://github.com/LedgerHQ/ledger-live/commit/6c4c4bf2e840cfff30c8c913082c64b0a668177e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana and Tron balances as Lumen cards with the shared balance summary component

- [#24122](https://github.com/LedgerHQ/ledger-live/pull/24122) [`7cd4567`](https://github.com/LedgerHQ/ledger-live/commit/7cd4567eb848e6fda0e80ea4df177528caa017d7) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail notice banners show their full description instead of cutting it after 5 lines.

- [#24172](https://github.com/LedgerHQ/ledger-live/pull/24172) [`5d8a2c6`](https://github.com/LedgerHQ/ledger-live/commit/5d8a2c6e6054e93e5de7e6afe63f0fe00bf7b55d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail assets are clickable and open the Asset Detail page of the asset

- [#24040](https://github.com/LedgerHQ/ledger-live/pull/24040) [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3) Thanks [@ysitbon](https://github.com/ysitbon)! - `AccountSettings` moves to the web platform entry `@features/flow-account-detail-settings/web` and `AccountSettingsSheet` to the native platform entry `@features/flow-account-detail-settings/native`; `AccountSettingsDialog` becomes internal. The universal entry is one unconditioned `src/index.ts` holding the menu, advanced logs and remove contents and `buildAdvancedLogs`, and imports carry no platform suffix.

- [#23953](https://github.com/LedgerHQ/ledger-live/pull/23953) [`cd14395`](https://github.com/LedgerHQ/ledger-live/commit/cd1439596d45fd4f66a4c778c9a678644078bbca) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - add the balance type step to the new send flow on mobile and reuse the shared balance type copy for Aleo

- [#24037](https://github.com/LedgerHQ/ledger-live/pull/24037) [`80d289e`](https://github.com/LedgerHQ/ledger-live/commit/80d289ec143c40fe6ad315d6e99c21cd04da1d0c) Thanks [@ysitbon](https://github.com/ysitbon)! - List the `@shared/api-services` backends once with `defineApiServices`, which builds their reducers, middlewares and thunk `extraArgument`

- [#24024](https://github.com/LedgerHQ/ledger-live/pull/24024) [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137) Thanks [@qperrot](https://github.com/qperrot)! - Remove Blast and Blast Sepolia, whose chain shut down

- [#24051](https://github.com/LedgerHQ/ledger-live/pull/24051) [`dac5bdb`](https://github.com/LedgerHQ/ledger-live/commit/dac5bdbc08d646a4088508fea7d7a01e83816403) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open Get Started with an entry source from Portfolio, lazy onboarding and My Wallet behind unifiedEntryPoints

- [#23862](https://github.com/LedgerHQ/ledger-live/pull/23862) [`e6d5e3c`](https://github.com/LedgerHQ/ledger-live/commit/e6d5e3c668cabd575edfd44d7dfe47bf7f37e84e) Thanks [@amaslakov](https://github.com/amaslakov)! - List every active Tezos baker instead of a hardcoded whitelist, preselect Ledger by Kiln only when it is listed, and only list bakers that accept staking in the stake flow

- [#24147](https://github.com/LedgerHQ/ledger-live/pull/24147) [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump `@ledgerhq/dmk-ledger-wallet` to 0.8.0 and `@ledgerhq/device-signer-kit-solana` to 1.15.0, and keep the backup and show the out-of-memory screen when the OS update restore ends with an out-of-memory status

- [#24065](https://github.com/LedgerHQ/ledger-live/pull/24065) [`491bb20`](https://github.com/LedgerHQ/ledger-live/commit/491bb20c716d3ecb2737104ce851d85c1bce671f) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Return to the screen that opened device onboarding, and continue adding an account after onboarding opened from the lazy onboarding sheet

- [#24032](https://github.com/LedgerHQ/ledger-live/pull/24032) [`9c2d544`](https://github.com/LedgerHQ/ledger-live/commit/9c2d544e7dbf8bd06d6abff29361f2ccdb7c61e1) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsAddAddressFlowContent` has one props contract on both platforms: it takes the flow `state` and its callbacks, and each platform picks the step to render. On mobile it replaces the per-step `step`, `addressEntryProps`, `addressNameProps` and `addressReviewProps`, takes `onScanQrCode` and `bottomOffset`, and derives the name step action from the entry mode. The step components and their props types are no longer exported, the `.` entry has no `react-native` condition, and `./native` is gone.

- [#24031](https://github.com/LedgerHQ/ledger-live/pull/24031) [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsAddContactContent` of `@features/flow-contacts-add-contact` has one props contract on both platforms: `ContactsAddContactContentProps` gains the native-only `autoFocus`, and `ContactsAddContactContentNativeProps` is gone. The mobile content renders `ContactNameDisclaimer`. `ContactsAddContactDialog` moves to the `./web` entry, and `ContactsAddContactFooter` with `ContactsAddContactFooterProps` to the `./native` entry. The `.` entry has no `react-native` condition.

- [#24030](https://github.com/LedgerHQ/ledger-live/pull/24030) [`0c9ce30`](https://github.com/LedgerHQ/ledger-live/commit/0c9ce30960837b6cf52f5df9be2999a5c7377abf) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsDeleteAddressDialog` takes one props contract, `ContactsDeleteAddressDialogProps`, on both platforms. `ContactsDeleteAddressDrawerProps` and its unused `bottomInset` are gone: the native content reads the inset from its sheet. The `.` entry is one `src/index.ts`, with no `react-native` condition.

- [#24038](https://github.com/LedgerHQ/ledger-live/pull/24038) [`55dc039`](https://github.com/LedgerHQ/ledger-live/commit/55dc0396b8bea844c6b745dc54f8b5b7a01c0ecd) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsDeleteContactDialog` takes one props contract, `ContactsDeleteContactDialogProps`, on both platforms. `ContactsDeleteContactDrawerProps` and its unused `bottomInset` are gone: the native content reads the inset from its sheet. The `.` entry is one `src/index.ts`, with no `react-native` condition, and the package gets a `lint` script.

- [#24144](https://github.com/LedgerHQ/ledger-live/pull/24144) [`d7778b9`](https://github.com/LedgerHQ/ledger-live/commit/d7778b9a6fcaae428e8a4e30e0bcdab13e6b2c1d) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsRenameAddressDialog` takes one props contract, `ContactsRenameAddressDialogProps`, on both platforms, with `autoFocus` as its only native prop. `ContactsRenameAddressDrawerProps` and its `bottomInset` are gone: the native content reads the inset from its sheet. The `.` entry is one `src/index.ts`, with no `react-native` condition.

- [#24152](https://github.com/LedgerHQ/ledger-live/pull/24152) [`1dee328`](https://github.com/LedgerHQ/ledger-live/commit/1dee328bd842dce945aff197ecf14d665b453bfd) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsRenameContactDialog` is one universal component with one props contract, `ContactsRenameContactDialogProps`, which gains the native-only `autoFocus`. On mobile it renders the sheet content that `ContactsRenameContactDrawer` rendered: `ContactsRenameContactDrawer`, `ContactsRenameContactDrawerProps` and `bottomInset` are gone, the content reads the footer inset from its sheet and renders `ContactNameDisclaimer`. `ContactsRenameContactFooter` with `ContactsRenameContactFooterProps` moves to the `./native` entry. The `.` entry is one `src/index.ts`, with no `react-native` condition, and the package gets a `lint` script.

- [#24029](https://github.com/LedgerHQ/ledger-live/pull/24029) [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts-list` exports `ContactsListView` from `./web` and `./native`, each with its own props, and `ContactsAddContactHeaderButton` from `./native`. The `.` entry has no `react-native` condition and exports the list logic plus the universal `ContactsCompactList`, which now calls `onSelectContact` and takes an optional `testID`. `ContactsCompactRow` and `ContactsSearchNoResults` are no longer exported, and `@features/flow-contacts` stops re-exporting `ContactsAddContactHeaderButton`.

- [#24067](https://github.com/LedgerHQ/ledger-live/pull/24067) [`df941ac`](https://github.com/LedgerHQ/ledger-live/commit/df941acce2848e62f2a44f8d27cddf0ff28abe2b) Thanks [@dilaouid](https://github.com/dilaouid)! - testnet accounts have no countervalue, so the amount step only offers the crypto input (no fiat toggle or fiat equivalent) and amounts are always validated

- [#24169](https://github.com/LedgerHQ/ledger-live/pull/24169) [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account balance histories slice, add a Balance history page to the DevTools Accounts section and serve the balanceHistory kind for mock accounts

- [#24071](https://github.com/LedgerHQ/ledger-live/pull/24071) [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account operations slice and add an Operations page to the DevTools Accounts section

- [#24055](https://github.com/LedgerHQ/ledger-live/pull/24055) [`1b6b7b4`](https://github.com/LedgerHQ/ledger-live/commit/1b6b7b4992c299ac4de89316d77d5eb7c4da5399) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Open the Earn deposit and rewards simulator screens again when the Earn live app requests them

- [#24113](https://github.com/LedgerHQ/ledger-live/pull/24113) [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88) Thanks [@dilaouid](https://github.com/dilaouid)! - Add the coin module account data source, reading the balance of an account from its coin module, ranked before the full sync source

- [#24126](https://github.com/LedgerHQ/ledger-live/pull/24126) [`ad043a0`](https://github.com/LedgerHQ/ledger-live/commit/ad043a05221f24079c848075aab4e8b89fd87148) Thanks [@benruseau](https://github.com/benruseau)! - Reword the OS update backup banner and its reinstall and discard confirmations

- [#24115](https://github.com/LedgerHQ/ledger-live/pull/24115) [`22576ce`](https://github.com/LedgerHQ/ledger-live/commit/22576ce22eccf3c4230be1b7d18a308f36f68974) Thanks [@benruseau](https://github.com/benruseau)! - Reword the OS update preparing screen title to "Preparing update..."

- [#24120](https://github.com/LedgerHQ/ledger-live/pull/24120) [`7ea6c6c`](https://github.com/LedgerHQ/ledger-live/commit/7ea6c6c2bc292f61a962626171c28589d2488acb) Thanks [@benruseau](https://github.com/benruseau)! - Update the OS update progress screen wording and layout: show the update index as title, give the updating and restoring descriptions the product name, and space the progress bar from the text

- [#23351](https://github.com/LedgerHQ/ledger-live/pull/23351) [`80325b3`](https://github.com/LedgerHQ/ledger-live/commit/80325b3fe630a0405a8618dfe498ae480f3224e3) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - feat(perps): add the custom.perps.migrateAccount wallet API method, which hands a legacy Perps user the Hyperliquid account at their legacy address, adding it through the standard add account flow when the wallet has none

- [#24013](https://github.com/LedgerHQ/ledger-live/pull/24013) [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the ledgerlive://predictions deep link, which opens the Predictions live app with the link's query params. On mobile, https universal links (ledger.go.link) now go through the same deep link handling as ledgerlive:// links

- [#24179](https://github.com/LedgerHQ/ledger-live/pull/24179) [`52755c2`](https://github.com/LedgerHQ/ledger-live/commit/52755c2351e960dcc200da3885817ca0e6e9c8a2) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - updated styles for Aleo new send flow

- [#24078](https://github.com/LedgerHQ/ledger-live/pull/24078) [`744ea65`](https://github.com/LedgerHQ/ledger-live/commit/744ea654c6f1af9617d1d5fd3eb4706e43b755cc) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Show the Android status bar once the splash screen is hidden instead of during the startup

- [#24023](https://github.com/LedgerHQ/ledger-live/pull/24023) [`5ee3531`](https://github.com/LedgerHQ/ledger-live/commit/5ee353134af44380757863ca650a34ab5db02d8a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a ledgerlive://contacts deeplink that opens Contacts when lwmContacts is enabled

- [#24046](https://github.com/LedgerHQ/ledger-live/pull/24046) [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add unifiedEntryPoints param to the deviceOnboarding feature flag, off by default. Mobile DevTools › Onboarding shows its switch automatically

- [#24069](https://github.com/LedgerHQ/ledger-live/pull/24069) [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show "Device genuine" when onboarding cannot say the firmware is current

- [#24103](https://github.com/LedgerHQ/ledger-live/pull/24103) [`362cd7c`](https://github.com/LedgerHQ/ledger-live/commit/362cd7cf072c2405aa30ea460421123b0fe126fb) Thanks [@benruseau](https://github.com/benruseau)! - Add a link to the device OS release notes on the OS update What's New screen

- [#23978](https://github.com/LedgerHQ/ledger-live/pull/23978) [`604337a`](https://github.com/LedgerHQ/ledger-live/commit/604337ae838d77457b41bf42ad075a3016edf80d) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Skip the account buy sheet when only one asset can be bought

- [#22966](https://github.com/LedgerHQ/ledger-live/pull/22966) [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf) Thanks [@qperrot](https://github.com/qperrot)! - Remove deprecated Moonbeam and Moonriver blockchains and the `currencyMoonriver` feature flag

- [#24018](https://github.com/LedgerHQ/ledger-live/pull/24018) [`72d3162`](https://github.com/LedgerHQ/ledger-live/commit/72d316256abfab15315b90a3343bc1769b687aa5) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Show Aleo estimated signing time on the mobile send Amount step

- [#24211](https://github.com/LedgerHQ/ledger-live/pull/24211) [`36e144a`](https://github.com/LedgerHQ/ledger-live/commit/36e144afe57150e76eda4febf2f489c2efebe3ec) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Pay address verification stays on the device when the account syncs.

- [#24034](https://github.com/LedgerHQ/ledger-live/pull/24034) [`45a994e`](https://github.com/LedgerHQ/ledger-live/commit/45a994ec10d023d2bc1e785dde0e8a6e36c1b855) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Keep the genuine-check success screen up and fade into Ledger Sync

- [#24080](https://github.com/LedgerHQ/ledger-live/pull/24080) [`08aafc3`](https://github.com/LedgerHQ/ledger-live/commit/08aafc35e7abe1948b34f149d946d1114d6a39a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade rspack to 2.3.0, rsbuild to 2.3.0 and rslib to 1.0.5

### Patch Changes

- Updated dependencies [[`5be64be`](https://github.com/LedgerHQ/ledger-live/commit/5be64be2b44e1ad7358a2b6db2ab56108ef73fd0), [`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e), [`c1c388f`](https://github.com/LedgerHQ/ledger-live/commit/c1c388f850e9d045f87acb13b9af8fc71e546b45), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6), [`08324bd`](https://github.com/LedgerHQ/ledger-live/commit/08324bd138b45b83dc0b763cddc284411a4e9577), [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3), [`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`8854aff`](https://github.com/LedgerHQ/ledger-live/commit/8854aff9cace72ad17c6d9fd7ee98a4dcd65ecb1), [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c), [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c), [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11), [`9c2d544`](https://github.com/LedgerHQ/ledger-live/commit/9c2d544e7dbf8bd06d6abff29361f2ccdb7c61e1), [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca), [`0c9ce30`](https://github.com/LedgerHQ/ledger-live/commit/0c9ce30960837b6cf52f5df9be2999a5c7377abf), [`55dc039`](https://github.com/LedgerHQ/ledger-live/commit/55dc0396b8bea844c6b745dc54f8b5b7a01c0ecd), [`d7778b9`](https://github.com/LedgerHQ/ledger-live/commit/d7778b9a6fcaae428e8a4e30e0bcdab13e6b2c1d), [`1dee328`](https://github.com/LedgerHQ/ledger-live/commit/1dee328bd842dce945aff197ecf14d665b453bfd), [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6), [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d), [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51), [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb), [`97be95e`](https://github.com/LedgerHQ/ledger-live/commit/97be95ecba1a1989b8d5ccfc5c4bdf96cc60e767), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820), [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88), [`c8c49b0`](https://github.com/LedgerHQ/ledger-live/commit/c8c49b07639f2f855e8acb5af7d3def3c1a69e13), [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c), [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4), [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de), [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9), [`e6382fe`](https://github.com/LedgerHQ/ledger-live/commit/e6382fec7ac8b74c432990ecfe9a49224267bb77), [`604337a`](https://github.com/LedgerHQ/ledger-live/commit/604337ae838d77457b41bf42ad075a3016edf80d), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea), [`c50f3fa`](https://github.com/LedgerHQ/ledger-live/commit/c50f3fac1c822d61332dbb512b21cdda6bb57210)]:
  - @features/flow-account-detail-notices@0.3.0-next.0
  - @domain/entity-account-operation@0.1.0-next.0
  - @shared/auth@0.8.0-next.0
  - @features/flow-account-detail-hero@0.3.0-next.0
  - @domain/entity-account-data@0.4.0-next.0
  - @domain/api-account-data@0.4.0-next.0
  - @domain/entity-account-balance-history@0.1.0-next.0
  - @devtools/bindings@0.14.0-next.0
  - @features/flow-account-detail-delegations@0.2.0-next.0
  - @features/flow-account-detail@0.3.0-next.0
  - @features/flow-account-detail-settings@0.3.0-next.0
  - @shared/api-services@0.12.0-next.0
  - @domain/entity-currency-crypto@0.18.0-next.0
  - @features/platform-currencies@0.12.0-next.0
  - @shared/feature-flags@0.29.0-next.0
  - @ledgerhq/types-live@6.130.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.10.0-next.0
  - @ledgerhq/live-dmk-shared@0.38.0-next.0
  - @features/platform-feature-flags@0.11.0-next.0
  - @features/flow-contacts-add-address@0.9.0-next.0
  - @features/flow-contacts-add-contact@0.10.0-next.0
  - @features/flow-pay-contact@0.8.0-next.0
  - @features/flow-contacts-delete-address@0.4.0-next.0
  - @features/flow-contacts-delete-contact@0.5.0-next.0
  - @features/flow-contacts-edit-address@0.7.0-next.0
  - @features/flow-contacts-edit-contact@0.9.0-next.0
  - @features/flow-contacts-list@0.12.0-next.0
  - @features/flow-contacts@0.17.0-next.0
  - @features/flow-portfolio-services-entry-points@0.2.0-next.0
  - @devtools/shell@0.13.0-next.0
  - @domain/entity-account@0.2.0-next.0
  - @features/platform-account-source-coin-module@0.1.0-next.0
  - @features/flow-pay-card-assets@0.6.0-next.0
  - @features/flow-pay-card-details@0.10.0-next.0
  - @features/flow-pay-card@0.8.0-next.0
  - @features/platform-predictions@0.3.0-next.0
  - @features/platform-device-onboarding@0.4.0-next.0
  - @features/platform-aggregated-assets@0.6.0-next.0
  - @shared/env@0.12.0-next.0
  - @ledgerhq/live-send@0.1.6-next.0
  - @domain/entity-account-balance@0.2.2-next.0
  - @domain/api-aggregated-assets@0.6.3-next.0
  - @domain/api-card-management@0.8.4-next.0
  - @domain/api-currency-fiat@0.5.1-next.0
  - @domain/api-currency-token@0.7.1-next.0
  - @domain/api-market-countervalues@0.2.3-next.0
  - @domain/api-market-index-altcoin-season@0.4.4-next.0
  - @domain/api-market-index-fear-and-greed@0.4.4-next.0
  - @domain/api-push-devices@0.2.11-next.0
  - @features/platform-card@0.8.3-next.0
  - @domain/entity-contact@0.12.3-next.0
  - @domain/entity-currency@0.4.9-next.0
  - @domain/entity-currency-token@0.5.8-next.0
  - @domain/entity-market-countervalues@0.4.2-next.0
  - @features/flow-contacts-detail@0.3.1-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-contacts@0.12.1-next.0
  - @features/platform-market-countervalues@0.4.1-next.0
  - @ledgerhq/coin-bitcoin@1.1.1-next.0
  - @ledgerhq/live-wallet@1.1.9-next.0
  - @ledgerhq/wallet-analytics@0.5.4-next.0
  - @ledgerhq/wallet-pnl@0.8.3-next.0
  - @features/flow-large-screen-upsell@2.3.1-next.0
  - @features/flow-pay-feature-tour@0.8.3-next.0
  - @features/platform-feature-flags-firebase@0.1.3-next.0
  - @ledgerhq/coin-canton@1.6.1-next.0
  - @ledgerhq/coin-casper@3.7.1-next.0
  - @ledgerhq/coin-concordium@1.7.1-next.0
  - @ledgerhq/coin-filecoin@2.6.1-next.0
  - @ledgerhq/coin-multiversx@1.5.1-next.0
  - @ledgerhq/coin-stacks@0.35.1-next.0
  - @ledgerhq/device-core@0.11.22-next.0
  - @ledgerhq/live-signer-evm@0.24.4-next.0
  - @ledgerhq/transaction-observability@0.6.1-next.0
  - @ledgerhq/live-dmk-mobile@0.33.1-next.0
  - @ledgerhq/live-signer-tron@0.2.4-next.0
  - @features/flow-analytics-consent@0.2.12-next.0
  - @domain/entity-account-name@0.3.1-next.0
  - @domain/entity-starred-account@0.0.4-next.0
  - @features/platform-env@0.4.4-next.0
  - @features/flow-pay-card-auth@0.11.1-next.0
  - @features/flow-pay-card-transactions@0.7.1-next.0
  - @features/flow-pay-card-widget@0.6.2-next.0
  - @features/flow-fear-and-greed@0.5.1-next.0
  - @features/flow-app-availability@0.3.1-next.0
  - @features/platform-content-ab-tests@0.2.3-next.0

## 4.26.0

### Minor Changes

- [#23761](https://github.com/LedgerHQ/ledger-live/pull/23761) [`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWD Account Detail shows the account hero: the account balance (native and token sub-accounts countervalue) and the Receive · Send · Buy · Sell · Earn quick actions. The hero package exposes web views through a new `./web` entry, including an account-scoped asset picker dialog. On desktop, Sell is now hidden when the currency is not on the ramp, like Buy. Both apps now build the hero port with shared `useAvailableAssetsByAction` and `useAccountHeroStatus` hooks from the hero package.

- [#23642](https://github.com/LedgerHQ/ledger-live/pull/23642) [`2d59612`](https://github.com/LedgerHQ/ledger-live/commit/2d59612bd7cf070c885652cc1155be4347b189fc) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): drop jcenter in fast-pbkdf2 patch (LIVE-38232)

- [#23863](https://github.com/LedgerHQ/ledger-live/pull/23863) [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf) Thanks [@LL782](https://github.com/LL782)! - The OFAC-sanctioned fiat list now has one owner, `@domain/entity-currency-fiat`, behind `isSanctionedFiatTicker(ticker)`. The package no longer exports `OFAC_FIAT_TICKERS`, and `@ledgerhq/live-common/currencies` no longer exports `OFAC_CURRENCIES`. Both apps and `@domain/api-currency-fiat` call the new function.

- [#23614](https://github.com/LedgerHQ/ledger-live/pull/23614) [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18) Thanks [@thesan](https://github.com/thesan)! - Add the App config devtool: it shows the default option of the build, then lists each app config switch with its options and their values, the option the session runs on and the one saved for the next. Selecting an option saves its id, and selecting the default removes it so the switch follows the default again; neither reloads. The Reload button (Restart on mobile) only appears while a saved option differs from the current one, and applies every saved change at once: a renderer reload on desktop, an app restart on mobile. A search bar and an All / Switched filter narrow the list. `resolveAppConfig` now returns `{ config, session }`: `session` is what it resolved the session from, which both stores pass to `createAppConfigMiddleware` with their reload. The middleware sets the new `appConfig` slice, saves the `selectAppConfigOption` and `resetAppConfigSwitch` actions to the storage and reloads on `reloadAppConfig`. `ConfigStorage` gains `remove`.

- [#23547](https://github.com/LedgerHQ/ledger-live/pull/23547) [`1be96b8`](https://github.com/LedgerHQ/ledger-live/commit/1be96b8f48031e15d115b1d9c9dba150b6e63149) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The Transfer sheet now receives its scope (wallet, asset or account) when it is opened instead of through mount props. The account scope opens Receive directly on the account; Send asks which asset of the account to send when several have a spendable balance, and is disabled when none has. Portfolio and Asset Detail behaviour is unchanged.

- [#23861](https://github.com/LedgerHQ/ledger-live/pull/23861) [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The hero package exposes `AccountEmptyState` (`./web` and `./native`): a Lumen `Spot` with the coins icon, "No activity yet" and a description of the funding actions available on the account (Receive, Swap, Buy), one full sentence per combination. Both apps get the English copy. The empty-state rule model is renamed `AccountEmptyStateModel`.

- [#23618](https://github.com/LedgerHQ/ledger-live/pull/23618) [`93b62c3`](https://github.com/LedgerHQ/ledger-live/commit/93b62c317f1aeb5666f74ae91bff9d589c5ac1d5) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the hero: account balance (native + tokens) and quick-action tiles scoped to the account. A funded account gets Transfer · Swap · More (or Buy / Sell tiles when nothing can be swapped) with Buy · Sell · Earn in More; an account without funds gets Transfer and Buy only. Transfer opens the Transfer sheet on the account. Buy and Swap open the asset drawer on the account's network (every supported asset of that network, held or not), then open prefilled with the picked asset; when the network only has its coin, the drawer picks it directly. Swap brings the picked asset into this account (the source is chosen in Swap). Send, Sell and Earn ask which of the account's assets supporting the action to use, including those without balance, ordered by countervalue, and open directly when only one qualifies. `@features/platform-quick-actions` now owns the account asset rules (`listHeldAssets`, `hasAnyFunds`, `resolveAssetsByAction`, `sortAssetsByValue`); on desktop, Earn is shown inactive without funds. Section spacing follows Figma (24px between sections on mobile).

- [#23900](https://github.com/LedgerHQ/ledger-live/pull/23900) [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the shared empty state instead of the Assets and Transactions sections when the account has no activity (no operation or pending operation, on the account or its tokens), on LWD and LWM. The hero stays above it. On LWM, an account without funds now offers Transfer · Swap · Buy (Swap opens with the account as destination), and with Swap a lone active Buy or Sell is shown as its own tile instead of More.

- [#23524](https://github.com/LedgerHQ/ledger-live/pull/23524) [`065df1a`](https://github.com/LedgerHQ/ledger-live/commit/065df1a4899da630f70bc81e13cfbcbd58cbe8f6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add account-scoped pull-to-refresh to the Account Detail screen: pulling syncs only this account and shows the same refresh status as the Portfolio. The refresh status view moves to `mvvm/components/RefreshStatus` and is shared by the Portfolio and Account Detail.

- [#23449](https://github.com/LedgerHQ/ledger-live/pull/23449) [`6f774fb`](https://github.com/LedgerHQ/ledger-live/commit/6f774fb511e4190d4d0cf51bad655e707f3d0eb9) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump svg, lottie, segment, async-storage and slider (LIVE-39320)

- [#23975](https://github.com/LedgerHQ/ledger-live/pull/23975) [`d94b2e8`](https://github.com/LedgerHQ/ledger-live/commit/d94b2e8643c76f4b231b5cb21184ac76a3bdff15) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Add the Perps withdraw input screen on mobile (amount keypad, Max, destination account and live SwapKit quote), with the shared withdraw form, drawer use case and amount helpers in live-common, shared Perps account selector and keypad helpers, and drawer copy for the withdraw use cases.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Move the coin-module call event, its observer registry and the transmission policy out of live-common into `@features/platform-coin-observability`; live-common keeps only the `withMetrics` resolver adapter.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Report coin-module calls and every broadcast outcome to Datadog logs behind the new `coinObservability` flag: `withMetrics` wraps the resolved coin-module API and reports each call to registered observers, sampled on the sync path and capped on failures, and the bridge seam's broadcast events are forwarded as `tx_broadcast` for every family and route.

- [#23816](https://github.com/LedgerHQ/ledger-live/pull/23816) [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - feat(portfolio): A/B test services entry points cards between Crypto and Stablecoins

  `entryPointsServices` replaces the Perps and Borrow banners with a Services cards section on the LWD and LWM portfolio asset section. `params.services` sets which services show and their order. Flag state and order are reported to Mixpanel as `entryPointsServices`.

- [#23788](https://github.com/LedgerHQ/ledger-live/pull/23788) [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c) Thanks [@thesan](https://github.com/thesan)! - Add dev values to the app config on staging-default builds: each switch offers Dev | Staging | Prod and each fixed value Dev | Fixed in the App config devtool, which now also lists the fixed values. On Dev the values are text fields; a switch on Dev runs on its default option's values with its dev values on top, and a fixed value on its dev value. The schema of each value parses its dev value when the devtool saves it and again at boot, which ignores an invalid one. Dev values stay stored when another option is picked. Prod-default builds ignore Dev: they never offer it, never read the dev values, and ignore the selections holding `dev` without clearing them. The desktop build now defines `CONFIG_PROFILE` in every mode (`prod` outside development). `resolveAppConfig` now takes an `AppConfigStorage` (`selections` and `devValues`), `resetAppConfigSwitch` becomes `resetAppConfigSelection`, and `selectAppConfigOption` takes `{ id, selectionId }`. Playwright and Detox runs can pass dev values with `appConfigDevValues`.

- [#23681](https://github.com/LedgerHQ/ledger-live/pull/23681) [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the explorer URL helpers (`getDefaultExplorerView`, `getTransactionExplorer`, `getAddressExplorer`, `getTokenExplorer`, `getStakePoolExplorer`) from `@ledgerhq/live-common/explorers` to `@domain/entity-currency-crypto`. `getAccountContractExplorer` becomes `getTokenExplorer(view, contractAddress, ownerAddress)` and takes plain strings. All usages are migrated and `@ledgerhq/live-common/explorers` is removed.

- [#23713](https://github.com/LedgerHQ/ledger-live/pull/23713) [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account settings (LWM bottom sheet, LWD dialog) show a **View in explorer** entry under Advanced logs that opens the account's address in the currency's block explorer, hidden when the currency has none. The package builds the URL from the account's currency and address with `@domain/entity-currency-crypto` and opens it through `@shared/linking` as a sensitive link: `openLink(url, { sensitive: true })` still opens the full URL but only reports its origin to `onLinkOpened`, so the address never reaches analytics; `getDefaultExplorerView` accepts any object carrying `explorerViews`.

- [#23817](https://github.com/LedgerHQ/ledger-live/pull/23817) [`dd3e031`](https://github.com/LedgerHQ/ledger-live/commit/dd3e031a053cb553709980fabd2fda8ca1d5e806) Thanks [@LucasWerey](https://github.com/LucasWerey)! - fix(account): stop showing a variation arrow without a value on token rows when the change has no percentage

- [#23854](https://github.com/LedgerHQ/ledger-live/pull/23854) [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The account hero balance comes from a shared `useAccountCountervalue` hook in `@features/flow-account-detail-hero`: the apps only inject their countervalue callback. On LWM, an account whose assets are all empty now shows `$0.00`, like LWD, and a funded asset without a quote no longer counts as a known zero.

- [#23936](https://github.com/LedgerHQ/ledger-live/pull/23936) [`8ecfdc4`](https://github.com/LedgerHQ/ledger-live/commit/8ecfdc43164fe229209aac15f54a098063024c7a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - New `@features/flow-account-detail-notices` package: the notices shown on the Account Detail page above the family blocks (currency migration and upcoming deprecation, remote custom banner, Robinhood chain disclaimer, Perps). `resolveAccountNotices` turns plain signals from each app into the notices to show, in a fixed order; `AccountNotices` and `AccountStatusBanner` render them as Lumen info banners with package-owned copy (added to both English catalogs). The features-flow web Lumen test stub now renders `Banner` actions, like the native one.

- [#23834](https://github.com/LedgerHQ/ledger-live/pull/23834) [`dffdf42`](https://github.com/LedgerHQ/ledger-live/commit/dffdf4293ec20febe577bc5f013ec790b1cb680a) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Report a Perps deposit closed mid-swap to /swap/cancelled, like Swap does.

- [#23958](https://github.com/LedgerHQ/ledger-live/pull/23958) [`e23f4b0`](https://github.com/LedgerHQ/ledger-live/commit/e23f4b05d305eaf0947db30a873f3b96d8c424f1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the pending status of unconfirmed transactions in the asset and account detail transaction lists

- [#23976](https://github.com/LedgerHQ/ledger-live/pull/23976) [`5b8eca9`](https://github.com/LedgerHQ/ledger-live/commit/5b8eca97b49dae69e77fb179b80bf3db2aab616e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the "Powered by" card and its "More info" drawer from the account page, on LWD and LWM. Family warnings (Solana frozen token and extensions, MultiversX guardian, Concordium) are unchanged.

- [#23937](https://github.com/LedgerHQ/ledger-live/pull/23937) [`18673dd`](https://github.com/LedgerHQ/ledger-live/commit/18673dd8b397566bdc7ccbf89d3834c81a807a26) Thanks [@ysitbon](https://github.com/ysitbon)! - `PasswordField`, `PasswordFieldProps`, `PasswordDraftProvider`, `usePasswordDraft` and `PasswordDraft` move to the native entry `@features/platform-app-lock/native`, and `@features/platform-app-lock` no longer exports them. The package imports carry no platform suffix and it typechecks a web and a native project.

- [#23767](https://github.com/LedgerHQ/ledger-live/pull/23767) [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): replace react-native-navigation-bar-color with expo-navigation-bar (LIVE-39314)

- [#23555](https://github.com/LedgerHQ/ledger-live/pull/23555) [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort Asset Detail addresses by fiat value so the highest balance is shown first

- [#23882](https://github.com/LedgerHQ/ledger-live/pull/23882) [`c38988c`](https://github.com/LedgerHQ/ledger-live/commit/c38988c079eb929be7307fc9311c324a1c81424a) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Show privacy policy link when adding an address to any contact, not only your own

- [#23946](https://github.com/LedgerHQ/ledger-live/pull/23946) [`1f3d0af`](https://github.com/LedgerHQ/ledger-live/commit/1f3d0afd51116dff497726986d756dc577d51b30) Thanks [@benruseau](https://github.com/benruseau)! - Display the OS update backup banner in My Ledger whenever a backup exists, even when OS updates are available

- [#23499](https://github.com/LedgerHQ/ledger-live/pull/23499) [`eff300b`](https://github.com/LedgerHQ/ledger-live/commit/eff300b77a1c608ab007c48c085ffdc2f29dfeee) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Re-enable R8 code shrinking and obfuscation on Android release builds (LIVE-37360)

- [#23888](https://github.com/LedgerHQ/ledger-live/pull/23888) [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065) Thanks [@zel-kass](https://github.com/zel-kass)! - Bump Lumen to lumen-design-core 0.1.34, lumen-ui-react 0.1.67, lumen-ui-rnative 0.1.70, lumen-utils-shared 0.1.18 and lumen-lint-plugin 0.1.1. `cn` now comes from `@ledgerhq/lumen-design-core/cn` (the local helpers re-export it), the `Apex` icon is renamed `NanoGen5`, the removed `BellNotification` and `ShieldCheckNotification` icons are replaced by the plain icon inside a red `DotIndicator`, `FormattedValue` is imported from `@ledgerhq/lumen-ui-react` instead of `@ledgerhq/lumen-utils-shared`, Tailwind font classes that produce no CSS under the Lumen preset are dropped, and the `clsx`, `tailwind-merge`, `@radix-ui/react-switch` and `@radix-ui/react-checkbox` declarations Lumen no longer needs are removed.

- [#23920](https://github.com/LedgerHQ/ledger-live/pull/23920) [`e806053`](https://github.com/LedgerHQ/ledger-live/commit/e806053e13158142dd87c5f5f9df2b9103264f02) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react navigation and screens (LIVE-39319)

  Bump React Navigation to the 2026-05-08 release set (native 7.2.4, native-stack 7.14.14, bottom-tabs 7.15.13, core 7.17.4, elements 2.9.17), react-native-screens to 4.24.0 and @react-native-masked-view/masked-view to 0.3.2. Screens 4.24.0 is the last version that supports React Native 0.81. Remove @react-navigation/material-top-tabs and react-native-pager-view: no screen uses a top-tab navigator since LIVE-33326.

  Editing a memo or tag from the send summary now sets the new params on the summary route directly. @react-navigation/core 7.17+ drops the nested params of popTo when the send steps are updated in the same render, so the summary kept the old value.

- [#23669](https://github.com/LedgerHQ/ledger-live/pull/23669) [`c37006d`](https://github.com/LedgerHQ/ledger-live/commit/c37006d7f31863b68efb0d47022cc59e38d869b6) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native cli to 20 (LIVE-39587)

  Bump @react-native-community/cli, cli-platform-android and cli-platform-ios from 18.0.1 to 20.2.0. CLI 20 is the line used by the React Native 0.81 and 0.86 templates. Native autolinking output is unchanged. Remove the post-install step that deleted `react-native-tcp/ios/CocoaAsyncSocket`: the app uses `react-native-tcp-socket`, so the folder never exists.

- [#23595](https://github.com/LedgerHQ/ledger-live/pull/23595) [`498257f`](https://github.com/LedgerHQ/ledger-live/commit/498257fc8fd76bc4299cac01b00caa209e9e524a) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump safe-area and webview (LIVE-39588)

  Bump react-native-safe-area-context to 5.7.0 and react-native-webview to 13.16.1. Both are the versions expected by Expo SDK 57 and work on React Native 0.81. Webview 13.16.1 fixes an iOS crash on nil strings in WebView events. The local webview patch (`allowsUnsecureHttps`, LIVE-38252) is unchanged.

- [#23708](https://github.com/LedgerHQ/ledger-live/pull/23708) [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.1.1, `@ledgerhq/devices` 8.18.1, `@ledgerhq/hw-transport` 6.36.1, `@ledgerhq/hw-transport-mocker` 6.35.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.0.1, `@ledgerhq/ledger-key-ring-protocol` 1.1.0, `@ledgerhq/live-config` 3.9.1, `@ledgerhq/psbtv2` 0.6.2), `zod` 4.6.7, `semver` 7.8.5, `lodash` 4.18.1, and catalog `bitcoinjs-lib` 7.0.4.

- [#23741](https://github.com/LedgerHQ/ledger-live/pull/23741) [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a) Thanks [@LL782](https://github.com/LL782)! - The stored CAL token cache is restored without a wait for CAL, so Desktop and Mobile no longer stay on the loading screen when CAL hangs. Tokens of a currency with a stored hash are restored whatever their age, and the hash is checked in the background: a changed hash evicts the token cache, and a failed check keeps the stored tokens and hash. Tokens of a currency with no stored hash keep the 24 h limit, because no check can find them stale.

  `restoreTokensToCache(dispatch, persistedData)` is now synchronous and takes no `ttl`. `filterExpiredTokens` is removed.

- [#23740](https://github.com/LedgerHQ/ledger-live/pull/23740) [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153) Thanks [@LL782](https://github.com/LL782)! - Each CAL request attempt now ends after 30 seconds, and a timed-out attempt is not retried. A hung CAL no longer keeps token account sync (evm, cardano, celo…) or app loading waiting for ever: sync shows its error indicator instead. The sync hash requests (`getTokensSyncHash`, `getTokenListHash`) now go through the shared CAL base query, so they get the same timeout, cancellation and retries as the other CAL requests.

- [#23853](https://github.com/LedgerHQ/ledger-live/pull/23853) [`f84edbd`](https://github.com/LedgerHQ/ledger-live/commit/f84edbd6b68796134831ff05f9cc9623b69d6d86) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the new connection screen when the seeded device flag is on

  A connected device opens the device onboarding funnel. Close goes back.
  "I don't see my device" stops the search and opens the setup list.
  A touchscreen opens the pairing help article. A Nano opens the old onboarding.

- [#23645](https://github.com/LedgerHQ/ledger-live/pull/23645) [`058f622`](https://github.com/LedgerHQ/ledger-live/commit/058f622121b82670fb1f00e1659d6b30a014bbe3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Stabilize the contacts edit-address integration test by waiting for the sheet to finish closing

- [#23804](https://github.com/LedgerHQ/ledger-live/pull/23804) [`800837d`](https://github.com/LedgerHQ/ledger-live/commit/800837df63080dbbd512a13ef8245a4aebeb87dd) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the device onboarding close button below the status bar

- [#23606](https://github.com/LedgerHQ/ledger-live/pull/23606) [`fc93d97`](https://github.com/LedgerHQ/ledger-live/commit/fc93d97c00c7019d625f5be7f6322d9ec240227e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Open the Ledger Sync Academy page in the app language from the onboarding Learn more link

- [#23918](https://github.com/LedgerHQ/ledger-live/pull/23918) [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd) Thanks [@ysitbon](https://github.com/ysitbon)! - refactor(contacts-introduction): split the platform components into web and native entries

  The dialogs move to `@features/flow-contacts-introduction/web` and the bottom-sheet contents to `@features/flow-contacts-introduction/native`, with their props types. The root entry keeps the state, resolvers, preference port and hooks, and is the same on both platforms.

- [#23973](https://github.com/LedgerHQ/ledger-live/pull/23973) [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1) Thanks [@ysitbon](https://github.com/ysitbon)! - Every `@features/platform-contacts` component has one props contract on both platforms. `ContactConfirmationDialog` replaces `ContactConfirmationBottomSheet` on mobile and takes a `tone` (`destructive` or `neutral`), `isConfirming` and `testID`; it reads the sheet's bottom inset itself. `ContactAvatar` takes `testID` instead of `testId` and drops `ariaLabel`, `ContactNameInput` calls `onChangeName`, and `ContactNameDisclaimer` now renders on mobile too. The `.` entry has no `react-native` condition, `./native` is gone, and `./web` exports only `getPastedValue`.

- [#23061](https://github.com/LedgerHQ/ledger-live/pull/23061) [`5b1443e`](https://github.com/LedgerHQ/ledger-live/commit/5b1443e8dd056a5c7c0d34a82abb0b1b5ff8d5a0) Thanks [@ishaba](https://github.com/ishaba)! - Let users pick the Tronify sponsored fee from the send flow on mobile, and link the fee payment disclaimer to a Learn more article

- [#23684](https://github.com/LedgerHQ/ledger-live/pull/23684) [`fd7b79f`](https://github.com/LedgerHQ/ledger-live/commit/fd7b79f90723e2cfbea9d7cd24d590cbf895b7e8) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Use the Lumen stack navigation config for the Perps navigator so the bottom safe area matches the live app background.

- [#23604](https://github.com/LedgerHQ/ledger-live/pull/23604) [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d) Thanks [@sarneijim](https://github.com/sarneijim)! - Reset the device onboarding like a quit, and leave the genuine check screen even when quit comes before the device answered

- [#23852](https://github.com/LedgerHQ/ledger-live/pull/23852) [`889f426`](https://github.com/LedgerHQ/ledger-live/commit/889f426079be42683b85d28602cd8532e5cc477c) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Keep the Earn menu above the Android navigation bar

- [#23605](https://github.com/LedgerHQ/ledger-live/pull/23605) [`4a5b346`](https://github.com/LedgerHQ/ledger-live/commit/4a5b346480bff9d945274149cca8ed1175cc30eb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): share one full sync between BridgeSync and the FullSync source

  `syncLegacyAccount` writes each update into the legacy store and shares the sync in flight per account, so the background sync and account data reads never sync one account twice. The FullSync source skips the sync of an account whose last sync completed within the default max age, and answers it from the store.

- [#23880](https://github.com/LedgerHQ/ledger-live/pull/23880) [`5766af7`](https://github.com/LedgerHQ/ledger-live/commit/5766af7ca33597c664f4d693a9336c1de94a7455) Thanks [@LL782](https://github.com/LL782)! - Hide the native splash screen when the update-required or location-unavailable screen replaces the app, so the blocked screen is visible

- [#23781](https://github.com/LedgerHQ/ledger-live/pull/23781) [`5039dc5`](https://github.com/LedgerHQ/ledger-live/commit/5039dc56c41865e705de7eca774a0fd9df8d01cc) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Expose the CoinModuleApi for native ICP through `createApi` on the `./api` entry point, which keeps exporting the network client.

- [#23917](https://github.com/LedgerHQ/ledger-live/pull/23917) [`72fd3dd`](https://github.com/LedgerHQ/ledger-live/commit/72fd3dddac556dc16955d27b0a61ba7dad85cd5d) Thanks [@ysitbon](https://github.com/ysitbon)! - Move `LazyOnboardingBannerView` to the `./native` platform entry, add an optional `testID` prop and collapse `.` into one unconditioned entry

- [#23558](https://github.com/LedgerHQ/ledger-live/pull/23558) [`725f00c`](https://github.com/LedgerHQ/ledger-live/commit/725f00cdc294de3afac68650f00db6b8059da0aa) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Correct Ledger Sync steps that still mention a removed menu item

- [#23873](https://github.com/LedgerHQ/ledger-live/pull/23873) [`b86c5ad`](https://github.com/LedgerHQ/ledger-live/commit/b86c5ad86a3038af158b04c1e280279763f08851) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@lottiefiles/dotlottie-react` to 0.20.0 (`@lottiefiles/dotlottie-web` 0.81.0), dropping ~2.8 MB of published source maps from node_modules

- [#23288](https://github.com/LedgerHQ/ledger-live/pull/23288) [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8) Thanks [@benruseau](https://github.com/benruseau)! - Plug the OS Update Orchestrator into My Ledger on mobile, behind the `ldmkOsUpdates` feature flag.

  - Connecting to My Ledger resolves the OS update path and stores the updates in a new `osUpdate` slice, while the connect bottom sheet stays in its loading state. A resolve failure still lands on My Ledger.
  - The OS update banner (portfolio and My Ledger) is driven by that slice and gated by device model, firmware version and USB/BLE connection. From the portfolio, it redirects to My Ledger, which reconnects the device and opens the What's new page through the `firmwareUpdate` param.
  - Confirming What's new starts the orchestrator. Once the updates are applied the slice is cleared, and a cancel or a crash reconnects through My Ledger, which resolves the path again.
  - `@ledgerhq/live-dmk-mobile` adds `getActiveConnectedDevice`, which returns the connected device of the session the transports are using, as the DMK can hold several sessions at once.
  - `@ledgerhq/live-dmk-shared` exports the `OsUpdate` type.
  - `@ledgerhq/live-common` adds an optional `onCompleted` callback to `OsUpdatesOrchestratorComponent`.

- [#23655](https://github.com/LedgerHQ/ledger-live/pull/23655) [`9d7fd68`](https://github.com/LedgerHQ/ledger-live/commit/9d7fd68911e25de67f3cc2c7264950d3940f2cbd) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Restyle the skip Ledger Sync confirmation drawer with Lumen

- [#23897](https://github.com/LedgerHQ/ledger-live/pull/23897) [`b08000e`](https://github.com/LedgerHQ/ledger-live/commit/b08000eb16b16f3c909c2e8bb14bd5ea0251f46c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - chore(mobile): bump react-native-view-shot to 6.2.1

- [#23286](https://github.com/LedgerHQ/ledger-live/pull/23286) [`b78e207`](https://github.com/LedgerHQ/ledger-live/commit/b78e207f1c45bd98b215bcd085e4e3af961a275f) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover on-device contact rename in mobile E2E against the mock server, and let device intents discover that transport.

- [#23313](https://github.com/LedgerHQ/ledger-live/pull/23313) [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da) Thanks [@benruseau](https://github.com/benruseau)! - OS updates on mobile (`ldmkOsUpdates`): run the orchestrator from the bootloader sheet in My Ledger, and show a "Backup found" banner to restore or delete the backup left by an interrupted update. `live-dmk-shared` now exports `hasAnythingToRestore`.

- [#23593](https://github.com/LedgerHQ/ledger-live/pull/23593) [`e647907`](https://github.com/LedgerHQ/ledger-live/commit/e647907efc9ef15a3bba21ec5acdbbe6cbae658a) Thanks [@benruseau](https://github.com/benruseau)! - Add analytics tracking to the mobile OS update flow.

- [#23901](https://github.com/LedgerHQ/ledger-live/pull/23901) [`4583067`](https://github.com/LedgerHQ/ledger-live/commit/4583067f4eca55d70079fa6347b21c48f304bf54) Thanks [@LL782](https://github.com/LL782)! - Improve the broadcast log events sent to Datadog

- [#23902](https://github.com/LedgerHQ/ledger-live/pull/23902) [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa) Thanks [@LL782](https://github.com/LL782)! - Improve link and deeplink tracking

- [#23716](https://github.com/LedgerHQ/ledger-live/pull/23716) [`7032201`](https://github.com/LedgerHQ/ledger-live/commit/7032201067f07e9959077f656726d59600730ad8) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the device onboarding check and Ledger Sync animations on Android

- [#23338](https://github.com/LedgerHQ/ledger-live/pull/23338) [`d756e8b`](https://github.com/LedgerHQ/ledger-live/commit/d756e8bb933d95db36a6396eb8a34f0a7b685ccc) Thanks [@sarneijim](https://github.com/sarneijim)! - Open the existing OS update offer from the seeded checks screen

- [#23949](https://github.com/LedgerHQ/ledger-live/pull/23949) [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0) Thanks [@ysitbon](https://github.com/ysitbon)! - Rename the action tile callback from `onPress` to `onOpenFlow`, and resolve `.` to one `src/index.ts` on both platforms, with no `react-native` condition.

- [#23560](https://github.com/LedgerHQ/ledger-live/pull/23560) [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Remove the legacyTopUp param of lwmPayTab; mobile top-up always opens the Baanx hosted page.

- [#23612](https://github.com/LedgerHQ/ledger-live/pull/23612) [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - The account sync hash is now the CAL token list hash of the account's network (`token_list_hash` from `/v1/networks`, new `getTokenListHash` endpoint) instead of the `X-Ledger-Commit` header. The commit header changed on every CAL deployment, so an update to any chain's tokens made every account of every network resync from scratch. A network the CAL lists no token for gets a fixed `no-tokens` hash.

  The token cache is still validated against the commit (`getTokensSyncHash` endpoint), so a metadata-only token correction still evicts it.

  Stored sync hashes were built from the commit, so each account resyncs from scratch once after this update.

- [#23649](https://github.com/LedgerHQ/ledger-live/pull/23649) [`112cce0`](https://github.com/LedgerHQ/ledger-live/commit/112cce00f8132dc4a0d7287ee3a321fb436cb77f) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - chore: bump @hiero-ledger/sdk from 2.84.0 to 2.90.1

- [#23591](https://github.com/LedgerHQ/ledger-live/pull/23591) [`eeb8d5b`](https://github.com/LedgerHQ/ledger-live/commit/eeb8d5b801ad4602e49b86ffd10438c51180c1e2) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Stop the genuine check success animation from looping

- [#23765](https://github.com/LedgerHQ/ledger-live/pull/23765) [`4577683`](https://github.com/LedgerHQ/ledger-live/commit/4577683ea9d7355bd0055649c0dad454b301549d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Dedupe @react-native/dev-middleware and debugger-frontend on 0.81.6

- [#23693](https://github.com/LedgerHQ/ledger-live/pull/23693) [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c) Thanks [@sarneijim](https://github.com/sarneijim)! - Wait in the onboarding machine for a new session before resuming after an OS update

- [#23947](https://github.com/LedgerHQ/ledger-live/pull/23947) [`f3fb0da`](https://github.com/LedgerHQ/ledger-live/commit/f3fb0da4f87bb58110fe7720371662262dadf84f) Thanks [@benruseau](https://github.com/benruseau)! - Resolve OS updates when the device is in OSU mode

- [#23767](https://github.com/LedgerHQ/ledger-live/pull/23767) [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): open location settings without the location dialog lib (LIVE-39314)

- [#23674](https://github.com/LedgerHQ/ledger-live/pull/23674) [`159fd6a`](https://github.com/LedgerHQ/ledger-live/commit/159fd6a2c6ed43a4955f8e254e2e727e18141135) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Keep the Perps device list below the status bar after the device drawer is closed.

- [#23678](https://github.com/LedgerHQ/ledger-live/pull/23678) [`1071fd9`](https://github.com/LedgerHQ/ledger-live/commit/1071fd99c500a2c12356c941a0256d3b5e4f2819) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Close device intent Speculos sessions when the e2e bridge swaps Speculos

- [#23581](https://github.com/LedgerHQ/ledger-live/pull/23581) [`c0ee9f9`](https://github.com/LedgerHQ/ledger-live/commit/c0ee9f914658528047616ddf3f2043e73148370a) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(mobile): raise ios deployment target to 16.4 (LIVE-39318)

  Also raise the minimum macOS version (for Apple silicon Macs) to 13.3, the macOS release that matches iOS 16.4.

- [#23590](https://github.com/LedgerHQ/ledger-live/pull/23590) [`e6543c4`](https://github.com/LedgerHQ/ledger-live/commit/e6543c452c0b8ca185bd62aec0e8ccb333a4af66) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): remove deprecated react-native deep imports (LIVE-31431)

- [#23358](https://github.com/LedgerHQ/ledger-live/pull/23358) [`0121f40`](https://github.com/LedgerHQ/ledger-live/commit/0121f40cf9965a94d40bd5d5fa467dde932a8a8c) Thanks [@sarneijim](https://github.com/sarneijim)! - Complete seeded device onboarding only after the device is genuine

- [#23255](https://github.com/LedgerHQ/ledger-live/pull/23255) [`0240a0c`](https://github.com/LedgerHQ/ledger-live/commit/0240a0c9a069f895516199995483af5f12993277) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(cosmos): slim the account model (sequence, staking resources with validators, mode-based transaction type)

- [#23613](https://github.com/LedgerHQ/ledger-live/pull/23613) [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - A Solana account no longer resyncs its whole history when the CAL token list changes. The sync resumes from its watermark unless the account holds a token that just became listed (or is no longer blacklisted), the only case where the stored history misses operations a sub-account needs.

  A family opts in with the new `BridgeApi.balanceListsEveryToken` flag, which declares that `getBalance` lists every token the address holds without scanning its history. Solana is the only family that sets it.

- [#23677](https://github.com/LedgerHQ/ledger-live/pull/23677) [`2ff0e49`](https://github.com/LedgerHQ/ledger-live/commit/2ff0e493b0acfcfa8efe841a984bc779b5333aba) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): check the stake minimum before a validator is picked

  The mobile delegation flow asks for the amount before the validator, so the recipient is still empty when the amount is validated. The minimum-delegation check was skipped in that case, which let an amount below 1 SOL through to the summary. The summary now also shows its validation error in the alert colour.

- [#23705](https://github.com/LedgerHQ/ledger-live/pull/23705) [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a) Thanks [@semeano](https://github.com/semeano)! - Include the Stacks memo in sent transactions on the generic coin framework. The memo fields now also set `memoType`/`memoValue`, which the generic bridge turns into the intent's memo, and coin-stacks writes it into STX and SIP-010 transfers and rejects one longer than 34 bytes (LIVE-39478).

- [#23692](https://github.com/LedgerHQ/ledger-live/pull/23692) [`9092d77`](https://github.com/LedgerHQ/ledger-live/commit/9092d77fce4220fc44b516e7fc7ac7af96b2f763) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the genuine check content from being pushed up by the screen footer

- [#23776](https://github.com/LedgerHQ/ledger-live/pull/23776) [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the checks success screen up until the user continues

- [#23588](https://github.com/LedgerHQ/ledger-live/pull/23588) [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show Wallet 4.0 PnL and drop the `pnl` feature flag param

- [#23545](https://github.com/LedgerHQ/ledger-live/pull/23545) [`5eed48e`](https://github.com/LedgerHQ/ledger-live/commit/5eed48ed200b672ba41afb663c6b648628ebaf3e) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Fix lists inside bottom sheets not scrolling on Android by keeping the sheet open callback stable

- [#23912](https://github.com/LedgerHQ/ledger-live/pull/23912) [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0) Thanks [@ysitbon](https://github.com/ysitbon)! - `StyleProvider` moves to platform entries: `@features/platform-style/web` and `@features/platform-style/native` each export `StyleProvider` and `StyleProviderProps`, and `@features/platform-style` no longer exports it. The package imports carry no platform suffix and its tests run in a web and a native jest project.

- [#23767](https://github.com/LedgerHQ/ledger-live/pull/23767) [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): remove react-native-startup-time and measure startup from js start (LIVE-39314)

- [#23517](https://github.com/LedgerHQ/ledger-live/pull/23517) [`f90542d`](https://github.com/LedgerHQ/ledger-live/commit/f90542d8ec08cbba54601d821d7967cefda8bf5b) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): track the transaction sent event once per flow session

- [#23533](https://github.com/LedgerHQ/ledger-live/pull/23533) [`a140623`](https://github.com/LedgerHQ/ledger-live/commit/a140623b793cd36b80f5c0591672d02215f40e79) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace @rsdoctor/rspack-plugin 2.0.0-alpha.0 with @rsdoctor/core 2.0.0

- [#23808](https://github.com/LedgerHQ/ledger-live/pull/23808) [`69c0e05`](https://github.com/LedgerHQ/ledger-live/commit/69c0e05ed1159cb403d1ee5c980249beb4583863) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix transactions staying pending in the global history after they are confirmed

- [#23638](https://github.com/LedgerHQ/ledger-live/pull/23638) [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c) Thanks [@dilaouid](https://github.com/dilaouid)! - Enforce manifest origins on the Live App bridges: the Wallet API and Platform API are served on a bridge session bound to the main-frame origin, desktop bridge messages go through main, mobile WebViews answer only the main frame on a manifest origin, manifest domains are enforced on every main-frame load (mobile check on by default), and violations are reported to Datadog

### Patch Changes

- Updated dependencies [[`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826), [`7077a0a`](https://github.com/LedgerHQ/ledger-live/commit/7077a0ac3e17ba9922562ca286232bd7c475a4f4), [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf), [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18), [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284), [`55a8889`](https://github.com/LedgerHQ/ledger-live/commit/55a88899741201271f070f7e79995f110817d677), [`fab7c15`](https://github.com/LedgerHQ/ledger-live/commit/fab7c1541531f1f50efbc0c3efec1fbecda63ff9), [`102829a`](https://github.com/LedgerHQ/ledger-live/commit/102829a0c606564a8d36541391fac354ffb5b0cc), [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac), [`93b62c3`](https://github.com/LedgerHQ/ledger-live/commit/93b62c317f1aeb5666f74ae91bff9d589c5ac1d5), [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2), [`6f774fb`](https://github.com/LedgerHQ/ledger-live/commit/6f774fb511e4190d4d0cf51bad655e707f3d0eb9), [`3ef486e`](https://github.com/LedgerHQ/ledger-live/commit/3ef486ee49b8dd3dfa5beec224f3baa3afdffd5a), [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2), [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd), [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c), [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58), [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9), [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c), [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb), [`25baf72`](https://github.com/LedgerHQ/ledger-live/commit/25baf72ba4d19425dae6973af5438040e453c234), [`18673dd`](https://github.com/LedgerHQ/ledger-live/commit/18673dd8b397566bdc7ccbf89d3834c81a807a26), [`15727e0`](https://github.com/LedgerHQ/ledger-live/commit/15727e019193711acc999fa4e08fde1c3898dea6), [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23), [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf), [`9a1198f`](https://github.com/LedgerHQ/ledger-live/commit/9a1198fd10a67e2893163985b884c7437b4d036a), [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488), [`d37d80e`](https://github.com/LedgerHQ/ledger-live/commit/d37d80e128d89fcd80630fd4ef13c66587e3bebe), [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065), [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`3d47846`](https://github.com/LedgerHQ/ledger-live/commit/3d47846307baebb9f7dbca75764650bf9c11506c), [`8df0f06`](https://github.com/LedgerHQ/ledger-live/commit/8df0f06428dea5a14e9f81672cdf4ed6042967a2), [`6ba7d71`](https://github.com/LedgerHQ/ledger-live/commit/6ba7d7194f8f8e3c96303537ccdf944ac7bf53a7), [`d316d23`](https://github.com/LedgerHQ/ledger-live/commit/d316d23562d9fc50834d308bf978f548aa032c57), [`c4b7982`](https://github.com/LedgerHQ/ledger-live/commit/c4b79825af9468fbb8f5325e77e47536d6b392e9), [`2218721`](https://github.com/LedgerHQ/ledger-live/commit/2218721c96a5d03a8f4078245bf0bbca238a1f8d), [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd), [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1), [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a), [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94), [`8c888c4`](https://github.com/LedgerHQ/ledger-live/commit/8c888c4cfd699dc24b8e0522818feaac98698eb1), [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d), [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c), [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f), [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c), [`72fd3dd`](https://github.com/LedgerHQ/ledger-live/commit/72fd3dddac556dc16955d27b0a61ba7dad85cd5d), [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359), [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8), [`b78e207`](https://github.com/LedgerHQ/ledger-live/commit/b78e207f1c45bd98b215bcd085e4e3af961a275f), [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da), [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa), [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac), [`77bc92f`](https://github.com/LedgerHQ/ledger-live/commit/77bc92ff77d029d570f7b2553919222ee0e598ca), [`00badce`](https://github.com/LedgerHQ/ledger-live/commit/00badce303d15692c8ff9a91658803da1253af0c), [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0), [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844), [`6c1779a`](https://github.com/LedgerHQ/ledger-live/commit/6c1779af32758f7d6542032888be19c6aa740d59), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`9092dc3`](https://github.com/LedgerHQ/ledger-live/commit/9092dc350ccb833de3bd9b4254408a98cd264645), [`a389665`](https://github.com/LedgerHQ/ledger-live/commit/a389665d6256a750f539ec54516f667cca1fb011), [`6c6fd48`](https://github.com/LedgerHQ/ledger-live/commit/6c6fd486fbb642bac383e13fdd88ab67397e4bd6), [`067b492`](https://github.com/LedgerHQ/ledger-live/commit/067b492cafa20166ce080344b7cb2d6c71f43301), [`c742800`](https://github.com/LedgerHQ/ledger-live/commit/c742800474dca6346e83690f414c31a747b0755f), [`675d1ca`](https://github.com/LedgerHQ/ledger-live/commit/675d1ca015c7d75a9ec3404c72a86896db7c1d06), [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b), [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a), [`6ef743c`](https://github.com/LedgerHQ/ledger-live/commit/6ef743cbd058ce0a43363d01b6dadc0f2674a8e3), [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc), [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2), [`5eed48e`](https://github.com/LedgerHQ/ledger-live/commit/5eed48ed200b672ba41afb663c6b648628ebaf3e), [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0), [`93e9617`](https://github.com/LedgerHQ/ledger-live/commit/93e961762f1c06f8ed3b6de447e3c61f35945d6d), [`f717fa9`](https://github.com/LedgerHQ/ledger-live/commit/f717fa924ea60f0e650b01cceb555be46bca510b), [`efc2a52`](https://github.com/LedgerHQ/ledger-live/commit/efc2a525b2416bf7126945361a280ba34a966766), [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c)]:
  - @features/flow-account-detail-hero@0.2.0
  - @features/platform-quick-actions@0.1.0
  - @domain/entity-currency-fiat@0.5.0
  - @domain/api-currency-fiat@0.5.0
  - @shared/app-config@0.2.0
  - @devtools/bindings@0.13.0
  - @shared/feature-flags@0.28.0
  - @features/flow-account-detail@0.2.0
  - @shared/lottie@0.1.0
  - @features/flow-fear-and-greed@0.5.0
  - @features/platform-coin-observability@0.2.0
  - @ledgerhq/transaction-observability@0.6.0
  - @features/flow-portfolio-services-entry-points@0.1.0
  - @domain/entity-currency-crypto@0.17.0
  - @features/flow-account-detail-settings@0.2.0
  - @shared/linking@0.4.0
  - @ledgerhq/live-dmk-shared@0.37.0
  - @domain/api-account-data@0.3.0
  - @shared/analytics-react@0.5.0
  - @features/platform-pay-analytics@0.4.0
  - @features/platform-app-lock@0.7.0
  - @features/flow-app-unlock@0.2.0
  - @features/flow-app-password-setup@0.2.0
  - @features/flow-app-password-removal@0.2.0
  - @features/flow-app-availability@0.3.0
  - @shared/system-bars@0.1.0
  - @features/platform-market-countervalues@0.4.0
  - @features/platform-device-intent@5.3.0
  - @features/platform-contacts@0.12.0
  - @ledgerhq/coin-bitcoin@1.1.0
  - @devtools/shell@0.12.0
  - @devtools/transport-panel@0.8.0
  - @features/flow-contacts@0.16.0
  - @features/flow-contacts-add-contact@0.9.0
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-contacts-list@0.11.0
  - @features/flow-large-screen-upsell@2.3.0
  - @features/flow-pay-balance@0.9.0
  - @features/flow-pay-card-details@0.9.0
  - @features/platform-style@0.5.0
  - @shared/ui-info-state@0.6.0
  - @domain/api-currency-token@0.7.0
  - @shared/api-services@0.11.0
  - @ledgerhq/coin-canton@1.6.0
  - @domain/entity-client-identity@0.4.0
  - @features/platform-device-onboarding@0.3.0
  - @ledgerhq/coin-concordium@1.7.0
  - @features/flow-contacts-add-address@0.8.0
  - @features/flow-contacts-delete-address@0.3.0
  - @features/flow-contacts-delete-contact@0.4.0
  - @features/flow-contacts-detail@0.3.0
  - @features/flow-contacts-edit-address@0.6.0
  - @features/flow-contacts-edit-contact@0.8.0
  - @features/platform-feature-flags@0.10.0
  - @domain/entity-account-data@0.3.0
  - @domain/entity-account-name@0.3.0
  - @ledgerhq/ledger-wallet-framework@3.9.0
  - @features/flow-pay-card-auth@0.11.0
  - @features/flow-lazy-onboarding-banner@0.5.0
  - @ledgerhq/coin-casper@3.7.0
  - @ledgerhq/coin-filecoin@2.6.0
  - @ledgerhq/coin-multiversx@1.5.0
  - @ledgerhq/coin-stacks@0.35.0
  - @ledgerhq/types-devices@7.2.0
  - @ledgerhq/types-live@6.129.0
  - @ledgerhq/live-dmk-mobile@0.33.0
  - @features/flow-pay-card-transactions@0.7.0
  - @features/flow-pay-card-assets@0.5.0
  - @features/platform-currencies@0.11.0
  - @shared/ui-queued-bottom-sheet@0.8.0
  - @ledgerhq/live-send@0.1.5
  - @domain/api-market-countervalues@0.2.2
  - @domain/entity-currency@0.4.8
  - @domain/entity-market-countervalues@0.4.1
  - @ledgerhq/wallet-analytics@0.5.3
  - @ledgerhq/wallet-pnl@0.8.2
  - @features/flow-pay-feature-tour@0.8.2
  - @features/platform-feature-flags-firebase@0.1.2
  - @features/platform-device-action-content@0.4.1
  - @domain/api-aggregated-assets@0.6.2
  - @domain/entity-account-balance@0.2.1
  - @domain/entity-contact@0.12.2
  - @domain/entity-currency-token@0.5.7
  - @features/platform-account-analytics@0.2.0
  - @ledgerhq/live-wallet@1.1.8
  - @features/flow-app-longer-password@0.1.2
  - @features/flow-app-protection-prompt@0.1.2
  - @features/flow-pay-bank-transfer@0.4.2
  - @features/flow-pay-card@0.7.2
  - @features/flow-pay-card-widget@0.6.1
  - @features/flow-pay-contact@0.7.1
  - @features/flow-pay-deposit@0.6.1
  - @features/flow-pay-request@0.9.1
  - @ledgerhq/live-signer-evm@0.24.3
  - @shared/analytics@0.4.0
  - @shared/auth@0.7.0
  - @shared/clipboard@0.1.0
  - @shared/cloud-sync@0.3.0
  - @shared/env@0.11.0
  - @shared/i18n@0.2.0
  - @shared/network-status@0.0.0
  - @ledgerhq/live-signer-tron@0.2.3
  - @domain/entity-account@0.1.1
  - @features/platform-verify-address-intent@0.3.1
  - @domain/api-card-management@0.8.3
  - @domain/api-market-index-altcoin-season@0.4.3
  - @domain/api-market-index-fear-and-greed@0.4.3
  - @domain/api-push-devices@0.2.10
  - @features/platform-card@0.8.2
  - @features/flow-analytics-consent@0.2.11
  - @ledgerhq/device-core@0.11.21
  - @features/platform-aggregated-assets@0.5.8
  - @features/platform-content-ab-tests@0.2.2
  - @domain/entity-starred-account@0.0.3

## 4.26.0-next.1

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-send@0.1.5-next.1

## 4.26.0-next.0

### Minor Changes

- [#23761](https://github.com/LedgerHQ/ledger-live/pull/23761) [`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWD Account Detail shows the account hero: the account balance (native and token sub-accounts countervalue) and the Receive · Send · Buy · Sell · Earn quick actions. The hero package exposes web views through a new `./web` entry, including an account-scoped asset picker dialog. On desktop, Sell is now hidden when the currency is not on the ramp, like Buy. Both apps now build the hero port with shared `useAvailableAssetsByAction` and `useAccountHeroStatus` hooks from the hero package.

- [#23642](https://github.com/LedgerHQ/ledger-live/pull/23642) [`2d59612`](https://github.com/LedgerHQ/ledger-live/commit/2d59612bd7cf070c885652cc1155be4347b189fc) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): drop jcenter in fast-pbkdf2 patch (LIVE-38232)

- [#23863](https://github.com/LedgerHQ/ledger-live/pull/23863) [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf) Thanks [@LL782](https://github.com/LL782)! - The OFAC-sanctioned fiat list now has one owner, `@domain/entity-currency-fiat`, behind `isSanctionedFiatTicker(ticker)`. The package no longer exports `OFAC_FIAT_TICKERS`, and `@ledgerhq/live-common/currencies` no longer exports `OFAC_CURRENCIES`. Both apps and `@domain/api-currency-fiat` call the new function.

- [#23614](https://github.com/LedgerHQ/ledger-live/pull/23614) [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18) Thanks [@thesan](https://github.com/thesan)! - Add the App config devtool: it shows the default option of the build, then lists each app config switch with its options and their values, the option the session runs on and the one saved for the next. Selecting an option saves its id, and selecting the default removes it so the switch follows the default again; neither reloads. The Reload button (Restart on mobile) only appears while a saved option differs from the current one, and applies every saved change at once: a renderer reload on desktop, an app restart on mobile. A search bar and an All / Switched filter narrow the list. `resolveAppConfig` now returns `{ config, session }`: `session` is what it resolved the session from, which both stores pass to `createAppConfigMiddleware` with their reload. The middleware sets the new `appConfig` slice, saves the `selectAppConfigOption` and `resetAppConfigSwitch` actions to the storage and reloads on `reloadAppConfig`. `ConfigStorage` gains `remove`.

- [#23547](https://github.com/LedgerHQ/ledger-live/pull/23547) [`1be96b8`](https://github.com/LedgerHQ/ledger-live/commit/1be96b8f48031e15d115b1d9c9dba150b6e63149) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The Transfer sheet now receives its scope (wallet, asset or account) when it is opened instead of through mount props. The account scope opens Receive directly on the account; Send asks which asset of the account to send when several have a spendable balance, and is disabled when none has. Portfolio and Asset Detail behaviour is unchanged.

- [#23861](https://github.com/LedgerHQ/ledger-live/pull/23861) [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The hero package exposes `AccountEmptyState` (`./web` and `./native`): a Lumen `Spot` with the coins icon, "No activity yet" and a description of the funding actions available on the account (Receive, Swap, Buy), one full sentence per combination. Both apps get the English copy. The empty-state rule model is renamed `AccountEmptyStateModel`.

- [#23618](https://github.com/LedgerHQ/ledger-live/pull/23618) [`93b62c3`](https://github.com/LedgerHQ/ledger-live/commit/93b62c317f1aeb5666f74ae91bff9d589c5ac1d5) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the hero: account balance (native + tokens) and quick-action tiles scoped to the account. A funded account gets Transfer · Swap · More (or Buy / Sell tiles when nothing can be swapped) with Buy · Sell · Earn in More; an account without funds gets Transfer and Buy only. Transfer opens the Transfer sheet on the account. Buy and Swap open the asset drawer on the account's network (every supported asset of that network, held or not), then open prefilled with the picked asset; when the network only has its coin, the drawer picks it directly. Swap brings the picked asset into this account (the source is chosen in Swap). Send, Sell and Earn ask which of the account's assets supporting the action to use, including those without balance, ordered by countervalue, and open directly when only one qualifies. `@features/platform-quick-actions` now owns the account asset rules (`listHeldAssets`, `hasAnyFunds`, `resolveAssetsByAction`, `sortAssetsByValue`); on desktop, Earn is shown inactive without funds. Section spacing follows Figma (24px between sections on mobile).

- [#23900](https://github.com/LedgerHQ/ledger-live/pull/23900) [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the shared empty state instead of the Assets and Transactions sections when the account has no activity (no operation or pending operation, on the account or its tokens), on LWD and LWM. The hero stays above it. On LWM, an account without funds now offers Transfer · Swap · Buy (Swap opens with the account as destination), and with Swap a lone active Buy or Sell is shown as its own tile instead of More.

- [#23524](https://github.com/LedgerHQ/ledger-live/pull/23524) [`065df1a`](https://github.com/LedgerHQ/ledger-live/commit/065df1a4899da630f70bc81e13cfbcbd58cbe8f6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add account-scoped pull-to-refresh to the Account Detail screen: pulling syncs only this account and shows the same refresh status as the Portfolio. The refresh status view moves to `mvvm/components/RefreshStatus` and is shared by the Portfolio and Account Detail.

- [#23449](https://github.com/LedgerHQ/ledger-live/pull/23449) [`6f774fb`](https://github.com/LedgerHQ/ledger-live/commit/6f774fb511e4190d4d0cf51bad655e707f3d0eb9) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump svg, lottie, segment, async-storage and slider (LIVE-39320)

- [#23975](https://github.com/LedgerHQ/ledger-live/pull/23975) [`d94b2e8`](https://github.com/LedgerHQ/ledger-live/commit/d94b2e8643c76f4b231b5cb21184ac76a3bdff15) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Add the Perps withdraw input screen on mobile (amount keypad, Max, destination account and live SwapKit quote), with the shared withdraw form, drawer use case and amount helpers in live-common, shared Perps account selector and keypad helpers, and drawer copy for the withdraw use cases.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Move the coin-module call event, its observer registry and the transmission policy out of live-common into `@features/platform-coin-observability`; live-common keeps only the `withMetrics` resolver adapter.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Report coin-module calls and every broadcast outcome to Datadog logs behind the new `coinObservability` flag: `withMetrics` wraps the resolved coin-module API and reports each call to registered observers, sampled on the sync path and capped on failures, and the bridge seam's broadcast events are forwarded as `tx_broadcast` for every family and route.

- [#23816](https://github.com/LedgerHQ/ledger-live/pull/23816) [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - feat(portfolio): A/B test services entry points cards between Crypto and Stablecoins

  `entryPointsServices` replaces the Perps and Borrow banners with a Services cards section on the LWD and LWM portfolio asset section. `params.services` sets which services show and their order. Flag state and order are reported to Mixpanel as `entryPointsServices`.

- [#23788](https://github.com/LedgerHQ/ledger-live/pull/23788) [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c) Thanks [@thesan](https://github.com/thesan)! - Add dev values to the app config on staging-default builds: each switch offers Dev | Staging | Prod and each fixed value Dev | Fixed in the App config devtool, which now also lists the fixed values. On Dev the values are text fields; a switch on Dev runs on its default option's values with its dev values on top, and a fixed value on its dev value. The schema of each value parses its dev value when the devtool saves it and again at boot, which ignores an invalid one. Dev values stay stored when another option is picked. Prod-default builds ignore Dev: they never offer it, never read the dev values, and ignore the selections holding `dev` without clearing them. The desktop build now defines `CONFIG_PROFILE` in every mode (`prod` outside development). `resolveAppConfig` now takes an `AppConfigStorage` (`selections` and `devValues`), `resetAppConfigSwitch` becomes `resetAppConfigSelection`, and `selectAppConfigOption` takes `{ id, selectionId }`. Playwright and Detox runs can pass dev values with `appConfigDevValues`.

- [#23681](https://github.com/LedgerHQ/ledger-live/pull/23681) [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the explorer URL helpers (`getDefaultExplorerView`, `getTransactionExplorer`, `getAddressExplorer`, `getTokenExplorer`, `getStakePoolExplorer`) from `@ledgerhq/live-common/explorers` to `@domain/entity-currency-crypto`. `getAccountContractExplorer` becomes `getTokenExplorer(view, contractAddress, ownerAddress)` and takes plain strings. All usages are migrated and `@ledgerhq/live-common/explorers` is removed.

- [#23713](https://github.com/LedgerHQ/ledger-live/pull/23713) [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account settings (LWM bottom sheet, LWD dialog) show a **View in explorer** entry under Advanced logs that opens the account's address in the currency's block explorer, hidden when the currency has none. The package builds the URL from the account's currency and address with `@domain/entity-currency-crypto` and opens it through `@shared/linking` as a sensitive link: `openLink(url, { sensitive: true })` still opens the full URL but only reports its origin to `onLinkOpened`, so the address never reaches analytics; `getDefaultExplorerView` accepts any object carrying `explorerViews`.

- [#23817](https://github.com/LedgerHQ/ledger-live/pull/23817) [`dd3e031`](https://github.com/LedgerHQ/ledger-live/commit/dd3e031a053cb553709980fabd2fda8ca1d5e806) Thanks [@LucasWerey](https://github.com/LucasWerey)! - fix(account): stop showing a variation arrow without a value on token rows when the change has no percentage

- [#23854](https://github.com/LedgerHQ/ledger-live/pull/23854) [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The account hero balance comes from a shared `useAccountCountervalue` hook in `@features/flow-account-detail-hero`: the apps only inject their countervalue callback. On LWM, an account whose assets are all empty now shows `$0.00`, like LWD, and a funded asset without a quote no longer counts as a known zero.

- [#23936](https://github.com/LedgerHQ/ledger-live/pull/23936) [`8ecfdc4`](https://github.com/LedgerHQ/ledger-live/commit/8ecfdc43164fe229209aac15f54a098063024c7a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - New `@features/flow-account-detail-notices` package: the notices shown on the Account Detail page above the family blocks (currency migration and upcoming deprecation, remote custom banner, Robinhood chain disclaimer, Perps). `resolveAccountNotices` turns plain signals from each app into the notices to show, in a fixed order; `AccountNotices` and `AccountStatusBanner` render them as Lumen info banners with package-owned copy (added to both English catalogs). The features-flow web Lumen test stub now renders `Banner` actions, like the native one.

- [#23834](https://github.com/LedgerHQ/ledger-live/pull/23834) [`dffdf42`](https://github.com/LedgerHQ/ledger-live/commit/dffdf4293ec20febe577bc5f013ec790b1cb680a) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Report a Perps deposit closed mid-swap to /swap/cancelled, like Swap does.

- [#23958](https://github.com/LedgerHQ/ledger-live/pull/23958) [`e23f4b0`](https://github.com/LedgerHQ/ledger-live/commit/e23f4b05d305eaf0947db30a873f3b96d8c424f1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the pending status of unconfirmed transactions in the asset and account detail transaction lists

- [#23976](https://github.com/LedgerHQ/ledger-live/pull/23976) [`5b8eca9`](https://github.com/LedgerHQ/ledger-live/commit/5b8eca97b49dae69e77fb179b80bf3db2aab616e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the "Powered by" card and its "More info" drawer from the account page, on LWD and LWM. Family warnings (Solana frozen token and extensions, MultiversX guardian, Concordium) are unchanged.

- [#23937](https://github.com/LedgerHQ/ledger-live/pull/23937) [`18673dd`](https://github.com/LedgerHQ/ledger-live/commit/18673dd8b397566bdc7ccbf89d3834c81a807a26) Thanks [@ysitbon](https://github.com/ysitbon)! - `PasswordField`, `PasswordFieldProps`, `PasswordDraftProvider`, `usePasswordDraft` and `PasswordDraft` move to the native entry `@features/platform-app-lock/native`, and `@features/platform-app-lock` no longer exports them. The package imports carry no platform suffix and it typechecks a web and a native project.

- [#23767](https://github.com/LedgerHQ/ledger-live/pull/23767) [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): replace react-native-navigation-bar-color with expo-navigation-bar (LIVE-39314)

- [#23555](https://github.com/LedgerHQ/ledger-live/pull/23555) [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort Asset Detail addresses by fiat value so the highest balance is shown first

- [#23882](https://github.com/LedgerHQ/ledger-live/pull/23882) [`c38988c`](https://github.com/LedgerHQ/ledger-live/commit/c38988c079eb929be7307fc9311c324a1c81424a) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Show privacy policy link when adding an address to any contact, not only your own

- [#23946](https://github.com/LedgerHQ/ledger-live/pull/23946) [`1f3d0af`](https://github.com/LedgerHQ/ledger-live/commit/1f3d0afd51116dff497726986d756dc577d51b30) Thanks [@benruseau](https://github.com/benruseau)! - Display the OS update backup banner in My Ledger whenever a backup exists, even when OS updates are available

- [#23499](https://github.com/LedgerHQ/ledger-live/pull/23499) [`eff300b`](https://github.com/LedgerHQ/ledger-live/commit/eff300b77a1c608ab007c48c085ffdc2f29dfeee) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Re-enable R8 code shrinking and obfuscation on Android release builds (LIVE-37360)

- [#23888](https://github.com/LedgerHQ/ledger-live/pull/23888) [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065) Thanks [@zel-kass](https://github.com/zel-kass)! - Bump Lumen to lumen-design-core 0.1.34, lumen-ui-react 0.1.67, lumen-ui-rnative 0.1.70, lumen-utils-shared 0.1.18 and lumen-lint-plugin 0.1.1. `cn` now comes from `@ledgerhq/lumen-design-core/cn` (the local helpers re-export it), the `Apex` icon is renamed `NanoGen5`, the removed `BellNotification` and `ShieldCheckNotification` icons are replaced by the plain icon inside a red `DotIndicator`, `FormattedValue` is imported from `@ledgerhq/lumen-ui-react` instead of `@ledgerhq/lumen-utils-shared`, Tailwind font classes that produce no CSS under the Lumen preset are dropped, and the `clsx`, `tailwind-merge`, `@radix-ui/react-switch` and `@radix-ui/react-checkbox` declarations Lumen no longer needs are removed.

- [#23920](https://github.com/LedgerHQ/ledger-live/pull/23920) [`e806053`](https://github.com/LedgerHQ/ledger-live/commit/e806053e13158142dd87c5f5f9df2b9103264f02) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react navigation and screens (LIVE-39319)

  Bump React Navigation to the 2026-05-08 release set (native 7.2.4, native-stack 7.14.14, bottom-tabs 7.15.13, core 7.17.4, elements 2.9.17), react-native-screens to 4.24.0 and @react-native-masked-view/masked-view to 0.3.2. Screens 4.24.0 is the last version that supports React Native 0.81. Remove @react-navigation/material-top-tabs and react-native-pager-view: no screen uses a top-tab navigator since LIVE-33326.

  Editing a memo or tag from the send summary now sets the new params on the summary route directly. @react-navigation/core 7.17+ drops the nested params of popTo when the send steps are updated in the same render, so the summary kept the old value.

- [#23669](https://github.com/LedgerHQ/ledger-live/pull/23669) [`c37006d`](https://github.com/LedgerHQ/ledger-live/commit/c37006d7f31863b68efb0d47022cc59e38d869b6) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native cli to 20 (LIVE-39587)

  Bump @react-native-community/cli, cli-platform-android and cli-platform-ios from 18.0.1 to 20.2.0. CLI 20 is the line used by the React Native 0.81 and 0.86 templates. Native autolinking output is unchanged. Remove the post-install step that deleted `react-native-tcp/ios/CocoaAsyncSocket`: the app uses `react-native-tcp-socket`, so the folder never exists.

- [#23595](https://github.com/LedgerHQ/ledger-live/pull/23595) [`498257f`](https://github.com/LedgerHQ/ledger-live/commit/498257fc8fd76bc4299cac01b00caa209e9e524a) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump safe-area and webview (LIVE-39588)

  Bump react-native-safe-area-context to 5.7.0 and react-native-webview to 13.16.1. Both are the versions expected by Expo SDK 57 and work on React Native 0.81. Webview 13.16.1 fixes an iOS crash on nil strings in WebView events. The local webview patch (`allowsUnsecureHttps`, LIVE-38252) is unchanged.

- [#23708](https://github.com/LedgerHQ/ledger-live/pull/23708) [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.1.1, `@ledgerhq/devices` 8.18.1, `@ledgerhq/hw-transport` 6.36.1, `@ledgerhq/hw-transport-mocker` 6.35.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.0.1, `@ledgerhq/ledger-key-ring-protocol` 1.1.0, `@ledgerhq/live-config` 3.9.1, `@ledgerhq/psbtv2` 0.6.2), `zod` 4.6.7, `semver` 7.8.5, `lodash` 4.18.1, and catalog `bitcoinjs-lib` 7.0.4.

- [#23741](https://github.com/LedgerHQ/ledger-live/pull/23741) [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a) Thanks [@LL782](https://github.com/LL782)! - The stored CAL token cache is restored without a wait for CAL, so Desktop and Mobile no longer stay on the loading screen when CAL hangs. Tokens of a currency with a stored hash are restored whatever their age, and the hash is checked in the background: a changed hash evicts the token cache, and a failed check keeps the stored tokens and hash. Tokens of a currency with no stored hash keep the 24 h limit, because no check can find them stale.

  `restoreTokensToCache(dispatch, persistedData)` is now synchronous and takes no `ttl`. `filterExpiredTokens` is removed.

- [#23740](https://github.com/LedgerHQ/ledger-live/pull/23740) [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153) Thanks [@LL782](https://github.com/LL782)! - Each CAL request attempt now ends after 30 seconds, and a timed-out attempt is not retried. A hung CAL no longer keeps token account sync (evm, cardano, celo…) or app loading waiting for ever: sync shows its error indicator instead. The sync hash requests (`getTokensSyncHash`, `getTokenListHash`) now go through the shared CAL base query, so they get the same timeout, cancellation and retries as the other CAL requests.

- [#23853](https://github.com/LedgerHQ/ledger-live/pull/23853) [`f84edbd`](https://github.com/LedgerHQ/ledger-live/commit/f84edbd6b68796134831ff05f9cc9623b69d6d86) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the new connection screen when the seeded device flag is on

  A connected device opens the device onboarding funnel. Close goes back.
  "I don't see my device" stops the search and opens the setup list.
  A touchscreen opens the pairing help article. A Nano opens the old onboarding.

- [#23645](https://github.com/LedgerHQ/ledger-live/pull/23645) [`058f622`](https://github.com/LedgerHQ/ledger-live/commit/058f622121b82670fb1f00e1659d6b30a014bbe3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Stabilize the contacts edit-address integration test by waiting for the sheet to finish closing

- [#23804](https://github.com/LedgerHQ/ledger-live/pull/23804) [`800837d`](https://github.com/LedgerHQ/ledger-live/commit/800837df63080dbbd512a13ef8245a4aebeb87dd) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the device onboarding close button below the status bar

- [#23606](https://github.com/LedgerHQ/ledger-live/pull/23606) [`fc93d97`](https://github.com/LedgerHQ/ledger-live/commit/fc93d97c00c7019d625f5be7f6322d9ec240227e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Open the Ledger Sync Academy page in the app language from the onboarding Learn more link

- [#23918](https://github.com/LedgerHQ/ledger-live/pull/23918) [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd) Thanks [@ysitbon](https://github.com/ysitbon)! - refactor(contacts-introduction): split the platform components into web and native entries

  The dialogs move to `@features/flow-contacts-introduction/web` and the bottom-sheet contents to `@features/flow-contacts-introduction/native`, with their props types. The root entry keeps the state, resolvers, preference port and hooks, and is the same on both platforms.

- [#23973](https://github.com/LedgerHQ/ledger-live/pull/23973) [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1) Thanks [@ysitbon](https://github.com/ysitbon)! - Every `@features/platform-contacts` component has one props contract on both platforms. `ContactConfirmationDialog` replaces `ContactConfirmationBottomSheet` on mobile and takes a `tone` (`destructive` or `neutral`), `isConfirming` and `testID`; it reads the sheet's bottom inset itself. `ContactAvatar` takes `testID` instead of `testId` and drops `ariaLabel`, `ContactNameInput` calls `onChangeName`, and `ContactNameDisclaimer` now renders on mobile too. The `.` entry has no `react-native` condition, `./native` is gone, and `./web` exports only `getPastedValue`.

- [#23061](https://github.com/LedgerHQ/ledger-live/pull/23061) [`5b1443e`](https://github.com/LedgerHQ/ledger-live/commit/5b1443e8dd056a5c7c0d34a82abb0b1b5ff8d5a0) Thanks [@ishaba](https://github.com/ishaba)! - Let users pick the Tronify sponsored fee from the send flow on mobile, and link the fee payment disclaimer to a Learn more article

- [#23684](https://github.com/LedgerHQ/ledger-live/pull/23684) [`fd7b79f`](https://github.com/LedgerHQ/ledger-live/commit/fd7b79f90723e2cfbea9d7cd24d590cbf895b7e8) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Use the Lumen stack navigation config for the Perps navigator so the bottom safe area matches the live app background.

- [#23604](https://github.com/LedgerHQ/ledger-live/pull/23604) [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d) Thanks [@sarneijim](https://github.com/sarneijim)! - Reset the device onboarding like a quit, and leave the genuine check screen even when quit comes before the device answered

- [#23852](https://github.com/LedgerHQ/ledger-live/pull/23852) [`889f426`](https://github.com/LedgerHQ/ledger-live/commit/889f426079be42683b85d28602cd8532e5cc477c) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Keep the Earn menu above the Android navigation bar

- [#23605](https://github.com/LedgerHQ/ledger-live/pull/23605) [`4a5b346`](https://github.com/LedgerHQ/ledger-live/commit/4a5b346480bff9d945274149cca8ed1175cc30eb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): share one full sync between BridgeSync and the FullSync source

  `syncLegacyAccount` writes each update into the legacy store and shares the sync in flight per account, so the background sync and account data reads never sync one account twice. The FullSync source skips the sync of an account whose last sync completed within the default max age, and answers it from the store.

- [#23880](https://github.com/LedgerHQ/ledger-live/pull/23880) [`5766af7`](https://github.com/LedgerHQ/ledger-live/commit/5766af7ca33597c664f4d693a9336c1de94a7455) Thanks [@LL782](https://github.com/LL782)! - Hide the native splash screen when the update-required or location-unavailable screen replaces the app, so the blocked screen is visible

- [#23781](https://github.com/LedgerHQ/ledger-live/pull/23781) [`5039dc5`](https://github.com/LedgerHQ/ledger-live/commit/5039dc56c41865e705de7eca774a0fd9df8d01cc) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Expose the CoinModuleApi for native ICP through `createApi` on the `./api` entry point, which keeps exporting the network client.

- [#23917](https://github.com/LedgerHQ/ledger-live/pull/23917) [`72fd3dd`](https://github.com/LedgerHQ/ledger-live/commit/72fd3dddac556dc16955d27b0a61ba7dad85cd5d) Thanks [@ysitbon](https://github.com/ysitbon)! - Move `LazyOnboardingBannerView` to the `./native` platform entry, add an optional `testID` prop and collapse `.` into one unconditioned entry

- [#23558](https://github.com/LedgerHQ/ledger-live/pull/23558) [`725f00c`](https://github.com/LedgerHQ/ledger-live/commit/725f00cdc294de3afac68650f00db6b8059da0aa) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Correct Ledger Sync steps that still mention a removed menu item

- [#23873](https://github.com/LedgerHQ/ledger-live/pull/23873) [`b86c5ad`](https://github.com/LedgerHQ/ledger-live/commit/b86c5ad86a3038af158b04c1e280279763f08851) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@lottiefiles/dotlottie-react` to 0.20.0 (`@lottiefiles/dotlottie-web` 0.81.0), dropping ~2.8 MB of published source maps from node_modules

- [#23288](https://github.com/LedgerHQ/ledger-live/pull/23288) [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8) Thanks [@benruseau](https://github.com/benruseau)! - Plug the OS Update Orchestrator into My Ledger on mobile, behind the `ldmkOsUpdates` feature flag.

  - Connecting to My Ledger resolves the OS update path and stores the updates in a new `osUpdate` slice, while the connect bottom sheet stays in its loading state. A resolve failure still lands on My Ledger.
  - The OS update banner (portfolio and My Ledger) is driven by that slice and gated by device model, firmware version and USB/BLE connection. From the portfolio, it redirects to My Ledger, which reconnects the device and opens the What's new page through the `firmwareUpdate` param.
  - Confirming What's new starts the orchestrator. Once the updates are applied the slice is cleared, and a cancel or a crash reconnects through My Ledger, which resolves the path again.
  - `@ledgerhq/live-dmk-mobile` adds `getActiveConnectedDevice`, which returns the connected device of the session the transports are using, as the DMK can hold several sessions at once.
  - `@ledgerhq/live-dmk-shared` exports the `OsUpdate` type.
  - `@ledgerhq/live-common` adds an optional `onCompleted` callback to `OsUpdatesOrchestratorComponent`.

- [#23655](https://github.com/LedgerHQ/ledger-live/pull/23655) [`9d7fd68`](https://github.com/LedgerHQ/ledger-live/commit/9d7fd68911e25de67f3cc2c7264950d3940f2cbd) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Restyle the skip Ledger Sync confirmation drawer with Lumen

- [#23897](https://github.com/LedgerHQ/ledger-live/pull/23897) [`b08000e`](https://github.com/LedgerHQ/ledger-live/commit/b08000eb16b16f3c909c2e8bb14bd5ea0251f46c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - chore(mobile): bump react-native-view-shot to 6.2.1

- [#23286](https://github.com/LedgerHQ/ledger-live/pull/23286) [`b78e207`](https://github.com/LedgerHQ/ledger-live/commit/b78e207f1c45bd98b215bcd085e4e3af961a275f) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover on-device contact rename in mobile E2E against the mock server, and let device intents discover that transport.

- [#23313](https://github.com/LedgerHQ/ledger-live/pull/23313) [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da) Thanks [@benruseau](https://github.com/benruseau)! - OS updates on mobile (`ldmkOsUpdates`): run the orchestrator from the bootloader sheet in My Ledger, and show a "Backup found" banner to restore or delete the backup left by an interrupted update. `live-dmk-shared` now exports `hasAnythingToRestore`.

- [#23593](https://github.com/LedgerHQ/ledger-live/pull/23593) [`e647907`](https://github.com/LedgerHQ/ledger-live/commit/e647907efc9ef15a3bba21ec5acdbbe6cbae658a) Thanks [@benruseau](https://github.com/benruseau)! - Add analytics tracking to the mobile OS update flow.

- [#23901](https://github.com/LedgerHQ/ledger-live/pull/23901) [`4583067`](https://github.com/LedgerHQ/ledger-live/commit/4583067f4eca55d70079fa6347b21c48f304bf54) Thanks [@LL782](https://github.com/LL782)! - Improve the broadcast log events sent to Datadog

- [#23902](https://github.com/LedgerHQ/ledger-live/pull/23902) [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa) Thanks [@LL782](https://github.com/LL782)! - Improve link and deeplink tracking

- [#23716](https://github.com/LedgerHQ/ledger-live/pull/23716) [`7032201`](https://github.com/LedgerHQ/ledger-live/commit/7032201067f07e9959077f656726d59600730ad8) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the device onboarding check and Ledger Sync animations on Android

- [#23338](https://github.com/LedgerHQ/ledger-live/pull/23338) [`d756e8b`](https://github.com/LedgerHQ/ledger-live/commit/d756e8bb933d95db36a6396eb8a34f0a7b685ccc) Thanks [@sarneijim](https://github.com/sarneijim)! - Open the existing OS update offer from the seeded checks screen

- [#23949](https://github.com/LedgerHQ/ledger-live/pull/23949) [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0) Thanks [@ysitbon](https://github.com/ysitbon)! - Rename the action tile callback from `onPress` to `onOpenFlow`, and resolve `.` to one `src/index.ts` on both platforms, with no `react-native` condition.

- [#23560](https://github.com/LedgerHQ/ledger-live/pull/23560) [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Remove the legacyTopUp param of lwmPayTab; mobile top-up always opens the Baanx hosted page.

- [#23612](https://github.com/LedgerHQ/ledger-live/pull/23612) [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - The account sync hash is now the CAL token list hash of the account's network (`token_list_hash` from `/v1/networks`, new `getTokenListHash` endpoint) instead of the `X-Ledger-Commit` header. The commit header changed on every CAL deployment, so an update to any chain's tokens made every account of every network resync from scratch. A network the CAL lists no token for gets a fixed `no-tokens` hash.

  The token cache is still validated against the commit (`getTokensSyncHash` endpoint), so a metadata-only token correction still evicts it.

  Stored sync hashes were built from the commit, so each account resyncs from scratch once after this update.

- [#23649](https://github.com/LedgerHQ/ledger-live/pull/23649) [`112cce0`](https://github.com/LedgerHQ/ledger-live/commit/112cce00f8132dc4a0d7287ee3a321fb436cb77f) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - chore: bump @hiero-ledger/sdk from 2.84.0 to 2.90.1

- [#23591](https://github.com/LedgerHQ/ledger-live/pull/23591) [`eeb8d5b`](https://github.com/LedgerHQ/ledger-live/commit/eeb8d5b801ad4602e49b86ffd10438c51180c1e2) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Stop the genuine check success animation from looping

- [#23765](https://github.com/LedgerHQ/ledger-live/pull/23765) [`4577683`](https://github.com/LedgerHQ/ledger-live/commit/4577683ea9d7355bd0055649c0dad454b301549d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Dedupe @react-native/dev-middleware and debugger-frontend on 0.81.6

- [#23693](https://github.com/LedgerHQ/ledger-live/pull/23693) [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c) Thanks [@sarneijim](https://github.com/sarneijim)! - Wait in the onboarding machine for a new session before resuming after an OS update

- [#23947](https://github.com/LedgerHQ/ledger-live/pull/23947) [`f3fb0da`](https://github.com/LedgerHQ/ledger-live/commit/f3fb0da4f87bb58110fe7720371662262dadf84f) Thanks [@benruseau](https://github.com/benruseau)! - Resolve OS updates when the device is in OSU mode

- [#23767](https://github.com/LedgerHQ/ledger-live/pull/23767) [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): open location settings without the location dialog lib (LIVE-39314)

- [#23674](https://github.com/LedgerHQ/ledger-live/pull/23674) [`159fd6a`](https://github.com/LedgerHQ/ledger-live/commit/159fd6a2c6ed43a4955f8e254e2e727e18141135) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Keep the Perps device list below the status bar after the device drawer is closed.

- [#23678](https://github.com/LedgerHQ/ledger-live/pull/23678) [`1071fd9`](https://github.com/LedgerHQ/ledger-live/commit/1071fd99c500a2c12356c941a0256d3b5e4f2819) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Close device intent Speculos sessions when the e2e bridge swaps Speculos

- [#23581](https://github.com/LedgerHQ/ledger-live/pull/23581) [`c0ee9f9`](https://github.com/LedgerHQ/ledger-live/commit/c0ee9f914658528047616ddf3f2043e73148370a) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(mobile): raise ios deployment target to 16.4 (LIVE-39318)

  Also raise the minimum macOS version (for Apple silicon Macs) to 13.3, the macOS release that matches iOS 16.4.

- [#23590](https://github.com/LedgerHQ/ledger-live/pull/23590) [`e6543c4`](https://github.com/LedgerHQ/ledger-live/commit/e6543c452c0b8ca185bd62aec0e8ccb333a4af66) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): remove deprecated react-native deep imports (LIVE-31431)

- [#23358](https://github.com/LedgerHQ/ledger-live/pull/23358) [`0121f40`](https://github.com/LedgerHQ/ledger-live/commit/0121f40cf9965a94d40bd5d5fa467dde932a8a8c) Thanks [@sarneijim](https://github.com/sarneijim)! - Complete seeded device onboarding only after the device is genuine

- [#23255](https://github.com/LedgerHQ/ledger-live/pull/23255) [`0240a0c`](https://github.com/LedgerHQ/ledger-live/commit/0240a0c9a069f895516199995483af5f12993277) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(cosmos): slim the account model (sequence, staking resources with validators, mode-based transaction type)

- [#23613](https://github.com/LedgerHQ/ledger-live/pull/23613) [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - A Solana account no longer resyncs its whole history when the CAL token list changes. The sync resumes from its watermark unless the account holds a token that just became listed (or is no longer blacklisted), the only case where the stored history misses operations a sub-account needs.

  A family opts in with the new `BridgeApi.balanceListsEveryToken` flag, which declares that `getBalance` lists every token the address holds without scanning its history. Solana is the only family that sets it.

- [#23677](https://github.com/LedgerHQ/ledger-live/pull/23677) [`2ff0e49`](https://github.com/LedgerHQ/ledger-live/commit/2ff0e493b0acfcfa8efe841a984bc779b5333aba) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): check the stake minimum before a validator is picked

  The mobile delegation flow asks for the amount before the validator, so the recipient is still empty when the amount is validated. The minimum-delegation check was skipped in that case, which let an amount below 1 SOL through to the summary. The summary now also shows its validation error in the alert colour.

- [#23705](https://github.com/LedgerHQ/ledger-live/pull/23705) [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a) Thanks [@semeano](https://github.com/semeano)! - Include the Stacks memo in sent transactions on the generic coin framework. The memo fields now also set `memoType`/`memoValue`, which the generic bridge turns into the intent's memo, and coin-stacks writes it into STX and SIP-010 transfers and rejects one longer than 34 bytes (LIVE-39478).

- [#23692](https://github.com/LedgerHQ/ledger-live/pull/23692) [`9092d77`](https://github.com/LedgerHQ/ledger-live/commit/9092d77fce4220fc44b516e7fc7ac7af96b2f763) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the genuine check content from being pushed up by the screen footer

- [#23776](https://github.com/LedgerHQ/ledger-live/pull/23776) [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the checks success screen up until the user continues

- [#23588](https://github.com/LedgerHQ/ledger-live/pull/23588) [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show Wallet 4.0 PnL and drop the `pnl` feature flag param

- [#23545](https://github.com/LedgerHQ/ledger-live/pull/23545) [`5eed48e`](https://github.com/LedgerHQ/ledger-live/commit/5eed48ed200b672ba41afb663c6b648628ebaf3e) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Fix lists inside bottom sheets not scrolling on Android by keeping the sheet open callback stable

- [#23912](https://github.com/LedgerHQ/ledger-live/pull/23912) [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0) Thanks [@ysitbon](https://github.com/ysitbon)! - `StyleProvider` moves to platform entries: `@features/platform-style/web` and `@features/platform-style/native` each export `StyleProvider` and `StyleProviderProps`, and `@features/platform-style` no longer exports it. The package imports carry no platform suffix and its tests run in a web and a native jest project.

- [#23767](https://github.com/LedgerHQ/ledger-live/pull/23767) [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): remove react-native-startup-time and measure startup from js start (LIVE-39314)

- [#23517](https://github.com/LedgerHQ/ledger-live/pull/23517) [`f90542d`](https://github.com/LedgerHQ/ledger-live/commit/f90542d8ec08cbba54601d821d7967cefda8bf5b) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): track the transaction sent event once per flow session

- [#23533](https://github.com/LedgerHQ/ledger-live/pull/23533) [`a140623`](https://github.com/LedgerHQ/ledger-live/commit/a140623b793cd36b80f5c0591672d02215f40e79) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace @rsdoctor/rspack-plugin 2.0.0-alpha.0 with @rsdoctor/core 2.0.0

- [#23808](https://github.com/LedgerHQ/ledger-live/pull/23808) [`69c0e05`](https://github.com/LedgerHQ/ledger-live/commit/69c0e05ed1159cb403d1ee5c980249beb4583863) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix transactions staying pending in the global history after they are confirmed

- [#23638](https://github.com/LedgerHQ/ledger-live/pull/23638) [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c) Thanks [@dilaouid](https://github.com/dilaouid)! - Enforce manifest origins on the Live App bridges: the Wallet API and Platform API are served on a bridge session bound to the main-frame origin, desktop bridge messages go through main, mobile WebViews answer only the main frame on a manifest origin, manifest domains are enforced on every main-frame load (mobile check on by default), and violations are reported to Datadog

### Patch Changes

- Updated dependencies [[`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826), [`7077a0a`](https://github.com/LedgerHQ/ledger-live/commit/7077a0ac3e17ba9922562ca286232bd7c475a4f4), [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf), [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18), [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284), [`55a8889`](https://github.com/LedgerHQ/ledger-live/commit/55a88899741201271f070f7e79995f110817d677), [`fab7c15`](https://github.com/LedgerHQ/ledger-live/commit/fab7c1541531f1f50efbc0c3efec1fbecda63ff9), [`102829a`](https://github.com/LedgerHQ/ledger-live/commit/102829a0c606564a8d36541391fac354ffb5b0cc), [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac), [`93b62c3`](https://github.com/LedgerHQ/ledger-live/commit/93b62c317f1aeb5666f74ae91bff9d589c5ac1d5), [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2), [`6f774fb`](https://github.com/LedgerHQ/ledger-live/commit/6f774fb511e4190d4d0cf51bad655e707f3d0eb9), [`3ef486e`](https://github.com/LedgerHQ/ledger-live/commit/3ef486ee49b8dd3dfa5beec224f3baa3afdffd5a), [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2), [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd), [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c), [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58), [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9), [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c), [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb), [`25baf72`](https://github.com/LedgerHQ/ledger-live/commit/25baf72ba4d19425dae6973af5438040e453c234), [`18673dd`](https://github.com/LedgerHQ/ledger-live/commit/18673dd8b397566bdc7ccbf89d3834c81a807a26), [`15727e0`](https://github.com/LedgerHQ/ledger-live/commit/15727e019193711acc999fa4e08fde1c3898dea6), [`5ab6cd4`](https://github.com/LedgerHQ/ledger-live/commit/5ab6cd44017ced6bd0dbb392eb28aecc58681e23), [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf), [`9a1198f`](https://github.com/LedgerHQ/ledger-live/commit/9a1198fd10a67e2893163985b884c7437b4d036a), [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488), [`d37d80e`](https://github.com/LedgerHQ/ledger-live/commit/d37d80e128d89fcd80630fd4ef13c66587e3bebe), [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065), [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`3d47846`](https://github.com/LedgerHQ/ledger-live/commit/3d47846307baebb9f7dbca75764650bf9c11506c), [`8df0f06`](https://github.com/LedgerHQ/ledger-live/commit/8df0f06428dea5a14e9f81672cdf4ed6042967a2), [`6ba7d71`](https://github.com/LedgerHQ/ledger-live/commit/6ba7d7194f8f8e3c96303537ccdf944ac7bf53a7), [`d316d23`](https://github.com/LedgerHQ/ledger-live/commit/d316d23562d9fc50834d308bf978f548aa032c57), [`c4b7982`](https://github.com/LedgerHQ/ledger-live/commit/c4b79825af9468fbb8f5325e77e47536d6b392e9), [`2218721`](https://github.com/LedgerHQ/ledger-live/commit/2218721c96a5d03a8f4078245bf0bbca238a1f8d), [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd), [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1), [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a), [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94), [`8c888c4`](https://github.com/LedgerHQ/ledger-live/commit/8c888c4cfd699dc24b8e0522818feaac98698eb1), [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d), [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c), [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f), [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c), [`72fd3dd`](https://github.com/LedgerHQ/ledger-live/commit/72fd3dddac556dc16955d27b0a61ba7dad85cd5d), [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359), [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8), [`b78e207`](https://github.com/LedgerHQ/ledger-live/commit/b78e207f1c45bd98b215bcd085e4e3af961a275f), [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da), [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa), [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac), [`77bc92f`](https://github.com/LedgerHQ/ledger-live/commit/77bc92ff77d029d570f7b2553919222ee0e598ca), [`00badce`](https://github.com/LedgerHQ/ledger-live/commit/00badce303d15692c8ff9a91658803da1253af0c), [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0), [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844), [`6c1779a`](https://github.com/LedgerHQ/ledger-live/commit/6c1779af32758f7d6542032888be19c6aa740d59), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`9092dc3`](https://github.com/LedgerHQ/ledger-live/commit/9092dc350ccb833de3bd9b4254408a98cd264645), [`a389665`](https://github.com/LedgerHQ/ledger-live/commit/a389665d6256a750f539ec54516f667cca1fb011), [`6c6fd48`](https://github.com/LedgerHQ/ledger-live/commit/6c6fd486fbb642bac383e13fdd88ab67397e4bd6), [`067b492`](https://github.com/LedgerHQ/ledger-live/commit/067b492cafa20166ce080344b7cb2d6c71f43301), [`c742800`](https://github.com/LedgerHQ/ledger-live/commit/c742800474dca6346e83690f414c31a747b0755f), [`675d1ca`](https://github.com/LedgerHQ/ledger-live/commit/675d1ca015c7d75a9ec3404c72a86896db7c1d06), [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b), [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a), [`6ef743c`](https://github.com/LedgerHQ/ledger-live/commit/6ef743cbd058ce0a43363d01b6dadc0f2674a8e3), [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc), [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2), [`5eed48e`](https://github.com/LedgerHQ/ledger-live/commit/5eed48ed200b672ba41afb663c6b648628ebaf3e), [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0), [`93e9617`](https://github.com/LedgerHQ/ledger-live/commit/93e961762f1c06f8ed3b6de447e3c61f35945d6d), [`f717fa9`](https://github.com/LedgerHQ/ledger-live/commit/f717fa924ea60f0e650b01cceb555be46bca510b), [`efc2a52`](https://github.com/LedgerHQ/ledger-live/commit/efc2a525b2416bf7126945361a280ba34a966766), [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c)]:
  - @features/flow-account-detail-hero@0.2.0-next.0
  - @features/platform-quick-actions@0.1.0-next.0
  - @domain/entity-currency-fiat@0.5.0-next.0
  - @domain/api-currency-fiat@0.5.0-next.0
  - @shared/app-config@0.2.0-next.0
  - @devtools/bindings@0.13.0-next.0
  - @shared/feature-flags@0.28.0-next.0
  - @features/flow-account-detail@0.2.0-next.0
  - @shared/lottie@0.1.0-next.0
  - @features/flow-fear-and-greed@0.5.0-next.0
  - @features/platform-coin-observability@0.2.0-next.0
  - @ledgerhq/transaction-observability@0.6.0-next.0
  - @features/flow-portfolio-services-entry-points@0.1.0-next.0
  - @domain/entity-currency-crypto@0.17.0-next.0
  - @features/flow-account-detail-settings@0.2.0-next.0
  - @shared/linking@0.4.0-next.0
  - @ledgerhq/live-dmk-shared@0.37.0-next.0
  - @domain/api-account-data@0.3.0-next.0
  - @shared/analytics-react@0.5.0-next.0
  - @features/platform-pay-analytics@0.4.0-next.0
  - @features/platform-app-lock@0.7.0-next.0
  - @features/flow-app-unlock@0.2.0-next.0
  - @features/flow-app-password-setup@0.2.0-next.0
  - @features/flow-app-password-removal@0.2.0-next.0
  - @features/flow-app-availability@0.3.0-next.0
  - @shared/system-bars@0.1.0-next.0
  - @features/platform-market-countervalues@0.4.0-next.0
  - @features/platform-device-intent@5.3.0-next.0
  - @features/platform-contacts@0.12.0-next.0
  - @ledgerhq/coin-bitcoin@1.1.0-next.0
  - @devtools/shell@0.12.0-next.0
  - @devtools/transport-panel@0.8.0-next.0
  - @features/flow-contacts@0.16.0-next.0
  - @features/flow-contacts-add-contact@0.9.0-next.0
  - @features/flow-contacts-introduction@1.6.0-next.0
  - @features/flow-contacts-list@0.11.0-next.0
  - @features/flow-large-screen-upsell@2.3.0-next.0
  - @features/flow-pay-balance@0.9.0-next.0
  - @features/flow-pay-card-details@0.9.0-next.0
  - @features/platform-style@0.5.0-next.0
  - @shared/ui-info-state@0.6.0-next.0
  - @domain/api-currency-token@0.7.0-next.0
  - @shared/api-services@0.11.0-next.0
  - @ledgerhq/coin-canton@1.6.0-next.0
  - @domain/entity-client-identity@0.4.0-next.0
  - @features/platform-device-onboarding@0.3.0-next.0
  - @ledgerhq/coin-concordium@1.7.0-next.0
  - @features/flow-contacts-add-address@0.8.0-next.0
  - @features/flow-contacts-delete-address@0.3.0-next.0
  - @features/flow-contacts-delete-contact@0.4.0-next.0
  - @features/flow-contacts-detail@0.3.0-next.0
  - @features/flow-contacts-edit-address@0.6.0-next.0
  - @features/flow-contacts-edit-contact@0.8.0-next.0
  - @features/platform-feature-flags@0.10.0-next.0
  - @domain/entity-account-data@0.3.0-next.0
  - @domain/entity-account-name@0.3.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.9.0-next.0
  - @features/flow-pay-card-auth@0.11.0-next.0
  - @features/flow-lazy-onboarding-banner@0.5.0-next.0
  - @ledgerhq/coin-casper@3.7.0-next.0
  - @ledgerhq/coin-filecoin@2.6.0-next.0
  - @ledgerhq/coin-multiversx@1.5.0-next.0
  - @ledgerhq/coin-stacks@0.35.0-next.0
  - @ledgerhq/types-devices@7.2.0-next.0
  - @ledgerhq/types-live@6.129.0-next.0
  - @ledgerhq/live-dmk-mobile@0.33.0-next.0
  - @features/flow-pay-card-transactions@0.7.0-next.0
  - @features/flow-pay-card-assets@0.5.0-next.0
  - @features/platform-currencies@0.11.0-next.0
  - @shared/ui-queued-bottom-sheet@0.8.0-next.0
  - @ledgerhq/live-send@0.1.5-next.0
  - @domain/api-market-countervalues@0.2.2-next.0
  - @domain/entity-currency@0.4.8-next.0
  - @domain/entity-market-countervalues@0.4.1-next.0
  - @ledgerhq/wallet-analytics@0.5.3-next.0
  - @ledgerhq/wallet-pnl@0.8.2-next.0
  - @features/flow-pay-feature-tour@0.8.2-next.0
  - @features/platform-feature-flags-firebase@0.1.2-next.0
  - @features/platform-device-action-content@0.4.1-next.0
  - @domain/api-aggregated-assets@0.6.2-next.0
  - @domain/entity-account-balance@0.2.1-next.0
  - @domain/entity-contact@0.12.2-next.0
  - @domain/entity-currency-token@0.5.7-next.0
  - @features/platform-account-analytics@0.2.0
  - @ledgerhq/live-wallet@1.1.8-next.0
  - @features/flow-app-longer-password@0.1.2-next.0
  - @features/flow-app-protection-prompt@0.1.2-next.0
  - @features/flow-pay-bank-transfer@0.4.2-next.0
  - @features/flow-pay-card@0.7.2-next.0
  - @features/flow-pay-card-widget@0.6.1-next.0
  - @features/flow-pay-contact@0.7.1-next.0
  - @features/flow-pay-deposit@0.6.1-next.0
  - @features/flow-pay-request@0.9.1-next.0
  - @ledgerhq/live-signer-evm@0.24.3-next.0
  - @shared/analytics@0.4.0
  - @shared/auth@0.7.0
  - @shared/clipboard@0.1.0
  - @shared/cloud-sync@0.3.0
  - @shared/env@0.11.0
  - @shared/i18n@0.2.0
  - @shared/network-status@0.0.0
  - @ledgerhq/live-signer-tron@0.2.3-next.0
  - @domain/entity-account@0.1.1-next.0
  - @features/platform-verify-address-intent@0.3.1-next.0
  - @domain/api-card-management@0.8.3-next.0
  - @domain/api-market-index-altcoin-season@0.4.3-next.0
  - @domain/api-market-index-fear-and-greed@0.4.3-next.0
  - @domain/api-push-devices@0.2.10-next.0
  - @features/platform-card@0.8.2-next.0
  - @features/flow-analytics-consent@0.2.11-next.0
  - @ledgerhq/device-core@0.11.21-next.0
  - @features/platform-aggregated-assets@0.5.8-next.0
  - @features/platform-content-ab-tests@0.2.2-next.0
  - @domain/entity-starred-account@0.0.3-next.0

## 4.25.0

### Minor Changes

- [#23341](https://github.com/LedgerHQ/ledger-live/pull/23341) [`a86963c`](https://github.com/LedgerHQ/ledger-live/commit/a86963c2401573e3d5fef6b9623bae1e23126178) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the `accountDetail` feature flag (with `excludedCurrencyIds`) for the new Account Detail page and send its state to analytics.

- [#23293](https://github.com/LedgerHQ/ledger-live/pull/23293) [`1d3e404`](https://github.com/LedgerHQ/ledger-live/commit/1d3e4041f4adaeddf981200cf649ecf64414fa50) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Stop swap entry points from stacking a new Main navigator, and open each swap entry on a fresh webview history.

- [#23322](https://github.com/LedgerHQ/ledger-live/pull/23322) [`1349df3`](https://github.com/LedgerHQ/ledger-live/commit/1349df3f6e9a27eeecc8495ca99a453341d7bf70) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Extract the Contact Detail journey into `@features/flow-contacts-detail` so Desktop and Mobile can reuse it, while the Contacts aggregate keeps cross-journey orchestration

- [#23004](https://github.com/LedgerHQ/ledger-live/pull/23004) [`505eea9`](https://github.com/LedgerHQ/ledger-live/commit/505eea91332a042c158fdca7a36ebeddff379da3) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix a second account drawer opening in Swap when the receive token is a token the user does not hold yet. The parent account is now sent with `toTokenId` instead of the unresolvable synthetic token account, so the Swap live app builds the token account itself.

- [#23346](https://github.com/LedgerHQ/ledger-live/pull/23346) [`80a62ae`](https://github.com/LedgerHQ/ledger-live/commit/80a62ae9b54253c0059abf236ca486f8a6bbc9ca) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Show perps deposit device errors with the new error state and a retry.

- [#23134](https://github.com/LedgerHQ/ledger-live/pull/23134) [`2ebd029`](https://github.com/LedgerHQ/ledger-live/commit/2ebd029cd006cb89ceb240705247ccf5529c3c50) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(bottom-sheet): hold reopen content until the sheet has closed (LIVE-37745)

- [#23215](https://github.com/LedgerHQ/ledger-live/pull/23215) [`08169a3`](https://github.com/LedgerHQ/ledger-live/commit/08169a3450bc1764abafe08ab08bea098ea80bee) Thanks [@cted-ledger](https://github.com/cted-ledger)! - do not show the bitcoin fee picker on a zcash send, whose fee zip-317 sets

- [#23391](https://github.com/LedgerHQ/ledger-live/pull/23391) [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9) Thanks [@thesan](https://github.com/thesan)! - Resolve the app configuration once, when the store is created, with `resolveAppConfig` from `@shared/app-config`. Keycloak is the first service to read it: its base URL comes from the `ledgerKeyRing` switch, which resolves to the option persisted under `appConfigSelections`, or to the `CONFIG_PROFILE` of the build's `.env` file: `staging` for dev, adhoc and nightly builds, `prod` for prerelease and release builds. The configuration stays the same for the whole session, by design: a new selection applies after an app reload. `@shared/env` drops the `LEDGER_AUTH_*` definitions.

- [#23485](https://github.com/LedgerHQ/ledger-live/pull/23485) [`623f8e6`](https://github.com/LedgerHQ/ledger-live/commit/623f8e6181d92aed3a49aa993be9d4fe0bbd8e39) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` drops the `authEnvironment` slice: Keycloak reads its base URL from the app config, so nothing reads it any more.

- [#23385](https://github.com/LedgerHQ/ledger-live/pull/23385) [`2ec955a`](https://github.com/LedgerHQ/ledger-live/commit/2ec955a5928085cff093d5c9a167f2761a055dcc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the shared Account Detail settings contents: settings menu, advanced logs (with copy) and remove account confirmation, plus `buildAdvancedLogs`.

- [#23378](https://github.com/LedgerHQ/ledger-live/pull/23378) [`fc5e597`](https://github.com/LedgerHQ/ledger-live/commit/fc5e597d59c57092c14f6fc9a81a2f8993cd0384) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail screen shell behind the `accountDetail` flag: `ScreenName.Account` switches per account to the new screen (token sub-accounts open their parent), the legacy screen otherwise.

- [#23380](https://github.com/LedgerHQ/ledger-live/pull/23380) [`92d5032`](https://github.com/LedgerHQ/ledger-live/commit/92d5032870cc9c37ede60a40db088fa267fb8a66) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail nav bar on LWM: account name, shortened address with the network icon, and a settings button.

- [#23393](https://github.com/LedgerHQ/ledger-live/pull/23393) [`0902ebf`](https://github.com/LedgerHQ/ledger-live/commit/0902ebf68277918c2aaed83c868403a1c674b052) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail settings sheet on LWM: the settings button opens the account settings menu and the remove account confirmation.

- [#23450](https://github.com/LedgerHQ/ledger-live/pull/23450) [`b0c722a`](https://github.com/LedgerHQ/ledger-live/commit/b0c722adc2665c1552b787636292314d03734c0b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail change name screen on LWM, opened from the settings sheet once it has closed (keeps the name field focused). Long account names are truncated in the settings menu.

- [#23435](https://github.com/LedgerHQ/ledger-live/pull/23435) [`e4e90c0`](https://github.com/LedgerHQ/ledger-live/commit/e4e90c06160288d2b6aa70706b741c410b413af6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail advanced logs screen on LWM, opened from the settings sheet. Copy logs now shows a "Copied" state for 2 seconds.

- [#23438](https://github.com/LedgerHQ/ledger-live/pull/23438) [`987dffa`](https://github.com/LedgerHQ/ledger-live/commit/987dffae42cd7d73eb0856178d615766ff0a02e8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove account from the LWM Account Detail settings sheet: confirming removes the account and goes back to the previous screen.

- [#23512](https://github.com/LedgerHQ/ledger-live/pull/23512) [`e8ede36`](https://github.com/LedgerHQ/ledger-live/commit/e8ede3687d02ce1ea90f19aa643d0e4f7d94e08f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Assets section to the Account Detail screen: the coin and its tokens sorted by value, with the same filters as the Portfolio. `AssetListItem` rows are not pressable when no `onPress` is passed.

- [#23415](https://github.com/LedgerHQ/ledger-live/pull/23415) [`c568dc6`](https://github.com/LedgerHQ/ledger-live/commit/c568dc6f340cba5a322b79742274208cb8dec111) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Transactions section to the LWM Account Detail screen: the 3 latest operations of the account and its tokens, opening the operations history scoped to the account. The Asset Detail section now uses the same shared component.

- [#23439](https://github.com/LedgerHQ/ledger-live/pull/23439) [`722c6f3`](https://github.com/LedgerHQ/ledger-live/commit/722c6f312e9fd8c33c932ef2f4df15d9062ade31) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): replace absoluteFillObject with absoluteFill (LIVE-39313)

- [#23429](https://github.com/LedgerHQ/ledger-live/pull/23429) [`39529a8`](https://github.com/LedgerHQ/ledger-live/commit/39529a8a0df1a57d4e75218f098a4b367452627c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump Lumen to lumen-design-core 0.1.32, lumen-ui-react 0.1.64, lumen-ui-rnative 0.1.67 and lumen-utils-shared 0.1.16, and migrate `Spot` to its palette API (`icon` required, `appearance="icon"` dropped, `check`/`info`/`error`/`warning`/`loader` mapped to explicit icons, `number` moved to `SpotNumber`). The devtools native jest preset now mocks `react-native-gesture-handler`, which the new lumen `Toaster` imports.

- [#23426](https://github.com/LedgerHQ/ledger-live/pull/23426) [`8b6190f`](https://github.com/LedgerHQ/ledger-live/commit/8b6190fbd979a4e15abc065bad424050067c8062) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the bottom fade gradient to the LWM Account Detail screen, like Transaction History and Market.

- [#23559](https://github.com/LedgerHQ/ledger-live/pull/23559) [`ead8b59`](https://github.com/LedgerHQ/ledger-live/commit/ead8b59eafe301b82efbe38bf6d2379b6e77b233) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Expose the recoverV2 feature flag to Mixpanel on mobile and desktop.

- [#23543](https://github.com/LedgerHQ/ledger-live/pull/23543) [`257305f`](https://github.com/LedgerHQ/ledger-live/commit/257305f907b207ac54e4e9bd9ace6a78ce554bb1) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(account-balance): add the balance entity

  Crypto balances of an account, one row per asset, keyed by AccountUUID. Both apps mount the slice. Fiat stays a view.

- [#23400](https://github.com/LedgerHQ/ledger-live/pull/23400) [`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): add the account data framework

  Kind registry and `accountData` status slice, source contract and router (ranking, batching, concurrency, pagination affinity), `fetchAccountData` / `fetchMoreAccountData` and the `useAccountData` hook. Both apps register the status slice and inject the router into the thunk `extraArgument`, with no source yet.

- [#23436](https://github.com/LedgerHQ/ledger-live/pull/23436) [`f51fe16`](https://github.com/LedgerHQ/ledger-live/commit/f51fe16f67f2c50f36d772a60121ed3d7ae12c6a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the accounts slice, keyed by AccountUUID and kept in sync with the legacy accounts

- [#23422](https://github.com/LedgerHQ/ledger-live/pull/23422) [`b97096c`](https://github.com/LedgerHQ/ledger-live/commit/b97096ca3622ffa57e76423081b8855300f7a70d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - End the Asset Detail chart on the header price so the line matches the live spot

- [#23213](https://github.com/LedgerHQ/ledger-live/pull/23213) [`6ce41e8`](https://github.com/LedgerHQ/ledger-live/commit/6ce41e89e4af226cefdcedd53763f1b5c8988d5b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): add the Descriptionitem component for the new send flow

- [#23495](https://github.com/LedgerHQ/ledger-live/pull/23495) [`3c062fc`](https://github.com/LedgerHQ/ledger-live/commit/3c062fccd90c705eee581800c0dd416f1b61ebe2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(analytics): add the `blockchainWithFunds` user property (blockchain names, e.g. Arbitrum) next to `accountsWithFunds`, which reports the native ticker (ETH for L2s)

- [#23210](https://github.com/LedgerHQ/ledger-live/pull/23210) [`a2ef1bf`](https://github.com/LedgerHQ/ledger-live/commit/a2ef1bf1a96b8f59795897fcd9dcd0f0e6fd3295) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - The discovery error for an undetermined Bluetooth state (`BluetoothStateUnknownCheckOnly`) no longer shows a spinner with no action. It now shows "Bluetooth isn’t responding" with a retry CTA and, on Android, the "Continue with USB instead" CTA. Before, nothing checked the Bluetooth state again, so the sheet stayed stuck.

- [#23631](https://github.com/LedgerHQ/ledger-live/pull/23631) [`19e5335`](https://github.com/LedgerHQ/ledger-live/commit/19e5335bcb3d6017d6c875fc1fd66704f0f5a8be) Thanks [@henri-ly](https://github.com/henri-ly)! - Restore name and unit on the transaction intent asset so XRP and Stellar amount errors show the currency unit instead of "Unknown unit"

- [#23386](https://github.com/LedgerHQ/ledger-live/pull/23386) [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574) Thanks [@dilaouid](https://github.com/dilaouid)! - Remove the Zenrock and Quicksilver integrations, including their chain adapters, currency definitions, feature flags and LCD endpoints

- [#23418](https://github.com/LedgerHQ/ledger-live/pull/23418) [`2621f1e`](https://github.com/LedgerHQ/ledger-live/commit/2621f1ebe6c1a8f8cff0a797740771ae5fc084be) Thanks [@ysitbon](https://github.com/ysitbon)! - Stop re-rendering every amount on a countervalues load that changes no rate

  A load now keeps a pair's rate Map and cache entry when every fetched value equals the stored one, and
  keeps the whole cache object when no pair changed. The conversions read the cache alone, through
  `useCountervaluesCache`, so a load that only stamps the fetch status no longer re-renders them. The
  conversions and the persisted export are the same as before.

- [#23154](https://github.com/LedgerHQ/ledger-live/pull/23154) [`3ad1a61`](https://github.com/LedgerHQ/ledger-live/commit/3ad1a619eb1244d9adb8e4e67c250a2687716175) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the countervalues polling loop into a Redux middleware and drop the countervalues React context.

  - After changing the countervalue currency, adding an account or tracking a new asset, amounts no longer briefly fall back to the last daily rate before the new rates land.
  - On mobile, changing the countervalue currency or adding an account no longer re-renders every amount on screen several times, and loads the rates once instead of up to three times.
  - `@features/platform-market-countervalues`: `useCountervaluesState`, `useCountervaluesPolling`, `useCalculate`, `useCalculateCountervalueCallback` and `useSendAmount` keep their names and signatures and read the `countervalues` slice with `useSelector`. The loop moves into `createCountervaluesMiddleware`, started with `startCountervaluesSync({ savedState })`. `CountervaluesProvider`, `CountervaluesBridge`, `Props`, `PollingState` and `useCountervaluesUserSettings` are removed.
  - Desktop: the store installs the middleware; boot starts it right before the first render, so the saved rates show from the first frame. The window focus and blur events, the network changes and the saving to disk move into the middleware's configuration.
  - Mobile: the store installs the middleware; boot starts it when the app is let through, and a reboot starts it again from the saved state. The extra session tracking pairs move from an RxJS subject into the store.

- [#23211](https://github.com/LedgerHQ/ledger-live/pull/23211) [`bcf98ff`](https://github.com/LedgerHQ/ledger-live/commit/bcf98ffbb1d119fba86c53e4c005abdad251b62a) Thanks [@ysitbon](https://github.com/ysitbon)! - Split the countervalues Redux slice by owner. The rates now have their own slice in `@domain/entity-market-countervalues` (`countervaluesRatesSlice`, with `setCountervaluesState` and `wipeCountervalues`), stored with a shallow freeze so a load never pays for a deep freeze of every rate. `@features/platform-market-countervalues` keeps the loop's state in `countervaluesSyncSlice` (`load`, `error`, `isPolling`; `load` is one of `idle`, `requested`, `loading`, `loadingThenRequested`, replacing the former `pending` and `triggerLoad` flags) and mounts both under the same `countervalues` store key through `countervaluesReducer`, typed `CountervaluesStoreState`, which replaces `CountervaluesState`. The store reads `countervalues.rates` and `countervalues.sync` instead of `countervalues.countervalues.state` and `countervalues.polling`; persistence and the saved data are unchanged. Each slice now declares its own actions, so the `COUNTERVALUES_*` type strings are gone: `setCountervaluesState` and `wipeCountervalues` keep their names, typed `countervaluesRates/set` and `countervaluesRates/wipe`, and the loop's setters `setCountervaluesPollingTriggerLoad`, `setCountervaluesStatePending`, `setCountervaluesStateError` and `setCountervaluesPollingIsPolling` become the events `countervaluesLoadRequested`, `countervaluesLoadStarted`, `countervaluesLoadSucceeded`, `countervaluesLoadFailed` and `countervaluesPollingSet`, typed `countervaluesSync/...`. A load start and a load failure now dispatch one action each instead of two. The sync selectors are the slice's own `selectors`, and `countervaluesSyncTriggerLoadSelector` is gone. `useCountervaluesPolling` now returns only the `poll`, `start`, `stop` and `wipe` commands and no longer re-renders its callers on every load; `pending` and `error` come from the new `useCountervaluesLoadStatus`, which live-common's `useSyncSources` now reads.

- [#23335](https://github.com/LedgerHQ/ledger-live/pull/23335) [`246438d`](https://github.com/LedgerHQ/ledger-live/commit/246438dc16e4021db0ec9456fa6092742c81c6d6) Thanks [@ysitbon](https://github.com/ysitbon)! - Release the countervalues startup wait's timer and store subscription once it ends

  The countervalues loop starts when the currencies are hydrated and the remote flags are ready, or
  after a second at most. The two sides raced as separate promises, so whichever lost kept running:
  the remote flags subscription stayed registered until the first fetch settled, and the timer fired
  for nothing when the app was ready first. One wait now owns both and releases both as soon as it
  settles. The loop starts at the same moment as before.

- [#23353](https://github.com/LedgerHQ/ledger-live/pull/23353) [`48d5c85`](https://github.com/LedgerHQ/ledger-live/commit/48d5c8543e70d0e4ee2fa30ea12590439f01f510) Thanks [@LL782](https://github.com/LL782)! - Remove the legacy `ofacGeoBlockApi` after Desktop and Mobile use `@features/flow-app-availability`

- [#23376](https://github.com/LedgerHQ/ledger-live/pull/23376) [`4ee8f78`](https://github.com/LedgerHQ/ledger-live/commit/4ee8f78997ca79d841bf0ba5642a4f2229cdbc46) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add a balance type sync step to the new send flow, used by Aleo to refresh private records after the pool pick

- [#23361](https://github.com/LedgerHQ/ledger-live/pull/23361) [`a02d06c`](https://github.com/LedgerHQ/ledger-live/commit/a02d06c1556ac855233d3b9b427cd812628a7aba) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the mobile Fear and Greed UI into the flow package

- [#22508](https://github.com/LedgerHQ/ledger-live/pull/22508) [`ad58765`](https://github.com/LedgerHQ/ledger-live/commit/ad58765b6151457022f8587d6ddcad3325ce96ac) Thanks [@pawell24](https://github.com/pawell24)! - fix(filecoin): open transactions on Blockscout from operation details

  Blockscout identifies a Filecoin message by its Ethereum-style hash, so the explorer link is now
  built from the message CID's digest instead of the CID itself.

- [#23423](https://github.com/LedgerHQ/ledger-live/pull/23423) [`c61cbe8`](https://github.com/LedgerHQ/ledger-live/commit/c61cbe8c4c383ff720812398f58907b5b6c3e982) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - fix(portfolio): show the Market 24h variation on assets whose balance did not change over the day (LIVE-39259)

- [#23389](https://github.com/LedgerHQ/ledger-live/pull/23389) [`03f4e70`](https://github.com/LedgerHQ/ledger-live/commit/03f4e70f38efc9362beae2e8ef12567cced3d3c6) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Extract address deletion into `@features/flow-contacts-delete-address` so Desktop and Mobile can reuse it without going through Contact Detail. Confirmation UI stays in `@features/platform-contacts`. Apps still own modal mounting, navigation, translations, and analytics.

- [#23023](https://github.com/LedgerHQ/ledger-live/pull/23023) [`7b01c45`](https://github.com/LedgerHQ/ledger-live/commit/7b01c45b4a1a00f240cfd9b8880146a95565f721) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): fix the send amount screen layout when the text size increases

- [#23459](https://github.com/LedgerHQ/ledger-live/pull/23459) [`2f9b7e9`](https://github.com/LedgerHQ/ledger-live/commit/2f9b7e97b8afee033e5fa194c5ca40a1f82a9b89) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): full sync source on AccountBridge, serving no kind yet

- [#23302](https://github.com/LedgerHQ/ledger-live/pull/23302) [`ac7d243`](https://github.com/LedgerHQ/ledger-live/commit/ac7d243f75e6d4c00406c326f20713af1f80ca2f) Thanks [@sarneijim](https://github.com/sarneijim)! - Show genuine check error drawers during device onboarding

- [#23285](https://github.com/LedgerHQ/ledger-live/pull/23285) [`4fd1ebc`](https://github.com/LedgerHQ/ledger-live/commit/4fd1ebc94718ead589f235824f0440803341feb9) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Keep a contacts device sheet mounted until iOS has closed it, and close it once the device step is finished.

- [#23315](https://github.com/LedgerHQ/ledger-live/pull/23315) [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fetch LargeMover chart and market rows through RTK Query by ledger id, and drop the unused CoinGecko mapping client.

- [#23058](https://github.com/LedgerHQ/ledger-live/pull/23058) [`214f7f1`](https://github.com/LedgerHQ/ledger-live/commit/214f7f183ea42a7b37663251db944ad61a3ad799) Thanks [@ishaba](https://github.com/ishaba)! - feat(tron): track the sponsored send funnel in Segment

- [#23247](https://github.com/LedgerHQ/ledger-live/pull/23247) [`c18097b`](https://github.com/LedgerHQ/ledger-live/commit/c18097b2ae6fb06a530dc8a29fbfaac99ad7e942) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Load the market list with an RTK infinite query instead of React Query.

- [#23233](https://github.com/LedgerHQ/ledger-live/pull/23233) [`2cb9ecd`](https://github.com/LedgerHQ/ledger-live/commit/2cb9ecdc8baa46248716d80eb4eb68e7855c36b3) Thanks [@LL782](https://github.com/LL782)! - Switch mobile launch gating to `@features/flow-app-availability` and drop the legacy OFAC geo-block api

- [#23279](https://github.com/LedgerHQ/ledger-live/pull/23279) [`34cffc5`](https://github.com/LedgerHQ/ledger-live/commit/34cffc55056bd6759d658a3deb4d2fe63dc3abb9) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Declare `@lottiefiles/dotlottie-react` so `lottie-react-native` resolves to a single peer variant and `Podfile.lock` stops breaking on unrelated full installs.

- [#23151](https://github.com/LedgerHQ/ledger-live/pull/23151) [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show and export QA onboarding logs with the device answers and the machine context, and toggle the deviceOnboarding flag from the devtool

- [#23280](https://github.com/LedgerHQ/ledger-live/pull/23280) [`6a3d5ad`](https://github.com/LedgerHQ/ledger-live/commit/6a3d5ad39819c0212a6a3444954c8421fd8277b4) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Remove the Card login code from the Pay tab route after the login reads it, so a logout shows the login screen and not a login error

- [#23102](https://github.com/LedgerHQ/ledger-live/pull/23102) [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280) Thanks [@sarneijim](https://github.com/sarneijim)! - Move the shared device onboarding machine to features/platform

- [#23333](https://github.com/LedgerHQ/ledger-live/pull/23333) [`99efa90`](https://github.com/LedgerHQ/ledger-live/commit/99efa909f2c2d15b9d0acb23d7de5ba0b26a07dc) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Load Expo's runtime before react-native-url-polyfill so the polyfill's URLSearchParams (with `size`) stays installed; fixes Aptos sends to an unfunded account failing with "insufficient funds"

- [#23424](https://github.com/LedgerHQ/ledger-live/pull/23424) [`b78f271`](https://github.com/LedgerHQ/ledger-live/commit/b78f27100786be5b0da9e8f91e6dcb791342b036) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a script generating Podfile.lock without installing pods, usable on Linux

- [#23230](https://github.com/LedgerHQ/ledger-live/pull/23230) [`b4241c5`](https://github.com/LedgerHQ/ledger-live/commit/b4241c5fd67aa29cad563c24149d4a9a3ef5a08f) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the seeded-device checks screen, its animations, and a sync offer preview

- [#23328](https://github.com/LedgerHQ/ledger-live/pull/23328) [`e1ba29a`](https://github.com/LedgerHQ/ledger-live/commit/e1ba29a3b2d57f519914d64faf59e55834a9ed2c) Thanks [@sarneijim](https://github.com/sarneijim)! - Open the existing Ledger Sync skip confirmation from the seeded offer

- [#23226](https://github.com/LedgerHQ/ledger-live/pull/23226) [`dd34e1b`](https://github.com/LedgerHQ/ledger-live/commit/dd34e1b8929faff2869d6d3a2366acc16c649229) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Shorten the device intent executor component names

- [#23672](https://github.com/LedgerHQ/ledger-live/pull/23672) [`fe74104`](https://github.com/LedgerHQ/ledger-live/commit/fe74104174a41357be9cb911d9b762e4360cbf46) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): check the stake minimum before a validator is picked

  The mobile delegation flow asks for the amount before the validator, so the recipient is still empty when the amount is validated. The minimum-delegation check was skipped in that case, which let an amount below 1 SOL through to the summary. The summary now also shows its validation error in the alert colour.

- [#23220](https://github.com/LedgerHQ/ledger-live/pull/23220) [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Support protected Speculinho sessions in E2E. Speculos transports take the session's `bearerToken` (`SpeculosHttpTransportOpts`, `SpeculosSessionTarget`, the mobile `SpeculosTarget`; `DeviceManagementKitTransportSpeculos` and the desktop transport default to `SPECULOS_SESSION_TOKEN`) and keep a separate DMK per token. E2E acquires sessions with `protected: true` and authenticates every operator and Speculos request; the mobile e2e bridge passes the token to the app and now requires a per-run connection token. Bumps `@ledgerhq/device-transport-kit-speculos` to 1.3.0 and `@ledgerhq/speculos-device-controller` to 0.4.0.

- [#23511](https://github.com/LedgerHQ/ledger-live/pull/23511) [`874b720`](https://github.com/LedgerHQ/ledger-live/commit/874b720315f63da00d714b0575dfacecbe122e34) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Align @react-native/community-cli-plugin with react-native 0.81.6 and drop the stale 0.77.3 tree

- [#23003](https://github.com/LedgerHQ/ledger-live/pull/23003) [`57b4652`](https://github.com/LedgerHQ/ledger-live/commit/57b4652a1d0ae95af20419210139039642cedb9c) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Adapt to `@ledgerhq/coin-evm` 15

- [#23472](https://github.com/LedgerHQ/ledger-live/pull/23472) [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083) Thanks [@sarneijim](https://github.com/sarneijim)! - Add connectUnseededDevice to deviceOnboarding and edit that mock from the mobile onboarding devtool

- [#23261](https://github.com/LedgerHQ/ledger-live/pull/23261) [`02b383b`](https://github.com/LedgerHQ/ledger-live/commit/02b383b7d11352d121556bb6f0a076c2b960b9eb) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add a withdraw icon to the earn action confirmation dialog, a `custom.dialog.menu` action menu dialog on desktop for the Earn "Earn more" / "Withdraw all" choice, and the `earnWithdrawV2` feature flag that gates the Earn full withdraw flow

### Patch Changes

- Updated dependencies [[`a86963c`](https://github.com/LedgerHQ/ledger-live/commit/a86963c2401573e3d5fef6b9623bae1e23126178), [`68c2837`](https://github.com/LedgerHQ/ledger-live/commit/68c2837d114092c6f421cfe5d5a97ce48d69667c), [`ec7b8b9`](https://github.com/LedgerHQ/ledger-live/commit/ec7b8b9f1c0821ffb9973a174bc2f693719215ab), [`1349df3`](https://github.com/LedgerHQ/ledger-live/commit/1349df3f6e9a27eeecc8495ca99a453341d7bf70), [`c9beaff`](https://github.com/LedgerHQ/ledger-live/commit/c9beaff3b51d3a50f310be73a830bf6e944e61fa), [`4831311`](https://github.com/LedgerHQ/ledger-live/commit/4831311fd859631a9248441e469f52c18fb42c52), [`2ebd029`](https://github.com/LedgerHQ/ledger-live/commit/2ebd029cd006cb89ceb240705247ccf5529c3c50), [`d6ab47c`](https://github.com/LedgerHQ/ledger-live/commit/d6ab47c28339866ad88ef0deba75d314c2f6c4f0), [`393a02a`](https://github.com/LedgerHQ/ledger-live/commit/393a02a42be9f0410b75c0c34203915bcde27e43), [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9), [`623f8e6`](https://github.com/LedgerHQ/ledger-live/commit/623f8e6181d92aed3a49aa993be9d4fe0bbd8e39), [`d2b8471`](https://github.com/LedgerHQ/ledger-live/commit/d2b84711b137f42930f006f7a079fc104c92633d), [`6032338`](https://github.com/LedgerHQ/ledger-live/commit/60323388dea6a0957aa836c73657b58d26765321), [`2ec955a`](https://github.com/LedgerHQ/ledger-live/commit/2ec955a5928085cff093d5c9a167f2761a055dcc), [`b0c722a`](https://github.com/LedgerHQ/ledger-live/commit/b0c722adc2665c1552b787636292314d03734c0b), [`e4e90c0`](https://github.com/LedgerHQ/ledger-live/commit/e4e90c06160288d2b6aa70706b741c410b413af6), [`722c6f3`](https://github.com/LedgerHQ/ledger-live/commit/722c6f312e9fd8c33c932ef2f4df15d9062ade31), [`39529a8`](https://github.com/LedgerHQ/ledger-live/commit/39529a8a0df1a57d4e75218f098a4b367452627c), [`c32fa7b`](https://github.com/LedgerHQ/ledger-live/commit/c32fa7be07b04ef0db38e0877f18d613d32d087e), [`ead8b59`](https://github.com/LedgerHQ/ledger-live/commit/ead8b59eafe301b82efbe38bf6d2379b6e77b233), [`257305f`](https://github.com/LedgerHQ/ledger-live/commit/257305f907b207ac54e4e9bd9ace6a78ce554bb1), [`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c), [`f51fe16`](https://github.com/LedgerHQ/ledger-live/commit/f51fe16f67f2c50f36d772a60121ed3d7ae12c6a), [`fc846e5`](https://github.com/LedgerHQ/ledger-live/commit/fc846e53bbe5023223aa847b6e00b68fb22ace4a), [`b79ccab`](https://github.com/LedgerHQ/ledger-live/commit/b79ccab839cc7916ff3ecd910479904f87a6e59d), [`7b3040a`](https://github.com/LedgerHQ/ledger-live/commit/7b3040ad872c183fd2beb81a965037b5310ab87a), [`b599cb2`](https://github.com/LedgerHQ/ledger-live/commit/b599cb25afbc5ce2dbdcd0cc1b6126a49bba8068), [`3c062fc`](https://github.com/LedgerHQ/ledger-live/commit/3c062fccd90c705eee581800c0dd416f1b61ebe2), [`de8fe99`](https://github.com/LedgerHQ/ledger-live/commit/de8fe99f01d9d6248437fc8a914f12fc83d6e470), [`3527dbc`](https://github.com/LedgerHQ/ledger-live/commit/3527dbc69a05745b272741566b20634d79462cb8), [`80f99a8`](https://github.com/LedgerHQ/ledger-live/commit/80f99a819b13d3ec2bd39d896de46e0a433b9954), [`7da1ea9`](https://github.com/LedgerHQ/ledger-live/commit/7da1ea9534a1bdde063e31545363a27f0fdf5abb), [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574), [`2f9c159`](https://github.com/LedgerHQ/ledger-live/commit/2f9c1598145b8a7dadab43b12a5deb4ab9dc91c9), [`a654488`](https://github.com/LedgerHQ/ledger-live/commit/a654488d68942852ffa880a60ae674ff44a18918), [`6abfd98`](https://github.com/LedgerHQ/ledger-live/commit/6abfd98fd3d0359864687b2fc125390f3643a6db), [`2621f1e`](https://github.com/LedgerHQ/ledger-live/commit/2621f1ebe6c1a8f8cff0a797740771ae5fc084be), [`3ad1a61`](https://github.com/LedgerHQ/ledger-live/commit/3ad1a619eb1244d9adb8e4e67c250a2687716175), [`bcf98ff`](https://github.com/LedgerHQ/ledger-live/commit/bcf98ffbb1d119fba86c53e4c005abdad251b62a), [`75498cf`](https://github.com/LedgerHQ/ledger-live/commit/75498cf55065bccf17d09b780866ae031c01701a), [`ad6aad8`](https://github.com/LedgerHQ/ledger-live/commit/ad6aad8eec3a718da9359ad683350360f745d0d5), [`47e5b74`](https://github.com/LedgerHQ/ledger-live/commit/47e5b740cf64f177fd1cbbfa7f5bf74de3d45661), [`ff33162`](https://github.com/LedgerHQ/ledger-live/commit/ff331621a49337b1065c373f16aa479fa0ab5c8b), [`5e9a60a`](https://github.com/LedgerHQ/ledger-live/commit/5e9a60ac27b41be43d1ea24b0d11acec92260c49), [`7e54483`](https://github.com/LedgerHQ/ledger-live/commit/7e544837b934b55e0743faaabacfc89d922e9435), [`e5762fc`](https://github.com/LedgerHQ/ledger-live/commit/e5762fc3dc7bb36007c8133efefeeb6523cebf05), [`a782d57`](https://github.com/LedgerHQ/ledger-live/commit/a782d57262cda0475c54417c8b769955df316e78), [`a02d06c`](https://github.com/LedgerHQ/ledger-live/commit/a02d06c1556ac855233d3b9b427cd812628a7aba), [`ad58765`](https://github.com/LedgerHQ/ledger-live/commit/ad58765b6151457022f8587d6ddcad3325ce96ac), [`03f4e70`](https://github.com/LedgerHQ/ledger-live/commit/03f4e70f38efc9362beae2e8ef12567cced3d3c6), [`ff14496`](https://github.com/LedgerHQ/ledger-live/commit/ff14496257201991b52f0dd140e351fca3e84d4d), [`e66d21e`](https://github.com/LedgerHQ/ledger-live/commit/e66d21ea7ccb706d718703b69d2133ede3294c1a), [`4fd1ebc`](https://github.com/LedgerHQ/ledger-live/commit/4fd1ebc94718ead589f235824f0440803341feb9), [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711), [`ed10647`](https://github.com/LedgerHQ/ledger-live/commit/ed10647dedd2642ac5316f89595b618180097e33), [`bcea51b`](https://github.com/LedgerHQ/ledger-live/commit/bcea51b0b2c9ef09b9e068f97ed3c67a0e45e188), [`2e198e2`](https://github.com/LedgerHQ/ledger-live/commit/2e198e2394723873a79e56635cfe21a2ab763454), [`3fadda7`](https://github.com/LedgerHQ/ledger-live/commit/3fadda73d3131279b8a318cf15a29778f62d15cd), [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1), [`98c994b`](https://github.com/LedgerHQ/ledger-live/commit/98c994bc1f46a03366096531afac2471f07f397b), [`6639142`](https://github.com/LedgerHQ/ledger-live/commit/6639142cc619d0758ba7873dafbc3e32944f250f), [`2cd35c5`](https://github.com/LedgerHQ/ledger-live/commit/2cd35c5e21a9dfe58ca58349280f33266143ca51), [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280), [`307d5c0`](https://github.com/LedgerHQ/ledger-live/commit/307d5c0da2fc42ee1699e6b48073255276456dd6), [`37a49df`](https://github.com/LedgerHQ/ledger-live/commit/37a49df18649912157d8f269c3b4153d54b7817e), [`0ace271`](https://github.com/LedgerHQ/ledger-live/commit/0ace2718ac29bc9926858af41424177ff3363d47), [`ca063c4`](https://github.com/LedgerHQ/ledger-live/commit/ca063c4cfad79f12118c5af5bc0ef323857f90bd), [`2c6e74a`](https://github.com/LedgerHQ/ledger-live/commit/2c6e74a12a542cb47507ec98ae85ace8fa526171), [`e345c82`](https://github.com/LedgerHQ/ledger-live/commit/e345c829b04e28d489b9cf4d8384ed57dbad0321), [`696357f`](https://github.com/LedgerHQ/ledger-live/commit/696357f754751853758d67c88bf34df9302b9b97), [`a2ef1bf`](https://github.com/LedgerHQ/ledger-live/commit/a2ef1bf1a96b8f59795897fcd9dcd0f0e6fd3295), [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0), [`ed89930`](https://github.com/LedgerHQ/ledger-live/commit/ed89930df1e705c535e5c4cccd62033654f5a145), [`0d5c35d`](https://github.com/LedgerHQ/ledger-live/commit/0d5c35d9f29e17c3ad7bcb7632dcaea83d47e7d3), [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083), [`02b383b`](https://github.com/LedgerHQ/ledger-live/commit/02b383b7d11352d121556bb6f0a076c2b960b9eb)]:
  - @shared/feature-flags@0.27.0
  - @features/flow-account-detail-settings@0.1.0
  - @features/flow-contacts-detail@0.2.0
  - @features/flow-contacts@0.15.0
  - @features/flow-pay-contact@0.7.0
  - @ledgerhq/coin-concordium@1.6.0
  - @shared/ui-queued-bottom-sheet@0.7.0
  - @domain/entity-currency-crypto@0.16.0
  - @shared/app-config@0.1.0
  - @shared/env@0.11.0
  - @shared/auth@0.7.0
  - @ledgerhq/coin-bitcoin@1.0.0
  - @features/flow-account-detail@0.1.0
  - @features/flow-pay-card-details@0.8.0
  - @ledgerhq/native-ui@0.69.0
  - @devtools/shell@0.11.0
  - @features/flow-fear-and-greed@0.4.0
  - @features/flow-contacts-introduction@1.5.0
  - @features/flow-contacts-list@0.10.0
  - @features/flow-pay-balance@0.8.0
  - @features/flow-pay-card-assets@0.4.0
  - @features/flow-pay-card-transactions@0.6.0
  - @features/flow-pay-card-widget@0.6.0
  - @features/flow-pay-deposit@0.6.0
  - @features/flow-pay-request@0.9.0
  - @features/platform-contacts@0.11.0
  - @shared/ui-info-state@0.5.0
  - @domain/entity-account-balance@0.2.0
  - @domain/entity-account-data@0.2.0
  - @domain/api-account-data@0.2.0
  - @domain/entity-account@0.1.0
  - @features/flow-contacts-add-contact@0.8.0
  - @features/platform-currencies@0.10.0
  - @features/platform-account-analytics@0.2.0
  - @features/flow-contacts-add-address@0.7.0
  - @ledgerhq/coin-stacks@0.34.0
  - @ledgerhq/ledger-wallet-framework@3.8.0
  - @ledgerhq/types-live@6.128.0
  - @ledgerhq/coin-cosmos@2.0.0
  - @features/flow-contacts-edit-address@0.5.0
  - @domain/entity-market-countervalues@0.4.0
  - @features/platform-market-countervalues@0.3.0
  - @features/flow-contacts-delete-address@0.2.0
  - @features/flow-contacts-delete-contact@0.3.0
  - @features/flow-contacts-edit-contact@0.7.0
  - @ledgerhq/coin-filecoin@2.5.0
  - @features/platform-device-onboarding@0.2.0
  - @devtools/bindings@0.12.0
  - @ledgerhq/coin-casper@3.6.0
  - @ledgerhq/live-dmk-speculos@0.12.0
  - @features/flow-app-availability@0.2.0
  - @ledgerhq/live-dmk-mobile@0.32.0
  - @ledgerhq/live-dmk-shared@0.36.0
  - @ledgerhq/coin-canton@1.5.0
  - @features/flow-large-screen-upsell@2.2.3
  - @features/flow-pay-feature-tour@0.8.1
  - @features/platform-feature-flags@0.9.1
  - @features/platform-feature-flags-firebase@0.1.1
  - @features/flow-app-longer-password@0.1.1
  - @features/flow-app-password-removal@0.1.1
  - @features/flow-app-protection-prompt@0.1.1
  - @features/flow-pay-bank-transfer@0.4.1
  - @features/flow-pay-card-auth@0.10.1
  - @ledgerhq/live-send@0.1.4
  - @domain/api-aggregated-assets@0.6.1
  - @domain/api-currency-token@0.6.5
  - @domain/api-market-countervalues@0.2.1
  - @domain/entity-contact@0.12.1
  - @domain/entity-currency@0.4.7
  - @domain/entity-currency-token@0.5.6
  - @ledgerhq/live-wallet@1.1.7
  - @ledgerhq/wallet-analytics@0.5.2
  - @ledgerhq/wallet-pnl@0.8.1
  - @features/platform-aggregated-assets@0.5.7
  - @features/platform-env@0.4.3
  - @ledgerhq/transaction-observability@0.5.1
  - @shared/api-services@0.10.1
  - @features/flow-pay-card@0.7.1
  - @features/flow-app-unlock@0.1.1
  - @devtools/transport-panel@0.7.0
  - @domain/entity-account-name@0.2.3
  - @domain/entity-starred-account@0.0.2
  - @ledgerhq/coin-multiversx@1.4.1
  - @ledgerhq/live-signer-evm@0.24.2
  - @ledgerhq/device-core@0.11.20
  - @ledgerhq/live-signer-tron@0.2.2
  - @features/flow-analytics-consent@0.2.10
  - @features/platform-content-ab-tests@0.2.1
  - @domain/api-card-management@0.8.2
  - @domain/api-currency-fiat@0.4.8
  - @domain/api-market-index-altcoin-season@0.4.2
  - @domain/api-market-index-fear-and-greed@0.4.2
  - @domain/api-push-devices@0.2.9
  - @features/platform-card@0.8.1

## 4.25.0-next.2

### Minor Changes

- [#23672](https://github.com/LedgerHQ/ledger-live/pull/23672) [`fe74104`](https://github.com/LedgerHQ/ledger-live/commit/fe74104174a41357be9cb911d9b762e4360cbf46) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): check the stake minimum before a validator is picked

  The mobile delegation flow asks for the amount before the validator, so the recipient is still empty when the amount is validated. The minimum-delegation check was skipped in that case, which let an amount below 1 SOL through to the summary. The summary now also shows its validation error in the alert colour.

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-send@0.1.4-next.2

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
