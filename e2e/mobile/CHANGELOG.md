# ledger-live-mobile-e2e-tests

## 0.50.0

### Minor Changes

- [#26280](https://github.com/LedgerHQ/ledger-live/pull/26280) [`9742171`](https://github.com/LedgerHQ/ledger-live/commit/9742171461fc2e22b3a3bba4c5b29c1f58909e20) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Add an Aleo public send E2E through the new send flow

## 0.50.0-next.0

### Minor Changes

- [#26280](https://github.com/LedgerHQ/ledger-live/pull/26280) [`9742171`](https://github.com/LedgerHQ/ledger-live/commit/9742171461fc2e22b3a3bba4c5b29c1f58909e20) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Add an Aleo public send E2E through the new send flow

## 0.49.0

### Minor Changes

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25818](https://github.com/LedgerHQ/ledger-live/pull/25818) [`08533ed`](https://github.com/LedgerHQ/ledger-live/commit/08533ed3b5f9317112a16555a434b606c926a1f1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a new-receive preset to desktop and mobile E2E runs and keep the legacy receive flow enabled by default.

## 0.49.0-next.0

### Minor Changes

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25818](https://github.com/LedgerHQ/ledger-live/pull/25818) [`08533ed`](https://github.com/LedgerHQ/ledger-live/commit/08533ed3b5f9317112a16555a434b606c926a1f1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a new-receive preset to desktop and mobile E2E runs and keep the legacy receive flow enabled by default.

## 0.48.0

### Minor Changes

- [#24857](https://github.com/LedgerHQ/ledger-live/pull/24857) [`0c27a22`](https://github.com/LedgerHQ/ledger-live/commit/0c27a2258495561c27bb7f13713f382cb02f29f1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The account page object opens Receive and Send through the Transfer drawer when the accountDetail flag is on

- [#25014](https://github.com/LedgerHQ/ledger-live/pull/25014) [`f2177fe`](https://github.com/LedgerHQ/ledger-live/commit/f2177fe626a85a3b394c61f355393db346ce5df2) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Skip the mobile add-account tests on Nano S for currencies with no Nano S coverage, such as SUI.

## 0.48.0-next.0

### Minor Changes

- [#24857](https://github.com/LedgerHQ/ledger-live/pull/24857) [`0c27a22`](https://github.com/LedgerHQ/ledger-live/commit/0c27a2258495561c27bb7f13713f382cb02f29f1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The account page object opens Receive and Send through the Transfer drawer when the accountDetail flag is on

- [#25014](https://github.com/LedgerHQ/ledger-live/pull/25014) [`f2177fe`](https://github.com/LedgerHQ/ledger-live/commit/f2177fe626a85a3b394c61f355393db346ce5df2) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Skip the mobile add-account tests on Nano S for currencies with no Nano S coverage, such as SUI.

## 0.47.0

### Minor Changes

- [#24805](https://github.com/LedgerHQ/ledger-live/pull/24805) [`67678ff`](https://github.com/LedgerHQ/ledger-live/commit/67678ffe12a079fefc5d65489da11e59267284ad) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add an `account-detail` feature flag preset to run the e2e on demand with the accountDetail flag on, the account page object follows the flag

- [#24483](https://github.com/LedgerHQ/ledger-live/pull/24483) [`c5b9753`](https://github.com/LedgerHQ/ledger-live/commit/c5b9753c0f384cfe385cf8add602226401da960f) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Wait for a Speculinho slot when it is at capacity instead of failing the test, send the origin of each acquire, and release a desktop Speculos that never became ready

## 0.47.0-next.0

### Minor Changes

- [#24805](https://github.com/LedgerHQ/ledger-live/pull/24805) [`67678ff`](https://github.com/LedgerHQ/ledger-live/commit/67678ffe12a079fefc5d65489da11e59267284ad) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add an `account-detail` feature flag preset to run the e2e on demand with the accountDetail flag on, the account page object follows the flag

- [#24483](https://github.com/LedgerHQ/ledger-live/pull/24483) [`c5b9753`](https://github.com/LedgerHQ/ledger-live/commit/c5b9753c0f384cfe385cf8add602226401da960f) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Wait for a Speculinho slot when it is at capacity instead of failing the test, send the origin of each acquire, and release a desktop Speculos that never became ready

## 0.46.0

### Minor Changes

- [#24406](https://github.com/LedgerHQ/ledger-live/pull/24406) [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show aggregated assets and drop the lwmWallet40 aggregatedAssets param

- [#24448](https://github.com/LedgerHQ/ledger-live/pull/24448) [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show asset discoverability and drop the lwmWallet40 assetDiscoverability param

- [#24347](https://github.com/LedgerHQ/ledger-live/pull/24347) [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show the mobile asset section and drop the lwmWallet40 assetSection param

- [#24202](https://github.com/LedgerHQ/ledger-live/pull/24202) [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show mobile My Wallet and drop the lwmWallet40 myWallet param

- [#23473](https://github.com/LedgerHQ/ledger-live/pull/23473) [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624) Thanks [@ishaba](https://github.com/ishaba)! - Keep a paid Tronify rental in mind after Send is closed: a reopened USDT send no longer offers a second rental while the energy is arriving, tells the user it is on its way, and re-estimates the fee on the amount step once it lands. Add the mobile E2E for the Tronify sponsored send. InfoState gives its description a testID derived from its own

- [#24159](https://github.com/LedgerHQ/ledger-live/pull/24159) [`88d4ca7`](https://github.com/LedgerHQ/ledger-live/commit/88d4ca7fde2bece3d23708748a5c93ff570bb09d) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Check R2 before E2E tests and lock on the machine only when it fails, with a fixed number of lock deferral passes

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

## 0.46.0-next.0

### Minor Changes

- [#24406](https://github.com/LedgerHQ/ledger-live/pull/24406) [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show aggregated assets and drop the lwmWallet40 aggregatedAssets param

- [#24448](https://github.com/LedgerHQ/ledger-live/pull/24448) [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show asset discoverability and drop the lwmWallet40 assetDiscoverability param

- [#24347](https://github.com/LedgerHQ/ledger-live/pull/24347) [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show the mobile asset section and drop the lwmWallet40 assetSection param

- [#24202](https://github.com/LedgerHQ/ledger-live/pull/24202) [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show mobile My Wallet and drop the lwmWallet40 myWallet param

- [#23473](https://github.com/LedgerHQ/ledger-live/pull/23473) [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624) Thanks [@ishaba](https://github.com/ishaba)! - Keep a paid Tronify rental in mind after Send is closed: a reopened USDT send no longer offers a second rental while the energy is arriving, tells the user it is on its way, and re-estimates the fee on the amount step once it lands. Add the mobile E2E for the Tronify sponsored send. InfoState gives its description a testID derived from its own

- [#24159](https://github.com/LedgerHQ/ledger-live/pull/24159) [`88d4ca7`](https://github.com/LedgerHQ/ledger-live/commit/88d4ca7fde2bece3d23708748a5c93ff570bb09d) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Check R2 before E2E tests and lock on the machine only when it fails, with a fixed number of lock deferral passes

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

## 0.45.0

### Minor Changes

- [#24060](https://github.com/LedgerHQ/ledger-live/pull/24060) [`a63497d`](https://github.com/LedgerHQ/ledger-live/commit/a63497d0449ffb0e270f3f1d1d738e6b6ab540d3) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Migrate the settings, help, app lock and Ledger Sync page objects to typed element handles, and add a native handle method that types text without pressing Enter.

- [#23968](https://github.com/LedgerHQ/ledger-live/pull/23968) [`63e1579`](https://github.com/LedgerHQ/ledger-live/commit/63e1579694daf9e0e43f5932cf4d190d275efb23) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Add typed element handles that wait for an element before acting, and migrate the new send flow and earn v2 dashboard page objects to them.

## 0.45.0-next.0

### Minor Changes

- [#24060](https://github.com/LedgerHQ/ledger-live/pull/24060) [`a63497d`](https://github.com/LedgerHQ/ledger-live/commit/a63497d0449ffb0e270f3f1d1d738e6b6ab540d3) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Migrate the settings, help, app lock and Ledger Sync page objects to typed element handles, and add a native handle method that types text without pressing Enter.

- [#23968](https://github.com/LedgerHQ/ledger-live/pull/23968) [`63e1579`](https://github.com/LedgerHQ/ledger-live/commit/63e1579694daf9e0e43f5932cf4d190d275efb23) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Add typed element handles that wait for an element before acting, and migrate the new send flow and earn v2 dashboard page objects to them.

## 0.44.0

### Minor Changes

- [#23657](https://github.com/LedgerHQ/ledger-live/pull/23657) [`ccc2a93`](https://github.com/LedgerHQ/ledger-live/commit/ccc2a9331940444da253ac8b0c98d9c13a9b7772) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Use named parameters (options object) in runSendInvalidAddressTest, and show "no error message" in the empty address test title.

- [#23747](https://github.com/LedgerHQ/ledger-live/pull/23747) [`aa1562e`](https://github.com/LedgerHQ/ledger-live/commit/aa1562e7e4982a5e1cf31d8f3297fcda82783d3a) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Use named parameters (options object) in verifyStakeOperationDetailsInfo and verifyAppValidationStakeInfo.

- [#23694](https://github.com/LedgerHQ/ledger-live/pull/23694) [`1d1837f`](https://github.com/LedgerHQ/ledger-live/commit/1d1837f195badccf33f54a39ee82d91b883415cb) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Wait for the earn asset row before asserting it exists in verifyAssetReadyToEarn, fixing flaky Earn v2 inline add account tests.

- [#23286](https://github.com/LedgerHQ/ledger-live/pull/23286) [`b78e207`](https://github.com/LedgerHQ/ledger-live/commit/b78e207f1c45bd98b215bcd085e4e3af961a275f) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover on-device contact rename in mobile E2E against the mock server, and let device intents discover that transport.

- [#23720](https://github.com/LedgerHQ/ledger-live/pull/23720) [`10be9ea`](https://github.com/LedgerHQ/ledger-live/commit/10be9ea45ed5b42babf40a11a0277fce79620ae6) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Move the token approval swaps to Ethereum 5 and revoke a token allowance only when it is too small

- [#23330](https://github.com/LedgerHQ/ledger-live/pull/23330) [`fcdd599`](https://github.com/LedgerHQ/ledger-live/commit/fcdd5998da0bb2b7d32015d1267e9ca50716a574) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Serialize e2e broadcasts per on-chain account across CI machines with an R2-backed lock

## 0.44.0-next.0

### Minor Changes

- [#23657](https://github.com/LedgerHQ/ledger-live/pull/23657) [`ccc2a93`](https://github.com/LedgerHQ/ledger-live/commit/ccc2a9331940444da253ac8b0c98d9c13a9b7772) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Use named parameters (options object) in runSendInvalidAddressTest, and show "no error message" in the empty address test title.

- [#23747](https://github.com/LedgerHQ/ledger-live/pull/23747) [`aa1562e`](https://github.com/LedgerHQ/ledger-live/commit/aa1562e7e4982a5e1cf31d8f3297fcda82783d3a) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Use named parameters (options object) in verifyStakeOperationDetailsInfo and verifyAppValidationStakeInfo.

- [#23694](https://github.com/LedgerHQ/ledger-live/pull/23694) [`1d1837f`](https://github.com/LedgerHQ/ledger-live/commit/1d1837f195badccf33f54a39ee82d91b883415cb) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Wait for the earn asset row before asserting it exists in verifyAssetReadyToEarn, fixing flaky Earn v2 inline add account tests.

- [#23286](https://github.com/LedgerHQ/ledger-live/pull/23286) [`b78e207`](https://github.com/LedgerHQ/ledger-live/commit/b78e207f1c45bd98b215bcd085e4e3af961a275f) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover on-device contact rename in mobile E2E against the mock server, and let device intents discover that transport.

- [#23720](https://github.com/LedgerHQ/ledger-live/pull/23720) [`10be9ea`](https://github.com/LedgerHQ/ledger-live/commit/10be9ea45ed5b42babf40a11a0277fce79620ae6) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Move the token approval swaps to Ethereum 5 and revoke a token allowance only when it is too small

- [#23330](https://github.com/LedgerHQ/ledger-live/pull/23330) [`fcdd599`](https://github.com/LedgerHQ/ledger-live/commit/fcdd5998da0bb2b7d32015d1267e9ca50716a574) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Serialize e2e broadcasts per on-chain account across CI machines with an R2-backed lock

## 0.43.0

### Minor Changes

- [#23180](https://github.com/LedgerHQ/ledger-live/pull/23180) [`519d317`](https://github.com/LedgerHQ/ledger-live/commit/519d317de3d15fcc3c5094c8b513633d679891bb) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Retry a failed E2E test once on CI instead of twice. Desktop records video only on the last retry of a test that already failed, so a run without retries records none.

- [#23456](https://github.com/LedgerHQ/ledger-live/pull/23456) [`dacaf0a`](https://github.com/LedgerHQ/ledger-live/commit/dacaf0aa3165455b0d1f4cdd0dabe711668bb86c) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Disable Detox synchronization while the Buy/Sell deeplink opens the live app webview, so the busy network no longer hangs the wait. Give the native wait's hard timeout headroom past its own timeout so it stops abandoning in-flight calls, and drop unused `async` from the bridge `setFeatureFlag` and the buy/sell and deposit test factories.

- [#23301](https://github.com/LedgerHQ/ledger-live/pull/23301) [`8366c55`](https://github.com/LedgerHQ/ledger-live/commit/8366c557f49390150e9f6695c9239ff875e92fee) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Send from each Bitcoin derivation's own account in the send E2E tests, so the legacy, segwit, native segwit and taproot tests no longer race for one account's UTXO. Desktop new send flow tests now fail as soon as the flow ends on an error or info screen instead of after the 41s expect timeout.

- [#23410](https://github.com/LedgerHQ/ledger-live/pull/23410) [`65e90bb`](https://github.com/LedgerHQ/ledger-live/commit/65e90bb3973a012eb34969e461e2aad9d7718aac) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Skip on Nano S the mobile E2E tests that Desktop already skips there: SUI, VET, HBAR and ALEO tests, plus EGLD and SEI delegate, CELO lock and vote and CCD send. Desktop and Mobile now read the currencies with no Nano S coverage from one list in `@ledgerhq/live-e2e-shared`.

- [#22756](https://github.com/LedgerHQ/ledger-live/pull/22756) [`2e198e2`](https://github.com/LedgerHQ/ledger-live/commit/2e198e2394723873a79e56635cfe21a2ab763454) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover opening a card transaction from the mobile Wallet history

- [#23220](https://github.com/LedgerHQ/ledger-live/pull/23220) [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Support protected Speculinho sessions in E2E. Speculos transports take the session's `bearerToken` (`SpeculosHttpTransportOpts`, `SpeculosSessionTarget`, the mobile `SpeculosTarget`; `DeviceManagementKitTransportSpeculos` and the desktop transport default to `SPECULOS_SESSION_TOKEN`) and keep a separate DMK per token. E2E acquires sessions with `protected: true` and authenticates every operator and Speculos request; the mobile e2e bridge passes the token to the app and now requires a per-run connection token. Bumps `@ledgerhq/device-transport-kit-speculos` to 1.3.0 and `@ledgerhq/speculos-device-controller` to 0.4.0.

- [#23470](https://github.com/LedgerHQ/ledger-live/pull/23470) [`ba07b05`](https://github.com/LedgerHQ/ledger-live/commit/ba07b0562bf91bb0e5468d4806bc5d7781785248) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Watch the Speculos screen during local E2E runs: `SPECULOS_SCREEN=web` opens the Speculos web page (through a local proxy that adds the Speculinho session token), `SPECULOS_SCREEN=vnc` a VNC viewer (through a local bridge to the Speculinho VNC websocket). Ignored in CI. Local Docker Speculos now always runs its VNC server, bound to 127.0.0.1.

## 0.43.0-next.0

### Minor Changes

- [#23180](https://github.com/LedgerHQ/ledger-live/pull/23180) [`519d317`](https://github.com/LedgerHQ/ledger-live/commit/519d317de3d15fcc3c5094c8b513633d679891bb) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Retry a failed E2E test once on CI instead of twice. Desktop records video only on the last retry of a test that already failed, so a run without retries records none.

- [#23456](https://github.com/LedgerHQ/ledger-live/pull/23456) [`dacaf0a`](https://github.com/LedgerHQ/ledger-live/commit/dacaf0aa3165455b0d1f4cdd0dabe711668bb86c) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Disable Detox synchronization while the Buy/Sell deeplink opens the live app webview, so the busy network no longer hangs the wait. Give the native wait's hard timeout headroom past its own timeout so it stops abandoning in-flight calls, and drop unused `async` from the bridge `setFeatureFlag` and the buy/sell and deposit test factories.

- [#23301](https://github.com/LedgerHQ/ledger-live/pull/23301) [`8366c55`](https://github.com/LedgerHQ/ledger-live/commit/8366c557f49390150e9f6695c9239ff875e92fee) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Send from each Bitcoin derivation's own account in the send E2E tests, so the legacy, segwit, native segwit and taproot tests no longer race for one account's UTXO. Desktop new send flow tests now fail as soon as the flow ends on an error or info screen instead of after the 41s expect timeout.

- [#23410](https://github.com/LedgerHQ/ledger-live/pull/23410) [`65e90bb`](https://github.com/LedgerHQ/ledger-live/commit/65e90bb3973a012eb34969e461e2aad9d7718aac) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Skip on Nano S the mobile E2E tests that Desktop already skips there: SUI, VET, HBAR and ALEO tests, plus EGLD and SEI delegate, CELO lock and vote and CCD send. Desktop and Mobile now read the currencies with no Nano S coverage from one list in `@ledgerhq/live-e2e-shared`.

- [#22756](https://github.com/LedgerHQ/ledger-live/pull/22756) [`2e198e2`](https://github.com/LedgerHQ/ledger-live/commit/2e198e2394723873a79e56635cfe21a2ab763454) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover opening a card transaction from the mobile Wallet history

- [#23220](https://github.com/LedgerHQ/ledger-live/pull/23220) [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Support protected Speculinho sessions in E2E. Speculos transports take the session's `bearerToken` (`SpeculosHttpTransportOpts`, `SpeculosSessionTarget`, the mobile `SpeculosTarget`; `DeviceManagementKitTransportSpeculos` and the desktop transport default to `SPECULOS_SESSION_TOKEN`) and keep a separate DMK per token. E2E acquires sessions with `protected: true` and authenticates every operator and Speculos request; the mobile e2e bridge passes the token to the app and now requires a per-run connection token. Bumps `@ledgerhq/device-transport-kit-speculos` to 1.3.0 and `@ledgerhq/speculos-device-controller` to 0.4.0.

- [#23470](https://github.com/LedgerHQ/ledger-live/pull/23470) [`ba07b05`](https://github.com/LedgerHQ/ledger-live/commit/ba07b0562bf91bb0e5468d4806bc5d7781785248) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Watch the Speculos screen during local E2E runs: `SPECULOS_SCREEN=web` opens the Speculos web page (through a local proxy that adds the Speculinho session token), `SPECULOS_SCREEN=vnc` a VNC viewer (through a local bridge to the Speculinho VNC websocket). Ignored in CI. Local Docker Speculos now always runs its VNC server, bound to 127.0.0.1.

## 0.42.0

### Minor Changes

- [#21734](https://github.com/LedgerHQ/ledger-live/pull/21734) [`6b4ea77`](https://github.com/LedgerHQ/ledger-live/commit/6b4ea7724fc9c4e00cff1ecbab548e7d95c96687) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add mobile Borrow E2E coverage for full repay (B2CQA-6073) and withdraw collateral (B2CQA-6080), closing the LLD/LLM parity gap on those keys (QAA-1477). Open loan, repay and withdraw now share one spec, and each resets the ERC-20 allowance its approval step needs, with the spender resolved from the partner's own action.

  The borrow driver now enables blind signing on touch devices, and a partner 5xx is retried only on read endpoints, so a lost response can no longer leave a second action behind. It pads gas limits so a call no longer runs out of gas when state moves before inclusion. Mobile and desktop now wait for each on-chain step to land before starting the next, so the app never reuses a nonce still in flight, and each test waits for the partner to index its outcome before cleanup touches the account. A detox retry also skips the describe blocks it has nothing to rerun instead of repeating their on-chain setup. On desktop, waiting for the device validation screen now gets the same budget as the sign modal, since the partner prepares each transaction server-side.

- [#23083](https://github.com/LedgerHQ/ledger-live/pull/23083) [`4c28d72`](https://github.com/LedgerHQ/ledger-live/commit/4c28d726d50493ed3967c1a7eb84392442dfbeb9) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@ledgerhq/ledger-key-ring-protocol`, `@ledgerhq/hw-ledger-key-ring-protocol` to 1.0.0 and `@ledgerhq/evm-tools` to 2.0.0 (ts-libs). No API change.

- [#22751](https://github.com/LedgerHQ/ledger-live/pull/22751) [`863c7e4`](https://github.com/LedgerHQ/ledger-live/commit/863c7e43b5e615ab117f35bd5499fb00b59d6c18) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover the mobile Pay tab stablecoin balance, filter, and deposit options

- [#22811](https://github.com/LedgerHQ/ledger-live/pull/22811) [`3132a4a`](https://github.com/LedgerHQ/ledger-live/commit/3132a4aba419be9a91320295d8c0260f3509f9bd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Consume `@ledgerhq/ledger-key-ring-protocol` and `@ledgerhq/hw-ledger-key-ring-protocol` from npm (they now live in `ts-libs`), and bump `axios` to 1.20.0. No API change.

- [#22754](https://github.com/LedgerHQ/ledger-live/pull/22754) [`4aa7793`](https://github.com/LedgerHQ/ledger-live/commit/4aa77939cec43fd1aac459689c372868dece3496) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover paying a contact from the mobile Pay tab, selecting the native tile by contact id

- [#22755](https://github.com/LedgerHQ/ledger-live/pull/22755) [`5f7cc73`](https://github.com/LedgerHQ/ledger-live/commit/5f7cc73ec88df6e84e970818668adca6cf7e5fe2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover freezing and unfreezing the card from the mobile Pay tab

- [#22753](https://github.com/LedgerHQ/ledger-live/pull/22753) [`eab040b`](https://github.com/LedgerHQ/ledger-live/commit/eab040b4649df55af728a5b8266e74bc31aa2b6b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover a new payment started from the mobile Pay tab

- [#22752](https://github.com/LedgerHQ/ledger-live/pull/22752) [`d31fbca`](https://github.com/LedgerHQ/ledger-live/commit/d31fbca35991fc58c8e61156761c5004393fe1cc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover requesting a payment from the mobile Pay tab

- [#22691](https://github.com/LedgerHQ/ledger-live/pull/22691) [`4efc0c3`](https://github.com/LedgerHQ/ledger-live/commit/4efc0c3b807c02b61b03431521a7826236e67a9c) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Add `$KnownFailure` to flag mobile E2E tests failing on a tracked bug: they still run once and report failed, but Detox no longer retries them.

## 0.42.0-next.0

### Minor Changes

- [#21734](https://github.com/LedgerHQ/ledger-live/pull/21734) [`6b4ea77`](https://github.com/LedgerHQ/ledger-live/commit/6b4ea7724fc9c4e00cff1ecbab548e7d95c96687) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add mobile Borrow E2E coverage for full repay (B2CQA-6073) and withdraw collateral (B2CQA-6080), closing the LLD/LLM parity gap on those keys (QAA-1477). Open loan, repay and withdraw now share one spec, and each resets the ERC-20 allowance its approval step needs, with the spender resolved from the partner's own action.

  The borrow driver now enables blind signing on touch devices, and a partner 5xx is retried only on read endpoints, so a lost response can no longer leave a second action behind. It pads gas limits so a call no longer runs out of gas when state moves before inclusion. Mobile and desktop now wait for each on-chain step to land before starting the next, so the app never reuses a nonce still in flight, and each test waits for the partner to index its outcome before cleanup touches the account. A detox retry also skips the describe blocks it has nothing to rerun instead of repeating their on-chain setup. On desktop, waiting for the device validation screen now gets the same budget as the sign modal, since the partner prepares each transaction server-side.

- [#23083](https://github.com/LedgerHQ/ledger-live/pull/23083) [`4c28d72`](https://github.com/LedgerHQ/ledger-live/commit/4c28d726d50493ed3967c1a7eb84392442dfbeb9) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@ledgerhq/ledger-key-ring-protocol`, `@ledgerhq/hw-ledger-key-ring-protocol` to 1.0.0 and `@ledgerhq/evm-tools` to 2.0.0 (ts-libs). No API change.

- [#22751](https://github.com/LedgerHQ/ledger-live/pull/22751) [`863c7e4`](https://github.com/LedgerHQ/ledger-live/commit/863c7e43b5e615ab117f35bd5499fb00b59d6c18) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover the mobile Pay tab stablecoin balance, filter, and deposit options

- [#22811](https://github.com/LedgerHQ/ledger-live/pull/22811) [`3132a4a`](https://github.com/LedgerHQ/ledger-live/commit/3132a4aba419be9a91320295d8c0260f3509f9bd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Consume `@ledgerhq/ledger-key-ring-protocol` and `@ledgerhq/hw-ledger-key-ring-protocol` from npm (they now live in `ts-libs`), and bump `axios` to 1.20.0. No API change.

- [#22754](https://github.com/LedgerHQ/ledger-live/pull/22754) [`4aa7793`](https://github.com/LedgerHQ/ledger-live/commit/4aa77939cec43fd1aac459689c372868dece3496) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover paying a contact from the mobile Pay tab, selecting the native tile by contact id

- [#22755](https://github.com/LedgerHQ/ledger-live/pull/22755) [`5f7cc73`](https://github.com/LedgerHQ/ledger-live/commit/5f7cc73ec88df6e84e970818668adca6cf7e5fe2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover freezing and unfreezing the card from the mobile Pay tab

- [#22753](https://github.com/LedgerHQ/ledger-live/pull/22753) [`eab040b`](https://github.com/LedgerHQ/ledger-live/commit/eab040b4649df55af728a5b8266e74bc31aa2b6b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover a new payment started from the mobile Pay tab

- [#22752](https://github.com/LedgerHQ/ledger-live/pull/22752) [`d31fbca`](https://github.com/LedgerHQ/ledger-live/commit/d31fbca35991fc58c8e61156761c5004393fe1cc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Cover requesting a payment from the mobile Pay tab

- [#22691](https://github.com/LedgerHQ/ledger-live/pull/22691) [`4efc0c3`](https://github.com/LedgerHQ/ledger-live/commit/4efc0c3b807c02b61b03431521a7826236e67a9c) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Add `$KnownFailure` to flag mobile E2E tests failing on a tracked bug: they still run once and report failed, but Detox no longer retries them.

## 0.41.0

### Minor Changes

- [#21976](https://github.com/LedgerHQ/ledger-live/pull/21976) [`26e51d9`](https://github.com/LedgerHQ/ledger-live/commit/26e51d98fde1c080e09f566e0dbeb4f2c2e9f382) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add mobile E2E coverage for creating a contact, registering EVM addresses on the device and deleting both, and let device intents run against Speculos by registering it as a discoverable transport. Speculos specs can now pin an OS version so the run uses the Ethereum build the contacts intents require, which the app catalog does not serve yet.

- [#22498](https://github.com/LedgerHQ/ledger-live/pull/22498) [`917815d`](https://github.com/LedgerHQ/ledger-live/commit/917815de670a8971138c64957de865abe5888f31) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the unused detox pnpmfile dependency extension

- [#22521](https://github.com/LedgerHQ/ledger-live/pull/22521) [`e77d5bb`](https://github.com/LedgerHQ/ledger-live/commit/e77d5bb8e8a2c957af8bbc9f35d171c685188d1e) Thanks [@martijnhjk](https://github.com/martijnhjk)! - Inject CARD_SESSION_BOOTSTRAP only on opted-in E2E launches: desktop via `injectCardSession`, mobile on the first boot when the spec path contains `/paytab/`, using a set env value when present and otherwise minting through the Baanx test client cache.

## 0.41.0-next.0

### Minor Changes

- [#21976](https://github.com/LedgerHQ/ledger-live/pull/21976) [`26e51d9`](https://github.com/LedgerHQ/ledger-live/commit/26e51d98fde1c080e09f566e0dbeb4f2c2e9f382) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add mobile E2E coverage for creating a contact, registering EVM addresses on the device and deleting both, and let device intents run against Speculos by registering it as a discoverable transport. Speculos specs can now pin an OS version so the run uses the Ethereum build the contacts intents require, which the app catalog does not serve yet.

- [#22498](https://github.com/LedgerHQ/ledger-live/pull/22498) [`917815d`](https://github.com/LedgerHQ/ledger-live/commit/917815de670a8971138c64957de865abe5888f31) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the unused detox pnpmfile dependency extension

- [#22521](https://github.com/LedgerHQ/ledger-live/pull/22521) [`e77d5bb`](https://github.com/LedgerHQ/ledger-live/commit/e77d5bb8e8a2c957af8bbc9f35d171c685188d1e) Thanks [@martijnhjk](https://github.com/martijnhjk)! - Inject CARD_SESSION_BOOTSTRAP only on opted-in E2E launches: desktop via `injectCardSession`, mobile on the first boot when the spec path contains `/paytab/`, using a set env value when present and otherwise minting through the Baanx test client cache.

## 0.40.0

### Minor Changes

- [#22079](https://github.com/LedgerHQ/ledger-live/pull/22079) [`7396e53`](https://github.com/LedgerHQ/ledger-live/commit/7396e5378ba6692318de27ebdcb9b1a37aecac4c) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add desktop and mobile E2E coverage for browsing and searching contacts (B2CQA-6240).

- [#22221](https://github.com/LedgerHQ/ledger-live/pull/22221) [`90efc9b`](https://github.com/LedgerHQ/ledger-live/commit/90efc9b1613408f73f90977d929f832a93ad0298) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Keep Ethereum blind signing off in the mobile borrow open-loan spec so deposit and borrow must clear-sign.

## 0.40.0-next.0

### Minor Changes

- [#22079](https://github.com/LedgerHQ/ledger-live/pull/22079) [`7396e53`](https://github.com/LedgerHQ/ledger-live/commit/7396e5378ba6692318de27ebdcb9b1a37aecac4c) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add desktop and mobile E2E coverage for browsing and searching contacts (B2CQA-6240).

- [#22221](https://github.com/LedgerHQ/ledger-live/pull/22221) [`90efc9b`](https://github.com/LedgerHQ/ledger-live/commit/90efc9b1613408f73f90977d929f832a93ad0298) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Keep Ethereum blind signing off in the mobile borrow open-loan spec so deposit and borrow must clear-sign.

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
