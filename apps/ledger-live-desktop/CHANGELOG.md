# ledger-live-desktop

## 4.32.1

### Patch Changes

- [#26456](https://github.com/LedgerHQ/ledger-live/pull/26456) [`f11a235`](https://github.com/LedgerHQ/ledger-live/commit/f11a235820192f32e24ff8aa5e88e3889934df8e) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Support Zcash NU8: take its activation height from the coin config, and keep outputs funded by V7 transactions out of legacy transparent sends

- Updated dependencies [[`f11a235`](https://github.com/LedgerHQ/ledger-live/commit/f11a235820192f32e24ff8aa5e88e3889934df8e)]:
  - @ledgerhq/coin-zcash@1.4.1
  - @ledgerhq/live-common@39.0.1
  - @ledgerhq/asset-detail@0.14.1
  - @ledgerhq/live-send@0.2.5

## 4.32.1-hotfix.0

### Patch Changes

- [#26456](https://github.com/LedgerHQ/ledger-live/pull/26456) [`f11a235`](https://github.com/LedgerHQ/ledger-live/commit/f11a235820192f32e24ff8aa5e88e3889934df8e) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Support Zcash NU8: take its activation height from the coin config, and keep outputs funded by V7 transactions out of legacy transparent sends

- Updated dependencies [[`f11a235`](https://github.com/LedgerHQ/ledger-live/commit/f11a235820192f32e24ff8aa5e88e3889934df8e)]:
  - @ledgerhq/coin-zcash@1.4.1-hotfix.0
  - @ledgerhq/live-common@39.0.1-hotfix.0
  - @ledgerhq/asset-detail@0.14.1-hotfix.0
  - @ledgerhq/live-send@0.2.5-hotfix.0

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

## 4.31.0

### Minor Changes

- [#24686](https://github.com/LedgerHQ/ledger-live/pull/24686) [`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Borrow transaction attempts left pending when the Borrow screen is torn down to the Borrow lifecycle sink on path `borrow`, behind the new `borrowTxLifecycleMonitoring` flag on Desktop and Mobile. Each attempt stays with the product that opened it, so Borrow never closes or reroutes an attempt Earn owns.

- [#24872](https://github.com/LedgerHQ/ledger-live/pull/24872) [`18100e7`](https://github.com/LedgerHQ/ledger-live/commit/18100e7d265af4ebb4533a0c82f7cf8929991faf) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show the firmware update an unseeded Nano held back until setup, once the device is seeded. An unseeded Nano X 2.2.0 to 2.3.x on Bluetooth gets a drawer saying the update is not possible, on Android as on iOS, also after the device was locked. A failed firmware check after setup can be skipped to finish the setup. Closing the screen at that point also finishes the setup, without the quit confirmation.

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

- [#25570](https://github.com/LedgerHQ/ledger-live/pull/25570) [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Help page of the new Settings, shown on desktop behind the newSettings flag

- [#25517](https://github.com/LedgerHQ/ledger-live/pull/25517) [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Security section of the new Settings, shown on desktop behind the newSettings flag

- [#25532](https://github.com/LedgerHQ/ledger-live/pull/25532) [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Security section of the new Settings on mobile, with the biometrics row and both App lock versions

- [#25669](https://github.com/LedgerHQ/ledger-live/pull/25669) [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on desktop behind the newSettings flag

- [#25683](https://github.com/LedgerHQ/ledger-live/pull/25683) [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on mobile behind the newSettings flag

- [#25269](https://github.com/LedgerHQ/ledger-live/pull/25269) [`46908ef`](https://github.com/LedgerHQ/ledger-live/commit/46908efa878b3454dc87b48d0491b80d8e09a1ad) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Default the Perps deposit funding account to the largest USDC or USDT balance on any supported network, else to the account with the highest fiat balance, instead of native Arbitrum USDC only

- [#25824](https://github.com/LedgerHQ/ledger-live/pull/25824) [`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

- [#25506](https://github.com/LedgerHQ/ledger-live/pull/25506) [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the settings port so the new Settings sections read and change a setting without importing the app, starting with the theme

- [#25591](https://github.com/LedgerHQ/ledger-live/pull/25591) [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Render My Wallet Help on mobile with the Help page of the new Settings, and show the confirmation spot on mobile

- [#25635](https://github.com/LedgerHQ/ledger-live/pull/25635) [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a pointer cursor on the settings row description link on desktop

- [#25657](https://github.com/LedgerHQ/ledger-live/pull/25657) [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Select, complete and add discovered accounts from the account discovery devtool.

- [#25522](https://github.com/LedgerHQ/ledger-live/pull/25522) [`f9868b3`](https://github.com/LedgerHQ/ledger-live/commit/f9868b3144b242882f9b57acf5699eae6697fec7) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add XRPL assets through the new Select asset and Review asset details dialog, opened from Add asset and from the Receive alert

- [#25451](https://github.com/LedgerHQ/ledger-live/pull/25451) [`2af5296`](https://github.com/LedgerHQ/ledger-live/commit/2af5296008d137ce3881978c31dabe79a3f16fda) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build Canton transfer proposal modal wording keys from the action union

- [#25485](https://github.com/LedgerHQ/ledger-live/pull/25485) [`edb82f3`](https://github.com/LedgerHQ/ledger-live/commit/edb82f30db924af09901e630d9a8ee58ceefc200) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Market categories hooks to @domain/api-market-trending-categories and remove the live-common trending categories endpoint

- [#25483](https://github.com/LedgerHQ/ledger-live/pull/25483) [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate useGlobalMarketData to @domain/api-market-index-global and remove the live-common hook and its useMarketDataProvider re-export. Use `useGetGlobalMarketDataQuery` from `@domain/api-market-index-global` instead.

- [#25521](https://github.com/LedgerHQ/ledger-live/pull/25521) [`4755ff6`](https://github.com/LedgerHQ/ledger-live/commit/4755ff6d1827376a4651c76d640d34089107e2bc) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add an optional Manage assets item to the account settings menu, and open XRP Manage assets from it on desktop

- [#25612](https://github.com/LedgerHQ/ledger-live/pull/25612) [`5e713d9`](https://github.com/LedgerHQ/ledger-live/commit/5e713d98320fc6457382d6dee9af1459c108b483) Thanks [@KVNLS](https://github.com/KVNLS)! - Allow Datadog RUM browser profiling in the desktop renderer

- [#25646](https://github.com/LedgerHQ/ledger-live/pull/25646) [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5) Thanks [@KVNLS](https://github.com/KVNLS)! - Update the Datadog browser SDK to v7, with trace baggage behind the lldDatadog flag

- [#25366](https://github.com/LedgerHQ/ledger-live/pull/25366) [`b094d66`](https://github.com/LedgerHQ/ledger-live/commit/b094d66bd09698710255e7a1f754b9bfcaa0a974) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fetch the XRP owner reserve for the Manage assets locked amount instead of a hardcoded 0.2 XRP, and show a skeleton while it and the transfer fee load, or "Couldn't load" if they fail

- [#25353](https://github.com/LedgerHQ/ledger-live/pull/25353) [`ecb9842`](https://github.com/LedgerHQ/ledger-live/commit/ecb98428ec843c22d6f4644ae38f28c259599a40) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Enable Edit on XRP trust line tokens in the Manage assets dialog, to change the balance limit and rippling and sign the change on the device

- [#25515](https://github.com/LedgerHQ/ledger-live/pull/25515) [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Apply the Wallet 4.0 background to the new Settings pages when the newSettings flag is enabled

- [#25449](https://github.com/LedgerHQ/ledger-live/pull/25449) [`042b36c`](https://github.com/LedgerHQ/ledger-live/commit/042b36c4e555e856d43aa2fb2baa9aa5e57c3ed5) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build market banner, theme and device simulation wording keys from their literal unions

- [#25580](https://github.com/LedgerHQ/ledger-live/pull/25580) [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the data of accounts discovery found before they are added, through a discoveredAccounts register; move discovery behind the edge-only `@features/platform-account-discovery/descriptor` entry

- [#25329](https://github.com/LedgerHQ/ledger-live/pull/25329) [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(solana): show the network fee, recipient token account deposit and locked reserve apart in the insufficient SOL message of token sends

- [#25381](https://github.com/LedgerHQ/ledger-live/pull/25381) [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Hide the custom data of account ids (Aleo: the view key) in DevTools

- [#25369](https://github.com/LedgerHQ/ledger-live/pull/25369) [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Upgrade Lumen to latest

  - Updated `@ledgerhq/lumen-design-core` to `0.1.37`
  - Updated `@ledgerhq/lumen-ui-react` to `0.1.75`
  - Updated `@ledgerhq/lumen-ui-rnative` to `0.1.76`

- [#25608](https://github.com/LedgerHQ/ledger-live/pull/25608) [`fc0204f`](https://github.com/LedgerHQ/ledger-live/commit/fc0204f0b79b42befbc7ee9fab407e05173dc32f) Thanks [@KVNLS](https://github.com/KVNLS)! - Name desktop Datadog RUM views after the route, and redact RUM URLs and click names

- [#25199](https://github.com/LedgerHQ/ledger-live/pull/25199) [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the newSettings flag and the settings flow package for the new Settings, and report the flag in analytics

- [#25628](https://github.com/LedgerHQ/ledger-live/pull/25628) [`5240be6`](https://github.com/LedgerHQ/ledger-live/commit/5240be608cdd2b3773941b3a5afb13872734f8ba) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pay Tab: Request opens the new receive address screen on the picked stablecoin account; its own receive dialog, verify sheets and Save are removed

- [#25423](https://github.com/LedgerHQ/ledger-live/pull/25423) [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - useAccountData and useAccountDataBatch take the AccountUUID and read the descriptor from the accounts slice

- [#25699](https://github.com/LedgerHQ/ledger-live/pull/25699) [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8) Thanks [@shazzzam](https://github.com/shazzzam)! - Add the LI.FI Intents swap provider terms of use, name and scan.li.fi explorer link

- [#25596](https://github.com/LedgerHQ/ledger-live/pull/25596) [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the zero-address `verifyingContract` to the Predictions account binding's EIP-712 domain, so the device can find its clear signing descriptor in the CAL

- [#25242](https://github.com/LedgerHQ/ledger-live/pull/25242) [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Show a filled Predictions order's market and amounts: `custom.predictions.signOrder` takes a `display` (event and market titles, outcome and its Yes / No side, image on Polymarket's image host only). A filled order's description says what was bought for the amount signed ("You bought 16.13 shares for $5.00", or "You paid $5.00"), with the market under it; other statuses don't show the market

- [#25477](https://github.com/LedgerHQ/ledger-live/pull/25477) [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Sign Predictions sales in the native sheet

- [#25158](https://github.com/LedgerHQ/ledger-live/pull/25158) [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.signOrder` and `custom.predictions.reportOrder`: Ledger Wallet signs the Predictions buy order on the device in its own sheet, accepting only MoonPay's `BoxPolymarketPlaceOrder` authorization for an all-or-nothing buy and refusing to sign it once expired, then shows the order's result: in the same dialog on desktop, and on mobile on its own page once the locked "Placing your order" sheet has gone. `signOrder` answers a `walletOrderId` that `reportOrder` takes with the order's `status`, so a late report can't reach a newer order

- [#25157](https://github.com/LedgerHQ/ledger-live/pull/25157) [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Share the Predictions account binding's signing prompt and the trading wallet setup sheet, ahead of order signing. An unknown or non-EVM account now rejects with `PredictionsAccountNotFound` (was `PredictionsBindingAccountNotFound`)

- [#25639](https://github.com/LedgerHQ/ledger-live/pull/25639) [`78c2a18`](https://github.com/LedgerHQ/ledger-live/commit/78c2a18de220d0e2b52c70f1128f925ae25dcc67) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix operation details drawer going blank when a sync replaces a pending operation with a confirmed one of a different id

- [#25564](https://github.com/LedgerHQ/ledger-live/pull/25564) [`bcbca01`](https://github.com/LedgerHQ/ledger-live/commit/bcbca011001b96e975a9eb213a3e6ec3cc8a6c1d) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the add account flow as a Datadog RUM operation and register the desktop Datadog operation sink

- [#25464](https://github.com/LedgerHQ/ledger-live/pull/25464) [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Earn live app sign attempts left pending when their webview is torn down as `failure/abandoned` on path `earn`, behind `earnTxLifecycleMonitoring`; each webview only abandons its own attempt, and the mobile Earn tab, which stays mounted, only reports on unmount

- [#25352](https://github.com/LedgerHQ/ledger-live/pull/25352) [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the unused lldNetworkBasedAddAccount feature flag and its desktop analytics attribute

- [#25021](https://github.com/LedgerHQ/ledger-live/pull/25021) [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288) Thanks [@CremaFR](https://github.com/CremaFR)! - Sign Perps trading actions with the Device Intent Executor behind the ptxPerpsDeviceIntentSign and ptxPerpsDeviceIntentSignMobile flags

- [#25279](https://github.com/LedgerHQ/ledger-live/pull/25279) [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454) Thanks [@KVNLS](https://github.com/KVNLS)! - Share the RUM resource URL redaction between desktop and mobile

- [#25487](https://github.com/LedgerHQ/ledger-live/pull/25487) [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add the borrowMarkets flag, off by default, mapping each Borrow stablecoin to its enabled collateral currency ids

- [#25372](https://github.com/LedgerHQ/ledger-live/pull/25372) [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Integrate @datadog/electron-sdk v1 for main-process observability (uncaughtException, unhandledRejection, non-clean render-process-gone)

- [#25137](https://github.com/LedgerHQ/ledger-live/pull/25137) [`43f6c2c`](https://github.com/LedgerHQ/ledger-live/commit/43f6c2c591f57a76117deeedea81830c7f3e3e2f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix 1inch Fusion swaps stuck as processing in the swap history and transaction status, and show expired swaps as finished instead of pending

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

- [#25579](https://github.com/LedgerHQ/ledger-live/pull/25579) [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Receive flow holds only the AccountUUID: network from the asset, assetStatus read for every asset, taproot from the legacy account

- [#25361](https://github.com/LedgerHQ/ledger-live/pull/25361) [`0e6f67a`](https://github.com/LedgerHQ/ledger-live/commit/0e6f67a3d4ffd8a3939e816506504169dae504ae) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the legacy starred accounts feature from the desktop app

- [#25454](https://github.com/LedgerHQ/ledger-live/pull/25454) [`04f9b2a`](https://github.com/LedgerHQ/ledger-live/commit/04f9b2ab5a7751711fa3352db8064e0716bc479a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Enable Delete on XRP tokens in the Manage assets dialog, to remove an empty token and sign the removal on the device

- [#25499](https://github.com/LedgerHQ/ledger-live/pull/25499) [`2f67cdd`](https://github.com/LedgerHQ/ledger-live/commit/2f67cdd132e7566adaedd6e84bcce81c7da19c61) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Tezos delegate deeplink, the VTHO graph rule, the stake banner params and the Solana raw transaction summary out of the generic Desktop code

- [#25243](https://github.com/LedgerHQ/ledger-live/pull/25243) [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add Copy, Share and Verify to the receive address screen

- [#25267](https://github.com/LedgerHQ/ledger-live/pull/25267) [`96aa69d`](https://github.com/LedgerHQ/ledger-live/commit/96aa69d2f99943d23e2a95aeef7192f4a8c26927) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Persist the receive verify hint under its own receiveVerifyHint storage key instead of the payCard blob

- [#25261](https://github.com/LedgerHQ/ledger-live/pull/25261) [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Copy and Verify tiles, the verify hint and copy from a click on the QR code to the desktop receive screen

- [#25264](https://github.com/LedgerHQ/ledger-live/pull/25264) [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Keep the network badge border of the receive QR code icon light in dark theme on desktop

- [#25323](https://github.com/LedgerHQ/ledger-live/pull/25323) [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify shows the receive address on the device, then Got it: the device check runs before the address is shown, the Verified screen is removed, and a mismatch returned by the device still shows its warning

- [#25567](https://github.com/LedgerHQ/ledger-live/pull/25567) [`be092f1`](https://github.com/LedgerHQ/ledger-live/commit/be092f13b714be5c6d952d43c6dd421d99b8f74e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address dialog: the activation state opens the family flow (Hedera association, XRP, Stellar and Algorand add asset)

- [#25554](https://github.com/LedgerHQ/ledger-live/pull/25554) [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: onboarding and activation states, with a port for the app to open the family flow

- [#25524](https://github.com/LedgerHQ/ledger-live/pull/25524) [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: help card and FAQ data, with their events. The screen opens its links through `@shared/linking`, support articles in the user's language; `useUrlLocalizer` localizes any URL, and `isSafeUrl` tells whether the opener accepts a URL; incident links it refuses show as text

- [#25533](https://github.com/LedgerHQ/ledger-live/pull/25533) [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address dialog: "Need support? Get help" card and its help panel

- [#25694](https://github.com/LedgerHQ/ledger-live/pull/25694) [`8ca862c`](https://github.com/LedgerHQ/ledger-live/commit/8ca862cd41308c5823c38b98ddc3d79f860ac544) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive deeplink with a currency: the new receive flow lets the user pick among the currency's accounts

- [#25560](https://github.com/LedgerHQ/ledger-live/pull/25560) [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: "Need a Tag/Memo?" card, with its desktop panel and mobile bottom sheet

- [#25655](https://github.com/LedgerHQ/ledger-live/pull/25655) [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive asset picker: the network step explains which network to pick, with a "How to select the network?" help. Pay Request picks its asset in the receive flow

- [#25465](https://github.com/LedgerHQ/ledger-live/pull/25465) [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen on desktop: notice banners, and a service incident shown before the address

- [#25429](https://github.com/LedgerHQ/ledger-live/pull/25429) [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the notices of the receive address screen: the family's notices, the notice that the device cannot show the address, and the service incident warning with its page event

- [#25667](https://github.com/LedgerHQ/ledger-live/pull/25667) [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address: a sanctioned address is never shown, the screen explains why with a link to the support article

- [#25281](https://github.com/LedgerHQ/ledger-live/pull/25281) [`4d4468d`](https://github.com/LedgerHQ/ledger-live/commit/4d4468d00e3965d243a72a49c9c48a869cc4f98d) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency electron to v45.3.4

  - Updated `electron` to `45.3.4`

- [#25301](https://github.com/LedgerHQ/ledger-live/pull/25301) [`5e76314`](https://github.com/LedgerHQ/ledger-live/commit/5e7631431c3acd6baf4a9747856f81fb43d18946) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/lodash to v4.17.27

  - Updated `@types/lodash` to `4.17.27`

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

- [#25306](https://github.com/LedgerHQ/ledger-live/pull/25306) [`bae613e`](https://github.com/LedgerHQ/ledger-live/commit/bae613e410c4f3e0445a125896bc8e80bcd4d1f0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxfmt to v0.79.0

  - Updated `oxfmt` to `0.79.0`

- [#25307](https://github.com/LedgerHQ/ledger-live/pull/25307) [`6d30714`](https://github.com/LedgerHQ/ledger-live/commit/6d30714c27a4404642599a028613bc5ae32f8bd8) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.94.0

  - Updated `oxlint` to `1.94.0`

- [#25518](https://github.com/LedgerHQ/ledger-live/pull/25518) [`3c87df2`](https://github.com/LedgerHQ/ledger-live/commit/3c87df2aae7e25b46bc58cf55ade07233181b83b) Thanks [@deepyjr](https://github.com/deepyjr)! - Hide the rows Apollo hides, or the ones the newSettings params turn on, in the new Settings, with a "Simulate an Apollo device" toggle in the mobile DevTools

- [#25413](https://github.com/LedgerHQ/ledger-live/pull/25413) [`cacecc0`](https://github.com/LedgerHQ/ledger-live/commit/cacecc0b9e83aa44e075d41e49079e0f4415a868) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the new Settings page with its tabs on desktop behind newSettings

- [#25523](https://github.com/LedgerHQ/ledger-live/pull/25523) [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section on the new desktop Settings page: Ledger Sync, theme, language and currency with search, and a region dialog

- [#25530](https://github.com/LedgerHQ/ledger-live/pull/25530) [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section of the new mobile Settings: Ledger Sync, theme, language and currency, each picked in a sheet

- [#25520](https://github.com/LedgerHQ/ledger-live/pull/25520) [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the General section package with its settings port: language and currency on both apps, the options and Ledger Sync each app provides, and the region on desktop

- [#25641](https://github.com/LedgerHQ/ledger-live/pull/25641) [`46c896a`](https://github.com/LedgerHQ/ledger-live/commit/46c896a690baae4447f60b00230fd6e176afb7f4) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Privacy section in the new Settings of desktop, with the legacy behavior of its toggles and the privacy policy link

- [#25637](https://github.com/LedgerHQ/ledger-live/pull/25637) [`782c205`](https://github.com/LedgerHQ/ledger-live/commit/782c205be7a5d4a844f74741ac469d8b1f189a8b) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Privacy section logic of the new Settings: rows, consent changes, legacy tracking per platform and the wording of both apps

- [#25410](https://github.com/LedgerHQ/ledger-live/pull/25410) [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings 4.0 sections, their labels, the section block and the hidden rows provider

- [#25664](https://github.com/LedgerHQ/ledger-live/pull/25664) [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad) Thanks [@deepyjr](https://github.com/deepyjr)! - Style the scrollbar of the desktop Settings option lists and of the region dialog with the Lumen scrollbar

- [#25510](https://github.com/LedgerHQ/ledger-live/pull/25510) [`e7e5de6`](https://github.com/LedgerHQ/ledger-live/commit/e7e5de62a17c7febdca11d444296379a150ef8c8) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Share the XRP token list, search, trust line transactions and formatting between desktop and mobile, and leave delisted, self-issued and held tokens out of both apps' add token lists

- [#25512](https://github.com/LedgerHQ/ledger-live/pull/25512) [`a772b50`](https://github.com/LedgerHQ/ledger-live/commit/a772b50cfcf42418f0b368f528db63494b1bf1ce) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Desktop e2e reaches Speculos for `withDevice` through `AppDmkSpeculosTransport` on the app DMK, which normalizes the Speculos OS version, and closes the Speculos sessions of a relaunched remote Speculos

- [#25373](https://github.com/LedgerHQ/ledger-live/pull/25373) [`d4b6a52`](https://github.com/LedgerHQ/ledger-live/commit/d4b6a52b8c3932380c65ae3c2e4ba470c2194d9b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump @ledgerhq/crypto-icons to 2.0.8 for square network badges and drop the XRP Manage Tokens overrides

- [#25651](https://github.com/LedgerHQ/ledger-live/pull/25651) [`214b184`](https://github.com/LedgerHQ/ledger-live/commit/214b1846bdaf946483239fe8d8b9bca3958f29ac) Thanks [@amaslakov](https://github.com/amaslakov)! - Fix the Canton offer modal replaying a withdrawn offer's action when a new offer arrives

- [#25330](https://github.com/LedgerHQ/ledger-live/pull/25330) [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(hypercore): Hide Swap on HyperCore account pages and tighten the spacing above the Perps banner on desktop

- [#25399](https://github.com/LedgerHQ/ledger-live/pull/25399) [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the contact address actions as a two-column card grid so long translations no longer crop their labels

- [#25448](https://github.com/LedgerHQ/ledger-live/pull/25448) [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build fear-and-greed and contacts introduction wording keys from their literal unions

- [#25236](https://github.com/LedgerHQ/ledger-live/pull/25236) [`560ce2e`](https://github.com/LedgerHQ/ledger-live/commit/560ce2e0d9199b844a8a5961ca9563b684a8e071) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Show a fee paid in a token in that token in the operation details

### Patch Changes

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e), [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75), [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4), [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9), [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f), [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352), [`46908ef`](https://github.com/LedgerHQ/ledger-live/commit/46908efa878b3454dc87b48d0491b80d8e09a1ad), [`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284), [`db3d130`](https://github.com/LedgerHQ/ledger-live/commit/db3d1302ae59a086e126d3ee0b8ca013c80f9a77), [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b), [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d), [`1e94445`](https://github.com/LedgerHQ/ledger-live/commit/1e9444520d0b561f5ecafd9d053c8de2b166d12b), [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f), [`7d77452`](https://github.com/LedgerHQ/ledger-live/commit/7d77452fa4ff43e377f781a90223fa86b7cce55e), [`67e32e5`](https://github.com/LedgerHQ/ledger-live/commit/67e32e57f1d22d5097200032dc2e7b9c49cf1e7e), [`aca6818`](https://github.com/LedgerHQ/ledger-live/commit/aca68184987bd9251ea8cb814ad317a583888174), [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4), [`24053ae`](https://github.com/LedgerHQ/ledger-live/commit/24053aee3e42f3c38bd6adc969b6b88a8f94df40), [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb), [`afbbfb3`](https://github.com/LedgerHQ/ledger-live/commit/afbbfb396173a84a197863b9cf0db65959c9b226), [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a), [`ad89974`](https://github.com/LedgerHQ/ledger-live/commit/ad89974f3c2f6096daa70d429b330d6c06d935c6), [`c1d2f34`](https://github.com/LedgerHQ/ledger-live/commit/c1d2f347303382fd6394a9ae8b3746a962bd207c), [`edb82f3`](https://github.com/LedgerHQ/ledger-live/commit/edb82f30db924af09901e630d9a8ee58ceefc200), [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db), [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c), [`4755ff6`](https://github.com/LedgerHQ/ledger-live/commit/4755ff6d1827376a4651c76d640d34089107e2bc), [`df87327`](https://github.com/LedgerHQ/ledger-live/commit/df87327cc5a200a198fac23ee926ffff764f89de), [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`b094d66`](https://github.com/LedgerHQ/ledger-live/commit/b094d66bd09698710255e7a1f754b9bfcaa0a974), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`b1cf70d`](https://github.com/LedgerHQ/ledger-live/commit/b1cf70de872f311f1cc4af884c0cf3875f6e57bf), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`69913ea`](https://github.com/LedgerHQ/ledger-live/commit/69913ea3e54831b7f6ddf731cd43d2857048e365), [`62afcbf`](https://github.com/LedgerHQ/ledger-live/commit/62afcbf91ddf5c622d670140ce21cd1f34b2992f), [`25ecb6d`](https://github.com/LedgerHQ/ledger-live/commit/25ecb6db88a4a6566cdc4e6259d42369a5335e2f), [`6bb12b6`](https://github.com/LedgerHQ/ledger-live/commit/6bb12b62cf964b8bb137701c5f7d1b5cdc43e6e6), [`06e3668`](https://github.com/LedgerHQ/ledger-live/commit/06e3668c302b4e483774dc661f32e3b49d22e03b), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841), [`27d87de`](https://github.com/LedgerHQ/ledger-live/commit/27d87de711ef01ffe5a21fd9a8f986c455e3c9c7), [`fefcb96`](https://github.com/LedgerHQ/ledger-live/commit/fefcb969e1beebb913e87214923f936d4b63ce54), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`1663731`](https://github.com/LedgerHQ/ledger-live/commit/1663731fef8a41ea69ed82867f8a28d9da326a50), [`2c7d456`](https://github.com/LedgerHQ/ledger-live/commit/2c7d456c2496901a4e4f33f2f01d4df60570f73c), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10), [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a), [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`ae89855`](https://github.com/LedgerHQ/ledger-live/commit/ae898555a9637ca2db1853fe34eadfade620b03c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`4c21466`](https://github.com/LedgerHQ/ledger-live/commit/4c214663e4cd3080f6c7bde278fb4229a19fff30), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`42d1fd6`](https://github.com/LedgerHQ/ledger-live/commit/42d1fd68d14197b3d490118403cd001305f5860d), [`5992665`](https://github.com/LedgerHQ/ledger-live/commit/599266587ecabbe12307d9eac9a85b88e0ab99e2), [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade), [`aec8cf1`](https://github.com/LedgerHQ/ledger-live/commit/aec8cf112d8ab931bc7db1556f200188973d680c), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`3854f2a`](https://github.com/LedgerHQ/ledger-live/commit/3854f2a5178b26b00ec34a347e9f2375892a300d), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5), [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`1860717`](https://github.com/LedgerHQ/ledger-live/commit/1860717a7e6b8017e927a5445e0cf16268aa2172), [`c0f52e3`](https://github.com/LedgerHQ/ledger-live/commit/c0f52e3fca89dd0c2d2fb4ecbb2553e69b7e5c9d), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`43f6c2c`](https://github.com/LedgerHQ/ledger-live/commit/43f6c2c591f57a76117deeedea81830c7f3e3e2f), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a), [`a2c94d1`](https://github.com/LedgerHQ/ledger-live/commit/a2c94d127158e06504d0e50f5f583d3fba7eb2e6), [`6294007`](https://github.com/LedgerHQ/ledger-live/commit/6294007fb64934e6923c4d85dd0ff113ec35e50b), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97), [`2f67cdd`](https://github.com/LedgerHQ/ledger-live/commit/2f67cdd132e7566adaedd6e84bcce81c7da19c61), [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4), [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58), [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237), [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9), [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533), [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b), [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c), [`152fccc`](https://github.com/LedgerHQ/ledger-live/commit/152fccc90360e9a937dc39b7d9af985d269c42fa), [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16), [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00), [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb), [`3b1afb5`](https://github.com/LedgerHQ/ledger-live/commit/3b1afb550854b13348417fdc3f20d22153f7088b), [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a), [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342), [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6), [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c), [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae), [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a), [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4), [`cbb8d46`](https://github.com/LedgerHQ/ledger-live/commit/cbb8d46fd07ce2e34e0f22d2fe14e8807e2c44ef), [`70c8b31`](https://github.com/LedgerHQ/ledger-live/commit/70c8b31c99c3a3dbabc09b0a24c9627ad8427b80), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`6ebc591`](https://github.com/LedgerHQ/ledger-live/commit/6ebc59110d56e13367caae3fd1f0dae3085288ac), [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5), [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3), [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35), [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751), [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993), [`4362d4e`](https://github.com/LedgerHQ/ledger-live/commit/4362d4ebec82b299659904f5d296db0ac7ea7c4b), [`782c205`](https://github.com/LedgerHQ/ledger-live/commit/782c205be7a5d4a844f74741ac469d8b1f189a8b), [`959bc5c`](https://github.com/LedgerHQ/ledger-live/commit/959bc5cf7c1e9d865916c86714b56b66a6c8cfc9), [`138fe55`](https://github.com/LedgerHQ/ledger-live/commit/138fe558249538ac6e8f6c5983b5a1ac08153320), [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c), [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637), [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad), [`9aaa21c`](https://github.com/LedgerHQ/ledger-live/commit/9aaa21c467ee2b37141347a8f4301defd6b9636d), [`e7e5de6`](https://github.com/LedgerHQ/ledger-live/commit/e7e5de62a17c7febdca11d444296379a150ef8c8), [`a772b50`](https://github.com/LedgerHQ/ledger-live/commit/a772b50cfcf42418f0b368f528db63494b1bf1ce), [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074), [`cf74268`](https://github.com/LedgerHQ/ledger-live/commit/cf74268e58c112da0f00b5640e7b761bb97b4914), [`1bb9ef9`](https://github.com/LedgerHQ/ledger-live/commit/1bb9ef978967f2ffa7e176cf2b276b4ecfb622fa), [`6b74045`](https://github.com/LedgerHQ/ledger-live/commit/6b740451bc0a1c698164821d74fc210a4b451dd5), [`2bf8c04`](https://github.com/LedgerHQ/ledger-live/commit/2bf8c041f54e6400150a49e78515e7f14680606c), [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa), [`440f25f`](https://github.com/LedgerHQ/ledger-live/commit/440f25f86cc2974d80e2c29f823db526dcc5e178), [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004), [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0), [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71), [`d0066fc`](https://github.com/LedgerHQ/ledger-live/commit/d0066fc405cc950a6b46afa8597969e5bdb40421), [`560ce2e`](https://github.com/LedgerHQ/ledger-live/commit/560ce2e0d9199b844a8a5961ca9563b684a8e071)]:
  - @ledgerhq/transaction-observability@0.8.0
  - @shared/feature-flags@0.33.0
  - @features/platform-device-onboarding@0.8.0
  - @domain/entity-currency-crypto@0.21.0
  - @ledgerhq/coin-bitcoin@1.5.0
  - @ledgerhq/live-common@38.10.0
  - @ledgerhq/wallet-btc@2.0.0
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @features/flow-settings@0.2.0
  - @features/flow-settings-help@0.2.0
  - @features/flow-settings-security@0.2.0
  - @features/flow-settings-about@0.2.0
  - @features/platform-device-onboarding-analytics@0.2.0
  - @domain/api-market-trending-categories@0.2.0
  - @domain/entity-account-context@0.2.0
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
  - @features/flow-portfolio-services-entry-points@0.4.0
  - @domain/entity-account@0.5.0
  - @domain/entity-network@0.2.0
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
  - @features/flow-account-detail-hero@0.6.0
  - @features/flow-contacts-detail@0.6.0
  - @features/flow-contacts-list@0.13.0
  - @features/flow-history-export@0.3.0
  - @features/flow-pay-balance@0.12.0
  - @features/flow-pay-card-assets@0.8.0
  - @features/flow-pay-contact@0.11.0
  - @features/platform-assets-table@0.4.0
  - @features/platform-style@0.6.0
  - @shared/ui-info-state@0.9.0
  - @shared/cloud-sync@0.4.0
  - @features/platform-predictions@0.5.0
  - @features/flow-predictions@0.5.0
  - @features/platform-intent-hyperliquid-sign@0.1.0
  - @features/platform-observability-redaction@0.2.0
  - @domain/entity-client-identity@0.7.0
  - @shared/api-services@0.14.0
  - @features/platform-currencies@0.15.0
  - @ledgerhq/coin-cardano@3.2.0
  - @domain/api-aggregated-assets@0.8.0
  - @shared/linking@0.5.0
  - @features/flow-settings-general@0.2.0
  - @features/flow-settings-privacy@0.2.0
  - @ledgerhq/live-dmk-desktop@0.28.0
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
  - @ledgerhq/asset-aggregation@0.20.1
  - @ledgerhq/asset-detail@0.13.3
  - @ledgerhq/wallet-analytics@0.5.8
  - @ledgerhq/wallet-pnl@0.10.2
  - @ledgerhq/live-send@0.2.3
  - @ledgerhq/coin-zcash@1.3.1
  - @ledgerhq/coin-casper@3.9.1
  - @ledgerhq/coin-stacks@0.38.1
  - @ledgerhq/live-signer-evm@0.24.8
  - @ledgerhq/live-signer-tron@0.2.8
  - @domain/entity-account-alias@0.3.1
  - @domain/entity-account-name@0.5.1
  - @features/flow-contacts@0.18.3
  - @features/flow-pay-card@0.9.3
  - @features/flow-pay-card-details@0.12.1
  - @features/flow-pay-card-auth@0.14.1
  - @features/flow-pay-deposit@0.7.1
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

## 4.31.0-next.1

### Minor Changes

- [#25824](https://github.com/LedgerHQ/ledger-live/pull/25824) [`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - Send the deviceOnboarding feature flag (enabled and params) as Segment user properties on every identify

### Patch Changes

- Updated dependencies [[`463add8`](https://github.com/LedgerHQ/ledger-live/commit/463add8ac52197108588da3f5524dfadc299a284)]:
  - @features/platform-device-onboarding-analytics@0.2.0-next.1

## 4.31.0-next.0

### Minor Changes

- [#24686](https://github.com/LedgerHQ/ledger-live/pull/24686) [`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Borrow transaction attempts left pending when the Borrow screen is torn down to the Borrow lifecycle sink on path `borrow`, behind the new `borrowTxLifecycleMonitoring` flag on Desktop and Mobile. Each attempt stays with the product that opened it, so Borrow never closes or reroutes an attempt Earn owns.

- [#24872](https://github.com/LedgerHQ/ledger-live/pull/24872) [`18100e7`](https://github.com/LedgerHQ/ledger-live/commit/18100e7d265af4ebb4533a0c82f7cf8929991faf) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Show the firmware update an unseeded Nano held back until setup, once the device is seeded. An unseeded Nano X 2.2.0 to 2.3.x on Bluetooth gets a drawer saying the update is not possible, on Android as on iOS, also after the device was locked. A failed firmware check after setup can be skipped to finish the setup. Closing the screen at that point also finishes the setup, without the quit confirmation.

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

- [#25570](https://github.com/LedgerHQ/ledger-live/pull/25570) [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Help page of the new Settings, shown on desktop behind the newSettings flag

- [#25517](https://github.com/LedgerHQ/ledger-live/pull/25517) [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the Security section of the new Settings, shown on desktop behind the newSettings flag

- [#25532](https://github.com/LedgerHQ/ledger-live/pull/25532) [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the Security section of the new Settings on mobile, with the biometrics row and both App lock versions

- [#25669](https://github.com/LedgerHQ/ledger-live/pull/25669) [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on desktop behind the newSettings flag

- [#25683](https://github.com/LedgerHQ/ledger-live/pull/25683) [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the About section of the new Settings on mobile behind the newSettings flag

- [#25269](https://github.com/LedgerHQ/ledger-live/pull/25269) [`46908ef`](https://github.com/LedgerHQ/ledger-live/commit/46908efa878b3454dc87b48d0491b80d8e09a1ad) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Default the Perps deposit funding account to the largest USDC or USDT balance on any supported network, else to the account with the highest fiat balance, instead of native Arbitrum USDC only

- [#25506](https://github.com/LedgerHQ/ledger-live/pull/25506) [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add the settings port so the new Settings sections read and change a setting without importing the app, starting with the theme

- [#25591](https://github.com/LedgerHQ/ledger-live/pull/25591) [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Render My Wallet Help on mobile with the Help page of the new Settings, and show the confirmation spot on mobile

- [#25635](https://github.com/LedgerHQ/ledger-live/pull/25635) [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show a pointer cursor on the settings row description link on desktop

- [#25657](https://github.com/LedgerHQ/ledger-live/pull/25657) [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Select, complete and add discovered accounts from the account discovery devtool.

- [#25522](https://github.com/LedgerHQ/ledger-live/pull/25522) [`f9868b3`](https://github.com/LedgerHQ/ledger-live/commit/f9868b3144b242882f9b57acf5699eae6697fec7) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add XRPL assets through the new Select asset and Review asset details dialog, opened from Add asset and from the Receive alert

- [#25451](https://github.com/LedgerHQ/ledger-live/pull/25451) [`2af5296`](https://github.com/LedgerHQ/ledger-live/commit/2af5296008d137ce3881978c31dabe79a3f16fda) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build Canton transfer proposal modal wording keys from the action union

- [#25485](https://github.com/LedgerHQ/ledger-live/pull/25485) [`edb82f3`](https://github.com/LedgerHQ/ledger-live/commit/edb82f30db924af09901e630d9a8ee58ceefc200) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Market categories hooks to @domain/api-market-trending-categories and remove the live-common trending categories endpoint

- [#25483](https://github.com/LedgerHQ/ledger-live/pull/25483) [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate useGlobalMarketData to @domain/api-market-index-global and remove the live-common hook and its useMarketDataProvider re-export. Use `useGetGlobalMarketDataQuery` from `@domain/api-market-index-global` instead.

- [#25521](https://github.com/LedgerHQ/ledger-live/pull/25521) [`4755ff6`](https://github.com/LedgerHQ/ledger-live/commit/4755ff6d1827376a4651c76d640d34089107e2bc) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add an optional Manage assets item to the account settings menu, and open XRP Manage assets from it on desktop

- [#25612](https://github.com/LedgerHQ/ledger-live/pull/25612) [`5e713d9`](https://github.com/LedgerHQ/ledger-live/commit/5e713d98320fc6457382d6dee9af1459c108b483) Thanks [@KVNLS](https://github.com/KVNLS)! - Allow Datadog RUM browser profiling in the desktop renderer

- [#25646](https://github.com/LedgerHQ/ledger-live/pull/25646) [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5) Thanks [@KVNLS](https://github.com/KVNLS)! - Update the Datadog browser SDK to v7, with trace baggage behind the lldDatadog flag

- [#25366](https://github.com/LedgerHQ/ledger-live/pull/25366) [`b094d66`](https://github.com/LedgerHQ/ledger-live/commit/b094d66bd09698710255e7a1f754b9bfcaa0a974) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fetch the XRP owner reserve for the Manage assets locked amount instead of a hardcoded 0.2 XRP, and show a skeleton while it and the transfer fee load, or "Couldn't load" if they fail

- [#25353](https://github.com/LedgerHQ/ledger-live/pull/25353) [`ecb9842`](https://github.com/LedgerHQ/ledger-live/commit/ecb98428ec843c22d6f4644ae38f28c259599a40) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Enable Edit on XRP trust line tokens in the Manage assets dialog, to change the balance limit and rippling and sign the change on the device

- [#25515](https://github.com/LedgerHQ/ledger-live/pull/25515) [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Apply the Wallet 4.0 background to the new Settings pages when the newSettings flag is enabled

- [#25449](https://github.com/LedgerHQ/ledger-live/pull/25449) [`042b36c`](https://github.com/LedgerHQ/ledger-live/commit/042b36c4e555e856d43aa2fb2baa9aa5e57c3ed5) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build market banner, theme and device simulation wording keys from their literal unions

- [#25580](https://github.com/LedgerHQ/ledger-live/pull/25580) [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the data of accounts discovery found before they are added, through a discoveredAccounts register; move discovery behind the edge-only `@features/platform-account-discovery/descriptor` entry

- [#25329](https://github.com/LedgerHQ/ledger-live/pull/25329) [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(solana): show the network fee, recipient token account deposit and locked reserve apart in the insufficient SOL message of token sends

- [#25381](https://github.com/LedgerHQ/ledger-live/pull/25381) [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Hide the custom data of account ids (Aleo: the view key) in DevTools

- [#25369](https://github.com/LedgerHQ/ledger-live/pull/25369) [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Upgrade Lumen to latest

  - Updated `@ledgerhq/lumen-design-core` to `0.1.37`
  - Updated `@ledgerhq/lumen-ui-react` to `0.1.75`
  - Updated `@ledgerhq/lumen-ui-rnative` to `0.1.76`

- [#25608](https://github.com/LedgerHQ/ledger-live/pull/25608) [`fc0204f`](https://github.com/LedgerHQ/ledger-live/commit/fc0204f0b79b42befbc7ee9fab407e05173dc32f) Thanks [@KVNLS](https://github.com/KVNLS)! - Name desktop Datadog RUM views after the route, and redact RUM URLs and click names

- [#25199](https://github.com/LedgerHQ/ledger-live/pull/25199) [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the newSettings flag and the settings flow package for the new Settings, and report the flag in analytics

- [#25628](https://github.com/LedgerHQ/ledger-live/pull/25628) [`5240be6`](https://github.com/LedgerHQ/ledger-live/commit/5240be608cdd2b3773941b3a5afb13872734f8ba) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Pay Tab: Request opens the new receive address screen on the picked stablecoin account; its own receive dialog, verify sheets and Save are removed

- [#25423](https://github.com/LedgerHQ/ledger-live/pull/25423) [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - useAccountData and useAccountDataBatch take the AccountUUID and read the descriptor from the accounts slice

- [#25699](https://github.com/LedgerHQ/ledger-live/pull/25699) [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8) Thanks [@shazzzam](https://github.com/shazzzam)! - Add the LI.FI Intents swap provider terms of use, name and scan.li.fi explorer link

- [#25596](https://github.com/LedgerHQ/ledger-live/pull/25596) [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the zero-address `verifyingContract` to the Predictions account binding's EIP-712 domain, so the device can find its clear signing descriptor in the CAL

- [#25242](https://github.com/LedgerHQ/ledger-live/pull/25242) [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Show a filled Predictions order's market and amounts: `custom.predictions.signOrder` takes a `display` (event and market titles, outcome and its Yes / No side, image on Polymarket's image host only). A filled order's description says what was bought for the amount signed ("You bought 16.13 shares for $5.00", or "You paid $5.00"), with the market under it; other statuses don't show the market

- [#25477](https://github.com/LedgerHQ/ledger-live/pull/25477) [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Sign Predictions sales in the native sheet

- [#25158](https://github.com/LedgerHQ/ledger-live/pull/25158) [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.signOrder` and `custom.predictions.reportOrder`: Ledger Wallet signs the Predictions buy order on the device in its own sheet, accepting only MoonPay's `BoxPolymarketPlaceOrder` authorization for an all-or-nothing buy and refusing to sign it once expired, then shows the order's result: in the same dialog on desktop, and on mobile on its own page once the locked "Placing your order" sheet has gone. `signOrder` answers a `walletOrderId` that `reportOrder` takes with the order's `status`, so a late report can't reach a newer order

- [#25157](https://github.com/LedgerHQ/ledger-live/pull/25157) [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Share the Predictions account binding's signing prompt and the trading wallet setup sheet, ahead of order signing. An unknown or non-EVM account now rejects with `PredictionsAccountNotFound` (was `PredictionsBindingAccountNotFound`)

- [#25639](https://github.com/LedgerHQ/ledger-live/pull/25639) [`78c2a18`](https://github.com/LedgerHQ/ledger-live/commit/78c2a18de220d0e2b52c70f1128f925ae25dcc67) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix operation details drawer going blank when a sync replaces a pending operation with a confirmed one of a different id

- [#25564](https://github.com/LedgerHQ/ledger-live/pull/25564) [`bcbca01`](https://github.com/LedgerHQ/ledger-live/commit/bcbca011001b96e975a9eb213a3e6ec3cc8a6c1d) Thanks [@KVNLS](https://github.com/KVNLS)! - Track the add account flow as a Datadog RUM operation and register the desktop Datadog operation sink

- [#25464](https://github.com/LedgerHQ/ledger-live/pull/25464) [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Earn live app sign attempts left pending when their webview is torn down as `failure/abandoned` on path `earn`, behind `earnTxLifecycleMonitoring`; each webview only abandons its own attempt, and the mobile Earn tab, which stays mounted, only reports on unmount

- [#25352](https://github.com/LedgerHQ/ledger-live/pull/25352) [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the unused lldNetworkBasedAddAccount feature flag and its desktop analytics attribute

- [#25021](https://github.com/LedgerHQ/ledger-live/pull/25021) [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288) Thanks [@CremaFR](https://github.com/CremaFR)! - Sign Perps trading actions with the Device Intent Executor behind the ptxPerpsDeviceIntentSign and ptxPerpsDeviceIntentSignMobile flags

- [#25279](https://github.com/LedgerHQ/ledger-live/pull/25279) [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454) Thanks [@KVNLS](https://github.com/KVNLS)! - Share the RUM resource URL redaction between desktop and mobile

- [#25487](https://github.com/LedgerHQ/ledger-live/pull/25487) [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Add the borrowMarkets flag, off by default, mapping each Borrow stablecoin to its enabled collateral currency ids

- [#25372](https://github.com/LedgerHQ/ledger-live/pull/25372) [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Integrate @datadog/electron-sdk v1 for main-process observability (uncaughtException, unhandledRejection, non-clean render-process-gone)

- [#25137](https://github.com/LedgerHQ/ledger-live/pull/25137) [`43f6c2c`](https://github.com/LedgerHQ/ledger-live/commit/43f6c2c591f57a76117deeedea81830c7f3e3e2f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix 1inch Fusion swaps stuck as processing in the swap history and transaction status, and show expired swaps as finished instead of pending

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

- [#25579](https://github.com/LedgerHQ/ledger-live/pull/25579) [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Receive flow holds only the AccountUUID: network from the asset, assetStatus read for every asset, taproot from the legacy account

- [#25361](https://github.com/LedgerHQ/ledger-live/pull/25361) [`0e6f67a`](https://github.com/LedgerHQ/ledger-live/commit/0e6f67a3d4ffd8a3939e816506504169dae504ae) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the legacy starred accounts feature from the desktop app

- [#25454](https://github.com/LedgerHQ/ledger-live/pull/25454) [`04f9b2a`](https://github.com/LedgerHQ/ledger-live/commit/04f9b2ab5a7751711fa3352db8064e0716bc479a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Enable Delete on XRP tokens in the Manage assets dialog, to remove an empty token and sign the removal on the device

- [#25499](https://github.com/LedgerHQ/ledger-live/pull/25499) [`2f67cdd`](https://github.com/LedgerHQ/ledger-live/commit/2f67cdd132e7566adaedd6e84bcce81c7da19c61) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Tezos delegate deeplink, the VTHO graph rule, the stake banner params and the Solana raw transaction summary out of the generic Desktop code

- [#25243](https://github.com/LedgerHQ/ledger-live/pull/25243) [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add Copy, Share and Verify to the receive address screen

- [#25267](https://github.com/LedgerHQ/ledger-live/pull/25267) [`96aa69d`](https://github.com/LedgerHQ/ledger-live/commit/96aa69d2f99943d23e2a95aeef7192f4a8c26927) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Persist the receive verify hint under its own receiveVerifyHint storage key instead of the payCard blob

- [#25261](https://github.com/LedgerHQ/ledger-live/pull/25261) [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Copy and Verify tiles, the verify hint and copy from a click on the QR code to the desktop receive screen

- [#25264](https://github.com/LedgerHQ/ledger-live/pull/25264) [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Keep the network badge border of the receive QR code icon light in dark theme on desktop

- [#25323](https://github.com/LedgerHQ/ledger-live/pull/25323) [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify shows the receive address on the device, then Got it: the device check runs before the address is shown, the Verified screen is removed, and a mismatch returned by the device still shows its warning

- [#25567](https://github.com/LedgerHQ/ledger-live/pull/25567) [`be092f1`](https://github.com/LedgerHQ/ledger-live/commit/be092f13b714be5c6d952d43c6dd421d99b8f74e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address dialog: the activation state opens the family flow (Hedera association, XRP, Stellar and Algorand add asset)

- [#25554](https://github.com/LedgerHQ/ledger-live/pull/25554) [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: onboarding and activation states, with a port for the app to open the family flow

- [#25524](https://github.com/LedgerHQ/ledger-live/pull/25524) [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: help card and FAQ data, with their events. The screen opens its links through `@shared/linking`, support articles in the user's language; `useUrlLocalizer` localizes any URL, and `isSafeUrl` tells whether the opener accepts a URL; incident links it refuses show as text

- [#25533](https://github.com/LedgerHQ/ledger-live/pull/25533) [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address dialog: "Need support? Get help" card and its help panel

- [#25694](https://github.com/LedgerHQ/ledger-live/pull/25694) [`8ca862c`](https://github.com/LedgerHQ/ledger-live/commit/8ca862cd41308c5823c38b98ddc3d79f860ac544) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive deeplink with a currency: the new receive flow lets the user pick among the currency's accounts

- [#25560](https://github.com/LedgerHQ/ledger-live/pull/25560) [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen: "Need a Tag/Memo?" card, with its desktop panel and mobile bottom sheet

- [#25655](https://github.com/LedgerHQ/ledger-live/pull/25655) [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive asset picker: the network step explains which network to pick, with a "How to select the network?" help. Pay Request picks its asset in the receive flow

- [#25465](https://github.com/LedgerHQ/ledger-live/pull/25465) [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address screen on desktop: notice banners, and a service incident shown before the address

- [#25429](https://github.com/LedgerHQ/ledger-live/pull/25429) [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the notices of the receive address screen: the family's notices, the notice that the device cannot show the address, and the service incident warning with its page event

- [#25667](https://github.com/LedgerHQ/ledger-live/pull/25667) [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive address: a sanctioned address is never shown, the screen explains why with a link to the support article

- [#25281](https://github.com/LedgerHQ/ledger-live/pull/25281) [`4d4468d`](https://github.com/LedgerHQ/ledger-live/commit/4d4468d00e3965d243a72a49c9c48a869cc4f98d) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency electron to v45.3.4

  - Updated `electron` to `45.3.4`

- [#25301](https://github.com/LedgerHQ/ledger-live/pull/25301) [`5e76314`](https://github.com/LedgerHQ/ledger-live/commit/5e7631431c3acd6baf4a9747856f81fb43d18946) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/lodash to v4.17.27

  - Updated `@types/lodash` to `4.17.27`

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

- [#25306](https://github.com/LedgerHQ/ledger-live/pull/25306) [`bae613e`](https://github.com/LedgerHQ/ledger-live/commit/bae613e410c4f3e0445a125896bc8e80bcd4d1f0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxfmt to v0.79.0

  - Updated `oxfmt` to `0.79.0`

- [#25307](https://github.com/LedgerHQ/ledger-live/pull/25307) [`6d30714`](https://github.com/LedgerHQ/ledger-live/commit/6d30714c27a4404642599a028613bc5ae32f8bd8) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.94.0

  - Updated `oxlint` to `1.94.0`

- [#25518](https://github.com/LedgerHQ/ledger-live/pull/25518) [`3c87df2`](https://github.com/LedgerHQ/ledger-live/commit/3c87df2aae7e25b46bc58cf55ade07233181b83b) Thanks [@deepyjr](https://github.com/deepyjr)! - Hide the rows Apollo hides, or the ones the newSettings params turn on, in the new Settings, with a "Simulate an Apollo device" toggle in the mobile DevTools

- [#25413](https://github.com/LedgerHQ/ledger-live/pull/25413) [`cacecc0`](https://github.com/LedgerHQ/ledger-live/commit/cacecc0b9e83aa44e075d41e49079e0f4415a868) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the new Settings page with its tabs on desktop behind newSettings

- [#25523](https://github.com/LedgerHQ/ledger-live/pull/25523) [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section on the new desktop Settings page: Ledger Sync, theme, language and currency with search, and a region dialog

- [#25530](https://github.com/LedgerHQ/ledger-live/pull/25530) [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the General section of the new mobile Settings: Ledger Sync, theme, language and currency, each picked in a sheet

- [#25520](https://github.com/LedgerHQ/ledger-live/pull/25520) [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the General section package with its settings port: language and currency on both apps, the options and Ledger Sync each app provides, and the region on desktop

- [#25641](https://github.com/LedgerHQ/ledger-live/pull/25641) [`46c896a`](https://github.com/LedgerHQ/ledger-live/commit/46c896a690baae4447f60b00230fd6e176afb7f4) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Privacy section in the new Settings of desktop, with the legacy behavior of its toggles and the privacy policy link

- [#25637](https://github.com/LedgerHQ/ledger-live/pull/25637) [`782c205`](https://github.com/LedgerHQ/ledger-live/commit/782c205be7a5d4a844f74741ac469d8b1f189a8b) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Privacy section logic of the new Settings: rows, consent changes, legacy tracking per platform and the wording of both apps

- [#25410](https://github.com/LedgerHQ/ledger-live/pull/25410) [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Settings 4.0 sections, their labels, the section block and the hidden rows provider

- [#25664](https://github.com/LedgerHQ/ledger-live/pull/25664) [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad) Thanks [@deepyjr](https://github.com/deepyjr)! - Style the scrollbar of the desktop Settings option lists and of the region dialog with the Lumen scrollbar

- [#25510](https://github.com/LedgerHQ/ledger-live/pull/25510) [`e7e5de6`](https://github.com/LedgerHQ/ledger-live/commit/e7e5de62a17c7febdca11d444296379a150ef8c8) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Share the XRP token list, search, trust line transactions and formatting between desktop and mobile, and leave delisted, self-issued and held tokens out of both apps' add token lists

- [#25512](https://github.com/LedgerHQ/ledger-live/pull/25512) [`a772b50`](https://github.com/LedgerHQ/ledger-live/commit/a772b50cfcf42418f0b368f528db63494b1bf1ce) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Desktop e2e reaches Speculos for `withDevice` through `AppDmkSpeculosTransport` on the app DMK, which normalizes the Speculos OS version, and closes the Speculos sessions of a relaunched remote Speculos

- [#25373](https://github.com/LedgerHQ/ledger-live/pull/25373) [`d4b6a52`](https://github.com/LedgerHQ/ledger-live/commit/d4b6a52b8c3932380c65ae3c2e4ba470c2194d9b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump @ledgerhq/crypto-icons to 2.0.8 for square network badges and drop the XRP Manage Tokens overrides

- [#25651](https://github.com/LedgerHQ/ledger-live/pull/25651) [`214b184`](https://github.com/LedgerHQ/ledger-live/commit/214b1846bdaf946483239fe8d8b9bca3958f29ac) Thanks [@amaslakov](https://github.com/amaslakov)! - Fix the Canton offer modal replaying a withdrawn offer's action when a new offer arrives

- [#25330](https://github.com/LedgerHQ/ledger-live/pull/25330) [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(hypercore): Hide Swap on HyperCore account pages and tighten the spacing above the Perps banner on desktop

- [#25399](https://github.com/LedgerHQ/ledger-live/pull/25399) [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the contact address actions as a two-column card grid so long translations no longer crop their labels

- [#25448](https://github.com/LedgerHQ/ledger-live/pull/25448) [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Build fear-and-greed and contacts introduction wording keys from their literal unions

- [#25236](https://github.com/LedgerHQ/ledger-live/pull/25236) [`560ce2e`](https://github.com/LedgerHQ/ledger-live/commit/560ce2e0d9199b844a8a5961ca9563b684a8e071) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Show a fee paid in a token in that token in the operation details

### Patch Changes

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`e4ccb2f`](https://github.com/LedgerHQ/ledger-live/commit/e4ccb2fd0e80dbf63bd8438e97faef73563cac8e), [`5a0ac69`](https://github.com/LedgerHQ/ledger-live/commit/5a0ac6913efd7d7b42788dfbbd3686b9a77d4d75), [`f8c7404`](https://github.com/LedgerHQ/ledger-live/commit/f8c7404b30be25b44b0f1c60ee372bb273df65c4), [`0f2838c`](https://github.com/LedgerHQ/ledger-live/commit/0f2838c248d5cf79b37fd13880b9004152d6f5e9), [`f9d1d83`](https://github.com/LedgerHQ/ledger-live/commit/f9d1d834b25fca00d8791e273f27151256a3723f), [`b230fc9`](https://github.com/LedgerHQ/ledger-live/commit/b230fc9d15fc5be18c1395c32127720fa4543352), [`46908ef`](https://github.com/LedgerHQ/ledger-live/commit/46908efa878b3454dc87b48d0491b80d8e09a1ad), [`db3d130`](https://github.com/LedgerHQ/ledger-live/commit/db3d1302ae59a086e126d3ee0b8ca013c80f9a77), [`147d87d`](https://github.com/LedgerHQ/ledger-live/commit/147d87d6b7bd67011adf7f022ca6de1da4e8fa2b), [`b2f2d95`](https://github.com/LedgerHQ/ledger-live/commit/b2f2d956acffad5645625dc691cd1af25cc6ba9d), [`d390658`](https://github.com/LedgerHQ/ledger-live/commit/d390658602a9d76edd349895e953d6fc352eee1f), [`7d77452`](https://github.com/LedgerHQ/ledger-live/commit/7d77452fa4ff43e377f781a90223fa86b7cce55e), [`67e32e5`](https://github.com/LedgerHQ/ledger-live/commit/67e32e57f1d22d5097200032dc2e7b9c49cf1e7e), [`aca6818`](https://github.com/LedgerHQ/ledger-live/commit/aca68184987bd9251ea8cb814ad317a583888174), [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4), [`24053ae`](https://github.com/LedgerHQ/ledger-live/commit/24053aee3e42f3c38bd6adc969b6b88a8f94df40), [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb), [`afbbfb3`](https://github.com/LedgerHQ/ledger-live/commit/afbbfb396173a84a197863b9cf0db65959c9b226), [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a), [`ad89974`](https://github.com/LedgerHQ/ledger-live/commit/ad89974f3c2f6096daa70d429b330d6c06d935c6), [`c1d2f34`](https://github.com/LedgerHQ/ledger-live/commit/c1d2f347303382fd6394a9ae8b3746a962bd207c), [`edb82f3`](https://github.com/LedgerHQ/ledger-live/commit/edb82f30db924af09901e630d9a8ee58ceefc200), [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`b1b4fdd`](https://github.com/LedgerHQ/ledger-live/commit/b1b4fdda508b2150625b4577c7ffce316a0218db), [`b91252d`](https://github.com/LedgerHQ/ledger-live/commit/b91252d84c1ec3ff268854662e2a7a4ab334649f), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c), [`4755ff6`](https://github.com/LedgerHQ/ledger-live/commit/4755ff6d1827376a4651c76d640d34089107e2bc), [`df87327`](https://github.com/LedgerHQ/ledger-live/commit/df87327cc5a200a198fac23ee926ffff764f89de), [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`b094d66`](https://github.com/LedgerHQ/ledger-live/commit/b094d66bd09698710255e7a1f754b9bfcaa0a974), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`b1cf70d`](https://github.com/LedgerHQ/ledger-live/commit/b1cf70de872f311f1cc4af884c0cf3875f6e57bf), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`8c815a0`](https://github.com/LedgerHQ/ledger-live/commit/8c815a0b397cbd35d49a9ce9690bbda9f649d6a9), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`69913ea`](https://github.com/LedgerHQ/ledger-live/commit/69913ea3e54831b7f6ddf731cd43d2857048e365), [`62afcbf`](https://github.com/LedgerHQ/ledger-live/commit/62afcbf91ddf5c622d670140ce21cd1f34b2992f), [`25ecb6d`](https://github.com/LedgerHQ/ledger-live/commit/25ecb6db88a4a6566cdc4e6259d42369a5335e2f), [`6bb12b6`](https://github.com/LedgerHQ/ledger-live/commit/6bb12b62cf964b8bb137701c5f7d1b5cdc43e6e6), [`06e3668`](https://github.com/LedgerHQ/ledger-live/commit/06e3668c302b4e483774dc661f32e3b49d22e03b), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841), [`27d87de`](https://github.com/LedgerHQ/ledger-live/commit/27d87de711ef01ffe5a21fd9a8f986c455e3c9c7), [`fefcb96`](https://github.com/LedgerHQ/ledger-live/commit/fefcb969e1beebb913e87214923f936d4b63ce54), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`1663731`](https://github.com/LedgerHQ/ledger-live/commit/1663731fef8a41ea69ed82867f8a28d9da326a50), [`2c7d456`](https://github.com/LedgerHQ/ledger-live/commit/2c7d456c2496901a4e4f33f2f01d4df60570f73c), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10), [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a), [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`ae89855`](https://github.com/LedgerHQ/ledger-live/commit/ae898555a9637ca2db1853fe34eadfade620b03c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`4c21466`](https://github.com/LedgerHQ/ledger-live/commit/4c214663e4cd3080f6c7bde278fb4229a19fff30), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`42d1fd6`](https://github.com/LedgerHQ/ledger-live/commit/42d1fd68d14197b3d490118403cd001305f5860d), [`5992665`](https://github.com/LedgerHQ/ledger-live/commit/599266587ecabbe12307d9eac9a85b88e0ab99e2), [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade), [`aec8cf1`](https://github.com/LedgerHQ/ledger-live/commit/aec8cf112d8ab931bc7db1556f200188973d680c), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`3854f2a`](https://github.com/LedgerHQ/ledger-live/commit/3854f2a5178b26b00ec34a347e9f2375892a300d), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5), [`49098c0`](https://github.com/LedgerHQ/ledger-live/commit/49098c0aa70675a3b55bd75b17ad43b8568e8454), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`1860717`](https://github.com/LedgerHQ/ledger-live/commit/1860717a7e6b8017e927a5445e0cf16268aa2172), [`c0f52e3`](https://github.com/LedgerHQ/ledger-live/commit/c0f52e3fca89dd0c2d2fb4ecbb2553e69b7e5c9d), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`43f6c2c`](https://github.com/LedgerHQ/ledger-live/commit/43f6c2c591f57a76117deeedea81830c7f3e3e2f), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a), [`a2c94d1`](https://github.com/LedgerHQ/ledger-live/commit/a2c94d127158e06504d0e50f5f583d3fba7eb2e6), [`6294007`](https://github.com/LedgerHQ/ledger-live/commit/6294007fb64934e6923c4d85dd0ff113ec35e50b), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97), [`2f67cdd`](https://github.com/LedgerHQ/ledger-live/commit/2f67cdd132e7566adaedd6e84bcce81c7da19c61), [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4), [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58), [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237), [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9), [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533), [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b), [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c), [`152fccc`](https://github.com/LedgerHQ/ledger-live/commit/152fccc90360e9a937dc39b7d9af985d269c42fa), [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16), [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00), [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb), [`3b1afb5`](https://github.com/LedgerHQ/ledger-live/commit/3b1afb550854b13348417fdc3f20d22153f7088b), [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a), [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342), [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6), [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c), [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae), [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a), [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4), [`cbb8d46`](https://github.com/LedgerHQ/ledger-live/commit/cbb8d46fd07ce2e34e0f22d2fe14e8807e2c44ef), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`6ebc591`](https://github.com/LedgerHQ/ledger-live/commit/6ebc59110d56e13367caae3fd1f0dae3085288ac), [`c61c5a8`](https://github.com/LedgerHQ/ledger-live/commit/c61c5a8b15b59ec21ab2f0274ca3d7e78dbc53c5), [`06907af`](https://github.com/LedgerHQ/ledger-live/commit/06907af0c36cb57b7320c26d905e934cba996ad3), [`5527a98`](https://github.com/LedgerHQ/ledger-live/commit/5527a98288588e39835fab51c54afd26679e2b35), [`52683b7`](https://github.com/LedgerHQ/ledger-live/commit/52683b7b14a1a28a599c9ba9c186cf12916bd751), [`5807619`](https://github.com/LedgerHQ/ledger-live/commit/58076196fa4c01a19eac93a1ccaf2130d4a39993), [`4362d4e`](https://github.com/LedgerHQ/ledger-live/commit/4362d4ebec82b299659904f5d296db0ac7ea7c4b), [`782c205`](https://github.com/LedgerHQ/ledger-live/commit/782c205be7a5d4a844f74741ac469d8b1f189a8b), [`959bc5c`](https://github.com/LedgerHQ/ledger-live/commit/959bc5cf7c1e9d865916c86714b56b66a6c8cfc9), [`138fe55`](https://github.com/LedgerHQ/ledger-live/commit/138fe558249538ac6e8f6c5983b5a1ac08153320), [`f6f9f0e`](https://github.com/LedgerHQ/ledger-live/commit/f6f9f0eef2a589fd6c2fb9e6cff41c1ed4640c3c), [`dec7401`](https://github.com/LedgerHQ/ledger-live/commit/dec7401dc25f4c4f1abbc23dc3f94673c8334637), [`911f4bc`](https://github.com/LedgerHQ/ledger-live/commit/911f4bcd2ed2583052faf7fa2d67028d789029ad), [`9aaa21c`](https://github.com/LedgerHQ/ledger-live/commit/9aaa21c467ee2b37141347a8f4301defd6b9636d), [`e7e5de6`](https://github.com/LedgerHQ/ledger-live/commit/e7e5de62a17c7febdca11d444296379a150ef8c8), [`a772b50`](https://github.com/LedgerHQ/ledger-live/commit/a772b50cfcf42418f0b368f528db63494b1bf1ce), [`da43922`](https://github.com/LedgerHQ/ledger-live/commit/da43922929ef693a87382dcfe83b34fce96ddec1), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074), [`cf74268`](https://github.com/LedgerHQ/ledger-live/commit/cf74268e58c112da0f00b5640e7b761bb97b4914), [`1bb9ef9`](https://github.com/LedgerHQ/ledger-live/commit/1bb9ef978967f2ffa7e176cf2b276b4ecfb622fa), [`6b74045`](https://github.com/LedgerHQ/ledger-live/commit/6b740451bc0a1c698164821d74fc210a4b451dd5), [`2bf8c04`](https://github.com/LedgerHQ/ledger-live/commit/2bf8c041f54e6400150a49e78515e7f14680606c), [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa), [`440f25f`](https://github.com/LedgerHQ/ledger-live/commit/440f25f86cc2974d80e2c29f823db526dcc5e178), [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004), [`56af9ec`](https://github.com/LedgerHQ/ledger-live/commit/56af9ec64a0dcd29974c02102b2eb75a604940c0), [`2477ff0`](https://github.com/LedgerHQ/ledger-live/commit/2477ff061ff3c13393d4fec2f609602b08813a71), [`d0066fc`](https://github.com/LedgerHQ/ledger-live/commit/d0066fc405cc950a6b46afa8597969e5bdb40421), [`560ce2e`](https://github.com/LedgerHQ/ledger-live/commit/560ce2e0d9199b844a8a5961ca9563b684a8e071)]:
  - @ledgerhq/transaction-observability@0.8.0-next.0
  - @shared/feature-flags@0.33.0-next.0
  - @features/platform-device-onboarding@0.8.0-next.0
  - @domain/entity-currency-crypto@0.21.0-next.0
  - @ledgerhq/coin-bitcoin@1.5.0-next.0
  - @ledgerhq/live-common@38.10.0-next.0
  - @ledgerhq/wallet-btc@2.0.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.14.0-next.0
  - @features/flow-settings@0.2.0-next.0
  - @features/flow-settings-help@0.2.0-next.0
  - @features/flow-settings-security@0.2.0-next.0
  - @features/flow-settings-about@0.2.0-next.0
  - @domain/api-market-trending-categories@0.2.0-next.0
  - @domain/entity-account-context@0.2.0-next.0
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
  - @features/flow-portfolio-services-entry-points@0.4.0-next.0
  - @domain/entity-account@0.5.0-next.0
  - @domain/entity-network@0.2.0-next.0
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
  - @features/flow-account-detail-hero@0.6.0-next.0
  - @features/flow-contacts-detail@0.6.0-next.0
  - @features/flow-contacts-list@0.13.0-next.0
  - @features/flow-history-export@0.3.0-next.0
  - @features/flow-pay-balance@0.12.0-next.0
  - @features/flow-pay-card-assets@0.8.0-next.0
  - @features/flow-pay-contact@0.11.0-next.0
  - @features/platform-assets-table@0.4.0-next.0
  - @features/platform-style@0.6.0-next.0
  - @shared/ui-info-state@0.9.0-next.0
  - @shared/cloud-sync@0.4.0-next.0
  - @features/platform-predictions@0.5.0-next.0
  - @features/flow-predictions@0.5.0-next.0
  - @features/platform-intent-hyperliquid-sign@0.1.0-next.0
  - @features/platform-observability-redaction@0.2.0-next.0
  - @domain/entity-client-identity@0.7.0-next.0
  - @shared/api-services@0.14.0-next.0
  - @features/platform-currencies@0.15.0-next.0
  - @ledgerhq/coin-cardano@3.2.0-next.0
  - @domain/api-aggregated-assets@0.8.0-next.0
  - @shared/linking@0.5.0-next.0
  - @features/flow-settings-general@0.2.0-next.0
  - @features/flow-settings-privacy@0.2.0-next.0
  - @ledgerhq/live-dmk-desktop@0.28.0-next.0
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
  - @ledgerhq/asset-aggregation@0.20.1-next.0
  - @ledgerhq/asset-detail@0.13.3-next.0
  - @ledgerhq/wallet-analytics@0.5.8-next.0
  - @ledgerhq/wallet-pnl@0.10.2-next.0
  - @ledgerhq/live-send@0.2.3-next.0
  - @ledgerhq/coin-zcash@1.3.1-next.0
  - @ledgerhq/coin-casper@3.9.1-next.0
  - @ledgerhq/coin-stacks@0.38.1-next.0
  - @ledgerhq/live-signer-evm@0.24.8-next.0
  - @ledgerhq/live-signer-tron@0.2.8-next.0
  - @domain/entity-account-alias@0.3.1-next.0
  - @domain/entity-account-name@0.5.1-next.0
  - @features/flow-contacts@0.18.3-next.0
  - @features/flow-pay-card@0.9.3-next.0
  - @features/flow-pay-card-details@0.12.1-next.0
  - @features/flow-pay-card-auth@0.14.1-next.0
  - @features/flow-pay-deposit@0.7.1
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

- [#23224](https://github.com/LedgerHQ/ledger-live/pull/23224) [`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede) Thanks [@cted-ledger](https://github.com/cted-ledger)! - give the zcash currencies their own zcash family: served by coin-zcash and the desktop zcash family module, and still presented to live apps as bitcoin-family currencies

- [#25112](https://github.com/LedgerHQ/ledger-live/pull/25112) [`1212cce`](https://github.com/LedgerHQ/ledger-live/commit/1212ccec295fecbb8fd023f5a13ded5851b4d208) Thanks [@deepyjr](https://github.com/deepyjr)! - Cap the Asset and Account Detail back history at three pages so Back reaches the entry point

- [#24874](https://github.com/LedgerHQ/ledger-live/pull/24874) [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Report how a verify-address intent ended as a Result, stop the remaining device requests and the running signer action of a cancelled verification, and give the Device Intent Executor wrappers the error screen the user closed

- [#25150](https://github.com/LedgerHQ/ledger-live/pull/25150) [`0402a49`](https://github.com/LedgerHQ/ledger-live/commit/0402a49664305a1d23056cad9b288576331f7ffb) Thanks [@deepyjr](https://github.com/deepyjr)! - Load the wallet state together with the accounts at startup so custom account names no longer reset to the default

- [#25015](https://github.com/LedgerHQ/ledger-live/pull/25015) [`0ed522e`](https://github.com/LedgerHQ/ledger-live/commit/0ed522eb7807af4e815f2aa3fd7d2bc18a1d35fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Add an app-toggles DevTools tool with a toggle to hide the pre-release overlay on nightly builds

- [#25127](https://github.com/LedgerHQ/ledger-live/pull/25127) [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify the receive address on the device with the Device Intent Executor, and show whether it matches once the user confirms on the device

- [#24968](https://github.com/LedgerHQ/ledger-live/pull/24968) [`929daee`](https://github.com/LedgerHQ/ledger-live/commit/929daee1dfbc309739a3b27af971b588e052f76a) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Bump `@ledgerhq/zcash-utils` to 2.10.0. `parsePczt` returns the unified address the user entered for an output (`userAddress`, `userAddressReceivers`), and the Windows binary links the C runtime statically, so it loads on a machine without the Visual C++ Redistributable.

- [#24864](https://github.com/LedgerHQ/ledger-live/pull/24864) [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `accountStatus` and `assetStatus` account data kinds: whether an account was ever used and the onboarding it needs before it receives or sends, and per asset the activation it needs before holding it. No source answers them yet

- [#24947](https://github.com/LedgerHQ/ledger-live/pull/24947) [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Agent Intent new badge from the agentIntent flag and track it

- [#25197](https://github.com/LedgerHQ/ledger-live/pull/25197) [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Baanx manage assets page (`/manage-assets`) from the Pay card Add asset button instead of `/dashboard/accounts/crypto`

- [#25170](https://github.com/LedgerHQ/ledger-live/pull/25170) [`3d08df9`](https://github.com/LedgerHQ/ledger-live/commit/3d08df951fb2c440e7411131c4d3b42f7134b336) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add a Manage button on the XRP account that opens a Manage assets dialog listing its tokens, and remove the Manage token and Remove token actions from XRP token accounts

- [#25042](https://github.com/LedgerHQ/ledger-live/pull/25042) [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Enable the `currencyInjective` flag by default, so Injective stays available when remote config fails to load.

- [#25176](https://github.com/LedgerHQ/ledger-live/pull/25176) [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the asset, its network and a close button in the header of the new receive address dialog

- [#24744](https://github.com/LedgerHQ/ledger-live/pull/24744) [`a50e346`](https://github.com/LedgerHQ/ledger-live/commit/a50e34633e76c5e78472a5d50378ab16b5064d7b) Thanks [@thesan](https://github.com/thesan)! - Honor the updater feed, signature feed and public key overrides in every build that is not a production release, not only in prereleases

- [#25005](https://github.com/LedgerHQ/ledger-live/pull/25005) [`671a1c8`](https://github.com/LedgerHQ/ledger-live/commit/671a1c822ddbc4d86276cc58c6da54fc55ebb48e) Thanks [@qperrot](https://github.com/qperrot)! - Update @ledgerhq/coin-stellar to 12.2.3: validate a send against the spendable balance, show trustline changes with a zero value and split liquidity pool operations per reserve

- [#24742](https://github.com/LedgerHQ/ledger-live/pull/24742) [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.1, `@ledgerhq/live-currency-format` 0.17.1).

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#24710](https://github.com/LedgerHQ/ledger-live/pull/24710) [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Store CAL token categories and return them in Wallet API currency.list

- [#24786](https://github.com/LedgerHQ/ledger-live/pull/24786) [`99b6ac4`](https://github.com/LedgerHQ/ledger-live/commit/99b6ac42226db15f35b9b2ea26f8d54847741ad7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Show a placeholder for unreadable card amounts and keep crypto address sorting stable when a countervalue is missing

- [#24972](https://github.com/LedgerHQ/ledger-live/pull/24972) [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump color to v5, which ships its own types, and drop @types/color

- [#25210](https://github.com/LedgerHQ/ledger-live/pull/25210) [`f7ac0a4`](https://github.com/LedgerHQ/ledger-live/commit/f7ac0a49b09243671e62772d1dea4b9e868b0f77) Thanks [@LL782](https://github.com/LL782)! - Run 1 renderer storage flush at a time, so a second close or quit waits for the writes of the first

- [#24933](https://github.com/LedgerHQ/ledger-live/pull/24933) [`0ca351c`](https://github.com/LedgerHQ/ledger-live/commit/0ca351cd87534645d48b7f6350ae77f0894263a6) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton offer in CC or a CAL token's unit only when both its instrument id and admin match, looking a CAL token up in CAL when its sub-account is missing, and label any other offer's amount "Unknown token", with its instrument id and admin in the details

- [#25202](https://github.com/LedgerHQ/ledger-live/pull/25202) [`7d53e6d`](https://github.com/LedgerHQ/ledger-live/commit/7d53e6d00fee463c822628e73421c6d4daee59f8) Thanks [@semeano](https://github.com/semeano)! - Show the UTXO notice again on the Zcash receive flow

- [#24984](https://github.com/LedgerHQ/ledger-live/pull/24984) [`1965b3b`](https://github.com/LedgerHQ/ledger-live/commit/1965b3bf273684efccf61f389d5affe64a168900) Thanks [@kentoforik](https://github.com/kentoforik)! - Skip the Perps withdraw submit and the deposit swap tracking when transaction broadcast is disabled

- [#24905](https://github.com/LedgerHQ/ledger-live/pull/24905) [`7517a80`](https://github.com/LedgerHQ/ledger-live/commit/7517a800a3d4b2f813c4e155db69bcf417d64e40) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Engagement code and the dead SyncDesktop onboarding scene

- [#25063](https://github.com/LedgerHQ/ledger-live/pull/25063) [`1c9fff0`](https://github.com/LedgerHQ/ledger-live/commit/1c9fff0cf0d461add56e9349790373d5b582625a) Thanks [@semeano](https://github.com/semeano)! - Show the Send "Get {ticker}" CTA on insufficient funds only when Buy is available for the currency

- [#24904](https://github.com/LedgerHQ/ledger-live/pull/24904) [`c6deea6`](https://github.com/LedgerHQ/ledger-live/commit/c6deea63c07bcde78d315bcbdabb73fec24bd09c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Swap, Earn, Card, Borrow, Perps and Wallet API exchange code

- [#25149](https://github.com/LedgerHQ/ledger-live/pull/25149) [`d4171a1`](https://github.com/LedgerHQ/ledger-live/commit/d4171a1120cf3f121c1618a2c55171db09d4e00c) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Ledger Sync main screen from the Ledger Sync deeplink instead of the last screen viewed

- [#24953](https://github.com/LedgerHQ/ledger-live/pull/24953) [`4f58ecb`](https://github.com/LedgerHQ/ledger-live/commit/4f58ecb0b7ccff4059975de8be53c8d1d0ffa184) Thanks [@henri-ly](https://github.com/henri-ly)! - Block sends of tokens that CAL tags `non_transferable`, instead of a hardcoded list

- [#24865](https://github.com/LedgerHQ/ledger-live/pull/24865) [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make the `coin_module_call` tiers remotely configurable: a new `methodTiers` param of the `coinObservability` flag moves a coin-module method to the `transaction`, `preparation`, `sync` or `off` tier without a release. `craftTransactionData` moves to the `preparation` tier, since the bridge calls it on every edit of a transaction, and each `coin_module_call` now carries its `tier`. `shouldTransmitCoinModuleCall` is removed: `createCoinModuleCallTransmitter` holds the whole policy.

- [#25172](https://github.com/LedgerHQ/ledger-live/pull/25172) [`5c0fdd1`](https://github.com/LedgerHQ/ledger-live/commit/5c0fdd126d68326f30d4ab911a69c79d718ed493) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(solana): report the network fee, account deposit, locked reserve and shortfall apart in Solana insufficient SOL errors, including the token account rent of `token.createATA`

- [#24782](https://github.com/LedgerHQ/ledger-live/pull/24782) [`a2a5926`](https://github.com/LedgerHQ/ledger-live/commit/a2a5926407deefc147511c80e786ec5298bd0f1c) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Remove the redundant memo field from Cosmos transactions and keep memoType and memoValue

- [#24712](https://github.com/LedgerHQ/ledger-live/pull/24712) [`52989bd`](https://github.com/LedgerHQ/ledger-live/commit/52989bd859af9f162d0a01758fb1d0c366f767de) Thanks [@LL782](https://github.com/LL782)! - Fix lost app.json saves when a window params save comes within the debounce delay.

- [#24868](https://github.com/LedgerHQ/ledger-live/pull/24868) [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-status DevTools tool, reading the `accountStatus` and `assetStatus` kinds per account and asset with the gates they make, and both kinds to the mock source

- [#25020](https://github.com/LedgerHQ/ledger-live/pull/25020) [`cba4e59`](https://github.com/LedgerHQ/ledger-live/commit/cba4e590cd5adbcc11d4cdb809642ad223ac561a) Thanks [@LL782](https://github.com/LL782)! - Read and write the discover record through 1 useDiscoverDB hook in each app

- [#25155](https://github.com/LedgerHQ/ledger-live/pull/25155) [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an account discovery DevTools page: scan a currency with the scan accounts Device Intent and list the accounts found with what the scan cost

- [#24974](https://github.com/LedgerHQ/ledger-live/pull/24974) [`6934be2`](https://github.com/LedgerHQ/ledger-live/commit/6934be2edd36794a5b6b892cedd8be235b568585) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace react-motion with a CSS transition in the device swivel icons

- [#25012](https://github.com/LedgerHQ/ledger-live/pull/25012) [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a) Thanks [@dilaouid](https://github.com/dilaouid)! - Add Bitcoin Signet currency (bitcoin_signet)

- [#25085](https://github.com/LedgerHQ/ledger-live/pull/25085) [`291cc2d`](https://github.com/LedgerHQ/ledger-live/commit/291cc2d4bcc47fb69bcc8c7cd62fb6332a68ba4c) Thanks [@deepyjr](https://github.com/deepyjr)! - Move the History CSV export dialog into the shared @features/flow-history-export flow, with no visible change on desktop

- [#25139](https://github.com/LedgerHQ/ledger-live/pull/25139) [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42) Thanks [@LL782](https://github.com/LL782)! - Keep the OFAC blocked screen when a refetch of the check fails after a 451

- [#24901](https://github.com/LedgerHQ/ledger-live/pull/24901) [`ec37034`](https://github.com/LedgerHQ/ledger-live/commit/ec370344705f2be7985729e901879d96138d6e47) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the device action and device intent executor files

- [#24882](https://github.com/LedgerHQ/ledger-live/pull/24882) [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the Ledger Sync result of an add or remove member run when the device disconnects after the user approved it, unless Ledger Sync was reset in between. Each app orders late results with its own result order, passed in every add and remove member input. Ledger Wallet Desktop tracks the activation when the result arrives, so a late activation is tracked too.

- [#24613](https://github.com/LedgerHQ/ledger-live/pull/24613) [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Animate the Send and Predictions dialog heights with Lumen's `animated` Dialog prop instead of `@shared/ui-animated-height`, which is removed

- [#25336](https://github.com/LedgerHQ/ledger-live/pull/25336) [`bbd329b`](https://github.com/LedgerHQ/ledger-live/commit/bbd329b9fd0f63766fcb7c3c9f6fbea3c45d0286) Thanks [@ben778899](https://github.com/ben778899)! - Add release notes for Ledger Wallet Desktop 4.30.0.

- [#24992](https://github.com/LedgerHQ/ledger-live/pull/24992) [`287cc7c`](https://github.com/LedgerHQ/ledger-live/commit/287cc7cacb509edd92326b7c6271dfdba42ddd22) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the side drawer close button after a device step: a reader of the device blocked state mounted while the last blocker unmounts no longer stays blocked

- [#24799](https://github.com/LedgerHQ/ledger-live/pull/24799) [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update @ledgerhq/coin-evm, handle EVM operations with no nonce, and stop including in a native send's amount a fee another account paid, such as a zkSync paymaster

- [#24846](https://github.com/LedgerHQ/ledger-live/pull/24846) [`5030038`](https://github.com/LedgerHQ/ledger-live/commit/50300388e60a2afd79f14935309bf44d07de0afa) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit execution between desktop and mobile

- [#24860](https://github.com/LedgerHQ/ledger-live/pull/24860) [`c8b2a04`](https://github.com/LedgerHQ/ledger-live/commit/c8b2a04b0cf138801a9ccea3934c6bdc3f8b0406) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit review details and success params between desktop and mobile

- [#25173](https://github.com/LedgerHQ/ledger-live/pull/25173) [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Name the asset received and its network on the new receive address screen

- [#25092](https://github.com/LedgerHQ/ledger-live/pull/25092) [`3f3d812`](https://github.com/LedgerHQ/ledger-live/commit/3f3d812c1f1bdc4b5a9eab4706bb88e079e1b31e) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Show the Learn more link under the binding error's explanation instead of in its title, and say how to enable blind signing

- [#24945](https://github.com/LedgerHQ/ledger-live/pull/24945) [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive list and deeplink sections to the receive DevTools tool: the bindings list each account and token from the account model, and the apps open receive through their current receive openers

- [#24861](https://github.com/LedgerHQ/ledger-live/pull/24861) [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7) Thanks [@henri-ly](https://github.com/henri-ly)! - Check a Solana transaction's blockhash before simulating it and report an expired one as `SolanaTxBlockhashExpired`, shown as is in the send flows with wording that asks the user to try again. Durable-nonce transactions skip the check, and a simulation that cannot find the blockhash runs once more after 500 ms

- [#25136](https://github.com/LedgerHQ/ledger-live/pull/25136) [`915ff18`](https://github.com/LedgerHQ/ledger-live/commit/915ff18f05bdd1b267d98a3e3793330e2d99cab1) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Read the Celo fee asset from coin-evm: fees in their token's units, a FEES operation for a fee paid in a token, and operation details in that token. `getCeloTransactionFeeCurrency` is deprecated

- [#24885](https://github.com/LedgerHQ/ledger-live/pull/24885) [`f6b0bd4`](https://github.com/LedgerHQ/ledger-live/commit/f6b0bd4699b8e8dad4865b0ee6cfbcd60177ed7c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Send, Canton, Aleo, EVM delegation and Web3 Hub code

- [#25118](https://github.com/LedgerHQ/ledger-live/pull/25118) [`81a7507`](https://github.com/LedgerHQ/ledger-live/commit/81a75074d037b08333f228d6fa7d593e1dc87060) Thanks [@LL782](https://github.com/LL782)! - Flush the pending storage writes before the window closes or the app quits

- [#24884](https://github.com/LedgerHQ/ledger-live/pull/24884) [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the React exports of live-dmk-shared to a `@ledgerhq/live-dmk-shared/react` entry point so the root entry imports no React

- [#24843](https://github.com/LedgerHQ/ledger-live/pull/24843) [`7dcd783`](https://github.com/LedgerHQ/ledger-live/commit/7dcd783f05b13b8433250c6a9aa48dec6d63ef8e) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: bump coin-xrp to 13.8.0, offer Max when sending a token, show the issuer fee and Receive/Buy for an unactivated account on the review step, add new error messages, list a token settings edit on the XRP account only

- [#25203](https://github.com/LedgerHQ/ledger-live/pull/25203) [`3962b9a`](https://github.com/LedgerHQ/ledger-live/commit/3962b9a38998a5ff4e39cd045aa03bf8fe3dba3a) Thanks [@LL782](https://github.com/LL782)! - Resolve db.setKey once main holds the value, so the quit flush does not wait for each debounced disk write

- [#25202](https://github.com/LedgerHQ/ledger-live/pull/25202) [`7d53e6d`](https://github.com/LedgerHQ/ledger-live/commit/7d53e6d00fee463c822628e73421c6d4daee59f8) Thanks [@semeano](https://github.com/semeano)! - Move the desktop Zcash UI out of the bitcoin family into its own family module

- [#25007](https://github.com/LedgerHQ/ledger-live/pull/25007) [`4110ced`](https://github.com/LedgerHQ/ledger-live/commit/4110ced7d44e38a5e5acf71ae090425ca5972c1a) Thanks [@deepyjr](https://github.com/deepyjr)! - chore(lumen): bump ui-react to 0.1.73 (LIVE-41584)

  `SegmentedControl` fixes its RTL scroll overflow and its scroll arrows no longer fade, size-32 `Spot` icons grow from 12 to 16 px, size-32 `DotSymbol` corners from 10 to 12, decorative `ProgressBar` fills use the `decorativeStrong*` tokens and `Dialog` gains an optional `animated` prop.

- [#24632](https://github.com/LedgerHQ/ledger-live/pull/24632) [`0d2408b`](https://github.com/LedgerHQ/ledger-live/commit/0d2408b512c57c64a1060088181c1eb22205f1c9) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Sign raw Sui transactions through Wallet API

- [#25098](https://github.com/LedgerHQ/ledger-live/pull/25098) [`f9c75e0`](https://github.com/LedgerHQ/ledger-live/commit/f9c75e0aacaa5776225257a9c23b8fc674ba7ae5) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Let a coin family register an account dialog, mounted once in GlobalDialogs and opened with `openFamilyDialog`

- [#24254](https://github.com/LedgerHQ/ledger-live/pull/24254) [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b) Thanks [@qperrot](https://github.com/qperrot)! - Disable speed up and cancel (RBF) on transactions broadcast by a sell flow

- [#25054](https://github.com/LedgerHQ/ledger-live/pull/25054) [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make `DEFAULT_METHOD_TIERS` a whitelist of the observed coin-module methods: a method it does not list is `off` unless the `coinObservability` flag gives it a tier, and live-common no longer checks at compile time that it names every method of the contract, so a coin-module-framework release that adds a method no longer breaks the build.

- [#25175](https://github.com/LedgerHQ/ledger-live/pull/25175) [`832b6fd`](https://github.com/LedgerHQ/ledger-live/commit/832b6fd06c64a879c95b4baccc6dd8b111e3f4ac) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Show not enough balance for a Sui token amount above its balance, and compute token send max from the token balance

- [#24862](https://github.com/LedgerHQ/ledger-live/pull/24862) [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: opt-out mode for removing a token, its pending row and device fields, a token missing from the balance drops its account, and the opt-out error messages

- [#24976](https://github.com/LedgerHQ/ledger-live/pull/24976) [`e516034`](https://github.com/LedgerHQ/ledger-live/commit/e5160345b50c0dc9e7c490da72d641c631d2ef7f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused lodash, invariant, prop-types and @types dependencies, and stop relying on the global React namespace in types-live

- [#25133](https://github.com/LedgerHQ/ledger-live/pull/25133) [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Lay out the zones of the new receive address screen

- [#25225](https://github.com/LedgerHQ/ledger-live/pull/25225) [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Animate the receive QR code on desktop too: a shimmer while the address loads, and a ripple when it is copied from the code or the Copy button

- [#24917](https://github.com/LedgerHQ/ledger-live/pull/24917) [`3321629`](https://github.com/LedgerHQ/ledger-live/commit/3321629d1a473d0e2eb49e92ae12a8a3c9a05131) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): margin header and contact match in new send flow lwd

- [#24647](https://github.com/LedgerHQ/ledger-live/pull/24647) [`af01e1d`](https://github.com/LedgerHQ/ledger-live/commit/af01e1d6d4b930c8ad6887e93201d38d4f434940) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.93.0

  - Updated `oxlint` to `1.93.0`

- [#24916](https://github.com/LedgerHQ/ledger-live/pull/24916) [`8b667f3`](https://github.com/LedgerHQ/ledger-live/commit/8b667f33e565cabb793f128b78f3b6bfb83037b5) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency electron to v45.3.2

  - Updated `electron` to `45.3.2`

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

- [#25221](https://github.com/LedgerHQ/ledger-live/pull/25221) [`35fa0ca`](https://github.com/LedgerHQ/ledger-live/commit/35fa0ca78c4675376df8ac8882994e703ccefb57) Thanks [@LL782](https://github.com/LL782)! - Share the read of a storage file between concurrent calls, so a later read does not replace a value that a setKey just set

- [#24981](https://github.com/LedgerHQ/ledger-live/pull/24981) [`317d45a`](https://github.com/LedgerHQ/ledger-live/commit/317d45adf36c1ae3361c9596c9f4bc4734e62be4) Thanks [@thesan](https://github.com/thesan)! - Check the signature of an app update before downloading it

- [#25107](https://github.com/LedgerHQ/ledger-live/pull/25107) [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: delete a token from Manage assets on mobile

- [#25108](https://github.com/LedgerHQ/ledger-live/pull/25108) [`fa0438d`](https://github.com/LedgerHQ/ledger-live/commit/fa0438d5bbad6e77164b5ab10ce2b878205b8b27) Thanks [@semeano](https://github.com/semeano)! - Show a single network fee option in Send when every estimated fee preset costs the same

- [#25047](https://github.com/LedgerHQ/ledger-live/pull/25047) [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Route every receive entry point through one rule that opens the new receive dialog behind the newReceiveFlow flag

- [#24912](https://github.com/LedgerHQ/ledger-live/pull/24912) [`b7fb0c1`](https://github.com/LedgerHQ/ledger-live/commit/b7fb0c1ff2d2522d2062e781f2fc592599b1922a) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): Give the Add contact and Send buttons of the new send flow recipient card the same width in every language in LWD

- [#25192](https://github.com/LedgerHQ/ledger-live/pull/25192) [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the address shown on the new receive address screen, with the Zcash choice between its public and private addresses

- [#25196](https://github.com/LedgerHQ/ledger-live/pull/25196) [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the QR card and the address on the new receive address dialog, and the Zcash choice between public and private addresses

- [#25160](https://github.com/LedgerHQ/ledger-live/pull/25160) [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the new receive screen data from the account model, and tell Tron's inactive account from its account status

- [#24952](https://github.com/LedgerHQ/ledger-live/pull/24952) [`6078fe6`](https://github.com/LedgerHQ/ledger-live/commit/6078fe6dd0352e0e5faedb3973db6c3812fb775f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Wait for the Perps withdraw to show in the HyperCore balance, and refresh it when the withdraw form opens

- [#25222](https://github.com/LedgerHQ/ledger-live/pull/25222) [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a skeleton on the new receive address screen while the address loads, and an error with Retry when it cannot be read

- [#23784](https://github.com/LedgerHQ/ledger-live/pull/23784) [`f31669c`](https://github.com/LedgerHQ/ledger-live/commit/f31669c66b754675f8004372543f5c296cd12163) Thanks [@KVNLS](https://github.com/KVNLS)! - Report failed renderer store writes and wait for the store to clear before relaunching after a hard reset

- [#24903](https://github.com/LedgerHQ/ledger-live/pull/24903) [`e03eb3f`](https://github.com/LedgerHQ/ledger-live/commit/e03eb3f25e8fd4eb3e5d17af6907fbf8a5174e76) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused navigation exports and route names from the apps

- [#24989](https://github.com/LedgerHQ/ledger-live/pull/24989) [`79d8899`](https://github.com/LedgerHQ/ledger-live/commit/79d8899115c08d2e62bde0f180ef2dd2edacdfb6) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports in Wallet XP desktop code, including the unused `Page.MarketCoin`, `GraphTrackingScreenName.Asset` and `GraphTrackingScreenName.Market` analytics names

- [#24913](https://github.com/LedgerHQ/ledger-live/pull/24913) [`79da9a3`](https://github.com/LedgerHQ/ledger-live/commit/79da9a3dd691d66e3d10e63307839964ed740805) Thanks [@deepyjr](https://github.com/deepyjr)! - Show delegation amounts with at most 4 decimals, the exact amount in a tooltip, and hide the Solana active column

- [#24639](https://github.com/LedgerHQ/ledger-live/pull/24639) [`a36827d`](https://github.com/LedgerHQ/ledger-live/commit/a36827d7be2d435960eb1689e9ffda6a5736d6b0) Thanks [@ishaba](https://github.com/ishaba)! - Tronify: say the energy delivery may take up to 2 minutes, and link to the provider terms without a source flag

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

- [#24894](https://github.com/LedgerHQ/ledger-live/pull/24894) [`f008404`](https://github.com/LedgerHQ/ledger-live/commit/f0084046d8db55822fc30a27acb2dee3dccfcfa1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: remove a token, behind `enabledTokenStandards`. Token account pages get one header action: Manage token for an IOU, which offers Advanced settings and Remove token, and Remove token for an MPT. Remove token is disabled while the token is frozen or its removal pending, and signs an `optOut`, asks to send a held balance first, and shows the XRP it unlocks. The trust limit edit moves from the balance footer into Manage token.

- [#24855](https://github.com/LedgerHQ/ledger-live/pull/24855) [`a650f44`](https://github.com/LedgerHQ/ledger-live/commit/a650f4490c10c997ea31debe198ab6988a78d1e5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: rippling switch on a trust line and Max switch for the trust limit

- [#24888](https://github.com/LedgerHQ/ledger-live/pull/24888) [`0a659c3`](https://github.com/LedgerHQ/ledger-live/commit/0a659c3a71c902aaf951d76cfd9362f939711487) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP token send: issuer fee row on the send flow's amount step

  Send flow: address warnings that have a support article show a Learn more link, such as the XRP warning when sending a token to its issuer

  XRP recipient errors and warnings: a short title and a description, so the address banners no longer cut them

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`081c422`](https://github.com/LedgerHQ/ledger-live/commit/081c422494180f04d0fbaf9de4d59370d7927863), [`ed22b28`](https://github.com/LedgerHQ/ledger-live/commit/ed22b28719c1beff10352eb33901035a02b8555c), [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc), [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6), [`a869e8b`](https://github.com/LedgerHQ/ledger-live/commit/a869e8b37d098ba06c01d36516ad7a6abb9aa0a5), [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673), [`929daee`](https://github.com/LedgerHQ/ledger-live/commit/929daee1dfbc309739a3b27af971b588e052f76a), [`98fb89f`](https://github.com/LedgerHQ/ledger-live/commit/98fb89f13d32e56709360157f71c67ff1eccd458), [`15c9095`](https://github.com/LedgerHQ/ledger-live/commit/15c9095eb614c8bda7b5c47f18031667b3047a4a), [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3), [`57fb0bf`](https://github.com/LedgerHQ/ledger-live/commit/57fb0bfb2bbae6f63434c7a5c023244d4d372304), [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143), [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41), [`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced), [`a68bf6d`](https://github.com/LedgerHQ/ledger-live/commit/a68bf6de157e806306ab3d991a1fade06a7bcfc0), [`842aec2`](https://github.com/LedgerHQ/ledger-live/commit/842aec20f45ccf672a3a04b93f8f1056d5917f08), [`99b84d2`](https://github.com/LedgerHQ/ledger-live/commit/99b84d26e7fe249a2d322d54472790afffaa4807), [`e09bb31`](https://github.com/LedgerHQ/ledger-live/commit/e09bb313b8a57ca7a0b410b6959be0ec78b81191), [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294), [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707), [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39), [`671a1c8`](https://github.com/LedgerHQ/ledger-live/commit/671a1c822ddbc4d86276cc58c6da54fc55ebb48e), [`e3d0630`](https://github.com/LedgerHQ/ledger-live/commit/e3d063017d281be326dbca1a4504ee559a9e9f22), [`f82d808`](https://github.com/LedgerHQ/ledger-live/commit/f82d8080480437ccb351d111cabb1e3ee110d63b), [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7), [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c), [`28984f6`](https://github.com/LedgerHQ/ledger-live/commit/28984f653f0a7e549352e89feea59a634365c62a), [`5ebd183`](https://github.com/LedgerHQ/ledger-live/commit/5ebd183fc24a0fa50e61fd66273cbfb17a37868a), [`2e761cc`](https://github.com/LedgerHQ/ledger-live/commit/2e761ccb7416b0ba60b5f325c8237761e75a9b8d), [`4060186`](https://github.com/LedgerHQ/ledger-live/commit/40601866b3d1903e03be990373f9152ac3418223), [`0ca351c`](https://github.com/LedgerHQ/ledger-live/commit/0ca351cd87534645d48b7f6350ae77f0894263a6), [`1965b3b`](https://github.com/LedgerHQ/ledger-live/commit/1965b3bf273684efccf61f389d5affe64a168900), [`1c9fff0`](https://github.com/LedgerHQ/ledger-live/commit/1c9fff0cf0d461add56e9349790373d5b582625a), [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2), [`4f58ecb`](https://github.com/LedgerHQ/ledger-live/commit/4f58ecb0b7ccff4059975de8be53c8d1d0ffa184), [`8d983e8`](https://github.com/LedgerHQ/ledger-live/commit/8d983e84c8762207b4af82ef8d877986061d8282), [`40352f0`](https://github.com/LedgerHQ/ledger-live/commit/40352f0168431eb69c44832e80e07e5660bd090f), [`b138196`](https://github.com/LedgerHQ/ledger-live/commit/b138196145d8581a78bfb721151d3eee1d37e071), [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7), [`301aafa`](https://github.com/LedgerHQ/ledger-live/commit/301aafac69656abedfccbf8acbd4634d9eb6f9bb), [`a2a5926`](https://github.com/LedgerHQ/ledger-live/commit/a2a5926407deefc147511c80e786ec5298bd0f1c), [`b770536`](https://github.com/LedgerHQ/ledger-live/commit/b77053689b942642434c55e0de68fc987cbb661c), [`94093ac`](https://github.com/LedgerHQ/ledger-live/commit/94093ace3ca8b077b832e9366f7edfdb36e5fd4f), [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f), [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2), [`b3b30ca`](https://github.com/LedgerHQ/ledger-live/commit/b3b30ca316c00c6cb15ab071e7805f4a7fc0f05e), [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7), [`e0888fd`](https://github.com/LedgerHQ/ledger-live/commit/e0888fd78c1a9152c4b1641533b7f8061fa11d80), [`91e2fd8`](https://github.com/LedgerHQ/ledger-live/commit/91e2fd88699d0c2fbed156aab8af4d8ed78b5a68), [`02e892d`](https://github.com/LedgerHQ/ledger-live/commit/02e892ddfc1db6c12889d78b374a003e47912de3), [`a1f1062`](https://github.com/LedgerHQ/ledger-live/commit/a1f1062c50e1093d09dc5c20bd7bd9b2678f8b37), [`dc0e3ad`](https://github.com/LedgerHQ/ledger-live/commit/dc0e3ad24843961f7f71772b288c2dba473e93b0), [`1f4db3d`](https://github.com/LedgerHQ/ledger-live/commit/1f4db3d7f2c77858c66b503321127c91586bac61), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`36284d6`](https://github.com/LedgerHQ/ledger-live/commit/36284d633c1961face1500f58fa2fc271cfb8ab5), [`0b3bf6b`](https://github.com/LedgerHQ/ledger-live/commit/0b3bf6b17426b5b60e3cbbc9dbca4e2207673c74), [`291cc2d`](https://github.com/LedgerHQ/ledger-live/commit/291cc2d4bcc47fb69bcc8c7cd62fb6332a68ba4c), [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42), [`74c967e`](https://github.com/LedgerHQ/ledger-live/commit/74c967eb7dda848648df0db683910140b5d6e906), [`3d9e16e`](https://github.com/LedgerHQ/ledger-live/commit/3d9e16e2de416fabd1a06e74dfc1235e4cb5c48d), [`cbb1cc6`](https://github.com/LedgerHQ/ledger-live/commit/cbb1cc65fb0ac744eac9fd46eee90f3fd87595fd), [`114ab5f`](https://github.com/LedgerHQ/ledger-live/commit/114ab5f12a49550b01305bd131db441c472b230c), [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e), [`d5ff357`](https://github.com/LedgerHQ/ledger-live/commit/d5ff357b5df4d890cd22574d1cabd96168d0aa84), [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3), [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434), [`2267444`](https://github.com/LedgerHQ/ledger-live/commit/226744400780b00d6468f890d06a821440fb5608), [`4ef9ecd`](https://github.com/LedgerHQ/ledger-live/commit/4ef9ecde87b79d3667170d74e69443203f4b2280), [`c98e265`](https://github.com/LedgerHQ/ledger-live/commit/c98e2659c3236ec7c4664ea28393cfb1eab0e8b0), [`9300f96`](https://github.com/LedgerHQ/ledger-live/commit/9300f9670ca7e76be132ea6fffc24c04c0f0b3ea), [`d27f68a`](https://github.com/LedgerHQ/ledger-live/commit/d27f68ac780099cbd47e533709ebef83f9345d89), [`9f6f480`](https://github.com/LedgerHQ/ledger-live/commit/9f6f48031fad77047e3a6377838816229ba4da5b), [`5030038`](https://github.com/LedgerHQ/ledger-live/commit/50300388e60a2afd79f14935309bf44d07de0afa), [`c8b2a04`](https://github.com/LedgerHQ/ledger-live/commit/c8b2a04b0cf138801a9ccea3934c6bdc3f8b0406), [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6), [`b832756`](https://github.com/LedgerHQ/ledger-live/commit/b83275606480975ee139c431b076a4826b4def95), [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516), [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7), [`8e67516`](https://github.com/LedgerHQ/ledger-live/commit/8e675166ba8dc7eefef71933a27f3e844e5dabc5), [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed), [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499), [`915ff18`](https://github.com/LedgerHQ/ledger-live/commit/915ff18f05bdd1b267d98a3e3793330e2d99cab1), [`cdf122f`](https://github.com/LedgerHQ/ledger-live/commit/cdf122fb665e1738355d95cf93d75f3c759a8816), [`7692d02`](https://github.com/LedgerHQ/ledger-live/commit/7692d02a905fd17f638b71fe868e63576462371b), [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da), [`7dcd783`](https://github.com/LedgerHQ/ledger-live/commit/7dcd783f05b13b8433250c6a9aa48dec6d63ef8e), [`4878776`](https://github.com/LedgerHQ/ledger-live/commit/4878776b5f223d14a0604862b892361a1af88ca5), [`916c78e`](https://github.com/LedgerHQ/ledger-live/commit/916c78e11cddbee3b5836e8d455c93e6b811e417), [`4ea6c56`](https://github.com/LedgerHQ/ledger-live/commit/4ea6c566069a55a0345df95add6dc62e37a30b01), [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5), [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b), [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559), [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b), [`3ac77a8`](https://github.com/LedgerHQ/ledger-live/commit/3ac77a877a5e0dedfc67b595d88b26535aefd5d1), [`e516034`](https://github.com/LedgerHQ/ledger-live/commit/e5160345b50c0dc9e7c490da72d641c631d2ef7f), [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4), [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9), [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70), [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303), [`2959603`](https://github.com/LedgerHQ/ledger-live/commit/29596039c7129ac7a5dd216e1f1c172936bed43b), [`2cdf737`](https://github.com/LedgerHQ/ledger-live/commit/2cdf737ce9d268e248253d1f98bd614c0e30da3f), [`d77070a`](https://github.com/LedgerHQ/ledger-live/commit/d77070a51ec5e8c3cbb9457044991917b3b33a94), [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815), [`3ee9499`](https://github.com/LedgerHQ/ledger-live/commit/3ee9499c13c4c9f0fa02c396736d8b953c662703), [`fa0438d`](https://github.com/LedgerHQ/ledger-live/commit/fa0438d5bbad6e77164b5ab10ce2b878205b8b27), [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da), [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e), [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb), [`c6cc201`](https://github.com/LedgerHQ/ledger-live/commit/c6cc2011f7a2ccc1ac3afd9d3c62195a0fafcedc), [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc), [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea), [`bb23f63`](https://github.com/LedgerHQ/ledger-live/commit/bb23f63969464f78d1e736b4d9d95881e7016e73), [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550), [`aeab021`](https://github.com/LedgerHQ/ledger-live/commit/aeab021a770f44f773a482aef4e84d59f1f8ce74), [`6078fe6`](https://github.com/LedgerHQ/ledger-live/commit/6078fe6dd0352e0e5faedb3973db6c3812fb775f), [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a), [`e49ec73`](https://github.com/LedgerHQ/ledger-live/commit/e49ec73d6b7585296733111b455a20766f9a7e8a), [`2e6c630`](https://github.com/LedgerHQ/ledger-live/commit/2e6c630470a92067b3f4e653787b755c21fb433b), [`7fffee2`](https://github.com/LedgerHQ/ledger-live/commit/7fffee2e21d1a9b056d026bd2ff50431a1b2793a), [`79da9a3`](https://github.com/LedgerHQ/ledger-live/commit/79da9a3dd691d66e3d10e63307839964ed740805), [`13a1746`](https://github.com/LedgerHQ/ledger-live/commit/13a1746e2f3a76a0b0f36d3818b7a18e524e46da), [`3cd826e`](https://github.com/LedgerHQ/ledger-live/commit/3cd826e45ed303ae0d6bb3990bfcf994ca9c4701), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43), [`b004476`](https://github.com/LedgerHQ/ledger-live/commit/b0044764e765d48ff2edabb567a6e71dbd820276), [`a650f44`](https://github.com/LedgerHQ/ledger-live/commit/a650f4490c10c997ea31debe198ab6988a78d1e5), [`0a659c3`](https://github.com/LedgerHQ/ledger-live/commit/0a659c3a71c902aaf951d76cfd9362f939711487), [`118d19c`](https://github.com/LedgerHQ/ledger-live/commit/118d19c07df9b751e4a96fa2dc4ea0e235378d9e)]:
  - @ledgerhq/live-common@38.9.0
  - @ledgerhq/live-wallet@1.3.0
  - @domain/entity-currency-crypto@0.20.0
  - @ledgerhq/types-live@6.133.0
  - @ledgerhq/ledger-wallet-framework@3.13.0
  - @ledgerhq/coin-zcash@1.3.0
  - @features/platform-device-onboarding@0.7.0
  - @features/platform-intent-verify-address@0.5.0
  - @features/flow-receive@0.3.0
  - @domain/entity-account-alias@0.3.0
  - @features/flow-account-detail-hero@0.5.0
  - @domain/entity-account-status@0.1.0
  - @shared/feature-flags@0.32.0
  - @features/flow-agent-intent-entry-points@0.3.0
  - @ledgerhq/coin-canton@3.0.0
  - @features/flow-pay-card-auth@0.14.0
  - @features/flow-pay-card-transactions@0.8.0
  - @domain/api-card-management@0.10.0
  - @ledgerhq/wallet-btc@1.3.0
  - @ledgerhq/coin-bitcoin@1.4.0
  - @ledgerhq/coin-cardano@3.1.0
  - @ledgerhq/coin-casper@3.9.0
  - @ledgerhq/coin-concordium@1.9.0
  - @ledgerhq/coin-filecoin@3.0.0
  - @ledgerhq/coin-stacks@0.38.0
  - @domain/entity-currency-token@0.6.0
  - @domain/api-currency-token@0.9.0
  - @ledgerhq/react-ui@0.57.0
  - @features/flow-pay-card-details@0.12.0
  - @features/flow-app-availability@0.4.0
  - @features/platform-coin-observability@0.3.0
  - @features/platform-account-source-coin-module@0.4.0
  - @features/platform-market-countervalues@0.6.0
  - @domain/entity-market-countervalues@0.6.0
  - @ledgerhq/live-dmk-shared@0.41.0
  - @devtools/bindings@0.17.0
  - @features/flow-history-export@0.2.0
  - @devtools/shell@0.16.0
  - @features/flow-contacts-add-address@0.11.0
  - @features/flow-pay-contact@0.10.0
  - @features/platform-device-intent@5.6.0
  - @shared/analytics@0.5.0
  - @features/platform-intent-wallet-sync@0.4.0
  - @shared/live-config-overrides@0.3.0
  - @features/flow-predictions@0.4.0
  - @domain/entity-account-name@0.5.0
  - @domain/entity-starred-account@0.2.0
  - @features/flow-pay-card-widget@0.8.0
  - @features/flow-pay-balance@0.11.0
  - @ledgerhq/asset-aggregation@0.20.0
  - @ledgerhq/transaction-observability@0.7.0
  - @features/flow-pay-feature-tour@0.11.0
  - @features/flow-pay-bank-transfer@0.6.0
  - @features/flow-account-detail-delegations@0.4.0
  - @ledgerhq/asset-detail@0.13.2
  - @ledgerhq/live-dmk-desktop@0.27.2
  - @ledgerhq/live-send@0.2.2
  - @domain/api-aggregated-assets@0.7.2
  - @domain/api-market-countervalues@0.4.1
  - @domain/entity-currency@0.5.1
  - @features/flow-account-analytics@0.3.1
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.3.3
  - @features/flow-contacts-detail@0.5.1
  - @features/platform-account-analytics@0.2.0
  - @features/platform-assets-table@0.3.2
  - @features/platform-contacts@0.13.1
  - @features/platform-currencies@0.14.1
  - @ledgerhq/wallet-analytics@0.5.7
  - @ledgerhq/wallet-pnl@0.10.1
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
  - @features/flow-pay-deposit@0.7.1
  - @features/flow-pay-request@0.11.1
  - @features/platform-aggregated-assets@0.7.2
  - @domain/entity-contact@0.13.1
  - @features/platform-content-ab-tests@0.2.6

## 4.30.0-next.1

### Minor Changes

- [#25336](https://github.com/LedgerHQ/ledger-live/pull/25336) [`bbd329b`](https://github.com/LedgerHQ/ledger-live/commit/bbd329b9fd0f63766fcb7c3c9f6fbea3c45d0286) Thanks [@ben778899](https://github.com/ben778899)! - Add release notes for Ledger Wallet Desktop 4.30.0.

## 4.30.0-next.0

### Minor Changes

- [#23224](https://github.com/LedgerHQ/ledger-live/pull/23224) [`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede) Thanks [@cted-ledger](https://github.com/cted-ledger)! - give the zcash currencies their own zcash family: served by coin-zcash and the desktop zcash family module, and still presented to live apps as bitcoin-family currencies

- [#25112](https://github.com/LedgerHQ/ledger-live/pull/25112) [`1212cce`](https://github.com/LedgerHQ/ledger-live/commit/1212ccec295fecbb8fd023f5a13ded5851b4d208) Thanks [@deepyjr](https://github.com/deepyjr)! - Cap the Asset and Account Detail back history at three pages so Back reaches the entry point

- [#24874](https://github.com/LedgerHQ/ledger-live/pull/24874) [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Report how a verify-address intent ended as a Result, stop the remaining device requests and the running signer action of a cancelled verification, and give the Device Intent Executor wrappers the error screen the user closed

- [#25150](https://github.com/LedgerHQ/ledger-live/pull/25150) [`0402a49`](https://github.com/LedgerHQ/ledger-live/commit/0402a49664305a1d23056cad9b288576331f7ffb) Thanks [@deepyjr](https://github.com/deepyjr)! - Load the wallet state together with the accounts at startup so custom account names no longer reset to the default

- [#25015](https://github.com/LedgerHQ/ledger-live/pull/25015) [`0ed522e`](https://github.com/LedgerHQ/ledger-live/commit/0ed522eb7807af4e815f2aa3fd7d2bc18a1d35fc) Thanks [@deepyjr](https://github.com/deepyjr)! - Add an app-toggles DevTools tool with a toggle to hide the pre-release overlay on nightly builds

- [#25127](https://github.com/LedgerHQ/ledger-live/pull/25127) [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify the receive address on the device with the Device Intent Executor, and show whether it matches once the user confirms on the device

- [#24968](https://github.com/LedgerHQ/ledger-live/pull/24968) [`929daee`](https://github.com/LedgerHQ/ledger-live/commit/929daee1dfbc309739a3b27af971b588e052f76a) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Bump `@ledgerhq/zcash-utils` to 2.10.0. `parsePczt` returns the unified address the user entered for an output (`userAddress`, `userAddressReceivers`), and the Windows binary links the C runtime statically, so it loads on a machine without the Visual C++ Redistributable.

- [#24864](https://github.com/LedgerHQ/ledger-live/pull/24864) [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `accountStatus` and `assetStatus` account data kinds: whether an account was ever used and the onboarding it needs before it receives or sends, and per asset the activation it needs before holding it. No source answers them yet

- [#24947](https://github.com/LedgerHQ/ledger-live/pull/24947) [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Agent Intent new badge from the agentIntent flag and track it

- [#25197](https://github.com/LedgerHQ/ledger-live/pull/25197) [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Baanx manage assets page (`/manage-assets`) from the Pay card Add asset button instead of `/dashboard/accounts/crypto`

- [#25170](https://github.com/LedgerHQ/ledger-live/pull/25170) [`3d08df9`](https://github.com/LedgerHQ/ledger-live/commit/3d08df951fb2c440e7411131c4d3b42f7134b336) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add a Manage button on the XRP account that opens a Manage assets dialog listing its tokens, and remove the Manage token and Remove token actions from XRP token accounts

- [#25042](https://github.com/LedgerHQ/ledger-live/pull/25042) [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294) Thanks [@valeriiboiko-ext-ops](https://github.com/valeriiboiko-ext-ops)! - Enable the `currencyInjective` flag by default, so Injective stays available when remote config fails to load.

- [#25176](https://github.com/LedgerHQ/ledger-live/pull/25176) [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the asset, its network and a close button in the header of the new receive address dialog

- [#24744](https://github.com/LedgerHQ/ledger-live/pull/24744) [`a50e346`](https://github.com/LedgerHQ/ledger-live/commit/a50e34633e76c5e78472a5d50378ab16b5064d7b) Thanks [@thesan](https://github.com/thesan)! - Honor the updater feed, signature feed and public key overrides in every build that is not a production release, not only in prereleases

- [#25005](https://github.com/LedgerHQ/ledger-live/pull/25005) [`671a1c8`](https://github.com/LedgerHQ/ledger-live/commit/671a1c822ddbc4d86276cc58c6da54fc55ebb48e) Thanks [@qperrot](https://github.com/qperrot)! - Update @ledgerhq/coin-stellar to 12.2.3: validate a send against the spendable balance, show trustline changes with a zero value and split liquidity pool operations per reserve

- [#24742](https://github.com/LedgerHQ/ledger-live/pull/24742) [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.1, `@ledgerhq/live-currency-format` 0.17.1).

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#24710](https://github.com/LedgerHQ/ledger-live/pull/24710) [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Store CAL token categories and return them in Wallet API currency.list

- [#24786](https://github.com/LedgerHQ/ledger-live/pull/24786) [`99b6ac4`](https://github.com/LedgerHQ/ledger-live/commit/99b6ac42226db15f35b9b2ea26f8d54847741ad7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Show a placeholder for unreadable card amounts and keep crypto address sorting stable when a countervalue is missing

- [#24972](https://github.com/LedgerHQ/ledger-live/pull/24972) [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump color to v5, which ships its own types, and drop @types/color

- [#25210](https://github.com/LedgerHQ/ledger-live/pull/25210) [`f7ac0a4`](https://github.com/LedgerHQ/ledger-live/commit/f7ac0a49b09243671e62772d1dea4b9e868b0f77) Thanks [@LL782](https://github.com/LL782)! - Run 1 renderer storage flush at a time, so a second close or quit waits for the writes of the first

- [#24933](https://github.com/LedgerHQ/ledger-live/pull/24933) [`0ca351c`](https://github.com/LedgerHQ/ledger-live/commit/0ca351cd87534645d48b7f6350ae77f0894263a6) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton offer in CC or a CAL token's unit only when both its instrument id and admin match, looking a CAL token up in CAL when its sub-account is missing, and label any other offer's amount "Unknown token", with its instrument id and admin in the details

- [#25202](https://github.com/LedgerHQ/ledger-live/pull/25202) [`7d53e6d`](https://github.com/LedgerHQ/ledger-live/commit/7d53e6d00fee463c822628e73421c6d4daee59f8) Thanks [@semeano](https://github.com/semeano)! - Show the UTXO notice again on the Zcash receive flow

- [#24984](https://github.com/LedgerHQ/ledger-live/pull/24984) [`1965b3b`](https://github.com/LedgerHQ/ledger-live/commit/1965b3bf273684efccf61f389d5affe64a168900) Thanks [@kentoforik](https://github.com/kentoforik)! - Skip the Perps withdraw submit and the deposit swap tracking when transaction broadcast is disabled

- [#24905](https://github.com/LedgerHQ/ledger-live/pull/24905) [`7517a80`](https://github.com/LedgerHQ/ledger-live/commit/7517a800a3d4b2f813c4e155db69bcf417d64e40) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Engagement code and the dead SyncDesktop onboarding scene

- [#25063](https://github.com/LedgerHQ/ledger-live/pull/25063) [`1c9fff0`](https://github.com/LedgerHQ/ledger-live/commit/1c9fff0cf0d461add56e9349790373d5b582625a) Thanks [@semeano](https://github.com/semeano)! - Show the Send "Get {ticker}" CTA on insufficient funds only when Buy is available for the currency

- [#24904](https://github.com/LedgerHQ/ledger-live/pull/24904) [`c6deea6`](https://github.com/LedgerHQ/ledger-live/commit/c6deea63c07bcde78d315bcbdabb73fec24bd09c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Swap, Earn, Card, Borrow, Perps and Wallet API exchange code

- [#25149](https://github.com/LedgerHQ/ledger-live/pull/25149) [`d4171a1`](https://github.com/LedgerHQ/ledger-live/commit/d4171a1120cf3f121c1618a2c55171db09d4e00c) Thanks [@deepyjr](https://github.com/deepyjr)! - Open the Ledger Sync main screen from the Ledger Sync deeplink instead of the last screen viewed

- [#24953](https://github.com/LedgerHQ/ledger-live/pull/24953) [`4f58ecb`](https://github.com/LedgerHQ/ledger-live/commit/4f58ecb0b7ccff4059975de8be53c8d1d0ffa184) Thanks [@henri-ly](https://github.com/henri-ly)! - Block sends of tokens that CAL tags `non_transferable`, instead of a hardcoded list

- [#24865](https://github.com/LedgerHQ/ledger-live/pull/24865) [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make the `coin_module_call` tiers remotely configurable: a new `methodTiers` param of the `coinObservability` flag moves a coin-module method to the `transaction`, `preparation`, `sync` or `off` tier without a release. `craftTransactionData` moves to the `preparation` tier, since the bridge calls it on every edit of a transaction, and each `coin_module_call` now carries its `tier`. `shouldTransmitCoinModuleCall` is removed: `createCoinModuleCallTransmitter` holds the whole policy.

- [#25172](https://github.com/LedgerHQ/ledger-live/pull/25172) [`5c0fdd1`](https://github.com/LedgerHQ/ledger-live/commit/5c0fdd126d68326f30d4ab911a69c79d718ed493) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(solana): report the network fee, account deposit, locked reserve and shortfall apart in Solana insufficient SOL errors, including the token account rent of `token.createATA`

- [#24782](https://github.com/LedgerHQ/ledger-live/pull/24782) [`a2a5926`](https://github.com/LedgerHQ/ledger-live/commit/a2a5926407deefc147511c80e786ec5298bd0f1c) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Remove the redundant memo field from Cosmos transactions and keep memoType and memoValue

- [#24712](https://github.com/LedgerHQ/ledger-live/pull/24712) [`52989bd`](https://github.com/LedgerHQ/ledger-live/commit/52989bd859af9f162d0a01758fb1d0c366f767de) Thanks [@LL782](https://github.com/LL782)! - Fix lost app.json saves when a window params save comes within the debounce delay.

- [#24868](https://github.com/LedgerHQ/ledger-live/pull/24868) [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-status DevTools tool, reading the `accountStatus` and `assetStatus` kinds per account and asset with the gates they make, and both kinds to the mock source

- [#25020](https://github.com/LedgerHQ/ledger-live/pull/25020) [`cba4e59`](https://github.com/LedgerHQ/ledger-live/commit/cba4e590cd5adbcc11d4cdb809642ad223ac561a) Thanks [@LL782](https://github.com/LL782)! - Read and write the discover record through 1 useDiscoverDB hook in each app

- [#25155](https://github.com/LedgerHQ/ledger-live/pull/25155) [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an account discovery DevTools page: scan a currency with the scan accounts Device Intent and list the accounts found with what the scan cost

- [#24974](https://github.com/LedgerHQ/ledger-live/pull/24974) [`6934be2`](https://github.com/LedgerHQ/ledger-live/commit/6934be2edd36794a5b6b892cedd8be235b568585) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace react-motion with a CSS transition in the device swivel icons

- [#25012](https://github.com/LedgerHQ/ledger-live/pull/25012) [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a) Thanks [@dilaouid](https://github.com/dilaouid)! - Add Bitcoin Signet currency (bitcoin_signet)

- [#25085](https://github.com/LedgerHQ/ledger-live/pull/25085) [`291cc2d`](https://github.com/LedgerHQ/ledger-live/commit/291cc2d4bcc47fb69bcc8c7cd62fb6332a68ba4c) Thanks [@deepyjr](https://github.com/deepyjr)! - Move the History CSV export dialog into the shared @features/flow-history-export flow, with no visible change on desktop

- [#25139](https://github.com/LedgerHQ/ledger-live/pull/25139) [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42) Thanks [@LL782](https://github.com/LL782)! - Keep the OFAC blocked screen when a refetch of the check fails after a 451

- [#24901](https://github.com/LedgerHQ/ledger-live/pull/24901) [`ec37034`](https://github.com/LedgerHQ/ledger-live/commit/ec370344705f2be7985729e901879d96138d6e47) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the device action and device intent executor files

- [#24882](https://github.com/LedgerHQ/ledger-live/pull/24882) [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the Ledger Sync result of an add or remove member run when the device disconnects after the user approved it, unless Ledger Sync was reset in between. Each app orders late results with its own result order, passed in every add and remove member input. Ledger Wallet Desktop tracks the activation when the result arrives, so a late activation is tracked too.

- [#24613](https://github.com/LedgerHQ/ledger-live/pull/24613) [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Animate the Send and Predictions dialog heights with Lumen's `animated` Dialog prop instead of `@shared/ui-animated-height`, which is removed

- [#24992](https://github.com/LedgerHQ/ledger-live/pull/24992) [`287cc7c`](https://github.com/LedgerHQ/ledger-live/commit/287cc7cacb509edd92326b7c6271dfdba42ddd22) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the side drawer close button after a device step: a reader of the device blocked state mounted while the last blocker unmounts no longer stays blocked

- [#24799](https://github.com/LedgerHQ/ledger-live/pull/24799) [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update @ledgerhq/coin-evm, handle EVM operations with no nonce, and stop including in a native send's amount a fee another account paid, such as a zkSync paymaster

- [#24846](https://github.com/LedgerHQ/ledger-live/pull/24846) [`5030038`](https://github.com/LedgerHQ/ledger-live/commit/50300388e60a2afd79f14935309bf44d07de0afa) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit execution between desktop and mobile

- [#24860](https://github.com/LedgerHQ/ledger-live/pull/24860) [`c8b2a04`](https://github.com/LedgerHQ/ledger-live/commit/c8b2a04b0cf138801a9ccea3934c6bdc3f8b0406) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Share the Perps deposit review details and success params between desktop and mobile

- [#25173](https://github.com/LedgerHQ/ledger-live/pull/25173) [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Name the asset received and its network on the new receive address screen

- [#25092](https://github.com/LedgerHQ/ledger-live/pull/25092) [`3f3d812`](https://github.com/LedgerHQ/ledger-live/commit/3f3d812c1f1bdc4b5a9eab4706bb88e079e1b31e) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Show the Learn more link under the binding error's explanation instead of in its title, and say how to enable blind signing

- [#24945](https://github.com/LedgerHQ/ledger-live/pull/24945) [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive list and deeplink sections to the receive DevTools tool: the bindings list each account and token from the account model, and the apps open receive through their current receive openers

- [#24861](https://github.com/LedgerHQ/ledger-live/pull/24861) [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7) Thanks [@henri-ly](https://github.com/henri-ly)! - Check a Solana transaction's blockhash before simulating it and report an expired one as `SolanaTxBlockhashExpired`, shown as is in the send flows with wording that asks the user to try again. Durable-nonce transactions skip the check, and a simulation that cannot find the blockhash runs once more after 500 ms

- [#25136](https://github.com/LedgerHQ/ledger-live/pull/25136) [`915ff18`](https://github.com/LedgerHQ/ledger-live/commit/915ff18f05bdd1b267d98a3e3793330e2d99cab1) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Read the Celo fee asset from coin-evm: fees in their token's units, a FEES operation for a fee paid in a token, and operation details in that token. `getCeloTransactionFeeCurrency` is deprecated

- [#24885](https://github.com/LedgerHQ/ledger-live/pull/24885) [`f6b0bd4`](https://github.com/LedgerHQ/ledger-live/commit/f6b0bd4699b8e8dad4865b0ee6cfbcd60177ed7c) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports from the Send, Canton, Aleo, EVM delegation and Web3 Hub code

- [#25118](https://github.com/LedgerHQ/ledger-live/pull/25118) [`81a7507`](https://github.com/LedgerHQ/ledger-live/commit/81a75074d037b08333f228d6fa7d593e1dc87060) Thanks [@LL782](https://github.com/LL782)! - Flush the pending storage writes before the window closes or the app quits

- [#24884](https://github.com/LedgerHQ/ledger-live/pull/24884) [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da) Thanks [@ysitbon](https://github.com/ysitbon)! - Move the React exports of live-dmk-shared to a `@ledgerhq/live-dmk-shared/react` entry point so the root entry imports no React

- [#24843](https://github.com/LedgerHQ/ledger-live/pull/24843) [`7dcd783`](https://github.com/LedgerHQ/ledger-live/commit/7dcd783f05b13b8433250c6a9aa48dec6d63ef8e) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: bump coin-xrp to 13.8.0, offer Max when sending a token, show the issuer fee and Receive/Buy for an unactivated account on the review step, add new error messages, list a token settings edit on the XRP account only

- [#25203](https://github.com/LedgerHQ/ledger-live/pull/25203) [`3962b9a`](https://github.com/LedgerHQ/ledger-live/commit/3962b9a38998a5ff4e39cd045aa03bf8fe3dba3a) Thanks [@LL782](https://github.com/LL782)! - Resolve db.setKey once main holds the value, so the quit flush does not wait for each debounced disk write

- [#25202](https://github.com/LedgerHQ/ledger-live/pull/25202) [`7d53e6d`](https://github.com/LedgerHQ/ledger-live/commit/7d53e6d00fee463c822628e73421c6d4daee59f8) Thanks [@semeano](https://github.com/semeano)! - Move the desktop Zcash UI out of the bitcoin family into its own family module

- [#25007](https://github.com/LedgerHQ/ledger-live/pull/25007) [`4110ced`](https://github.com/LedgerHQ/ledger-live/commit/4110ced7d44e38a5e5acf71ae090425ca5972c1a) Thanks [@deepyjr](https://github.com/deepyjr)! - chore(lumen): bump ui-react to 0.1.73 (LIVE-41584)

  `SegmentedControl` fixes its RTL scroll overflow and its scroll arrows no longer fade, size-32 `Spot` icons grow from 12 to 16 px, size-32 `DotSymbol` corners from 10 to 12, decorative `ProgressBar` fills use the `decorativeStrong*` tokens and `Dialog` gains an optional `animated` prop.

- [#24632](https://github.com/LedgerHQ/ledger-live/pull/24632) [`0d2408b`](https://github.com/LedgerHQ/ledger-live/commit/0d2408b512c57c64a1060088181c1eb22205f1c9) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Sign raw Sui transactions through Wallet API

- [#25098](https://github.com/LedgerHQ/ledger-live/pull/25098) [`f9c75e0`](https://github.com/LedgerHQ/ledger-live/commit/f9c75e0aacaa5776225257a9c23b8fc674ba7ae5) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Let a coin family register an account dialog, mounted once in GlobalDialogs and opened with `openFamilyDialog`

- [#24254](https://github.com/LedgerHQ/ledger-live/pull/24254) [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b) Thanks [@qperrot](https://github.com/qperrot)! - Disable speed up and cancel (RBF) on transactions broadcast by a sell flow

- [#25054](https://github.com/LedgerHQ/ledger-live/pull/25054) [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Make `DEFAULT_METHOD_TIERS` a whitelist of the observed coin-module methods: a method it does not list is `off` unless the `coinObservability` flag gives it a tier, and live-common no longer checks at compile time that it names every method of the contract, so a coin-module-framework release that adds a method no longer breaks the build.

- [#25175](https://github.com/LedgerHQ/ledger-live/pull/25175) [`832b6fd`](https://github.com/LedgerHQ/ledger-live/commit/832b6fd06c64a879c95b4baccc6dd8b111e3f4ac) Thanks [@vladyslavchupovskiy-ext-art](https://github.com/vladyslavchupovskiy-ext-art)! - Show not enough balance for a Sui token amount above its balance, and compute token send max from the token balance

- [#24862](https://github.com/LedgerHQ/ledger-live/pull/24862) [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: opt-out mode for removing a token, its pending row and device fields, a token missing from the balance drops its account, and the opt-out error messages

- [#24976](https://github.com/LedgerHQ/ledger-live/pull/24976) [`e516034`](https://github.com/LedgerHQ/ledger-live/commit/e5160345b50c0dc9e7c490da72d641c631d2ef7f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused lodash, invariant, prop-types and @types dependencies, and stop relying on the global React namespace in types-live

- [#25133](https://github.com/LedgerHQ/ledger-live/pull/25133) [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Lay out the zones of the new receive address screen

- [#25225](https://github.com/LedgerHQ/ledger-live/pull/25225) [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Animate the receive QR code on desktop too: a shimmer while the address loads, and a ripple when it is copied from the code or the Copy button

- [#24917](https://github.com/LedgerHQ/ledger-live/pull/24917) [`3321629`](https://github.com/LedgerHQ/ledger-live/commit/3321629d1a473d0e2eb49e92ae12a8a3c9a05131) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): margin header and contact match in new send flow lwd

- [#24647](https://github.com/LedgerHQ/ledger-live/pull/24647) [`af01e1d`](https://github.com/LedgerHQ/ledger-live/commit/af01e1d6d4b930c8ad6887e93201d38d4f434940) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.93.0

  - Updated `oxlint` to `1.93.0`

- [#24916](https://github.com/LedgerHQ/ledger-live/pull/24916) [`8b667f3`](https://github.com/LedgerHQ/ledger-live/commit/8b667f33e565cabb793f128b78f3b6bfb83037b5) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency electron to v45.3.2

  - Updated `electron` to `45.3.2`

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

- [#25221](https://github.com/LedgerHQ/ledger-live/pull/25221) [`35fa0ca`](https://github.com/LedgerHQ/ledger-live/commit/35fa0ca78c4675376df8ac8882994e703ccefb57) Thanks [@LL782](https://github.com/LL782)! - Share the read of a storage file between concurrent calls, so a later read does not replace a value that a setKey just set

- [#24981](https://github.com/LedgerHQ/ledger-live/pull/24981) [`317d45a`](https://github.com/LedgerHQ/ledger-live/commit/317d45adf36c1ae3361c9596c9f4bc4734e62be4) Thanks [@thesan](https://github.com/thesan)! - Check the signature of an app update before downloading it

- [#25107](https://github.com/LedgerHQ/ledger-live/pull/25107) [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: delete a token from Manage assets on mobile

- [#25108](https://github.com/LedgerHQ/ledger-live/pull/25108) [`fa0438d`](https://github.com/LedgerHQ/ledger-live/commit/fa0438d5bbad6e77164b5ab10ce2b878205b8b27) Thanks [@semeano](https://github.com/semeano)! - Show a single network fee option in Send when every estimated fee preset costs the same

- [#25047](https://github.com/LedgerHQ/ledger-live/pull/25047) [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Route every receive entry point through one rule that opens the new receive dialog behind the newReceiveFlow flag

- [#24912](https://github.com/LedgerHQ/ledger-live/pull/24912) [`b7fb0c1`](https://github.com/LedgerHQ/ledger-live/commit/b7fb0c1ff2d2522d2062e781f2fc592599b1922a) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): Give the Add contact and Send buttons of the new send flow recipient card the same width in every language in LWD

- [#25192](https://github.com/LedgerHQ/ledger-live/pull/25192) [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the address shown on the new receive address screen, with the Zcash choice between its public and private addresses

- [#25196](https://github.com/LedgerHQ/ledger-live/pull/25196) [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the QR card and the address on the new receive address dialog, and the Zcash choice between public and private addresses

- [#25160](https://github.com/LedgerHQ/ledger-live/pull/25160) [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Read the new receive screen data from the account model, and tell Tron's inactive account from its account status

- [#24952](https://github.com/LedgerHQ/ledger-live/pull/24952) [`6078fe6`](https://github.com/LedgerHQ/ledger-live/commit/6078fe6dd0352e0e5faedb3973db6c3812fb775f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Wait for the Perps withdraw to show in the HyperCore balance, and refresh it when the withdraw form opens

- [#25222](https://github.com/LedgerHQ/ledger-live/pull/25222) [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show a skeleton on the new receive address screen while the address loads, and an error with Retry when it cannot be read

- [#23784](https://github.com/LedgerHQ/ledger-live/pull/23784) [`f31669c`](https://github.com/LedgerHQ/ledger-live/commit/f31669c66b754675f8004372543f5c296cd12163) Thanks [@KVNLS](https://github.com/KVNLS)! - Report failed renderer store writes and wait for the store to clear before relaunching after a hard reset

- [#24903](https://github.com/LedgerHQ/ledger-live/pull/24903) [`e03eb3f`](https://github.com/LedgerHQ/ledger-live/commit/e03eb3f25e8fd4eb3e5d17af6907fbf8a5174e76) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused navigation exports and route names from the apps

- [#24989](https://github.com/LedgerHQ/ledger-live/pull/24989) [`79d8899`](https://github.com/LedgerHQ/ledger-live/commit/79d8899115c08d2e62bde0f180ef2dd2edacdfb6) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove unused exports in Wallet XP desktop code, including the unused `Page.MarketCoin`, `GraphTrackingScreenName.Asset` and `GraphTrackingScreenName.Market` analytics names

- [#24913](https://github.com/LedgerHQ/ledger-live/pull/24913) [`79da9a3`](https://github.com/LedgerHQ/ledger-live/commit/79da9a3dd691d66e3d10e63307839964ed740805) Thanks [@deepyjr](https://github.com/deepyjr)! - Show delegation amounts with at most 4 decimals, the exact amount in a tooltip, and hide the Solana active column

- [#24639](https://github.com/LedgerHQ/ledger-live/pull/24639) [`a36827d`](https://github.com/LedgerHQ/ledger-live/commit/a36827d7be2d435960eb1689e9ffda6a5736d6b0) Thanks [@ishaba](https://github.com/ishaba)! - Tronify: say the energy delivery may take up to 2 minutes, and link to the provider terms without a source flag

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

- [#24894](https://github.com/LedgerHQ/ledger-live/pull/24894) [`f008404`](https://github.com/LedgerHQ/ledger-live/commit/f0084046d8db55822fc30a27acb2dee3dccfcfa1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP: remove a token, behind `enabledTokenStandards`. Token account pages get one header action: Manage token for an IOU, which offers Advanced settings and Remove token, and Remove token for an MPT. Remove token is disabled while the token is frozen or its removal pending, and signs an `optOut`, asks to send a held balance first, and shows the XRP it unlocks. The trust limit edit moves from the balance footer into Manage token.

- [#24855](https://github.com/LedgerHQ/ledger-live/pull/24855) [`a650f44`](https://github.com/LedgerHQ/ledger-live/commit/a650f4490c10c997ea31debe198ab6988a78d1e5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP tokens: rippling switch on a trust line and Max switch for the trust limit

- [#24888](https://github.com/LedgerHQ/ledger-live/pull/24888) [`0a659c3`](https://github.com/LedgerHQ/ledger-live/commit/0a659c3a71c902aaf951d76cfd9362f939711487) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - XRP token send: issuer fee row on the send flow's amount step

  Send flow: address warnings that have a support article show a Learn more link, such as the XRP warning when sending a token to its issuer

  XRP recipient errors and warnings: a short title and a description, so the address banners no longer cut them

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`081c422`](https://github.com/LedgerHQ/ledger-live/commit/081c422494180f04d0fbaf9de4d59370d7927863), [`ed22b28`](https://github.com/LedgerHQ/ledger-live/commit/ed22b28719c1beff10352eb33901035a02b8555c), [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc), [`e1db61a`](https://github.com/LedgerHQ/ledger-live/commit/e1db61afaa383e6c5f0f5608ac0c7cf83436fff6), [`a869e8b`](https://github.com/LedgerHQ/ledger-live/commit/a869e8b37d098ba06c01d36516ad7a6abb9aa0a5), [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673), [`929daee`](https://github.com/LedgerHQ/ledger-live/commit/929daee1dfbc309739a3b27af971b588e052f76a), [`98fb89f`](https://github.com/LedgerHQ/ledger-live/commit/98fb89f13d32e56709360157f71c67ff1eccd458), [`15c9095`](https://github.com/LedgerHQ/ledger-live/commit/15c9095eb614c8bda7b5c47f18031667b3047a4a), [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3), [`57fb0bf`](https://github.com/LedgerHQ/ledger-live/commit/57fb0bfb2bbae6f63434c7a5c023244d4d372304), [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143), [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41), [`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced), [`a68bf6d`](https://github.com/LedgerHQ/ledger-live/commit/a68bf6de157e806306ab3d991a1fade06a7bcfc0), [`842aec2`](https://github.com/LedgerHQ/ledger-live/commit/842aec20f45ccf672a3a04b93f8f1056d5917f08), [`99b84d2`](https://github.com/LedgerHQ/ledger-live/commit/99b84d26e7fe249a2d322d54472790afffaa4807), [`e09bb31`](https://github.com/LedgerHQ/ledger-live/commit/e09bb313b8a57ca7a0b410b6959be0ec78b81191), [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294), [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707), [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39), [`671a1c8`](https://github.com/LedgerHQ/ledger-live/commit/671a1c822ddbc4d86276cc58c6da54fc55ebb48e), [`e3d0630`](https://github.com/LedgerHQ/ledger-live/commit/e3d063017d281be326dbca1a4504ee559a9e9f22), [`f82d808`](https://github.com/LedgerHQ/ledger-live/commit/f82d8080480437ccb351d111cabb1e3ee110d63b), [`8fbb9be`](https://github.com/LedgerHQ/ledger-live/commit/8fbb9beb39ff3ed1d1051d7df0b3e31a809f21f7), [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`f3de33e`](https://github.com/LedgerHQ/ledger-live/commit/f3de33e5a7f9ea0865863b40170a7165449e479c), [`28984f6`](https://github.com/LedgerHQ/ledger-live/commit/28984f653f0a7e549352e89feea59a634365c62a), [`5ebd183`](https://github.com/LedgerHQ/ledger-live/commit/5ebd183fc24a0fa50e61fd66273cbfb17a37868a), [`2e761cc`](https://github.com/LedgerHQ/ledger-live/commit/2e761ccb7416b0ba60b5f325c8237761e75a9b8d), [`4060186`](https://github.com/LedgerHQ/ledger-live/commit/40601866b3d1903e03be990373f9152ac3418223), [`0ca351c`](https://github.com/LedgerHQ/ledger-live/commit/0ca351cd87534645d48b7f6350ae77f0894263a6), [`1965b3b`](https://github.com/LedgerHQ/ledger-live/commit/1965b3bf273684efccf61f389d5affe64a168900), [`1c9fff0`](https://github.com/LedgerHQ/ledger-live/commit/1c9fff0cf0d461add56e9349790373d5b582625a), [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2), [`4f58ecb`](https://github.com/LedgerHQ/ledger-live/commit/4f58ecb0b7ccff4059975de8be53c8d1d0ffa184), [`8d983e8`](https://github.com/LedgerHQ/ledger-live/commit/8d983e84c8762207b4af82ef8d877986061d8282), [`40352f0`](https://github.com/LedgerHQ/ledger-live/commit/40352f0168431eb69c44832e80e07e5660bd090f), [`b138196`](https://github.com/LedgerHQ/ledger-live/commit/b138196145d8581a78bfb721151d3eee1d37e071), [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7), [`301aafa`](https://github.com/LedgerHQ/ledger-live/commit/301aafac69656abedfccbf8acbd4634d9eb6f9bb), [`a2a5926`](https://github.com/LedgerHQ/ledger-live/commit/a2a5926407deefc147511c80e786ec5298bd0f1c), [`b770536`](https://github.com/LedgerHQ/ledger-live/commit/b77053689b942642434c55e0de68fc987cbb661c), [`94093ac`](https://github.com/LedgerHQ/ledger-live/commit/94093ace3ca8b077b832e9366f7edfdb36e5fd4f), [`ffe7941`](https://github.com/LedgerHQ/ledger-live/commit/ffe794109361069c813d36d198f547d40eb79b7f), [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2), [`b3b30ca`](https://github.com/LedgerHQ/ledger-live/commit/b3b30ca316c00c6cb15ab071e7805f4a7fc0f05e), [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7), [`e0888fd`](https://github.com/LedgerHQ/ledger-live/commit/e0888fd78c1a9152c4b1641533b7f8061fa11d80), [`91e2fd8`](https://github.com/LedgerHQ/ledger-live/commit/91e2fd88699d0c2fbed156aab8af4d8ed78b5a68), [`02e892d`](https://github.com/LedgerHQ/ledger-live/commit/02e892ddfc1db6c12889d78b374a003e47912de3), [`a1f1062`](https://github.com/LedgerHQ/ledger-live/commit/a1f1062c50e1093d09dc5c20bd7bd9b2678f8b37), [`dc0e3ad`](https://github.com/LedgerHQ/ledger-live/commit/dc0e3ad24843961f7f71772b288c2dba473e93b0), [`1f4db3d`](https://github.com/LedgerHQ/ledger-live/commit/1f4db3d7f2c77858c66b503321127c91586bac61), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`36284d6`](https://github.com/LedgerHQ/ledger-live/commit/36284d633c1961face1500f58fa2fc271cfb8ab5), [`0b3bf6b`](https://github.com/LedgerHQ/ledger-live/commit/0b3bf6b17426b5b60e3cbbc9dbca4e2207673c74), [`291cc2d`](https://github.com/LedgerHQ/ledger-live/commit/291cc2d4bcc47fb69bcc8c7cd62fb6332a68ba4c), [`0201072`](https://github.com/LedgerHQ/ledger-live/commit/0201072c5e4d8b91d2da5f5e9430f84b31486b42), [`74c967e`](https://github.com/LedgerHQ/ledger-live/commit/74c967eb7dda848648df0db683910140b5d6e906), [`3d9e16e`](https://github.com/LedgerHQ/ledger-live/commit/3d9e16e2de416fabd1a06e74dfc1235e4cb5c48d), [`cbb1cc6`](https://github.com/LedgerHQ/ledger-live/commit/cbb1cc65fb0ac744eac9fd46eee90f3fd87595fd), [`114ab5f`](https://github.com/LedgerHQ/ledger-live/commit/114ab5f12a49550b01305bd131db441c472b230c), [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e), [`d5ff357`](https://github.com/LedgerHQ/ledger-live/commit/d5ff357b5df4d890cd22574d1cabd96168d0aa84), [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3), [`90db489`](https://github.com/LedgerHQ/ledger-live/commit/90db48910c3525f69fcef5a3644b666febd6a434), [`2267444`](https://github.com/LedgerHQ/ledger-live/commit/226744400780b00d6468f890d06a821440fb5608), [`4ef9ecd`](https://github.com/LedgerHQ/ledger-live/commit/4ef9ecde87b79d3667170d74e69443203f4b2280), [`c98e265`](https://github.com/LedgerHQ/ledger-live/commit/c98e2659c3236ec7c4664ea28393cfb1eab0e8b0), [`9300f96`](https://github.com/LedgerHQ/ledger-live/commit/9300f9670ca7e76be132ea6fffc24c04c0f0b3ea), [`d27f68a`](https://github.com/LedgerHQ/ledger-live/commit/d27f68ac780099cbd47e533709ebef83f9345d89), [`9f6f480`](https://github.com/LedgerHQ/ledger-live/commit/9f6f48031fad77047e3a6377838816229ba4da5b), [`5030038`](https://github.com/LedgerHQ/ledger-live/commit/50300388e60a2afd79f14935309bf44d07de0afa), [`c8b2a04`](https://github.com/LedgerHQ/ledger-live/commit/c8b2a04b0cf138801a9ccea3934c6bdc3f8b0406), [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6), [`b832756`](https://github.com/LedgerHQ/ledger-live/commit/b83275606480975ee139c431b076a4826b4def95), [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516), [`16bc82a`](https://github.com/LedgerHQ/ledger-live/commit/16bc82a772d61b5c2ca659922ffa8e74eab283d7), [`8e67516`](https://github.com/LedgerHQ/ledger-live/commit/8e675166ba8dc7eefef71933a27f3e844e5dabc5), [`d5357b4`](https://github.com/LedgerHQ/ledger-live/commit/d5357b4060ca40b0dbb86119bb614fa4e45fe2ed), [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499), [`915ff18`](https://github.com/LedgerHQ/ledger-live/commit/915ff18f05bdd1b267d98a3e3793330e2d99cab1), [`cdf122f`](https://github.com/LedgerHQ/ledger-live/commit/cdf122fb665e1738355d95cf93d75f3c759a8816), [`7692d02`](https://github.com/LedgerHQ/ledger-live/commit/7692d02a905fd17f638b71fe868e63576462371b), [`54dbb60`](https://github.com/LedgerHQ/ledger-live/commit/54dbb60cde959955f5965bf6710520a05c2cd1da), [`7dcd783`](https://github.com/LedgerHQ/ledger-live/commit/7dcd783f05b13b8433250c6a9aa48dec6d63ef8e), [`4878776`](https://github.com/LedgerHQ/ledger-live/commit/4878776b5f223d14a0604862b892361a1af88ca5), [`916c78e`](https://github.com/LedgerHQ/ledger-live/commit/916c78e11cddbee3b5836e8d455c93e6b811e417), [`4ea6c56`](https://github.com/LedgerHQ/ledger-live/commit/4ea6c566069a55a0345df95add6dc62e37a30b01), [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5), [`90af53f`](https://github.com/LedgerHQ/ledger-live/commit/90af53fdcab2448e07ced5f4cc8d37efad261c6b), [`9924d57`](https://github.com/LedgerHQ/ledger-live/commit/9924d57433212aaaf4491573b5777236e01c3559), [`14ab34d`](https://github.com/LedgerHQ/ledger-live/commit/14ab34dbbf4c1768fcdc8928f6db43d9ec58f10b), [`3ac77a8`](https://github.com/LedgerHQ/ledger-live/commit/3ac77a877a5e0dedfc67b595d88b26535aefd5d1), [`e516034`](https://github.com/LedgerHQ/ledger-live/commit/e5160345b50c0dc9e7c490da72d641c631d2ef7f), [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4), [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9), [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70), [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303), [`2959603`](https://github.com/LedgerHQ/ledger-live/commit/29596039c7129ac7a5dd216e1f1c172936bed43b), [`2cdf737`](https://github.com/LedgerHQ/ledger-live/commit/2cdf737ce9d268e248253d1f98bd614c0e30da3f), [`d77070a`](https://github.com/LedgerHQ/ledger-live/commit/d77070a51ec5e8c3cbb9457044991917b3b33a94), [`161ebff`](https://github.com/LedgerHQ/ledger-live/commit/161ebff460d0a96a53c707bd8d386e52596e1815), [`3ee9499`](https://github.com/LedgerHQ/ledger-live/commit/3ee9499c13c4c9f0fa02c396736d8b953c662703), [`fa0438d`](https://github.com/LedgerHQ/ledger-live/commit/fa0438d5bbad6e77164b5ab10ce2b878205b8b27), [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da), [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e), [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb), [`c6cc201`](https://github.com/LedgerHQ/ledger-live/commit/c6cc2011f7a2ccc1ac3afd9d3c62195a0fafcedc), [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc), [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea), [`bb23f63`](https://github.com/LedgerHQ/ledger-live/commit/bb23f63969464f78d1e736b4d9d95881e7016e73), [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550), [`aeab021`](https://github.com/LedgerHQ/ledger-live/commit/aeab021a770f44f773a482aef4e84d59f1f8ce74), [`6078fe6`](https://github.com/LedgerHQ/ledger-live/commit/6078fe6dd0352e0e5faedb3973db6c3812fb775f), [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a), [`e49ec73`](https://github.com/LedgerHQ/ledger-live/commit/e49ec73d6b7585296733111b455a20766f9a7e8a), [`2e6c630`](https://github.com/LedgerHQ/ledger-live/commit/2e6c630470a92067b3f4e653787b755c21fb433b), [`7fffee2`](https://github.com/LedgerHQ/ledger-live/commit/7fffee2e21d1a9b056d026bd2ff50431a1b2793a), [`79da9a3`](https://github.com/LedgerHQ/ledger-live/commit/79da9a3dd691d66e3d10e63307839964ed740805), [`13a1746`](https://github.com/LedgerHQ/ledger-live/commit/13a1746e2f3a76a0b0f36d3818b7a18e524e46da), [`3cd826e`](https://github.com/LedgerHQ/ledger-live/commit/3cd826e45ed303ae0d6bb3990bfcf994ca9c4701), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43), [`b004476`](https://github.com/LedgerHQ/ledger-live/commit/b0044764e765d48ff2edabb567a6e71dbd820276), [`a650f44`](https://github.com/LedgerHQ/ledger-live/commit/a650f4490c10c997ea31debe198ab6988a78d1e5), [`0a659c3`](https://github.com/LedgerHQ/ledger-live/commit/0a659c3a71c902aaf951d76cfd9362f939711487), [`118d19c`](https://github.com/LedgerHQ/ledger-live/commit/118d19c07df9b751e4a96fa2dc4ea0e235378d9e)]:
  - @ledgerhq/live-common@38.9.0-next.0
  - @ledgerhq/live-wallet@1.3.0-next.0
  - @domain/entity-currency-crypto@0.20.0-next.0
  - @ledgerhq/types-live@6.133.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.13.0-next.0
  - @ledgerhq/coin-zcash@1.3.0-next.0
  - @features/platform-device-onboarding@0.7.0-next.0
  - @features/platform-intent-verify-address@0.5.0-next.0
  - @features/flow-receive@0.3.0-next.0
  - @domain/entity-account-alias@0.3.0-next.0
  - @features/flow-account-detail-hero@0.5.0-next.0
  - @domain/entity-account-status@0.1.0-next.0
  - @shared/feature-flags@0.32.0-next.0
  - @features/flow-agent-intent-entry-points@0.3.0-next.0
  - @ledgerhq/coin-canton@3.0.0-next.0
  - @features/flow-pay-card-auth@0.14.0-next.0
  - @features/flow-pay-card-transactions@0.8.0-next.0
  - @domain/api-card-management@0.10.0-next.0
  - @ledgerhq/wallet-btc@1.3.0-next.0
  - @ledgerhq/coin-bitcoin@1.4.0-next.0
  - @ledgerhq/coin-cardano@3.1.0-next.0
  - @ledgerhq/coin-casper@3.9.0-next.0
  - @ledgerhq/coin-concordium@1.9.0-next.0
  - @ledgerhq/coin-filecoin@3.0.0-next.0
  - @ledgerhq/coin-stacks@0.38.0-next.0
  - @domain/entity-currency-token@0.6.0-next.0
  - @domain/api-currency-token@0.9.0-next.0
  - @ledgerhq/react-ui@0.57.0-next.0
  - @features/flow-pay-card-details@0.12.0-next.0
  - @features/flow-app-availability@0.4.0-next.0
  - @features/platform-coin-observability@0.3.0-next.0
  - @features/platform-account-source-coin-module@0.4.0-next.0
  - @features/platform-market-countervalues@0.6.0-next.0
  - @domain/entity-market-countervalues@0.6.0-next.0
  - @ledgerhq/live-dmk-shared@0.41.0-next.0
  - @devtools/bindings@0.17.0-next.0
  - @features/flow-history-export@0.2.0-next.0
  - @devtools/shell@0.16.0-next.0
  - @features/flow-contacts-add-address@0.11.0-next.0
  - @features/flow-pay-contact@0.10.0-next.0
  - @features/platform-device-intent@5.6.0-next.0
  - @shared/analytics@0.5.0-next.0
  - @features/platform-intent-wallet-sync@0.4.0-next.0
  - @shared/live-config-overrides@0.3.0-next.0
  - @features/flow-predictions@0.4.0-next.0
  - @domain/entity-account-name@0.5.0-next.0
  - @domain/entity-starred-account@0.2.0-next.0
  - @features/flow-pay-card-widget@0.8.0-next.0
  - @features/flow-pay-balance@0.11.0-next.0
  - @ledgerhq/asset-aggregation@0.20.0-next.0
  - @ledgerhq/transaction-observability@0.7.0-next.0
  - @features/flow-pay-feature-tour@0.11.0-next.0
  - @features/flow-pay-bank-transfer@0.6.0-next.0
  - @features/flow-account-detail-delegations@0.4.0-next.0
  - @ledgerhq/asset-detail@0.13.2-next.0
  - @ledgerhq/live-dmk-desktop@0.27.2-next.0
  - @ledgerhq/live-send@0.2.2-next.0
  - @domain/api-aggregated-assets@0.7.2-next.0
  - @domain/api-market-countervalues@0.4.1-next.0
  - @domain/entity-currency@0.5.1-next.0
  - @features/flow-account-analytics@0.3.1-next.0
  - @features/flow-account-detail-notices@0.3.0
  - @features/flow-account-detail-settings@0.3.3-next.0
  - @features/flow-contacts-detail@0.5.1-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-assets-table@0.3.2-next.0
  - @features/platform-contacts@0.13.1-next.0
  - @features/platform-currencies@0.14.1-next.0
  - @ledgerhq/wallet-analytics@0.5.7-next.0
  - @ledgerhq/wallet-pnl@0.10.1-next.0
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
  - @features/flow-pay-deposit@0.7.1-next.0
  - @features/flow-pay-request@0.11.1-next.0
  - @features/platform-aggregated-assets@0.7.2-next.0
  - @domain/entity-contact@0.13.1-next.0
  - @features/platform-content-ab-tests@0.2.6-next.0

## 4.29.0

### Minor Changes

- [#24839](https://github.com/LedgerHQ/ledger-live/pull/24839) [`2ffe35c`](https://github.com/LedgerHQ/ledger-live/commit/2ffe35c80ed010df56d644ee2178a8994ee98be3) Thanks [@deepyjr](https://github.com/deepyjr)! - Leave room around the chart max and min labels so the scrubber overlay covers them whole

- [#24709](https://github.com/LedgerHQ/ledger-live/pull/24709) [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Read desktop and mobile dust filtering flags through the platform feature-flags hook and selector

- [#24542](https://github.com/LedgerHQ/ledger-live/pull/24542) [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252) Thanks [@may01](https://github.com/may01)! - Do not require the account's app on the device when a live app signs a PSBT with an allowed derived app

- [#24727](https://github.com/LedgerHQ/ledger-live/pull/24727) [`7baf9a8`](https://github.com/LedgerHQ/ledger-live/commit/7baf9a82cbfc441aeb751d53bb91ad6d27a983a1) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Agent Intent entry points on desktop: an Agents sidebar item and a Manage your agents card in My Wallet

- [#24604](https://github.com/LedgerHQ/ledger-live/pull/24604) [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a Receive DevTools tool to toggle the newReceiveFlow feature flag and its excluded families

- [#24840](https://github.com/LedgerHQ/ledger-live/pull/24840) [`eabafba`](https://github.com/LedgerHQ/ledger-live/commit/eabafbae5a75c22547965eb80f507ab35cd95452) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(hedera): wait for account switch before updating association tx (LIVE-41397)

- [#24646](https://github.com/LedgerHQ/ledger-live/pull/24646) [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics balance and chart when the countervalue is a crypto

- [#24674](https://github.com/LedgerHQ/ledger-live/pull/24674) [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `receive` account data kind: on which address an account receives and how the device confirms it, read by the full-sync source. The branded `Address` moves from `@domain/entity-account-operation` to `@domain/entity-account-descriptor`, next to the new `DerivationPathSchema`

- [#24685](https://github.com/LedgerHQ/ledger-live/pull/24685) [`ca6fee0`](https://github.com/LedgerHQ/ledger-live/commit/ca6fee093b8a18b5e4db4a21a4436cc20b96a9fc) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve EVM balances from the Portfolio source while its devtool injects it

- [#24697](https://github.com/LedgerHQ/ledger-live/pull/24697) [`b2224b4`](https://github.com/LedgerHQ/ledger-live/commit/b2224b4d0e202ceb21cf7693305baa1cfa5a107b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value Portfolio source operations in the asked countervalue and filter them by token on the service

- [#24657](https://github.com/LedgerHQ/ledger-live/pull/24657) [`effe64c`](https://github.com/LedgerHQ/ledger-live/commit/effe64cde76c319833d7c7596a28727191943812) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the Portfolio source devtool, which lists and reconciles the install's Portfolio service registrations

- [#24695](https://github.com/LedgerHQ/ledger-live/pull/24695) [`93e80dd`](https://github.com/LedgerHQ/ledger-live/commit/93e80dd0c3144ed090001985f6fd25d84172a2a8) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve EVM balance histories from the Portfolio source while its devtool injects it

- [#24694](https://github.com/LedgerHQ/ledger-live/pull/24694) [`ed79130`](https://github.com/LedgerHQ/ledger-live/commit/ed79130d80ba9b18a26a8380c14bedbdb5435c63) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve EVM operations from the Portfolio source while its devtool injects it

- [#24696](https://github.com/LedgerHQ/ledger-live/pull/24696) [`297954a`](https://github.com/LedgerHQ/ledger-live/commit/297954a3e3fec11b44e087f7e0bbc93a7b09baa6) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve Bitcoin and Cardano (by xpub), Tron, Tezos, Sui, Stellar and Canton accounts from the Portfolio source

- [#24614](https://github.com/LedgerHQ/ledger-live/pull/24614) [`de28165`](https://github.com/LedgerHQ/ledger-live/commit/de28165849281e54355fcb1894bf904c2125b2eb) Thanks [@semeano](https://github.com/semeano)! - Add the Alpen mainnet EVM config and move Alpen Testnet to the Ledger node and explorer, through @ledgerhq/coin-evm 16.4.2

- [#24589](https://github.com/LedgerHQ/ledger-live/pull/24589) [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Scale BigNumber amounts down by a power of ten with `shiftedBy` instead of `div`, so the result no longer depends on the global `DECIMAL_PLACES`

- [#24798](https://github.com/LedgerHQ/ledger-live/pull/24798) [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the receive verify hint state from `@features/flow-pay-request/state` to `@features/flow-receive/state`

- [#24859](https://github.com/LedgerHQ/ledger-live/pull/24859) [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive family contract: notices, support and unsupported device models of the new receive address screen per coin family

- [#24653](https://github.com/LedgerHQ/ledger-live/pull/24653) [`f48cb96`](https://github.com/LedgerHQ/ledger-live/commit/f48cb968a530d257a018807417ddcf4652871399) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Add a Return to Perps button to the swap status dialog opened from Perps, which closes the dialog. Keep the default dialog background on the Perps "Transaction signed" dialog in dark mode.

- [#24766](https://github.com/LedgerHQ/ledger-live/pull/24766) [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Emit an `addressDisplayed` verify-address intent state once the address request is sent to the device

- [#24691](https://github.com/LedgerHQ/ledger-live/pull/24691) [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-receive DevTools tool, reading the `receive` kind per account, and the `receive` kind to the mock source

- [#24582](https://github.com/LedgerHQ/ledger-live/pull/24582) [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Count internal native receives in asset cost basis

- [#24592](https://github.com/LedgerHQ/ledger-live/pull/24592) [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync intents DevTool, which runs the add member and remove member intents on the Device Intent Executor of each app and logs every job state, with the app renderers, executor wrappers and session SDK it needs

- [#24665](https://github.com/LedgerHQ/ledger-live/pull/24665) [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193) Thanks [@ysitbon](https://github.com/ysitbon)! - Build every Ledger Sync session SDK with the setup of the app's cached SDK, the one the wallet sync loop uses, through a shared `sessionWithDevice` adapter, so a member added on the device is known to the sync loop even when the flag environment arrives after the app started; the intents DevTool lists members with the app SDK again

- [#24688](https://github.com/LedgerHQ/ledger-live/pull/24688) [`f028bf9`](https://github.com/LedgerHQ/ledger-live/commit/f028bf9f30374dfa9587e50f4f92532e23d3206b) Thanks [@ysitbon](https://github.com/ysitbon)! - Run the Ledger Sync device steps on the Device Intent Executor behind the lwdLedgerSyncDie flag

- [#24593](https://github.com/LedgerHQ/ledger-live/pull/24593) [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a) Thanks [@deepyjr](https://github.com/deepyjr)! - Gate the Account Detail Analytics banner with the `accountDetail` `analyticsBanner` param, send it to analytics and keep the banner until it is closed

- [#24590](https://github.com/LedgerHQ/ledger-live/pull/24590) [`6eed15b`](https://github.com/LedgerHQ/ledger-live/commit/6eed15b61aeac69daefcd39bcc904b10eb6162fd) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Show the add account drawer above the Perps deposit and withdraw dialogs. The dialog hides while the drawer is open and comes back with the amount and the newly added account.

- [#24372](https://github.com/LedgerHQ/ledger-live/pull/24372) [`39b8762`](https://github.com/LedgerHQ/ledger-live/commit/39b87620fce0f123406907372d8250713b0e9416) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Show the Perps deposit errors

- [#24707](https://github.com/LedgerHQ/ledger-live/pull/24707) [`7133d63`](https://github.com/LedgerHQ/ledger-live/commit/7133d632892e8781260212f90e0a2cb4ed5bc885) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Track the Perps withdraw signing failure, the submit, its failure and its settlement on desktop and mobile

- [#24825](https://github.com/LedgerHQ/ledger-live/pull/24825) [`db7418a`](https://github.com/LedgerHQ/ledger-live/commit/db7418ab935c334687af009587df815434f2269a) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(die): make the device deprecation screen text readable in the desktop Device Intent Executor dialog and say Ledger Wallet instead of Ledger Live

- [#24689](https://github.com/LedgerHQ/ledger-live/pull/24689) [`393695d`](https://github.com/LedgerHQ/ledger-live/commit/393695db90c73639ddf7e8d38dc2cf88dad19064) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Hide blocked and unregistered Polkadot validators from the nomination list and reject them before signing

- [#24473](https://github.com/LedgerHQ/ledger-live/pull/24473) [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions DevTool on desktop and mobile to inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup. `@domain/entity-predictions` gets `resetPredictionsIntroSeen`

- [#24125](https://github.com/LedgerHQ/ledger-live/pull/24125) [`b33851b`](https://github.com/LedgerHQ/ledger-live/commit/b33851b2b5015eb37cced36d7ba6119534c64ff3) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Record "Analytics opt-in prompt main" when the desktop consent prompt is shown

- [#24769](https://github.com/LedgerHQ/ledger-live/pull/24769) [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a search field to the analytics asset filter on mobile and desktop, and fix the spacing between the filters and the chart on mobile

- [#24519](https://github.com/LedgerHQ/ledger-live/pull/24519) [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - List perps withdrawals in the swap history, anchored to their payout transaction, and show their payout and Hyperliquid fees on the swap status screen. Keep unknown fields in the perps withdraw payload so the SwapKit submit gets it back unmodified

- [#24772](https://github.com/LedgerHQ/ledger-live/pull/24772) [`9012872`](https://github.com/LedgerHQ/ledger-live/commit/9012872e214386a6b9af13fa3d67b2b153027697) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Allow restricting the modular asset and account dialog to given networks with `networkIds`

- [#24636](https://github.com/LedgerHQ/ledger-live/pull/24636) [`1f907a7`](https://github.com/LedgerHQ/ledger-live/commit/1f907a7d358d3778339fedf84e2ba679d214f9c9) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the selected account icon on the analytics account filter

- [#24747](https://github.com/LedgerHQ/ledger-live/pull/24747) [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each balance history point in the fiat a query asks for, at its date, with the `countervalue` query

- [#24361](https://github.com/LedgerHQ/ledger-live/pull/24361) [`76ca8e7`](https://github.com/LedgerHQ/ledger-live/commit/76ca8e7dae5dd46abef453ffa61ff38d19b47344) Thanks [@LL782](https://github.com/LL782)! - Block wallet and accounts writes to app.json while the app is locked

- [#24643](https://github.com/LedgerHQ/ledger-live/pull/24643) [`10216dd`](https://github.com/LedgerHQ/ledger-live/commit/10216dd420daf71018cbcdcf2e172f9355a62830) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.1`
  - Updated `@rsdoctor/core` to `2.0.2`
  - Updated `@rslib/core` to `1.0.6`
  - Updated `@rspack/cli` to `2.3.1`
  - Updated `@rspack/core` to `2.3.1`

- [#24648](https://github.com/LedgerHQ/ledger-live/pull/24648) [`431165e`](https://github.com/LedgerHQ/ledger-live/commit/431165efb50051c4359808f8ee1ceb1ef7566bbd) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.72.1

  - Updated `@typescript-eslint/parser` to `8.72.1`

- [#24675](https://github.com/LedgerHQ/ledger-live/pull/24675) [`b08cbc3`](https://github.com/LedgerHQ/ledger-live/commit/b08cbc304d2ddf218c1fa1ccd00dd1a73953b7b2) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open the partner live app for stake from account and asset detail instead of always opening Earn

- [#24708](https://github.com/LedgerHQ/ledger-live/pull/24708) [`71556e9`](https://github.com/LedgerHQ/ledger-live/commit/71556e9f0babd4c63e8ad58cced7a77bf0351fef) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Use Lumen for the crypto address name suggestions and portfolio banner icons

- [#24651](https://github.com/LedgerHQ/ledger-live/pull/24651) [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the contact address ENS notice visible while an edited ENS name is revalidated, so the modal no longer blinks on each keystroke.

- [#24633](https://github.com/LedgerHQ/ledger-live/pull/24633) [`8492733`](https://github.com/LedgerHQ/ledger-live/commit/8492733e73d90f1eca5f9ca9ec1cfffaaf84a8f4) Thanks [@deepyjr](https://github.com/deepyjr)! - Fix dropdown scrollbar not responding to mouse clicks and drags

- [#24597](https://github.com/LedgerHQ/ledger-live/pull/24597) [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Account Detail Analytics banner only to installations that had completed onboarding with a device before the rollout, through a one-time persisted eligibility snapshot

- [#24560](https://github.com/LedgerHQ/ledger-live/pull/24560) [`36434e9`](https://github.com/LedgerHQ/ledger-live/commit/36434e9206d26b18895fd2b4f777d60aaf581b08) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Reuse a recent BTC sync for quotes and show the fee estimation failure on the Perps deposit form

- [#24652](https://github.com/LedgerHQ/ledger-live/pull/24652) [`e0e1e67`](https://github.com/LedgerHQ/ledger-live/commit/e0e1e6706c6cee74a920b296587dfb32c2569ccc) Thanks [@deepyjr](https://github.com/deepyjr)! - Truncate long contact address action labels on one line with an ellipsis and show the full label on hover, so translations such as Russian no longer overflow the buttons.

- [#24756](https://github.com/LedgerHQ/ledger-live/pull/24756) [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): apply the die for the new send flow in lwd

- [#24637](https://github.com/LedgerHQ/ledger-live/pull/24637) [`27a2b6b`](https://github.com/LedgerHQ/ledger-live/commit/27a2b6be0baff6924ab10011f3f42dbc84661987) Thanks [@deepyjr](https://github.com/deepyjr)! - Give the account name more room in the account list and show the cut address type in a tooltip

- [#24678](https://github.com/LedgerHQ/ledger-live/pull/24678) [`a9ac0c9`](https://github.com/LedgerHQ/ledger-live/commit/a9ac0c99eef6b267bdee5f52708ef3d34cab7b8c) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Prefill the XRP trust limit Max with the protocol maximum from coin-xrp 13.7.0, no longer fetched, and read the optional `limit` of a held IOU

- [#24837](https://github.com/LedgerHQ/ledger-live/pull/24837) [`e3f44dc`](https://github.com/LedgerHQ/ledger-live/commit/e3f44dc9b07da59bacf25f69fda0c0d3e7e37f37) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Share the XRP token holding condition of the add-token modal in live-common

- [#24735](https://github.com/LedgerHQ/ledger-live/pull/24735) [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add the `OPT_EDIT` operation type and `BridgeApi.tokenOptParentRow`. XRP tokens: opt-in and opt-out history rows keep their type, a pending edit is an `OPT_EDIT`, IOU device review fields, IOU amounts from fiat or the 25/50/75 % buttons rounded to 16 significant digits, error texts, send errors on the LWD amount step, and LWD Token settings messages for a limit of 0 and a limit below the balance

### Patch Changes

- Updated dependencies [[`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a), [`4d9a494`](https://github.com/LedgerHQ/ledger-live/commit/4d9a4949a9c03da89241f0163325940217762f7e), [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99), [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252), [`1d97ca7`](https://github.com/LedgerHQ/ledger-live/commit/1d97ca78b8e326c5bdd1af98199dd9e9aa06b4c5), [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc), [`dc295d0`](https://github.com/LedgerHQ/ledger-live/commit/dc295d0bf733a21897b23c810b9b9c1f44343f4d), [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf), [`eabafba`](https://github.com/LedgerHQ/ledger-live/commit/eabafbae5a75c22547965eb80f507ab35cd95452), [`180de5b`](https://github.com/LedgerHQ/ledger-live/commit/180de5baca4b9e6abf44dce3991ea511ea84836a), [`ea45007`](https://github.com/LedgerHQ/ledger-live/commit/ea45007b1a8f6f7afbb1f29df2bc93d77766d69a), [`5895784`](https://github.com/LedgerHQ/ledger-live/commit/5895784ef0da900092abf361b3647eba1eb1547f), [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f), [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`45f0819`](https://github.com/LedgerHQ/ledger-live/commit/45f081972c38225dfed314c9d8313cd510629a85), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b), [`de62f18`](https://github.com/LedgerHQ/ledger-live/commit/de62f18c8fdfa5d07228396410040d9d5f92459d), [`de28165`](https://github.com/LedgerHQ/ledger-live/commit/de28165849281e54355fcb1894bf904c2125b2eb), [`d1e1f5f`](https://github.com/LedgerHQ/ledger-live/commit/d1e1f5f156ff95ae5fd7ebdeaec3b5d628d671b7), [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2), [`d5d2516`](https://github.com/LedgerHQ/ledger-live/commit/d5d2516e82d0ee1984fcff0357cc0406eca91c48), [`429170c`](https://github.com/LedgerHQ/ledger-live/commit/429170c6f969a90517696f2d750fc853be91e378), [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7), [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c), [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1), [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9), [`2734bf4`](https://github.com/LedgerHQ/ledger-live/commit/2734bf48a141d35b8df665e6112bb01c2fc203ec), [`4ce1aca`](https://github.com/LedgerHQ/ledger-live/commit/4ce1acad62b9bb4b186a6fba14fce381b699d2c2), [`2ccdc0f`](https://github.com/LedgerHQ/ledger-live/commit/2ccdc0f0b1020daca45dfbd1444a79e2aae0bd36), [`c3dcfd8`](https://github.com/LedgerHQ/ledger-live/commit/c3dcfd821153bf18896eb4a63bb2ed40c55e310b), [`e0cae47`](https://github.com/LedgerHQ/ledger-live/commit/e0cae4765262eb5e58de7b20d348907a4f5a5ccc), [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2), [`3374abb`](https://github.com/LedgerHQ/ledger-live/commit/3374abbb9491f94fb98417b696b4e30c1bced021), [`d593a3d`](https://github.com/LedgerHQ/ledger-live/commit/d593a3d4a21bcdc6e28a193521b949c1323a4a5b), [`13a6d68`](https://github.com/LedgerHQ/ledger-live/commit/13a6d687f486e1fcb3001a15f437a84b26ea5609), [`0413ec3`](https://github.com/LedgerHQ/ledger-live/commit/0413ec3d26b430e0e39a49c3f19cbead2317f855), [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24), [`bc460b0`](https://github.com/LedgerHQ/ledger-live/commit/bc460b08ac220010875e9d245577360918bf94ac), [`20484fe`](https://github.com/LedgerHQ/ledger-live/commit/20484fead9eccb0988ed9363466d2dbdd5b3efea), [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806), [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193), [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927), [`f03b96e`](https://github.com/LedgerHQ/ledger-live/commit/f03b96ed3d72e7404eebe2b8b12e42833cf55a1b), [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251), [`a40069c`](https://github.com/LedgerHQ/ledger-live/commit/a40069cca2db75a7cd2fcc11beed61977f53c655), [`e2bb865`](https://github.com/LedgerHQ/ledger-live/commit/e2bb865733ba1ac054b9c35d02cd94fe91ae212e), [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a), [`bd2a285`](https://github.com/LedgerHQ/ledger-live/commit/bd2a285f8548c8cda16cf8960c71fbb82513e18a), [`8d68514`](https://github.com/LedgerHQ/ledger-live/commit/8d6851405315262fdb54a003dcad1d07f2010c31), [`ec49c1a`](https://github.com/LedgerHQ/ledger-live/commit/ec49c1aedabd57b76987f1bd265800fd916772bc), [`83d314d`](https://github.com/LedgerHQ/ledger-live/commit/83d314dcad271f5c7bdc2cf04eea1a37d94f3b5a), [`1ec8aa8`](https://github.com/LedgerHQ/ledger-live/commit/1ec8aa83633767ab20807fea41b76025fd000222), [`39b8762`](https://github.com/LedgerHQ/ledger-live/commit/39b87620fce0f123406907372d8250713b0e9416), [`7133d63`](https://github.com/LedgerHQ/ledger-live/commit/7133d632892e8781260212f90e0a2cb4ed5bc885), [`393695d`](https://github.com/LedgerHQ/ledger-live/commit/393695db90c73639ddf7e8d38dc2cf88dad19064), [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9), [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5), [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697), [`4a749db`](https://github.com/LedgerHQ/ledger-live/commit/4a749db93ffbb57b2296315869df761a6a2ed6ec), [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc), [`5c70ad0`](https://github.com/LedgerHQ/ledger-live/commit/5c70ad082840b169ae8a22d196fcc765b779575b), [`91056c1`](https://github.com/LedgerHQ/ledger-live/commit/91056c17c325bf042f6449c3ed74412adcb84899), [`1f907a7`](https://github.com/LedgerHQ/ledger-live/commit/1f907a7d358d3778339fedf84e2ba679d214f9c9), [`b0866af`](https://github.com/LedgerHQ/ledger-live/commit/b0866afc6240ac2097ff1a266d76d783d98a498a), [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03), [`4ef7618`](https://github.com/LedgerHQ/ledger-live/commit/4ef7618524bd8e8dcdb940c2cd852ff9e666bc6b), [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3), [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c), [`36434e9`](https://github.com/LedgerHQ/ledger-live/commit/36434e9206d26b18895fd2b4f777d60aaf581b08), [`88c94ff`](https://github.com/LedgerHQ/ledger-live/commit/88c94ffe78402e1789ee70aa8cf1d0cbfeef1aef), [`e0e1e67`](https://github.com/LedgerHQ/ledger-live/commit/e0e1e6706c6cee74a920b296587dfb32c2569ccc), [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab), [`c72e5c3`](https://github.com/LedgerHQ/ledger-live/commit/c72e5c334206fcb1e83fea43c68cc5b359ba70f6), [`427d4d3`](https://github.com/LedgerHQ/ledger-live/commit/427d4d3c3d80263f5026cd0b8fbe83ce881a1953), [`51ce5a0`](https://github.com/LedgerHQ/ledger-live/commit/51ce5a05e95dc02ce0eccc5f9d043d556ba43bbf), [`a9ac0c9`](https://github.com/LedgerHQ/ledger-live/commit/a9ac0c99eef6b267bdee5f52708ef3d34cab7b8c), [`e3f44dc`](https://github.com/LedgerHQ/ledger-live/commit/e3f44dc9b07da59bacf25f69fda0c0d3e7e37f37), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @shared/feature-flags@0.31.0
  - @ledgerhq/types-live@6.132.0
  - @shared/trend@0.2.0
  - @features/platform-feature-flags@0.13.0
  - @ledgerhq/coin-bitcoin@1.3.0
  - @ledgerhq/live-common@38.8.0
  - @features/flow-agent-intent-entry-points@0.2.0
  - @features/platform-device-onboarding@0.6.0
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
  - @ledgerhq/asset-aggregation@0.19.1
  - @ledgerhq/coin-cardano@3.0.1
  - @ledgerhq/coin-casper@3.8.1
  - @ledgerhq/coin-concordium@1.8.1
  - @ledgerhq/coin-filecoin@2.7.1
  - @ledgerhq/coin-zcash@1.2.1
  - @ledgerhq/live-send@0.2.1
  - @ledgerhq/live-signer-evm@0.24.6
  - @ledgerhq/live-wallet@1.2.1
  - @ledgerhq/transaction-observability@0.6.3
  - @ledgerhq/wallet-analytics@0.5.6
  - @features/platform-assets-table@0.3.1
  - @features/flow-analytics-consent@0.2.14
  - @ledgerhq/asset-detail@0.13.1
  - @ledgerhq/live-dmk-desktop@0.27.1
  - @domain/entity-account-balance@0.3.1
  - @domain/entity-account-alias@0.2.1
  - @domain/entity-account-name@0.4.1
  - @domain/entity-starred-account@0.1.1
  - @domain/api-push-devices@0.3.1
  - @features/flow-account-detail-settings@0.3.2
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
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-pay-balance@0.10.0
  - @features/flow-pay-card-widget@0.7.0
  - @ledgerhq/wallet-btc@1.2.0
  - @features/platform-content-ab-tests@0.2.5

## 4.29.0-next.0

### Minor Changes

- [#24839](https://github.com/LedgerHQ/ledger-live/pull/24839) [`2ffe35c`](https://github.com/LedgerHQ/ledger-live/commit/2ffe35c80ed010df56d644ee2178a8994ee98be3) Thanks [@deepyjr](https://github.com/deepyjr)! - Leave room around the chart max and min labels so the scrubber overlay covers them whole

- [#24709](https://github.com/LedgerHQ/ledger-live/pull/24709) [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Read desktop and mobile dust filtering flags through the platform feature-flags hook and selector

- [#24542](https://github.com/LedgerHQ/ledger-live/pull/24542) [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252) Thanks [@may01](https://github.com/may01)! - Do not require the account's app on the device when a live app signs a PSBT with an allowed derived app

- [#24727](https://github.com/LedgerHQ/ledger-live/pull/24727) [`7baf9a8`](https://github.com/LedgerHQ/ledger-live/commit/7baf9a82cbfc441aeb751d53bb91ad6d27a983a1) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Agent Intent entry points on desktop: an Agents sidebar item and a Manage your agents card in My Wallet

- [#24604](https://github.com/LedgerHQ/ledger-live/pull/24604) [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a Receive DevTools tool to toggle the newReceiveFlow feature flag and its excluded families

- [#24840](https://github.com/LedgerHQ/ledger-live/pull/24840) [`eabafba`](https://github.com/LedgerHQ/ledger-live/commit/eabafbae5a75c22547965eb80f507ab35cd95452) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - fix(hedera): wait for account switch before updating association tx (LIVE-41397)

- [#24646](https://github.com/LedgerHQ/ledger-live/pull/24646) [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics balance and chart when the countervalue is a crypto

- [#24674](https://github.com/LedgerHQ/ledger-live/pull/24674) [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the `receive` account data kind: on which address an account receives and how the device confirms it, read by the full-sync source. The branded `Address` moves from `@domain/entity-account-operation` to `@domain/entity-account-descriptor`, next to the new `DerivationPathSchema`

- [#24685](https://github.com/LedgerHQ/ledger-live/pull/24685) [`ca6fee0`](https://github.com/LedgerHQ/ledger-live/commit/ca6fee093b8a18b5e4db4a21a4436cc20b96a9fc) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve EVM balances from the Portfolio source while its devtool injects it

- [#24697](https://github.com/LedgerHQ/ledger-live/pull/24697) [`b2224b4`](https://github.com/LedgerHQ/ledger-live/commit/b2224b4d0e202ceb21cf7693305baa1cfa5a107b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value Portfolio source operations in the asked countervalue and filter them by token on the service

- [#24657](https://github.com/LedgerHQ/ledger-live/pull/24657) [`effe64c`](https://github.com/LedgerHQ/ledger-live/commit/effe64cde76c319833d7c7596a28727191943812) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the Portfolio source devtool, which lists and reconciles the install's Portfolio service registrations

- [#24695](https://github.com/LedgerHQ/ledger-live/pull/24695) [`93e80dd`](https://github.com/LedgerHQ/ledger-live/commit/93e80dd0c3144ed090001985f6fd25d84172a2a8) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve EVM balance histories from the Portfolio source while its devtool injects it

- [#24694](https://github.com/LedgerHQ/ledger-live/pull/24694) [`ed79130`](https://github.com/LedgerHQ/ledger-live/commit/ed79130d80ba9b18a26a8380c14bedbdb5435c63) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve EVM operations from the Portfolio source while its devtool injects it

- [#24696](https://github.com/LedgerHQ/ledger-live/pull/24696) [`297954a`](https://github.com/LedgerHQ/ledger-live/commit/297954a3e3fec11b44e087f7e0bbc93a7b09baa6) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve Bitcoin and Cardano (by xpub), Tron, Tezos, Sui, Stellar and Canton accounts from the Portfolio source

- [#24614](https://github.com/LedgerHQ/ledger-live/pull/24614) [`de28165`](https://github.com/LedgerHQ/ledger-live/commit/de28165849281e54355fcb1894bf904c2125b2eb) Thanks [@semeano](https://github.com/semeano)! - Add the Alpen mainnet EVM config and move Alpen Testnet to the Ledger node and explorer, through @ledgerhq/coin-evm 16.4.2

- [#24589](https://github.com/LedgerHQ/ledger-live/pull/24589) [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Scale BigNumber amounts down by a power of ten with `shiftedBy` instead of `div`, so the result no longer depends on the global `DECIMAL_PLACES`

- [#24798](https://github.com/LedgerHQ/ledger-live/pull/24798) [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the receive verify hint state from `@features/flow-pay-request/state` to `@features/flow-receive/state`

- [#24859](https://github.com/LedgerHQ/ledger-live/pull/24859) [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive family contract: notices, support and unsupported device models of the new receive address screen per coin family

- [#24653](https://github.com/LedgerHQ/ledger-live/pull/24653) [`f48cb96`](https://github.com/LedgerHQ/ledger-live/commit/f48cb968a530d257a018807417ddcf4652871399) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Add a Return to Perps button to the swap status dialog opened from Perps, which closes the dialog. Keep the default dialog background on the Perps "Transaction signed" dialog in dark mode.

- [#24766](https://github.com/LedgerHQ/ledger-live/pull/24766) [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Emit an `addressDisplayed` verify-address intent state once the address request is sent to the device

- [#24691](https://github.com/LedgerHQ/ledger-live/pull/24691) [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-receive DevTools tool, reading the `receive` kind per account, and the `receive` kind to the mock source

- [#24582](https://github.com/LedgerHQ/ledger-live/pull/24582) [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Count internal native receives in asset cost basis

- [#24592](https://github.com/LedgerHQ/ledger-live/pull/24592) [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync intents DevTool, which runs the add member and remove member intents on the Device Intent Executor of each app and logs every job state, with the app renderers, executor wrappers and session SDK it needs

- [#24665](https://github.com/LedgerHQ/ledger-live/pull/24665) [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193) Thanks [@ysitbon](https://github.com/ysitbon)! - Build every Ledger Sync session SDK with the setup of the app's cached SDK, the one the wallet sync loop uses, through a shared `sessionWithDevice` adapter, so a member added on the device is known to the sync loop even when the flag environment arrives after the app started; the intents DevTool lists members with the app SDK again

- [#24688](https://github.com/LedgerHQ/ledger-live/pull/24688) [`f028bf9`](https://github.com/LedgerHQ/ledger-live/commit/f028bf9f30374dfa9587e50f4f92532e23d3206b) Thanks [@ysitbon](https://github.com/ysitbon)! - Run the Ledger Sync device steps on the Device Intent Executor behind the lwdLedgerSyncDie flag

- [#24593](https://github.com/LedgerHQ/ledger-live/pull/24593) [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a) Thanks [@deepyjr](https://github.com/deepyjr)! - Gate the Account Detail Analytics banner with the `accountDetail` `analyticsBanner` param, send it to analytics and keep the banner until it is closed

- [#24590](https://github.com/LedgerHQ/ledger-live/pull/24590) [`6eed15b`](https://github.com/LedgerHQ/ledger-live/commit/6eed15b61aeac69daefcd39bcc904b10eb6162fd) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Show the add account drawer above the Perps deposit and withdraw dialogs. The dialog hides while the drawer is open and comes back with the amount and the newly added account.

- [#24372](https://github.com/LedgerHQ/ledger-live/pull/24372) [`39b8762`](https://github.com/LedgerHQ/ledger-live/commit/39b87620fce0f123406907372d8250713b0e9416) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Show the Perps deposit errors

- [#24707](https://github.com/LedgerHQ/ledger-live/pull/24707) [`7133d63`](https://github.com/LedgerHQ/ledger-live/commit/7133d632892e8781260212f90e0a2cb4ed5bc885) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Track the Perps withdraw signing failure, the submit, its failure and its settlement on desktop and mobile

- [#24825](https://github.com/LedgerHQ/ledger-live/pull/24825) [`db7418a`](https://github.com/LedgerHQ/ledger-live/commit/db7418ab935c334687af009587df815434f2269a) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(die): make the device deprecation screen text readable in the desktop Device Intent Executor dialog and say Ledger Wallet instead of Ledger Live

- [#24689](https://github.com/LedgerHQ/ledger-live/pull/24689) [`393695d`](https://github.com/LedgerHQ/ledger-live/commit/393695db90c73639ddf7e8d38dc2cf88dad19064) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Hide blocked and unregistered Polkadot validators from the nomination list and reject them before signing

- [#24473](https://github.com/LedgerHQ/ledger-live/pull/24473) [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions DevTool on desktop and mobile to inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup. `@domain/entity-predictions` gets `resetPredictionsIntroSeen`

- [#24125](https://github.com/LedgerHQ/ledger-live/pull/24125) [`b33851b`](https://github.com/LedgerHQ/ledger-live/commit/b33851b2b5015eb37cced36d7ba6119534c64ff3) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Record "Analytics opt-in prompt main" when the desktop consent prompt is shown

- [#24769](https://github.com/LedgerHQ/ledger-live/pull/24769) [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5) Thanks [@deepyjr](https://github.com/deepyjr)! - Add a search field to the analytics asset filter on mobile and desktop, and fix the spacing between the filters and the chart on mobile

- [#24519](https://github.com/LedgerHQ/ledger-live/pull/24519) [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - List perps withdrawals in the swap history, anchored to their payout transaction, and show their payout and Hyperliquid fees on the swap status screen. Keep unknown fields in the perps withdraw payload so the SwapKit submit gets it back unmodified

- [#24772](https://github.com/LedgerHQ/ledger-live/pull/24772) [`9012872`](https://github.com/LedgerHQ/ledger-live/commit/9012872e214386a6b9af13fa3d67b2b153027697) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Allow restricting the modular asset and account dialog to given networks with `networkIds`

- [#24636](https://github.com/LedgerHQ/ledger-live/pull/24636) [`1f907a7`](https://github.com/LedgerHQ/ledger-live/commit/1f907a7d358d3778339fedf84e2ba679d214f9c9) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the selected account icon on the analytics account filter

- [#24747](https://github.com/LedgerHQ/ledger-live/pull/24747) [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each balance history point in the fiat a query asks for, at its date, with the `countervalue` query

- [#24361](https://github.com/LedgerHQ/ledger-live/pull/24361) [`76ca8e7`](https://github.com/LedgerHQ/ledger-live/commit/76ca8e7dae5dd46abef453ffa61ff38d19b47344) Thanks [@LL782](https://github.com/LL782)! - Block wallet and accounts writes to app.json while the app is locked

- [#24643](https://github.com/LedgerHQ/ledger-live/pull/24643) [`10216dd`](https://github.com/LedgerHQ/ledger-live/commit/10216dd420daf71018cbcdcf2e172f9355a62830) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update rstack

  - Updated `@rsbuild/core` to `2.3.1`
  - Updated `@rsdoctor/core` to `2.0.2`
  - Updated `@rslib/core` to `1.0.6`
  - Updated `@rspack/cli` to `2.3.1`
  - Updated `@rspack/core` to `2.3.1`

- [#24648](https://github.com/LedgerHQ/ledger-live/pull/24648) [`431165e`](https://github.com/LedgerHQ/ledger-live/commit/431165efb50051c4359808f8ee1ceb1ef7566bbd) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update typescript-eslint monorepo to v8.72.1

  - Updated `@typescript-eslint/parser` to `8.72.1`

- [#24675](https://github.com/LedgerHQ/ledger-live/pull/24675) [`b08cbc3`](https://github.com/LedgerHQ/ledger-live/commit/b08cbc304d2ddf218c1fa1ccd00dd1a73953b7b2) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open the partner live app for stake from account and asset detail instead of always opening Earn

- [#24708](https://github.com/LedgerHQ/ledger-live/pull/24708) [`71556e9`](https://github.com/LedgerHQ/ledger-live/commit/71556e9f0babd4c63e8ad58cced7a77bf0351fef) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Use Lumen for the crypto address name suggestions and portfolio banner icons

- [#24651](https://github.com/LedgerHQ/ledger-live/pull/24651) [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3) Thanks [@deepyjr](https://github.com/deepyjr)! - Keep the contact address ENS notice visible while an edited ENS name is revalidated, so the modal no longer blinks on each keystroke.

- [#24633](https://github.com/LedgerHQ/ledger-live/pull/24633) [`8492733`](https://github.com/LedgerHQ/ledger-live/commit/8492733e73d90f1eca5f9ca9ec1cfffaaf84a8f4) Thanks [@deepyjr](https://github.com/deepyjr)! - Fix dropdown scrollbar not responding to mouse clicks and drags

- [#24597](https://github.com/LedgerHQ/ledger-live/pull/24597) [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Account Detail Analytics banner only to installations that had completed onboarding with a device before the rollout, through a one-time persisted eligibility snapshot

- [#24560](https://github.com/LedgerHQ/ledger-live/pull/24560) [`36434e9`](https://github.com/LedgerHQ/ledger-live/commit/36434e9206d26b18895fd2b4f777d60aaf581b08) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Reuse a recent BTC sync for quotes and show the fee estimation failure on the Perps deposit form

- [#24652](https://github.com/LedgerHQ/ledger-live/pull/24652) [`e0e1e67`](https://github.com/LedgerHQ/ledger-live/commit/e0e1e6706c6cee74a920b296587dfb32c2569ccc) Thanks [@deepyjr](https://github.com/deepyjr)! - Truncate long contact address action labels on one line with an ellipsis and show the full label on hover, so translations such as Russian no longer overflow the buttons.

- [#24756](https://github.com/LedgerHQ/ledger-live/pull/24756) [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): apply the die for the new send flow in lwd

- [#24637](https://github.com/LedgerHQ/ledger-live/pull/24637) [`27a2b6b`](https://github.com/LedgerHQ/ledger-live/commit/27a2b6be0baff6924ab10011f3f42dbc84661987) Thanks [@deepyjr](https://github.com/deepyjr)! - Give the account name more room in the account list and show the cut address type in a tooltip

- [#24678](https://github.com/LedgerHQ/ledger-live/pull/24678) [`a9ac0c9`](https://github.com/LedgerHQ/ledger-live/commit/a9ac0c99eef6b267bdee5f52708ef3d34cab7b8c) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Prefill the XRP trust limit Max with the protocol maximum from coin-xrp 13.7.0, no longer fetched, and read the optional `limit` of a held IOU

- [#24837](https://github.com/LedgerHQ/ledger-live/pull/24837) [`e3f44dc`](https://github.com/LedgerHQ/ledger-live/commit/e3f44dc9b07da59bacf25f69fda0c0d3e7e37f37) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Share the XRP token holding condition of the add-token modal in live-common

- [#24735](https://github.com/LedgerHQ/ledger-live/pull/24735) [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Add the `OPT_EDIT` operation type and `BridgeApi.tokenOptParentRow`. XRP tokens: opt-in and opt-out history rows keep their type, a pending edit is an `OPT_EDIT`, IOU device review fields, IOU amounts from fiat or the 25/50/75 % buttons rounded to 16 significant digits, error texts, send errors on the LWD amount step, and LWD Token settings messages for a limit of 0 and a limit below the balance

### Patch Changes

- Updated dependencies [[`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a), [`4d9a494`](https://github.com/LedgerHQ/ledger-live/commit/4d9a4949a9c03da89241f0163325940217762f7e), [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99), [`332d615`](https://github.com/LedgerHQ/ledger-live/commit/332d6152b6c11aa923d5fc7f5e16606b5d61a252), [`1d97ca7`](https://github.com/LedgerHQ/ledger-live/commit/1d97ca78b8e326c5bdd1af98199dd9e9aa06b4c5), [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc), [`dc295d0`](https://github.com/LedgerHQ/ledger-live/commit/dc295d0bf733a21897b23c810b9b9c1f44343f4d), [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf), [`eabafba`](https://github.com/LedgerHQ/ledger-live/commit/eabafbae5a75c22547965eb80f507ab35cd95452), [`180de5b`](https://github.com/LedgerHQ/ledger-live/commit/180de5baca4b9e6abf44dce3991ea511ea84836a), [`ea45007`](https://github.com/LedgerHQ/ledger-live/commit/ea45007b1a8f6f7afbb1f29df2bc93d77766d69a), [`5895784`](https://github.com/LedgerHQ/ledger-live/commit/5895784ef0da900092abf361b3647eba1eb1547f), [`ee50575`](https://github.com/LedgerHQ/ledger-live/commit/ee505757f39b870767bb5ee776dd8bd0f19c768f), [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`45f0819`](https://github.com/LedgerHQ/ledger-live/commit/45f081972c38225dfed314c9d8313cd510629a85), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b), [`de62f18`](https://github.com/LedgerHQ/ledger-live/commit/de62f18c8fdfa5d07228396410040d9d5f92459d), [`de28165`](https://github.com/LedgerHQ/ledger-live/commit/de28165849281e54355fcb1894bf904c2125b2eb), [`d1e1f5f`](https://github.com/LedgerHQ/ledger-live/commit/d1e1f5f156ff95ae5fd7ebdeaec3b5d628d671b7), [`49de732`](https://github.com/LedgerHQ/ledger-live/commit/49de7327915d876c4a98826d561705171c41d2d2), [`d5d2516`](https://github.com/LedgerHQ/ledger-live/commit/d5d2516e82d0ee1984fcff0357cc0406eca91c48), [`429170c`](https://github.com/LedgerHQ/ledger-live/commit/429170c6f969a90517696f2d750fc853be91e378), [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7), [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c), [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1), [`12939e3`](https://github.com/LedgerHQ/ledger-live/commit/12939e3bdd940eed4c5f0d1a684fefa689a2b9c9), [`2734bf4`](https://github.com/LedgerHQ/ledger-live/commit/2734bf48a141d35b8df665e6112bb01c2fc203ec), [`4ce1aca`](https://github.com/LedgerHQ/ledger-live/commit/4ce1acad62b9bb4b186a6fba14fce381b699d2c2), [`2ccdc0f`](https://github.com/LedgerHQ/ledger-live/commit/2ccdc0f0b1020daca45dfbd1444a79e2aae0bd36), [`c3dcfd8`](https://github.com/LedgerHQ/ledger-live/commit/c3dcfd821153bf18896eb4a63bb2ed40c55e310b), [`e0cae47`](https://github.com/LedgerHQ/ledger-live/commit/e0cae4765262eb5e58de7b20d348907a4f5a5ccc), [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2), [`3374abb`](https://github.com/LedgerHQ/ledger-live/commit/3374abbb9491f94fb98417b696b4e30c1bced021), [`d593a3d`](https://github.com/LedgerHQ/ledger-live/commit/d593a3d4a21bcdc6e28a193521b949c1323a4a5b), [`13a6d68`](https://github.com/LedgerHQ/ledger-live/commit/13a6d687f486e1fcb3001a15f437a84b26ea5609), [`0413ec3`](https://github.com/LedgerHQ/ledger-live/commit/0413ec3d26b430e0e39a49c3f19cbead2317f855), [`4df88de`](https://github.com/LedgerHQ/ledger-live/commit/4df88de76e0d58b391bb376783edc552b44dcf24), [`bc460b0`](https://github.com/LedgerHQ/ledger-live/commit/bc460b08ac220010875e9d245577360918bf94ac), [`20484fe`](https://github.com/LedgerHQ/ledger-live/commit/20484fead9eccb0988ed9363466d2dbdd5b3efea), [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806), [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193), [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927), [`f03b96e`](https://github.com/LedgerHQ/ledger-live/commit/f03b96ed3d72e7404eebe2b8b12e42833cf55a1b), [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251), [`a40069c`](https://github.com/LedgerHQ/ledger-live/commit/a40069cca2db75a7cd2fcc11beed61977f53c655), [`e2bb865`](https://github.com/LedgerHQ/ledger-live/commit/e2bb865733ba1ac054b9c35d02cd94fe91ae212e), [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a), [`bd2a285`](https://github.com/LedgerHQ/ledger-live/commit/bd2a285f8548c8cda16cf8960c71fbb82513e18a), [`8d68514`](https://github.com/LedgerHQ/ledger-live/commit/8d6851405315262fdb54a003dcad1d07f2010c31), [`ec49c1a`](https://github.com/LedgerHQ/ledger-live/commit/ec49c1aedabd57b76987f1bd265800fd916772bc), [`83d314d`](https://github.com/LedgerHQ/ledger-live/commit/83d314dcad271f5c7bdc2cf04eea1a37d94f3b5a), [`1ec8aa8`](https://github.com/LedgerHQ/ledger-live/commit/1ec8aa83633767ab20807fea41b76025fd000222), [`39b8762`](https://github.com/LedgerHQ/ledger-live/commit/39b87620fce0f123406907372d8250713b0e9416), [`7133d63`](https://github.com/LedgerHQ/ledger-live/commit/7133d632892e8781260212f90e0a2cb4ed5bc885), [`393695d`](https://github.com/LedgerHQ/ledger-live/commit/393695db90c73639ddf7e8d38dc2cf88dad19064), [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9), [`94bb3b3`](https://github.com/LedgerHQ/ledger-live/commit/94bb3b36d114163b9907dc574344e8bb66945eb5), [`c24caff`](https://github.com/LedgerHQ/ledger-live/commit/c24cafffbc8b6fd0f05c6ec13e70d70fd4557697), [`4a749db`](https://github.com/LedgerHQ/ledger-live/commit/4a749db93ffbb57b2296315869df761a6a2ed6ec), [`120891d`](https://github.com/LedgerHQ/ledger-live/commit/120891d4dbd9e9bba22dbf552f1bbe0ab34685cc), [`5c70ad0`](https://github.com/LedgerHQ/ledger-live/commit/5c70ad082840b169ae8a22d196fcc765b779575b), [`91056c1`](https://github.com/LedgerHQ/ledger-live/commit/91056c17c325bf042f6449c3ed74412adcb84899), [`1f907a7`](https://github.com/LedgerHQ/ledger-live/commit/1f907a7d358d3778339fedf84e2ba679d214f9c9), [`b0866af`](https://github.com/LedgerHQ/ledger-live/commit/b0866afc6240ac2097ff1a266d76d783d98a498a), [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03), [`4ef7618`](https://github.com/LedgerHQ/ledger-live/commit/4ef7618524bd8e8dcdb940c2cd852ff9e666bc6b), [`a5a5309`](https://github.com/LedgerHQ/ledger-live/commit/a5a5309e913428497dfff7e1e13ad3d18e995cf3), [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c), [`36434e9`](https://github.com/LedgerHQ/ledger-live/commit/36434e9206d26b18895fd2b4f777d60aaf581b08), [`88c94ff`](https://github.com/LedgerHQ/ledger-live/commit/88c94ffe78402e1789ee70aa8cf1d0cbfeef1aef), [`e0e1e67`](https://github.com/LedgerHQ/ledger-live/commit/e0e1e6706c6cee74a920b296587dfb32c2569ccc), [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab), [`c72e5c3`](https://github.com/LedgerHQ/ledger-live/commit/c72e5c334206fcb1e83fea43c68cc5b359ba70f6), [`427d4d3`](https://github.com/LedgerHQ/ledger-live/commit/427d4d3c3d80263f5026cd0b8fbe83ce881a1953), [`51ce5a0`](https://github.com/LedgerHQ/ledger-live/commit/51ce5a05e95dc02ce0eccc5f9d043d556ba43bbf), [`a9ac0c9`](https://github.com/LedgerHQ/ledger-live/commit/a9ac0c99eef6b267bdee5f52708ef3d34cab7b8c), [`e3f44dc`](https://github.com/LedgerHQ/ledger-live/commit/e3f44dc9b07da59bacf25f69fda0c0d3e7e37f37), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @shared/feature-flags@0.31.0-next.0
  - @ledgerhq/types-live@6.132.0-next.0
  - @shared/trend@0.2.0-next.0
  - @features/platform-feature-flags@0.13.0-next.0
  - @ledgerhq/coin-bitcoin@1.3.0-next.0
  - @ledgerhq/live-common@38.8.0-next.0
  - @features/flow-agent-intent-entry-points@0.2.0-next.0
  - @features/platform-device-onboarding@0.6.0-next.0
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
  - @ledgerhq/asset-aggregation@0.19.1-next.0
  - @ledgerhq/coin-cardano@3.0.1-next.0
  - @ledgerhq/coin-casper@3.8.1-next.0
  - @ledgerhq/coin-concordium@1.8.1-next.0
  - @ledgerhq/coin-filecoin@2.7.1-next.0
  - @ledgerhq/coin-zcash@1.2.1-next.0
  - @ledgerhq/live-send@0.2.1-next.0
  - @ledgerhq/live-signer-evm@0.24.6-next.0
  - @ledgerhq/live-wallet@1.2.1-next.0
  - @ledgerhq/transaction-observability@0.6.3-next.0
  - @ledgerhq/wallet-analytics@0.5.6-next.0
  - @features/platform-assets-table@0.3.1-next.0
  - @features/flow-analytics-consent@0.2.14-next.0
  - @ledgerhq/asset-detail@0.13.1-next.0
  - @ledgerhq/live-dmk-desktop@0.27.1-next.0
  - @domain/entity-account-balance@0.3.1-next.0
  - @domain/entity-account-alias@0.2.1-next.0
  - @domain/entity-account-name@0.4.1-next.0
  - @domain/entity-starred-account@0.1.1-next.0
  - @domain/api-push-devices@0.3.1-next.0
  - @features/flow-account-detail-settings@0.3.2-next.0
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
  - @features/flow-contacts-introduction@1.6.0
  - @features/flow-pay-balance@0.10.0
  - @features/flow-pay-card-widget@0.7.0
  - @ledgerhq/wallet-btc@1.2.0
  - @features/platform-content-ab-tests@0.2.5-next.0

## 4.28.0

### Minor Changes

- [#24189](https://github.com/LedgerHQ/ledger-live/pull/24189) [`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Let users pick the network when they swap a multi-network asset from Market or Asset Detail, also when they have no account for it. Show only the networks of the asset itself, so USDC no longer opens an extra asset step. When the drawer keeps only one network, open the account step on that network.

- [#24195](https://github.com/LedgerHQ/ledger-live/pull/24195) [`1fa3701`](https://github.com/LedgerHQ/ledger-live/commit/1fa3701af2b570706605c2f59964e366b289cbf3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail sends the events of its tracking plan, with the same names and properties on both apps

- [#24262](https://github.com/LedgerHQ/ledger-live/pull/24262) [`4bd0f62`](https://github.com/LedgerHQ/ledger-live/commit/4bd0f62b9480e79e7628d0c918b7191f1087f0bd) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(lumen): bump ui-rnative to 0.1.72 for rn 0.86 (LIVE-39312)

  Bump lumen-ui-rnative to 0.1.72, lumen-ui-react to 0.1.69 and lumen-utils-shared to 0.1.19. The new lumen-ui-rnative peer ranges accept react-native 0.86, react-native-worklets 0.10 and expo-haptics 57. Lumen native inputs now expose their label as the TextInput accessibility label and hide the visual label from accessibility, so mobile tests query these inputs with `getByLabelText`.

- [#24412](https://github.com/LedgerHQ/ledger-live/pull/24412) [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Sample `estimateFees` and `validateIntent` successes in `coin_module_call` with a new `preparationSampleRate` param of the `coinObservability` flag (default 0.1): the bridge calls them on every edit of a transaction, so sending each call made them most of the volume. Their failures are still always sent, and `craftTransaction`, `craftRawTransaction`, `craftTransactionData`, `combine` and `broadcast` stay unsampled. Each `coin_module_call` now carries its tier's `sampleRate` and an `inSample` flag, so dashboards can compute unbiased failure rates and estimate volumes from the sample.

- [#23955](https://github.com/LedgerHQ/ledger-live/pull/23955) [`03cafaf`](https://github.com/LedgerHQ/ledger-live/commit/03cafaff14567ab3a8ee8495f3da964a7d56683a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@ledgerhq/zcash-utils` to 2.9.0, which ships each native binary in its own optional package. The desktop app now packages only the binaries it runs on (darwin arm64/x64, win32 x64, linux x64) instead of all six.

- [#24339](https://github.com/LedgerHQ/ledger-live/pull/24339) [`eac050d`](https://github.com/LedgerHQ/ledger-live/commit/eac050d156808c13da83985ec3ebaed0567caa51) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Cardano delegation and balances with the shared Lumen components

- [#24215](https://github.com/LedgerHQ/ledger-live/pull/24215) [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each operation in the fiat a query asks for, at its date, with the `countervalue` query

- [#24235](https://github.com/LedgerHQ/ledger-live/pull/24235) [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Hide the account detail empty state when a receive updates the balance before operations

- [#24348](https://github.com/LedgerHQ/ledger-live/pull/24348) [`cc73a3f`](https://github.com/LedgerHQ/ledger-live/commit/cc73a3f12a1cb7e367bcddaea42680d0c74a62ed) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Widen the account delegations validator column so the validator name is shown in full

- [#24354](https://github.com/LedgerHQ/ledger-live/pull/24354) [`2c728a2`](https://github.com/LedgerHQ/ledger-live/commit/2c728a22e6acce91ec50f07bb676114850389d4a) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Shrink the account asset picker dialog to its content when few assets are listed

- [#24325](https://github.com/LedgerHQ/ledger-live/pull/24325) [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4) Thanks [@deepyjr](https://github.com/deepyjr)! - Add an account-detail DevTools tool to reset the Account Detail card that redirects to Analytics

- [#24556](https://github.com/LedgerHQ/ledger-live/pull/24556) [`e6c438d`](https://github.com/LedgerHQ/ledger-live/commit/e6c438d64ad0beb6224bd4c0361241641fe2a37d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the native Account Analytics surface (filter chips opening a bottom sheet, status and Retry) and export AccountAnalytics from the package root for both apps.

- [#24554](https://github.com/LedgerHQ/ledger-live/pull/24554) [`e7a4d5a`](https://github.com/LedgerHQ/ledger-live/commit/e7a4d5a01ce2aa5636609f70cccc6274d5189b08) Thanks [@deepyjr](https://github.com/deepyjr)! - Share the Analytics balance, renderer status and PnL scope rules between the apps through the Account Analytics package.

- [#24553](https://github.com/LedgerHQ/ledger-live/pull/24553) [`ba1b7c4`](https://github.com/LedgerHQ/ledger-live/commit/ba1b7c45b4818bed008fcbed07d97b9a3e9aa0b3) Thanks [@deepyjr](https://github.com/deepyjr)! - Share the Analytics catalog rules (eligible positions, asset grouping, catalog state) between the apps through the Account Analytics package.

- [#24572](https://github.com/LedgerHQ/ledger-live/pull/24572) [`a85db5d`](https://github.com/LedgerHQ/ledger-live/commit/a85db5d1808cb7470e224dcc70f0510920664223) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Asset detail "See all" transactions no longer lists the operations of the tokens held by the same account

- [#24127](https://github.com/LedgerHQ/ledger-live/pull/24127) [`1c99745`](https://github.com/LedgerHQ/ledger-live/commit/1c9974592fc45d93014b5111973c12ff4fd2b663) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add a test id to the network fees fiat value on the custom fees screen

- [#24443](https://github.com/LedgerHQ/ledger-live/pull/24443) [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Send `network` instead of `currency` and drop `isTokenAccount` on the account detail page events

- [#24468](https://github.com/LedgerHQ/ledger-live/pull/24468) [`f720cc5`](https://github.com/LedgerHQ/ledger-live/commit/f720cc5c89cca816c8e4954a911e0b894a38924b) Thanks [@deepyjr](https://github.com/deepyjr)! - Stop the Analytics chart from flickering when the asset, account or range changes: keep the previous curve on screen until the new one is ready instead of blanking it.

- [#24463](https://github.com/LedgerHQ/ledger-live/pull/24463) [`6ef8d46`](https://github.com/LedgerHQ/ledger-live/commit/6ef8d46d779e672c2e4ee6ca7925b43ad28c10c2) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics balance and chart when a held asset has no price, leaving that asset out of the total as the Portfolio does. Analytics still reports unavailable data when no held asset of the selection has a price.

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

- [#24541](https://github.com/LedgerHQ/ledger-live/pull/24541) [`120e07b`](https://github.com/LedgerHQ/ledger-live/commit/120e07b05d40d2099fe5eeee2f3042e29b1be389) Thanks [@LucHebrard](https://github.com/LucHebrard)! - Send in-progress Ledger Recover users from the Backup Hub to the Recover upsell page

- [#24318](https://github.com/LedgerHQ/ledger-live/pull/24318) [`fb3956b`](https://github.com/LedgerHQ/ledger-live/commit/fb3956b429b34b35b4b6e3e50b14f6d9bdf2d59b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Sign the Perps SwapKit withdrawal on the Ethereum app and submit it on desktop and mobile

- [#24350](https://github.com/LedgerHQ/ledger-live/pull/24350) [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the supportDeviceApex feature flag: Apex is always listed in onboarding device selection and BLE pairing

- [#24255](https://github.com/LedgerHQ/ledger-live/pull/24255) [`81f924e`](https://github.com/LedgerHQ/ledger-live/commit/81f924e4acd4d79e898fa0cc8b1acf03a6c01de6) Thanks [@deepyjr](https://github.com/deepyjr)! - Integrate scoped Analytics filters, current balance and all-time PnL into desktop.

- [#24500](https://github.com/LedgerHQ/ledger-live/pull/24500) [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.2.0, `@ledgerhq/devices` 8.19.0, `@ledgerhq/domain-service` 1.10.0, `@ledgerhq/evm-tools` 2.1.0, `@ledgerhq/hw-ledger-key-ring-protocol` 1.1.0, `@ledgerhq/hw-transport` 6.37.0, `@ledgerhq/hw-transport-mocker` 6.36.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.0, `@ledgerhq/live-config` 3.10.0, `@ledgerhq/live-currency-format` 0.17.0, `@ledgerhq/live-env` 4.2.0, `@ledgerhq/live-network` 3.3.0, `@ledgerhq/live-promise` 0.5.0, `@ledgerhq/logs` 6.20.0, `@ledgerhq/psbtv2` 0.7.0).

- [#24292](https://github.com/LedgerHQ/ledger-live/pull/24292) [`c6d8c4f`](https://github.com/LedgerHQ/ledger-live/commit/c6d8c4f1c50ada25f9c2bb4b5bbd50c117e3fce1) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the desktop Analytics catalog and scoped balance readers.

- [#24245](https://github.com/LedgerHQ/ledger-live/pull/24245) [`c533e40`](https://github.com/LedgerHQ/ledger-live/commit/c533e40882433c3e9cdc3dcb462ecda5c34beac4) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Add the Perps withdraw summary screen with an auto-refreshing SwapKit quote on desktop and mobile

- [#24472](https://github.com/LedgerHQ/ledger-live/pull/24472) [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Show the 1D market variation for an unchanged account balance

- [#24326](https://github.com/LedgerHQ/ledger-live/pull/24326) [`e6cf079`](https://github.com/LedgerHQ/ledger-live/commit/e6cf079531083672e9d0408c600fd8e4b4b613a5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the full all-time high and all-time low dates on the desktop asset page.

- [#24437](https://github.com/LedgerHQ/ledger-live/pull/24437) [`716dba7`](https://github.com/LedgerHQ/ledger-live/commit/716dba70f24aea647d9b0fcfec75f315afbe9dbc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the legacy currency distribution and always build the asset distribution

- [#24293](https://github.com/LedgerHQ/ledger-live/pull/24293) [`94961d4`](https://github.com/LedgerHQ/ledger-live/commit/94961d48d733bce0b50061f02c00f7942774fa70) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared Analytics web surface with asset/account filters and injected chart and PnL renderers.

- [#24415](https://github.com/LedgerHQ/ledger-live/pull/24415) [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the coin-config DevTool on desktop and mobile to override LiveConfig values. The overrides slice moves to the new @shared/live-config-overrides package, and mobile now keeps the overrides across restarts

- [#24217](https://github.com/LedgerHQ/ledger-live/pull/24217) [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactDetailActionsMenu` moves to the native platform entry `@features/flow-contacts-detail/native` and reads its bottom inset from the sheet context; `ContactDetailActions` becomes internal. The universal entry is one unconditioned `src/index.ts`, `ContactAddressDetailDialog` and `ContactsEditSignerMismatchDialog` each have one props contract, `ContactDetailView` takes `onOpenLedgerWalletAccounts` and `onOpenAddressDetail`, and the web address detail dialog shows a Share tile when `onShareAddress` is set.

- [#24370](https://github.com/LedgerHQ/ledger-live/pull/24370) [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4) Thanks [@ysitbon](https://github.com/ysitbon)! - Add `CryptoOrTokenCurrencyIdSchema` and `CryptoOrTokenCurrencyId` to `@domain/entity-currency`, replacing the duplicated `BalanceAssetIdSchema`, `ContactCurrencyIdSchema` and the send flow's local union. Runtime parsing is unchanged.

- [#24591](https://github.com/LedgerHQ/ledger-live/pull/24591) [`9b95c30`](https://github.com/LedgerHQ/ledger-live/commit/9b95c30ca4420bc7cedb634ff131c98fe1a2c727) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Run the desktop rspack tooling with Node's native TypeScript support instead of ts-node

- [#24515](https://github.com/LedgerHQ/ledger-live/pull/24515) [`8baa24b`](https://github.com/LedgerHQ/ledger-live/commit/8baa24be642c4d670ecea9d739e5edffff09df92) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Type SelectCurrency options for TypeScript 7.1

- [#24575](https://github.com/LedgerHQ/ledger-live/pull/24575) [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Make `onExecutorStateChanged` and `cancelIntentRequestId` optional on the device intent executor

- [#24303](https://github.com/LedgerHQ/ledger-live/pull/24303) [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d) Thanks [@ysitbon](https://github.com/ysitbon)! - Split device onboarding by job: `@features/platform-device-onboarding` runs the actor with `useDeviceOnboardingActor`, and `@devtools/bindings` builds the devtool's log, context and next states with `useDeviceOnboardingToolState` and `useDeviceOnboardingToolProps`. The mobile funnel no longer imports `@devtools/*`, and the desktop device onboarding code moves under DevTools

- [#24271](https://github.com/LedgerHQ/ledger-live/pull/24271) [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the CoinGecko market client and keep the USD chart fallback

- [#24683](https://github.com/LedgerHQ/ledger-live/pull/24683) [`d5eefc2`](https://github.com/LedgerHQ/ledger-live/commit/d5eefc2b56c9556146a5bdb5acbae5e0d170a308) Thanks [@ben778899](https://github.com/ben778899)! - Fake update to trigger the update test cases.

- [#24297](https://github.com/LedgerHQ/ledger-live/pull/24297) [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts` exposes `ContactsView` and `ContactsButton` from a single `.` entry with shared `ContactsViewProps` and `ContactsButtonProps` contracts. List logic and platform contact hooks are imported from `@features/flow-contacts-list` and `@features/platform-contacts`. Desktop and mobile hosts mount feature and Ledger Sync introduction UI outside `ContactsView`.

- [#24487](https://github.com/LedgerHQ/ledger-live/pull/24487) [`c0c5bff`](https://github.com/LedgerHQ/ledger-live/commit/c0c5bfffdb1aefa91de627f26ea15b75ca6b5107) Thanks [@amaslakov](https://github.com/amaslakov)! - Enable the Tron votes panel earn rewards and desktop vote now actions, routed like the account Earn action

- [#23539](https://github.com/LedgerHQ/ledger-live/pull/23539) [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e) Thanks [@ishaba](https://github.com/ishaba)! - Show the energy provider's terms on the Tronify rent signature step, which the user accepts by signing, and align the rent, polling and transfer step copy with the validated wording

- [#23466](https://github.com/LedgerHQ/ledger-live/pull/23466) [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28) Thanks [@ishaba](https://github.com/ishaba)! - Resolve TRON TRC10 tokens by their CAL token_identifier

- [#24594](https://github.com/LedgerHQ/ledger-live/pull/24594) [`b67184a`](https://github.com/LedgerHQ/ledger-live/commit/b67184adc0aa9a2e0871a8a636fa8bdcee846877) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Align desktop 1D asset and account variation with the market banner

- [#24406](https://github.com/LedgerHQ/ledger-live/pull/24406) [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show aggregated assets and drop the lwmWallet40 aggregatedAssets param

- [#24295](https://github.com/LedgerHQ/ledger-live/pull/24295) [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-pay-contact` exports `PaySuccess` and the address picker from `.`, with `./web` and `./native` platform entries for `Contacts`. `PaySuccess` shares one props contract; suffix imports are removed from the package.

- [#24449](https://github.com/LedgerHQ/ledger-live/pull/24449) [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.bindAccount` and `custom.predictions.reportSetup`: Ledger Wallet asks the user to confirm on their device that they own the account picked in Predictions, then shows the trading wallet setup the live app reports. `AnimatedHeight` now counts SVG children, like a loading spinner, so the dialog no longer clips its bottom

- [#24149](https://github.com/LedgerHQ/ledger-live/pull/24149) [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add a Predictions card to the portfolio services entry points and a Predictions screen that opens the live app, behind the `ptxPredictionsLiveAppDesktop` and `ptxPredictionsLiveAppMobile` flags

- [#24475](https://github.com/LedgerHQ/ledger-live/pull/24475) [`a2354b8`](https://github.com/LedgerHQ/ledger-live/commit/a2354b8ed84af0a52a09860038e4f8d51533a778) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Intent Executor dialog on the Lumen sheet background

- [#24240](https://github.com/LedgerHQ/ledger-live/pull/24240) [`ae675f9`](https://github.com/LedgerHQ/ledger-live/commit/ae675f9479e10b46d1e5f749e35d7640ead4de96) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover the remaining Account Detail integration scenarios on desktop and mobile

- [#23551](https://github.com/LedgerHQ/ledger-live/pull/23551) [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions onboarding sheet behind the custom.predictions.onboard and custom.predictions.close Wallet API methods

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

- [#24400](https://github.com/LedgerHQ/ledger-live/pull/24400) [`836c45b`](https://github.com/LedgerHQ/ledger-live/commit/836c45b3181060458ce399c0a6572b6468c699d1) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency dotenv to v16.4.7

  - Updated `dotenv` to `16.4.7`

- [#24429](https://github.com/LedgerHQ/ledger-live/pull/24429) [`0a430b8`](https://github.com/LedgerHQ/ledger-live/commit/0a430b829d97b4137e8de60a935efbbc9bb355ba) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency cross-env to v10

  - Updated `cross-env` to `10.1.0`

- [#24545](https://github.com/LedgerHQ/ledger-live/pull/24545) [`dfbc33b`](https://github.com/LedgerHQ/ledger-live/commit/dfbc33bba8ec826c1b5d585fbfd9f0c9135e68c0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @electron/notarize to v3.1.2

  - Updated `@electron/notarize` to `3.1.2`

- [#24157](https://github.com/LedgerHQ/ledger-live/pull/24157) [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Share the account asset picker across desktop and mobile

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Share the device mock server session client and URL helpers in @features/platform-device-mock-server and the legacy transport in live-dmk-shared, and use them in Ledger Wallet Desktop

- [#24196](https://github.com/LedgerHQ/ledger-live/pull/24196) [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Account Detail Analytics introduction in a dedicated layout slot above the custom place, with dismissal persisted across desktop restarts and account entry context.

- [#24568](https://github.com/LedgerHQ/ledger-live/pull/24568) [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98) Thanks [@qperrot](https://github.com/qperrot)! - Remove Stargaze from Ledger Wallet

- [#24431](https://github.com/LedgerHQ/ledger-live/pull/24431) [`41c9607`](https://github.com/LedgerHQ/ledger-live/commit/41c960724990ccc044f959d51b294e66c5fa3f65) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Count staked SUI in the account balance; spend and stake checks use the spendable balance only. Stake operations move the balance by their gas only, and an unstake also by its reward, so the balance history stays consistent.

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24462](https://github.com/LedgerHQ/ledger-live/pull/24462) [`73bd4ee`](https://github.com/LedgerHQ/ledger-live/commit/73bd4ee5567f188c79b70a3f2bd2507e81d2ba85) Thanks [@deepyjr](https://github.com/deepyjr)! - Track the Analytics filters, the Analytics banner click and its visibility on the account page.

- [#24561](https://github.com/LedgerHQ/ledger-live/pull/24561) [`6d015f0`](https://github.com/LedgerHQ/ledger-live/commit/6d015f0b776d5488eee4a4b94503e0f32aa22abe) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add the XRP add token flow, trust limit edit and rippling state display on desktop, behind `enabledTokenStandards`

### Patch Changes

- Updated dependencies [[`0d2aead`](https://github.com/LedgerHQ/ledger-live/commit/0d2aeadc33cfde80c7ef0ad83a6424a756b20b0d), [`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b), [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78), [`03cafaf`](https://github.com/LedgerHQ/ledger-live/commit/03cafaff14567ab3a8ee8495f3da964a7d56683a), [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5), [`cd66cae`](https://github.com/LedgerHQ/ledger-live/commit/cd66caee3d913da639911a3cc29024215bf9a2e6), [`cc73a3f`](https://github.com/LedgerHQ/ledger-live/commit/cc73a3f12a1cb7e367bcddaea42680d0c74a62ed), [`2c728a2`](https://github.com/LedgerHQ/ledger-live/commit/2c728a22e6acce91ec50f07bb676114850389d4a), [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4), [`e6c438d`](https://github.com/LedgerHQ/ledger-live/commit/e6c438d64ad0beb6224bd4c0361241641fe2a37d), [`e7a4d5a`](https://github.com/LedgerHQ/ledger-live/commit/e7a4d5a01ce2aa5636609f70cccc6274d5189b08), [`ba1b7c4`](https://github.com/LedgerHQ/ledger-live/commit/ba1b7c45b4818bed008fcbed07d97b9a3e9aa0b3), [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a), [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f), [`59280f5`](https://github.com/LedgerHQ/ledger-live/commit/59280f54cb1b4cf679f926dfeac4848103b0ac42), [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1), [`b77803f`](https://github.com/LedgerHQ/ledger-live/commit/b77803ffbca90848d55bca56b9d8cd3547464620), [`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`d701bc7`](https://github.com/LedgerHQ/ledger-live/commit/d701bc7564f9f479e0cc867ef76ec40b73f5c49c), [`93aef61`](https://github.com/LedgerHQ/ledger-live/commit/93aef61f00e4e65de92695a983bfbca21e156ccb), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead), [`fb3956b`](https://github.com/LedgerHQ/ledger-live/commit/fb3956b429b34b35b4b6e3e50b14f6d9bdf2d59b), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f), [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9), [`81f924e`](https://github.com/LedgerHQ/ledger-live/commit/81f924e4acd4d79e898fa0cc8b1acf03a6c01de6), [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab), [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b), [`c6d8c4f`](https://github.com/LedgerHQ/ledger-live/commit/c6d8c4f1c50ada25f9c2bb4b5bbd50c117e3fce1), [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9), [`c533e40`](https://github.com/LedgerHQ/ledger-live/commit/c533e40882433c3e9cdc3dcb462ecda5c34beac4), [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa), [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`716dba7`](https://github.com/LedgerHQ/ledger-live/commit/716dba70f24aea647d9b0fcfec75f315afbe9dbc), [`94961d4`](https://github.com/LedgerHQ/ledger-live/commit/94961d48d733bce0b50061f02c00f7942774fa70), [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138), [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d), [`6ab5a87`](https://github.com/LedgerHQ/ledger-live/commit/6ab5a87d796726b2fc38b34862209abf82521f72), [`ed8d437`](https://github.com/LedgerHQ/ledger-live/commit/ed8d437ae166be537aa7bf309691691ee56b8ffc), [`360d6c9`](https://github.com/LedgerHQ/ledger-live/commit/360d6c9c4e4c37284397ee3118224767bc49076b), [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e), [`085d781`](https://github.com/LedgerHQ/ledger-live/commit/085d781d100c76bcb9b6dc573af1c7f28fc115e1), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372), [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`e051c84`](https://github.com/LedgerHQ/ledger-live/commit/e051c84a8486b78327ea49500c38b6e2138bbc21), [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116), [`5bc9bb1`](https://github.com/LedgerHQ/ledger-live/commit/5bc9bb199bd54af8046a7889b2b846603d083207), [`0b3f0f2`](https://github.com/LedgerHQ/ledger-live/commit/0b3f0f28584733a0c17634117b7d53ff07fe025b), [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`9621949`](https://github.com/LedgerHQ/ledger-live/commit/9621949145e7e771a3663969f2e6610ac91459bd), [`06c81d3`](https://github.com/LedgerHQ/ledger-live/commit/06c81d33d1c2da765bbd34f4e8e1593f43ce745d), [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25), [`b67184a`](https://github.com/LedgerHQ/ledger-live/commit/b67184adc0aa9a2e0871a8a636fa8bdcee846877), [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4), [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898), [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a), [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866), [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741), [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624), [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade), [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96), [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144), [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82), [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965), [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b), [`cc6d736`](https://github.com/LedgerHQ/ledger-live/commit/cc6d736fba670fcf5795123eb89f664f01807cff), [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7), [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d), [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24), [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39), [`7e4dccf`](https://github.com/LedgerHQ/ledger-live/commit/7e4dccffcad306c45ed380758cd6e7624c9c7921), [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`7647d9b`](https://github.com/LedgerHQ/ledger-live/commit/7647d9b092814564ce8947368f852780582c212f), [`80b6233`](https://github.com/LedgerHQ/ledger-live/commit/80b62337e7e2b754004ca5f93b9f7d569015e1eb), [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178), [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad), [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a), [`d4bccad`](https://github.com/LedgerHQ/ledger-live/commit/d4bccadbcafe6365dd589ada054bd05d307722d2), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98), [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec), [`aec9525`](https://github.com/LedgerHQ/ledger-live/commit/aec9525f565f851007d992a6c807efdf0958eb27), [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e), [`73bd4ee`](https://github.com/LedgerHQ/ledger-live/commit/73bd4ee5567f188c79b70a3f2bd2507e81d2ba85), [`5eec368`](https://github.com/LedgerHQ/ledger-live/commit/5eec368a80f6b8ad05ff97b1cbd78851b8391b2b), [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775), [`9a3e7bf`](https://github.com/LedgerHQ/ledger-live/commit/9a3e7bf4f8d5192f748fc3aa0a2dc9ac889f1513), [`d3f59ae`](https://github.com/LedgerHQ/ledger-live/commit/d3f59ae3fc6b9d9240bd81df9f93c1223cb64ddb)]:
  - @ledgerhq/live-common@38.7.0
  - @features/platform-aggregated-assets@0.7.0
  - @shared/feature-flags@0.30.0
  - @ledgerhq/coin-zcash@1.2.0
  - @domain/entity-account-operation@0.2.0
  - @domain/api-market-countervalues@0.3.0
  - @devtools/bindings@0.15.0
  - @features/platform-account-source-coin-module@0.2.0
  - @features/flow-account-detail-hero@0.4.0
  - @features/flow-account-detail-delegations@0.3.0
  - @features/flow-account-detail-analytics-notice@0.3.0
  - @features/flow-account-analytics@0.2.0
  - @features/flow-account-detail@0.4.0
  - @ledgerhq/types-live@6.131.0
  - @domain/entity-currency-crypto@0.19.0
  - @ledgerhq/coin-bitcoin@1.2.0
  - @ledgerhq/ledger-wallet-framework@3.11.0
  - @domain/entity-currency-fiat@0.6.0
  - @domain/entity-aggregated-asset@0.4.0
  - @domain/api-aggregated-assets@0.7.0
  - @ledgerhq/asset-detail@0.13.0
  - @domain/api-account-data@0.5.0
  - @devtools/shell@0.14.0
  - @ledgerhq/wallet-btc@1.2.0
  - @ledgerhq/live-wallet@1.2.0
  - @ledgerhq/live-dmk-shared@0.39.0
  - @features/platform-device-onboarding@0.5.0
  - @ledgerhq/coin-cardano@3.0.0
  - @shared/env@0.13.0
  - @features/platform-feature-flags@0.12.0
  - @shared/live-config-overrides@0.2.0
  - @ledgerhq/coin-canton@1.7.0
  - @ledgerhq/coin-casper@3.8.0
  - @ledgerhq/coin-concordium@1.8.0
  - @ledgerhq/coin-filecoin@2.7.0
  - @ledgerhq/coin-stacks@0.36.0
  - @domain/entity-contact@0.13.0
  - @features/flow-contacts-detail@0.4.0
  - @domain/entity-currency@0.5.0
  - @domain/entity-account-balance@0.3.0
  - @domain/entity-account-balance-history@0.2.0
  - @features/platform-device-intent@5.4.0
  - @features/flow-contacts@0.18.0
  - @domain/api-currency-token@0.8.0
  - @features/platform-assets-table@0.3.0
  - @features/flow-portfolio-services-entry-points@0.3.0
  - @features/platform-device-mock-server@0.1.0
  - @shared/ui-info-state@0.7.0
  - @features/flow-pay-card-assets@0.7.0
  - @features/flow-pay-card-details@0.11.0
  - @features/flow-pay-card@0.9.0
  - @features/flow-pay-contact@0.9.0
  - @features/flow-predictions@0.2.0
  - @features/platform-predictions@0.4.0
  - @shared/ui-animated-height@0.3.0
  - @domain/entity-predictions@0.3.0
  - @features/flow-pay-balance@0.10.0
  - @features/flow-pay-request@0.10.0
  - @domain/api-card-management@0.9.0
  - @domain/api-currency-fiat@0.6.0
  - @domain/api-market-index-altcoin-season@0.5.0
  - @domain/api-market-index-fear-and-greed@0.5.0
  - @domain/api-push-devices@0.3.0
  - @domain/entity-account@0.3.0
  - @domain/entity-account-alias@0.2.0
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
  - @features/platform-card@0.9.0
  - @features/platform-currencies@0.13.0
  - @features/platform-market-countervalues@0.5.0
  - @shared/api-services@0.13.0
  - @shared/app-config@0.3.0
  - @shared/auth@0.9.0
  - @ledgerhq/live-dmk-desktop@0.27.0
  - @ledgerhq/live-send@0.2.0
  - @ledgerhq/wallet-pnl@0.9.0
  - @ledgerhq/asset-aggregation@0.19.0
  - @features/flow-contacts-add-address@0.9.1
  - @features/platform-contacts@0.12.2
  - @features/platform-feature-flags-firebase@0.1.4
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
  - @features/flow-pay-card-transactions@0.7.2
  - @features/flow-fear-and-greed@0.5.2
  - @features/flow-app-availability@0.3.2
  - @features/platform-content-ab-tests@0.2.4

## 4.28.0-next.1

### Minor Changes

- [#24683](https://github.com/LedgerHQ/ledger-live/pull/24683) [`d5eefc2`](https://github.com/LedgerHQ/ledger-live/commit/d5eefc2b56c9556146a5bdb5acbae5e0d170a308) Thanks [@ben778899](https://github.com/ben778899)! - Fake update to trigger the update test cases.

## 4.28.0-next.0

### Minor Changes

- [#24189](https://github.com/LedgerHQ/ledger-live/pull/24189) [`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Let users pick the network when they swap a multi-network asset from Market or Asset Detail, also when they have no account for it. Show only the networks of the asset itself, so USDC no longer opens an extra asset step. When the drawer keeps only one network, open the account step on that network.

- [#24195](https://github.com/LedgerHQ/ledger-live/pull/24195) [`1fa3701`](https://github.com/LedgerHQ/ledger-live/commit/1fa3701af2b570706605c2f59964e366b289cbf3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail sends the events of its tracking plan, with the same names and properties on both apps

- [#24262](https://github.com/LedgerHQ/ledger-live/pull/24262) [`4bd0f62`](https://github.com/LedgerHQ/ledger-live/commit/4bd0f62b9480e79e7628d0c918b7191f1087f0bd) Thanks [@ovoronkov-ledger](https://github.com/ovoronkov-ledger)! - chore(lumen): bump ui-rnative to 0.1.72 for rn 0.86 (LIVE-39312)

  Bump lumen-ui-rnative to 0.1.72, lumen-ui-react to 0.1.69 and lumen-utils-shared to 0.1.19. The new lumen-ui-rnative peer ranges accept react-native 0.86, react-native-worklets 0.10 and expo-haptics 57. Lumen native inputs now expose their label as the TextInput accessibility label and hide the visual label from accessibility, so mobile tests query these inputs with `getByLabelText`.

- [#24412](https://github.com/LedgerHQ/ledger-live/pull/24412) [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Sample `estimateFees` and `validateIntent` successes in `coin_module_call` with a new `preparationSampleRate` param of the `coinObservability` flag (default 0.1): the bridge calls them on every edit of a transaction, so sending each call made them most of the volume. Their failures are still always sent, and `craftTransaction`, `craftRawTransaction`, `craftTransactionData`, `combine` and `broadcast` stay unsampled. Each `coin_module_call` now carries its tier's `sampleRate` and an `inSample` flag, so dashboards can compute unbiased failure rates and estimate volumes from the sample.

- [#23955](https://github.com/LedgerHQ/ledger-live/pull/23955) [`03cafaf`](https://github.com/LedgerHQ/ledger-live/commit/03cafaff14567ab3a8ee8495f3da964a7d56683a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@ledgerhq/zcash-utils` to 2.9.0, which ships each native binary in its own optional package. The desktop app now packages only the binaries it runs on (darwin arm64/x64, win32 x64, linux x64) instead of all six.

- [#24339](https://github.com/LedgerHQ/ledger-live/pull/24339) [`eac050d`](https://github.com/LedgerHQ/ledger-live/commit/eac050d156808c13da83985ec3ebaed0567caa51) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Cardano delegation and balances with the shared Lumen components

- [#24215](https://github.com/LedgerHQ/ledger-live/pull/24215) [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each operation in the fiat a query asks for, at its date, with the `countervalue` query

- [#24235](https://github.com/LedgerHQ/ledger-live/pull/24235) [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Hide the account detail empty state when a receive updates the balance before operations

- [#24348](https://github.com/LedgerHQ/ledger-live/pull/24348) [`cc73a3f`](https://github.com/LedgerHQ/ledger-live/commit/cc73a3f12a1cb7e367bcddaea42680d0c74a62ed) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Widen the account delegations validator column so the validator name is shown in full

- [#24354](https://github.com/LedgerHQ/ledger-live/pull/24354) [`2c728a2`](https://github.com/LedgerHQ/ledger-live/commit/2c728a22e6acce91ec50f07bb676114850389d4a) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Shrink the account asset picker dialog to its content when few assets are listed

- [#24325](https://github.com/LedgerHQ/ledger-live/pull/24325) [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4) Thanks [@deepyjr](https://github.com/deepyjr)! - Add an account-detail DevTools tool to reset the Account Detail card that redirects to Analytics

- [#24556](https://github.com/LedgerHQ/ledger-live/pull/24556) [`e6c438d`](https://github.com/LedgerHQ/ledger-live/commit/e6c438d64ad0beb6224bd4c0361241641fe2a37d) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the native Account Analytics surface (filter chips opening a bottom sheet, status and Retry) and export AccountAnalytics from the package root for both apps.

- [#24554](https://github.com/LedgerHQ/ledger-live/pull/24554) [`e7a4d5a`](https://github.com/LedgerHQ/ledger-live/commit/e7a4d5a01ce2aa5636609f70cccc6274d5189b08) Thanks [@deepyjr](https://github.com/deepyjr)! - Share the Analytics balance, renderer status and PnL scope rules between the apps through the Account Analytics package.

- [#24553](https://github.com/LedgerHQ/ledger-live/pull/24553) [`ba1b7c4`](https://github.com/LedgerHQ/ledger-live/commit/ba1b7c45b4818bed008fcbed07d97b9a3e9aa0b3) Thanks [@deepyjr](https://github.com/deepyjr)! - Share the Analytics catalog rules (eligible positions, asset grouping, catalog state) between the apps through the Account Analytics package.

- [#24572](https://github.com/LedgerHQ/ledger-live/pull/24572) [`a85db5d`](https://github.com/LedgerHQ/ledger-live/commit/a85db5d1808cb7470e224dcc70f0510920664223) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Asset detail "See all" transactions no longer lists the operations of the tokens held by the same account

- [#24127](https://github.com/LedgerHQ/ledger-live/pull/24127) [`1c99745`](https://github.com/LedgerHQ/ledger-live/commit/1c9974592fc45d93014b5111973c12ff4fd2b663) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add a test id to the network fees fiat value on the custom fees screen

- [#24443](https://github.com/LedgerHQ/ledger-live/pull/24443) [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Send `network` instead of `currency` and drop `isTokenAccount` on the account detail page events

- [#24468](https://github.com/LedgerHQ/ledger-live/pull/24468) [`f720cc5`](https://github.com/LedgerHQ/ledger-live/commit/f720cc5c89cca816c8e4954a911e0b894a38924b) Thanks [@deepyjr](https://github.com/deepyjr)! - Stop the Analytics chart from flickering when the asset, account or range changes: keep the previous curve on screen until the new one is ready instead of blanking it.

- [#24463](https://github.com/LedgerHQ/ledger-live/pull/24463) [`6ef8d46`](https://github.com/LedgerHQ/ledger-live/commit/6ef8d46d779e672c2e4ee6ca7925b43ad28c10c2) Thanks [@deepyjr](https://github.com/deepyjr)! - Show the Analytics balance and chart when a held asset has no price, leaving that asset out of the total as the Portfolio does. Analytics still reports unavailable data when no held asset of the selection has a price.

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

- [#24541](https://github.com/LedgerHQ/ledger-live/pull/24541) [`120e07b`](https://github.com/LedgerHQ/ledger-live/commit/120e07b05d40d2099fe5eeee2f3042e29b1be389) Thanks [@LucHebrard](https://github.com/LucHebrard)! - Send in-progress Ledger Recover users from the Backup Hub to the Recover upsell page

- [#24318](https://github.com/LedgerHQ/ledger-live/pull/24318) [`fb3956b`](https://github.com/LedgerHQ/ledger-live/commit/fb3956b429b34b35b4b6e3e50b14f6d9bdf2d59b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Sign the Perps SwapKit withdrawal on the Ethereum app and submit it on desktop and mobile

- [#24350](https://github.com/LedgerHQ/ledger-live/pull/24350) [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the supportDeviceApex feature flag: Apex is always listed in onboarding device selection and BLE pairing

- [#24255](https://github.com/LedgerHQ/ledger-live/pull/24255) [`81f924e`](https://github.com/LedgerHQ/ledger-live/commit/81f924e4acd4d79e898fa0cc8b1acf03a6c01de6) Thanks [@deepyjr](https://github.com/deepyjr)! - Integrate scoped Analytics filters, current balance and all-time PnL into desktop.

- [#24500](https://github.com/LedgerHQ/ledger-live/pull/24500) [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.2.0, `@ledgerhq/devices` 8.19.0, `@ledgerhq/domain-service` 1.10.0, `@ledgerhq/evm-tools` 2.1.0, `@ledgerhq/hw-ledger-key-ring-protocol` 1.1.0, `@ledgerhq/hw-transport` 6.37.0, `@ledgerhq/hw-transport-mocker` 6.36.0, `@ledgerhq/ledger-key-ring-protocol` 1.2.0, `@ledgerhq/live-config` 3.10.0, `@ledgerhq/live-currency-format` 0.17.0, `@ledgerhq/live-env` 4.2.0, `@ledgerhq/live-network` 3.3.0, `@ledgerhq/live-promise` 0.5.0, `@ledgerhq/logs` 6.20.0, `@ledgerhq/psbtv2` 0.7.0).

- [#24292](https://github.com/LedgerHQ/ledger-live/pull/24292) [`c6d8c4f`](https://github.com/LedgerHQ/ledger-live/commit/c6d8c4f1c50ada25f9c2bb4b5bbd50c117e3fce1) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the desktop Analytics catalog and scoped balance readers.

- [#24245](https://github.com/LedgerHQ/ledger-live/pull/24245) [`c533e40`](https://github.com/LedgerHQ/ledger-live/commit/c533e40882433c3e9cdc3dcb462ecda5c34beac4) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Add the Perps withdraw summary screen with an auto-refreshing SwapKit quote on desktop and mobile

- [#24472](https://github.com/LedgerHQ/ledger-live/pull/24472) [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Show the 1D market variation for an unchanged account balance

- [#24326](https://github.com/LedgerHQ/ledger-live/pull/24326) [`e6cf079`](https://github.com/LedgerHQ/ledger-live/commit/e6cf079531083672e9d0408c600fd8e4b4b613a5) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show the full all-time high and all-time low dates on the desktop asset page.

- [#24437](https://github.com/LedgerHQ/ledger-live/pull/24437) [`716dba7`](https://github.com/LedgerHQ/ledger-live/commit/716dba70f24aea647d9b0fcfec75f315afbe9dbc) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the legacy currency distribution and always build the asset distribution

- [#24293](https://github.com/LedgerHQ/ledger-live/pull/24293) [`94961d4`](https://github.com/LedgerHQ/ledger-live/commit/94961d48d733bce0b50061f02c00f7942774fa70) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the shared Analytics web surface with asset/account filters and injected chart and PnL renderers.

- [#24415](https://github.com/LedgerHQ/ledger-live/pull/24415) [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the coin-config DevTool on desktop and mobile to override LiveConfig values. The overrides slice moves to the new @shared/live-config-overrides package, and mobile now keeps the overrides across restarts

- [#24217](https://github.com/LedgerHQ/ledger-live/pull/24217) [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactDetailActionsMenu` moves to the native platform entry `@features/flow-contacts-detail/native` and reads its bottom inset from the sheet context; `ContactDetailActions` becomes internal. The universal entry is one unconditioned `src/index.ts`, `ContactAddressDetailDialog` and `ContactsEditSignerMismatchDialog` each have one props contract, `ContactDetailView` takes `onOpenLedgerWalletAccounts` and `onOpenAddressDetail`, and the web address detail dialog shows a Share tile when `onShareAddress` is set.

- [#24370](https://github.com/LedgerHQ/ledger-live/pull/24370) [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4) Thanks [@ysitbon](https://github.com/ysitbon)! - Add `CryptoOrTokenCurrencyIdSchema` and `CryptoOrTokenCurrencyId` to `@domain/entity-currency`, replacing the duplicated `BalanceAssetIdSchema`, `ContactCurrencyIdSchema` and the send flow's local union. Runtime parsing is unchanged.

- [#24591](https://github.com/LedgerHQ/ledger-live/pull/24591) [`9b95c30`](https://github.com/LedgerHQ/ledger-live/commit/9b95c30ca4420bc7cedb634ff131c98fe1a2c727) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Run the desktop rspack tooling with Node's native TypeScript support instead of ts-node

- [#24515](https://github.com/LedgerHQ/ledger-live/pull/24515) [`8baa24b`](https://github.com/LedgerHQ/ledger-live/commit/8baa24be642c4d670ecea9d739e5edffff09df92) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Type SelectCurrency options for TypeScript 7.1

- [#24575](https://github.com/LedgerHQ/ledger-live/pull/24575) [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Make `onExecutorStateChanged` and `cancelIntentRequestId` optional on the device intent executor

- [#24303](https://github.com/LedgerHQ/ledger-live/pull/24303) [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d) Thanks [@ysitbon](https://github.com/ysitbon)! - Split device onboarding by job: `@features/platform-device-onboarding` runs the actor with `useDeviceOnboardingActor`, and `@devtools/bindings` builds the devtool's log, context and next states with `useDeviceOnboardingToolState` and `useDeviceOnboardingToolProps`. The mobile funnel no longer imports `@devtools/*`, and the desktop device onboarding code moves under DevTools

- [#24271](https://github.com/LedgerHQ/ledger-live/pull/24271) [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Drop the CoinGecko market client and keep the USD chart fallback

- [#24297](https://github.com/LedgerHQ/ledger-live/pull/24297) [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts` exposes `ContactsView` and `ContactsButton` from a single `.` entry with shared `ContactsViewProps` and `ContactsButtonProps` contracts. List logic and platform contact hooks are imported from `@features/flow-contacts-list` and `@features/platform-contacts`. Desktop and mobile hosts mount feature and Ledger Sync introduction UI outside `ContactsView`.

- [#24487](https://github.com/LedgerHQ/ledger-live/pull/24487) [`c0c5bff`](https://github.com/LedgerHQ/ledger-live/commit/c0c5bfffdb1aefa91de627f26ea15b75ca6b5107) Thanks [@amaslakov](https://github.com/amaslakov)! - Enable the Tron votes panel earn rewards and desktop vote now actions, routed like the account Earn action

- [#23539](https://github.com/LedgerHQ/ledger-live/pull/23539) [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e) Thanks [@ishaba](https://github.com/ishaba)! - Show the energy provider's terms on the Tronify rent signature step, which the user accepts by signing, and align the rent, polling and transfer step copy with the validated wording

- [#23466](https://github.com/LedgerHQ/ledger-live/pull/23466) [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28) Thanks [@ishaba](https://github.com/ishaba)! - Resolve TRON TRC10 tokens by their CAL token_identifier

- [#24594](https://github.com/LedgerHQ/ledger-live/pull/24594) [`b67184a`](https://github.com/LedgerHQ/ledger-live/commit/b67184adc0aa9a2e0871a8a636fa8bdcee846877) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Align desktop 1D asset and account variation with the market banner

- [#24406](https://github.com/LedgerHQ/ledger-live/pull/24406) [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show aggregated assets and drop the lwmWallet40 aggregatedAssets param

- [#24295](https://github.com/LedgerHQ/ledger-live/pull/24295) [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-pay-contact` exports `PaySuccess` and the address picker from `.`, with `./web` and `./native` platform entries for `Contacts`. `PaySuccess` shares one props contract; suffix imports are removed from the package.

- [#24449](https://github.com/LedgerHQ/ledger-live/pull/24449) [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.bindAccount` and `custom.predictions.reportSetup`: Ledger Wallet asks the user to confirm on their device that they own the account picked in Predictions, then shows the trading wallet setup the live app reports. `AnimatedHeight` now counts SVG children, like a loading spinner, so the dialog no longer clips its bottom

- [#24149](https://github.com/LedgerHQ/ledger-live/pull/24149) [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add a Predictions card to the portfolio services entry points and a Predictions screen that opens the live app, behind the `ptxPredictionsLiveAppDesktop` and `ptxPredictionsLiveAppMobile` flags

- [#24475](https://github.com/LedgerHQ/ledger-live/pull/24475) [`a2354b8`](https://github.com/LedgerHQ/ledger-live/commit/a2354b8ed84af0a52a09860038e4f8d51533a778) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show the Device Intent Executor dialog on the Lumen sheet background

- [#24240](https://github.com/LedgerHQ/ledger-live/pull/24240) [`ae675f9`](https://github.com/LedgerHQ/ledger-live/commit/ae675f9479e10b46d1e5f749e35d7640ead4de96) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Cover the remaining Account Detail integration scenarios on desktop and mobile

- [#23551](https://github.com/LedgerHQ/ledger-live/pull/23551) [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions onboarding sheet behind the custom.predictions.onboard and custom.predictions.close Wallet API methods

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

- [#24400](https://github.com/LedgerHQ/ledger-live/pull/24400) [`836c45b`](https://github.com/LedgerHQ/ledger-live/commit/836c45b3181060458ce399c0a6572b6468c699d1) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency dotenv to v16.4.7

  - Updated `dotenv` to `16.4.7`

- [#24429](https://github.com/LedgerHQ/ledger-live/pull/24429) [`0a430b8`](https://github.com/LedgerHQ/ledger-live/commit/0a430b829d97b4137e8de60a935efbbc9bb355ba) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency cross-env to v10

  - Updated `cross-env` to `10.1.0`

- [#24545](https://github.com/LedgerHQ/ledger-live/pull/24545) [`dfbc33b`](https://github.com/LedgerHQ/ledger-live/commit/dfbc33bba8ec826c1b5d585fbfd9f0c9135e68c0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @electron/notarize to v3.1.2

  - Updated `@electron/notarize` to `3.1.2`

- [#24157](https://github.com/LedgerHQ/ledger-live/pull/24157) [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Share the account asset picker across desktop and mobile

- [#24050](https://github.com/LedgerHQ/ledger-live/pull/24050) [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Share the device mock server session client and URL helpers in @features/platform-device-mock-server and the legacy transport in live-dmk-shared, and use them in Ledger Wallet Desktop

- [#24196](https://github.com/LedgerHQ/ledger-live/pull/24196) [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the Account Detail Analytics introduction in a dedicated layout slot above the custom place, with dismissal persisted across desktop restarts and account entry context.

- [#24568](https://github.com/LedgerHQ/ledger-live/pull/24568) [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98) Thanks [@qperrot](https://github.com/qperrot)! - Remove Stargaze from Ledger Wallet

- [#24431](https://github.com/LedgerHQ/ledger-live/pull/24431) [`41c9607`](https://github.com/LedgerHQ/ledger-live/commit/41c960724990ccc044f959d51b294e66c5fa3f65) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Count staked SUI in the account balance; spend and stake checks use the spendable balance only. Stake operations move the balance by their gas only, and an unstake also by its reward, so the balance history stays consistent.

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24462](https://github.com/LedgerHQ/ledger-live/pull/24462) [`73bd4ee`](https://github.com/LedgerHQ/ledger-live/commit/73bd4ee5567f188c79b70a3f2bd2507e81d2ba85) Thanks [@deepyjr](https://github.com/deepyjr)! - Track the Analytics filters, the Analytics banner click and its visibility on the account page.

- [#24561](https://github.com/LedgerHQ/ledger-live/pull/24561) [`6d015f0`](https://github.com/LedgerHQ/ledger-live/commit/6d015f0b776d5488eee4a4b94503e0f32aa22abe) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add the XRP add token flow, trust limit edit and rippling state display on desktop, behind `enabledTokenStandards`

### Patch Changes

- Updated dependencies [[`0d2aead`](https://github.com/LedgerHQ/ledger-live/commit/0d2aeadc33cfde80c7ef0ad83a6424a756b20b0d), [`711b543`](https://github.com/LedgerHQ/ledger-live/commit/711b543456a56c18f5aa0828de974a2ee9b94c6b), [`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78), [`03cafaf`](https://github.com/LedgerHQ/ledger-live/commit/03cafaff14567ab3a8ee8495f3da964a7d56683a), [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`0ebe8ea`](https://github.com/LedgerHQ/ledger-live/commit/0ebe8ea274936993a9dff1c36bf7b036d531e1f5), [`cd66cae`](https://github.com/LedgerHQ/ledger-live/commit/cd66caee3d913da639911a3cc29024215bf9a2e6), [`cc73a3f`](https://github.com/LedgerHQ/ledger-live/commit/cc73a3f12a1cb7e367bcddaea42680d0c74a62ed), [`2c728a2`](https://github.com/LedgerHQ/ledger-live/commit/2c728a22e6acce91ec50f07bb676114850389d4a), [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4), [`e6c438d`](https://github.com/LedgerHQ/ledger-live/commit/e6c438d64ad0beb6224bd4c0361241641fe2a37d), [`e7a4d5a`](https://github.com/LedgerHQ/ledger-live/commit/e7a4d5a01ce2aa5636609f70cccc6274d5189b08), [`ba1b7c4`](https://github.com/LedgerHQ/ledger-live/commit/ba1b7c45b4818bed008fcbed07d97b9a3e9aa0b3), [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a), [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f), [`59280f5`](https://github.com/LedgerHQ/ledger-live/commit/59280f54cb1b4cf679f926dfeac4848103b0ac42), [`c842892`](https://github.com/LedgerHQ/ledger-live/commit/c8428923a5cf0ed556ff7a48a6e373c740cdb6a1), [`b77803f`](https://github.com/LedgerHQ/ledger-live/commit/b77803ffbca90848d55bca56b9d8cd3547464620), [`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`d701bc7`](https://github.com/LedgerHQ/ledger-live/commit/d701bc7564f9f479e0cc867ef76ec40b73f5c49c), [`93aef61`](https://github.com/LedgerHQ/ledger-live/commit/93aef61f00e4e65de92695a983bfbca21e156ccb), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead), [`fb3956b`](https://github.com/LedgerHQ/ledger-live/commit/fb3956b429b34b35b4b6e3e50b14f6d9bdf2d59b), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f), [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9), [`81f924e`](https://github.com/LedgerHQ/ledger-live/commit/81f924e4acd4d79e898fa0cc8b1acf03a6c01de6), [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab), [`6da9b38`](https://github.com/LedgerHQ/ledger-live/commit/6da9b38e20ae18b9aa3e31d41a155420ace9987b), [`c6d8c4f`](https://github.com/LedgerHQ/ledger-live/commit/c6d8c4f1c50ada25f9c2bb4b5bbd50c117e3fce1), [`b282f26`](https://github.com/LedgerHQ/ledger-live/commit/b282f26a470c5f3519d252eb301b5ddb98fe68e9), [`c533e40`](https://github.com/LedgerHQ/ledger-live/commit/c533e40882433c3e9cdc3dcb462ecda5c34beac4), [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa), [`55a43bc`](https://github.com/LedgerHQ/ledger-live/commit/55a43bcb1d736466d956eb8645d9e310e3daaaab), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`716dba7`](https://github.com/LedgerHQ/ledger-live/commit/716dba70f24aea647d9b0fcfec75f315afbe9dbc), [`94961d4`](https://github.com/LedgerHQ/ledger-live/commit/94961d48d733bce0b50061f02c00f7942774fa70), [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138), [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d), [`6ab5a87`](https://github.com/LedgerHQ/ledger-live/commit/6ab5a87d796726b2fc38b34862209abf82521f72), [`ed8d437`](https://github.com/LedgerHQ/ledger-live/commit/ed8d437ae166be537aa7bf309691691ee56b8ffc), [`360d6c9`](https://github.com/LedgerHQ/ledger-live/commit/360d6c9c4e4c37284397ee3118224767bc49076b), [`298bf8d`](https://github.com/LedgerHQ/ledger-live/commit/298bf8de83301f558607d4611643ec8e54277a7e), [`085d781`](https://github.com/LedgerHQ/ledger-live/commit/085d781d100c76bcb9b6dc573af1c7f28fc115e1), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`235a1ae`](https://github.com/LedgerHQ/ledger-live/commit/235a1ae2d5de213ab2f59a2aa584ef59e2058372), [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`e051c84`](https://github.com/LedgerHQ/ledger-live/commit/e051c84a8486b78327ea49500c38b6e2138bbc21), [`6464950`](https://github.com/LedgerHQ/ledger-live/commit/6464950833e7e27eb44da0171772f3ba5be8c116), [`5bc9bb1`](https://github.com/LedgerHQ/ledger-live/commit/5bc9bb199bd54af8046a7889b2b846603d083207), [`0b3f0f2`](https://github.com/LedgerHQ/ledger-live/commit/0b3f0f28584733a0c17634117b7d53ff07fe025b), [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`9621949`](https://github.com/LedgerHQ/ledger-live/commit/9621949145e7e771a3663969f2e6610ac91459bd), [`06c81d3`](https://github.com/LedgerHQ/ledger-live/commit/06c81d33d1c2da765bbd34f4e8e1593f43ce745d), [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25), [`b67184a`](https://github.com/LedgerHQ/ledger-live/commit/b67184adc0aa9a2e0871a8a636fa8bdcee846877), [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4), [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898), [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a), [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866), [`a6c95e2`](https://github.com/LedgerHQ/ledger-live/commit/a6c95e2ae469bfe6eb3432fc691efea35d70a741), [`6196234`](https://github.com/LedgerHQ/ledger-live/commit/61962349d0487b0e1f318d2ab36753befc434624), [`2cee99e`](https://github.com/LedgerHQ/ledger-live/commit/2cee99e4b728ef315e5df94271c2bd6b695a7ade), [`8777c73`](https://github.com/LedgerHQ/ledger-live/commit/8777c73879acf3e38b8cef00fb88213c55011f96), [`49ae0f6`](https://github.com/LedgerHQ/ledger-live/commit/49ae0f60632ad4ad518b8a7420ab02239f3fa144), [`52622fa`](https://github.com/LedgerHQ/ledger-live/commit/52622fa571b8c7b549d185525f4511dc3ebdfa82), [`7282cc0`](https://github.com/LedgerHQ/ledger-live/commit/7282cc0d6d7431ecb4d49534d267f5f562652965), [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b), [`cc6d736`](https://github.com/LedgerHQ/ledger-live/commit/cc6d736fba670fcf5795123eb89f664f01807cff), [`3571671`](https://github.com/LedgerHQ/ledger-live/commit/3571671667a23517ced1aa9fec421368cb751ef7), [`1ca6846`](https://github.com/LedgerHQ/ledger-live/commit/1ca6846e46be5ac899daf4b3931439a0ffa7886d), [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24), [`4a22a1d`](https://github.com/LedgerHQ/ledger-live/commit/4a22a1d2114db23d2b2ebfc6d8b41679c5f6fe39), [`7e4dccf`](https://github.com/LedgerHQ/ledger-live/commit/7e4dccffcad306c45ed380758cd6e7624c9c7921), [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`7647d9b`](https://github.com/LedgerHQ/ledger-live/commit/7647d9b092814564ce8947368f852780582c212f), [`80b6233`](https://github.com/LedgerHQ/ledger-live/commit/80b62337e7e2b754004ca5f93b9f7d569015e1eb), [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`d528ea0`](https://github.com/LedgerHQ/ledger-live/commit/d528ea06fe6571e7c990936f2f22831e754b0178), [`6a70efc`](https://github.com/LedgerHQ/ledger-live/commit/6a70efc3eb1e625206286d913d7f5d07b01ee8ad), [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a), [`d4bccad`](https://github.com/LedgerHQ/ledger-live/commit/d4bccadbcafe6365dd589ada054bd05d307722d2), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98), [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec), [`aec9525`](https://github.com/LedgerHQ/ledger-live/commit/aec9525f565f851007d992a6c807efdf0958eb27), [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e), [`73bd4ee`](https://github.com/LedgerHQ/ledger-live/commit/73bd4ee5567f188c79b70a3f2bd2507e81d2ba85), [`5eec368`](https://github.com/LedgerHQ/ledger-live/commit/5eec368a80f6b8ad05ff97b1cbd78851b8391b2b), [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775), [`9a3e7bf`](https://github.com/LedgerHQ/ledger-live/commit/9a3e7bf4f8d5192f748fc3aa0a2dc9ac889f1513), [`d3f59ae`](https://github.com/LedgerHQ/ledger-live/commit/d3f59ae3fc6b9d9240bd81df9f93c1223cb64ddb)]:
  - @ledgerhq/live-common@38.7.0-next.0
  - @features/platform-aggregated-assets@0.7.0-next.0
  - @shared/feature-flags@0.30.0-next.0
  - @ledgerhq/coin-zcash@1.2.0-next.0
  - @domain/entity-account-operation@0.2.0-next.0
  - @domain/api-market-countervalues@0.3.0-next.0
  - @devtools/bindings@0.15.0-next.0
  - @features/platform-account-source-coin-module@0.2.0-next.0
  - @features/flow-account-detail-hero@0.4.0-next.0
  - @features/flow-account-detail-delegations@0.3.0-next.0
  - @features/flow-account-detail-analytics-notice@0.3.0-next.0
  - @features/flow-account-analytics@0.2.0-next.0
  - @features/flow-account-detail@0.4.0-next.0
  - @ledgerhq/types-live@6.131.0-next.0
  - @domain/entity-currency-crypto@0.19.0-next.0
  - @ledgerhq/coin-bitcoin@1.2.0-next.0
  - @ledgerhq/ledger-wallet-framework@3.11.0-next.0
  - @domain/entity-currency-fiat@0.6.0-next.0
  - @domain/entity-aggregated-asset@0.4.0-next.0
  - @domain/api-aggregated-assets@0.7.0-next.0
  - @ledgerhq/asset-detail@0.13.0-next.0
  - @domain/api-account-data@0.5.0-next.0
  - @devtools/shell@0.14.0-next.0
  - @ledgerhq/wallet-btc@1.2.0-next.0
  - @ledgerhq/live-wallet@1.2.0-next.0
  - @ledgerhq/live-dmk-shared@0.39.0-next.0
  - @features/platform-device-onboarding@0.5.0-next.0
  - @ledgerhq/coin-cardano@3.0.0-next.0
  - @shared/env@0.13.0-next.0
  - @features/platform-feature-flags@0.12.0-next.0
  - @shared/live-config-overrides@0.2.0-next.0
  - @ledgerhq/coin-canton@1.7.0-next.0
  - @ledgerhq/coin-casper@3.8.0-next.0
  - @ledgerhq/coin-concordium@1.8.0-next.0
  - @ledgerhq/coin-filecoin@2.7.0-next.0
  - @ledgerhq/coin-stacks@0.36.0-next.0
  - @domain/entity-contact@0.13.0-next.0
  - @features/flow-contacts-detail@0.4.0-next.0
  - @domain/entity-currency@0.5.0-next.0
  - @domain/entity-account-balance@0.3.0-next.0
  - @domain/entity-account-balance-history@0.2.0-next.0
  - @features/platform-device-intent@5.4.0-next.0
  - @features/flow-contacts@0.18.0-next.0
  - @domain/api-currency-token@0.8.0-next.0
  - @features/platform-assets-table@0.3.0-next.0
  - @features/flow-portfolio-services-entry-points@0.3.0-next.0
  - @features/platform-device-mock-server@0.1.0-next.0
  - @shared/ui-info-state@0.7.0-next.0
  - @features/flow-pay-card-assets@0.7.0-next.0
  - @features/flow-pay-card-details@0.11.0-next.0
  - @features/flow-pay-card@0.9.0-next.0
  - @features/flow-pay-contact@0.9.0-next.0
  - @features/flow-predictions@0.2.0-next.0
  - @features/platform-predictions@0.4.0-next.0
  - @shared/ui-animated-height@0.3.0-next.0
  - @domain/entity-predictions@0.3.0-next.0
  - @features/flow-pay-balance@0.10.0-next.0
  - @features/flow-pay-request@0.10.0-next.0
  - @domain/api-card-management@0.9.0-next.0
  - @domain/api-currency-fiat@0.6.0-next.0
  - @domain/api-market-index-altcoin-season@0.5.0-next.0
  - @domain/api-market-index-fear-and-greed@0.5.0-next.0
  - @domain/api-push-devices@0.3.0-next.0
  - @domain/entity-account@0.3.0-next.0
  - @domain/entity-account-alias@0.2.0-next.0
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
  - @features/platform-card@0.9.0-next.0
  - @features/platform-currencies@0.13.0-next.0
  - @features/platform-market-countervalues@0.5.0-next.0
  - @shared/api-services@0.13.0-next.0
  - @shared/app-config@0.3.0-next.0
  - @shared/auth@0.9.0-next.0
  - @ledgerhq/live-dmk-desktop@0.27.0-next.0
  - @ledgerhq/live-send@0.2.0-next.0
  - @ledgerhq/wallet-pnl@0.9.0-next.0
  - @ledgerhq/asset-aggregation@0.19.0-next.0
  - @features/flow-contacts-add-address@0.9.1-next.0
  - @features/platform-contacts@0.12.2-next.0
  - @features/platform-feature-flags-firebase@0.1.4-next.0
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
  - @features/flow-pay-card-transactions@0.7.2-next.0
  - @features/flow-fear-and-greed@0.5.2-next.0
  - @features/flow-app-availability@0.3.2-next.0
  - @features/platform-content-ab-tests@0.2.4-next.0

## 4.27.0

### Minor Changes

- [#23982](https://github.com/LedgerHQ/ledger-live/pull/23982) [`5be64be`](https://github.com/LedgerHQ/ledger-live/commit/5be64be2b44e1ad7358a2b6db2ab56108ef73fd0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail on LWD shows the account notices (currency migration, deprecation and custom banners, Robinhood disclaimer, Perps) and the family blocks (pending transfer proposals, sub header, balance summary footer, body header) in the custom place. The notices package now maps the remote currency config into notice signals (`toCurrencyStatusSignal`, `toCustomBannerSignal`).

- [#23894](https://github.com/LedgerHQ/ledger-live/pull/23894) [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` replaces `authApiExtra` with `createAuthMiddleware`: the auth provider is held by a store middleware instead of the thunk `extraArgument`, and `getAuthProvider(dispatch)` reads it.

- [#24119](https://github.com/LedgerHQ/ledger-live/pull/24119) [`6a2b43c`](https://github.com/LedgerHQ/ledger-live/commit/6a2b43c493ccdb6ecb3f928520fe94d5e93168d1) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Move the desktop assets table into @features/platform-assets-table, shared by Portfolio, Crypto addresses and Account Detail

- [#24166](https://github.com/LedgerHQ/ledger-live/pull/24166) [`7cb4286`](https://github.com/LedgerHQ/ledger-live/commit/7cb4286473bb5f755a833f874498ed63e71d502f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the address type of an account (Native segwit, Taproot...) as a tag in the account hero, the Asset Detail addresses and the Crypto Addresses table

- [#24084](https://github.com/LedgerHQ/ledger-live/pull/24084) [`b279fa5`](https://github.com/LedgerHQ/ledger-live/commit/b279fa5852e1781d533489961bb92a5ce56d1ac1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana stakes with the shared Lumen delegation component

- [#24083](https://github.com/LedgerHQ/ledger-live/pull/24083) [`00e6b35`](https://github.com/LedgerHQ/ledger-live/commit/00e6b35f033ff81ce92365d56b630d3302b49a9c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Tron votes with the shared Lumen delegation component

- [#24082](https://github.com/LedgerHQ/ledger-live/pull/24082) [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the shared delegation section of Account Detail (Lumen table on LWD, list with a bottom sheet on LWM) and the family slot that lets a family use it

- [#24106](https://github.com/LedgerHQ/ledger-live/pull/24106) [`6a57877`](https://github.com/LedgerHQ/ledger-live/commit/6a5787794620a64fc8a1e92edf1325fbbae92046) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail offers a "+ Add" action in the Assets section for Algorand, Stellar and Hedera (Algorand and Stellar on mobile)

- [#24108](https://github.com/LedgerHQ/ledger-live/pull/24108) [`6c4c4bf`](https://github.com/LedgerHQ/ledger-live/commit/6c4c4bf2e840cfff30c8c913082c64b0a668177e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana and Tron balances as Lumen cards with the shared balance summary component

- [#24122](https://github.com/LedgerHQ/ledger-live/pull/24122) [`7cd4567`](https://github.com/LedgerHQ/ledger-live/commit/7cd4567eb848e6fda0e80ea4df177528caa017d7) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail notice banners show their full description instead of cutting it after 5 lines.

- [#24172](https://github.com/LedgerHQ/ledger-live/pull/24172) [`5d8a2c6`](https://github.com/LedgerHQ/ledger-live/commit/5d8a2c6e6054e93e5de7e6afe63f0fe00bf7b55d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail assets are clickable and open the Asset Detail page of the asset

- [#23993](https://github.com/LedgerHQ/ledger-live/pull/23993) [`27dff22`](https://github.com/LedgerHQ/ledger-live/commit/27dff225cdbc54cbfc8ed9c7637de0fd56d04505) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add a test id to the coin control strategy select

- [#23994](https://github.com/LedgerHQ/ledger-live/pull/23994) [`01b4e55`](https://github.com/LedgerHQ/ledger-live/commit/01b4e55ec30e549a25f29d76408ebcc1096e9d72) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add a test id to the onboarding tutorial Back button

- [#24173](https://github.com/LedgerHQ/ledger-live/pull/24173) [`f0af054`](https://github.com/LedgerHQ/ledger-live/commit/f0af054a383ca1b0c5b7daffd9a2507abc7478a1) Thanks [@ysitbon](https://github.com/ysitbon)! - Plug the account data recorder in from the DevTools screen instead of at boot, so the store and the sources no longer import `@devtools/bindings`

- [#24040](https://github.com/LedgerHQ/ledger-live/pull/24040) [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3) Thanks [@ysitbon](https://github.com/ysitbon)! - `AccountSettings` moves to the web platform entry `@features/flow-account-detail-settings/web` and `AccountSettingsSheet` to the native platform entry `@features/flow-account-detail-settings/native`; `AccountSettingsDialog` becomes internal. The universal entry is one unconditioned `src/index.ts` holding the menu, advanced logs and remove contents and `buildAdvancedLogs`, and imports carry no platform suffix.

- [#23953](https://github.com/LedgerHQ/ledger-live/pull/23953) [`cd14395`](https://github.com/LedgerHQ/ledger-live/commit/cd1439596d45fd4f66a4c778c9a678644078bbca) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - add the balance type step to the new send flow on mobile and reuse the shared balance type copy for Aleo

- [#24036](https://github.com/LedgerHQ/ledger-live/pull/24036) [`ebe7149`](https://github.com/LedgerHQ/ledger-live/commit/ebe71498f5f6f54cd455df0038f4d2119524b758) Thanks [@ysitbon](https://github.com/ysitbon)! - List the desktop api services once with `defineApiServices`, which builds their reducers, middlewares and thunk `extraArgument`

- [#24024](https://github.com/LedgerHQ/ledger-live/pull/24024) [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137) Thanks [@qperrot](https://github.com/qperrot)! - Remove Blast and Blast Sepolia, whose chain shut down

- [#23862](https://github.com/LedgerHQ/ledger-live/pull/23862) [`e6d5e3c`](https://github.com/LedgerHQ/ledger-live/commit/e6d5e3c668cabd575edfd44d7dfe47bf7f37e84e) Thanks [@amaslakov](https://github.com/amaslakov)! - List every active Tezos baker instead of a hardcoded whitelist, preselect Ledger by Kiln only when it is listed, and only list bakers that accept staking in the stake flow

- [#24147](https://github.com/LedgerHQ/ledger-live/pull/24147) [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump `@ledgerhq/dmk-ledger-wallet` to 0.8.0 and `@ledgerhq/device-signer-kit-solana` to 1.15.0, and keep the backup and show the out-of-memory screen when the OS update restore ends with an out-of-memory status

- [#23972](https://github.com/LedgerHQ/ledger-live/pull/23972) [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show desktop aggregated assets, drop the lwdWallet40 param, and align desktop e2e

- [#24068](https://github.com/LedgerHQ/ledger-live/pull/24068) [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show desktop asset discoverability without a feature flag

- [#24031](https://github.com/LedgerHQ/ledger-live/pull/24031) [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsAddContactContent` of `@features/flow-contacts-add-contact` has one props contract on both platforms: `ContactsAddContactContentProps` gains the native-only `autoFocus`, and `ContactsAddContactContentNativeProps` is gone. The mobile content renders `ContactNameDisclaimer`. `ContactsAddContactDialog` moves to the `./web` entry, and `ContactsAddContactFooter` with `ContactsAddContactFooterProps` to the `./native` entry. The `.` entry has no `react-native` condition.

- [#24029](https://github.com/LedgerHQ/ledger-live/pull/24029) [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts-list` exports `ContactsListView` from `./web` and `./native`, each with its own props, and `ContactsAddContactHeaderButton` from `./native`. The `.` entry has no `react-native` condition and exports the list logic plus the universal `ContactsCompactList`, which now calls `onSelectContact` and takes an optional `testID`. `ContactsCompactRow` and `ContactsSearchNoResults` are no longer exported, and `@features/flow-contacts` stops re-exporting `ContactsAddContactHeaderButton`.

- [#24067](https://github.com/LedgerHQ/ledger-live/pull/24067) [`df941ac`](https://github.com/LedgerHQ/ledger-live/commit/df941acce2848e62f2a44f8d27cddf0ff28abe2b) Thanks [@dilaouid](https://github.com/dilaouid)! - testnet accounts have no countervalue, so the amount step only offers the crypto input (no fiat toggle or fiat equivalent) and amounts are always validated

- [#24100](https://github.com/LedgerHQ/ledger-live/pull/24100) [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show the desktop asset section and drop the lwdWallet40 assetSection param

- [#24169](https://github.com/LedgerHQ/ledger-live/pull/24169) [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account balance histories slice, add a Balance history page to the DevTools Accounts section and serve the balanceHistory kind for mock accounts

- [#24071](https://github.com/LedgerHQ/ledger-live/pull/24071) [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account operations slice and add an Operations page to the DevTools Accounts section

- [#23787](https://github.com/LedgerHQ/ledger-live/pull/23787) [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a `mock-accounts` devtool: `mock:2:…` descriptors served by a lazy-loaded MockSource, with their balances and paginated operations

- [#23587](https://github.com/LedgerHQ/ledger-live/pull/23587) [`afbe91f`](https://github.com/LedgerHQ/ledger-live/commit/afbe91fc14b69bc52b86bd2984e5e2d80e80a6db) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Open the DevTools panel in its own window from a top-bar button in developer mode

- [#24113](https://github.com/LedgerHQ/ledger-live/pull/24113) [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88) Thanks [@dilaouid](https://github.com/dilaouid)! - Add the coin module account data source, reading the balance of an account from its coin module, ranked before the full sync source

- [#24007](https://github.com/LedgerHQ/ledger-live/pull/24007) [`bda0e29`](https://github.com/LedgerHQ/ledger-live/commit/bda0e297ae889fd821721a8dcf0147d320373571) Thanks [@Justkant](https://github.com/Justkant)! - Log manifest domain check violations, rejected `goToURL` fallbacks and rejected `loadURL` calls to the exported logs, once per distinct violation. Add `resolveInitialURL`, which returns the initial URL along with the `goToURL` it rejected

- [#23351](https://github.com/LedgerHQ/ledger-live/pull/23351) [`80325b3`](https://github.com/LedgerHQ/ledger-live/commit/80325b3fe630a0405a8618dfe498ae480f3224e3) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - feat(perps): add the custom.perps.migrateAccount wallet API method, which hands a legacy Perps user the Hyperliquid account at their legacy address, adding it through the standard add account flow when the wallet has none

- [#24013](https://github.com/LedgerHQ/ledger-live/pull/24013) [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the ledgerlive://predictions deep link, which opens the Predictions live app with the link's query params. On mobile, https universal links (ledger.go.link) now go through the same deep link handling as ledgerlive:// links

- [#24179](https://github.com/LedgerHQ/ledger-live/pull/24179) [`52755c2`](https://github.com/LedgerHQ/ledger-live/commit/52755c2351e960dcc200da3885817ca0e6e9c8a2) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - updated styles for Aleo new send flow

- [#23772](https://github.com/LedgerHQ/ledger-live/pull/23772) [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(devtools): add the account-portfolio devtool to call the Portfolio service, with a balance history chart and paged history

- [#23806](https://github.com/LedgerHQ/ledger-live/pull/23806) [`b947ef4`](https://github.com/LedgerHQ/ledger-live/commit/b947ef485dc1351050f14610ba9bf7054717252a) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update coin modules dependencies (coin-module-framework 11, coin-evm, coin-hypercore, coin-stellar, coin-tezos, coin-xrp)

- [#22966](https://github.com/LedgerHQ/ledger-live/pull/22966) [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf) Thanks [@qperrot](https://github.com/qperrot)! - Remove deprecated Moonbeam and Moonriver blockchains and the `currencyMoonriver` feature flag

- [#23768](https://github.com/LedgerHQ/ledger-live/pull/23768) [`c5443a4`](https://github.com/LedgerHQ/ledger-live/commit/c5443a4862e77f1033922b517468a1bf81412add) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Move the Send flow's animated dialog height into @shared/ui-animated-height so other dialogs can reuse it

- [#24258](https://github.com/LedgerHQ/ledger-live/pull/24258) [`16ef2fa`](https://github.com/LedgerHQ/ledger-live/commit/16ef2fab932ca52098c9029467faf627076de0c8) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): keep transactions within the 4 instructions the Nano S app parses, by leaving out the compute-unit limit when it and the price don't both fit (a stake creation with its delegation, a token transfer creating the recipient account with a memo), instead of requiring blind signing

- [#23736](https://github.com/LedgerHQ/ledger-live/pull/23736) [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea) Thanks [@qperrot](https://github.com/qperrot)! - fix(coin-solana): read endpoints and tuning values from the coin config

  `rpcUrls` is now a required field of `SolanaCoinConfig` and `endpointByCurrencyId` resolves the
  endpoint of a currency from `rpcUrls[<currencyId>]` alone: the `API_SOLANA_PROXY` env and the
  web3.js `clusterApiUrl` fallbacks are removed, and a missing entry throws. live-common registers
  `config_currency_solana_devnet` and `config_currency_solana_testnet` next to
  `config_currency_solana`, each carrying its own endpoint, and the legacy coin config resolves the
  configuration of the requested currency instead of always reading the mainnet one.

  The legacy validators list is read from `validatorsUrl` of the requested currency, the field the
  Alpaca `getValidators` already reads: `config_currency_solana` defaults to the production Earn API
  list (`/v0/network/solana/validator-details`) and `config_currency_solana_testnet` to the
  `validators-solana` testnet list. `solana_devnet` still derives its validators from the RPC vote
  accounts. A missing `validatorsUrl` on mainnet or testnet throws.

  The validator APY is read from `staking.validatorsSummaryUrl` (default in `config_currency_solana`:
  the production Figment summary on the Earn API) in both the legacy and the Alpaca paths, at call
  time instead of once at module load. A currency without it lists its validators without APY, so
  `solana_testnet` no longer fetches the mainnet APY through the Alpaca API.

  The tuning values are read from the coin config at call time, each falling back to one exported
  module default in `constants`: `broadcast.timeoutMs` (`DEFAULT_BROADCAST_TIMEOUT_MS`, 100000),
  `node.retries` / `node.retryDelayMs` (`DEFAULT_NODE_RETRIES` 3, `DEFAULT_NODE_RETRY_DELAY_MS` 500),
  `node.maxTxQuery` / `node.batchSize` (100 / 100), `fees.computeUnitMargin` (0.1),
  `fees.defaultTxFee` (5000, also replacing the `?? 5000` copies in `craftTransaction`),
  `fees.blockhashRetries` / `fees.blockhashRetryDelayMs` (5 / 5000), `staking.ledgerValidators`
  (`DEFAULT_LEDGER_VALIDATORS`) and `validators.cacheTtlMs` (`DEFAULT_VALIDATORS_CACHE_TTL_MS`,
  900000). The ky HTTP retry on status codes stays a constant.

  The module keeps no configuration state: `config.ts` holds types only and every reader resolves
  `config_currency_<id>` through a `SolanaContext` at call time. live-common builds it with
  `buildContext` for the message signer and the validators hook.

  Breaking: the `API_SOLANA_PROXY`, `SOLANA_VALIDATORS_APP_BASE_URL`,
  `SOLANA_TESTNET_VALIDATORS_APP_BASE_URL`, `SOLANA_VALIDATORS_SUMMARY_BASE_URL` and
  `SOLANA_TX_CONFIRMATION_TIMEOUT` env definitions are removed; override `rpcUrls.<id>`, `validatorsUrl` and `staking.validatorsSummaryUrl` in
  `config_currency_<id>` instead. The legacy `getValidators` of `network/validator-app` now takes
  `(validatorsUrl, validatorsSummaryUrl?)` instead of a cluster, and the Alpaca `getValidators` takes
  the summary URL as its second argument. `craftTransaction`, `estimateFees`, `estimateTxFee`,
  `unstakeReserve`, `computeUnstakeReserve`, `getBalance` and `listOperations` take the
  `SolanaCoinConfig` as their second argument, `buildVersionedTransaction` as its fourth, and the
  `network/chain/web3` instruction builders take the resolved `computeUnitMargin`.
  `getChainAPI` accepts `confirmationTimeoutMs`, `retries` and `retryDelayMs`; build its config with
  `chainConfigFrom(config, currencyId)`. `LEDGER_VALIDATOR_DEFAULT`, `LEDGER_VALIDATOR_LIST` and
  `LEDGER_VALIDATORS_VOTE_ACCOUNTS` are removed: use `ledgerValidatorsOf(config)` /
  `defaultLedgerValidatorOf(config)`; `LEDGER_VALIDATOR_BY_FIGMENT` / `_BY_BITWISE` moved to
  `constants`. `ledgerFirstValidators` takes the Ledger list as its second argument. The `coinConfig` default export of `config` (`setCoinConfig` / `getCoinConfig`) is removed:
  `getSolanaValidators(context, currencyId)` and `fetchValidators(config, currencyId)` take the
  config explicitly, and `signMessage(signerContext, contextOf)` resolves the account's currency
  context when signing.

- [#24022](https://github.com/LedgerHQ/ledger-live/pull/24022) [`8b9464a`](https://github.com/LedgerHQ/ledger-live/commit/8b9464a1f6d4e873e6ecbaf606d48040bcb86612) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a ledgerlive://contacts deeplink that opens Contacts when lwdContacts is enabled

- [#24080](https://github.com/LedgerHQ/ledger-live/pull/24080) [`08aafc3`](https://github.com/LedgerHQ/ledger-live/commit/08aafc35e7abe1948b34f149d946d1114d6a39a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade rspack to 2.3.0, rsbuild to 2.3.0 and rslib to 1.0.5

### Patch Changes

- Updated dependencies [[`5be64be`](https://github.com/LedgerHQ/ledger-live/commit/5be64be2b44e1ad7358a2b6db2ab56108ef73fd0), [`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e), [`edb6f42`](https://github.com/LedgerHQ/ledger-live/commit/edb6f42309bda273de7d1c058698c4b0f8c1df86), [`6a2b43c`](https://github.com/LedgerHQ/ledger-live/commit/6a2b43c493ccdb6ecb3f928520fe94d5e93168d1), [`c1c388f`](https://github.com/LedgerHQ/ledger-live/commit/c1c388f850e9d045f87acb13b9af8fc71e546b45), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6), [`08324bd`](https://github.com/LedgerHQ/ledger-live/commit/08324bd138b45b83dc0b763cddc284411a4e9577), [`3775d3f`](https://github.com/LedgerHQ/ledger-live/commit/3775d3fc1b6eba54ddaccc41f6cd9d935a818782), [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3), [`cd14395`](https://github.com/LedgerHQ/ledger-live/commit/cd1439596d45fd4f66a4c778c9a678644078bbca), [`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`e6d5e3c`](https://github.com/LedgerHQ/ledger-live/commit/e6d5e3c668cabd575edfd44d7dfe47bf7f37e84e), [`8854aff`](https://github.com/LedgerHQ/ledger-live/commit/8854aff9cace72ad17c6d9fd7ee98a4dcd65ecb1), [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c), [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c), [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11), [`9c2d544`](https://github.com/LedgerHQ/ledger-live/commit/9c2d544e7dbf8bd06d6abff29361f2ccdb7c61e1), [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca), [`0c9ce30`](https://github.com/LedgerHQ/ledger-live/commit/0c9ce30960837b6cf52f5df9be2999a5c7377abf), [`55dc039`](https://github.com/LedgerHQ/ledger-live/commit/55dc0396b8bea844c6b745dc54f8b5b7a01c0ecd), [`d7778b9`](https://github.com/LedgerHQ/ledger-live/commit/d7778b9a6fcaae428e8a4e30e0bcdab13e6b2c1d), [`1dee328`](https://github.com/LedgerHQ/ledger-live/commit/1dee328bd842dce945aff197ecf14d665b453bfd), [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6), [`df941ac`](https://github.com/LedgerHQ/ledger-live/commit/df941acce2848e62f2a44f8d27cddf0ff28abe2b), [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d), [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51), [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb), [`97be95e`](https://github.com/LedgerHQ/ledger-live/commit/97be95ecba1a1989b8d5ccfc5c4bdf96cc60e767), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820), [`fdb0bdc`](https://github.com/LedgerHQ/ledger-live/commit/fdb0bdc25a803ba7907959d4f390e70b229423e2), [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88), [`2b8aa58`](https://github.com/LedgerHQ/ledger-live/commit/2b8aa5862ed01665cefc11b62ce80d314c5771ba), [`bda0e29`](https://github.com/LedgerHQ/ledger-live/commit/bda0e297ae889fd821721a8dcf0147d320373571), [`c8c49b0`](https://github.com/LedgerHQ/ledger-live/commit/c8c49b07639f2f855e8acb5af7d3def3c1a69e13), [`80325b3`](https://github.com/LedgerHQ/ledger-live/commit/80325b3fe630a0405a8618dfe498ae480f3224e3), [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c), [`4397830`](https://github.com/LedgerHQ/ledger-live/commit/43978303a19c12b516cf9caf30eee84c49e8b478), [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4), [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de), [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9), [`b947ef4`](https://github.com/LedgerHQ/ledger-live/commit/b947ef485dc1351050f14610ba9bf7054717252a), [`54c706e`](https://github.com/LedgerHQ/ledger-live/commit/54c706ecb75b930267d7ba83a6e13ce7a99cbab7), [`e6382fe`](https://github.com/LedgerHQ/ledger-live/commit/e6382fec7ac8b74c432990ecfe9a49224267bb77), [`604337a`](https://github.com/LedgerHQ/ledger-live/commit/604337ae838d77457b41bf42ad075a3016edf80d), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`c5443a4`](https://github.com/LedgerHQ/ledger-live/commit/c5443a4862e77f1033922b517468a1bf81412add), [`496a4ef`](https://github.com/LedgerHQ/ledger-live/commit/496a4ef8f04d08b4df63f5b8632a6b4e73a184cb), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea), [`dbe42b3`](https://github.com/LedgerHQ/ledger-live/commit/dbe42b3c907c59d822419c8444ce1074d1863407), [`c50f3fa`](https://github.com/LedgerHQ/ledger-live/commit/c50f3fac1c822d61332dbb512b21cdda6bb57210)]:
  - @features/flow-account-detail-notices@0.3.0
  - @domain/entity-account-operation@0.1.0
  - @shared/auth@0.8.0
  - @ledgerhq/live-common@38.6.0
  - @features/platform-assets-table@0.2.0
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
  - @shared/ui-animated-height@0.2.0
  - @shared/env@0.12.0
  - @ledgerhq/asset-detail@0.12.3
  - @ledgerhq/live-dmk-desktop@0.26.1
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
  - @ledgerhq/asset-aggregation@0.18.3
  - @ledgerhq/coin-bitcoin@1.1.1
  - @ledgerhq/coin-cardano@2.1.1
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
  - @ledgerhq/coin-stacks@0.35.1
  - @ledgerhq/coin-zcash@1.1.1
  - @ledgerhq/live-signer-evm@0.24.4
  - @ledgerhq/transaction-observability@0.6.1
  - @ledgerhq/live-signer-tron@0.2.4
  - @features/flow-analytics-consent@0.2.12
  - @domain/entity-account-alias@0.1.3
  - @domain/entity-account-name@0.3.1
  - @domain/entity-starred-account@0.0.4
  - @features/platform-env@0.4.4
  - @features/flow-pay-card-auth@0.11.1
  - @features/flow-pay-card-transactions@0.7.1
  - @features/flow-pay-card-widget@0.6.2
  - @features/flow-fear-and-greed@0.5.1
  - @features/flow-app-availability@0.3.1
  - @ledgerhq/wallet-btc@1.1.0
  - @features/platform-content-ab-tests@0.2.3

## 4.27.0-next.1

### Minor Changes

- [#24258](https://github.com/LedgerHQ/ledger-live/pull/24258) [`16ef2fa`](https://github.com/LedgerHQ/ledger-live/commit/16ef2fab932ca52098c9029467faf627076de0c8) Thanks [@henri-ly](https://github.com/henri-ly)! - fix(coin-solana): keep transactions within the 4 instructions the Nano S app parses, by leaving out the compute-unit limit when it and the price don't both fit (a stake creation with its delegation, a token transfer creating the recipient account with a memo), instead of requiring blind signing

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-common@38.6.0-next.1
  - @ledgerhq/asset-detail@0.12.3-next.1
  - @ledgerhq/live-dmk-desktop@0.26.1-next.1
  - @ledgerhq/live-send@0.1.6-next.1

## 4.27.0-next.0

### Minor Changes

- [#23982](https://github.com/LedgerHQ/ledger-live/pull/23982) [`5be64be`](https://github.com/LedgerHQ/ledger-live/commit/5be64be2b44e1ad7358a2b6db2ab56108ef73fd0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail on LWD shows the account notices (currency migration, deprecation and custom banners, Robinhood disclaimer, Perps) and the family blocks (pending transfer proposals, sub header, balance summary footer, body header) in the custom place. The notices package now maps the remote currency config into notice signals (`toCurrencyStatusSignal`, `toCustomBannerSignal`).

- [#23894](https://github.com/LedgerHQ/ledger-live/pull/23894) [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` replaces `authApiExtra` with `createAuthMiddleware`: the auth provider is held by a store middleware instead of the thunk `extraArgument`, and `getAuthProvider(dispatch)` reads it.

- [#24119](https://github.com/LedgerHQ/ledger-live/pull/24119) [`6a2b43c`](https://github.com/LedgerHQ/ledger-live/commit/6a2b43c493ccdb6ecb3f928520fe94d5e93168d1) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Move the desktop assets table into @features/platform-assets-table, shared by Portfolio, Crypto addresses and Account Detail

- [#24166](https://github.com/LedgerHQ/ledger-live/pull/24166) [`7cb4286`](https://github.com/LedgerHQ/ledger-live/commit/7cb4286473bb5f755a833f874498ed63e71d502f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the address type of an account (Native segwit, Taproot...) as a tag in the account hero, the Asset Detail addresses and the Crypto Addresses table

- [#24084](https://github.com/LedgerHQ/ledger-live/pull/24084) [`b279fa5`](https://github.com/LedgerHQ/ledger-live/commit/b279fa5852e1781d533489961bb92a5ce56d1ac1) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana stakes with the shared Lumen delegation component

- [#24083](https://github.com/LedgerHQ/ledger-live/pull/24083) [`00e6b35`](https://github.com/LedgerHQ/ledger-live/commit/00e6b35f033ff81ce92365d56b630d3302b49a9c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Tron votes with the shared Lumen delegation component

- [#24082](https://github.com/LedgerHQ/ledger-live/pull/24082) [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the shared delegation section of Account Detail (Lumen table on LWD, list with a bottom sheet on LWM) and the family slot that lets a family use it

- [#24106](https://github.com/LedgerHQ/ledger-live/pull/24106) [`6a57877`](https://github.com/LedgerHQ/ledger-live/commit/6a5787794620a64fc8a1e92edf1325fbbae92046) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail offers a "+ Add" action in the Assets section for Algorand, Stellar and Hedera (Algorand and Stellar on mobile)

- [#24108](https://github.com/LedgerHQ/ledger-live/pull/24108) [`6c4c4bf`](https://github.com/LedgerHQ/ledger-live/commit/6c4c4bf2e840cfff30c8c913082c64b0a668177e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the Solana and Tron balances as Lumen cards with the shared balance summary component

- [#24122](https://github.com/LedgerHQ/ledger-live/pull/24122) [`7cd4567`](https://github.com/LedgerHQ/ledger-live/commit/7cd4567eb848e6fda0e80ea4df177528caa017d7) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail notice banners show their full description instead of cutting it after 5 lines.

- [#24172](https://github.com/LedgerHQ/ledger-live/pull/24172) [`5d8a2c6`](https://github.com/LedgerHQ/ledger-live/commit/5d8a2c6e6054e93e5de7e6afe63f0fe00bf7b55d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail assets are clickable and open the Asset Detail page of the asset

- [#23993](https://github.com/LedgerHQ/ledger-live/pull/23993) [`27dff22`](https://github.com/LedgerHQ/ledger-live/commit/27dff225cdbc54cbfc8ed9c7637de0fd56d04505) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add a test id to the coin control strategy select

- [#23994](https://github.com/LedgerHQ/ledger-live/pull/23994) [`01b4e55`](https://github.com/LedgerHQ/ledger-live/commit/01b4e55ec30e549a25f29d76408ebcc1096e9d72) Thanks [@VicAlbr](https://github.com/VicAlbr)! - Add a test id to the onboarding tutorial Back button

- [#24173](https://github.com/LedgerHQ/ledger-live/pull/24173) [`f0af054`](https://github.com/LedgerHQ/ledger-live/commit/f0af054a383ca1b0c5b7daffd9a2507abc7478a1) Thanks [@ysitbon](https://github.com/ysitbon)! - Plug the account data recorder in from the DevTools screen instead of at boot, so the store and the sources no longer import `@devtools/bindings`

- [#24040](https://github.com/LedgerHQ/ledger-live/pull/24040) [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3) Thanks [@ysitbon](https://github.com/ysitbon)! - `AccountSettings` moves to the web platform entry `@features/flow-account-detail-settings/web` and `AccountSettingsSheet` to the native platform entry `@features/flow-account-detail-settings/native`; `AccountSettingsDialog` becomes internal. The universal entry is one unconditioned `src/index.ts` holding the menu, advanced logs and remove contents and `buildAdvancedLogs`, and imports carry no platform suffix.

- [#23953](https://github.com/LedgerHQ/ledger-live/pull/23953) [`cd14395`](https://github.com/LedgerHQ/ledger-live/commit/cd1439596d45fd4f66a4c778c9a678644078bbca) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - add the balance type step to the new send flow on mobile and reuse the shared balance type copy for Aleo

- [#24036](https://github.com/LedgerHQ/ledger-live/pull/24036) [`ebe7149`](https://github.com/LedgerHQ/ledger-live/commit/ebe71498f5f6f54cd455df0038f4d2119524b758) Thanks [@ysitbon](https://github.com/ysitbon)! - List the desktop api services once with `defineApiServices`, which builds their reducers, middlewares and thunk `extraArgument`

- [#24024](https://github.com/LedgerHQ/ledger-live/pull/24024) [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137) Thanks [@qperrot](https://github.com/qperrot)! - Remove Blast and Blast Sepolia, whose chain shut down

- [#23862](https://github.com/LedgerHQ/ledger-live/pull/23862) [`e6d5e3c`](https://github.com/LedgerHQ/ledger-live/commit/e6d5e3c668cabd575edfd44d7dfe47bf7f37e84e) Thanks [@amaslakov](https://github.com/amaslakov)! - List every active Tezos baker instead of a hardcoded whitelist, preselect Ledger by Kiln only when it is listed, and only list bakers that accept staking in the stake flow

- [#24147](https://github.com/LedgerHQ/ledger-live/pull/24147) [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump `@ledgerhq/dmk-ledger-wallet` to 0.8.0 and `@ledgerhq/device-signer-kit-solana` to 1.15.0, and keep the backup and show the out-of-memory screen when the OS update restore ends with an out-of-memory status

- [#23972](https://github.com/LedgerHQ/ledger-live/pull/23972) [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show desktop aggregated assets, drop the lwdWallet40 param, and align desktop e2e

- [#24068](https://github.com/LedgerHQ/ledger-live/pull/24068) [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Show desktop asset discoverability without a feature flag

- [#24031](https://github.com/LedgerHQ/ledger-live/pull/24031) [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca) Thanks [@ysitbon](https://github.com/ysitbon)! - `ContactsAddContactContent` of `@features/flow-contacts-add-contact` has one props contract on both platforms: `ContactsAddContactContentProps` gains the native-only `autoFocus`, and `ContactsAddContactContentNativeProps` is gone. The mobile content renders `ContactNameDisclaimer`. `ContactsAddContactDialog` moves to the `./web` entry, and `ContactsAddContactFooter` with `ContactsAddContactFooterProps` to the `./native` entry. The `.` entry has no `react-native` condition.

- [#24029](https://github.com/LedgerHQ/ledger-live/pull/24029) [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6) Thanks [@ysitbon](https://github.com/ysitbon)! - `@features/flow-contacts-list` exports `ContactsListView` from `./web` and `./native`, each with its own props, and `ContactsAddContactHeaderButton` from `./native`. The `.` entry has no `react-native` condition and exports the list logic plus the universal `ContactsCompactList`, which now calls `onSelectContact` and takes an optional `testID`. `ContactsCompactRow` and `ContactsSearchNoResults` are no longer exported, and `@features/flow-contacts` stops re-exporting `ContactsAddContactHeaderButton`.

- [#24067](https://github.com/LedgerHQ/ledger-live/pull/24067) [`df941ac`](https://github.com/LedgerHQ/ledger-live/commit/df941acce2848e62f2a44f8d27cddf0ff28abe2b) Thanks [@dilaouid](https://github.com/dilaouid)! - testnet accounts have no countervalue, so the amount step only offers the crypto input (no fiat toggle or fiat equivalent) and amounts are always validated

- [#24100](https://github.com/LedgerHQ/ledger-live/pull/24100) [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show the desktop asset section and drop the lwdWallet40 assetSection param

- [#24169](https://github.com/LedgerHQ/ledger-live/pull/24169) [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account balance histories slice, add a Balance history page to the DevTools Accounts section and serve the balanceHistory kind for mock accounts

- [#24071](https://github.com/LedgerHQ/ledger-live/pull/24071) [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account operations slice and add an Operations page to the DevTools Accounts section

- [#23787](https://github.com/LedgerHQ/ledger-live/pull/23787) [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a `mock-accounts` devtool: `mock:2:…` descriptors served by a lazy-loaded MockSource, with their balances and paginated operations

- [#23587](https://github.com/LedgerHQ/ledger-live/pull/23587) [`afbe91f`](https://github.com/LedgerHQ/ledger-live/commit/afbe91fc14b69bc52b86bd2984e5e2d80e80a6db) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Open the DevTools panel in its own window from a top-bar button in developer mode

- [#24113](https://github.com/LedgerHQ/ledger-live/pull/24113) [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88) Thanks [@dilaouid](https://github.com/dilaouid)! - Add the coin module account data source, reading the balance of an account from its coin module, ranked before the full sync source

- [#24007](https://github.com/LedgerHQ/ledger-live/pull/24007) [`bda0e29`](https://github.com/LedgerHQ/ledger-live/commit/bda0e297ae889fd821721a8dcf0147d320373571) Thanks [@Justkant](https://github.com/Justkant)! - Log manifest domain check violations, rejected `goToURL` fallbacks and rejected `loadURL` calls to the exported logs, once per distinct violation. Add `resolveInitialURL`, which returns the initial URL along with the `goToURL` it rejected

- [#23351](https://github.com/LedgerHQ/ledger-live/pull/23351) [`80325b3`](https://github.com/LedgerHQ/ledger-live/commit/80325b3fe630a0405a8618dfe498ae480f3224e3) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - feat(perps): add the custom.perps.migrateAccount wallet API method, which hands a legacy Perps user the Hyperliquid account at their legacy address, adding it through the standard add account flow when the wallet has none

- [#24013](https://github.com/LedgerHQ/ledger-live/pull/24013) [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the ledgerlive://predictions deep link, which opens the Predictions live app with the link's query params. On mobile, https universal links (ledger.go.link) now go through the same deep link handling as ledgerlive:// links

- [#24179](https://github.com/LedgerHQ/ledger-live/pull/24179) [`52755c2`](https://github.com/LedgerHQ/ledger-live/commit/52755c2351e960dcc200da3885817ca0e6e9c8a2) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - updated styles for Aleo new send flow

- [#23772](https://github.com/LedgerHQ/ledger-live/pull/23772) [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(devtools): add the account-portfolio devtool to call the Portfolio service, with a balance history chart and paged history

- [#23806](https://github.com/LedgerHQ/ledger-live/pull/23806) [`b947ef4`](https://github.com/LedgerHQ/ledger-live/commit/b947ef485dc1351050f14610ba9bf7054717252a) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update coin modules dependencies (coin-module-framework 11, coin-evm, coin-hypercore, coin-stellar, coin-tezos, coin-xrp)

- [#22966](https://github.com/LedgerHQ/ledger-live/pull/22966) [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf) Thanks [@qperrot](https://github.com/qperrot)! - Remove deprecated Moonbeam and Moonriver blockchains and the `currencyMoonriver` feature flag

- [#23768](https://github.com/LedgerHQ/ledger-live/pull/23768) [`c5443a4`](https://github.com/LedgerHQ/ledger-live/commit/c5443a4862e77f1033922b517468a1bf81412add) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Move the Send flow's animated dialog height into @shared/ui-animated-height so other dialogs can reuse it

- [#23736](https://github.com/LedgerHQ/ledger-live/pull/23736) [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea) Thanks [@qperrot](https://github.com/qperrot)! - fix(coin-solana): read endpoints and tuning values from the coin config

  `rpcUrls` is now a required field of `SolanaCoinConfig` and `endpointByCurrencyId` resolves the
  endpoint of a currency from `rpcUrls[<currencyId>]` alone: the `API_SOLANA_PROXY` env and the
  web3.js `clusterApiUrl` fallbacks are removed, and a missing entry throws. live-common registers
  `config_currency_solana_devnet` and `config_currency_solana_testnet` next to
  `config_currency_solana`, each carrying its own endpoint, and the legacy coin config resolves the
  configuration of the requested currency instead of always reading the mainnet one.

  The legacy validators list is read from `validatorsUrl` of the requested currency, the field the
  Alpaca `getValidators` already reads: `config_currency_solana` defaults to the production Earn API
  list (`/v0/network/solana/validator-details`) and `config_currency_solana_testnet` to the
  `validators-solana` testnet list. `solana_devnet` still derives its validators from the RPC vote
  accounts. A missing `validatorsUrl` on mainnet or testnet throws.

  The validator APY is read from `staking.validatorsSummaryUrl` (default in `config_currency_solana`:
  the production Figment summary on the Earn API) in both the legacy and the Alpaca paths, at call
  time instead of once at module load. A currency without it lists its validators without APY, so
  `solana_testnet` no longer fetches the mainnet APY through the Alpaca API.

  The tuning values are read from the coin config at call time, each falling back to one exported
  module default in `constants`: `broadcast.timeoutMs` (`DEFAULT_BROADCAST_TIMEOUT_MS`, 100000),
  `node.retries` / `node.retryDelayMs` (`DEFAULT_NODE_RETRIES` 3, `DEFAULT_NODE_RETRY_DELAY_MS` 500),
  `node.maxTxQuery` / `node.batchSize` (100 / 100), `fees.computeUnitMargin` (0.1),
  `fees.defaultTxFee` (5000, also replacing the `?? 5000` copies in `craftTransaction`),
  `fees.blockhashRetries` / `fees.blockhashRetryDelayMs` (5 / 5000), `staking.ledgerValidators`
  (`DEFAULT_LEDGER_VALIDATORS`) and `validators.cacheTtlMs` (`DEFAULT_VALIDATORS_CACHE_TTL_MS`,
  900000). The ky HTTP retry on status codes stays a constant.

  The module keeps no configuration state: `config.ts` holds types only and every reader resolves
  `config_currency_<id>` through a `SolanaContext` at call time. live-common builds it with
  `buildContext` for the message signer and the validators hook.

  Breaking: the `API_SOLANA_PROXY`, `SOLANA_VALIDATORS_APP_BASE_URL`,
  `SOLANA_TESTNET_VALIDATORS_APP_BASE_URL`, `SOLANA_VALIDATORS_SUMMARY_BASE_URL` and
  `SOLANA_TX_CONFIRMATION_TIMEOUT` env definitions are removed; override `rpcUrls.<id>`, `validatorsUrl` and `staking.validatorsSummaryUrl` in
  `config_currency_<id>` instead. The legacy `getValidators` of `network/validator-app` now takes
  `(validatorsUrl, validatorsSummaryUrl?)` instead of a cluster, and the Alpaca `getValidators` takes
  the summary URL as its second argument. `craftTransaction`, `estimateFees`, `estimateTxFee`,
  `unstakeReserve`, `computeUnstakeReserve`, `getBalance` and `listOperations` take the
  `SolanaCoinConfig` as their second argument, `buildVersionedTransaction` as its fourth, and the
  `network/chain/web3` instruction builders take the resolved `computeUnitMargin`.
  `getChainAPI` accepts `confirmationTimeoutMs`, `retries` and `retryDelayMs`; build its config with
  `chainConfigFrom(config, currencyId)`. `LEDGER_VALIDATOR_DEFAULT`, `LEDGER_VALIDATOR_LIST` and
  `LEDGER_VALIDATORS_VOTE_ACCOUNTS` are removed: use `ledgerValidatorsOf(config)` /
  `defaultLedgerValidatorOf(config)`; `LEDGER_VALIDATOR_BY_FIGMENT` / `_BY_BITWISE` moved to
  `constants`. `ledgerFirstValidators` takes the Ledger list as its second argument. The `coinConfig` default export of `config` (`setCoinConfig` / `getCoinConfig`) is removed:
  `getSolanaValidators(context, currencyId)` and `fetchValidators(config, currencyId)` take the
  config explicitly, and `signMessage(signerContext, contextOf)` resolves the account's currency
  context when signing.

- [#24022](https://github.com/LedgerHQ/ledger-live/pull/24022) [`8b9464a`](https://github.com/LedgerHQ/ledger-live/commit/8b9464a1f6d4e873e6ecbaf606d48040bcb86612) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a ledgerlive://contacts deeplink that opens Contacts when lwdContacts is enabled

- [#24080](https://github.com/LedgerHQ/ledger-live/pull/24080) [`08aafc3`](https://github.com/LedgerHQ/ledger-live/commit/08aafc35e7abe1948b34f149d946d1114d6a39a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade rspack to 2.3.0, rsbuild to 2.3.0 and rslib to 1.0.5

### Patch Changes

- Updated dependencies [[`5be64be`](https://github.com/LedgerHQ/ledger-live/commit/5be64be2b44e1ad7358a2b6db2ab56108ef73fd0), [`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e), [`edb6f42`](https://github.com/LedgerHQ/ledger-live/commit/edb6f42309bda273de7d1c058698c4b0f8c1df86), [`6a2b43c`](https://github.com/LedgerHQ/ledger-live/commit/6a2b43c493ccdb6ecb3f928520fe94d5e93168d1), [`c1c388f`](https://github.com/LedgerHQ/ledger-live/commit/c1c388f850e9d045f87acb13b9af8fc71e546b45), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`a9aac86`](https://github.com/LedgerHQ/ledger-live/commit/a9aac86b79c371c0b98bd8f16c966dadb81e07d6), [`08324bd`](https://github.com/LedgerHQ/ledger-live/commit/08324bd138b45b83dc0b763cddc284411a4e9577), [`3775d3f`](https://github.com/LedgerHQ/ledger-live/commit/3775d3fc1b6eba54ddaccc41f6cd9d935a818782), [`d185364`](https://github.com/LedgerHQ/ledger-live/commit/d185364617d5f4d2f52d05cc2d137055227dc6d3), [`cd14395`](https://github.com/LedgerHQ/ledger-live/commit/cd1439596d45fd4f66a4c778c9a678644078bbca), [`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`e6d5e3c`](https://github.com/LedgerHQ/ledger-live/commit/e6d5e3c668cabd575edfd44d7dfe47bf7f37e84e), [`8854aff`](https://github.com/LedgerHQ/ledger-live/commit/8854aff9cace72ad17c6d9fd7ee98a4dcd65ecb1), [`a49773f`](https://github.com/LedgerHQ/ledger-live/commit/a49773f51027c607adac26d1133a36a37ada456c), [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c), [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11), [`9c2d544`](https://github.com/LedgerHQ/ledger-live/commit/9c2d544e7dbf8bd06d6abff29361f2ccdb7c61e1), [`ce12e26`](https://github.com/LedgerHQ/ledger-live/commit/ce12e264adcefe0248c3f806e628e967ad1ca9ca), [`0c9ce30`](https://github.com/LedgerHQ/ledger-live/commit/0c9ce30960837b6cf52f5df9be2999a5c7377abf), [`55dc039`](https://github.com/LedgerHQ/ledger-live/commit/55dc0396b8bea844c6b745dc54f8b5b7a01c0ecd), [`d7778b9`](https://github.com/LedgerHQ/ledger-live/commit/d7778b9a6fcaae428e8a4e30e0bcdab13e6b2c1d), [`1dee328`](https://github.com/LedgerHQ/ledger-live/commit/1dee328bd842dce945aff197ecf14d665b453bfd), [`4bb6da0`](https://github.com/LedgerHQ/ledger-live/commit/4bb6da0fa786d014149c544d414398786aae9fc6), [`df941ac`](https://github.com/LedgerHQ/ledger-live/commit/df941acce2848e62f2a44f8d27cddf0ff28abe2b), [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d), [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51), [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb), [`97be95e`](https://github.com/LedgerHQ/ledger-live/commit/97be95ecba1a1989b8d5ccfc5c4bdf96cc60e767), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820), [`fdb0bdc`](https://github.com/LedgerHQ/ledger-live/commit/fdb0bdc25a803ba7907959d4f390e70b229423e2), [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88), [`2b8aa58`](https://github.com/LedgerHQ/ledger-live/commit/2b8aa5862ed01665cefc11b62ce80d314c5771ba), [`bda0e29`](https://github.com/LedgerHQ/ledger-live/commit/bda0e297ae889fd821721a8dcf0147d320373571), [`c8c49b0`](https://github.com/LedgerHQ/ledger-live/commit/c8c49b07639f2f855e8acb5af7d3def3c1a69e13), [`80325b3`](https://github.com/LedgerHQ/ledger-live/commit/80325b3fe630a0405a8618dfe498ae480f3224e3), [`8aad423`](https://github.com/LedgerHQ/ledger-live/commit/8aad4236ec8f65d1d5026d54ae761ba51efe863c), [`4397830`](https://github.com/LedgerHQ/ledger-live/commit/43978303a19c12b516cf9caf30eee84c49e8b478), [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4), [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de), [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9), [`b947ef4`](https://github.com/LedgerHQ/ledger-live/commit/b947ef485dc1351050f14610ba9bf7054717252a), [`54c706e`](https://github.com/LedgerHQ/ledger-live/commit/54c706ecb75b930267d7ba83a6e13ce7a99cbab7), [`e6382fe`](https://github.com/LedgerHQ/ledger-live/commit/e6382fec7ac8b74c432990ecfe9a49224267bb77), [`604337a`](https://github.com/LedgerHQ/ledger-live/commit/604337ae838d77457b41bf42ad075a3016edf80d), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`c5443a4`](https://github.com/LedgerHQ/ledger-live/commit/c5443a4862e77f1033922b517468a1bf81412add), [`496a4ef`](https://github.com/LedgerHQ/ledger-live/commit/496a4ef8f04d08b4df63f5b8632a6b4e73a184cb), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea), [`dbe42b3`](https://github.com/LedgerHQ/ledger-live/commit/dbe42b3c907c59d822419c8444ce1074d1863407), [`c50f3fa`](https://github.com/LedgerHQ/ledger-live/commit/c50f3fac1c822d61332dbb512b21cdda6bb57210)]:
  - @features/flow-account-detail-notices@0.3.0-next.0
  - @domain/entity-account-operation@0.1.0-next.0
  - @shared/auth@0.8.0-next.0
  - @ledgerhq/live-common@38.6.0-next.0
  - @features/platform-assets-table@0.2.0-next.0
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
  - @shared/ui-animated-height@0.2.0-next.0
  - @shared/env@0.12.0-next.0
  - @ledgerhq/asset-detail@0.12.3-next.0
  - @ledgerhq/live-dmk-desktop@0.26.1-next.0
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
  - @ledgerhq/asset-aggregation@0.18.3-next.0
  - @ledgerhq/coin-bitcoin@1.1.1-next.0
  - @ledgerhq/coin-cardano@2.1.1-next.0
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
  - @ledgerhq/coin-stacks@0.35.1-next.0
  - @ledgerhq/coin-zcash@1.1.1-next.0
  - @ledgerhq/live-signer-evm@0.24.4-next.0
  - @ledgerhq/transaction-observability@0.6.1-next.0
  - @ledgerhq/live-signer-tron@0.2.4-next.0
  - @features/flow-analytics-consent@0.2.12-next.0
  - @domain/entity-account-alias@0.1.3-next.0
  - @domain/entity-account-name@0.3.1-next.0
  - @domain/entity-starred-account@0.0.4-next.0
  - @features/platform-env@0.4.4-next.0
  - @features/flow-pay-card-auth@0.11.1-next.0
  - @features/flow-pay-card-transactions@0.7.1-next.0
  - @features/flow-pay-card-widget@0.6.2-next.0
  - @features/flow-fear-and-greed@0.5.1-next.0
  - @features/flow-app-availability@0.3.1-next.0
  - @ledgerhq/wallet-btc@1.1.0
  - @features/platform-content-ab-tests@0.2.3-next.0

## 4.26.0

### Minor Changes

- [#23761](https://github.com/LedgerHQ/ledger-live/pull/23761) [`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWD Account Detail shows the account hero: the account balance (native and token sub-accounts countervalue) and the Receive · Send · Buy · Sell · Earn quick actions. The hero package exposes web views through a new `./web` entry, including an account-scoped asset picker dialog. On desktop, Sell is now hidden when the currency is not on the ramp, like Buy. Both apps now build the hero port with shared `useAvailableAssetsByAction` and `useAccountHeroStatus` hooks from the hero package.

- [#23811](https://github.com/LedgerHQ/ledger-live/pull/23811) [`7077a0a`](https://github.com/LedgerHQ/ledger-live/commit/7077a0ac3e17ba9922562ca286232bd7c475a4f4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWD Account Detail shows the swap console in the right panel, prefilled with the account. It is gated by the `accountDetail` flag (not the swap-console A/B test) and hidden when the currency is unsupported or no asset of the account can be swapped. `resolveSwapConsole` only needs the currency support and swap availability.

- [#22944](https://github.com/LedgerHQ/ledger-live/pull/22944) [`bb382a2`](https://github.com/LedgerHQ/ledger-live/commit/bb382a21a87e206d8e30487c8deb2f2de7cd89c1) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Close the perps sign dialogs when "Open My Ledger" is clicked from the firmware update, app update or outdated app screens. My Ledger opened behind the dialog, which stayed on top; device action error screens now pass `onOpenManager` so hosts the button cannot close themselves can close on navigation

- [#23863](https://github.com/LedgerHQ/ledger-live/pull/23863) [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf) Thanks [@LL782](https://github.com/LL782)! - The OFAC-sanctioned fiat list now has one owner, `@domain/entity-currency-fiat`, behind `isSanctionedFiatTicker(ticker)`. The package no longer exports `OFAC_FIAT_TICKERS`, and `@ledgerhq/live-common/currencies` no longer exports `OFAC_CURRENCIES`. Both apps and `@domain/api-currency-fiat` call the new function.

- [#23614](https://github.com/LedgerHQ/ledger-live/pull/23614) [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18) Thanks [@thesan](https://github.com/thesan)! - Add the App config devtool: it shows the default option of the build, then lists each app config switch with its options and their values, the option the session runs on and the one saved for the next. Selecting an option saves its id, and selecting the default removes it so the switch follows the default again; neither reloads. The Reload button (Restart on mobile) only appears while a saved option differs from the current one, and applies every saved change at once: a renderer reload on desktop, an app restart on mobile. A search bar and an All / Switched filter narrow the list. `resolveAppConfig` now returns `{ config, session }`: `session` is what it resolved the session from, which both stores pass to `createAppConfigMiddleware` with their reload. The middleware sets the new `appConfig` slice, saves the `selectAppConfigOption` and `resetAppConfigSwitch` actions to the storage and reloads on `reloadAppConfig`. `ConfigStorage` gains `remove`.

- [#23628](https://github.com/LedgerHQ/ledger-live/pull/23628) [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284) Thanks [@LucasWerey](https://github.com/LucasWerey)! - feat(asset-detail): A/B test the swap console and a swap quick action on the LWD asset page

  `lwdSwapConsoleAbtest` params `console` and `quickAction` toggle the swap right panel and a highlighted Swap CTA placed before Receive. Flag state and params are reported to Mixpanel as `lwdSwapConsoleAbtest`.

- [#23861](https://github.com/LedgerHQ/ledger-live/pull/23861) [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The hero package exposes `AccountEmptyState` (`./web` and `./native`): a Lumen `Spot` with the coins icon, "No activity yet" and a description of the funding actions available on the account (Receive, Swap, Buy), one full sentence per combination. Both apps get the English copy. The empty-state rule model is renamed `AccountEmptyStateModel`.

- [#23900](https://github.com/LedgerHQ/ledger-live/pull/23900) [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the shared empty state instead of the Assets and Transactions sections when the account has no activity (no operation or pending operation, on the account or its tokens), on LWD and LWM. The hero stays above it. On LWM, an account without funds now offers Transfer · Swap · Buy (Swap opens with the account as destination), and with Swap a lone active Buy or Sell is shown as its own tile instead of More.

- [#23742](https://github.com/LedgerHQ/ledger-live/pull/23742) [`ed45de0`](https://github.com/LedgerHQ/ledger-live/commit/ed45de0004d46f408dac35d2d7522d7697189288) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Bump `@ledgerhq/zcash-utils` to 2.8.0, built on the stable Zcash crates that set the NU7 mainnet activation height (3543405). A mainnet transaction whose target block is past that height is built under the NU7 branch id, with a 120-block default expiry.

- [#23583](https://github.com/LedgerHQ/ledger-live/pull/23583) [`54fd19d`](https://github.com/LedgerHQ/ledger-live/commit/54fd19d8fc32c8aa886afca9e750db5163ce20e6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Track the Zcash private balance activation funnel and whether Zcash accounts have their shielded balance enabled.

- [#23723](https://github.com/LedgerHQ/ledger-live/pull/23723) [`605f361`](https://github.com/LedgerHQ/ledger-live/commit/605f361c7af36373d28dd7c5020bcfd9fa1ee21c) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Add the Perps withdraw input screen on desktop (amount, Max, destination account and live SwapKit quote), with shared Perps components, the `perpetuals:withdraw` drawer use case and the withdraw amount and default account helpers.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Move the coin-module call event, its observer registry and the transmission policy out of live-common into `@features/platform-coin-observability`; live-common keeps only the `withMetrics` resolver adapter.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Report coin-module calls and every broadcast outcome to Datadog logs behind the new `coinObservability` flag: `withMetrics` wraps the resolved coin-module API and reports each call to registered observers, sampled on the sync path and capped on failures, and the bridge seam's broadcast events are forwarded as `tx_broadcast` for every family and route.

- [#23816](https://github.com/LedgerHQ/ledger-live/pull/23816) [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - feat(portfolio): A/B test services entry points cards between Crypto and Stablecoins

  `entryPointsServices` replaces the Perps and Borrow banners with a Services cards section on the LWD and LWM portfolio asset section. `params.services` sets which services show and their order. Flag state and order are reported to Mixpanel as `entryPointsServices`.

- [#23788](https://github.com/LedgerHQ/ledger-live/pull/23788) [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c) Thanks [@thesan](https://github.com/thesan)! - Add dev values to the app config on staging-default builds: each switch offers Dev | Staging | Prod and each fixed value Dev | Fixed in the App config devtool, which now also lists the fixed values. On Dev the values are text fields; a switch on Dev runs on its default option's values with its dev values on top, and a fixed value on its dev value. The schema of each value parses its dev value when the devtool saves it and again at boot, which ignores an invalid one. Dev values stay stored when another option is picked. Prod-default builds ignore Dev: they never offer it, never read the dev values, and ignore the selections holding `dev` without clearing them. The desktop build now defines `CONFIG_PROFILE` in every mode (`prod` outside development). `resolveAppConfig` now takes an `AppConfigStorage` (`selections` and `devValues`), `resetAppConfigSwitch` becomes `resetAppConfigSelection`, and `selectAppConfigOption` takes `{ id, selectionId }`. Playwright and Detox runs can pass dev values with `appConfigDevValues`.

- [#23681](https://github.com/LedgerHQ/ledger-live/pull/23681) [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the explorer URL helpers (`getDefaultExplorerView`, `getTransactionExplorer`, `getAddressExplorer`, `getTokenExplorer`, `getStakePoolExplorer`) from `@ledgerhq/live-common/explorers` to `@domain/entity-currency-crypto`. `getAccountContractExplorer` becomes `getTokenExplorer(view, contractAddress, ownerAddress)` and takes plain strings. All usages are migrated and `@ledgerhq/live-common/explorers` is removed.

- [#23713](https://github.com/LedgerHQ/ledger-live/pull/23713) [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account settings (LWM bottom sheet, LWD dialog) show a **View in explorer** entry under Advanced logs that opens the account's address in the currency's block explorer, hidden when the currency has none. The package builds the URL from the account's currency and address with `@domain/entity-currency-crypto` and opens it through `@shared/linking` as a sensitive link: `openLink(url, { sensitive: true })` still opens the full URL but only reports its origin to `onLinkOpened`, so the address never reaches analytics; `getDefaultExplorerView` accepts any object carrying `explorerViews`.

- [#23854](https://github.com/LedgerHQ/ledger-live/pull/23854) [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The account hero balance comes from a shared `useAccountCountervalue` hook in `@features/flow-account-detail-hero`: the apps only inject their countervalue callback. On LWM, an account whose assets are all empty now shows `$0.00`, like LWD, and a funded asset without a quote no longer counts as a known zero.

- [#23936](https://github.com/LedgerHQ/ledger-live/pull/23936) [`8ecfdc4`](https://github.com/LedgerHQ/ledger-live/commit/8ecfdc43164fe229209aac15f54a098063024c7a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - New `@features/flow-account-detail-notices` package: the notices shown on the Account Detail page above the family blocks (currency migration and upcoming deprecation, remote custom banner, Robinhood chain disclaimer, Perps). `resolveAccountNotices` turns plain signals from each app into the notices to show, in a fixed order; `AccountNotices` and `AccountStatusBanner` render them as Lumen info banners with package-owned copy (added to both English catalogs). The features-flow web Lumen test stub now renders `Banner` actions, like the native one.

- [#23706](https://github.com/LedgerHQ/ledger-live/pull/23706) [`c43b0f9`](https://github.com/LedgerHQ/ledger-live/commit/c43b0f9ff55c39a5a137e210949419263207d322) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Show the block height of a Zcash operation, label its confirmation count, and show the block height the birthday date resolves to in the private balance flow.

- [#23833](https://github.com/LedgerHQ/ledger-live/pull/23833) [`c439810`](https://github.com/LedgerHQ/ledger-live/commit/c4398107f46a9ab34b4925caa7827e4e8abf344c) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Report a Perps deposit closed mid-swap to /swap/cancelled, like Swap does.

- [#23976](https://github.com/LedgerHQ/ledger-live/pull/23976) [`5b8eca9`](https://github.com/LedgerHQ/ledger-live/commit/5b8eca97b49dae69e77fb179b80bf3db2aab616e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the "Powered by" card and its "More info" drawer from the account page, on LWD and LWM. Family warnings (Solana frozen token and extensions, MultiversX guardian, Concordium) are unchanged.

- [#23906](https://github.com/LedgerHQ/ledger-live/pull/23906) [`25baf72`](https://github.com/LedgerHQ/ledger-live/commit/25baf72ba4d19425dae6973af5438040e453c234) Thanks [@ysitbon](https://github.com/ysitbon)! - Make `TrackScreen` one universal component with a shared `TrackScreenProps` contract and remove the web-only `TrackPage`, which desktop now renders as `TrackScreen`

- [#23673](https://github.com/LedgerHQ/ledger-live/pull/23673) [`17d3660`](https://github.com/LedgerHQ/ledger-live/commit/17d3660cc61c095a6c5b18cdc132e218a35d695c) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Hide the Aleo self transfer header action when the new send flow is active for Aleo.

- [#23555](https://github.com/LedgerHQ/ledger-live/pull/23555) [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort Asset Detail addresses by fiat value so the highest balance is shown first

- [#23576](https://github.com/LedgerHQ/ledger-live/pull/23576) [`ada0f0b`](https://github.com/LedgerHQ/ledger-live/commit/ada0f0b89838da9098ac591856a3152f4ce59237) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Electron to 44.9.3

- [#23882](https://github.com/LedgerHQ/ledger-live/pull/23882) [`c38988c`](https://github.com/LedgerHQ/ledger-live/commit/c38988c079eb929be7307fc9311c324a1c81424a) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Show privacy policy link when adding an address to any contact, not only your own

- [#23526](https://github.com/LedgerHQ/ledger-live/pull/23526) [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the desktop `operationsList` flag and always show transaction history

- [#23888](https://github.com/LedgerHQ/ledger-live/pull/23888) [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065) Thanks [@zel-kass](https://github.com/zel-kass)! - Bump Lumen to lumen-design-core 0.1.34, lumen-ui-react 0.1.67, lumen-ui-rnative 0.1.70, lumen-utils-shared 0.1.18 and lumen-lint-plugin 0.1.1. `cn` now comes from `@ledgerhq/lumen-design-core/cn` (the local helpers re-export it), the `Apex` icon is renamed `NanoGen5`, the removed `BellNotification` and `ShieldCheckNotification` icons are replaced by the plain icon inside a red `DotIndicator`, `FormattedValue` is imported from `@ledgerhq/lumen-ui-react` instead of `@ledgerhq/lumen-utils-shared`, Tailwind font classes that produce no CSS under the Lumen preset are dropped, and the `clsx`, `tailwind-merge`, `@radix-ui/react-switch` and `@radix-ui/react-checkbox` declarations Lumen no longer needs are removed.

- [#23708](https://github.com/LedgerHQ/ledger-live/pull/23708) [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.1.1, `@ledgerhq/devices` 8.18.1, `@ledgerhq/hw-transport` 6.36.1, `@ledgerhq/hw-transport-mocker` 6.35.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.0.1, `@ledgerhq/ledger-key-ring-protocol` 1.1.0, `@ledgerhq/live-config` 3.9.1, `@ledgerhq/psbtv2` 0.6.2), `zod` 4.6.7, `semver` 7.8.5, `lodash` 4.18.1, and catalog `bitcoinjs-lib` 7.0.4.

- [#23741](https://github.com/LedgerHQ/ledger-live/pull/23741) [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a) Thanks [@LL782](https://github.com/LL782)! - The stored CAL token cache is restored without a wait for CAL, so Desktop and Mobile no longer stay on the loading screen when CAL hangs. Tokens of a currency with a stored hash are restored whatever their age, and the hash is checked in the background: a changed hash evicts the token cache, and a failed check keeps the stored tokens and hash. Tokens of a currency with no stored hash keep the 24 h limit, because no check can find them stale.

  `restoreTokensToCache(dispatch, persistedData)` is now synchronous and takes no `ttl`. `filterExpiredTokens` is removed.

- [#23740](https://github.com/LedgerHQ/ledger-live/pull/23740) [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153) Thanks [@LL782](https://github.com/LL782)! - Each CAL request attempt now ends after 30 seconds, and a timed-out attempt is not retried. A hung CAL no longer keeps token account sync (evm, cardano, celo…) or app loading waiting for ever: sync shows its error indicator instead. The sync hash requests (`getTokensSyncHash`, `getTokenListHash`) now go through the shared CAL base query, so they get the same timeout, cancellation and retries as the other CAL requests.

- [#23951](https://github.com/LedgerHQ/ledger-live/pull/23951) [`8df0f06`](https://github.com/LedgerHQ/ledger-live/commit/8df0f06428dea5a14e9f81672cdf4ed6042967a2) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Confirming Remove account on desktop deletes the account and returns to the previous screen

- [#23737](https://github.com/LedgerHQ/ledger-live/pull/23737) [`82cd8cc`](https://github.com/LedgerHQ/ledger-live/commit/82cd8cce3ba3eb641f34dd90a878c2b67328519a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open the device list when My Ledger sets up an unseeded Nano

- [#23758](https://github.com/LedgerHQ/ledger-live/pull/23758) [`b14f45e`](https://github.com/LedgerHQ/ledger-live/commit/b14f45edefdd89289607cd7b3d721d18cfad74f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Set flow and source on modular drawer events from the asset page

- [#23918](https://github.com/LedgerHQ/ledger-live/pull/23918) [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd) Thanks [@ysitbon](https://github.com/ysitbon)! - refactor(contacts-introduction): split the platform components into web and native entries

  The dialogs move to `@features/flow-contacts-introduction/web` and the bottom-sheet contents to `@features/flow-contacts-introduction/native`, with their props types. The root entry keeps the state, resolvers, preference port and hooks, and is the same on both platforms.

- [#23973](https://github.com/LedgerHQ/ledger-live/pull/23973) [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1) Thanks [@ysitbon](https://github.com/ysitbon)! - Every `@features/platform-contacts` component has one props contract on both platforms. `ContactConfirmationDialog` replaces `ContactConfirmationBottomSheet` on mobile and takes a `tone` (`destructive` or `neutral`), `isConfirming` and `testID`; it reads the sheet's bottom inset itself. `ContactAvatar` takes `testID` instead of `testId` and drops `ariaLabel`, `ContactNameInput` calls `onChangeName`, and `ContactNameDisclaimer` now renders on mobile too. The `.` entry has no `react-native` condition, `./native` is gone, and `./web` exports only `getPastedValue`.

- [#23061](https://github.com/LedgerHQ/ledger-live/pull/23061) [`5b1443e`](https://github.com/LedgerHQ/ledger-live/commit/5b1443e8dd056a5c7c0d34a82abb0b1b5ff8d5a0) Thanks [@ishaba](https://github.com/ishaba)! - Let users pick the Tronify sponsored fee from the send flow on mobile, and link the fee payment disclaimer to a Learn more article

- [#23596](https://github.com/LedgerHQ/ledger-live/pull/23596) [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show desktop My Wallet and drop the lwdWallet40 myWallet param

- [#23961](https://github.com/LedgerHQ/ledger-live/pull/23961) [`b68248a`](https://github.com/LedgerHQ/ledger-live/commit/b68248a16eb7b652d62bf5aaea2d8dc31a279265) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Register the Portfolio service in development builds, with its ids redacted from logs and Datadog

- [#23589](https://github.com/LedgerHQ/ledger-live/pull/23589) [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an Accounts section to DevTools with Account data, Descriptors and Balance pages

- [#23763](https://github.com/LedgerHQ/ledger-live/pull/23763) [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read an account name by AccountUUID, and add a Names page to the DevTools Accounts section

- [#23171](https://github.com/LedgerHQ/ledger-live/pull/23171) [`8c888c4`](https://github.com/LedgerHQ/ledger-live/commit/8c888c4cfd699dc24b8e0522818feaac98698eb1) Thanks [@KVNLS](https://github.com/KVNLS)! - chore: replace node `querystring` with `URLSearchParams` / `encodeURIComponent` and drop the `querystring-es3` renderer fallback

- [#23604](https://github.com/LedgerHQ/ledger-live/pull/23604) [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d) Thanks [@sarneijim](https://github.com/sarneijim)! - Reset the device onboarding like a quit, and leave the genuine check screen even when quit comes before the device answered

- [#23416](https://github.com/LedgerHQ/ledger-live/pull/23416) [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac) Thanks [@ishaba](https://github.com/ishaba)! - Ask the family send descriptor whether an arriving rent changes the fee, so the Amount step no longer checks Tron's TRC-20 token type itself

- [#23605](https://github.com/LedgerHQ/ledger-live/pull/23605) [`4a5b346`](https://github.com/LedgerHQ/ledger-live/commit/4a5b346480bff9d945274149cca8ed1175cc30eb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): share one full sync between BridgeSync and the FullSync source

  `syncLegacyAccount` writes each update into the legacy store and shares the sync in flight per account, so the background sync and account data reads never sync one account twice. The FullSync source skips the sync of an account whose last sync completed within the default max age, and answers it from the store.

- [#23781](https://github.com/LedgerHQ/ledger-live/pull/23781) [`5039dc5`](https://github.com/LedgerHQ/ledger-live/commit/5039dc56c41865e705de7eca774a0fd9df8d01cc) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Expose the CoinModuleApi for native ICP through `createApi` on the `./api` entry point, which keeps exporting the network client.

- [#23965](https://github.com/LedgerHQ/ledger-live/pull/23965) [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f) Thanks [@ysitbon](https://github.com/ysitbon)! - `InfoState` takes one props contract, `InfoStateProps` from `InfoState.types.ts`, on web and native, and the native `spot` preset now honors `backgroundTone` on its bottom sheet. `DialogBackgroundToneProvider` moves to the web platform entry `@shared/ui-info-state/web`; the gradient, context and tone hooks become internal. The universal entry is one unconditioned `src/index.ts`, imports carry no platform suffix, and the package gets a `lint` script.

- [#23558](https://github.com/LedgerHQ/ledger-live/pull/23558) [`725f00c`](https://github.com/LedgerHQ/ledger-live/commit/725f00cdc294de3afac68650f00db6b8059da0aa) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Correct Ledger Sync steps that still mention a removed menu item

- [#23873](https://github.com/LedgerHQ/ledger-live/pull/23873) [`b86c5ad`](https://github.com/LedgerHQ/ledger-live/commit/b86c5ad86a3038af158b04c1e280279763f08851) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@lottiefiles/dotlottie-react` to 0.20.0 (`@lottiefiles/dotlottie-web` 0.81.0), dropping ~2.8 MB of published source maps from node_modules

- [#23691](https://github.com/LedgerHQ/ledger-live/pull/23691) [`e9e89b2`](https://github.com/LedgerHQ/ledger-live/commit/e9e89b24e0ae923421dce49c5bdd5764084a06c3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Assets table crypto icons render at 40px instead of 32px.

- [#24014](https://github.com/LedgerHQ/ledger-live/pull/24014) [`5b7bcf7`](https://github.com/LedgerHQ/ledger-live/commit/5b7bcf7b75d380d098eb990220383a02103e4319) Thanks [@Justkant](https://github.com/Justkant)! - Log manifest domain check violations, rejected `goToURL` fallbacks and rejected `loadURL` calls to the exported logs, once per distinct violation. Add `resolveInitialURL`, which returns the initial URL along with the `goToURL` it rejected

- [#23901](https://github.com/LedgerHQ/ledger-live/pull/23901) [`4583067`](https://github.com/LedgerHQ/ledger-live/commit/4583067f4eca55d70079fa6347b21c48f304bf54) Thanks [@LL782](https://github.com/LL782)! - Improve the broadcast log events sent to Datadog

- [#23905](https://github.com/LedgerHQ/ledger-live/pull/23905) [`293dee2`](https://github.com/LedgerHQ/ledger-live/commit/293dee21b94eccbeffb471d3c4ac798b294b89a3) Thanks [@LL782](https://github.com/LL782)! - Improve device rename tracking

- [#23903](https://github.com/LedgerHQ/ledger-live/pull/23903) [`11493f8`](https://github.com/LedgerHQ/ledger-live/commit/11493f8545e2ff34531a86e09aff6e8e31637f76) Thanks [@LL782](https://github.com/LL782)! - Improve memo and explorer link tracking in coin families

- [#23902](https://github.com/LedgerHQ/ledger-live/pull/23902) [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa) Thanks [@LL782](https://github.com/LL782)! - Improve link and deeplink tracking

- [#23904](https://github.com/LedgerHQ/ledger-live/pull/23904) [`28a8eed`](https://github.com/LedgerHQ/ledger-live/commit/28a8eed033ac0129a8ee184e0b266ddf57da2544) Thanks [@LL782](https://github.com/LL782)! - Improve explorer link tracking in the swap status dialog

- [#23949](https://github.com/LedgerHQ/ledger-live/pull/23949) [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0) Thanks [@ysitbon](https://github.com/ysitbon)! - Rename the action tile callback from `onPress` to `onOpenFlow`, and resolve `.` to one `src/index.ts` on both platforms, with no `react-native` condition.

- [#23612](https://github.com/LedgerHQ/ledger-live/pull/23612) [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - The account sync hash is now the CAL token list hash of the account's network (`token_list_hash` from `/v1/networks`, new `getTokenListHash` endpoint) instead of the `X-Ledger-Commit` header. The commit header changed on every CAL deployment, so an update to any chain's tokens made every account of every network resync from scratch. A network the CAL lists no token for gets a fixed `no-tokens` hash.

  The token cache is still validated against the commit (`getTokensSyncHash` endpoint), so a metadata-only token correction still evicts it.

  Stored sync hashes were built from the commit, so each account resyncs from scratch once after this update.

- [#23797](https://github.com/LedgerHQ/ledger-live/pull/23797) [`ceb479f`](https://github.com/LedgerHQ/ledger-live/commit/ceb479fb8571380c2bb806298cb1e469bcbf08b4) Thanks [@qperrot](https://github.com/qperrot)! - Keep the recipient card add contact button label on one line so it stays aligned with the send button

- [#23416](https://github.com/LedgerHQ/ledger-live/pull/23416) [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac) Thanks [@ishaba](https://github.com/ishaba)! - Mark the Send Review button busy while it loads

- [#23757](https://github.com/LedgerHQ/ledger-live/pull/23757) [`987ae55`](https://github.com/LedgerHQ/ledger-live/commit/987ae550a9cd29856238979e6426ffa471034bcb) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): fix double vertical scrollbar on the send flow contacts selection step

- [#23766](https://github.com/LedgerHQ/ledger-live/pull/23766) [`8763f6f`](https://github.com/LedgerHQ/ledger-live/commit/8763f6fea2477aca670bc244a4c82678d5f41ff4) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace the firebase umbrella dependency with @firebase/app and @firebase/remote-config

- [#23255](https://github.com/LedgerHQ/ledger-live/pull/23255) [`0240a0c`](https://github.com/LedgerHQ/ledger-live/commit/0240a0c9a069f895516199995483af5f12993277) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(cosmos): slim the account model (sequence, staking resources with validators, mode-based transaction type)

- [#23613](https://github.com/LedgerHQ/ledger-live/pull/23613) [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - A Solana account no longer resyncs its whole history when the CAL token list changes. The sync resumes from its watermark unless the account holds a token that just became listed (or is no longer blacklisted), the only case where the stored history misses operations a sub-account needs.

  A family opts in with the new `BridgeApi.balanceListsEveryToken` flag, which declares that `getBalance` lists every token the address holds without scanning its history. Solana is the only family that sets it.

- [#23705](https://github.com/LedgerHQ/ledger-live/pull/23705) [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a) Thanks [@semeano](https://github.com/semeano)! - Include the Stacks memo in sent transactions on the generic coin framework. The memo fields now also set `memoType`/`memoValue`, which the generic bridge turns into the intent's memo, and coin-stacks writes it into STX and SIP-010 transfers and rejects one longer than 34 bytes (LIVE-39478).

- [#23609](https://github.com/LedgerHQ/ledger-live/pull/23609) [`6ef743c`](https://github.com/LedgerHQ/ledger-live/commit/6ef743cbd058ce0a43363d01b6dadc0f2674a8e3) Thanks [@semeano](https://github.com/semeano)! - fix(coin-stacks): show stake details on the device step, map device rejection to UserRefusedOnDevice, type pox stake/unstake as DELEGATE/UNDELEGATE, reject boot contracts as pools, estimate a stake before its data is complete, validate the stake form inline, retype stored contract-call operations on load (as CONTRACT_CALL: a stored row has no contract id, so stakes synced before this change stay "Contract call" while new ones are DELEGATE/UNDELEGATE), and fall back to the transfer fee rate when the node proxy has no POST /v2/fees/transaction route

- [#23588](https://github.com/LedgerHQ/ledger-live/pull/23588) [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show Wallet 4.0 PnL and drop the `pnl` feature flag param

- [#23912](https://github.com/LedgerHQ/ledger-live/pull/23912) [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0) Thanks [@ysitbon](https://github.com/ysitbon)! - `StyleProvider` moves to platform entries: `@features/platform-style/web` and `@features/platform-style/native` each export `StyleProvider` and `StyleProviderProps`, and `@features/platform-style` no longer exports it. The package imports carry no platform suffix and its tests run in a web and a native jest project.

- [#24025](https://github.com/LedgerHQ/ledger-live/pull/24025) [`eaef2ce`](https://github.com/LedgerHQ/ledger-live/commit/eaef2ce67a4918615003023b028c43039a3d9f09) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a ledgerlive://contacts deeplink that opens Contacts when lwdContacts is enabled

- [#23924](https://github.com/LedgerHQ/ledger-live/pull/23924) [`cb3a452`](https://github.com/LedgerHQ/ledger-live/commit/cb3a45291269a6f63887399e8601d4027d1efe08) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Electron to 45.0.0

- [#23578](https://github.com/LedgerHQ/ledger-live/pull/23578) [`9830d23`](https://github.com/LedgerHQ/ledger-live/commit/9830d233c6d35ca7417498f74c7810fa7a95c3c7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade electron-builder and dmg-builder to 26.15.3

- [#23517](https://github.com/LedgerHQ/ledger-live/pull/23517) [`f90542d`](https://github.com/LedgerHQ/ledger-live/commit/f90542d8ec08cbba54601d821d7967cefda8bf5b) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): track the transaction sent event once per flow session

- [#23533](https://github.com/LedgerHQ/ledger-live/pull/23533) [`a140623`](https://github.com/LedgerHQ/ledger-live/commit/a140623b793cd36b80f5c0591672d02215f40e79) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace @rsdoctor/rspack-plugin 2.0.0-alpha.0 with @rsdoctor/core 2.0.0

- [#23875](https://github.com/LedgerHQ/ledger-live/pull/23875) [`f717fa9`](https://github.com/LedgerHQ/ledger-live/commit/f717fa924ea60f0e650b01cceb555be46bca510b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Align @tanstack/react-table catalog on 8.21.3 to drop the duplicate 8.5.11 install

- [#23416](https://github.com/LedgerHQ/ledger-live/pull/23416) [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac) Thanks [@ishaba](https://github.com/ishaba)! - Keep a paid Tronify rental in mind after Send is closed: a reopened USDT send no longer offers a second rental while the energy is arriving, tells the user it is on its way, and re-estimates the fee on the amount step once it lands

- [#23638](https://github.com/LedgerHQ/ledger-live/pull/23638) [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c) Thanks [@dilaouid](https://github.com/dilaouid)! - Enforce manifest origins on the Live App bridges: the Wallet API and Platform API are served on a bridge session bound to the main-frame origin, desktop bridge messages go through main, mobile WebViews answer only the main frame on a manifest origin, manifest domains are enforced on every main-frame load (mobile check on by default), and violations are reported to Datadog

### Patch Changes

- Updated dependencies [[`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826), [`7077a0a`](https://github.com/LedgerHQ/ledger-live/commit/7077a0ac3e17ba9922562ca286232bd7c475a4f4), [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf), [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18), [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284), [`55a8889`](https://github.com/LedgerHQ/ledger-live/commit/55a88899741201271f070f7e79995f110817d677), [`fab7c15`](https://github.com/LedgerHQ/ledger-live/commit/fab7c1541531f1f50efbc0c3efec1fbecda63ff9), [`102829a`](https://github.com/LedgerHQ/ledger-live/commit/102829a0c606564a8d36541391fac354ffb5b0cc), [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac), [`93b62c3`](https://github.com/LedgerHQ/ledger-live/commit/93b62c317f1aeb5666f74ae91bff9d589c5ac1d5), [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2), [`ed45de0`](https://github.com/LedgerHQ/ledger-live/commit/ed45de0004d46f408dac35d2d7522d7697189288), [`6f774fb`](https://github.com/LedgerHQ/ledger-live/commit/6f774fb511e4190d4d0cf51bad655e707f3d0eb9), [`54fd19d`](https://github.com/LedgerHQ/ledger-live/commit/54fd19d8fc32c8aa886afca9e750db5163ce20e6), [`3ef486e`](https://github.com/LedgerHQ/ledger-live/commit/3ef486ee49b8dd3dfa5beec224f3baa3afdffd5a), [`2f49d10`](https://github.com/LedgerHQ/ledger-live/commit/2f49d10deab5f44e7468ffdc4577f0804235824c), [`605f361`](https://github.com/LedgerHQ/ledger-live/commit/605f361c7af36373d28dd7c5020bcfd9fa1ee21c), [`d94b2e8`](https://github.com/LedgerHQ/ledger-live/commit/d94b2e8643c76f4b231b5cb21184ac76a3bdff15), [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2), [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd), [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c), [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58), [`c43b0f9`](https://github.com/LedgerHQ/ledger-live/commit/c43b0f9ff55c39a5a137e210949419263207d322), [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9), [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c), [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb), [`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7), [`4e9e4f6`](https://github.com/LedgerHQ/ledger-live/commit/4e9e4f65f4a8c22ebcb270a8886c50ebe289c705), [`25baf72`](https://github.com/LedgerHQ/ledger-live/commit/25baf72ba4d19425dae6973af5438040e453c234), [`15727e0`](https://github.com/LedgerHQ/ledger-live/commit/15727e019193711acc999fa4e08fde1c3898dea6), [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf), [`cdfa0c9`](https://github.com/LedgerHQ/ledger-live/commit/cdfa0c93d31ebdefdbc6bfc5f8deee7135623a3e), [`9a1198f`](https://github.com/LedgerHQ/ledger-live/commit/9a1198fd10a67e2893163985b884c7437b4d036a), [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488), [`d37d80e`](https://github.com/LedgerHQ/ledger-live/commit/d37d80e128d89fcd80630fd4ef13c66587e3bebe), [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065), [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`3d47846`](https://github.com/LedgerHQ/ledger-live/commit/3d47846307baebb9f7dbca75764650bf9c11506c), [`8df0f06`](https://github.com/LedgerHQ/ledger-live/commit/8df0f06428dea5a14e9f81672cdf4ed6042967a2), [`6ba7d71`](https://github.com/LedgerHQ/ledger-live/commit/6ba7d7194f8f8e3c96303537ccdf944ac7bf53a7), [`d316d23`](https://github.com/LedgerHQ/ledger-live/commit/d316d23562d9fc50834d308bf978f548aa032c57), [`95fb249`](https://github.com/LedgerHQ/ledger-live/commit/95fb249c5f08f7a3602a210bfcbf89e19c988a8b), [`c4b7982`](https://github.com/LedgerHQ/ledger-live/commit/c4b79825af9468fbb8f5325e77e47536d6b392e9), [`2218721`](https://github.com/LedgerHQ/ledger-live/commit/2218721c96a5d03a8f4078245bf0bbca238a1f8d), [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd), [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1), [`5b1443e`](https://github.com/LedgerHQ/ledger-live/commit/5b1443e8dd056a5c7c0d34a82abb0b1b5ff8d5a0), [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a), [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94), [`8c888c4`](https://github.com/LedgerHQ/ledger-live/commit/8c888c4cfd699dc24b8e0522818feaac98698eb1), [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d), [`07a548b`](https://github.com/LedgerHQ/ledger-live/commit/07a548bb67cfd5dff60f4554bfdfd386856e97e9), [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c), [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac), [`01ed754`](https://github.com/LedgerHQ/ledger-live/commit/01ed754cd80959b8e9ec3d73a02b1b8d5289e0be), [`4a5b346`](https://github.com/LedgerHQ/ledger-live/commit/4a5b346480bff9d945274149cca8ed1175cc30eb), [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f), [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c), [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359), [`9fcce41`](https://github.com/LedgerHQ/ledger-live/commit/9fcce4124460578380778520016adccaf576980d), [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8), [`5b7bcf7`](https://github.com/LedgerHQ/ledger-live/commit/5b7bcf7b75d380d098eb990220383a02103e4319), [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da), [`e647907`](https://github.com/LedgerHQ/ledger-live/commit/e647907efc9ef15a3bba21ec5acdbbe6cbae658a), [`4583067`](https://github.com/LedgerHQ/ledger-live/commit/4583067f4eca55d70079fa6347b21c48f304bf54), [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa), [`77bc92f`](https://github.com/LedgerHQ/ledger-live/commit/77bc92ff77d029d570f7b2553919222ee0e598ca), [`00badce`](https://github.com/LedgerHQ/ledger-live/commit/00badce303d15692c8ff9a91658803da1253af0c), [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0), [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844), [`6c1779a`](https://github.com/LedgerHQ/ledger-live/commit/6c1779af32758f7d6542032888be19c6aa740d59), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`a389665`](https://github.com/LedgerHQ/ledger-live/commit/a389665d6256a750f539ec54516f667cca1fb011), [`6c6fd48`](https://github.com/LedgerHQ/ledger-live/commit/6c6fd486fbb642bac383e13fdd88ab67397e4bd6), [`750d4bf`](https://github.com/LedgerHQ/ledger-live/commit/750d4bf2f8c70aa114e98222e25770a9a2cdfa70), [`067b492`](https://github.com/LedgerHQ/ledger-live/commit/067b492cafa20166ce080344b7cb2d6c71f43301), [`c742800`](https://github.com/LedgerHQ/ledger-live/commit/c742800474dca6346e83690f414c31a747b0755f), [`675d1ca`](https://github.com/LedgerHQ/ledger-live/commit/675d1ca015c7d75a9ec3404c72a86896db7c1d06), [`0240a0c`](https://github.com/LedgerHQ/ledger-live/commit/0240a0c9a069f895516199995483af5f12993277), [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b), [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a), [`6ef743c`](https://github.com/LedgerHQ/ledger-live/commit/6ef743cbd058ce0a43363d01b6dadc0f2674a8e3), [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc), [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2), [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0), [`2929c6e`](https://github.com/LedgerHQ/ledger-live/commit/2929c6ebe1647bb011d37ebe3f6bd7a920045754), [`93e9617`](https://github.com/LedgerHQ/ledger-live/commit/93e961762f1c06f8ed3b6de447e3c61f35945d6d), [`f717fa9`](https://github.com/LedgerHQ/ledger-live/commit/f717fa924ea60f0e650b01cceb555be46bca510b), [`efc2a52`](https://github.com/LedgerHQ/ledger-live/commit/efc2a525b2416bf7126945361a280ba34a966766), [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c)]:
  - @features/flow-account-detail-hero@0.2.0
  - @features/platform-quick-actions@0.1.0
  - @ledgerhq/live-common@38.5.0
  - @domain/entity-currency-fiat@0.5.0
  - @domain/api-currency-fiat@0.5.0
  - @shared/app-config@0.2.0
  - @devtools/bindings@0.13.0
  - @shared/feature-flags@0.28.0
  - @features/flow-account-detail@0.2.0
  - @ledgerhq/coin-zcash@1.1.0
  - @shared/lottie@0.1.0
  - @features/flow-fear-and-greed@0.5.0
  - @features/platform-coin-observability@0.2.0
  - @ledgerhq/transaction-observability@0.6.0
  - @features/flow-portfolio-services-entry-points@0.1.0
  - @domain/entity-currency-crypto@0.17.0
  - @features/flow-account-detail-settings@0.2.0
  - @shared/linking@0.4.0
  - @ledgerhq/live-dmk-shared@0.37.0
  - @ledgerhq/live-dmk-desktop@0.26.0
  - @domain/api-account-data@0.3.0
  - @shared/analytics-react@0.5.0
  - @features/platform-pay-analytics@0.4.0
  - @features/flow-app-availability@0.3.0
  - @features/platform-market-countervalues@0.4.0
  - @features/platform-device-intent@5.3.0
  - @features/platform-contacts@0.12.0
  - @ledgerhq/coin-bitcoin@1.1.0
  - @ledgerhq/wallet-btc@1.1.0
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
  - @ledgerhq/coin-cardano@2.1.0
  - @ledgerhq/coin-casper@3.7.0
  - @ledgerhq/coin-filecoin@2.6.0
  - @ledgerhq/coin-stacks@0.35.0
  - @ledgerhq/types-devices@7.2.0
  - @ledgerhq/types-live@6.129.0
  - @features/flow-pay-card-transactions@0.7.0
  - @features/flow-pay-card-assets@0.5.0
  - @features/platform-currencies@0.11.0
  - @ledgerhq/asset-detail@0.12.2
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
  - @ledgerhq/asset-aggregation@0.18.2
  - @ledgerhq/live-wallet@1.1.8
  - @features/flow-pay-bank-transfer@0.4.2
  - @features/flow-pay-card@0.7.2
  - @features/flow-pay-card-widget@0.6.1
  - @features/flow-pay-contact@0.7.1
  - @features/flow-pay-deposit@0.6.1
  - @features/flow-pay-request@0.9.1
  - @features/platform-app-update@0.1.0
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
  - @features/platform-aggregated-assets@0.5.8
  - @features/platform-content-ab-tests@0.2.2
  - @domain/entity-account-alias@0.1.2
  - @domain/entity-starred-account@0.0.3

## 4.26.0-next.2

### Minor Changes

- [#24025](https://github.com/LedgerHQ/ledger-live/pull/24025) [`eaef2ce`](https://github.com/LedgerHQ/ledger-live/commit/eaef2ce67a4918615003023b028c43039a3d9f09) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add a ledgerlive://contacts deeplink that opens Contacts when lwdContacts is enabled

## 4.26.0-next.1

### Minor Changes

- [#24014](https://github.com/LedgerHQ/ledger-live/pull/24014) [`5b7bcf7`](https://github.com/LedgerHQ/ledger-live/commit/5b7bcf7b75d380d098eb990220383a02103e4319) Thanks [@Justkant](https://github.com/Justkant)! - Log manifest domain check violations, rejected `goToURL` fallbacks and rejected `loadURL` calls to the exported logs, once per distinct violation. Add `resolveInitialURL`, which returns the initial URL along with the `goToURL` it rejected

### Patch Changes

- Updated dependencies [[`5b7bcf7`](https://github.com/LedgerHQ/ledger-live/commit/5b7bcf7b75d380d098eb990220383a02103e4319)]:
  - @ledgerhq/live-common@38.5.0-next.1
  - @ledgerhq/asset-detail@0.12.2-next.1
  - @ledgerhq/live-dmk-desktop@0.26.0-next.1
  - @ledgerhq/live-send@0.1.5-next.1

## 4.26.0-next.0

### Minor Changes

- [#23761](https://github.com/LedgerHQ/ledger-live/pull/23761) [`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWD Account Detail shows the account hero: the account balance (native and token sub-accounts countervalue) and the Receive · Send · Buy · Sell · Earn quick actions. The hero package exposes web views through a new `./web` entry, including an account-scoped asset picker dialog. On desktop, Sell is now hidden when the currency is not on the ramp, like Buy. Both apps now build the hero port with shared `useAvailableAssetsByAction` and `useAccountHeroStatus` hooks from the hero package.

- [#23811](https://github.com/LedgerHQ/ledger-live/pull/23811) [`7077a0a`](https://github.com/LedgerHQ/ledger-live/commit/7077a0ac3e17ba9922562ca286232bd7c475a4f4) Thanks [@LucasWerey](https://github.com/LucasWerey)! - LWD Account Detail shows the swap console in the right panel, prefilled with the account. It is gated by the `accountDetail` flag (not the swap-console A/B test) and hidden when the currency is unsupported or no asset of the account can be swapped. `resolveSwapConsole` only needs the currency support and swap availability.

- [#22944](https://github.com/LedgerHQ/ledger-live/pull/22944) [`bb382a2`](https://github.com/LedgerHQ/ledger-live/commit/bb382a21a87e206d8e30487c8deb2f2de7cd89c1) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Close the perps sign dialogs when "Open My Ledger" is clicked from the firmware update, app update or outdated app screens. My Ledger opened behind the dialog, which stayed on top; device action error screens now pass `onOpenManager` so hosts the button cannot close themselves can close on navigation

- [#23863](https://github.com/LedgerHQ/ledger-live/pull/23863) [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf) Thanks [@LL782](https://github.com/LL782)! - The OFAC-sanctioned fiat list now has one owner, `@domain/entity-currency-fiat`, behind `isSanctionedFiatTicker(ticker)`. The package no longer exports `OFAC_FIAT_TICKERS`, and `@ledgerhq/live-common/currencies` no longer exports `OFAC_CURRENCIES`. Both apps and `@domain/api-currency-fiat` call the new function.

- [#23614](https://github.com/LedgerHQ/ledger-live/pull/23614) [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18) Thanks [@thesan](https://github.com/thesan)! - Add the App config devtool: it shows the default option of the build, then lists each app config switch with its options and their values, the option the session runs on and the one saved for the next. Selecting an option saves its id, and selecting the default removes it so the switch follows the default again; neither reloads. The Reload button (Restart on mobile) only appears while a saved option differs from the current one, and applies every saved change at once: a renderer reload on desktop, an app restart on mobile. A search bar and an All / Switched filter narrow the list. `resolveAppConfig` now returns `{ config, session }`: `session` is what it resolved the session from, which both stores pass to `createAppConfigMiddleware` with their reload. The middleware sets the new `appConfig` slice, saves the `selectAppConfigOption` and `resetAppConfigSwitch` actions to the storage and reloads on `reloadAppConfig`. `ConfigStorage` gains `remove`.

- [#23628](https://github.com/LedgerHQ/ledger-live/pull/23628) [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284) Thanks [@LucasWerey](https://github.com/LucasWerey)! - feat(asset-detail): A/B test the swap console and a swap quick action on the LWD asset page

  `lwdSwapConsoleAbtest` params `console` and `quickAction` toggle the swap right panel and a highlighted Swap CTA placed before Receive. Flag state and params are reported to Mixpanel as `lwdSwapConsoleAbtest`.

- [#23861](https://github.com/LedgerHQ/ledger-live/pull/23861) [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The hero package exposes `AccountEmptyState` (`./web` and `./native`): a Lumen `Spot` with the coins icon, "No activity yet" and a description of the funding actions available on the account (Receive, Swap, Buy), one full sentence per combination. Both apps get the English copy. The empty-state rule model is renamed `AccountEmptyStateModel`.

- [#23900](https://github.com/LedgerHQ/ledger-live/pull/23900) [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account Detail shows the shared empty state instead of the Assets and Transactions sections when the account has no activity (no operation or pending operation, on the account or its tokens), on LWD and LWM. The hero stays above it. On LWM, an account without funds now offers Transfer · Swap · Buy (Swap opens with the account as destination), and with Swap a lone active Buy or Sell is shown as its own tile instead of More.

- [#23742](https://github.com/LedgerHQ/ledger-live/pull/23742) [`ed45de0`](https://github.com/LedgerHQ/ledger-live/commit/ed45de0004d46f408dac35d2d7522d7697189288) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Bump `@ledgerhq/zcash-utils` to 2.8.0, built on the stable Zcash crates that set the NU7 mainnet activation height (3543405). A mainnet transaction whose target block is past that height is built under the NU7 branch id, with a 120-block default expiry.

- [#23583](https://github.com/LedgerHQ/ledger-live/pull/23583) [`54fd19d`](https://github.com/LedgerHQ/ledger-live/commit/54fd19d8fc32c8aa886afca9e750db5163ce20e6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Track the Zcash private balance activation funnel and whether Zcash accounts have their shielded balance enabled.

- [#23723](https://github.com/LedgerHQ/ledger-live/pull/23723) [`605f361`](https://github.com/LedgerHQ/ledger-live/commit/605f361c7af36373d28dd7c5020bcfd9fa1ee21c) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Add the Perps withdraw input screen on desktop (amount, Max, destination account and live SwapKit quote), with shared Perps components, the `perpetuals:withdraw` drawer use case and the withdraw amount and default account helpers.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Move the coin-module call event, its observer registry and the transmission policy out of live-common into `@features/platform-coin-observability`; live-common keeps only the `withMetrics` resolver adapter.

- [#23611](https://github.com/LedgerHQ/ledger-live/pull/23611) [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Report coin-module calls and every broadcast outcome to Datadog logs behind the new `coinObservability` flag: `withMetrics` wraps the resolved coin-module API and reports each call to registered observers, sampled on the sync path and capped on failures, and the bridge seam's broadcast events are forwarded as `tx_broadcast` for every family and route.

- [#23816](https://github.com/LedgerHQ/ledger-live/pull/23816) [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - feat(portfolio): A/B test services entry points cards between Crypto and Stablecoins

  `entryPointsServices` replaces the Perps and Borrow banners with a Services cards section on the LWD and LWM portfolio asset section. `params.services` sets which services show and their order. Flag state and order are reported to Mixpanel as `entryPointsServices`.

- [#23788](https://github.com/LedgerHQ/ledger-live/pull/23788) [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c) Thanks [@thesan](https://github.com/thesan)! - Add dev values to the app config on staging-default builds: each switch offers Dev | Staging | Prod and each fixed value Dev | Fixed in the App config devtool, which now also lists the fixed values. On Dev the values are text fields; a switch on Dev runs on its default option's values with its dev values on top, and a fixed value on its dev value. The schema of each value parses its dev value when the devtool saves it and again at boot, which ignores an invalid one. Dev values stay stored when another option is picked. Prod-default builds ignore Dev: they never offer it, never read the dev values, and ignore the selections holding `dev` without clearing them. The desktop build now defines `CONFIG_PROFILE` in every mode (`prod` outside development). `resolveAppConfig` now takes an `AppConfigStorage` (`selections` and `devValues`), `resetAppConfigSwitch` becomes `resetAppConfigSelection`, and `selectAppConfigOption` takes `{ id, selectionId }`. Playwright and Detox runs can pass dev values with `appConfigDevValues`.

- [#23681](https://github.com/LedgerHQ/ledger-live/pull/23681) [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the explorer URL helpers (`getDefaultExplorerView`, `getTransactionExplorer`, `getAddressExplorer`, `getTokenExplorer`, `getStakePoolExplorer`) from `@ledgerhq/live-common/explorers` to `@domain/entity-currency-crypto`. `getAccountContractExplorer` becomes `getTokenExplorer(view, contractAddress, ownerAddress)` and takes plain strings. All usages are migrated and `@ledgerhq/live-common/explorers` is removed.

- [#23713](https://github.com/LedgerHQ/ledger-live/pull/23713) [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Account settings (LWM bottom sheet, LWD dialog) show a **View in explorer** entry under Advanced logs that opens the account's address in the currency's block explorer, hidden when the currency has none. The package builds the URL from the account's currency and address with `@domain/entity-currency-crypto` and opens it through `@shared/linking` as a sensitive link: `openLink(url, { sensitive: true })` still opens the full URL but only reports its origin to `onLinkOpened`, so the address never reaches analytics; `getDefaultExplorerView` accepts any object carrying `explorerViews`.

- [#23854](https://github.com/LedgerHQ/ledger-live/pull/23854) [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58) Thanks [@LucasWerey](https://github.com/LucasWerey)! - The account hero balance comes from a shared `useAccountCountervalue` hook in `@features/flow-account-detail-hero`: the apps only inject their countervalue callback. On LWM, an account whose assets are all empty now shows `$0.00`, like LWD, and a funded asset without a quote no longer counts as a known zero.

- [#23936](https://github.com/LedgerHQ/ledger-live/pull/23936) [`8ecfdc4`](https://github.com/LedgerHQ/ledger-live/commit/8ecfdc43164fe229209aac15f54a098063024c7a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - New `@features/flow-account-detail-notices` package: the notices shown on the Account Detail page above the family blocks (currency migration and upcoming deprecation, remote custom banner, Robinhood chain disclaimer, Perps). `resolveAccountNotices` turns plain signals from each app into the notices to show, in a fixed order; `AccountNotices` and `AccountStatusBanner` render them as Lumen info banners with package-owned copy (added to both English catalogs). The features-flow web Lumen test stub now renders `Banner` actions, like the native one.

- [#23706](https://github.com/LedgerHQ/ledger-live/pull/23706) [`c43b0f9`](https://github.com/LedgerHQ/ledger-live/commit/c43b0f9ff55c39a5a137e210949419263207d322) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Show the block height of a Zcash operation, label its confirmation count, and show the block height the birthday date resolves to in the private balance flow.

- [#23833](https://github.com/LedgerHQ/ledger-live/pull/23833) [`c439810`](https://github.com/LedgerHQ/ledger-live/commit/c4398107f46a9ab34b4925caa7827e4e8abf344c) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Report a Perps deposit closed mid-swap to /swap/cancelled, like Swap does.

- [#23976](https://github.com/LedgerHQ/ledger-live/pull/23976) [`5b8eca9`](https://github.com/LedgerHQ/ledger-live/commit/5b8eca97b49dae69e77fb179b80bf3db2aab616e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Remove the "Powered by" card and its "More info" drawer from the account page, on LWD and LWM. Family warnings (Solana frozen token and extensions, MultiversX guardian, Concordium) are unchanged.

- [#23906](https://github.com/LedgerHQ/ledger-live/pull/23906) [`25baf72`](https://github.com/LedgerHQ/ledger-live/commit/25baf72ba4d19425dae6973af5438040e453c234) Thanks [@ysitbon](https://github.com/ysitbon)! - Make `TrackScreen` one universal component with a shared `TrackScreenProps` contract and remove the web-only `TrackPage`, which desktop now renders as `TrackScreen`

- [#23673](https://github.com/LedgerHQ/ledger-live/pull/23673) [`17d3660`](https://github.com/LedgerHQ/ledger-live/commit/17d3660cc61c095a6c5b18cdc132e218a35d695c) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Hide the Aleo self transfer header action when the new send flow is active for Aleo.

- [#23555](https://github.com/LedgerHQ/ledger-live/pull/23555) [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Sort Asset Detail addresses by fiat value so the highest balance is shown first

- [#23576](https://github.com/LedgerHQ/ledger-live/pull/23576) [`ada0f0b`](https://github.com/LedgerHQ/ledger-live/commit/ada0f0b89838da9098ac591856a3152f4ce59237) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Electron to 44.9.3

- [#23882](https://github.com/LedgerHQ/ledger-live/pull/23882) [`c38988c`](https://github.com/LedgerHQ/ledger-live/commit/c38988c079eb929be7307fc9311c324a1c81424a) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Show privacy policy link when adding an address to any contact, not only your own

- [#23526](https://github.com/LedgerHQ/ledger-live/pull/23526) [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the desktop `operationsList` flag and always show transaction history

- [#23888](https://github.com/LedgerHQ/ledger-live/pull/23888) [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065) Thanks [@zel-kass](https://github.com/zel-kass)! - Bump Lumen to lumen-design-core 0.1.34, lumen-ui-react 0.1.67, lumen-ui-rnative 0.1.70, lumen-utils-shared 0.1.18 and lumen-lint-plugin 0.1.1. `cn` now comes from `@ledgerhq/lumen-design-core/cn` (the local helpers re-export it), the `Apex` icon is renamed `NanoGen5`, the removed `BellNotification` and `ShieldCheckNotification` icons are replaced by the plain icon inside a red `DotIndicator`, `FormattedValue` is imported from `@ledgerhq/lumen-ui-react` instead of `@ledgerhq/lumen-utils-shared`, Tailwind font classes that produce no CSS under the Lumen preset are dropped, and the `clsx`, `tailwind-merge`, `@radix-ui/react-switch` and `@radix-ui/react-checkbox` declarations Lumen no longer needs are removed.

- [#23708](https://github.com/LedgerHQ/ledger-live/pull/23708) [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/auth` 0.1.1, `@ledgerhq/devices` 8.18.1, `@ledgerhq/hw-transport` 6.36.1, `@ledgerhq/hw-transport-mocker` 6.35.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.0.1, `@ledgerhq/ledger-key-ring-protocol` 1.1.0, `@ledgerhq/live-config` 3.9.1, `@ledgerhq/psbtv2` 0.6.2), `zod` 4.6.7, `semver` 7.8.5, `lodash` 4.18.1, and catalog `bitcoinjs-lib` 7.0.4.

- [#23741](https://github.com/LedgerHQ/ledger-live/pull/23741) [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a) Thanks [@LL782](https://github.com/LL782)! - The stored CAL token cache is restored without a wait for CAL, so Desktop and Mobile no longer stay on the loading screen when CAL hangs. Tokens of a currency with a stored hash are restored whatever their age, and the hash is checked in the background: a changed hash evicts the token cache, and a failed check keeps the stored tokens and hash. Tokens of a currency with no stored hash keep the 24 h limit, because no check can find them stale.

  `restoreTokensToCache(dispatch, persistedData)` is now synchronous and takes no `ttl`. `filterExpiredTokens` is removed.

- [#23740](https://github.com/LedgerHQ/ledger-live/pull/23740) [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153) Thanks [@LL782](https://github.com/LL782)! - Each CAL request attempt now ends after 30 seconds, and a timed-out attempt is not retried. A hung CAL no longer keeps token account sync (evm, cardano, celo…) or app loading waiting for ever: sync shows its error indicator instead. The sync hash requests (`getTokensSyncHash`, `getTokenListHash`) now go through the shared CAL base query, so they get the same timeout, cancellation and retries as the other CAL requests.

- [#23951](https://github.com/LedgerHQ/ledger-live/pull/23951) [`8df0f06`](https://github.com/LedgerHQ/ledger-live/commit/8df0f06428dea5a14e9f81672cdf4ed6042967a2) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Confirming Remove account on desktop deletes the account and returns to the previous screen

- [#23737](https://github.com/LedgerHQ/ledger-live/pull/23737) [`82cd8cc`](https://github.com/LedgerHQ/ledger-live/commit/82cd8cce3ba3eb641f34dd90a878c2b67328519a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Open the device list when My Ledger sets up an unseeded Nano

- [#23758](https://github.com/LedgerHQ/ledger-live/pull/23758) [`b14f45e`](https://github.com/LedgerHQ/ledger-live/commit/b14f45edefdd89289607cd7b3d721d18cfad74f2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Set flow and source on modular drawer events from the asset page

- [#23918](https://github.com/LedgerHQ/ledger-live/pull/23918) [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd) Thanks [@ysitbon](https://github.com/ysitbon)! - refactor(contacts-introduction): split the platform components into web and native entries

  The dialogs move to `@features/flow-contacts-introduction/web` and the bottom-sheet contents to `@features/flow-contacts-introduction/native`, with their props types. The root entry keeps the state, resolvers, preference port and hooks, and is the same on both platforms.

- [#23973](https://github.com/LedgerHQ/ledger-live/pull/23973) [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1) Thanks [@ysitbon](https://github.com/ysitbon)! - Every `@features/platform-contacts` component has one props contract on both platforms. `ContactConfirmationDialog` replaces `ContactConfirmationBottomSheet` on mobile and takes a `tone` (`destructive` or `neutral`), `isConfirming` and `testID`; it reads the sheet's bottom inset itself. `ContactAvatar` takes `testID` instead of `testId` and drops `ariaLabel`, `ContactNameInput` calls `onChangeName`, and `ContactNameDisclaimer` now renders on mobile too. The `.` entry has no `react-native` condition, `./native` is gone, and `./web` exports only `getPastedValue`.

- [#23061](https://github.com/LedgerHQ/ledger-live/pull/23061) [`5b1443e`](https://github.com/LedgerHQ/ledger-live/commit/5b1443e8dd056a5c7c0d34a82abb0b1b5ff8d5a0) Thanks [@ishaba](https://github.com/ishaba)! - Let users pick the Tronify sponsored fee from the send flow on mobile, and link the fee payment disclaimer to a Learn more article

- [#23596](https://github.com/LedgerHQ/ledger-live/pull/23596) [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show desktop My Wallet and drop the lwdWallet40 myWallet param

- [#23961](https://github.com/LedgerHQ/ledger-live/pull/23961) [`b68248a`](https://github.com/LedgerHQ/ledger-live/commit/b68248a16eb7b652d62bf5aaea2d8dc31a279265) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Register the Portfolio service in development builds, with its ids redacted from logs and Datadog

- [#23589](https://github.com/LedgerHQ/ledger-live/pull/23589) [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an Accounts section to DevTools with Account data, Descriptors and Balance pages

- [#23763](https://github.com/LedgerHQ/ledger-live/pull/23763) [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read an account name by AccountUUID, and add a Names page to the DevTools Accounts section

- [#23171](https://github.com/LedgerHQ/ledger-live/pull/23171) [`8c888c4`](https://github.com/LedgerHQ/ledger-live/commit/8c888c4cfd699dc24b8e0522818feaac98698eb1) Thanks [@KVNLS](https://github.com/KVNLS)! - chore: replace node `querystring` with `URLSearchParams` / `encodeURIComponent` and drop the `querystring-es3` renderer fallback

- [#23604](https://github.com/LedgerHQ/ledger-live/pull/23604) [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d) Thanks [@sarneijim](https://github.com/sarneijim)! - Reset the device onboarding like a quit, and leave the genuine check screen even when quit comes before the device answered

- [#23416](https://github.com/LedgerHQ/ledger-live/pull/23416) [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac) Thanks [@ishaba](https://github.com/ishaba)! - Ask the family send descriptor whether an arriving rent changes the fee, so the Amount step no longer checks Tron's TRC-20 token type itself

- [#23605](https://github.com/LedgerHQ/ledger-live/pull/23605) [`4a5b346`](https://github.com/LedgerHQ/ledger-live/commit/4a5b346480bff9d945274149cca8ed1175cc30eb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): share one full sync between BridgeSync and the FullSync source

  `syncLegacyAccount` writes each update into the legacy store and shares the sync in flight per account, so the background sync and account data reads never sync one account twice. The FullSync source skips the sync of an account whose last sync completed within the default max age, and answers it from the store.

- [#23781](https://github.com/LedgerHQ/ledger-live/pull/23781) [`5039dc5`](https://github.com/LedgerHQ/ledger-live/commit/5039dc56c41865e705de7eca774a0fd9df8d01cc) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Expose the CoinModuleApi for native ICP through `createApi` on the `./api` entry point, which keeps exporting the network client.

- [#23965](https://github.com/LedgerHQ/ledger-live/pull/23965) [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f) Thanks [@ysitbon](https://github.com/ysitbon)! - `InfoState` takes one props contract, `InfoStateProps` from `InfoState.types.ts`, on web and native, and the native `spot` preset now honors `backgroundTone` on its bottom sheet. `DialogBackgroundToneProvider` moves to the web platform entry `@shared/ui-info-state/web`; the gradient, context and tone hooks become internal. The universal entry is one unconditioned `src/index.ts`, imports carry no platform suffix, and the package gets a `lint` script.

- [#23558](https://github.com/LedgerHQ/ledger-live/pull/23558) [`725f00c`](https://github.com/LedgerHQ/ledger-live/commit/725f00cdc294de3afac68650f00db6b8059da0aa) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Correct Ledger Sync steps that still mention a removed menu item

- [#23873](https://github.com/LedgerHQ/ledger-live/pull/23873) [`b86c5ad`](https://github.com/LedgerHQ/ledger-live/commit/b86c5ad86a3038af158b04c1e280279763f08851) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@lottiefiles/dotlottie-react` to 0.20.0 (`@lottiefiles/dotlottie-web` 0.81.0), dropping ~2.8 MB of published source maps from node_modules

- [#23691](https://github.com/LedgerHQ/ledger-live/pull/23691) [`e9e89b2`](https://github.com/LedgerHQ/ledger-live/commit/e9e89b24e0ae923421dce49c5bdd5764084a06c3) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Assets table crypto icons render at 40px instead of 32px.

- [#23901](https://github.com/LedgerHQ/ledger-live/pull/23901) [`4583067`](https://github.com/LedgerHQ/ledger-live/commit/4583067f4eca55d70079fa6347b21c48f304bf54) Thanks [@LL782](https://github.com/LL782)! - Improve the broadcast log events sent to Datadog

- [#23905](https://github.com/LedgerHQ/ledger-live/pull/23905) [`293dee2`](https://github.com/LedgerHQ/ledger-live/commit/293dee21b94eccbeffb471d3c4ac798b294b89a3) Thanks [@LL782](https://github.com/LL782)! - Improve device rename tracking

- [#23903](https://github.com/LedgerHQ/ledger-live/pull/23903) [`11493f8`](https://github.com/LedgerHQ/ledger-live/commit/11493f8545e2ff34531a86e09aff6e8e31637f76) Thanks [@LL782](https://github.com/LL782)! - Improve memo and explorer link tracking in coin families

- [#23902](https://github.com/LedgerHQ/ledger-live/pull/23902) [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa) Thanks [@LL782](https://github.com/LL782)! - Improve link and deeplink tracking

- [#23904](https://github.com/LedgerHQ/ledger-live/pull/23904) [`28a8eed`](https://github.com/LedgerHQ/ledger-live/commit/28a8eed033ac0129a8ee184e0b266ddf57da2544) Thanks [@LL782](https://github.com/LL782)! - Improve explorer link tracking in the swap status dialog

- [#23949](https://github.com/LedgerHQ/ledger-live/pull/23949) [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0) Thanks [@ysitbon](https://github.com/ysitbon)! - Rename the action tile callback from `onPress` to `onOpenFlow`, and resolve `.` to one `src/index.ts` on both platforms, with no `react-native` condition.

- [#23612](https://github.com/LedgerHQ/ledger-live/pull/23612) [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - The account sync hash is now the CAL token list hash of the account's network (`token_list_hash` from `/v1/networks`, new `getTokenListHash` endpoint) instead of the `X-Ledger-Commit` header. The commit header changed on every CAL deployment, so an update to any chain's tokens made every account of every network resync from scratch. A network the CAL lists no token for gets a fixed `no-tokens` hash.

  The token cache is still validated against the commit (`getTokensSyncHash` endpoint), so a metadata-only token correction still evicts it.

  Stored sync hashes were built from the commit, so each account resyncs from scratch once after this update.

- [#23797](https://github.com/LedgerHQ/ledger-live/pull/23797) [`ceb479f`](https://github.com/LedgerHQ/ledger-live/commit/ceb479fb8571380c2bb806298cb1e469bcbf08b4) Thanks [@qperrot](https://github.com/qperrot)! - Keep the recipient card add contact button label on one line so it stays aligned with the send button

- [#23416](https://github.com/LedgerHQ/ledger-live/pull/23416) [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac) Thanks [@ishaba](https://github.com/ishaba)! - Mark the Send Review button busy while it loads

- [#23757](https://github.com/LedgerHQ/ledger-live/pull/23757) [`987ae55`](https://github.com/LedgerHQ/ledger-live/commit/987ae550a9cd29856238979e6426ffa471034bcb) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): fix double vertical scrollbar on the send flow contacts selection step

- [#23766](https://github.com/LedgerHQ/ledger-live/pull/23766) [`8763f6f`](https://github.com/LedgerHQ/ledger-live/commit/8763f6fea2477aca670bc244a4c82678d5f41ff4) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace the firebase umbrella dependency with @firebase/app and @firebase/remote-config

- [#23255](https://github.com/LedgerHQ/ledger-live/pull/23255) [`0240a0c`](https://github.com/LedgerHQ/ledger-live/commit/0240a0c9a069f895516199995483af5f12993277) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(cosmos): slim the account model (sequence, staking resources with validators, mode-based transaction type)

- [#23613](https://github.com/LedgerHQ/ledger-live/pull/23613) [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - A Solana account no longer resyncs its whole history when the CAL token list changes. The sync resumes from its watermark unless the account holds a token that just became listed (or is no longer blacklisted), the only case where the stored history misses operations a sub-account needs.

  A family opts in with the new `BridgeApi.balanceListsEveryToken` flag, which declares that `getBalance` lists every token the address holds without scanning its history. Solana is the only family that sets it.

- [#23705](https://github.com/LedgerHQ/ledger-live/pull/23705) [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a) Thanks [@semeano](https://github.com/semeano)! - Include the Stacks memo in sent transactions on the generic coin framework. The memo fields now also set `memoType`/`memoValue`, which the generic bridge turns into the intent's memo, and coin-stacks writes it into STX and SIP-010 transfers and rejects one longer than 34 bytes (LIVE-39478).

- [#23609](https://github.com/LedgerHQ/ledger-live/pull/23609) [`6ef743c`](https://github.com/LedgerHQ/ledger-live/commit/6ef743cbd058ce0a43363d01b6dadc0f2674a8e3) Thanks [@semeano](https://github.com/semeano)! - fix(coin-stacks): show stake details on the device step, map device rejection to UserRefusedOnDevice, type pox stake/unstake as DELEGATE/UNDELEGATE, reject boot contracts as pools, estimate a stake before its data is complete, validate the stake form inline, retype stored contract-call operations on load (as CONTRACT_CALL: a stored row has no contract id, so stakes synced before this change stay "Contract call" while new ones are DELEGATE/UNDELEGATE), and fall back to the transfer fee rate when the node proxy has no POST /v2/fees/transaction route

- [#23588](https://github.com/LedgerHQ/ledger-live/pull/23588) [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Always show Wallet 4.0 PnL and drop the `pnl` feature flag param

- [#23912](https://github.com/LedgerHQ/ledger-live/pull/23912) [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0) Thanks [@ysitbon](https://github.com/ysitbon)! - `StyleProvider` moves to platform entries: `@features/platform-style/web` and `@features/platform-style/native` each export `StyleProvider` and `StyleProviderProps`, and `@features/platform-style` no longer exports it. The package imports carry no platform suffix and its tests run in a web and a native jest project.

- [#23924](https://github.com/LedgerHQ/ledger-live/pull/23924) [`cb3a452`](https://github.com/LedgerHQ/ledger-live/commit/cb3a45291269a6f63887399e8601d4027d1efe08) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade Electron to 45.0.0

- [#23578](https://github.com/LedgerHQ/ledger-live/pull/23578) [`9830d23`](https://github.com/LedgerHQ/ledger-live/commit/9830d233c6d35ca7417498f74c7810fa7a95c3c7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade electron-builder and dmg-builder to 26.15.3

- [#23517](https://github.com/LedgerHQ/ledger-live/pull/23517) [`f90542d`](https://github.com/LedgerHQ/ledger-live/commit/f90542d8ec08cbba54601d821d7967cefda8bf5b) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): track the transaction sent event once per flow session

- [#23533](https://github.com/LedgerHQ/ledger-live/pull/23533) [`a140623`](https://github.com/LedgerHQ/ledger-live/commit/a140623b793cd36b80f5c0591672d02215f40e79) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace @rsdoctor/rspack-plugin 2.0.0-alpha.0 with @rsdoctor/core 2.0.0

- [#23875](https://github.com/LedgerHQ/ledger-live/pull/23875) [`f717fa9`](https://github.com/LedgerHQ/ledger-live/commit/f717fa924ea60f0e650b01cceb555be46bca510b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Align @tanstack/react-table catalog on 8.21.3 to drop the duplicate 8.5.11 install

- [#23416](https://github.com/LedgerHQ/ledger-live/pull/23416) [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac) Thanks [@ishaba](https://github.com/ishaba)! - Keep a paid Tronify rental in mind after Send is closed: a reopened USDT send no longer offers a second rental while the energy is arriving, tells the user it is on its way, and re-estimates the fee on the amount step once it lands

- [#23638](https://github.com/LedgerHQ/ledger-live/pull/23638) [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c) Thanks [@dilaouid](https://github.com/dilaouid)! - Enforce manifest origins on the Live App bridges: the Wallet API and Platform API are served on a bridge session bound to the main-frame origin, desktop bridge messages go through main, mobile WebViews answer only the main frame on a manifest origin, manifest domains are enforced on every main-frame load (mobile check on by default), and violations are reported to Datadog

### Patch Changes

- Updated dependencies [[`35233dc`](https://github.com/LedgerHQ/ledger-live/commit/35233dc9e0f3389644536070fc3b9a2624d79826), [`7077a0a`](https://github.com/LedgerHQ/ledger-live/commit/7077a0ac3e17ba9922562ca286232bd7c475a4f4), [`4883e43`](https://github.com/LedgerHQ/ledger-live/commit/4883e4316f186755d65348e6648cbc846c62f2bf), [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18), [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284), [`55a8889`](https://github.com/LedgerHQ/ledger-live/commit/55a88899741201271f070f7e79995f110817d677), [`fab7c15`](https://github.com/LedgerHQ/ledger-live/commit/fab7c1541531f1f50efbc0c3efec1fbecda63ff9), [`102829a`](https://github.com/LedgerHQ/ledger-live/commit/102829a0c606564a8d36541391fac354ffb5b0cc), [`5b0e4e1`](https://github.com/LedgerHQ/ledger-live/commit/5b0e4e112e84cc236adea3fad7d2dba119286aac), [`93b62c3`](https://github.com/LedgerHQ/ledger-live/commit/93b62c317f1aeb5666f74ae91bff9d589c5ac1d5), [`a8a7b16`](https://github.com/LedgerHQ/ledger-live/commit/a8a7b163245a4efc1e1e4bb6869f34f66b8d43e2), [`ed45de0`](https://github.com/LedgerHQ/ledger-live/commit/ed45de0004d46f408dac35d2d7522d7697189288), [`6f774fb`](https://github.com/LedgerHQ/ledger-live/commit/6f774fb511e4190d4d0cf51bad655e707f3d0eb9), [`54fd19d`](https://github.com/LedgerHQ/ledger-live/commit/54fd19d8fc32c8aa886afca9e750db5163ce20e6), [`3ef486e`](https://github.com/LedgerHQ/ledger-live/commit/3ef486ee49b8dd3dfa5beec224f3baa3afdffd5a), [`2f49d10`](https://github.com/LedgerHQ/ledger-live/commit/2f49d10deab5f44e7468ffdc4577f0804235824c), [`605f361`](https://github.com/LedgerHQ/ledger-live/commit/605f361c7af36373d28dd7c5020bcfd9fa1ee21c), [`d94b2e8`](https://github.com/LedgerHQ/ledger-live/commit/d94b2e8643c76f4b231b5cb21184ac76a3bdff15), [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2), [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd), [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c), [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`292b712`](https://github.com/LedgerHQ/ledger-live/commit/292b7129a233b43150c9c452b0efb20629a0bb58), [`c43b0f9`](https://github.com/LedgerHQ/ledger-live/commit/c43b0f9ff55c39a5a137e210949419263207d322), [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9), [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c), [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb), [`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7), [`4e9e4f6`](https://github.com/LedgerHQ/ledger-live/commit/4e9e4f65f4a8c22ebcb270a8886c50ebe289c705), [`25baf72`](https://github.com/LedgerHQ/ledger-live/commit/25baf72ba4d19425dae6973af5438040e453c234), [`15727e0`](https://github.com/LedgerHQ/ledger-live/commit/15727e019193711acc999fa4e08fde1c3898dea6), [`d81d157`](https://github.com/LedgerHQ/ledger-live/commit/d81d157753173799377cf7c2c612394bd50263bf), [`cdfa0c9`](https://github.com/LedgerHQ/ledger-live/commit/cdfa0c93d31ebdefdbc6bfc5f8deee7135623a3e), [`9a1198f`](https://github.com/LedgerHQ/ledger-live/commit/9a1198fd10a67e2893163985b884c7437b4d036a), [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488), [`d37d80e`](https://github.com/LedgerHQ/ledger-live/commit/d37d80e128d89fcd80630fd4ef13c66587e3bebe), [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065), [`dd056b8`](https://github.com/LedgerHQ/ledger-live/commit/dd056b8a4c6c7c28879cfb1c44139b2479281987), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`3d47846`](https://github.com/LedgerHQ/ledger-live/commit/3d47846307baebb9f7dbca75764650bf9c11506c), [`8df0f06`](https://github.com/LedgerHQ/ledger-live/commit/8df0f06428dea5a14e9f81672cdf4ed6042967a2), [`6ba7d71`](https://github.com/LedgerHQ/ledger-live/commit/6ba7d7194f8f8e3c96303537ccdf944ac7bf53a7), [`d316d23`](https://github.com/LedgerHQ/ledger-live/commit/d316d23562d9fc50834d308bf978f548aa032c57), [`95fb249`](https://github.com/LedgerHQ/ledger-live/commit/95fb249c5f08f7a3602a210bfcbf89e19c988a8b), [`c4b7982`](https://github.com/LedgerHQ/ledger-live/commit/c4b79825af9468fbb8f5325e77e47536d6b392e9), [`2218721`](https://github.com/LedgerHQ/ledger-live/commit/2218721c96a5d03a8f4078245bf0bbca238a1f8d), [`42e9955`](https://github.com/LedgerHQ/ledger-live/commit/42e99552b343d4e6be8865807b80f01816af80cd), [`57c72ac`](https://github.com/LedgerHQ/ledger-live/commit/57c72ac92d3c9352b751b21bb96d64f19a2b6cb1), [`5b1443e`](https://github.com/LedgerHQ/ledger-live/commit/5b1443e8dd056a5c7c0d34a82abb0b1b5ff8d5a0), [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a), [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94), [`8c888c4`](https://github.com/LedgerHQ/ledger-live/commit/8c888c4cfd699dc24b8e0522818feaac98698eb1), [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d), [`07a548b`](https://github.com/LedgerHQ/ledger-live/commit/07a548bb67cfd5dff60f4554bfdfd386856e97e9), [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c), [`d4be6b6`](https://github.com/LedgerHQ/ledger-live/commit/d4be6b620102f2c9f65201935646d32cb365f6ac), [`01ed754`](https://github.com/LedgerHQ/ledger-live/commit/01ed754cd80959b8e9ec3d73a02b1b8d5289e0be), [`4a5b346`](https://github.com/LedgerHQ/ledger-live/commit/4a5b346480bff9d945274149cca8ed1175cc30eb), [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f), [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c), [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359), [`9fcce41`](https://github.com/LedgerHQ/ledger-live/commit/9fcce4124460578380778520016adccaf576980d), [`6ea7918`](https://github.com/LedgerHQ/ledger-live/commit/6ea791860eef5b92cc6041ba171e8846e88ef2c8), [`b977dbb`](https://github.com/LedgerHQ/ledger-live/commit/b977dbb2d8d6459295210b491b33af6e8bace1da), [`e647907`](https://github.com/LedgerHQ/ledger-live/commit/e647907efc9ef15a3bba21ec5acdbbe6cbae658a), [`4583067`](https://github.com/LedgerHQ/ledger-live/commit/4583067f4eca55d70079fa6347b21c48f304bf54), [`2a7ae74`](https://github.com/LedgerHQ/ledger-live/commit/2a7ae7400258f13f2daa1b6fe63149ae7748aaaa), [`77bc92f`](https://github.com/LedgerHQ/ledger-live/commit/77bc92ff77d029d570f7b2553919222ee0e598ca), [`00badce`](https://github.com/LedgerHQ/ledger-live/commit/00badce303d15692c8ff9a91658803da1253af0c), [`7282246`](https://github.com/LedgerHQ/ledger-live/commit/728224687387931e1a30fc53ffcff2ca0f8124f0), [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844), [`6c1779a`](https://github.com/LedgerHQ/ledger-live/commit/6c1779af32758f7d6542032888be19c6aa740d59), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`a389665`](https://github.com/LedgerHQ/ledger-live/commit/a389665d6256a750f539ec54516f667cca1fb011), [`6c6fd48`](https://github.com/LedgerHQ/ledger-live/commit/6c6fd486fbb642bac383e13fdd88ab67397e4bd6), [`750d4bf`](https://github.com/LedgerHQ/ledger-live/commit/750d4bf2f8c70aa114e98222e25770a9a2cdfa70), [`067b492`](https://github.com/LedgerHQ/ledger-live/commit/067b492cafa20166ce080344b7cb2d6c71f43301), [`c742800`](https://github.com/LedgerHQ/ledger-live/commit/c742800474dca6346e83690f414c31a747b0755f), [`675d1ca`](https://github.com/LedgerHQ/ledger-live/commit/675d1ca015c7d75a9ec3404c72a86896db7c1d06), [`0240a0c`](https://github.com/LedgerHQ/ledger-live/commit/0240a0c9a069f895516199995483af5f12993277), [`9c7d59d`](https://github.com/LedgerHQ/ledger-live/commit/9c7d59d0ffcc72ba746bc20e9ff744db9730503b), [`5ef3bbd`](https://github.com/LedgerHQ/ledger-live/commit/5ef3bbd09001975fcbfc21dfd283495e74c9e70a), [`6ef743c`](https://github.com/LedgerHQ/ledger-live/commit/6ef743cbd058ce0a43363d01b6dadc0f2674a8e3), [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc), [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2), [`cc576e8`](https://github.com/LedgerHQ/ledger-live/commit/cc576e8bd942a354cc428053b2b1da54489d1ff0), [`2929c6e`](https://github.com/LedgerHQ/ledger-live/commit/2929c6ebe1647bb011d37ebe3f6bd7a920045754), [`93e9617`](https://github.com/LedgerHQ/ledger-live/commit/93e961762f1c06f8ed3b6de447e3c61f35945d6d), [`f717fa9`](https://github.com/LedgerHQ/ledger-live/commit/f717fa924ea60f0e650b01cceb555be46bca510b), [`efc2a52`](https://github.com/LedgerHQ/ledger-live/commit/efc2a525b2416bf7126945361a280ba34a966766), [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c)]:
  - @features/flow-account-detail-hero@0.2.0-next.0
  - @features/platform-quick-actions@0.1.0-next.0
  - @ledgerhq/live-common@38.5.0-next.0
  - @domain/entity-currency-fiat@0.5.0-next.0
  - @domain/api-currency-fiat@0.5.0-next.0
  - @shared/app-config@0.2.0-next.0
  - @devtools/bindings@0.13.0-next.0
  - @shared/feature-flags@0.28.0-next.0
  - @features/flow-account-detail@0.2.0-next.0
  - @ledgerhq/coin-zcash@1.1.0-next.0
  - @shared/lottie@0.1.0-next.0
  - @features/flow-fear-and-greed@0.5.0-next.0
  - @features/platform-coin-observability@0.2.0-next.0
  - @ledgerhq/transaction-observability@0.6.0-next.0
  - @features/flow-portfolio-services-entry-points@0.1.0-next.0
  - @domain/entity-currency-crypto@0.17.0-next.0
  - @features/flow-account-detail-settings@0.2.0-next.0
  - @shared/linking@0.4.0-next.0
  - @ledgerhq/live-dmk-shared@0.37.0-next.0
  - @ledgerhq/live-dmk-desktop@0.26.0-next.0
  - @domain/api-account-data@0.3.0-next.0
  - @shared/analytics-react@0.5.0-next.0
  - @features/platform-pay-analytics@0.4.0-next.0
  - @features/flow-app-availability@0.3.0-next.0
  - @features/platform-market-countervalues@0.4.0-next.0
  - @features/platform-device-intent@5.3.0-next.0
  - @features/platform-contacts@0.12.0-next.0
  - @ledgerhq/coin-bitcoin@1.1.0-next.0
  - @ledgerhq/wallet-btc@1.1.0-next.0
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
  - @ledgerhq/coin-cardano@2.1.0-next.0
  - @ledgerhq/coin-casper@3.7.0-next.0
  - @ledgerhq/coin-filecoin@2.6.0-next.0
  - @ledgerhq/coin-stacks@0.35.0-next.0
  - @ledgerhq/types-devices@7.2.0-next.0
  - @ledgerhq/types-live@6.129.0-next.0
  - @features/flow-pay-card-transactions@0.7.0-next.0
  - @features/flow-pay-card-assets@0.5.0-next.0
  - @features/platform-currencies@0.11.0-next.0
  - @ledgerhq/asset-detail@0.12.2-next.0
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
  - @ledgerhq/asset-aggregation@0.18.2-next.0
  - @ledgerhq/live-wallet@1.1.8-next.0
  - @features/flow-pay-bank-transfer@0.4.2-next.0
  - @features/flow-pay-card@0.7.2-next.0
  - @features/flow-pay-card-widget@0.6.1-next.0
  - @features/flow-pay-contact@0.7.1-next.0
  - @features/flow-pay-deposit@0.6.1-next.0
  - @features/flow-pay-request@0.9.1-next.0
  - @features/platform-app-update@0.1.0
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
  - @features/platform-aggregated-assets@0.5.8-next.0
  - @features/platform-content-ab-tests@0.2.2-next.0
  - @domain/entity-account-alias@0.1.2-next.0
  - @domain/entity-starred-account@0.0.3-next.0

## 4.25.0

### Minor Changes

- [#23341](https://github.com/LedgerHQ/ledger-live/pull/23341) [`a86963c`](https://github.com/LedgerHQ/ledger-live/commit/a86963c2401573e3d5fef6b9623bae1e23126178) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the `accountDetail` feature flag (with `excludedCurrencyIds`) for the new Account Detail page and send its state to analytics.

- [#23367](https://github.com/LedgerHQ/ledger-live/pull/23367) [`bc0a9e1`](https://github.com/LedgerHQ/ledger-live/commit/bc0a9e149eef9dc38769df14dadc46ff115e7c1b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail page shell behind the `accountDetail` flag: `/account` routes switch per account to the new page (token sub-accounts redirect to their parent), the legacy page otherwise.

- [#23381](https://github.com/LedgerHQ/ledger-live/pull/23381) [`755532d`](https://github.com/LedgerHQ/ledger-live/commit/755532d67c3b03f886c08fe297bce61ccf8df5de) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail header on LWD: back button, account name, shortened address with the network icon, and an "Account settings" button.

- [#23401](https://github.com/LedgerHQ/ledger-live/pull/23401) [`0c0f9b2`](https://github.com/LedgerHQ/ledger-live/commit/0c0f9b2634a979bd97df53ff8cc85a6a86f736f0) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail settings dialog on LWD: the settings button opens the account settings menu and the remove account confirmation.

- [#23463](https://github.com/LedgerHQ/ledger-live/pull/23463) [`68c2837`](https://github.com/LedgerHQ/ledger-live/commit/68c2837d114092c6f421cfe5d5a97ce48d69667c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Change the account name from the LWD Account Detail settings dialog: new change name step (back to the menu, name field, Change name button), disabled while accounts are syncing.

- [#23486](https://github.com/LedgerHQ/ledger-live/pull/23486) [`ec7b8b9`](https://github.com/LedgerHQ/ledger-live/commit/ec7b8b9f1c0821ffb9973a174bc2f693719215ab) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the advanced logs from the LWD Account Detail settings dialog: new advanced logs step (back to the menu, derivation tip, sync date, account JSON, Copy logs with a Copied state).

- [#23496](https://github.com/LedgerHQ/ledger-live/pull/23496) [`914c8b7`](https://github.com/LedgerHQ/ledger-live/commit/914c8b74e3baeb9aaf9ac086ead5a6369d0fd5cf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Show the assets of the account on the LWD Account Detail page: native coin and tokens with balance, value and trend, sorted by value. The assets table moves to `mvvm/components/AssetsTable` and can hide its price column.

- [#23412](https://github.com/LedgerHQ/ledger-live/pull/23412) [`7644e3f`](https://github.com/LedgerHQ/ledger-live/commit/7644e3fb6195adceaf9e2f6cb1f527cd0f5bc33b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Transactions section to the LWD Account Detail page: the 3 latest operations of the account and its tokens, opening the full history scoped to the account. The Asset Detail section now uses the same shared component.

- [#23322](https://github.com/LedgerHQ/ledger-live/pull/23322) [`1349df3`](https://github.com/LedgerHQ/ledger-live/commit/1349df3f6e9a27eeecc8495ca99a453341d7bf70) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Extract the Contact Detail journey into `@features/flow-contacts-detail` so Desktop and Mobile can reuse it, while the Contacts aggregate keeps cross-journey orchestration

- [#23004](https://github.com/LedgerHQ/ledger-live/pull/23004) [`505eea9`](https://github.com/LedgerHQ/ledger-live/commit/505eea91332a042c158fdca7a36ebeddff379da3) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix a second account drawer opening in Swap when the receive token is a token the user does not hold yet. The parent account is now sent with `toTokenId` instead of the unresolvable synthetic token account, so the Swap live app builds the token account itself.

- [#23346](https://github.com/LedgerHQ/ledger-live/pull/23346) [`80a62ae`](https://github.com/LedgerHQ/ledger-live/commit/80a62ae9b54253c0059abf236ca486f8a6bbc9ca) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Show perps deposit device errors with the new error state and a retry.

- [#23195](https://github.com/LedgerHQ/ledger-live/pull/23195) [`490496e`](https://github.com/LedgerHQ/ledger-live/commit/490496e5eb52c62830b8e843c21c14662404b89e) Thanks [@cted-ledger](https://github.com/cted-ledger)! - zcash: the spendable-balance warning no longer quotes a wait time that changes with the block spacing

- [#23344](https://github.com/LedgerHQ/ledger-live/pull/23344) [`e15a91d`](https://github.com/LedgerHQ/ledger-live/commit/e15a91dca7d490f5c8d6d0dfdc8152a6f6e7ef0b) Thanks [@cted-ledger](https://github.com/cted-ledger)! - give zcash testnet accounts the zcash screens and shielded sync, by recognising every zcash currency rather than the mainnet id only

- [#23391](https://github.com/LedgerHQ/ledger-live/pull/23391) [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9) Thanks [@thesan](https://github.com/thesan)! - Resolve the app configuration once, when the store is created, with `resolveAppConfig` from `@shared/app-config`. Keycloak is the first service to read it: its base URL comes from the `ledgerKeyRing` switch, which resolves to the option persisted under `appConfigSelections`, or to the `CONFIG_PROFILE` of the build's `.env` file: `staging` for dev, adhoc and nightly builds, `prod` for prerelease and release builds. The configuration stays the same for the whole session, by design: a new selection applies after an app reload. `@shared/env` drops the `LEDGER_AUTH_*` definitions.

- [#23485](https://github.com/LedgerHQ/ledger-live/pull/23485) [`623f8e6`](https://github.com/LedgerHQ/ledger-live/commit/623f8e6181d92aed3a49aa993be9d4fe0bbd8e39) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` drops the `authEnvironment` slice: Keycloak reads its base URL from the app config, so nothing reads it any more.

- [#23283](https://github.com/LedgerHQ/ledger-live/pull/23283) [`d2b8471`](https://github.com/LedgerHQ/ledger-live/commit/d2b84711b137f42930f006f7a079fc104c92633d) Thanks [@cted-ledger](https://github.com/cted-ledger)! - take the zcash account type from coin-zcash instead of the bitcoin family types

- [#23385](https://github.com/LedgerHQ/ledger-live/pull/23385) [`2ec955a`](https://github.com/LedgerHQ/ledger-live/commit/2ec955a5928085cff093d5c9a167f2761a055dcc) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the shared Account Detail settings contents: settings menu, advanced logs (with copy) and remove account confirmation, plus `buildAdvancedLogs`.

- [#23450](https://github.com/LedgerHQ/ledger-live/pull/23450) [`b0c722a`](https://github.com/LedgerHQ/ledger-live/commit/b0c722adc2665c1552b787636292314d03734c0b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail change name screen on LWM, opened from the settings sheet once it has closed (keeps the name field focused). Long account names are truncated in the settings menu.

- [#23435](https://github.com/LedgerHQ/ledger-live/pull/23435) [`e4e90c0`](https://github.com/LedgerHQ/ledger-live/commit/e4e90c06160288d2b6aa70706b741c410b413af6) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the Account Detail advanced logs screen on LWM, opened from the settings sheet. Copy logs now shows a "Copied" state for 2 seconds.

- [#23417](https://github.com/LedgerHQ/ledger-live/pull/23417) [`56c8c10`](https://github.com/LedgerHQ/ledger-live/commit/56c8c102f4d6a89e2da1c9517006bcc9f109918b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - fix(wallet-sync): show every Ledger Sync instance and scroll the list when there are many instances

- [#23390](https://github.com/LedgerHQ/ledger-live/pull/23390) [`6582ee6`](https://github.com/LedgerHQ/ledger-live/commit/6582ee63c343dd6f64a31068fddd038af4eb9bd2) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Sign Nano S transparent Zcash sends through the legacy device path when the shielded engine is on, with the inputs and fee shown at review.

- [#23429](https://github.com/LedgerHQ/ledger-live/pull/23429) [`39529a8`](https://github.com/LedgerHQ/ledger-live/commit/39529a8a0df1a57d4e75218f098a4b367452627c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Bump Lumen to lumen-design-core 0.1.32, lumen-ui-react 0.1.64, lumen-ui-rnative 0.1.67 and lumen-utils-shared 0.1.16, and migrate `Spot` to its palette API (`icon` required, `appearance="icon"` dropped, `check`/`info`/`error`/`warning`/`loader` mapped to explicit icons, `number` moved to `SpotNumber`). The devtools native jest preset now mocks `react-native-gesture-handler`, which the new lumen `Toaster` imports.

- [#23502](https://github.com/LedgerHQ/ledger-live/pull/23502) [`c32fa7b`](https://github.com/LedgerHQ/ledger-live/commit/c32fa7be07b04ef0db38e0877f18d613d32d087e) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Open the Account settings dialog from the Crypto addresses rows when the Account Detail page is enabled for the account's currency; other rows keep the Edit name button. New `AccountSettings` component (web): the settings logic lives in the package and the app only provides an `AccountSettingsAdapter` (account name, rename, sync state, locale, derivation tag).

- [#23489](https://github.com/LedgerHQ/ledger-live/pull/23489) [`53d3149`](https://github.com/LedgerHQ/ledger-live/commit/53d314969d2711da75471e7aef870038105e5092) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Keep the LWD Account Detail page header pinned at the top while scrolling, like the Asset Detail header (`PageHeader` accepts a `className`).

- [#23559](https://github.com/LedgerHQ/ledger-live/pull/23559) [`ead8b59`](https://github.com/LedgerHQ/ledger-live/commit/ead8b59eafe301b82efbe38bf6d2379b6e77b233) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Expose the recoverV2 feature flag to Mixpanel on mobile and desktop.

- [#23543](https://github.com/LedgerHQ/ledger-live/pull/23543) [`257305f`](https://github.com/LedgerHQ/ledger-live/commit/257305f907b207ac54e4e9bd9ace6a78ce554bb1) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(account-balance): add the balance entity

  Crypto balances of an account, one row per asset, keyed by AccountUUID. Both apps mount the slice. Fiat stays a view.

- [#23400](https://github.com/LedgerHQ/ledger-live/pull/23400) [`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): add the account data framework

  Kind registry and `accountData` status slice, source contract and router (ranking, batching, concurrency, pagination affinity), `fetchAccountData` / `fetchMoreAccountData` and the `useAccountData` hook. Both apps register the status slice and inject the router into the thunk `extraArgument`, with no source yet.

- [#23436](https://github.com/LedgerHQ/ledger-live/pull/23436) [`f51fe16`](https://github.com/LedgerHQ/ledger-live/commit/f51fe16f67f2c50f36d772a60121ed3d7ae12c6a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the accounts slice, keyed by AccountUUID and kept in sync with the legacy accounts

- [#23422](https://github.com/LedgerHQ/ledger-live/pull/23422) [`b97096c`](https://github.com/LedgerHQ/ledger-live/commit/b97096ca3622ffa57e76423081b8855300f7a70d) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - End the Asset Detail chart on the header price so the line matches the live spot

- [#23213](https://github.com/LedgerHQ/ledger-live/pull/23213) [`6ce41e8`](https://github.com/LedgerHQ/ledger-live/commit/6ce41e89e4af226cefdcedd53763f1b5c8988d5b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(send): add the Descriptionitem component for the new send flow

- [#23495](https://github.com/LedgerHQ/ledger-live/pull/23495) [`3c062fc`](https://github.com/LedgerHQ/ledger-live/commit/3c062fccd90c705eee581800c0dd416f1b61ebe2) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(analytics): add the `blockchainWithFunds` user property (blockchain names, e.g. Arbitrum) next to `accountsWithFunds`, which reports the native ticker (ETH for L2s)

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

- [#23353](https://github.com/LedgerHQ/ledger-live/pull/23353) [`48d5c85`](https://github.com/LedgerHQ/ledger-live/commit/48d5c8543e70d0e4ee2fa30ea12590439f01f510) Thanks [@LL782](https://github.com/LL782)! - Remove the legacy `ofacGeoBlockApi` after Desktop and Mobile use `@features/flow-app-availability`

- [#23421](https://github.com/LedgerHQ/ledger-live/pull/23421) [`cb527aa`](https://github.com/LedgerHQ/ledger-live/commit/cb527aafdf311c6764a14d931bdb49d2bae6afcd) Thanks [@ysitbon](https://github.com/ysitbon)! - fix(desktop): persist the CAL token cache again

  The persistence middleware matched CAL actions on the hardcoded `cryptoAssetsApi/` prefix, which stopped matching when the CAL api moved to the `calApi` reducer path. It now derives the prefix from `cryptoAssetsApi.reducerPath`.

- [#23365](https://github.com/LedgerHQ/ledger-live/pull/23365) [`c3e735a`](https://github.com/LedgerHQ/ledger-live/commit/c3e735ae6199bba5d1c1e45e6fbc455cb18d8602) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Run desktop E2E against Speculinho (remote Speculos). The app passes the Speculos address and session token to its Speculos transport at each open, and exposes `window.ledger.setSpeculosTarget` so a relaunched remote device (new URL and token) reaches the running app. The full desktop suite uses Speculinho, the smoke job does once its caller passes `SPECULINHO_URL`, and failed tests attach the Speculinho logs.

- [#23518](https://github.com/LedgerHQ/ledger-live/pull/23518) [`03274f1`](https://github.com/LedgerHQ/ledger-live/commit/03274f1c639bc9f50bafd53dfa136b5b1844f734) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump firebase from 9.23.0 to 12.19.0

- [#23376](https://github.com/LedgerHQ/ledger-live/pull/23376) [`4ee8f78`](https://github.com/LedgerHQ/ledger-live/commit/4ee8f78997ca79d841bf0ba5642a4f2229cdbc46) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Add a balance type sync step to the new send flow, used by Aleo to refresh private records after the pool pick

- [#23360](https://github.com/LedgerHQ/ledger-live/pull/23360) [`a782d57`](https://github.com/LedgerHQ/ledger-live/commit/a782d57262cda0475c54417c8b769955df316e78) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Move the desktop Fear and Greed UI into the flow package

- [#22508](https://github.com/LedgerHQ/ledger-live/pull/22508) [`ad58765`](https://github.com/LedgerHQ/ledger-live/commit/ad58765b6151457022f8587d6ddcad3325ce96ac) Thanks [@pawell24](https://github.com/pawell24)! - fix(filecoin): open transactions on Blockscout from operation details

  Blockscout identifies a Filecoin message by its Ethereum-style hash, so the explorer link is now
  built from the message CID's digest instead of the CID itself.

- [#23423](https://github.com/LedgerHQ/ledger-live/pull/23423) [`c61cbe8`](https://github.com/LedgerHQ/ledger-live/commit/c61cbe8c4c383ff720812398f58907b5b6c3e982) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - fix(portfolio): show the Market 24h variation on assets whose balance did not change over the day (LIVE-39259)

- [#23389](https://github.com/LedgerHQ/ledger-live/pull/23389) [`03f4e70`](https://github.com/LedgerHQ/ledger-live/commit/03f4e70f38efc9362beae2e8ef12567cced3d3c6) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Extract address deletion into `@features/flow-contacts-delete-address` so Desktop and Mobile can reuse it without going through Contact Detail. Confirmation UI stays in `@features/platform-contacts`. Apps still own modal mounting, navigation, translations, and analytics.

- [#23459](https://github.com/LedgerHQ/ledger-live/pull/23459) [`2f9b7e9`](https://github.com/LedgerHQ/ledger-live/commit/2f9b7e97b8afee033e5fa194c5ca40a1f82a9b89) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): full sync source on AccountBridge, serving no kind yet

- [#23270](https://github.com/LedgerHQ/ledger-live/pull/23270) [`8c5a730`](https://github.com/LedgerHQ/ledger-live/commit/8c5a730bd1e38e9305a1e99177b42e12011cd79f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove the dev-only BYPASS_CORS workaround

- [#23058](https://github.com/LedgerHQ/ledger-live/pull/23058) [`214f7f1`](https://github.com/LedgerHQ/ledger-live/commit/214f7f183ea42a7b37663251db944ad61a3ad799) Thanks [@ishaba](https://github.com/ishaba)! - feat(tron): track the sponsored send funnel in Segment

- [#23240](https://github.com/LedgerHQ/ledger-live/pull/23240) [`ed10647`](https://github.com/LedgerHQ/ledger-live/commit/ed10647dedd2642ac5316f89595b618180097e33) Thanks [@dgreen-ledger](https://github.com/dgreen-ledger)! - feat(onboarding): show the onboarding warning modal on touchscreen devices

- [#23247](https://github.com/LedgerHQ/ledger-live/pull/23247) [`c18097b`](https://github.com/LedgerHQ/ledger-live/commit/c18097b2ae6fb06a530dc8a29fbfaac99ad7e942) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Load the market list with an RTK infinite query instead of React Query.

- [#23239](https://github.com/LedgerHQ/ledger-live/pull/23239) [`ade02b9`](https://github.com/LedgerHQ/ledger-live/commit/ade02b942ed12320573f0dab67f0a286b4c47533) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Aleo new send flow descriptor and extended self transfer flow

- [#23425](https://github.com/LedgerHQ/ledger-live/pull/23425) [`8ebcf5c`](https://github.com/LedgerHQ/ledger-live/commit/8ebcf5c5507558750fb9f7980e9de4f0f5a637ce) Thanks [@vtaranushenko-ext-ledger](https://github.com/vtaranushenko-ext-ledger)! - Aleo estimated signing time row on the new send flow Amount step

- [#23151](https://github.com/LedgerHQ/ledger-live/pull/23151) [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show and export QA onboarding logs with the device answers and the machine context, and toggle the deviceOnboarding flag from the devtool

- [#23234](https://github.com/LedgerHQ/ledger-live/pull/23234) [`c2c2f0a`](https://github.com/LedgerHQ/ledger-live/commit/c2c2f0a1b289dcef8e51f45ef6fe3c9f8418f045) Thanks [@LL782](https://github.com/LL782)! - Gate desktop launch on the shared app availability flow

- [#23510](https://github.com/LedgerHQ/ledger-live/pull/23510) [`cc970db`](https://github.com/LedgerHQ/ledger-live/commit/cc970db42cb0da0d21c6d862ac0eb5d3886bc80b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace unmaintained listr with a minimal task runner in the dist script

- [#23102](https://github.com/LedgerHQ/ledger-live/pull/23102) [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280) Thanks [@sarneijim](https://github.com/sarneijim)! - Move the shared device onboarding machine to features/platform

- [#23509](https://github.com/LedgerHQ/ledger-live/pull/23509) [`3df619d`](https://github.com/LedgerHQ/ledger-live/commit/3df619dafffd7aea45cacb18d705aa291c4dcb47) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused allure-commandline dependency

- [#23503](https://github.com/LedgerHQ/ledger-live/pull/23503) [`bd6dbc5`](https://github.com/LedgerHQ/ledger-live/commit/bd6dbc515c1f64214be60c76498452ff9bd2e119) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Allow Aleo token accounts to self-transfer between their public and private balances in the new send flow

- [#22782](https://github.com/LedgerHQ/ledger-live/pull/22782) [`014d4fd`](https://github.com/LedgerHQ/ledger-live/commit/014d4fd1d40ac1de41e55b0fb0bcef19be148367) Thanks [@KVNLS](https://github.com/KVNLS)! - Run the desktop renderer with `contextIsolation` and `sandbox` enabled, and without `nodeIntegration`.

  Previously any XSS, Live App escape or compromised dependency executing in the renderer had full Node available: `child_process`, arbitrary filesystem access, and unrestricted access to the account database files. The renderer now has none of that. It runs in its own JavaScript world inside an OS-level sandbox, and reaches the main process only through the allow-listed preload bridge, which exposes one method per operation rather than a generic `invoke(channel, ...)` passthrough. The renderer can still read and write its own `app` data through the bridge, as it must to work, and password attempts against the database are throttled in the main process; making encrypted fields unreadable while the app is locked is a separate follow-up.

  Live App `<webview>`s are checked before they are created: isolation, sandbox and web security are pinned, only the two webview preloads are accepted, and a disallowed `src` scheme blocks the webview. They also can no longer load local files, which the renderer could otherwise read back through `webview.loadURL()`.

  The three flags have to move together: `sandbox` has defaulted to true since Electron 20 and is auto-disabled only by `nodeIntegration`, so changing that one alone would silently sandbox the renderer _and_ strip Node from the preload.

  No data migration: `localStorage` is keyed by an origin that does not change, and both `app.json` and `lld.json` live in the main process either way.

- [#23550](https://github.com/LedgerHQ/ledger-live/pull/23550) [`589bae3`](https://github.com/LedgerHQ/ledger-live/commit/589bae35869b822c6337dd99b15f474119ea828c) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Revert the network selection when swapping from Market (#23182, #23299).

- [#23226](https://github.com/LedgerHQ/ledger-live/pull/23226) [`dd34e1b`](https://github.com/LedgerHQ/ledger-live/commit/dd34e1b8929faff2869d6d3a2366acc16c649229) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Shorten the device intent executor component names

- [#23003](https://github.com/LedgerHQ/ledger-live/pull/23003) [`57b4652`](https://github.com/LedgerHQ/ledger-live/commit/57b4652a1d0ae95af20419210139039642cedb9c) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Adapt to `@ledgerhq/coin-evm` 15

- [#23261](https://github.com/LedgerHQ/ledger-live/pull/23261) [`02b383b`](https://github.com/LedgerHQ/ledger-live/commit/02b383b7d11352d121556bb6f0a076c2b960b9eb) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add a withdraw icon to the earn action confirmation dialog, a `custom.dialog.menu` action menu dialog on desktop for the Earn "Earn more" / "Withdraw all" choice, and the `earnWithdrawV2` feature flag that gates the Earn full withdraw flow

### Patch Changes

- Updated dependencies [[`a86963c`](https://github.com/LedgerHQ/ledger-live/commit/a86963c2401573e3d5fef6b9623bae1e23126178), [`68c2837`](https://github.com/LedgerHQ/ledger-live/commit/68c2837d114092c6f421cfe5d5a97ce48d69667c), [`ec7b8b9`](https://github.com/LedgerHQ/ledger-live/commit/ec7b8b9f1c0821ffb9973a174bc2f693719215ab), [`1349df3`](https://github.com/LedgerHQ/ledger-live/commit/1349df3f6e9a27eeecc8495ca99a453341d7bf70), [`c9beaff`](https://github.com/LedgerHQ/ledger-live/commit/c9beaff3b51d3a50f310be73a830bf6e944e61fa), [`4831311`](https://github.com/LedgerHQ/ledger-live/commit/4831311fd859631a9248441e469f52c18fb42c52), [`9365d3a`](https://github.com/LedgerHQ/ledger-live/commit/9365d3ad499ac5c80d445e7816c30adbfe05ffd8), [`e15a91d`](https://github.com/LedgerHQ/ledger-live/commit/e15a91dca7d490f5c8d6d0dfdc8152a6f6e7ef0b), [`d6ab47c`](https://github.com/LedgerHQ/ledger-live/commit/d6ab47c28339866ad88ef0deba75d314c2f6c4f0), [`393a02a`](https://github.com/LedgerHQ/ledger-live/commit/393a02a42be9f0410b75c0c34203915bcde27e43), [`ef80ee4`](https://github.com/LedgerHQ/ledger-live/commit/ef80ee46eb564e25090ce08d8459212739158117), [`d1fb4fd`](https://github.com/LedgerHQ/ledger-live/commit/d1fb4fd3b5cdd83eaf479f9d09dca154099c90b4), [`a6e1e6a`](https://github.com/LedgerHQ/ledger-live/commit/a6e1e6a6049d43228224aba5df18ca3eab873b62), [`b641da8`](https://github.com/LedgerHQ/ledger-live/commit/b641da86d889e6e81278c5af70b16da216a19f92), [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9), [`623f8e6`](https://github.com/LedgerHQ/ledger-live/commit/623f8e6181d92aed3a49aa993be9d4fe0bbd8e39), [`d2b8471`](https://github.com/LedgerHQ/ledger-live/commit/d2b84711b137f42930f006f7a079fc104c92633d), [`d2b8471`](https://github.com/LedgerHQ/ledger-live/commit/d2b84711b137f42930f006f7a079fc104c92633d), [`6032338`](https://github.com/LedgerHQ/ledger-live/commit/60323388dea6a0957aa836c73657b58d26765321), [`2ec955a`](https://github.com/LedgerHQ/ledger-live/commit/2ec955a5928085cff093d5c9a167f2761a055dcc), [`b0c722a`](https://github.com/LedgerHQ/ledger-live/commit/b0c722adc2665c1552b787636292314d03734c0b), [`e4e90c0`](https://github.com/LedgerHQ/ledger-live/commit/e4e90c06160288d2b6aa70706b741c410b413af6), [`05e5823`](https://github.com/LedgerHQ/ledger-live/commit/05e58230918a0d271774998c7bede69c88e6a186), [`6b23210`](https://github.com/LedgerHQ/ledger-live/commit/6b232105c11b8b8b86fcb6a715ef19a0b3453b74), [`bef895f`](https://github.com/LedgerHQ/ledger-live/commit/bef895fca53783545c564e6842b9069f936becf5), [`6582ee6`](https://github.com/LedgerHQ/ledger-live/commit/6582ee63c343dd6f64a31068fddd038af4eb9bd2), [`722c6f3`](https://github.com/LedgerHQ/ledger-live/commit/722c6f312e9fd8c33c932ef2f4df15d9062ade31), [`39529a8`](https://github.com/LedgerHQ/ledger-live/commit/39529a8a0df1a57d4e75218f098a4b367452627c), [`c32fa7b`](https://github.com/LedgerHQ/ledger-live/commit/c32fa7be07b04ef0db38e0877f18d613d32d087e), [`ead8b59`](https://github.com/LedgerHQ/ledger-live/commit/ead8b59eafe301b82efbe38bf6d2379b6e77b233), [`257305f`](https://github.com/LedgerHQ/ledger-live/commit/257305f907b207ac54e4e9bd9ace6a78ce554bb1), [`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c), [`f51fe16`](https://github.com/LedgerHQ/ledger-live/commit/f51fe16f67f2c50f36d772a60121ed3d7ae12c6a), [`fc846e5`](https://github.com/LedgerHQ/ledger-live/commit/fc846e53bbe5023223aa847b6e00b68fb22ace4a), [`b97096c`](https://github.com/LedgerHQ/ledger-live/commit/b97096ca3622ffa57e76423081b8855300f7a70d), [`b79ccab`](https://github.com/LedgerHQ/ledger-live/commit/b79ccab839cc7916ff3ecd910479904f87a6e59d), [`7b3040a`](https://github.com/LedgerHQ/ledger-live/commit/7b3040ad872c183fd2beb81a965037b5310ab87a), [`b599cb2`](https://github.com/LedgerHQ/ledger-live/commit/b599cb25afbc5ce2dbdcd0cc1b6126a49bba8068), [`3c062fc`](https://github.com/LedgerHQ/ledger-live/commit/3c062fccd90c705eee581800c0dd416f1b61ebe2), [`a5a6fa6`](https://github.com/LedgerHQ/ledger-live/commit/a5a6fa6267d17dcb3843358cd5b1f3b42e91ea4c), [`de8fe99`](https://github.com/LedgerHQ/ledger-live/commit/de8fe99f01d9d6248437fc8a914f12fc83d6e470), [`3527dbc`](https://github.com/LedgerHQ/ledger-live/commit/3527dbc69a05745b272741566b20634d79462cb8), [`80f99a8`](https://github.com/LedgerHQ/ledger-live/commit/80f99a819b13d3ec2bd39d896de46e0a433b9954), [`19e5335`](https://github.com/LedgerHQ/ledger-live/commit/19e5335bcb3d6017d6c875fc1fd66704f0f5a8be), [`87b812e`](https://github.com/LedgerHQ/ledger-live/commit/87b812eb975719f788abb4fd315b6229259e8d6e), [`7da1ea9`](https://github.com/LedgerHQ/ledger-live/commit/7da1ea9534a1bdde063e31545363a27f0fdf5abb), [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574), [`2f9c159`](https://github.com/LedgerHQ/ledger-live/commit/2f9c1598145b8a7dadab43b12a5deb4ab9dc91c9), [`a654488`](https://github.com/LedgerHQ/ledger-live/commit/a654488d68942852ffa880a60ae674ff44a18918), [`6abfd98`](https://github.com/LedgerHQ/ledger-live/commit/6abfd98fd3d0359864687b2fc125390f3643a6db), [`2621f1e`](https://github.com/LedgerHQ/ledger-live/commit/2621f1ebe6c1a8f8cff0a797740771ae5fc084be), [`3ad1a61`](https://github.com/LedgerHQ/ledger-live/commit/3ad1a619eb1244d9adb8e4e67c250a2687716175), [`bcf98ff`](https://github.com/LedgerHQ/ledger-live/commit/bcf98ffbb1d119fba86c53e4c005abdad251b62a), [`75498cf`](https://github.com/LedgerHQ/ledger-live/commit/75498cf55065bccf17d09b780866ae031c01701a), [`ad6aad8`](https://github.com/LedgerHQ/ledger-live/commit/ad6aad8eec3a718da9359ad683350360f745d0d5), [`47e5b74`](https://github.com/LedgerHQ/ledger-live/commit/47e5b740cf64f177fd1cbbfa7f5bf74de3d45661), [`48d5c85`](https://github.com/LedgerHQ/ledger-live/commit/48d5c8543e70d0e4ee2fa30ea12590439f01f510), [`ff33162`](https://github.com/LedgerHQ/ledger-live/commit/ff331621a49337b1065c373f16aa479fa0ab5c8b), [`5e9a60a`](https://github.com/LedgerHQ/ledger-live/commit/5e9a60ac27b41be43d1ea24b0d11acec92260c49), [`7e54483`](https://github.com/LedgerHQ/ledger-live/commit/7e544837b934b55e0743faaabacfc89d922e9435), [`4ee8f78`](https://github.com/LedgerHQ/ledger-live/commit/4ee8f78997ca79d841bf0ba5642a4f2229cdbc46), [`e5762fc`](https://github.com/LedgerHQ/ledger-live/commit/e5762fc3dc7bb36007c8133efefeeb6523cebf05), [`a782d57`](https://github.com/LedgerHQ/ledger-live/commit/a782d57262cda0475c54417c8b769955df316e78), [`a02d06c`](https://github.com/LedgerHQ/ledger-live/commit/a02d06c1556ac855233d3b9b427cd812628a7aba), [`ad58765`](https://github.com/LedgerHQ/ledger-live/commit/ad58765b6151457022f8587d6ddcad3325ce96ac), [`c61cbe8`](https://github.com/LedgerHQ/ledger-live/commit/c61cbe8c4c383ff720812398f58907b5b6c3e982), [`03f4e70`](https://github.com/LedgerHQ/ledger-live/commit/03f4e70f38efc9362beae2e8ef12567cced3d3c6), [`2f9b7e9`](https://github.com/LedgerHQ/ledger-live/commit/2f9b7e97b8afee033e5fa194c5ca40a1f82a9b89), [`ff14496`](https://github.com/LedgerHQ/ledger-live/commit/ff14496257201991b52f0dd140e351fca3e84d4d), [`c9c482e`](https://github.com/LedgerHQ/ledger-live/commit/c9c482e9d4ec30bb05e60d00548c471f2d124163), [`e66d21e`](https://github.com/LedgerHQ/ledger-live/commit/e66d21ea7ccb706d718703b69d2133ede3294c1a), [`4fd1ebc`](https://github.com/LedgerHQ/ledger-live/commit/4fd1ebc94718ead589f235824f0440803341feb9), [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711), [`214f7f1`](https://github.com/LedgerHQ/ledger-live/commit/214f7f183ea42a7b37663251db944ad61a3ad799), [`ed10647`](https://github.com/LedgerHQ/ledger-live/commit/ed10647dedd2642ac5316f89595b618180097e33), [`c18097b`](https://github.com/LedgerHQ/ledger-live/commit/c18097b2ae6fb06a530dc8a29fbfaac99ad7e942), [`ade02b9`](https://github.com/LedgerHQ/ledger-live/commit/ade02b942ed12320573f0dab67f0a286b4c47533), [`bcea51b`](https://github.com/LedgerHQ/ledger-live/commit/bcea51b0b2c9ef09b9e068f97ed3c67a0e45e188), [`2e198e2`](https://github.com/LedgerHQ/ledger-live/commit/2e198e2394723873a79e56635cfe21a2ab763454), [`3fadda7`](https://github.com/LedgerHQ/ledger-live/commit/3fadda73d3131279b8a318cf15a29778f62d15cd), [`8daaded`](https://github.com/LedgerHQ/ledger-live/commit/8daaded1316cb30dc1b3a8634301acc176ca97af), [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1), [`98c994b`](https://github.com/LedgerHQ/ledger-live/commit/98c994bc1f46a03366096531afac2471f07f397b), [`9887c8f`](https://github.com/LedgerHQ/ledger-live/commit/9887c8ffdb22ba87ccce7e8f1780e91ac78af640), [`df2068c`](https://github.com/LedgerHQ/ledger-live/commit/df2068c73926db98e3d0073abf3606db0df878eb), [`6639142`](https://github.com/LedgerHQ/ledger-live/commit/6639142cc619d0758ba7873dafbc3e32944f250f), [`96f2f30`](https://github.com/LedgerHQ/ledger-live/commit/96f2f30c368cf471698d4b48b18ac33a57c7b19a), [`2cd35c5`](https://github.com/LedgerHQ/ledger-live/commit/2cd35c5e21a9dfe58ca58349280f33266143ca51), [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280), [`307d5c0`](https://github.com/LedgerHQ/ledger-live/commit/307d5c0da2fc42ee1699e6b48073255276456dd6), [`37a49df`](https://github.com/LedgerHQ/ledger-live/commit/37a49df18649912157d8f269c3b4153d54b7817e), [`bd6dbc5`](https://github.com/LedgerHQ/ledger-live/commit/bd6dbc515c1f64214be60c76498452ff9bd2e119), [`0ace271`](https://github.com/LedgerHQ/ledger-live/commit/0ace2718ac29bc9926858af41424177ff3363d47), [`ca063c4`](https://github.com/LedgerHQ/ledger-live/commit/ca063c4cfad79f12118c5af5bc0ef323857f90bd), [`2c6e74a`](https://github.com/LedgerHQ/ledger-live/commit/2c6e74a12a542cb47507ec98ae85ace8fa526171), [`e345c82`](https://github.com/LedgerHQ/ledger-live/commit/e345c829b04e28d489b9cf4d8384ed57dbad0321), [`fb0ac6a`](https://github.com/LedgerHQ/ledger-live/commit/fb0ac6ab7d2e2b8c41c7b012b563c1286313ca70), [`696357f`](https://github.com/LedgerHQ/ledger-live/commit/696357f754751853758d67c88bf34df9302b9b97), [`a8d48a9`](https://github.com/LedgerHQ/ledger-live/commit/a8d48a97f1bae0c2adad5d2790c9cc8ab5d7c2b0), [`ed89930`](https://github.com/LedgerHQ/ledger-live/commit/ed89930df1e705c535e5c4cccd62033654f5a145), [`0d5c35d`](https://github.com/LedgerHQ/ledger-live/commit/0d5c35d9f29e17c3ad7bcb7632dcaea83d47e7d3), [`57b4652`](https://github.com/LedgerHQ/ledger-live/commit/57b4652a1d0ae95af20419210139039642cedb9c), [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083), [`06b6724`](https://github.com/LedgerHQ/ledger-live/commit/06b672492a5c6a60c7ad181710a2411744c43d3f), [`4905dd1`](https://github.com/LedgerHQ/ledger-live/commit/4905dd1fc2625a07d2aa4e73461a12875466bbd6), [`02b383b`](https://github.com/LedgerHQ/ledger-live/commit/02b383b7d11352d121556bb6f0a076c2b960b9eb)]:
  - @shared/feature-flags@0.27.0
  - @features/flow-account-detail-settings@0.1.0
  - @features/flow-contacts-detail@0.2.0
  - @features/flow-contacts@0.15.0
  - @features/flow-pay-contact@0.7.0
  - @ledgerhq/coin-concordium@1.6.0
  - @ledgerhq/coin-zcash@1.0.0
  - @ledgerhq/live-common@38.4.0
  - @domain/entity-currency-crypto@0.16.0
  - @shared/app-config@0.1.0
  - @shared/env@0.11.0
  - @shared/auth@0.7.0
  - @ledgerhq/coin-bitcoin@1.0.0
  - @features/flow-account-detail@0.1.0
  - @features/flow-pay-card-details@0.8.0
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
  - @ledgerhq/wallet-btc@1.0.0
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
  - @features/platform-app-update@0.1.0
  - @features/platform-device-onboarding@0.2.0
  - @devtools/bindings@0.12.0
  - @ledgerhq/coin-casper@3.6.0
  - @ledgerhq/live-dmk-speculos@0.12.0
  - @features/flow-app-availability@0.2.0
  - @ledgerhq/live-dmk-shared@0.36.0
  - @ledgerhq/live-dmk-desktop@0.25.0
  - @ledgerhq/coin-canton@1.5.0
  - @features/flow-large-screen-upsell@2.2.3
  - @features/flow-pay-feature-tour@0.8.1
  - @features/platform-feature-flags@0.9.1
  - @features/platform-feature-flags-firebase@0.1.1
  - @features/flow-pay-bank-transfer@0.4.1
  - @features/flow-pay-card-auth@0.10.1
  - @ledgerhq/asset-detail@0.12.1
  - @ledgerhq/live-send@0.1.4
  - @domain/api-aggregated-assets@0.6.1
  - @domain/api-currency-token@0.6.5
  - @domain/api-market-countervalues@0.2.1
  - @domain/entity-contact@0.12.1
  - @domain/entity-currency@0.4.7
  - @domain/entity-currency-token@0.5.6
  - @ledgerhq/asset-aggregation@0.18.1
  - @ledgerhq/coin-cardano@2.0.1
  - @ledgerhq/live-wallet@1.1.7
  - @ledgerhq/wallet-analytics@0.5.2
  - @ledgerhq/wallet-pnl@0.8.1
  - @features/platform-aggregated-assets@0.5.7
  - @features/platform-env@0.4.3
  - @ledgerhq/transaction-observability@0.5.1
  - @shared/api-services@0.10.1
  - @features/flow-pay-card@0.7.1
  - @devtools/transport-panel@0.7.0
  - @domain/entity-account-alias@0.1.1
  - @domain/entity-account-name@0.2.3
  - @domain/entity-starred-account@0.0.2
  - @ledgerhq/live-signer-evm@0.24.2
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

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/coin-zcash@1.0.0-next.1
  - @ledgerhq/live-common@38.4.0-next.2
  - @ledgerhq/asset-detail@0.12.1-next.2
  - @ledgerhq/live-dmk-desktop@0.25.0-next.2
  - @ledgerhq/live-send@0.1.4-next.2

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
