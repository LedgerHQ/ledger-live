# ledger-live-desktop

## 4.33.0

### Minor Changes

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position dialog a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#25191](https://github.com/LedgerHQ/ledger-live/pull/25191) [`87e91f7`](https://github.com/LedgerHQ/ledger-live/commit/87e91f71652f82df9b3e6a71ed0139b2ee54f82e) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a Solana delegation of the account page in the stake position dialog from its View details action, behind the `accountPage` parameter of the `ptxEarnSolStaking` feature flag. The Solana account page entries that start a delegation (header action, empty state, delegate banner, Stake button) open Earn while `ptxEarnSolStaking` is enabled

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Show the SOL stake position dialog from the Earn backend data layer, sign its exit through the device intent executor, and let Earn fall back to its own menu when the position cannot be shown

- [#26051](https://github.com/LedgerHQ/ledger-live/pull/26051) [`a4d788a`](https://github.com/LedgerHQ/ledger-live/commit/a4d788a928877c43dd99ca9533b79928487342de) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the SOL stake position content: its details, then its full deactivation or withdrawal signed on the device. The feature is behind the `ptxEarnSolStaking` feature flag

- [#25000](https://github.com/LedgerHQ/ledger-live/pull/25000) [`1bfa333`](https://github.com/LedgerHQ/ledger-live/commit/1bfa333e63d478f253a6f2618a7784bf57824962) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Configure the Earn service of the app and host the stake position dialog that the Wallet API stake position request opens

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position from the Earn dashboard in one dialog: its details, then its full deactivation or withdrawal signed on the device. The feature is behind the `ptxEarnSolStaking` feature flag

- [#26256](https://github.com/LedgerHQ/ledger-live/pull/26256) [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

- [#26384](https://github.com/LedgerHQ/ledger-live/pull/26384) [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the addAccountDeviceIntent flag, with a currency list, and send addAccountDeviceIntent in analytics

- [#26415](https://github.com/LedgerHQ/ledger-live/pull/26415) [`ed26faf`](https://github.com/LedgerHQ/ledger-live/commit/ed26faf1b510a9299341aa056bc34c9ab5331ae3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add account: explain server, network, unsupported derivation and unsupported asset scan errors, and hide the empty found count before the first account

- [#26448](https://github.com/LedgerHQ/ledger-live/pull/26448) [`3f854c3`](https://github.com/LedgerHQ/ledger-live/commit/3f854c33fa16d4b83ecef0b791681cd78f19c3a5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Track the new Add Account scan and send addAccountFlow on the new and legacy Add Account events

- [#26170](https://github.com/LedgerHQ/ledger-live/pull/26170) [`c239eb4`](https://github.com/LedgerHQ/ledger-live/commit/c239eb4395e82accab4a32b1d9a4095eb354f407) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add a Borrow CTA on eligible collateral and borrowed-token asset pages on desktop, gated by the borrowMarkets flag, and open the Borrow deposit flow from it or from ledgerlive://borrow?intent=deposit

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26222](https://github.com/LedgerHQ/ledger-live/pull/26222) [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the genuine check screen and its error dialogs to the desktop device onboarding funnel, sharing its props mapping with mobile

- [#26217](https://github.com/LedgerHQ/ledger-live/pull/26217) [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the Ledger Sync offer screen and its skip confirmation dialog to the desktop device onboarding funnel

- [#26260](https://github.com/LedgerHQ/ledger-live/pull/26260) [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the synchronizing and success phases to the Ledger Sync screen of the desktop device onboarding funnel

- [#26167](https://github.com/LedgerHQ/ledger-live/pull/26167) [`ada3310`](https://github.com/LedgerHQ/ledger-live/commit/ada331017e29dcf42be8401ab62e0d0b3e9a96ea) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Gather the saved settings upgrades and add the sections that compose and split the saved settings

- [#26178](https://github.com/LedgerHQ/ledger-live/pull/26178) [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Security settings values (hide balance, MEV protection, auto-lock) out of the apps into their own package

- [#26249](https://github.com/LedgerHQ/ledger-live/pull/26249) [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Privacy settings values (app performance, personalized experience, bug reports and the analytics consent) out of the apps into their own package, and share the "is tracking on" rule between both apps

- [#26387](https://github.com/LedgerHQ/ledger-live/pull/26387) [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Currency settings value out of the apps into its own package

- [#25902](https://github.com/LedgerHQ/ledger-live/pull/25902) [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the reconnection loop and the OS update with apps restore logic of the desktop device onboarding funnel

- [#26109](https://github.com/LedgerHQ/ledger-live/pull/26109) [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the desktop device onboarding funnel exits, seeded completion, Ledger Sync offer eligibility and Ledger Sync activation run, as hooks without views, and export `exitOutcome` from the flow package web entry

- [#26201](https://github.com/LedgerHQ/ledger-live/pull/26201) [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup screen of the device onboarding, shared ViewModels, and a preview of it in the Device onboarding QA tool

- [#26362](https://github.com/LedgerHQ/ledger-live/pull/26362) [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup info card and its dialogs to the device onboarding

- [#26420](https://github.com/LedgerHQ/ledger-live/pull/26420) [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Run the genuine check inside the web device onboarding Setup screen, with its error and not genuine dialogs

- [#26195](https://github.com/LedgerHQ/ledger-live/pull/26195) [`1549205`](https://github.com/LedgerHQ/ledger-live/commit/15492051fec721b46d785db1453da383b0482f00) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add releaseNotes feature flag, disabled by default, to show the hardcoded release notes after an update

- [#26291](https://github.com/LedgerHQ/ledger-live/pull/26291) [`3948afb`](https://github.com/LedgerHQ/ledger-live/commit/3948afb9d7469745dad243b358ba15c7e3c6983e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add an onboarding firmware recovery route so a device in bootloader or OSU mode resumes its update before onboarding completes. With `ldmkOsUpdates` on, the OS update recovery handles Stax, Flex and Nano Gen5 instead, and Nano S Plus and Nano X keep the route

- [#26405](https://github.com/LedgerHQ/ledger-live/pull/26405) [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the web karaoke: phrases show one by one by themselves, with the glow. The web `UnseededIntroScreen` (same name as mobile) shows the intro karaoke in the Desktop device onboarding QA preview.

- [#26373](https://github.com/LedgerHQ/ledger-live/pull/26373) [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the glow behind the Desktop Setup screen of the device onboarding, and behind the Ledger Sync offer when `showGlow` is set (unseeded device)

- [#26157](https://github.com/LedgerHQ/ledger-live/pull/26157) [`bbb5e01`](https://github.com/LedgerHQ/ledger-live/commit/bbb5e01a58b47cabdaf18bf18b15b5ae18a90f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Redesign the DevTools web shell as a Ledger Wallet V4 list with search, category tabs and a layer tag on each tool

- [#26158](https://github.com/LedgerHQ/ledger-live/pull/26158) [`11fc633`](https://github.com/LedgerHQ/ledger-live/commit/11fc633439186c403f5d0c7478b3295b92de6e12) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a List and Grid layout toggle to the DevTools web shell, kept for the app session

- [#26159](https://github.com/LedgerHQ/ledger-live/pull/26159) [`def9d28`](https://github.com/LedgerHQ/ledger-live/commit/def9d28d4ac679c6176f69bbf636c780c5a1945e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Recent tab to the DevTools web shell and open on it instead of on the tool left open

- [#26160](https://github.com/LedgerHQ/ledger-live/pull/26160) [`54e5e8c`](https://github.com/LedgerHQ/ledger-live/commit/54e5e8c8ffee7c521c7ac239972f91a97381057f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Hide the DevTools list header and back button in the DevTools window and share the app fonts with it

- [#26161](https://github.com/LedgerHQ/ledger-live/pull/26161) [`9fb58f3`](https://github.com/LedgerHQ/ledger-live/commit/9fb58f38929722dcd79c2b7cfb7b73e25983e421) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open DevTools inside the Settings Debug section from the Devtools row and its tool shortcuts, and go back to where it was opened from

- [#26183](https://github.com/LedgerHQ/ledger-live/pull/26183) [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Asset management settings values (token toggles, hidden tokens, crypto assets settings, memo warning skip) out of the apps into their own package

- [#26253](https://github.com/LedgerHQ/ledger-live/pull/26253) [`3f6f701`](https://github.com/LedgerHQ/ledger-live/commit/3f6f7019ce4688924e7f158e3a5787dbec8ff28c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the "Contacts" profile menu entry point to "Ledger Address Book"

- [#26210](https://github.com/LedgerHQ/ledger-live/pull/26210) [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 32px bottom padding to debug tool pages and DevTools on desktop

- [#26333](https://github.com/LedgerHQ/ledger-live/pull/26333) [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Speed up the OS update check in the device onboarding by resolving the update path instead of fetching the full device metadata

- [#26322](https://github.com/LedgerHQ/ledger-live/pull/26322) [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Theme settings values out of the apps into their own package

- [#26340](https://github.com/LedgerHQ/ledger-live/pull/26340) [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Language and Region settings values out of the apps into their own package

- [#26366](https://github.com/LedgerHQ/ledger-live/pull/26366) [`82bf5f8`](https://github.com/LedgerHQ/ledger-live/commit/82bf5f8e690e8d8febe9686f851d1e246b35f84b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the Fear and Greed gauge dot not matching the value on desktop

- [#26375](https://github.com/LedgerHQ/ledger-live/pull/26375) [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a 0.00 balance in the account detail header for testnet accounts without countervalue

- [#26417](https://github.com/LedgerHQ/ledger-live/pull/26417) [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Raise the visibility of the device onboarding Setup stepper and info cards

- [#26389](https://github.com/LedgerHQ/ledger-live/pull/26389) [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the swap console A/B test feature flag and keep the swap console on the right of the Asset page

- [#26396](https://github.com/LedgerHQ/ledger-live/pull/26396) [`bc0ed65`](https://github.com/LedgerHQ/ledger-live/commit/bc0ed657e85675e88e09188001ebd88b9e76bad0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add assetWithFunds property to the Asset page event

- [#26411](https://github.com/LedgerHQ/ledger-live/pull/26411) [`2552145`](https://github.com/LedgerHQ/ledger-live/commit/2552145937c3d9ce7280accad37e07fd62fb7b04) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow portfolio on portfolio asset entry points and explore_all on desktop stocks empty state

- [#26438](https://github.com/LedgerHQ/ledger-live/pull/26438) [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow market banner or asset section and a category property on portfolio entry points

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Follow a pending operation to its confirmed version in the operation details, and show the user's own operation before its fees

- [#25346](https://github.com/LedgerHQ/ledger-live/pull/25346) [`f797fb9`](https://github.com/LedgerHQ/ledger-live/commit/f797fb98b77f912711bf916ac25607584fae09f9) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Rename the Borrow entry point and services tile labels to "Crypto Loan"

- [#25928](https://github.com/LedgerHQ/ledger-live/pull/25928) [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Locked, Device Busy and Disconnected screens for Connect App errors that showed the generic error screen, and track the error that reported a disconnection

- [#25912](https://github.com/LedgerHQ/ledger-live/pull/25912) [`6760876`](https://github.com/LedgerHQ/ledger-live/commit/6760876e8f19b5c5d50c2c280e8091d1bdac009f) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Stop reporting a swap as cancelled when the drawer is closed while its signed transaction is being broadcast

- [#26072](https://github.com/LedgerHQ/ledger-live/pull/26072) [`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a) Thanks [@amaslakov](https://github.com/amaslakov)! - Tell Celo users why the Celo app rejects a transaction instead of always asking to enable blind signing

- [#26371](https://github.com/LedgerHQ/ledger-live/pull/26371) [`c94090b`](https://github.com/LedgerHQ/ledger-live/commit/c94090bf8c1971953901d9e234024280cefc4047) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show filled wallet and compass icons for the active Accounts and Discover sidebar items

- [#26243](https://github.com/LedgerHQ/ledger-live/pull/26243) [`e290840`](https://github.com/LedgerHQ/ledger-live/commit/e290840b81a1552b48901f4287d9dc5732b7650d) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the views of the desktop connect screen: discovering with its device list, connecting and connected

- [#26206](https://github.com/LedgerHQ/ledger-live/pull/26206) [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS update banners to desktop

- [#26323](https://github.com/LedgerHQ/ledger-live/pull/26323) [`c2e572b`](https://github.com/LedgerHQ/ledger-live/commit/c2e572b39af107f7d793bcb97f2b4eefa8b9a039) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Align the Discover page with the Wallet 4.0 layout and Lumen design system

- [#26368](https://github.com/LedgerHQ/ledger-live/pull/26368) [`c8ddefc`](https://github.com/LedgerHQ/ledger-live/commit/c8ddefcc50fa48aa45f3ed0f549b09021b5e6ae1) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Bump Lumen UI packages and keep the full recipient text in the mobile Send recipient card

- [#26241](https://github.com/LedgerHQ/ledger-live/pull/26241) [`a92658a`](https://github.com/LedgerHQ/ledger-live/commit/a92658ae882664e8ab19d1dba563c1f6ce9b2e9b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Extract the desktop connection error UI from the Device Intent Executor into DeviceConnection

- [#25946](https://github.com/LedgerHQ/ledger-live/pull/25946) [`b6910c8`](https://github.com/LedgerHQ/ledger-live/commit/b6910c86436199cb4896532f96a58bcb37d4dea0) Thanks [@ishaba](https://github.com/ishaba)! - Show a spinner on the desktop Send network fees while the Tronify eligibility check is pending, and keep the row closed when it is blocked

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26317](https://github.com/LedgerHQ/ledger-live/pull/26317) [`213d990`](https://github.com/LedgerHQ/ledger-live/commit/213d990f66262cf9c54b9270a9c5478d6958cccb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Use the Home background on Accounts, Transaction history, Settings, Asset and Account pages

- [#26348](https://github.com/LedgerHQ/ledger-live/pull/26348) [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Perps entry points to the global search and to the asset page behind the entryPointsServices flag

- [#25846](https://github.com/LedgerHQ/ledger-live/pull/25846) [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Track device flow errors after the app is ready with `deviceflow_intent_failed` and `deviceflow_intent_aborted`, and add the error to the Unknown Intent Error and Invalid State page events

- [#26282](https://github.com/LedgerHQ/ledger-live/pull/26282) [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the InfoState debug tool into the Debug settings package for desktop and mobile

- [#26461](https://github.com/LedgerHQ/ledger-live/pull/26461) [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Keep the Bitcoin receive address unused when two syncs of the same account overlap

- [#26174](https://github.com/LedgerHQ/ledger-live/pull/26174) [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): Describe the live-app manifest dapp per chain family: evm keeps chainID, solana networks use a cluster

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26293](https://github.com/LedgerHQ/ledger-live/pull/26293) [`5ef80db`](https://github.com/LedgerHQ/ledger-live/commit/5ef80db814fb8e21d5618c513ac25736e5945572) Thanks [@Justkant](https://github.com/Justkant)! - Select dApp injected provider script from `manifest.dapp.provider` on Desktop and Mobile

- [#25929](https://github.com/LedgerHQ/ledger-live/pull/25929) [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4) Thanks [@henri-ly](https://github.com/henri-ly)! - Send `tx_settlement` observability logs to Datadog from Ledger Wallet Desktop

- [#26064](https://github.com/LedgerHQ/ledger-live/pull/26064) [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(tracking): track late operations found by an account sync

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26402](https://github.com/LedgerHQ/ledger-live/pull/26402) [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Replace the desktop toast overlay with the Lumen Toaster, add a Toasts DevTools tool and remove the unused ToastProvider

- [#26259](https://github.com/LedgerHQ/ledger-live/pull/26259) [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79) Thanks [@semeano](https://github.com/semeano)! - Fix Alpen mainnet explorer URL

- [#26245](https://github.com/LedgerHQ/ledger-live/pull/26245) [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a Connect new device tool to the desktop Debug section that mounts the connect screen

- [#26290](https://github.com/LedgerHQ/ledger-live/pull/26290) [`74b5476`](https://github.com/LedgerHQ/ledger-live/commit/74b54769056535eb1ff902e11c9888194d47a0ac) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the Braze content cards debug tool as a global dialog and split it into MVVM components

- [#26214](https://github.com/LedgerHQ/ledger-live/pull/26214) [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Open the swap details from See details before the provider-sent transaction (1inch Fusion) is synced

- [#26455](https://github.com/LedgerHQ/ledger-live/pull/26455) [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Select the dApp account from the manifest network currencies for any chain family, ignore an initial account that no manifest network supports, and cover the Desktop and Mobile account gates with a Solana manifest

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

- [#25967](https://github.com/LedgerHQ/ledger-live/pull/25967) [`6578bc1`](https://github.com/LedgerHQ/ledger-live/commit/6578bc124775daaf0bca385ba41aa5505f8c88b0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Persist the Agent Intent identity in app.json, encrypted with the password lock, and keep it out of the DevTools relay and Redux DevTools

- [#26508](https://github.com/LedgerHQ/ledger-live/pull/26508) [`6f9627a`](https://github.com/LedgerHQ/ledger-live/commit/6f9627a29597728b055461884d667498e48e798a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Update the Hidden assets help text in Settings > Asset management to describe the "Hide from portfolio" option

- [#26264](https://github.com/LedgerHQ/ledger-live/pull/26264) [`0334bef`](https://github.com/LedgerHQ/ledger-live/commit/0334befa2fd1452cce1bb206f18fc5e3aba943ed) Thanks [@benruseau](https://github.com/benruseau)! - Use the new OS update flow in the early security check of a device that is not onboarded, when ldmkOsUpdates is on

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Open the native operation details from a live app with custom.openOperationDetails

- [#26153](https://github.com/LedgerHQ/ledger-live/pull/26153) [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c) Thanks [@qperrot](https://github.com/qperrot)! - Emit a settlement event when a sync confirms, fails or expires a pending operation, gated on the coinObservability flag

- [#26163](https://github.com/LedgerHQ/ledger-live/pull/26163) [`637e3b4`](https://github.com/LedgerHQ/ledger-live/commit/637e3b43e05804f4645e20fbed91eb67bdf11d41) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Remove the old XRP add token and manage token modals, their unused strings and leftover XRP test mocks

- [#26271](https://github.com/LedgerHQ/ledger-live/pull/26271) [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Simplify the DevTools tool rows: kind tags per family, info hint on hover, lighter header and a themed DevTools window

- [#26050](https://github.com/LedgerHQ/ledger-live/pull/26050) [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop asking users to enable blind signing when the Ethereum app rejects transaction data with blind signing already on, when signing through DmkSignerEth

- [#25951](https://github.com/LedgerHQ/ledger-live/pull/25951) [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47) Thanks [@qperrot](https://github.com/qperrot)! - Keep each Live App's storage under its own key so store IDs can no longer collide; Recover's saved state carries over, other Live Apps start with empty storage

- [#26410](https://github.com/LedgerHQ/ledger-live/pull/26410) [`95e40f5`](https://github.com/LedgerHQ/ledger-live/commit/95e40f55b8092e132530c04cf4596be89484c7fe) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.75.0

  - Updated `@typescript-eslint/parser` to `8.75.0`

- [#26480](https://github.com/LedgerHQ/ledger-live/pull/26480) [`be2efc9`](https://github.com/LedgerHQ/ledger-live/commit/be2efc90e8e083a38499772d7853e7ce0f94b45d) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.9`
  - Updated `@rsdoctor/core` to `2.0.4`
  - Updated `@rslib/core` to `1.1.1`
  - Updated `@rspack/cli` to `2.3.7`
  - Updated `@rspack/core` to `2.3.7`
  - Updated `@rspack/plugin-react-refresh` to `2.0.4`

- [#26481](https://github.com/LedgerHQ/ledger-live/pull/26481) [`d8ecca5`](https://github.com/LedgerHQ/ledger-live/commit/d8ecca537b5980f53c6c3b1999d00c897efc7dcc) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency electron to v45.6.2

  - Updated `electron` to `45.6.2`

- [#26478](https://github.com/LedgerHQ/ledger-live/pull/26478) [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Restore the tx payload and the clear text error values in the broadcast log events sent to Datadog

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26070](https://github.com/LedgerHQ/ledger-live/pull/26070) [`2c3be7c`](https://github.com/LedgerHQ/ledger-live/commit/2c3be7cf33e48b19a6ec50d93e12f6ae734e4e07) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix the swap transaction status dialog showing twice while its coin family loads

- [#26056](https://github.com/LedgerHQ/ledger-live/pull/26056) [`0d151d2`](https://github.com/LedgerHQ/ledger-live/commit/0d151d232a9d26f72be95ef851b58549a1e36c6b) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26238](https://github.com/LedgerHQ/ledger-live/pull/26238) [`431a70b`](https://github.com/LedgerHQ/ledger-live/commit/431a70bceed6a09a237f8cead9f3a4272ea44cee) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the published desktop device session when an older session disconnects late

- [#26377](https://github.com/LedgerHQ/ledger-live/pull/26377) [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Key Cardano UTXOs by their on-chain output index and rebuild stored UTXOs once, so a failed transaction's collateral return no longer leaves a phantom balance

- [#26235](https://github.com/LedgerHQ/ledger-live/pull/26235) [`02a3aba`](https://github.com/LedgerHQ/ledger-live/commit/02a3aba0914d2ce98f2506b1f6ac4fa38968618d) Thanks [@benruseau](https://github.com/benruseau)! - Recover a device stuck in bootloader or OSU mode with the new OS update flow on Desktop

- [#26244](https://github.com/LedgerHQ/ledger-live/pull/26244) [`a7f218c`](https://github.com/LedgerHQ/ledger-live/commit/a7f218c601e6d56157ea58aa8f59d4dcff223206) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the ConnectNewDevice component: it auto-connects to a plugged USB device and shows its errors in a dialog

- [#26446](https://github.com/LedgerHQ/ledger-live/pull/26446) [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Add an error.group attribute to broadcast failure logs to group them

- [#19509](https://github.com/LedgerHQ/ledger-live/pull/19509) [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d) Thanks [@Justkant](https://github.com/Justkant)! - Split wallet-api `useDappLogic` into granular logic/handlers/react modules mirroring the react.ts/logic.ts split. Internal refactor with no behavior change: the dApp EIP-1193 business logic moves to `wallet-api/logic/dapp`, the JSON-RPC method handlers to `wallet-api/handlers/dapp`, and the hooks (`useDappLogic`, `useDappAccountLogic`, `useDappCurrentAccount`) to `wallet-api/react`. Consumers updated to the new direct module imports.

- [#15563](https://github.com/LedgerHQ/ledger-live/pull/15563) [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8) Thanks [@Justkant](https://github.com/Justkant)! - Split monolithic wallet-api `react.ts` and `logic.ts` into granular per-handler/per-hook modules with ref-based handler registration. Internal refactor with no behavior change; consumers updated to direct module imports.

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

### Patch Changes

- Updated dependencies [[`7634f5c`](https://github.com/LedgerHQ/ledger-live/commit/7634f5cc4fd11c2de16baf063278884d18623867), [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd), [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00), [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049), [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88), [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76), [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`0138b50`](https://github.com/LedgerHQ/ledger-live/commit/0138b509eee72a56168702745c756e7bd25f4fc6), [`0c1e074`](https://github.com/LedgerHQ/ledger-live/commit/0c1e074a80478b571361d4369e592a0c41e80fb1), [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07), [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8), [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0), [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252), [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc), [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a), [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8), [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981), [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0), [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a), [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7), [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518), [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e), [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692), [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a), [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5), [`bbb5e01`](https://github.com/LedgerHQ/ledger-live/commit/bbb5e01a58b47cabdaf18bf18b15b5ae18a90f49), [`11fc633`](https://github.com/LedgerHQ/ledger-live/commit/11fc633439186c403f5d0c7478b3295b92de6e12), [`def9d28`](https://github.com/LedgerHQ/ledger-live/commit/def9d28d4ac679c6176f69bbf636c780c5a1945e), [`54e5e8c`](https://github.com/LedgerHQ/ledger-live/commit/54e5e8c8ffee7c521c7ac239972f91a97381057f), [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13), [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b), [`29ad347`](https://github.com/LedgerHQ/ledger-live/commit/29ad34769bc2ccd25b1f27ec14e686d6a46a2ac8), [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08), [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e), [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d), [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4), [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`6a5ffd6`](https://github.com/LedgerHQ/ledger-live/commit/6a5ffd6b6ad31c08943f82d2361767bb7a1fe863), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a), [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`cab360c`](https://github.com/LedgerHQ/ledger-live/commit/cab360c41bb305d2ee8daa8e9c007a845d0a7caf), [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf), [`584659d`](https://github.com/LedgerHQ/ledger-live/commit/584659dfddc66833dfc44539d3c6db53a0977ad0), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3), [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2), [`af4941e`](https://github.com/LedgerHQ/ledger-live/commit/af4941e7b7ccfcee7f026b893541562d8561fe74), [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558), [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122), [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06), [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548), [`e78e6c9`](https://github.com/LedgerHQ/ledger-live/commit/e78e6c99d8f0ff873f35aabc0feb24d0274b1d3b), [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`b417b77`](https://github.com/LedgerHQ/ledger-live/commit/b417b77a435fdc513a0d09599e8a79e38e84fbb0), [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885), [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b), [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0), [`d5a11d0`](https://github.com/LedgerHQ/ledger-live/commit/d5a11d0e4283870852433d59e0629c864a90ce27), [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798), [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871), [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11), [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5), [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18), [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051), [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4), [`6578bc1`](https://github.com/LedgerHQ/ledger-live/commit/6578bc124775daaf0bca385ba41aa5505f8c88b0), [`0fec709`](https://github.com/LedgerHQ/ledger-live/commit/0fec7099cfe0ebafe8b2eead37d522557d208d86), [`49ad86b`](https://github.com/LedgerHQ/ledger-live/commit/49ad86b26a6373f3e88210552fc7a343bffd9ab1), [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268), [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e), [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337), [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47), [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6), [`807a0c2`](https://github.com/LedgerHQ/ledger-live/commit/807a0c2cd8fe82163a85a7fcc607f43a22943382), [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`ee50de5`](https://github.com/LedgerHQ/ledger-live/commit/ee50de5b194fae68ac9633b34fbbf3872191f3a2), [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f), [`431a70b`](https://github.com/LedgerHQ/ledger-live/commit/431a70bceed6a09a237f8cead9f3a4272ea44cee), [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0), [`3848e8b`](https://github.com/LedgerHQ/ledger-live/commit/3848e8b05f86219fe975f78b8391649597a15d6e), [`02a3aba`](https://github.com/LedgerHQ/ledger-live/commit/02a3aba0914d2ce98f2506b1f6ac4fa38968618d), [`21b2e6a`](https://github.com/LedgerHQ/ledger-live/commit/21b2e6ac3cc5f9048d397ba5e9d9cbfaf807896a), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`121d0ea`](https://github.com/LedgerHQ/ledger-live/commit/121d0ea6aac7b6d0a660afa956bf4e40a1cf4c62), [`2ea727d`](https://github.com/LedgerHQ/ledger-live/commit/2ea727df7036e2f4d80b5e9f9671fea089ff608b), [`771ff95`](https://github.com/LedgerHQ/ledger-live/commit/771ff95b55ae6cca799e9981fa2ff556a948e910), [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6), [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d), [`d4f44be`](https://github.com/LedgerHQ/ledger-live/commit/d4f44be7a4e85c807124fc94d58bf2636c89e0b2), [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8), [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931), [`8603344`](https://github.com/LedgerHQ/ledger-live/commit/8603344a06c0c893be5da85aaeb9db4e4932c6d1)]:
  - @ledgerhq/live-common@39.1.0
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
  - @devtools/shell@0.18.0
  - @domain/entity-settings-asset-management@0.2.0
  - @features/platform-settings-theme@0.2.0
  - @features/platform-settings-language@0.2.0
  - @features/flow-account-detail-hero@0.8.0
  - @features/platform-aggregated-assets@0.9.0
  - @devtools/bindings@0.20.0
  - @domain/entity-account@0.7.0
  - @domain/entity-agent-intent-identity@0.2.0
  - @features/platform-wallet-api-operation-details@0.2.0
  - @ledgerhq/live-dmk-shared@0.44.0
  - @ledgerhq/coin-bitcoin@1.6.0
  - @ledgerhq/wallet-btc@2.1.0
  - @features/platform-device-intent@5.7.0
  - @shared/api-services@0.16.0
  - @features/flow-device-os-update@0.6.0
  - @features/platform-intent-wallet-sync@0.5.0
  - @features/flow-perps-asset-entry-points@0.2.0
  - @shared/cloud-sync@0.5.0
  - @features/platform-wallet-sync@0.2.0
  - @ledgerhq/transaction-observability@0.10.0
  - @features/platform-device-onboarding-analytics@0.4.0
  - @domain/entity-currency-crypto@0.23.0
  - @ledgerhq/coin-stacks@0.39.0
  - @ledgerhq/coin-filecoin@3.3.0
  - @ledgerhq/coin-cardano@4.1.0
  - @ledgerhq/coin-concordium@3.1.0
  - @devtools/wire@0.6.0
  - @features/flow-pay-card-assets@0.10.0
  - @ledgerhq/live-dmk-desktop@0.30.0
  - @features/platform-coin-observability@0.5.0
  - @ledgerhq/live-signer-evm@0.26.0
  - @domain/entity-account-name@0.7.0
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-gate@0.3.0
  - @features/flow-receive@0.6.0
  - @features/platform-account-source-coin-module@0.7.0
  - @domain/entity-account-receive@0.3.0
  - @domain/api-account-data@0.9.0
  - @ledgerhq/coin-zcash@1.5.0
  - @ledgerhq/ledger-wallet-framework@4.1.0
  - @ledgerhq/asset-detail@0.14.1
  - @ledgerhq/live-send@0.2.5
  - @features/flow-account-analytics@0.4.1
  - @ledgerhq/asset-aggregation@0.20.3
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
  - @domain/entity-account-alias@0.3.3
  - @domain/entity-account-balance@0.5.1
  - @domain/entity-account-balance-history@0.4.2
  - @domain/entity-account-data@0.7.2
  - @domain/entity-account-operation@0.5.1
  - @domain/entity-account-staking@0.2.1
  - @ledgerhq/live-wallet@1.4.2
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
  - @domain/api-market-index-altcoin-season@0.5.3
  - @domain/api-market-index-fear-and-greed@0.5.3
  - @domain/api-market-index-global@0.2.2
  - @domain/api-market-trending-categories@0.2.2
  - @domain/api-push-devices@0.3.4
  - @features/platform-card@0.10.4
  - @domain/entity-currency@0.5.4
  - @domain/entity-currency-token@0.6.3
  - @domain/entity-market-countervalues@0.6.3
  - @domain/entity-network@0.2.2
  - @features/flow-account-detail-notices@0.3.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-assets-table@0.5.1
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
  - @features/flow-settings-privacy@0.3.1
  - @features/flow-settings-security@0.3.1
  - @features/platform-account-add@0.2.1
  - @features/platform-intent-complete-accounts@0.2.1
  - @features/flow-app-availability@0.4.3
  - @domain/entity-aggregated-asset@0.5.1

## 4.33.0-next.0

### Minor Changes

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position dialog a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#25191](https://github.com/LedgerHQ/ledger-live/pull/25191) [`87e91f7`](https://github.com/LedgerHQ/ledger-live/commit/87e91f71652f82df9b3e6a71ed0139b2ee54f82e) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a Solana delegation of the account page in the stake position dialog from its View details action, behind the `accountPage` parameter of the `ptxEarnSolStaking` feature flag. The Solana account page entries that start a delegation (header action, empty state, delegate banner, Stake button) open Earn while `ptxEarnSolStaking` is enabled

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Show the SOL stake position dialog from the Earn backend data layer, sign its exit through the device intent executor, and let Earn fall back to its own menu when the position cannot be shown

- [#26051](https://github.com/LedgerHQ/ledger-live/pull/26051) [`a4d788a`](https://github.com/LedgerHQ/ledger-live/commit/a4d788a928877c43dd99ca9533b79928487342de) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the SOL stake position content: its details, then its full deactivation or withdrawal signed on the device. The feature is behind the `ptxEarnSolStaking` feature flag

- [#25000](https://github.com/LedgerHQ/ledger-live/pull/25000) [`1bfa333`](https://github.com/LedgerHQ/ledger-live/commit/1bfa333e63d478f253a6f2618a7784bf57824962) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Configure the Earn service of the app and host the stake position dialog that the Wallet API stake position request opens

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position from the Earn dashboard in one dialog: its details, then its full deactivation or withdrawal signed on the device. The feature is behind the `ptxEarnSolStaking` feature flag

- [#26256](https://github.com/LedgerHQ/ledger-live/pull/26256) [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

- [#26384](https://github.com/LedgerHQ/ledger-live/pull/26384) [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the addAccountDeviceIntent flag, with a currency list, and send addAccountDeviceIntent in analytics

- [#26415](https://github.com/LedgerHQ/ledger-live/pull/26415) [`ed26faf`](https://github.com/LedgerHQ/ledger-live/commit/ed26faf1b510a9299341aa056bc34c9ab5331ae3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add account: explain server, network, unsupported derivation and unsupported asset scan errors, and hide the empty found count before the first account

- [#26448](https://github.com/LedgerHQ/ledger-live/pull/26448) [`3f854c3`](https://github.com/LedgerHQ/ledger-live/commit/3f854c33fa16d4b83ecef0b791681cd78f19c3a5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Track the new Add Account scan and send addAccountFlow on the new and legacy Add Account events

- [#26170](https://github.com/LedgerHQ/ledger-live/pull/26170) [`c239eb4`](https://github.com/LedgerHQ/ledger-live/commit/c239eb4395e82accab4a32b1d9a4095eb354f407) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add a Borrow CTA on eligible collateral and borrowed-token asset pages on desktop, gated by the borrowMarkets flag, and open the Borrow deposit flow from it or from ledgerlive://borrow?intent=deposit

- [#26020](https://github.com/LedgerHQ/ledger-live/pull/26020) [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Run the desktop device onboarding QA screen and devtool on the platform run hook, with a desktop adapter that hands the OS update over to the update drawer. The run hook now restarts the machine when another Ledger connects, and the handover reconnects when no update can be shown and the session is lost

- [#26266](https://github.com/LedgerHQ/ledger-live/pull/26266) [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07) Thanks [@sarneijim](https://github.com/sarneijim)! - Show the unlock, power-on and reconnect sheets in the Desktop device onboarding funnel when the device is locked, unseeded or disconnected mid-check, and connect a paired device by its id

- [#26222](https://github.com/LedgerHQ/ledger-live/pull/26222) [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the genuine check screen and its error dialogs to the desktop device onboarding funnel, sharing its props mapping with mobile

- [#26217](https://github.com/LedgerHQ/ledger-live/pull/26217) [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the Ledger Sync offer screen and its skip confirmation dialog to the desktop device onboarding funnel

- [#26260](https://github.com/LedgerHQ/ledger-live/pull/26260) [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the synchronizing and success phases to the Ledger Sync screen of the desktop device onboarding funnel

- [#26167](https://github.com/LedgerHQ/ledger-live/pull/26167) [`ada3310`](https://github.com/LedgerHQ/ledger-live/commit/ada331017e29dcf42be8401ab62e0d0b3e9a96ea) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Gather the saved settings upgrades and add the sections that compose and split the saved settings

- [#26178](https://github.com/LedgerHQ/ledger-live/pull/26178) [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Security settings values (hide balance, MEV protection, auto-lock) out of the apps into their own package

- [#26249](https://github.com/LedgerHQ/ledger-live/pull/26249) [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Privacy settings values (app performance, personalized experience, bug reports and the analytics consent) out of the apps into their own package, and share the "is tracking on" rule between both apps

- [#26387](https://github.com/LedgerHQ/ledger-live/pull/26387) [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Currency settings value out of the apps into its own package

- [#25902](https://github.com/LedgerHQ/ledger-live/pull/25902) [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0) Thanks [@sarneijim](https://github.com/sarneijim)! - Add the reconnection loop and the OS update with apps restore logic of the desktop device onboarding funnel

- [#26109](https://github.com/LedgerHQ/ledger-live/pull/26109) [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add the desktop device onboarding funnel exits, seeded completion, Ledger Sync offer eligibility and Ledger Sync activation run, as hooks without views, and export `exitOutcome` from the flow package web entry

- [#26201](https://github.com/LedgerHQ/ledger-live/pull/26201) [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup screen of the device onboarding, shared ViewModels, and a preview of it in the Device onboarding QA tool

- [#26362](https://github.com/LedgerHQ/ledger-live/pull/26362) [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Add the web Setup info card and its dialogs to the device onboarding

- [#26420](https://github.com/LedgerHQ/ledger-live/pull/26420) [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Run the genuine check inside the web device onboarding Setup screen, with its error and not genuine dialogs

- [#26195](https://github.com/LedgerHQ/ledger-live/pull/26195) [`1549205`](https://github.com/LedgerHQ/ledger-live/commit/15492051fec721b46d785db1453da383b0482f00) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add releaseNotes feature flag, disabled by default, to show the hardcoded release notes after an update

- [#26291](https://github.com/LedgerHQ/ledger-live/pull/26291) [`3948afb`](https://github.com/LedgerHQ/ledger-live/commit/3948afb9d7469745dad243b358ba15c7e3c6983e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add an onboarding firmware recovery route so a device in bootloader or OSU mode resumes its update before onboarding completes. With `ldmkOsUpdates` on, the OS update recovery handles Stax, Flex and Nano Gen5 instead, and Nano S Plus and Nano X keep the route

- [#26405](https://github.com/LedgerHQ/ledger-live/pull/26405) [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the web karaoke: phrases show one by one by themselves, with the glow. The web `UnseededIntroScreen` (same name as mobile) shows the intro karaoke in the Desktop device onboarding QA preview.

- [#26373](https://github.com/LedgerHQ/ledger-live/pull/26373) [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the glow behind the Desktop Setup screen of the device onboarding, and behind the Ledger Sync offer when `showGlow` is set (unseeded device)

- [#26157](https://github.com/LedgerHQ/ledger-live/pull/26157) [`bbb5e01`](https://github.com/LedgerHQ/ledger-live/commit/bbb5e01a58b47cabdaf18bf18b15b5ae18a90f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Redesign the DevTools web shell as a Ledger Wallet V4 list with search, category tabs and a layer tag on each tool

- [#26158](https://github.com/LedgerHQ/ledger-live/pull/26158) [`11fc633`](https://github.com/LedgerHQ/ledger-live/commit/11fc633439186c403f5d0c7478b3295b92de6e12) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a List and Grid layout toggle to the DevTools web shell, kept for the app session

- [#26159](https://github.com/LedgerHQ/ledger-live/pull/26159) [`def9d28`](https://github.com/LedgerHQ/ledger-live/commit/def9d28d4ac679c6176f69bbf636c780c5a1945e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Recent tab to the DevTools web shell and open on it instead of on the tool left open

- [#26160](https://github.com/LedgerHQ/ledger-live/pull/26160) [`54e5e8c`](https://github.com/LedgerHQ/ledger-live/commit/54e5e8c8ffee7c521c7ac239972f91a97381057f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Hide the DevTools list header and back button in the DevTools window and share the app fonts with it

- [#26161](https://github.com/LedgerHQ/ledger-live/pull/26161) [`9fb58f3`](https://github.com/LedgerHQ/ledger-live/commit/9fb58f38929722dcd79c2b7cfb7b73e25983e421) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open DevTools inside the Settings Debug section from the Devtools row and its tool shortcuts, and go back to where it was opened from

- [#26183](https://github.com/LedgerHQ/ledger-live/pull/26183) [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Asset management settings values (token toggles, hidden tokens, crypto assets settings, memo warning skip) out of the apps into their own package

- [#26253](https://github.com/LedgerHQ/ledger-live/pull/26253) [`3f6f701`](https://github.com/LedgerHQ/ledger-live/commit/3f6f7019ce4688924e7f158e3a5787dbec8ff28c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the "Contacts" profile menu entry point to "Ledger Address Book"

- [#26210](https://github.com/LedgerHQ/ledger-live/pull/26210) [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 32px bottom padding to debug tool pages and DevTools on desktop

- [#26333](https://github.com/LedgerHQ/ledger-live/pull/26333) [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Speed up the OS update check in the device onboarding by resolving the update path instead of fetching the full device metadata

- [#26322](https://github.com/LedgerHQ/ledger-live/pull/26322) [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Theme settings values out of the apps into their own package

- [#26340](https://github.com/LedgerHQ/ledger-live/pull/26340) [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the Language and Region settings values out of the apps into their own package

- [#26366](https://github.com/LedgerHQ/ledger-live/pull/26366) [`82bf5f8`](https://github.com/LedgerHQ/ledger-live/commit/82bf5f8e690e8d8febe9686f851d1e246b35f84b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the Fear and Greed gauge dot not matching the value on desktop

- [#26375](https://github.com/LedgerHQ/ledger-live/pull/26375) [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a 0.00 balance in the account detail header for testnet accounts without countervalue

- [#26417](https://github.com/LedgerHQ/ledger-live/pull/26417) [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446) Thanks [@RobinVncnt](https://github.com/RobinVncnt)! - Raise the visibility of the device onboarding Setup stepper and info cards

- [#26389](https://github.com/LedgerHQ/ledger-live/pull/26389) [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the swap console A/B test feature flag and keep the swap console on the right of the Asset page

- [#26396](https://github.com/LedgerHQ/ledger-live/pull/26396) [`bc0ed65`](https://github.com/LedgerHQ/ledger-live/commit/bc0ed657e85675e88e09188001ebd88b9e76bad0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add assetWithFunds property to the Asset page event

- [#26411](https://github.com/LedgerHQ/ledger-live/pull/26411) [`2552145`](https://github.com/LedgerHQ/ledger-live/commit/2552145937c3d9ce7280accad37e07fd62fb7b04) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow portfolio on portfolio asset entry points and explore_all on desktop stocks empty state

- [#26438](https://github.com/LedgerHQ/ledger-live/pull/26438) [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Track asset_clicked with flow market banner or asset section and a category property on portfolio entry points

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Follow a pending operation to its confirmed version in the operation details, and show the user's own operation before its fees

- [#25346](https://github.com/LedgerHQ/ledger-live/pull/25346) [`f797fb9`](https://github.com/LedgerHQ/ledger-live/commit/f797fb98b77f912711bf916ac25607584fae09f9) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Rename the Borrow entry point and services tile labels to "Crypto Loan"

- [#25928](https://github.com/LedgerHQ/ledger-live/pull/25928) [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Locked, Device Busy and Disconnected screens for Connect App errors that showed the generic error screen, and track the error that reported a disconnection

- [#25912](https://github.com/LedgerHQ/ledger-live/pull/25912) [`6760876`](https://github.com/LedgerHQ/ledger-live/commit/6760876e8f19b5c5d50c2c280e8091d1bdac009f) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Stop reporting a swap as cancelled when the drawer is closed while its signed transaction is being broadcast

- [#26072](https://github.com/LedgerHQ/ledger-live/pull/26072) [`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a) Thanks [@amaslakov](https://github.com/amaslakov)! - Tell Celo users why the Celo app rejects a transaction instead of always asking to enable blind signing

- [#26371](https://github.com/LedgerHQ/ledger-live/pull/26371) [`c94090b`](https://github.com/LedgerHQ/ledger-live/commit/c94090bf8c1971953901d9e234024280cefc4047) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show filled wallet and compass icons for the active Accounts and Discover sidebar items

- [#26243](https://github.com/LedgerHQ/ledger-live/pull/26243) [`e290840`](https://github.com/LedgerHQ/ledger-live/commit/e290840b81a1552b48901f4287d9dc5732b7650d) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the views of the desktop connect screen: discovering with its device list, connecting and connected

- [#26206](https://github.com/LedgerHQ/ledger-live/pull/26206) [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS update banners to desktop

- [#26323](https://github.com/LedgerHQ/ledger-live/pull/26323) [`c2e572b`](https://github.com/LedgerHQ/ledger-live/commit/c2e572b39af107f7d793bcb97f2b4eefa8b9a039) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Align the Discover page with the Wallet 4.0 layout and Lumen design system

- [#26368](https://github.com/LedgerHQ/ledger-live/pull/26368) [`c8ddefc`](https://github.com/LedgerHQ/ledger-live/commit/c8ddefcc50fa48aa45f3ed0f549b09021b5e6ae1) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Bump Lumen UI packages and keep the full recipient text in the mobile Send recipient card

- [#26241](https://github.com/LedgerHQ/ledger-live/pull/26241) [`a92658a`](https://github.com/LedgerHQ/ledger-live/commit/a92658ae882664e8ab19d1dba563c1f6ce9b2e9b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Extract the desktop connection error UI from the Device Intent Executor into DeviceConnection

- [#25946](https://github.com/LedgerHQ/ledger-live/pull/25946) [`b6910c8`](https://github.com/LedgerHQ/ledger-live/commit/b6910c86436199cb4896532f96a58bcb37d4dea0) Thanks [@ishaba](https://github.com/ishaba)! - Show a spinner on the desktop Send network fees while the Tronify eligibility check is pending, and keep the row closed when it is blocked

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26317](https://github.com/LedgerHQ/ledger-live/pull/26317) [`213d990`](https://github.com/LedgerHQ/ledger-live/commit/213d990f66262cf9c54b9270a9c5478d6958cccb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Use the Home background on Accounts, Transaction history, Settings, Asset and Account pages

- [#26348](https://github.com/LedgerHQ/ledger-live/pull/26348) [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Perps entry points to the global search and to the asset page behind the entryPointsServices flag

- [#25846](https://github.com/LedgerHQ/ledger-live/pull/25846) [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Track device flow errors after the app is ready with `deviceflow_intent_failed` and `deviceflow_intent_aborted`, and add the error to the Unknown Intent Error and Invalid State page events

- [#26282](https://github.com/LedgerHQ/ledger-live/pull/26282) [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the InfoState debug tool into the Debug settings package for desktop and mobile

- [#26461](https://github.com/LedgerHQ/ledger-live/pull/26461) [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Keep the Bitcoin receive address unused when two syncs of the same account overlap

- [#26174](https://github.com/LedgerHQ/ledger-live/pull/26174) [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): Describe the live-app manifest dapp per chain family: evm keeps chainID, solana networks use a cluster

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26293](https://github.com/LedgerHQ/ledger-live/pull/26293) [`5ef80db`](https://github.com/LedgerHQ/ledger-live/commit/5ef80db814fb8e21d5618c513ac25736e5945572) Thanks [@Justkant](https://github.com/Justkant)! - Select dApp injected provider script from `manifest.dapp.provider` on Desktop and Mobile

- [#25929](https://github.com/LedgerHQ/ledger-live/pull/25929) [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4) Thanks [@henri-ly](https://github.com/henri-ly)! - Send `tx_settlement` observability logs to Datadog from Ledger Wallet Desktop

- [#26064](https://github.com/LedgerHQ/ledger-live/pull/26064) [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(tracking): track late operations found by an account sync

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26402](https://github.com/LedgerHQ/ledger-live/pull/26402) [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Replace the desktop toast overlay with the Lumen Toaster, add a Toasts DevTools tool and remove the unused ToastProvider

- [#26259](https://github.com/LedgerHQ/ledger-live/pull/26259) [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79) Thanks [@semeano](https://github.com/semeano)! - Fix Alpen mainnet explorer URL

- [#26245](https://github.com/LedgerHQ/ledger-live/pull/26245) [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a Connect new device tool to the desktop Debug section that mounts the connect screen

- [#26290](https://github.com/LedgerHQ/ledger-live/pull/26290) [`74b5476`](https://github.com/LedgerHQ/ledger-live/commit/74b54769056535eb1ff902e11c9888194d47a0ac) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the Braze content cards debug tool as a global dialog and split it into MVVM components

- [#26214](https://github.com/LedgerHQ/ledger-live/pull/26214) [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Open the swap details from See details before the provider-sent transaction (1inch Fusion) is synced

- [#26455](https://github.com/LedgerHQ/ledger-live/pull/26455) [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Select the dApp account from the manifest network currencies for any chain family, ignore an initial account that no manifest network supports, and cover the Desktop and Mobile account gates with a Solana manifest

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

- [#25967](https://github.com/LedgerHQ/ledger-live/pull/25967) [`6578bc1`](https://github.com/LedgerHQ/ledger-live/commit/6578bc124775daaf0bca385ba41aa5505f8c88b0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Persist the Agent Intent identity in app.json, encrypted with the password lock, and keep it out of the DevTools relay and Redux DevTools

- [#26508](https://github.com/LedgerHQ/ledger-live/pull/26508) [`6f9627a`](https://github.com/LedgerHQ/ledger-live/commit/6f9627a29597728b055461884d667498e48e798a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Update the Hidden assets help text in Settings > Asset management to describe the "Hide from portfolio" option

- [#26264](https://github.com/LedgerHQ/ledger-live/pull/26264) [`0334bef`](https://github.com/LedgerHQ/ledger-live/commit/0334befa2fd1452cce1bb206f18fc5e3aba943ed) Thanks [@benruseau](https://github.com/benruseau)! - Use the new OS update flow in the early security check of a device that is not onboarded, when ldmkOsUpdates is on

- [#25467](https://github.com/LedgerHQ/ledger-live/pull/25467) [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Open the native operation details from a live app with custom.openOperationDetails

- [#26153](https://github.com/LedgerHQ/ledger-live/pull/26153) [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c) Thanks [@qperrot](https://github.com/qperrot)! - Emit a settlement event when a sync confirms, fails or expires a pending operation, gated on the coinObservability flag

- [#26163](https://github.com/LedgerHQ/ledger-live/pull/26163) [`637e3b4`](https://github.com/LedgerHQ/ledger-live/commit/637e3b43e05804f4645e20fbed91eb67bdf11d41) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Remove the old XRP add token and manage token modals, their unused strings and leftover XRP test mocks

- [#26271](https://github.com/LedgerHQ/ledger-live/pull/26271) [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Simplify the DevTools tool rows: kind tags per family, info hint on hover, lighter header and a themed DevTools window

- [#26050](https://github.com/LedgerHQ/ledger-live/pull/26050) [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop asking users to enable blind signing when the Ethereum app rejects transaction data with blind signing already on, when signing through DmkSignerEth

- [#25951](https://github.com/LedgerHQ/ledger-live/pull/25951) [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47) Thanks [@qperrot](https://github.com/qperrot)! - Keep each Live App's storage under its own key so store IDs can no longer collide; Recover's saved state carries over, other Live Apps start with empty storage

- [#26410](https://github.com/LedgerHQ/ledger-live/pull/26410) [`95e40f5`](https://github.com/LedgerHQ/ledger-live/commit/95e40f55b8092e132530c04cf4596be89484c7fe) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.75.0

  - Updated `@typescript-eslint/parser` to `8.75.0`

- [#26480](https://github.com/LedgerHQ/ledger-live/pull/26480) [`be2efc9`](https://github.com/LedgerHQ/ledger-live/commit/be2efc90e8e083a38499772d7853e7ce0f94b45d) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.9`
  - Updated `@rsdoctor/core` to `2.0.4`
  - Updated `@rslib/core` to `1.1.1`
  - Updated `@rspack/cli` to `2.3.7`
  - Updated `@rspack/core` to `2.3.7`
  - Updated `@rspack/plugin-react-refresh` to `2.0.4`

- [#26481](https://github.com/LedgerHQ/ledger-live/pull/26481) [`d8ecca5`](https://github.com/LedgerHQ/ledger-live/commit/d8ecca537b5980f53c6c3b1999d00c897efc7dcc) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency electron to v45.6.2

  - Updated `electron` to `45.6.2`

- [#26478](https://github.com/LedgerHQ/ledger-live/pull/26478) [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Restore the tx payload and the clear text error values in the broadcast log events sent to Datadog

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26070](https://github.com/LedgerHQ/ledger-live/pull/26070) [`2c3be7c`](https://github.com/LedgerHQ/ledger-live/commit/2c3be7cf33e48b19a6ec50d93e12f6ae734e4e07) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix the swap transaction status dialog showing twice while its coin family loads

- [#26056](https://github.com/LedgerHQ/ledger-live/pull/26056) [`0d151d2`](https://github.com/LedgerHQ/ledger-live/commit/0d151d232a9d26f72be95ef851b58549a1e36c6b) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26238](https://github.com/LedgerHQ/ledger-live/pull/26238) [`431a70b`](https://github.com/LedgerHQ/ledger-live/commit/431a70bceed6a09a237f8cead9f3a4272ea44cee) Thanks [@sarneijim](https://github.com/sarneijim)! - Keep the published desktop device session when an older session disconnects late

- [#26377](https://github.com/LedgerHQ/ledger-live/pull/26377) [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Key Cardano UTXOs by their on-chain output index and rebuild stored UTXOs once, so a failed transaction's collateral return no longer leaves a phantom balance

- [#26235](https://github.com/LedgerHQ/ledger-live/pull/26235) [`02a3aba`](https://github.com/LedgerHQ/ledger-live/commit/02a3aba0914d2ce98f2506b1f6ac4fa38968618d) Thanks [@benruseau](https://github.com/benruseau)! - Recover a device stuck in bootloader or OSU mode with the new OS update flow on Desktop

- [#26244](https://github.com/LedgerHQ/ledger-live/pull/26244) [`a7f218c`](https://github.com/LedgerHQ/ledger-live/commit/a7f218c601e6d56157ea58aa8f59d4dcff223206) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the ConnectNewDevice component: it auto-connects to a plugged USB device and shows its errors in a dialog

- [#26446](https://github.com/LedgerHQ/ledger-live/pull/26446) [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Add an error.group attribute to broadcast failure logs to group them

- [#19509](https://github.com/LedgerHQ/ledger-live/pull/19509) [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d) Thanks [@Justkant](https://github.com/Justkant)! - Split wallet-api `useDappLogic` into granular logic/handlers/react modules mirroring the react.ts/logic.ts split. Internal refactor with no behavior change: the dApp EIP-1193 business logic moves to `wallet-api/logic/dapp`, the JSON-RPC method handlers to `wallet-api/handlers/dapp`, and the hooks (`useDappLogic`, `useDappAccountLogic`, `useDappCurrentAccount`) to `wallet-api/react`. Consumers updated to the new direct module imports.

- [#15563](https://github.com/LedgerHQ/ledger-live/pull/15563) [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8) Thanks [@Justkant](https://github.com/Justkant)! - Split monolithic wallet-api `react.ts` and `logic.ts` into granular per-handler/per-hook modules with ref-based handler registration. Internal refactor with no behavior change; consumers updated to direct module imports.

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

### Patch Changes

- Updated dependencies [[`7634f5c`](https://github.com/LedgerHQ/ledger-live/commit/7634f5cc4fd11c2de16baf063278884d18623867), [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd), [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00), [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049), [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88), [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76), [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`0138b50`](https://github.com/LedgerHQ/ledger-live/commit/0138b509eee72a56168702745c756e7bd25f4fc6), [`0c1e074`](https://github.com/LedgerHQ/ledger-live/commit/0c1e074a80478b571361d4369e592a0c41e80fb1), [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`8d4b596`](https://github.com/LedgerHQ/ledger-live/commit/8d4b5963fe09a28f06ce8f879a15ce15000f6f07), [`49374a8`](https://github.com/LedgerHQ/ledger-live/commit/49374a8c0d7aff938819a465571070dba33330c8), [`c362db7`](https://github.com/LedgerHQ/ledger-live/commit/c362db78d19b6545689de32b6ee8ab646faf6fa0), [`741d918`](https://github.com/LedgerHQ/ledger-live/commit/741d918d74d8edade9074418ee0bbda73c7ae252), [`d8e4e9c`](https://github.com/LedgerHQ/ledger-live/commit/d8e4e9c78ff29794ca82bf9abcd539963908e2dc), [`cc30425`](https://github.com/LedgerHQ/ledger-live/commit/cc304254c0a09b2e8a5ba1c578d1554abf3cfa8a), [`388f9f0`](https://github.com/LedgerHQ/ledger-live/commit/388f9f0e87e595ce0d9b468878d994fc1e33a5c8), [`f6af83c`](https://github.com/LedgerHQ/ledger-live/commit/f6af83c3e8e098954359541fe9409ace12b40981), [`546e0d1`](https://github.com/LedgerHQ/ledger-live/commit/546e0d173975bb86bcc38b9c8042b16857c2f3c0), [`10d7ed9`](https://github.com/LedgerHQ/ledger-live/commit/10d7ed9da7b5535b12e5a988194555df3af7b57a), [`b6baef9`](https://github.com/LedgerHQ/ledger-live/commit/b6baef909918cc0f1fbe5f53d5feb55461a1c8b7), [`7f16c4f`](https://github.com/LedgerHQ/ledger-live/commit/7f16c4f99fc5f8f0f7754b282c0cc37bd4cfa518), [`ffc34ad`](https://github.com/LedgerHQ/ledger-live/commit/ffc34ad756d38dfdff509d12975faedd9dadd17e), [`1cda389`](https://github.com/LedgerHQ/ledger-live/commit/1cda389decde6493a2cc969e6dcd4ea5831df692), [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a), [`22299ae`](https://github.com/LedgerHQ/ledger-live/commit/22299aed2a82740e542fcc6754f2c81403ab0fd5), [`bbb5e01`](https://github.com/LedgerHQ/ledger-live/commit/bbb5e01a58b47cabdaf18bf18b15b5ae18a90f49), [`11fc633`](https://github.com/LedgerHQ/ledger-live/commit/11fc633439186c403f5d0c7478b3295b92de6e12), [`def9d28`](https://github.com/LedgerHQ/ledger-live/commit/def9d28d4ac679c6176f69bbf636c780c5a1945e), [`54e5e8c`](https://github.com/LedgerHQ/ledger-live/commit/54e5e8c8ffee7c521c7ac239972f91a97381057f), [`0beea89`](https://github.com/LedgerHQ/ledger-live/commit/0beea89f09387c5a6abf453f454e02f3652a8d13), [`3e85bb6`](https://github.com/LedgerHQ/ledger-live/commit/3e85bb65190b73e5733c842e2b6bcce3f92de93b), [`29ad347`](https://github.com/LedgerHQ/ledger-live/commit/29ad34769bc2ccd25b1f27ec14e686d6a46a2ac8), [`1f7d7c1`](https://github.com/LedgerHQ/ledger-live/commit/1f7d7c152330a2d93c29db7eb3e18a2eaf67ba50), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`21993f7`](https://github.com/LedgerHQ/ledger-live/commit/21993f7c1ff9df82d633bcb53d7784d89a75da08), [`452dff2`](https://github.com/LedgerHQ/ledger-live/commit/452dff250361341c1dbddda1d5ce806ba1ae5e2e), [`4d52166`](https://github.com/LedgerHQ/ledger-live/commit/4d521668322cf2962e9d0f9487be39376cd5ac1d), [`c7fdfbf`](https://github.com/LedgerHQ/ledger-live/commit/c7fdfbf990b78cab0b094b320ef03b8678f45446), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`8298af3`](https://github.com/LedgerHQ/ledger-live/commit/8298af3892ac889d595f3889b0bac0ab8fa384a4), [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`6a5ffd6`](https://github.com/LedgerHQ/ledger-live/commit/6a5ffd6b6ad31c08943f82d2361767bb7a1fe863), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`8913b0d`](https://github.com/LedgerHQ/ledger-live/commit/8913b0d4f8810f7b02f096047354c1e6a7c08d6a), [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`cab360c`](https://github.com/LedgerHQ/ledger-live/commit/cab360c41bb305d2ee8daa8e9c007a845d0a7caf), [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`165ee6c`](https://github.com/LedgerHQ/ledger-live/commit/165ee6c51602cde4e9a3a8b9352c8cc855ce87cf), [`584659d`](https://github.com/LedgerHQ/ledger-live/commit/584659dfddc66833dfc44539d3c6db53a0977ad0), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3), [`e6bf9ac`](https://github.com/LedgerHQ/ledger-live/commit/e6bf9acb2f1efa3ffddd5f0442fb72c715e3c9f2), [`af4941e`](https://github.com/LedgerHQ/ledger-live/commit/af4941e7b7ccfcee7f026b893541562d8561fe74), [`8213c77`](https://github.com/LedgerHQ/ledger-live/commit/8213c77f6cea7c56541c1fa3cbc606df8c8f960b), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`43c2039`](https://github.com/LedgerHQ/ledger-live/commit/43c203994690b98bdaf141628334c6401e4d4558), [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122), [`bd755e5`](https://github.com/LedgerHQ/ledger-live/commit/bd755e5d6ee142795ce711c649372ad49593ea06), [`cc0512d`](https://github.com/LedgerHQ/ledger-live/commit/cc0512de0393fee19d5135ae0badfe5a79ea0843), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548), [`e78e6c9`](https://github.com/LedgerHQ/ledger-live/commit/e78e6c99d8f0ff873f35aabc0feb24d0274b1d3b), [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`b417b77`](https://github.com/LedgerHQ/ledger-live/commit/b417b77a435fdc513a0d09599e8a79e38e84fbb0), [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885), [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b), [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0), [`d5a11d0`](https://github.com/LedgerHQ/ledger-live/commit/d5a11d0e4283870852433d59e0629c864a90ce27), [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798), [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871), [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11), [`ce0b307`](https://github.com/LedgerHQ/ledger-live/commit/ce0b3074a6c9b5c368068faf4d11a929686996d5), [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`8b7c57a`](https://github.com/LedgerHQ/ledger-live/commit/8b7c57a459952dfd14ab7a1c2a6897bc894e3b18), [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051), [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4), [`6578bc1`](https://github.com/LedgerHQ/ledger-live/commit/6578bc124775daaf0bca385ba41aa5505f8c88b0), [`0fec709`](https://github.com/LedgerHQ/ledger-live/commit/0fec7099cfe0ebafe8b2eead37d522557d208d86), [`49ad86b`](https://github.com/LedgerHQ/ledger-live/commit/49ad86b26a6373f3e88210552fc7a343bffd9ab1), [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268), [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e), [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337), [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47), [`90f5c72`](https://github.com/LedgerHQ/ledger-live/commit/90f5c72a1286140e1e1a90d74ac3805db1f63ee6), [`807a0c2`](https://github.com/LedgerHQ/ledger-live/commit/807a0c2cd8fe82163a85a7fcc607f43a22943382), [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`ee50de5`](https://github.com/LedgerHQ/ledger-live/commit/ee50de5b194fae68ac9633b34fbbf3872191f3a2), [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f), [`431a70b`](https://github.com/LedgerHQ/ledger-live/commit/431a70bceed6a09a237f8cead9f3a4272ea44cee), [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0), [`3848e8b`](https://github.com/LedgerHQ/ledger-live/commit/3848e8b05f86219fe975f78b8391649597a15d6e), [`02a3aba`](https://github.com/LedgerHQ/ledger-live/commit/02a3aba0914d2ce98f2506b1f6ac4fa38968618d), [`21b2e6a`](https://github.com/LedgerHQ/ledger-live/commit/21b2e6ac3cc5f9048d397ba5e9d9cbfaf807896a), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`121d0ea`](https://github.com/LedgerHQ/ledger-live/commit/121d0ea6aac7b6d0a660afa956bf4e40a1cf4c62), [`2ea727d`](https://github.com/LedgerHQ/ledger-live/commit/2ea727df7036e2f4d80b5e9f9671fea089ff608b), [`771ff95`](https://github.com/LedgerHQ/ledger-live/commit/771ff95b55ae6cca799e9981fa2ff556a948e910), [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6), [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d), [`d4f44be`](https://github.com/LedgerHQ/ledger-live/commit/d4f44be7a4e85c807124fc94d58bf2636c89e0b2), [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8), [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931), [`8603344`](https://github.com/LedgerHQ/ledger-live/commit/8603344a06c0c893be5da85aaeb9db4e4932c6d1)]:
  - @ledgerhq/live-common@39.1.0-next.0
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
  - @devtools/shell@0.18.0-next.0
  - @domain/entity-settings-asset-management@0.2.0-next.0
  - @features/platform-settings-theme@0.2.0-next.0
  - @features/platform-settings-language@0.2.0-next.0
  - @features/flow-account-detail-hero@0.8.0-next.0
  - @features/platform-aggregated-assets@0.9.0-next.0
  - @devtools/bindings@0.20.0-next.0
  - @domain/entity-account@0.7.0-next.0
  - @domain/entity-agent-intent-identity@0.2.0-next.0
  - @features/platform-wallet-api-operation-details@0.2.0-next.0
  - @ledgerhq/live-dmk-shared@0.44.0-next.0
  - @ledgerhq/coin-bitcoin@1.6.0-next.0
  - @ledgerhq/wallet-btc@2.1.0-next.0
  - @features/platform-device-intent@5.7.0-next.0
  - @shared/api-services@0.16.0-next.0
  - @features/flow-device-os-update@0.6.0-next.0
  - @features/platform-intent-wallet-sync@0.5.0-next.0
  - @features/flow-perps-asset-entry-points@0.2.0-next.0
  - @shared/cloud-sync@0.5.0-next.0
  - @features/platform-wallet-sync@0.2.0-next.0
  - @ledgerhq/transaction-observability@0.10.0-next.0
  - @features/platform-device-onboarding-analytics@0.4.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @ledgerhq/coin-stacks@0.39.0-next.0
  - @ledgerhq/coin-filecoin@3.3.0-next.0
  - @ledgerhq/coin-cardano@4.1.0-next.0
  - @ledgerhq/coin-concordium@3.1.0-next.0
  - @devtools/wire@0.6.0-next.0
  - @features/flow-pay-card-assets@0.10.0-next.0
  - @ledgerhq/live-dmk-desktop@0.30.0-next.0
  - @features/platform-coin-observability@0.5.0-next.0
  - @ledgerhq/live-signer-evm@0.26.0-next.0
  - @domain/entity-account-name@0.7.0-next.0
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-gate@0.3.0-next.0
  - @features/flow-receive@0.6.0-next.0
  - @features/platform-account-source-coin-module@0.7.0-next.0
  - @domain/entity-account-receive@0.3.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @ledgerhq/coin-zcash@1.5.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0
  - @ledgerhq/asset-detail@0.14.1-next.0
  - @ledgerhq/live-send@0.2.5-next.0
  - @features/flow-account-analytics@0.4.1-next.0
  - @ledgerhq/asset-aggregation@0.20.3-next.0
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
  - @domain/entity-account-alias@0.3.3-next.0
  - @domain/entity-account-balance@0.5.1-next.0
  - @domain/entity-account-balance-history@0.4.2-next.0
  - @domain/entity-account-data@0.7.2-next.0
  - @domain/entity-account-operation@0.5.1-next.0
  - @domain/entity-account-staking@0.2.1-next.0
  - @ledgerhq/live-wallet@1.4.2-next.0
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
  - @domain/api-market-index-altcoin-season@0.5.3-next.0
  - @domain/api-market-index-fear-and-greed@0.5.3-next.0
  - @domain/api-market-index-global@0.2.2-next.0
  - @domain/api-market-trending-categories@0.2.2-next.0
  - @domain/api-push-devices@0.3.4-next.0
  - @features/platform-card@0.10.4-next.0
  - @domain/entity-currency@0.5.4-next.0
  - @domain/entity-currency-token@0.6.3-next.0
  - @domain/entity-market-countervalues@0.6.3-next.0
  - @domain/entity-network@0.2.2-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-assets-table@0.5.1-next.0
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
  - @features/flow-settings-privacy@0.3.1-next.0
  - @features/flow-settings-security@0.3.1-next.0
  - @features/platform-account-add@0.2.1-next.0
  - @features/platform-intent-complete-accounts@0.2.1-next.0
  - @features/flow-app-availability@0.4.3-next.0
  - @domain/entity-aggregated-asset@0.5.1-next.0

## 4.32.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25797](https://github.com/LedgerHQ/ledger-live/pull/25797) [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA cryptoOrTokenCurrencies item by item, so one malformed or unsynthesisable currency is dropped and counted instead of failing the whole response

- [#24579](https://github.com/LedgerHQ/ledger-live/pull/24579) [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native to 0.86.3 and expo to sdk 57 (LIVE-39331)

  Bump react-native 0.81.6 to 0.86.3, Expo SDK 54 to 57 and React 19.1.4 to 19.2.3, with reanimated 4.5.1, worklets 0.10.1, gesture-handler 2.32.0, screens 4.26.2 and React Navigation 7.5.0. Migrate the Android and iOS native projects, the JS tooling and the Jest preset. Opt out of `expo/fetch` so the app keeps the React Native `fetch`. Repaint the Android navigation bar when the activity resumes. Rebase the react-native patch on 0.86.3, drop the worklets patch and add an expo patch for the SDK 57 type errors. Patch bottom-sheet 5.2.7 to use `StyleSheet.absoluteFill`, because React Native 0.86 removes `absoluteFillObject` and sheets would open below the screen (LIVE-41010). Add `@babel/plugin-transform-parameters` back to the mobile Babel config, because the React Native 0.86 preset drops it and inversify could not create Solana classes that have a default constructor parameter. Patch reanimated 4.5.1 to skip synchronous Android prop updates for unmounted views, because on React Native 0.86 each one logged a full stack trace on the UI thread (LIVE-41251). Patch react-native-image-crop-tools 1.6.4 to let the cropper pick its own output file, because android-image-cropper 4.7.0 (pulled by expo-image-picker 57) rejects `file://` URIs and the custom lock screen crashed on "Confirm crop" (LIVE-42053).

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25753](https://github.com/LedgerHQ/ledger-live/pull/25753) [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0) Thanks [@deepyjr](https://github.com/deepyjr)! - Lead the legacy Settings deeplinks and links to their new section when the newSettings flag is on

- [#25724](https://github.com/LedgerHQ/ledger-live/pull/25724) [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Allow Analytics Console and Theme Toggle switches to the Debug section of the new Settings on desktop and mobile

- [#25675](https://github.com/LedgerHQ/ledger-live/pull/25675) [`9824570`](https://github.com/LedgerHQ/ledger-live/commit/9824570a2d302ed5476b1e54e56cf1f663d15c5d) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Asset management section on the new Settings page, behind the newSettings flag

- [#25658](https://github.com/LedgerHQ/ledger-live/pull/25658) [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared logic and wording of the Asset management section of the new Settings

- [#25701](https://github.com/LedgerHQ/ledger-live/pull/25701) [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the new receive flow's address screen and device verification as Datadog RUM operations, derived with the new useOperationStatus hook

- [#25286](https://github.com/LedgerHQ/ledger-live/pull/25286) [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

- [#25756](https://github.com/LedgerHQ/ledger-live/pull/25756) [`dac35e1`](https://github.com/LedgerHQ/ledger-live/commit/dac35e1177a77be250ec6fc2e04fc2734835b580) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the deviceOnboarding flag params to Segment as user and event properties, like mobile does

- [#25920](https://github.com/LedgerHQ/ledger-live/pull/25920) [`77b7ec2`](https://github.com/LedgerHQ/ledger-live/commit/77b7ec2835aa9c80f68aa587f69491b3051de2b6) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the About rows in the new desktop Settings

- [#25913](https://github.com/LedgerHQ/ledger-live/pull/25913) [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Asset management section of the new desktop Settings

- [#25910](https://github.com/LedgerHQ/ledger-live/pull/25910) [`848dd52`](https://github.com/LedgerHQ/ledger-live/commit/848dd521a1a7b7176f6da7294650c99f4d06962e) Thanks [@deepyjr](https://github.com/deepyjr)! - Stop tracking the Developer and Debug sections of the new desktop Settings

- [#25922](https://github.com/LedgerHQ/ledger-live/pull/25922) [`89cdb38`](https://github.com/LedgerHQ/ledger-live/commit/89cdb3844717b6dbd721f986000e28f137708c3e) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Help page in the new desktop Settings

- [#25907](https://github.com/LedgerHQ/ledger-live/pull/25907) [`35f4e3f`](https://github.com/LedgerHQ/ledger-live/commit/35f4e3f9642cafec6ab96e8be70bd628035e496b) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag with the mandatory desktop events and refresh it in the user properties when it changes

- [#25921](https://github.com/LedgerHQ/ledger-live/pull/25921) [`f31d632`](https://github.com/LedgerHQ/ledger-live/commit/f31d6322331efa1dfc445ba7668106961ff9eff9) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Privacy section of the new desktop Settings

- [#25915](https://github.com/LedgerHQ/ledger-live/pull/25915) [`e47b700`](https://github.com/LedgerHQ/ledger-live/commit/e47b700ea62426ee716deb8c4c9f072593cb1946) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Security section on desktop too

- [#25914](https://github.com/LedgerHQ/ledger-live/pull/25914) [`82ebabd`](https://github.com/LedgerHQ/ledger-live/commit/82ebabdcc6cee498b879c09f024b6999fe160d2b) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the General page view, the setting_changed events and the Ledger Sync button event of the new desktop Settings

- [#25873](https://github.com/LedgerHQ/ledger-live/pull/25873) [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549) Thanks [@sarneijim](https://github.com/sarneijim)! - Add a developer QA screen for device onboarding on desktop, with a USB connector and a placeholder funnel that records whether the user was read-only at entry

- [#25867](https://github.com/LedgerHQ/ledger-live/pull/25867) [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a token association banner with a button on the Hedera receive address screen

- [#25868](https://github.com/LedgerHQ/ledger-live/pull/25868) [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the receive flow tracking: send `flow: receive` on the asset, network and account selection events, track the gate action (activate asset, onboard account) on the gate page, and send the confirmation page only once the address is shown

- [#25860](https://github.com/LedgerHQ/ledger-live/pull/25860) [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the receive flow network selection description with the design

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25932](https://github.com/LedgerHQ/ledger-live/pull/25932) [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump Lumen UI to ui-react 0.1.77 and ui-rnative 0.1.78: larger MediaButton md label and chevron, taller compact TabBar

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25947](https://github.com/LedgerHQ/ledger-live/pull/25947) [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on desktop

- [#26009](https://github.com/LedgerHQ/ledger-live/pull/26009) [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa) Thanks [@thesan](https://github.com/thesan)! - Point Ledger Sync staging at the public trustchain and cloud-sync hosts, which answer outside the Ledger network

- [#25995](https://github.com/LedgerHQ/ledger-live/pull/25995) [`51c3011`](https://github.com/LedgerHQ/ledger-live/commit/51c3011b76f096a4d9ac662001e5b23e27726fff) Thanks [@deepyjr](https://github.com/deepyjr)! - Scroll only the region list in the region dialog of the new desktop Settings

- [#26002](https://github.com/LedgerHQ/ledger-live/pull/26002) [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag value with its hidden settings params as a user property and on every event

- [#26003](https://github.com/LedgerHQ/ledger-live/pull/26003) [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Ledger Sync activation banner in the Settings behind the newSettings flag until Ledger Sync is activated

- [#26030](https://github.com/LedgerHQ/ledger-live/pull/26030) [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Use accounts and assets wording in the new Asset management settings and show the hidden assets in one list with a remove action

- [#26025](https://github.com/LedgerHQ/ledger-live/pull/26025) [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf) Thanks [@deepyjr](https://github.com/deepyjr)! - Name the App lock row Password in the Security section of the new Settings, and in the biometrics hint

- [#26033](https://github.com/LedgerHQ/ledger-live/pull/26033) [`1770970`](https://github.com/LedgerHQ/ledger-live/commit/17709708077c0e602fb6778aa2b306bb2796dc71) Thanks [@deepyjr](https://github.com/deepyjr)! - Set and remove the desktop password through the Enter, Confirm and Deactivate password dialogs of the new Settings

- [#26032](https://github.com/LedgerHQ/ledger-live/pull/26032) [`228069e`](https://github.com/LedgerHQ/ledger-live/commit/228069ec82529ea7cb3e969b0e2018df420fdd13) Thanks [@deepyjr](https://github.com/deepyjr)! - Pick the region from a searchable select in the desktop Settings General tab

- [#26034](https://github.com/LedgerHQ/ledger-live/pull/26034) [`62ba950`](https://github.com/LedgerHQ/ledger-live/commit/62ba950aeaef487f71f11c679ed2f457276b77d4) Thanks [@deepyjr](https://github.com/deepyjr)! - Title the groups of the Help page in the new desktop Settings with the Lumen Subheader

- [#26077](https://github.com/LedgerHQ/ledger-live/pull/26077) [`c0b53af`](https://github.com/LedgerHQ/ledger-live/commit/c0b53afffbdd42416c40230390740b3c3940edd9) Thanks [@deepyjr](https://github.com/deepyjr)! - Change the password through the Settings 4.0 dialogs in the desktop Security tab

- [#26087](https://github.com/LedgerHQ/ledger-live/pull/26087) [`39dc2eb`](https://github.com/LedgerHQ/ledger-live/commit/39dc2eb80a4acc3b485fbb65d686b0cba9a5ec34) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix white borders flashing during window resize in dark mode by keeping the native window background in sync with the theme

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25745](https://github.com/LedgerHQ/ledger-live/pull/25745) [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add generic @domain/entity-account-staking entity and FullSync reader

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

- [#26039](https://github.com/LedgerHQ/ledger-live/pull/26039) [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Tag the restore settings and forget devices debug rows as erasing data, and remove the More mock tools entry

- [#25950](https://github.com/LedgerHQ/ledger-live/pull/25950) [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055) Thanks [@deepyjr](https://github.com/deepyjr)! - Wire the shared Developer section of the new Settings on mobile, with the Add a local app and custom CAL reference rows

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#25909](https://github.com/LedgerHQ/ledger-live/pull/25909) [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39) Thanks [@deepyjr](https://github.com/deepyjr)! - Add local apps to the Developer tab of the new Settings on desktop, with an actions trailing (buttons and a more menu) in the Settings shell

- [#25808](https://github.com/LedgerHQ/ledger-live/pull/25808) [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Name the XRP currency "XRP" again, keeping "XRPL" in its default account names ("XRPL 1")

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25752](https://github.com/LedgerHQ/ledger-live/pull/25752) [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the DMK secure channel error type as `subErrorCause`, so a network failure and a server error are told apart

- [#25831](https://github.com/LedgerHQ/ledger-live/pull/25831) [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer tab to the new Settings on desktop, with Developer mode, Allow debug apps, Allow experimental apps and Mock app update

- [#25987](https://github.com/LedgerHQ/ledger-live/pull/25987) [`9ea6cf3`](https://github.com/LedgerHQ/ledger-live/commit/9ea6cf30f725aa4551fc94325f463c7b0d8d10a1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Track XRP token add, edit and delete: token selection, device confirmation, rejection, errors and completion

- [#26005](https://github.com/LedgerHQ/ledger-live/pull/26005) [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Remove all accounts row to the Debug Mock accounts section and an empty account to mobile Mock accounts by type

- [#25889](https://github.com/LedgerHQ/ledger-live/pull/25889) [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the desktop QA tools of the Developer page to the Features and flows section of the Debug hub, open their mobile screens, and show the Ledger Recover rows of the post-onboarding tool on desktop

- [#26004](https://github.com/LedgerHQ/ledger-live/pull/26004) [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add an App toggles shortcut to the Debug Configuration menu on desktop and mobile.

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25778](https://github.com/LedgerHQ/ledger-live/pull/25778) [`24c07a2`](https://github.com/LedgerHQ/ledger-live/commit/24c07a22c2fdc548eee8cd314e5d09ee296f75f9) Thanks [@amaslakov](https://github.com/amaslakov)! - Say "Secure Screen" instead of "Secure Touchscreen" on the Send signature step, which Nano devices also show

- [#25883](https://github.com/LedgerHQ/ledger-live/pull/25883) [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the light-mode drop shadow to the receive flow QR code

- [#25880](https://github.com/LedgerHQ/ledger-live/pull/25880) [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the catalog apps provider to the Developer tab of the new Settings on desktop, with segmented and full-width field rows in the Settings shell

- [#25942](https://github.com/LedgerHQ/ledger-live/pull/25942) [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS update modal views for desktop, with the English copy of the journey

- [#26080](https://github.com/LedgerHQ/ledger-live/pull/26080) [`540351c`](https://github.com/LedgerHQ/ledger-live/commit/540351c26f5ce117c95fa150819835d3d6edc023) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Debug section of the new Settings from the top bar experimental shortcut

- [#25891](https://github.com/LedgerHQ/ledger-live/pull/25891) [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the post-onboarding tool to Features and flows of the new Settings Debug menu

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

- [#25878](https://github.com/LedgerHQ/ledger-live/pull/25878) [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Lotties tool to the Debug hub of the new Settings on desktop, and open the Device Intent Executor, Large-screen upsell, Analytics consent and Post-onboarding tools inside the new Settings under the title and Back arrow of the hub

- [#25844](https://github.com/LedgerHQ/ledger-live/pull/25844) [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Ledger Recover deeplinks environment switch to the Configuration section of the Debug hub

- [#25730](https://github.com/LedgerHQ/ledger-live/pull/25730) [`b721c45`](https://github.com/LedgerHQ/ledger-live/commit/b721c454853aacf8339872d9eba02746ee7464b7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Style the scrollbars of the desktop DevTools with the Lumen scrollbar

- [#25794](https://github.com/LedgerHQ/ledger-live/pull/25794) [`73f6d3d`](https://github.com/LedgerHQ/ledger-live/commit/73f6d3dec356d54f90491eeccac5a948bb1fb29f) Thanks [@deepyjr](https://github.com/deepyjr)! - Leave room around the Help page title so it is no longer cropped on desktop

- [#25823](https://github.com/LedgerHQ/ledger-live/pull/25823) [`c71758e`](https://github.com/LedgerHQ/ledger-live/commit/c71758e5b60cba34da7a42804322236ac3486a63) Thanks [@deepyjr](https://github.com/deepyjr)! - Write the Debug row titles of the new Settings in sentence case

- [#26106](https://github.com/LedgerHQ/ledger-live/pull/26106) [`aa519b4`](https://github.com/LedgerHQ/ledger-live/commit/aa519b45235dd67b96ace68e1f94e1ac75d9d8a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Name the DevTools tools in sentence case, and Env as Environment variables

- [#25779](https://github.com/LedgerHQ/ledger-live/pull/25779) [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800) Thanks [@sarneijim](https://github.com/sarneijim)! - Stop auto-opening the post-onboarding widget after device setup

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Categorize coin-module call failures that happen before the chain answers (no response, timeout, rate limit, server and client errors, unusable explorer response), and cap no-response failures with one budget per client

- [#25750](https://github.com/LedgerHQ/ledger-live/pull/25750) [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add @devtools/account-staking DevTools inspector and wire it into Desktop

- [#25900](https://github.com/LedgerHQ/ledger-live/pull/25900) [`e8185d4`](https://github.com/LedgerHQ/ledger-live/commit/e8185d45d29dde81be2d3d3c82d47bf1af7d7ced) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Tag frozen XRP assets on the account page, hide them from the desktop Send flow, restore the balance limit clear button, and reword XRP token type and frozen copy

- [#25586](https://github.com/LedgerHQ/ledger-live/pull/25586) [`9b127bd`](https://github.com/LedgerHQ/ledger-live/commit/9b127bd8767732668622d238f86ed8550bbb5759) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens and disable their Send, Receive and Delete actions

- [#25805](https://github.com/LedgerHQ/ledger-live/pull/25805) [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens on mobile and disable their Send and Receive actions

- [#25609](https://github.com/LedgerHQ/ledger-live/pull/25609) [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): wait for bridge pending for validating a memo in recipient step

- [#26105](https://github.com/LedgerHQ/ledger-live/pull/26105) [`35da0d1`](https://github.com/LedgerHQ/ledger-live/commit/35da0d1527d0e7e98ee67f44a9e73968df18e1c4) Thanks [@deepyjr](https://github.com/deepyjr)! - Show Device setup again on the desktop Help page of the new Settings

- [#25747](https://github.com/LedgerHQ/ledger-live/pull/25747) [`3711735`](https://github.com/LedgerHQ/ledger-live/commit/3711735b596df4e8ffe79417f352621aaa679fc0) Thanks [@ysitbon](https://github.com/ysitbon)! - Lint the Desktop `src/mvvm` folder with the Lumen web rules: logical spacing, position, border and text-align classes, and no class that Tailwind does not generate

- [`bf4519b`](https://github.com/LedgerHQ/ledger-live/commit/bf4519b446928b505007589739ce734a813f8397) - Add release notes for Ledger Wallet Desktop 4.32.0.

- [#25927](https://github.com/LedgerHQ/ledger-live/pull/25927) [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Mock server transport toggle to the Connectivity section of the Debug hub on desktop

- [#26092](https://github.com/LedgerHQ/ledger-live/pull/26092) [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Add platform:full to the Pay Card authorize scope

- [#25911](https://github.com/LedgerHQ/ledger-live/pull/25911) [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open Feature flags, Environment variables and Coin config in DevTools from Configuration of the new Settings Debug menu

- [#25758](https://github.com/LedgerHQ/ledger-live/pull/25758) [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Wallet Features developer tool into DevTools on desktop and mobile

- [#25851](https://github.com/LedgerHQ/ledger-live/pull/25851) [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Increase the chevron size on the receive address memo and help cards to 24.

- [#25766](https://github.com/LedgerHQ/ledger-live/pull/25766) [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Contacts developer tool into DevTools on desktop and mobile

- [#26000](https://github.com/LedgerHQ/ledger-live/pull/26000) [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add actions to restore settings and forget known devices in Debugging on desktop and mobile.

- [#26065](https://github.com/LedgerHQ/ledger-live/pull/26065) [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Explain the XRP issuer fee with an info tooltip on the send amount screen of desktop and mobile. Keep hidden XRP tokens out of the add token list on desktop and mobile, so adding one no longer overwrites its trust line.

- [#25795](https://github.com/LedgerHQ/ledger-live/pull/25795) [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Load app.json tool to the desktop Debug section of the new Settings

- [#26121](https://github.com/LedgerHQ/ledger-live/pull/26121) [`9205800`](https://github.com/LedgerHQ/ledger-live/commit/92058003e9edfa51f81afa1283b36ccb0a04a962) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the feedback row to the About page of the new Settings

- [#26007](https://github.com/LedgerHQ/ledger-live/pull/26007) [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the missing developer settings to the Debug section of the new Settings and remove Device setup from the desktop Help page

- [#25777](https://github.com/LedgerHQ/ledger-live/pull/25777) [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop showing the Tronify rental fee on the energy rental signature step

- [#25953](https://github.com/LedgerHQ/ledger-live/pull/25953) [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton send or offer action rejected on the device as rejected on device, not as a raw 0x6985 error

- [#25767](https://github.com/LedgerHQ/ledger-live/pull/25767) [`615e9de`](https://github.com/LedgerHQ/ledger-live/commit/615e9dee7cb4aaa87f00fc33e4ab9f5862b2865a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the legacy accounts list screens and open the Wallet 4.0 crypto addresses screen from the accounts deeplink

- [#26049](https://github.com/LedgerHQ/ledger-live/pull/26049) [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Align the desktop debug menu’s empty search message with the search field.

- [#25833](https://github.com/LedgerHQ/ledger-live/pull/25833) [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub to the new Settings on desktop and mobile

- [#25975](https://github.com/LedgerHQ/ledger-live/pull/25975) [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Unify desktop Debug tool navigation and add counted section headers and scrollable tool menus.

- [#25931](https://github.com/LedgerHQ/ledger-live/pull/25931) [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the mock accounts tool to the desktop Debug section and show it on the legacy Developer page

- [#25942](https://github.com/LedgerHQ/ledger-live/pull/25942) [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS updates tool to the desktop Debug section, with a screen gallery and a live flow on a connected device

- [#25842](https://github.com/LedgerHQ/ledger-live/pull/25842) [`ce4d994`](https://github.com/LedgerHQ/ledger-live/commit/ce4d9946d86cf15eb17a2c6c04acc6bf0c65ccac) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fit the receive network help dialog to its content and add a back button to return to the network list.

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

- [#25748](https://github.com/LedgerHQ/ledger-live/pull/25748) [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the cause of wrapped device errors as `subErrorCause` on `deviceflow_failed` and `deviceflow_aborted`

- [#25853](https://github.com/LedgerHQ/ledger-live/pull/25853) [`f3d2841`](https://github.com/LedgerHQ/ledger-live/commit/f3d2841a52d3494a044b509d8db9317b1d877805) Thanks [@deepyjr](https://github.com/deepyjr)! - Add Enable platform dev tools and Exchange in Test Partner Mode to the Developer tab of the new Settings on desktop

- [#25629](https://github.com/LedgerHQ/ledger-live/pull/25629) [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-cardano by the coin config: the bridge takes a Context, the fee ratio and pool page size become required config fields, the Ledger pool ids an optional one, and an invalid value throws `CardanoInvalidConfigError`. The `pools` module, the default `coinConfig` export and `LEDGER_POOL_IDS` are removed: use `getLedgerPoolIds` from live-common or `getLedgerValidators` from `@ledgerhq/coin-cardano/tuning`.

- [#25728](https://github.com/LedgerHQ/ledger-live/pull/25728) [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1) Thanks [@KVNLS](https://github.com/KVNLS)! - Fix the new receive flow briefly showing an account data error left by an earlier read, or before the account status tells the account must onboard

- [#26026](https://github.com/LedgerHQ/ledger-live/pull/26026) [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 8 px between rows in desktop settings sections.

- [#25923](https://github.com/LedgerHQ/ledger-live/pull/25923) [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Combine the custom lock-screen tester and graphical previews in the Settings Debug menu.

- [#25757](https://github.com/LedgerHQ/ledger-live/pull/25757) [`2ec75ab`](https://github.com/LedgerHQ/ledger-live/commit/2ec75ab9fc080755875fa1119831107e89903a89) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Hide the developer shortcuts of the top bar when the pre-release overlay toggle is on

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

- [#25829](https://github.com/LedgerHQ/ledger-live/pull/25829) [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Set the spacing between receive address actions to 16px on desktop and mobile.

- [#25983](https://github.com/LedgerHQ/ledger-live/pull/25983) [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add XRPL opt-in alert to old and new receive flows, show all digits in XRP reserve and fee amounts on desktop, rename "XRP Ledger" to "XRPL" in copy

- [#25998](https://github.com/LedgerHQ/ledger-live/pull/25998) [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the mobile Recover deeplinks environment switch and add padding around the desktop Debug search field.

- [#26131](https://github.com/LedgerHQ/ledger-live/pull/26131) [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove owner tags from the DevTools interface on desktop and mobile.

- [#26042](https://github.com/LedgerHQ/ledger-live/pull/26042) [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Search Debug settings by title with support for skipped letters and adjacent typos.

- [#26008](https://github.com/LedgerHQ/ledger-live/pull/26008) [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop mock account generator on its own settings page and highlight its actions.

- [#25895](https://github.com/LedgerHQ/ledger-live/pull/25895) [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d) Thanks [@KVNLS](https://github.com/KVNLS)! - Don't report an account's history as funds received on its first sync

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

- [#25722](https://github.com/LedgerHQ/ledger-live/pull/25722) [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive network help: the asset's name in the explanation, and no FAQ link, as in the final copy

- [#25721](https://github.com/LedgerHQ/ledger-live/pull/25721) [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive tracking: the address screen, verify, help, memo and infra warning pages, `flow` and `source` on every receive event, `close`, `addressverification_completed` and the `newReceiveFlow` flag as `newReceive`, as the tracking plan asks

- [#25760](https://github.com/LedgerHQ/ledger-live/pull/25760) [`2ea881a`](https://github.com/LedgerHQ/ledger-live/commit/2ea881ab30fc3d1c27d3f9d154363bb2d2e4a3c2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove unused Learn page staging URL developer setting

- [#25742](https://github.com/LedgerHQ/ledger-live/pull/25742) [`25e0724`](https://github.com/LedgerHQ/ledger-live/commit/25e072429014cbd8fcca052545a13572967e6558) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Ledger Sync Debugger developer tool.

- [#25812](https://github.com/LedgerHQ/ledger-live/pull/25812) [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Omit coin-module call duration when the process is suspended mid-call

- [#25859](https://github.com/LedgerHQ/ledger-live/pull/25859) [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Shrink the receive QR code card to 192px on desktop so the dialog no longer scrolls

- [#25941](https://github.com/LedgerHQ/ledger-live/pull/25941) [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.

- [#25839](https://github.com/LedgerHQ/ledger-live/pull/25839) [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df) Thanks [@deepyjr](https://github.com/deepyjr)! - Add Exchange dev mode to the Developer tab of the new Settings on desktop

- [#25863](https://github.com/LedgerHQ/ledger-live/pull/25863) [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Copy the address from a tap on the address text in the receive flow

- [#25886](https://github.com/LedgerHQ/ledger-live/pull/25886) [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort the tools of the Features and flows Debug category of the new Settings by title, with More features last

- [#26079](https://github.com/LedgerHQ/ledger-live/pull/26079) [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop device onboarding QA tool from Features and flows in Settings Debug.

- [#25958](https://github.com/LedgerHQ/ledger-live/pull/25958) [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Swiper debug tool from the mobile Debug menu

- [#25732](https://github.com/LedgerHQ/ledger-live/pull/25732) [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4) Thanks [@semeano](https://github.com/semeano)! - Show the network fee of the new send flow in the account's fees currency, so VeChain fees read in VTHO instead of VET

- [#25980](https://github.com/LedgerHQ/ledger-live/pull/25980) [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Group the device onboarding analytics traits under one `deviceOnboarding` object

- [#25956](https://github.com/LedgerHQ/ledger-live/pull/25956) [`d4eb62f`](https://github.com/LedgerHQ/ledger-live/commit/d4eb62f92fc47c0231de17090760ed9d917fd78b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Re.Pack (core and plugins) to 5.4.6 and Rspack to 2.3.4

- [#25955](https://github.com/LedgerHQ/ledger-live/pull/25955) [`3799900`](https://github.com/LedgerHQ/ledger-live/commit/3799900b1f81dc6919ced7b0bd64a53e112dd8c2) Thanks [@deepyjr](https://github.com/deepyjr)! - Redesign the clear cache banner with Lumen and show it in Settings › Experimental as soon as a setting needs a cache clear

- [#25725](https://github.com/LedgerHQ/ledger-live/pull/25725) [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRP token flows after dev review and update coin-xrp to 13.11.0

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030), [`662f05d`](https://github.com/LedgerHQ/ledger-live/commit/662f05df6053401312f368bfcde3af7a0946bbd1), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28), [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f), [`e4e114a`](https://github.com/LedgerHQ/ledger-live/commit/e4e114ad7769c64f36d9cccf8aaefdd20774a4e5), [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21), [`3904c5a`](https://github.com/LedgerHQ/ledger-live/commit/3904c5abb08f92e4a4b451cbbf9c60f1b353364d), [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410), [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6), [`89cdb38`](https://github.com/LedgerHQ/ledger-live/commit/89cdb3844717b6dbd721f986000e28f137708c3e), [`f31d632`](https://github.com/LedgerHQ/ledger-live/commit/f31d6322331efa1dfc445ba7668106961ff9eff9), [`e47b700`](https://github.com/LedgerHQ/ledger-live/commit/e47b700ea62426ee716deb8c4c9f072593cb1946), [`82ebabd`](https://github.com/LedgerHQ/ledger-live/commit/82ebabdcc6cee498b879c09f024b6999fe160d2b), [`d5b9b47`](https://github.com/LedgerHQ/ledger-live/commit/d5b9b47d35246a919b1051c57b70255e79659cc1), [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43), [`4f2e707`](https://github.com/LedgerHQ/ledger-live/commit/4f2e7077fb07200c33e3cf07c3bc3cad6d51a0c3), [`1b9c4bb`](https://github.com/LedgerHQ/ledger-live/commit/1b9c4bb29cdd686ea20468ef971d1f00b4a0742c), [`0b0c950`](https://github.com/LedgerHQ/ledger-live/commit/0b0c95088d265e065af54e95cd072938eb618b57), [`f8531dd`](https://github.com/LedgerHQ/ledger-live/commit/f8531dd14467e4a0e2c83ae01e2d8f2d5f839cd9), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549), [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117), [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79), [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9), [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`51c3011`](https://github.com/LedgerHQ/ledger-live/commit/51c3011b76f096a4d9ac662001e5b23e27726fff), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9), [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf), [`1770970`](https://github.com/LedgerHQ/ledger-live/commit/17709708077c0e602fb6778aa2b306bb2796dc71), [`228069e`](https://github.com/LedgerHQ/ledger-live/commit/228069ec82529ea7cb3e969b0e2018df420fdd13), [`62ba950`](https://github.com/LedgerHQ/ledger-live/commit/62ba950aeaef487f71f11c679ed2f457276b77d4), [`c0b53af`](https://github.com/LedgerHQ/ledger-live/commit/c0b53afffbdd42416c40230390740b3c3940edd9), [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665), [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055), [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49), [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`6a89b50`](https://github.com/LedgerHQ/ledger-live/commit/6a89b5081acc114d22865bb6d750faa3957b9644), [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`487a158`](https://github.com/LedgerHQ/ledger-live/commit/487a158b7d50d8f1fa8d50c53ae7f17bffd07626), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967), [`8de0801`](https://github.com/LedgerHQ/ledger-live/commit/8de08015228d951da2b946cc8220eb0fb7b69cc6), [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`73f5822`](https://github.com/LedgerHQ/ledger-live/commit/73f582223511882c1214e0c3996e234ae7d6bfdc), [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653), [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d), [`b721c45`](https://github.com/LedgerHQ/ledger-live/commit/b721c454853aacf8339872d9eba02746ee7464b7), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`73f6d3d`](https://github.com/LedgerHQ/ledger-live/commit/73f6d3dec356d54f90491eeccac5a948bb1fb29f), [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af), [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b), [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81), [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`e8185d4`](https://github.com/LedgerHQ/ledger-live/commit/e8185d45d29dde81be2d3d3c82d47bf1af7d7ced), [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a), [`33b15e0`](https://github.com/LedgerHQ/ledger-live/commit/33b15e01af19278aaa695043abb0ee6a8eed426f), [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c), [`2e4a6ce`](https://github.com/LedgerHQ/ledger-live/commit/2e4a6ce2608d71ad03970d9c40848686c28868d5), [`35da0d1`](https://github.com/LedgerHQ/ledger-live/commit/35da0d1527d0e7e98ee67f44a9e73968df18e1c4), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2), [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623), [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c), [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258), [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f), [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26), [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b), [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518), [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2), [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a), [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a), [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295), [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0), [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38), [`6de318c`](https://github.com/LedgerHQ/ledger-live/commit/6de318c4984fa8922d01bd6b161e03adf798f454), [`cc7893d`](https://github.com/LedgerHQ/ledger-live/commit/cc7893d2155a5bbffa7b579310357990d2664ee4), [`eeeccd1`](https://github.com/LedgerHQ/ledger-live/commit/eeeccd1bf9905fda038fb4d6b288a795ef893b1a), [`a1d64cf`](https://github.com/LedgerHQ/ledger-live/commit/a1d64cf215805cb723377bda48a29898f4176303), [`dfa344d`](https://github.com/LedgerHQ/ledger-live/commit/dfa344d8aaec0c33d0df10293f6975fdd1e0d5a7), [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6), [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86), [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96), [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf), [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed), [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff), [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791), [`f3d2841`](https://github.com/LedgerHQ/ledger-live/commit/f3d2841a52d3494a044b509d8db9317b1d877805), [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362), [`61b0581`](https://github.com/LedgerHQ/ledger-live/commit/61b05814db6e9bfbe8d85a18a5a3b3df4753dcde), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b), [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1), [`58327e2`](https://github.com/LedgerHQ/ledger-live/commit/58327e26f0db58a51531a0eafc37a526308fe4b2), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`fb7fa7d`](https://github.com/LedgerHQ/ledger-live/commit/fb7fa7dfc1a280b0cfbdc83cd93ef94f1ab1f424), [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14), [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c), [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643), [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba), [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d), [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb), [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6), [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e), [`ba8332d`](https://github.com/LedgerHQ/ledger-live/commit/ba8332df03fb9458b7f5fde7214cd3bacfef80ac), [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037), [`07da198`](https://github.com/LedgerHQ/ledger-live/commit/07da198616d459ca2bbd32687d46df4a39d9bb5f), [`0c365b8`](https://github.com/LedgerHQ/ledger-live/commit/0c365b800e244b8f73f76c5c59bd8470aae62b56), [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e), [`d238b47`](https://github.com/LedgerHQ/ledger-live/commit/d238b4767e2520de49837d0020eee8bd8cfdb124), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe), [`a326635`](https://github.com/LedgerHQ/ledger-live/commit/a32663550d29f28ef8b5cb2750ae74aa70e71aa9), [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a), [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6), [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae), [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c), [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624), [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a), [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3), [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4), [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153), [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5), [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592), [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7)]:
  - @domain/entity-interest-rate@0.4.0
  - @domain/entity-aggregated-asset@0.5.0
  - @domain/api-aggregated-assets@0.9.0
  - @shared/api-services@0.15.0
  - @features/platform-aggregated-assets@0.8.0
  - @features/flow-account-analytics@0.4.0
  - @ledgerhq/asset-detail@0.14.0
  - @features/flow-pay-card-auth@0.15.0
  - @features/flow-device-os-update@0.5.0
  - @features/flow-pay-card-details@0.13.0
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
  - @shared/feature-flags@0.34.0
  - @devtools/bindings@0.19.0
  - @features/flow-account-detail-hero@0.7.0
  - @features/flow-contacts-detail@0.7.0
  - @features/flow-contacts-list@0.14.0
  - @features/flow-history-export@0.4.0
  - @features/flow-pay-balance@0.13.0
  - @features/flow-pay-card-assets@0.9.0
  - @features/flow-pay-contact@0.12.0
  - @features/platform-assets-table@0.5.0
  - @features/platform-style@0.7.0
  - @shared/ui-info-state@0.10.0
  - @shared/env@0.15.0
  - @ledgerhq/live-common@39.0.0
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
  - @ledgerhq/types-live@7.0.0
  - @shared/auth@0.10.0
  - @domain/entity-account@0.6.0
  - @devtools/shell@0.17.0
  - @features/platform-coin-observability@0.4.0
  - @ledgerhq/live-dmk-desktop@0.29.0
  - @ledgerhq/transaction-observability@0.9.0
  - @features/platform-contacts@0.14.0
  - @ledgerhq/coin-canton@4.1.0
  - @ledgerhq/coin-cardano@4.0.0
  - @ledgerhq/coin-filecoin@3.2.0
  - @features/flow-account-detail@0.7.0
  - @features/platform-account-add@0.2.0
  - @features/platform-intent-complete-accounts@0.2.0
  - @domain/entity-contact@0.14.0
  - @features/flow-contacts-delete-address@0.5.0
  - @features/flow-contacts-delete-contact@0.6.0
  - @features/flow-contacts-edit-address@0.9.0
  - @features/flow-contacts-edit-contact@0.10.0
  - @features/flow-pay-bank-transfer@0.7.0
  - @features/flow-pay-card-transactions@0.9.0
  - @features/flow-pay-card-widget@0.9.0
  - @features/flow-pay-deposit@0.8.0
  - @ledgerhq/coin-zcash@1.4.0
  - @ledgerhq/coin-concordium@3.0.0
  - @ledgerhq/asset-aggregation@0.20.2
  - @domain/api-card-management@0.10.2
  - @domain/api-currency-fiat@0.6.2
  - @domain/api-currency-token@0.9.2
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
  - @domain/entity-network@0.2.1
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.2
  - @ledgerhq/live-signer-tron@0.2.9
  - @features/flow-account-detail-balance-summary@0.1.1
  - @features/flow-account-detail-delegations@0.4.1
  - @features/flow-fear-and-greed@0.7.1
  - @domain/entity-account-alias@0.3.2
  - @domain/entity-account-data@0.7.1
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-analytics-consent@0.2.17
  - @features/flow-app-availability@0.4.2
  - @features/flow-contacts-add-contact@0.10.5
  - @features/flow-contacts-introduction@1.7.0
  - @ledgerhq/wallet-btc@2.0.0
  - @features/platform-content-ab-tests@0.2.8

## 4.32.0-next.1

### Minor Changes

- [`bf4519b`](https://github.com/LedgerHQ/ledger-live/commit/bf4519b446928b505007589739ce734a813f8397) - Add release notes for Ledger Wallet Desktop 4.32.0.

## 4.32.0-next.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25797](https://github.com/LedgerHQ/ledger-live/pull/25797) [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA cryptoOrTokenCurrencies item by item, so one malformed or unsynthesisable currency is dropped and counted instead of failing the whole response

- [#24579](https://github.com/LedgerHQ/ledger-live/pull/24579) [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(rn-upgrade): bump react native to 0.86.3 and expo to sdk 57 (LIVE-39331)

  Bump react-native 0.81.6 to 0.86.3, Expo SDK 54 to 57 and React 19.1.4 to 19.2.3, with reanimated 4.5.1, worklets 0.10.1, gesture-handler 2.32.0, screens 4.26.2 and React Navigation 7.5.0. Migrate the Android and iOS native projects, the JS tooling and the Jest preset. Opt out of `expo/fetch` so the app keeps the React Native `fetch`. Repaint the Android navigation bar when the activity resumes. Rebase the react-native patch on 0.86.3, drop the worklets patch and add an expo patch for the SDK 57 type errors. Patch bottom-sheet 5.2.7 to use `StyleSheet.absoluteFill`, because React Native 0.86 removes `absoluteFillObject` and sheets would open below the screen (LIVE-41010). Add `@babel/plugin-transform-parameters` back to the mobile Babel config, because the React Native 0.86 preset drops it and inversify could not create Solana classes that have a default constructor parameter. Patch reanimated 4.5.1 to skip synchronous Android prop updates for unmounted views, because on React Native 0.86 each one logged a full stack trace on the UI thread (LIVE-41251). Patch react-native-image-crop-tools 1.6.4 to let the cropper pick its own output file, because android-image-cropper 4.7.0 (pulled by expo-image-picker 57) rejects `file://` URIs and the custom lock screen crashed on "Confirm crop" (LIVE-42053).

- [#25890](https://github.com/LedgerHQ/ledger-live/pull/25890) [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns

- [#25753](https://github.com/LedgerHQ/ledger-live/pull/25753) [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0) Thanks [@deepyjr](https://github.com/deepyjr)! - Lead the legacy Settings deeplinks and links to their new section when the newSettings flag is on

- [#25724](https://github.com/LedgerHQ/ledger-live/pull/25724) [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Allow Analytics Console and Theme Toggle switches to the Debug section of the new Settings on desktop and mobile

- [#25675](https://github.com/LedgerHQ/ledger-live/pull/25675) [`9824570`](https://github.com/LedgerHQ/ledger-live/commit/9824570a2d302ed5476b1e54e56cf1f663d15c5d) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Asset management section on the new Settings page, behind the newSettings flag

- [#25658](https://github.com/LedgerHQ/ledger-live/pull/25658) [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared logic and wording of the Asset management section of the new Settings

- [#25701](https://github.com/LedgerHQ/ledger-live/pull/25701) [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the new receive flow's address screen and device verification as Datadog RUM operations, derived with the new useOperationStatus hook

- [#25286](https://github.com/LedgerHQ/ledger-live/pull/25286) [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

- [#25756](https://github.com/LedgerHQ/ledger-live/pull/25756) [`dac35e1`](https://github.com/LedgerHQ/ledger-live/commit/dac35e1177a77be250ec6fc2e04fc2734835b580) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Send the deviceOnboarding flag params to Segment as user and event properties, like mobile does

- [#25920](https://github.com/LedgerHQ/ledger-live/pull/25920) [`77b7ec2`](https://github.com/LedgerHQ/ledger-live/commit/77b7ec2835aa9c80f68aa587f69491b3051de2b6) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the About rows in the new desktop Settings

- [#25913](https://github.com/LedgerHQ/ledger-live/pull/25913) [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Asset management section of the new desktop Settings

- [#25910](https://github.com/LedgerHQ/ledger-live/pull/25910) [`848dd52`](https://github.com/LedgerHQ/ledger-live/commit/848dd521a1a7b7176f6da7294650c99f4d06962e) Thanks [@deepyjr](https://github.com/deepyjr)! - Stop tracking the Developer and Debug sections of the new desktop Settings

- [#25922](https://github.com/LedgerHQ/ledger-live/pull/25922) [`89cdb38`](https://github.com/LedgerHQ/ledger-live/commit/89cdb3844717b6dbd721f986000e28f137708c3e) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Help page in the new desktop Settings

- [#25907](https://github.com/LedgerHQ/ledger-live/pull/25907) [`35f4e3f`](https://github.com/LedgerHQ/ledger-live/commit/35f4e3f9642cafec6ab96e8be70bd628035e496b) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag with the mandatory desktop events and refresh it in the user properties when it changes

- [#25921](https://github.com/LedgerHQ/ledger-live/pull/25921) [`f31d632`](https://github.com/LedgerHQ/ledger-live/commit/f31d6322331efa1dfc445ba7668106961ff9eff9) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Privacy section of the new desktop Settings

- [#25915](https://github.com/LedgerHQ/ledger-live/pull/25915) [`e47b700`](https://github.com/LedgerHQ/ledger-live/commit/e47b700ea62426ee716deb8c4c9f072593cb1946) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the tracking plan events of the Security section on desktop too

- [#25914](https://github.com/LedgerHQ/ledger-live/pull/25914) [`82ebabd`](https://github.com/LedgerHQ/ledger-live/commit/82ebabdcc6cee498b879c09f024b6999fe160d2b) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the General page view, the setting_changed events and the Ledger Sync button event of the new desktop Settings

- [#25873](https://github.com/LedgerHQ/ledger-live/pull/25873) [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549) Thanks [@sarneijim](https://github.com/sarneijim)! - Add a developer QA screen for device onboarding on desktop, with a USB connector and a placeholder funnel that records whether the user was read-only at entry

- [#25867](https://github.com/LedgerHQ/ledger-live/pull/25867) [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a token association banner with a button on the Hedera receive address screen

- [#25868](https://github.com/LedgerHQ/ledger-live/pull/25868) [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the receive flow tracking: send `flow: receive` on the asset, network and account selection events, track the gate action (activate asset, onboard account) on the gate page, and send the confirmation page only once the address is shown

- [#25860](https://github.com/LedgerHQ/ledger-live/pull/25860) [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the receive flow network selection description with the design

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25932](https://github.com/LedgerHQ/ledger-live/pull/25932) [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump Lumen UI to ui-react 0.1.77 and ui-rnative 0.1.78: larger MediaButton md label and chevron, taller compact TabBar

- [#25981](https://github.com/LedgerHQ/ledger-live/pull/25981) [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the crypto icons in the Crypto assets picker of the new Asset management settings

- [#25947](https://github.com/LedgerHQ/ledger-live/pull/25947) [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the crypto assets settings (confirmations, unit) to the Asset management section of the new Settings on desktop

- [#26009](https://github.com/LedgerHQ/ledger-live/pull/26009) [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa) Thanks [@thesan](https://github.com/thesan)! - Point Ledger Sync staging at the public trustchain and cloud-sync hosts, which answer outside the Ledger network

- [#25995](https://github.com/LedgerHQ/ledger-live/pull/25995) [`51c3011`](https://github.com/LedgerHQ/ledger-live/commit/51c3011b76f096a4d9ac662001e5b23e27726fff) Thanks [@deepyjr](https://github.com/deepyjr)! - Scroll only the region list in the region dialog of the new desktop Settings

- [#26002](https://github.com/LedgerHQ/ledger-live/pull/26002) [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc) Thanks [@deepyjr](https://github.com/deepyjr)! - Send the newSettings flag value with its hidden settings params as a user property and on every event

- [#26003](https://github.com/LedgerHQ/ledger-live/pull/26003) [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Ledger Sync activation banner in the Settings behind the newSettings flag until Ledger Sync is activated

- [#26030](https://github.com/LedgerHQ/ledger-live/pull/26030) [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9) Thanks [@deepyjr](https://github.com/deepyjr)! - Use accounts and assets wording in the new Asset management settings and show the hidden assets in one list with a remove action

- [#26025](https://github.com/LedgerHQ/ledger-live/pull/26025) [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf) Thanks [@deepyjr](https://github.com/deepyjr)! - Name the App lock row Password in the Security section of the new Settings, and in the biometrics hint

- [#26033](https://github.com/LedgerHQ/ledger-live/pull/26033) [`1770970`](https://github.com/LedgerHQ/ledger-live/commit/17709708077c0e602fb6778aa2b306bb2796dc71) Thanks [@deepyjr](https://github.com/deepyjr)! - Set and remove the desktop password through the Enter, Confirm and Deactivate password dialogs of the new Settings

- [#26032](https://github.com/LedgerHQ/ledger-live/pull/26032) [`228069e`](https://github.com/LedgerHQ/ledger-live/commit/228069ec82529ea7cb3e969b0e2018df420fdd13) Thanks [@deepyjr](https://github.com/deepyjr)! - Pick the region from a searchable select in the desktop Settings General tab

- [#26034](https://github.com/LedgerHQ/ledger-live/pull/26034) [`62ba950`](https://github.com/LedgerHQ/ledger-live/commit/62ba950aeaef487f71f11c679ed2f457276b77d4) Thanks [@deepyjr](https://github.com/deepyjr)! - Title the groups of the Help page in the new desktop Settings with the Lumen Subheader

- [#26077](https://github.com/LedgerHQ/ledger-live/pull/26077) [`c0b53af`](https://github.com/LedgerHQ/ledger-live/commit/c0b53afffbdd42416c40230390740b3c3940edd9) Thanks [@deepyjr](https://github.com/deepyjr)! - Change the password through the Settings 4.0 dialogs in the desktop Security tab

- [#26087](https://github.com/LedgerHQ/ledger-live/pull/26087) [`39dc2eb`](https://github.com/LedgerHQ/ledger-live/commit/39dc2eb80a4acc3b485fbb65d686b0cba9a5ec34) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix white borders flashing during window resize in dark mode by keeping the native window background in sync with the theme

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25745](https://github.com/LedgerHQ/ledger-live/pull/25745) [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add generic @domain/entity-account-staking entity and FullSync reader

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

- [#26039](https://github.com/LedgerHQ/ledger-live/pull/26039) [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Tag the restore settings and forget devices debug rows as erasing data, and remove the More mock tools entry

- [#25950](https://github.com/LedgerHQ/ledger-live/pull/25950) [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055) Thanks [@deepyjr](https://github.com/deepyjr)! - Wire the shared Developer section of the new Settings on mobile, with the Add a local app and custom CAL reference rows

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

- [#26104](https://github.com/LedgerHQ/ledger-live/pull/26104) [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the EIP1559 base fee multiplier to the Configuration section of the new Debug settings, in a stepper that steps by 0.1

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25717](https://github.com/LedgerHQ/ledger-live/pull/25717) [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug section of the new Settings on desktop and mobile behind the newSettings flag, with the user id copied on selection

- [#25909](https://github.com/LedgerHQ/ledger-live/pull/25909) [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39) Thanks [@deepyjr](https://github.com/deepyjr)! - Add local apps to the Developer tab of the new Settings on desktop, with an actions trailing (buttons and a more menu) in the Settings shell

- [#25808](https://github.com/LedgerHQ/ledger-live/pull/25808) [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Name the XRP currency "XRP" again, keeping "XRPL" in its default account names ("XRPL 1")

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25752](https://github.com/LedgerHQ/ledger-live/pull/25752) [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the DMK secure channel error type as `subErrorCause`, so a network failure and a server error are told apart

- [#25831](https://github.com/LedgerHQ/ledger-live/pull/25831) [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Developer tab to the new Settings on desktop, with Developer mode, Allow debug apps, Allow experimental apps and Mock app update

- [#25987](https://github.com/LedgerHQ/ledger-live/pull/25987) [`9ea6cf3`](https://github.com/LedgerHQ/ledger-live/commit/9ea6cf30f725aa4551fc94325f463c7b0d8d10a1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Track XRP token add, edit and delete: token selection, device confirmation, rejection, errors and completion

- [#26005](https://github.com/LedgerHQ/ledger-live/pull/26005) [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a Remove all accounts row to the Debug Mock accounts section and an empty account to mobile Mock accounts by type

- [#25889](https://github.com/LedgerHQ/ledger-live/pull/25889) [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the desktop QA tools of the Developer page to the Features and flows section of the Debug hub, open their mobile screens, and show the Ledger Recover rows of the post-onboarding tool on desktop

- [#26004](https://github.com/LedgerHQ/ledger-live/pull/26004) [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add an App toggles shortcut to the Debug Configuration menu on desktop and mobile.

- [#25834](https://github.com/LedgerHQ/ledger-live/pull/25834) [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a search and a list or grid layout to the Debug hub of the new Settings

- [#25778](https://github.com/LedgerHQ/ledger-live/pull/25778) [`24c07a2`](https://github.com/LedgerHQ/ledger-live/commit/24c07a22c2fdc548eee8cd314e5d09ee296f75f9) Thanks [@amaslakov](https://github.com/amaslakov)! - Say "Secure Screen" instead of "Secure Touchscreen" on the Send signature step, which Nano devices also show

- [#25883](https://github.com/LedgerHQ/ledger-live/pull/25883) [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the light-mode drop shadow to the receive flow QR code

- [#25880](https://github.com/LedgerHQ/ledger-live/pull/25880) [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the catalog apps provider to the Developer tab of the new Settings on desktop, with segmented and full-width field rows in the Settings shell

- [#25942](https://github.com/LedgerHQ/ledger-live/pull/25942) [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS update modal views for desktop, with the English copy of the journey

- [#26080](https://github.com/LedgerHQ/ledger-live/pull/26080) [`540351c`](https://github.com/LedgerHQ/ledger-live/commit/540351c26f5ce117c95fa150819835d3d6edc023) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Debug section of the new Settings from the top bar experimental shortcut

- [#25891](https://github.com/LedgerHQ/ledger-live/pull/25891) [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the post-onboarding tool to Features and flows of the new Settings Debug menu

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

- [#25878](https://github.com/LedgerHQ/ledger-live/pull/25878) [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Lotties tool to the Debug hub of the new Settings on desktop, and open the Device Intent Executor, Large-screen upsell, Analytics consent and Post-onboarding tools inside the new Settings under the title and Back arrow of the hub

- [#25844](https://github.com/LedgerHQ/ledger-live/pull/25844) [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Ledger Recover deeplinks environment switch to the Configuration section of the Debug hub

- [#25730](https://github.com/LedgerHQ/ledger-live/pull/25730) [`b721c45`](https://github.com/LedgerHQ/ledger-live/commit/b721c454853aacf8339872d9eba02746ee7464b7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Style the scrollbars of the desktop DevTools with the Lumen scrollbar

- [#25794](https://github.com/LedgerHQ/ledger-live/pull/25794) [`73f6d3d`](https://github.com/LedgerHQ/ledger-live/commit/73f6d3dec356d54f90491eeccac5a948bb1fb29f) Thanks [@deepyjr](https://github.com/deepyjr)! - Leave room around the Help page title so it is no longer cropped on desktop

- [#25823](https://github.com/LedgerHQ/ledger-live/pull/25823) [`c71758e`](https://github.com/LedgerHQ/ledger-live/commit/c71758e5b60cba34da7a42804322236ac3486a63) Thanks [@deepyjr](https://github.com/deepyjr)! - Write the Debug row titles of the new Settings in sentence case

- [#26106](https://github.com/LedgerHQ/ledger-live/pull/26106) [`aa519b4`](https://github.com/LedgerHQ/ledger-live/commit/aa519b45235dd67b96ace68e1f94e1ac75d9d8a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Name the DevTools tools in sentence case, and Env as Environment variables

- [#25779](https://github.com/LedgerHQ/ledger-live/pull/25779) [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800) Thanks [@sarneijim](https://github.com/sarneijim)! - Stop auto-opening the post-onboarding widget after device setup

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Categorize coin-module call failures that happen before the chain answers (no response, timeout, rate limit, server and client errors, unusable explorer response), and cap no-response failures with one budget per client

- [#25750](https://github.com/LedgerHQ/ledger-live/pull/25750) [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add @devtools/account-staking DevTools inspector and wire it into Desktop

- [#25900](https://github.com/LedgerHQ/ledger-live/pull/25900) [`e8185d4`](https://github.com/LedgerHQ/ledger-live/commit/e8185d45d29dde81be2d3d3c82d47bf1af7d7ced) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Tag frozen XRP assets on the account page, hide them from the desktop Send flow, restore the balance limit clear button, and reword XRP token type and frozen copy

- [#25586](https://github.com/LedgerHQ/ledger-live/pull/25586) [`9b127bd`](https://github.com/LedgerHQ/ledger-live/commit/9b127bd8767732668622d238f86ed8550bbb5759) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens and disable their Send, Receive and Delete actions

- [#25805](https://github.com/LedgerHQ/ledger-live/pull/25805) [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens on mobile and disable their Send and Receive actions

- [#25609](https://github.com/LedgerHQ/ledger-live/pull/25609) [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): wait for bridge pending for validating a memo in recipient step

- [#26105](https://github.com/LedgerHQ/ledger-live/pull/26105) [`35da0d1`](https://github.com/LedgerHQ/ledger-live/commit/35da0d1527d0e7e98ee67f44a9e73968df18e1c4) Thanks [@deepyjr](https://github.com/deepyjr)! - Show Device setup again on the desktop Help page of the new Settings

- [#25747](https://github.com/LedgerHQ/ledger-live/pull/25747) [`3711735`](https://github.com/LedgerHQ/ledger-live/commit/3711735b596df4e8ffe79417f352621aaa679fc0) Thanks [@ysitbon](https://github.com/ysitbon)! - Lint the Desktop `src/mvvm` folder with the Lumen web rules: logical spacing, position, border and text-align classes, and no class that Tailwind does not generate

- [#25927](https://github.com/LedgerHQ/ledger-live/pull/25927) [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Mock server transport toggle to the Connectivity section of the Debug hub on desktop

- [#26092](https://github.com/LedgerHQ/ledger-live/pull/26092) [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Add platform:full to the Pay Card authorize scope

- [#25911](https://github.com/LedgerHQ/ledger-live/pull/25911) [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open Feature flags, Environment variables and Coin config in DevTools from Configuration of the new Settings Debug menu

- [#25758](https://github.com/LedgerHQ/ledger-live/pull/25758) [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Wallet Features developer tool into DevTools on desktop and mobile

- [#25851](https://github.com/LedgerHQ/ledger-live/pull/25851) [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Increase the chevron size on the receive address memo and help cards to 24.

- [#25766](https://github.com/LedgerHQ/ledger-live/pull/25766) [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Contacts developer tool into DevTools on desktop and mobile

- [#26000](https://github.com/LedgerHQ/ledger-live/pull/26000) [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add actions to restore settings and forget known devices in Debugging on desktop and mobile.

- [#26065](https://github.com/LedgerHQ/ledger-live/pull/26065) [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Explain the XRP issuer fee with an info tooltip on the send amount screen of desktop and mobile. Keep hidden XRP tokens out of the add token list on desktop and mobile, so adding one no longer overwrites its trust line.

- [#25795](https://github.com/LedgerHQ/ledger-live/pull/25795) [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Load app.json tool to the desktop Debug section of the new Settings

- [#26121](https://github.com/LedgerHQ/ledger-live/pull/26121) [`9205800`](https://github.com/LedgerHQ/ledger-live/commit/92058003e9edfa51f81afa1283b36ccb0a04a962) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the feedback row to the About page of the new Settings

- [#26007](https://github.com/LedgerHQ/ledger-live/pull/26007) [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the missing developer settings to the Debug section of the new Settings and remove Device setup from the desktop Help page

- [#25777](https://github.com/LedgerHQ/ledger-live/pull/25777) [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop showing the Tronify rental fee on the energy rental signature step

- [#25953](https://github.com/LedgerHQ/ledger-live/pull/25953) [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton send or offer action rejected on the device as rejected on device, not as a raw 0x6985 error

- [#25767](https://github.com/LedgerHQ/ledger-live/pull/25767) [`615e9de`](https://github.com/LedgerHQ/ledger-live/commit/615e9dee7cb4aaa87f00fc33e4ab9f5862b2865a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the legacy accounts list screens and open the Wallet 4.0 crypto addresses screen from the accounts deeplink

- [#26049](https://github.com/LedgerHQ/ledger-live/pull/26049) [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Align the desktop debug menu’s empty search message with the search field.

- [#25833](https://github.com/LedgerHQ/ledger-live/pull/25833) [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Debug hub to the new Settings on desktop and mobile

- [#25975](https://github.com/LedgerHQ/ledger-live/pull/25975) [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Unify desktop Debug tool navigation and add counted section headers and scrollable tool menus.

- [#25931](https://github.com/LedgerHQ/ledger-live/pull/25931) [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the mock accounts tool to the desktop Debug section and show it on the legacy Developer page

- [#25942](https://github.com/LedgerHQ/ledger-live/pull/25942) [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967) Thanks [@benruseau](https://github.com/benruseau)! - Add the OS updates tool to the desktop Debug section, with a screen gallery and a live flow on a connected device

- [#25842](https://github.com/LedgerHQ/ledger-live/pull/25842) [`ce4d994`](https://github.com/LedgerHQ/ledger-live/commit/ce4d9946d86cf15eb17a2c6c04acc6bf0c65ccac) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fit the receive network help dialog to its content and add a back button to return to the network list.

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

- [#25748](https://github.com/LedgerHQ/ledger-live/pull/25748) [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send the cause of wrapped device errors as `subErrorCause` on `deviceflow_failed` and `deviceflow_aborted`

- [#25853](https://github.com/LedgerHQ/ledger-live/pull/25853) [`f3d2841`](https://github.com/LedgerHQ/ledger-live/commit/f3d2841a52d3494a044b509d8db9317b1d877805) Thanks [@deepyjr](https://github.com/deepyjr)! - Add Enable platform dev tools and Exchange in Test Partner Mode to the Developer tab of the new Settings on desktop

- [#25629](https://github.com/LedgerHQ/ledger-live/pull/25629) [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-cardano by the coin config: the bridge takes a Context, the fee ratio and pool page size become required config fields, the Ledger pool ids an optional one, and an invalid value throws `CardanoInvalidConfigError`. The `pools` module, the default `coinConfig` export and `LEDGER_POOL_IDS` are removed: use `getLedgerPoolIds` from live-common or `getLedgerValidators` from `@ledgerhq/coin-cardano/tuning`.

- [#25728](https://github.com/LedgerHQ/ledger-live/pull/25728) [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1) Thanks [@KVNLS](https://github.com/KVNLS)! - Fix the new receive flow briefly showing an account data error left by an earlier read, or before the account status tells the account must onboard

- [#26026](https://github.com/LedgerHQ/ledger-live/pull/26026) [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add 8 px between rows in desktop settings sections.

- [#25923](https://github.com/LedgerHQ/ledger-live/pull/25923) [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Combine the custom lock-screen tester and graphical previews in the Settings Debug menu.

- [#25757](https://github.com/LedgerHQ/ledger-live/pull/25757) [`2ec75ab`](https://github.com/LedgerHQ/ledger-live/commit/2ec75ab9fc080755875fa1119831107e89903a89) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Hide the developer shortcuts of the top bar when the pre-release overlay toggle is on

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

- [#25829](https://github.com/LedgerHQ/ledger-live/pull/25829) [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Set the spacing between receive address actions to 16px on desktop and mobile.

- [#25983](https://github.com/LedgerHQ/ledger-live/pull/25983) [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add XRPL opt-in alert to old and new receive flows, show all digits in XRP reserve and fee amounts on desktop, rename "XRP Ledger" to "XRPL" in copy

- [#25998](https://github.com/LedgerHQ/ledger-live/pull/25998) [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the mobile Recover deeplinks environment switch and add padding around the desktop Debug search field.

- [#26131](https://github.com/LedgerHQ/ledger-live/pull/26131) [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove owner tags from the DevTools interface on desktop and mobile.

- [#26042](https://github.com/LedgerHQ/ledger-live/pull/26042) [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Search Debug settings by title with support for skipped letters and adjacent typos.

- [#26008](https://github.com/LedgerHQ/ledger-live/pull/26008) [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop mock account generator on its own settings page and highlight its actions.

- [#25895](https://github.com/LedgerHQ/ledger-live/pull/25895) [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d) Thanks [@KVNLS](https://github.com/KVNLS)! - Don't report an account's history as funds received on its first sync

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

- [#25722](https://github.com/LedgerHQ/ledger-live/pull/25722) [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive network help: the asset's name in the explanation, and no FAQ link, as in the final copy

- [#25721](https://github.com/LedgerHQ/ledger-live/pull/25721) [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive tracking: the address screen, verify, help, memo and infra warning pages, `flow` and `source` on every receive event, `close`, `addressverification_completed` and the `newReceiveFlow` flag as `newReceive`, as the tracking plan asks

- [#25760](https://github.com/LedgerHQ/ledger-live/pull/25760) [`2ea881a`](https://github.com/LedgerHQ/ledger-live/commit/2ea881ab30fc3d1c27d3f9d154363bb2d2e4a3c2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove unused Learn page staging URL developer setting

- [#25742](https://github.com/LedgerHQ/ledger-live/pull/25742) [`25e0724`](https://github.com/LedgerHQ/ledger-live/commit/25e072429014cbd8fcca052545a13572967e6558) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Ledger Sync Debugger developer tool.

- [#25812](https://github.com/LedgerHQ/ledger-live/pull/25812) [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Omit coin-module call duration when the process is suspended mid-call

- [#25859](https://github.com/LedgerHQ/ledger-live/pull/25859) [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Shrink the receive QR code card to 192px on desktop so the dialog no longer scrolls

- [#25941](https://github.com/LedgerHQ/ledger-live/pull/25941) [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.

- [#25839](https://github.com/LedgerHQ/ledger-live/pull/25839) [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df) Thanks [@deepyjr](https://github.com/deepyjr)! - Add Exchange dev mode to the Developer tab of the new Settings on desktop

- [#25863](https://github.com/LedgerHQ/ledger-live/pull/25863) [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Copy the address from a tap on the address text in the receive flow

- [#25886](https://github.com/LedgerHQ/ledger-live/pull/25886) [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort the tools of the Features and flows Debug category of the new Settings by title, with More features last

- [#26079](https://github.com/LedgerHQ/ledger-live/pull/26079) [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Open the desktop device onboarding QA tool from Features and flows in Settings Debug.

- [#25958](https://github.com/LedgerHQ/ledger-live/pull/25958) [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the Swiper debug tool from the mobile Debug menu

- [#25732](https://github.com/LedgerHQ/ledger-live/pull/25732) [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4) Thanks [@semeano](https://github.com/semeano)! - Show the network fee of the new send flow in the account's fees currency, so VeChain fees read in VTHO instead of VET

- [#25980](https://github.com/LedgerHQ/ledger-live/pull/25980) [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Group the device onboarding analytics traits under one `deviceOnboarding` object

- [#25956](https://github.com/LedgerHQ/ledger-live/pull/25956) [`d4eb62f`](https://github.com/LedgerHQ/ledger-live/commit/d4eb62f92fc47c0231de17090760ed9d917fd78b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Re.Pack (core and plugins) to 5.4.6 and Rspack to 2.3.4

- [#25955](https://github.com/LedgerHQ/ledger-live/pull/25955) [`3799900`](https://github.com/LedgerHQ/ledger-live/commit/3799900b1f81dc6919ced7b0bd64a53e112dd8c2) Thanks [@deepyjr](https://github.com/deepyjr)! - Redesign the clear cache banner with Lumen and show it in Settings › Experimental as soon as a setting needs a cache clear

- [#25725](https://github.com/LedgerHQ/ledger-live/pull/25725) [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRP token flows after dev review and update coin-xrp to 13.11.0

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030), [`662f05d`](https://github.com/LedgerHQ/ledger-live/commit/662f05df6053401312f368bfcde3af7a0946bbd1), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`f564386`](https://github.com/LedgerHQ/ledger-live/commit/f5643868cdce0eba381fa3e4d6218d834d5002b0), [`88c64e0`](https://github.com/LedgerHQ/ledger-live/commit/88c64e0b4f0610f983757527f64340584fbf0e28), [`ed14709`](https://github.com/LedgerHQ/ledger-live/commit/ed1470917b54ff3ff80559be85ca5b12be6ffd0f), [`e4e114a`](https://github.com/LedgerHQ/ledger-live/commit/e4e114ad7769c64f36d9cccf8aaefdd20774a4e5), [`7e1beb7`](https://github.com/LedgerHQ/ledger-live/commit/7e1beb73bd6adbd79f11da0bf93684e5d2755f21), [`3904c5a`](https://github.com/LedgerHQ/ledger-live/commit/3904c5abb08f92e4a4b451cbbf9c60f1b353364d), [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410), [`298fc24`](https://github.com/LedgerHQ/ledger-live/commit/298fc24348128b5821a9a84d5f10ecc20688bed1), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`c8c9bdc`](https://github.com/LedgerHQ/ledger-live/commit/c8c9bdc69ffd3db05ef43744c3bea00a605636e6), [`89cdb38`](https://github.com/LedgerHQ/ledger-live/commit/89cdb3844717b6dbd721f986000e28f137708c3e), [`f31d632`](https://github.com/LedgerHQ/ledger-live/commit/f31d6322331efa1dfc445ba7668106961ff9eff9), [`e47b700`](https://github.com/LedgerHQ/ledger-live/commit/e47b700ea62426ee716deb8c4c9f072593cb1946), [`82ebabd`](https://github.com/LedgerHQ/ledger-live/commit/82ebabdcc6cee498b879c09f024b6999fe160d2b), [`d5b9b47`](https://github.com/LedgerHQ/ledger-live/commit/d5b9b47d35246a919b1051c57b70255e79659cc1), [`a2340f8`](https://github.com/LedgerHQ/ledger-live/commit/a2340f8e1169056209e22c567bd1f94d91109a43), [`4f2e707`](https://github.com/LedgerHQ/ledger-live/commit/4f2e7077fb07200c33e3cf07c3bc3cad6d51a0c3), [`1b9c4bb`](https://github.com/LedgerHQ/ledger-live/commit/1b9c4bb29cdd686ea20468ef971d1f00b4a0742c), [`0b0c950`](https://github.com/LedgerHQ/ledger-live/commit/0b0c95088d265e065af54e95cd072938eb618b57), [`f8531dd`](https://github.com/LedgerHQ/ledger-live/commit/f8531dd14467e4a0e2c83ae01e2d8f2d5f839cd9), [`fcc8d47`](https://github.com/LedgerHQ/ledger-live/commit/fcc8d47bed77b1207f0b3a85d7e13c748a3c4fa0), [`e4499b2`](https://github.com/LedgerHQ/ledger-live/commit/e4499b21bb2b441ec11004e617f5dfd4c16cb549), [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117), [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79), [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9), [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`908df8c`](https://github.com/LedgerHQ/ledger-live/commit/908df8c591114da94134958b4107834c584105fc), [`c527b4d`](https://github.com/LedgerHQ/ledger-live/commit/c527b4df1d6c89f94986b70147c468274a3aad9a), [`bc04a54`](https://github.com/LedgerHQ/ledger-live/commit/bc04a546019afe6c35f60e2c5d42134870bbf3d2), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`51c3011`](https://github.com/LedgerHQ/ledger-live/commit/51c3011b76f096a4d9ac662001e5b23e27726fff), [`c0846e4`](https://github.com/LedgerHQ/ledger-live/commit/c0846e4e59960d77486a58280fc6f312bb6cb4bc), [`aac5cc3`](https://github.com/LedgerHQ/ledger-live/commit/aac5cc3e830eebf484d066b14ee29ad113906fa0), [`b2adf7b`](https://github.com/LedgerHQ/ledger-live/commit/b2adf7b8d0f95b1301a80d0e68266bc2d78be27b), [`4660645`](https://github.com/LedgerHQ/ledger-live/commit/466064517e03a8b249d062e5ce8076c6db7420e9), [`d3aca11`](https://github.com/LedgerHQ/ledger-live/commit/d3aca118c0a0a97329419e072761c3918fd8c6cf), [`1770970`](https://github.com/LedgerHQ/ledger-live/commit/17709708077c0e602fb6778aa2b306bb2796dc71), [`228069e`](https://github.com/LedgerHQ/ledger-live/commit/228069ec82529ea7cb3e969b0e2018df420fdd13), [`62ba950`](https://github.com/LedgerHQ/ledger-live/commit/62ba950aeaef487f71f11c679ed2f457276b77d4), [`c0b53af`](https://github.com/LedgerHQ/ledger-live/commit/c0b53afffbdd42416c40230390740b3c3940edd9), [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665), [`eea2ba7`](https://github.com/LedgerHQ/ledger-live/commit/eea2ba72d82219edd40774411dc79d94bbe58646), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`003bd56`](https://github.com/LedgerHQ/ledger-live/commit/003bd56dd5fec7e439c5a3cfb0387f130a363055), [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0), [`67682d8`](https://github.com/LedgerHQ/ledger-live/commit/67682d87ace4fe6df3a5257c17bd020356d7b658), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`9631c52`](https://github.com/LedgerHQ/ledger-live/commit/9631c52593e4b95eae4c9a309ae2c5267831f2bc), [`8394ae1`](https://github.com/LedgerHQ/ledger-live/commit/8394ae19a2ddaa4563c5935352e79925068c3b39), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`6c028af`](https://github.com/LedgerHQ/ledger-live/commit/6c028af3b4ded33cf7160ba59047289fe0b99949), [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`5fa1414`](https://github.com/LedgerHQ/ledger-live/commit/5fa14140b213e8d9a3fb8dfdfd9a52df0fd2e8fa), [`cf34ca9`](https://github.com/LedgerHQ/ledger-live/commit/cf34ca9f52ccb3cfaf640ed561810d504f194f49), [`04aa218`](https://github.com/LedgerHQ/ledger-live/commit/04aa218377cf6dfe34bf15bd1d9238d65f9bf864), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`6a89b50`](https://github.com/LedgerHQ/ledger-live/commit/6a89b5081acc114d22865bb6d750faa3957b9644), [`b1f134d`](https://github.com/LedgerHQ/ledger-live/commit/b1f134d3ae436fd3e52d41050518a6362c4e128a), [`9c60745`](https://github.com/LedgerHQ/ledger-live/commit/9c60745667231c8ea793f606f085ee22df8b5523), [`2cd2de8`](https://github.com/LedgerHQ/ledger-live/commit/2cd2de8966a7bf4295483e42efcd75e1b52aef7c), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf), [`5f01d97`](https://github.com/LedgerHQ/ledger-live/commit/5f01d976ded8551013a5a085312dd3abf55e188d), [`487a158`](https://github.com/LedgerHQ/ledger-live/commit/487a158b7d50d8f1fa8d50c53ae7f17bffd07626), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967), [`8de0801`](https://github.com/LedgerHQ/ledger-live/commit/8de08015228d951da2b946cc8220eb0fb7b69cc6), [`4367a45`](https://github.com/LedgerHQ/ledger-live/commit/4367a453b76078e5d333ddc9b48b3515a112bbcc), [`14dc217`](https://github.com/LedgerHQ/ledger-live/commit/14dc217679812ec3d71510a6aa6ca93c4865f853), [`73f5822`](https://github.com/LedgerHQ/ledger-live/commit/73f582223511882c1214e0c3996e234ae7d6bfdc), [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653), [`d996768`](https://github.com/LedgerHQ/ledger-live/commit/d99676852b6f066fd3b2f8bffbd5385632ac9321), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`01829a4`](https://github.com/LedgerHQ/ledger-live/commit/01829a4cbd8768b5ec516aae902b851985af22d0), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`837e9d9`](https://github.com/LedgerHQ/ledger-live/commit/837e9d9c2aba726a29a147bef9737182ef3c4a4d), [`b721c45`](https://github.com/LedgerHQ/ledger-live/commit/b721c454853aacf8339872d9eba02746ee7464b7), [`ac8dded`](https://github.com/LedgerHQ/ledger-live/commit/ac8dded10e3c732c084b3cffcadd717e7d9d595e), [`73f6d3d`](https://github.com/LedgerHQ/ledger-live/commit/73f6d3dec356d54f90491eeccac5a948bb1fb29f), [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af), [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b), [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81), [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`e8185d4`](https://github.com/LedgerHQ/ledger-live/commit/e8185d45d29dde81be2d3d3c82d47bf1af7d7ced), [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a), [`33b15e0`](https://github.com/LedgerHQ/ledger-live/commit/33b15e01af19278aaa695043abb0ee6a8eed426f), [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c), [`2e4a6ce`](https://github.com/LedgerHQ/ledger-live/commit/2e4a6ce2608d71ad03970d9c40848686c28868d5), [`35da0d1`](https://github.com/LedgerHQ/ledger-live/commit/35da0d1527d0e7e98ee67f44a9e73968df18e1c4), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2), [`aee7650`](https://github.com/LedgerHQ/ledger-live/commit/aee7650681ab40a3ae21aec1363bce9355b4d623), [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c), [`be76c57`](https://github.com/LedgerHQ/ledger-live/commit/be76c57ae2d85a2f357ef904dc080906a5802258), [`dc864cb`](https://github.com/LedgerHQ/ledger-live/commit/dc864cb6c35d863fd3690168ff9fbf7cac55da5f), [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26), [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b), [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518), [`a58f6e8`](https://github.com/LedgerHQ/ledger-live/commit/a58f6e88bbe50d3bb6f34c511b8577066f2ce8f2), [`9d55d20`](https://github.com/LedgerHQ/ledger-live/commit/9d55d20d93a3a85b4fff153896567f6a4841d16a), [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a), [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295), [`5cc4f9f`](https://github.com/LedgerHQ/ledger-live/commit/5cc4f9ff7073a3891e1114cb4d56da79dc6b4cf0), [`0c685b3`](https://github.com/LedgerHQ/ledger-live/commit/0c685b3f9cbeae460baff7781641aac18fc3ef38), [`6de318c`](https://github.com/LedgerHQ/ledger-live/commit/6de318c4984fa8922d01bd6b161e03adf798f454), [`cc7893d`](https://github.com/LedgerHQ/ledger-live/commit/cc7893d2155a5bbffa7b579310357990d2664ee4), [`eeeccd1`](https://github.com/LedgerHQ/ledger-live/commit/eeeccd1bf9905fda038fb4d6b288a795ef893b1a), [`a1d64cf`](https://github.com/LedgerHQ/ledger-live/commit/a1d64cf215805cb723377bda48a29898f4176303), [`dfa344d`](https://github.com/LedgerHQ/ledger-live/commit/dfa344d8aaec0c33d0df10293f6975fdd1e0d5a7), [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6), [`b917512`](https://github.com/LedgerHQ/ledger-live/commit/b9175123159dd6cf3e116089dd8ffdcc88d8fb86), [`48a64a6`](https://github.com/LedgerHQ/ledger-live/commit/48a64a67519456b1fb0425feb294097c391d2a96), [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf), [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed), [`743eca2`](https://github.com/LedgerHQ/ledger-live/commit/743eca25539f7d63bccbcef638a1087ffd4305ff), [`047bcb1`](https://github.com/LedgerHQ/ledger-live/commit/047bcb1763894f2daed069df8215451dc9c92b45), [`f92a5c6`](https://github.com/LedgerHQ/ledger-live/commit/f92a5c6fd8f410d9f116e3a113a9f6cd695d592a), [`d541768`](https://github.com/LedgerHQ/ledger-live/commit/d5417687f636f347d3356aec07034939115da6eb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791), [`f3d2841`](https://github.com/LedgerHQ/ledger-live/commit/f3d2841a52d3494a044b509d8db9317b1d877805), [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362), [`61b0581`](https://github.com/LedgerHQ/ledger-live/commit/61b05814db6e9bfbe8d85a18a5a3b3df4753dcde), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b), [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1), [`58327e2`](https://github.com/LedgerHQ/ledger-live/commit/58327e26f0db58a51531a0eafc37a526308fe4b2), [`87dfd43`](https://github.com/LedgerHQ/ledger-live/commit/87dfd434f63b2ee172fe265fdf356265f2b666f7), [`db6320e`](https://github.com/LedgerHQ/ledger-live/commit/db6320ea27d9fd4c5a6ebdbd18d7635462a53bc5), [`bc5d6f8`](https://github.com/LedgerHQ/ledger-live/commit/bc5d6f82aae6f1b6015976197c3b35646fdfd40f), [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`fb7fa7d`](https://github.com/LedgerHQ/ledger-live/commit/fb7fa7dfc1a280b0cfbdc83cd93ef94f1ab1f424), [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14), [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c), [`91e456d`](https://github.com/LedgerHQ/ledger-live/commit/91e456da0a257bbeb27cec8a1a4c4a0d6c51a643), [`8de9286`](https://github.com/LedgerHQ/ledger-live/commit/8de9286c4db1c24475b1183d86bb63a97858d5ba), [`c9efb17`](https://github.com/LedgerHQ/ledger-live/commit/c9efb17892b2c4288b0edafe015d2573ec626586), [`2db9b45`](https://github.com/LedgerHQ/ledger-live/commit/2db9b45276759c2842e7a732dbdedd38dcc2a59c), [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d), [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb), [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6), [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e), [`ba8332d`](https://github.com/LedgerHQ/ledger-live/commit/ba8332df03fb9458b7f5fde7214cd3bacfef80ac), [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037), [`07da198`](https://github.com/LedgerHQ/ledger-live/commit/07da198616d459ca2bbd32687d46df4a39d9bb5f), [`0c365b8`](https://github.com/LedgerHQ/ledger-live/commit/0c365b800e244b8f73f76c5c59bd8470aae62b56), [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e), [`d238b47`](https://github.com/LedgerHQ/ledger-live/commit/d238b4767e2520de49837d0020eee8bd8cfdb124), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe), [`a326635`](https://github.com/LedgerHQ/ledger-live/commit/a32663550d29f28ef8b5cb2750ae74aa70e71aa9), [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a), [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6), [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6), [`b61deec`](https://github.com/LedgerHQ/ledger-live/commit/b61deec217a7c3ee9d714921aeb018481b6805df), [`3a10634`](https://github.com/LedgerHQ/ledger-live/commit/3a10634324f5f511e3dae317172fcc5149a981ae), [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c), [`2a5c7a0`](https://github.com/LedgerHQ/ledger-live/commit/2a5c7a00f9ebf8a98e6574364b2207d454de0624), [`7dff3ea`](https://github.com/LedgerHQ/ledger-live/commit/7dff3eae90ba1f55a3bdd384418227096561a15a), [`c4f5570`](https://github.com/LedgerHQ/ledger-live/commit/c4f5570826d0448f7217c42a2b732124dedcc7a3), [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4), [`bb78ca1`](https://github.com/LedgerHQ/ledger-live/commit/bb78ca13ce78720cba2c5682f15904522133223c), [`081802e`](https://github.com/LedgerHQ/ledger-live/commit/081802e5daa62da5fbab42fad4b74f0b77eb9153), [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5), [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592), [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7)]:
  - @domain/entity-interest-rate@0.4.0-next.0
  - @domain/entity-aggregated-asset@0.5.0-next.0
  - @domain/api-aggregated-assets@0.9.0-next.0
  - @shared/api-services@0.15.0-next.0
  - @features/platform-aggregated-assets@0.8.0-next.0
  - @features/flow-account-analytics@0.4.0-next.0
  - @ledgerhq/asset-detail@0.14.0-next.0
  - @features/flow-pay-card-auth@0.15.0-next.0
  - @features/flow-device-os-update@0.5.0-next.0
  - @features/flow-pay-card-details@0.13.0-next.0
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
  - @shared/feature-flags@0.34.0-next.0
  - @devtools/bindings@0.19.0-next.0
  - @features/flow-account-detail-hero@0.7.0-next.0
  - @features/flow-contacts-detail@0.7.0-next.0
  - @features/flow-contacts-list@0.14.0-next.0
  - @features/flow-history-export@0.4.0-next.0
  - @features/flow-pay-balance@0.13.0-next.0
  - @features/flow-pay-card-assets@0.9.0-next.0
  - @features/flow-pay-contact@0.12.0-next.0
  - @features/platform-assets-table@0.5.0-next.0
  - @features/platform-style@0.7.0-next.0
  - @shared/ui-info-state@0.10.0-next.0
  - @shared/env@0.15.0-next.0
  - @ledgerhq/live-common@39.0.0-next.0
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
  - @ledgerhq/types-live@7.0.0-next.0
  - @shared/auth@0.10.0-next.0
  - @domain/entity-account@0.6.0-next.0
  - @devtools/shell@0.17.0-next.0
  - @features/platform-coin-observability@0.4.0-next.0
  - @ledgerhq/live-dmk-desktop@0.29.0-next.0
  - @ledgerhq/transaction-observability@0.9.0-next.0
  - @features/platform-contacts@0.14.0-next.0
  - @ledgerhq/coin-canton@4.1.0-next.0
  - @ledgerhq/coin-cardano@4.0.0-next.0
  - @ledgerhq/coin-filecoin@3.2.0-next.0
  - @features/flow-account-detail@0.7.0-next.0
  - @features/platform-account-add@0.2.0-next.0
  - @features/platform-intent-complete-accounts@0.2.0-next.0
  - @domain/entity-contact@0.14.0-next.0
  - @features/flow-contacts-delete-address@0.5.0-next.0
  - @features/flow-contacts-delete-contact@0.6.0-next.0
  - @features/flow-contacts-edit-address@0.9.0-next.0
  - @features/flow-contacts-edit-contact@0.10.0-next.0
  - @features/flow-pay-bank-transfer@0.7.0-next.0
  - @features/flow-pay-card-transactions@0.9.0-next.0
  - @features/flow-pay-card-widget@0.9.0-next.0
  - @features/flow-pay-deposit@0.8.0-next.0
  - @ledgerhq/coin-zcash@1.4.0-next.0
  - @ledgerhq/coin-concordium@3.0.0-next.0
  - @ledgerhq/asset-aggregation@0.20.2-next.0
  - @domain/api-card-management@0.10.2-next.0
  - @domain/api-currency-fiat@0.6.2-next.0
  - @domain/api-currency-token@0.9.2-next.0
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
  - @domain/entity-network@0.2.1-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.2-next.0
  - @ledgerhq/live-signer-tron@0.2.9-next.0
  - @features/flow-account-detail-balance-summary@0.1.1-next.0
  - @features/flow-account-detail-delegations@0.4.1-next.0
  - @features/flow-fear-and-greed@0.7.1-next.0
  - @domain/entity-account-alias@0.3.2-next.0
  - @domain/entity-account-data@0.7.1-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-analytics-consent@0.2.17-next.0
  - @features/flow-app-availability@0.4.2-next.0
  - @features/flow-contacts-add-contact@0.10.5-next.0
  - @features/flow-contacts-introduction@1.7.0
  - @ledgerhq/wallet-btc@2.0.0
  - @features/platform-content-ab-tests@0.2.8-next.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
