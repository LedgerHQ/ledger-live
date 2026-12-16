# @devtools/bindings

## 0.20.0

### Minor Changes

- [#26096](https://github.com/LedgerHQ/ledger-live/pull/26096) [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Move the scan policy and the account candidate from @domain/entity-derivation to @features/platform-account-discovery, and name the candidate's mode legacyDerivationMode

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885), [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @shared/feature-flags@0.35.0
  - @features/platform-device-onboarding@0.10.0
  - @features/platform-account-discovery@0.4.0
  - @devtools/account-discovery@0.4.0
  - @domain/entity-account@0.7.0
  - @features/platform-device-intent@5.7.0
  - @shared/api-services@0.16.0
  - @features/platform-intent-wallet-sync@0.5.0
  - @devtools/registry@0.13.0
  - @domain/entity-currency-crypto@0.23.0
  - @domain/entity-derivation-path@0.5.0
  - @domain/entity-account-name@0.7.0
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-gate@0.3.0
  - @features/flow-receive@0.6.0
  - @domain/entity-account-descriptor@0.10.0
  - @domain/entity-account-receive@0.3.0
  - @domain/api-account-data@0.9.0
  - @features/flow-pay-feature-tour@0.11.3
  - @features/platform-contacts@0.14.1
  - @features/platform-currencies@0.16.1
  - @features/platform-feature-flags@0.13.4
  - @features/flow-pay-card-auth@0.15.1
  - @features/flow-pay-card-widget@0.9.1
  - @features/flow-predictions@0.5.2
  - @domain/entity-account-balance@0.5.1
  - @domain/entity-account-balance-history@0.4.2
  - @domain/entity-account-context@0.2.2
  - @domain/entity-account-data@0.7.2
  - @domain/entity-account-operation@0.5.1
  - @domain/entity-account-staking@0.2.1
  - @features/platform-account-source-portfolio@0.3.1
  - @domain/api-account-portfolio@0.3.3
  - @domain/entity-contact@0.14.1
  - @features/platform-intent-scan-accounts@0.3.1
  - @features/platform-predictions@0.5.1
  - @domain/api-card-management@0.10.3
  - @domain/api-currency-token@0.9.3
  - @features/platform-card@0.10.4
  - @devtools/intent-wallet-sync@0.2.2
  - @domain/entity-currency@0.5.4
  - @domain/entity-network@0.2.2
  - @features/platform-intent-complete-accounts@0.2.1
  - @features/flow-pay-card-wallets@0.7.1

## 0.20.0-next.0

### Minor Changes

- [#26096](https://github.com/LedgerHQ/ledger-live/pull/26096) [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Move the scan policy and the account candidate from @domain/entity-derivation to @features/platform-account-discovery, and name the candidate's mode legacyDerivationMode

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`f8b4053`](https://github.com/LedgerHQ/ledger-live/commit/f8b4053494cf56a8defd074ae4f730a4ec3470a5), [`de050f4`](https://github.com/LedgerHQ/ledger-live/commit/de050f44ec8d92d556e46b98b7f1f26bf851d051), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`52ee01e`](https://github.com/LedgerHQ/ledger-live/commit/52ee01e949eff2b0b83f745e14e449819be54885), [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`209ef2a`](https://github.com/LedgerHQ/ledger-live/commit/209ef2a7bd758a133a8e7eeb15015946efdaf56e), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @shared/feature-flags@0.35.0-next.0
  - @features/platform-device-onboarding@0.10.0-next.0
  - @features/platform-account-discovery@0.4.0-next.0
  - @devtools/account-discovery@0.4.0-next.0
  - @domain/entity-account@0.7.0-next.0
  - @features/platform-device-intent@5.7.0-next.0
  - @shared/api-services@0.16.0-next.0
  - @features/platform-intent-wallet-sync@0.5.0-next.0
  - @devtools/registry@0.13.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @domain/entity-derivation-path@0.5.0-next.0
  - @domain/entity-account-name@0.7.0-next.0
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-gate@0.3.0-next.0
  - @features/flow-receive@0.6.0-next.0
  - @domain/entity-account-descriptor@0.10.0-next.0
  - @domain/entity-account-receive@0.3.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @features/flow-pay-feature-tour@0.11.3-next.0
  - @features/platform-contacts@0.14.1-next.0
  - @features/platform-currencies@0.16.1-next.0
  - @features/platform-feature-flags@0.13.4-next.0
  - @features/flow-pay-card-auth@0.15.1-next.0
  - @features/flow-pay-card-widget@0.9.1-next.0
  - @features/flow-predictions@0.5.2-next.0
  - @domain/entity-account-balance@0.5.1-next.0
  - @domain/entity-account-balance-history@0.4.2-next.0
  - @domain/entity-account-context@0.2.2-next.0
  - @domain/entity-account-data@0.7.2-next.0
  - @domain/entity-account-operation@0.5.1-next.0
  - @domain/entity-account-staking@0.2.1-next.0
  - @features/platform-account-source-portfolio@0.3.1-next.0
  - @domain/api-account-portfolio@0.3.3-next.0
  - @domain/entity-contact@0.14.1-next.0
  - @features/platform-intent-scan-accounts@0.3.1-next.0
  - @features/platform-predictions@0.5.1-next.0
  - @domain/api-card-management@0.10.3-next.0
  - @domain/api-currency-token@0.9.3-next.0
  - @features/platform-card@0.10.4-next.0
  - @devtools/intent-wallet-sync@0.2.2-next.0
  - @domain/entity-currency@0.5.4-next.0
  - @domain/entity-network@0.2.2-next.0
  - @features/platform-intent-complete-accounts@0.2.1-next.0
  - @features/flow-pay-card-wallets@0.7.1-next.0

## 0.19.0

### Minor Changes

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

- [#25750](https://github.com/LedgerHQ/ledger-live/pull/25750) [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add @devtools/account-staking DevTools inspector and wire it into Desktop

- [#25758](https://github.com/LedgerHQ/ledger-live/pull/25758) [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Wallet Features developer tool into DevTools on desktop and mobile

- [#25766](https://github.com/LedgerHQ/ledger-live/pull/25766) [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Contacts developer tool into DevTools on desktop and mobile

- [#25986](https://github.com/LedgerHQ/ledger-live/pull/25986) [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the completion intent and use it for the account discovery devtool

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117), [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79), [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9), [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf), [`487a158`](https://github.com/LedgerHQ/ledger-live/commit/487a158b7d50d8f1fa8d50c53ae7f17bffd07626), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`aa519b4`](https://github.com/LedgerHQ/ledger-live/commit/aa519b45235dd67b96ace68e1f94e1ac75d9d8a9), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c), [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26), [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b), [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14), [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c), [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6), [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e), [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037), [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a), [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c)]:
  - @shared/api-services@0.15.0
  - @features/flow-pay-card-auth@0.15.0
  - @features/platform-device-onboarding@0.9.0
  - @features/flow-receive@0.5.0
  - @shared/feature-flags@0.34.0
  - @shared/env@0.15.0
  - @domain/entity-account-operation@0.5.0
  - @features/platform-account-source-portfolio@0.3.0
  - @domain/entity-account-balance@0.5.0
  - @domain/entity-account-staking@0.2.0
  - @domain/entity-account-descriptor@0.9.0
  - @domain/api-account-data@0.8.0
  - @devtools/registry@0.12.0
  - @features/platform-currencies@0.16.0
  - @domain/entity-currency-crypto@0.22.0
  - @domain/entity-account-name@0.6.0
  - @domain/entity-derivation@0.4.0
  - @domain/entity-account@0.6.0
  - @features/platform-contacts@0.14.0
  - @features/platform-intent-complete-accounts@0.2.0
  - @domain/entity-contact@0.14.0
  - @features/flow-pay-card-wallets@0.7.0
  - @features/flow-pay-card-widget@0.9.0
  - @domain/api-account-portfolio@0.3.2
  - @domain/api-card-management@0.10.2
  - @domain/api-currency-token@0.9.2
  - @features/platform-card@0.10.3
  - @features/flow-pay-feature-tour@0.11.2
  - @features/platform-feature-flags@0.13.3
  - @features/flow-predictions@0.5.1
  - @domain/entity-account-balance-history@0.4.1
  - @domain/entity-account-context@0.2.1
  - @domain/entity-account-receive@0.2.1
  - @domain/entity-account-status@0.2.1
  - @features/platform-account-discovery@0.3.1
  - @devtools/account-discovery@0.3.1
  - @domain/entity-currency@0.5.3
  - @domain/entity-network@0.2.1
  - @domain/entity-account-data@0.7.1
  - @features/flow-account-detail-analytics-notice@0.4.0

## 0.19.0-next.0

### Minor Changes

- [#25857](https://github.com/LedgerHQ/ledger-live/pull/25857) [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Rename the `newReceiveFlow` param `excludedFamilies` to `excludedCurrencyIds` and match it against the main account currency id

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

- [#25750](https://github.com/LedgerHQ/ledger-live/pull/25750) [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add @devtools/account-staking DevTools inspector and wire it into Desktop

- [#25758](https://github.com/LedgerHQ/ledger-live/pull/25758) [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Wallet Features developer tool into DevTools on desktop and mobile

- [#25766](https://github.com/LedgerHQ/ledger-live/pull/25766) [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Contacts developer tool into DevTools on desktop and mobile

- [#25986](https://github.com/LedgerHQ/ledger-live/pull/25986) [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the completion intent and use it for the account discovery devtool

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`1ee048d`](https://github.com/LedgerHQ/ledger-live/commit/1ee048df87b133fef2428074432fbcd4ef03e030), [`4ce4131`](https://github.com/LedgerHQ/ledger-live/commit/4ce41313629a5c1d122c855595caede0ca64355f), [`42cab4d`](https://github.com/LedgerHQ/ledger-live/commit/42cab4dfc75e9cdcfff6c0d104d5038f0dbc3410), [`9912269`](https://github.com/LedgerHQ/ledger-live/commit/9912269e69d94fd64bed2f81d8ad1ac7e47150e5), [`279ac19`](https://github.com/LedgerHQ/ledger-live/commit/279ac19074683b31d97f349db20f47ab7f8a4117), [`fb3f72d`](https://github.com/LedgerHQ/ledger-live/commit/fb3f72dda7364ec8528c827295b8f8a934197a79), [`e45dc47`](https://github.com/LedgerHQ/ledger-live/commit/e45dc47b63f68e9bc1d148fe5a38ed7f80f788ad), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`d275333`](https://github.com/LedgerHQ/ledger-live/commit/d27533307dc0a8935ee2feb3e06d7ee0824694e9), [`1e9ba6a`](https://github.com/LedgerHQ/ledger-live/commit/1e9ba6aedac91f94ebb35bca73bb8cf7f0e76e5f), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`31ec4f0`](https://github.com/LedgerHQ/ledger-live/commit/31ec4f005da4ec0abdec07296e45059046b95fbf), [`487a158`](https://github.com/LedgerHQ/ledger-live/commit/487a158b7d50d8f1fa8d50c53ae7f17bffd07626), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`aa519b4`](https://github.com/LedgerHQ/ledger-live/commit/aa519b45235dd67b96ace68e1f94e1ac75d9d8a9), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`1dae838`](https://github.com/LedgerHQ/ledger-live/commit/1dae83888dd27d943f1d1d94efbd395c10684a81), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`35571be`](https://github.com/LedgerHQ/ledger-live/commit/35571bec9447550fd36981c94fd0b63ba7f0601c), [`2a8b5e9`](https://github.com/LedgerHQ/ledger-live/commit/2a8b5e91c9fc17ad3ef0219be5652b7d1829ab26), [`2719b6f`](https://github.com/LedgerHQ/ledger-live/commit/2719b6f6c730731220faeddee2a01828f854878b), [`1240418`](https://github.com/LedgerHQ/ledger-live/commit/1240418d98e45139e7acfca7bc349ad5b50c621a), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`4968886`](https://github.com/LedgerHQ/ledger-live/commit/4968886aab89edf35201fce403a7f0ead7e636a1), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`2e792aa`](https://github.com/LedgerHQ/ledger-live/commit/2e792aa56eb8ee7a1f66c18e0c3ecddc8c476e14), [`5d0e3ba`](https://github.com/LedgerHQ/ledger-live/commit/5d0e3ba35d55567943deeaa78dc098fa43918c2c), [`bc1830e`](https://github.com/LedgerHQ/ledger-live/commit/bc1830e045db3cb0d1b6d522229e6630e79157e6), [`27ca322`](https://github.com/LedgerHQ/ledger-live/commit/27ca322901bff3cc9c376d93e09e86234b57f23e), [`6aa8838`](https://github.com/LedgerHQ/ledger-live/commit/6aa88388c22a79fdcd87c2ddf0dc4704cdac9037), [`b9363e4`](https://github.com/LedgerHQ/ledger-live/commit/b9363e4a0dcdb392e3cc0b8cff9ce3ec7557236e), [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb), [`557af56`](https://github.com/LedgerHQ/ledger-live/commit/557af564453116841484a81e95d07fdaddd3ba7a), [`2ee38a2`](https://github.com/LedgerHQ/ledger-live/commit/2ee38a2ecf287470f69f99dfcd8631177215ec32), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c)]:
  - @shared/api-services@0.15.0-next.0
  - @features/flow-pay-card-auth@0.15.0-next.0
  - @features/platform-device-onboarding@0.9.0-next.0
  - @features/flow-receive@0.5.0-next.0
  - @shared/feature-flags@0.34.0-next.0
  - @shared/env@0.15.0-next.0
  - @domain/entity-account-operation@0.5.0-next.0
  - @features/platform-account-source-portfolio@0.3.0-next.0
  - @domain/entity-account-balance@0.5.0-next.0
  - @domain/entity-account-staking@0.2.0-next.0
  - @domain/entity-account-descriptor@0.9.0-next.0
  - @domain/api-account-data@0.8.0-next.0
  - @devtools/registry@0.12.0-next.0
  - @features/platform-currencies@0.16.0-next.0
  - @domain/entity-currency-crypto@0.22.0-next.0
  - @domain/entity-account-name@0.6.0-next.0
  - @domain/entity-derivation@0.4.0-next.0
  - @domain/entity-account@0.6.0-next.0
  - @features/platform-contacts@0.14.0-next.0
  - @features/platform-intent-complete-accounts@0.2.0-next.0
  - @domain/entity-contact@0.14.0-next.0
  - @features/flow-pay-card-wallets@0.7.0-next.0
  - @features/flow-pay-card-widget@0.9.0-next.0
  - @domain/api-account-portfolio@0.3.2-next.0
  - @domain/api-card-management@0.10.2-next.0
  - @domain/api-currency-token@0.9.2-next.0
  - @features/platform-card@0.10.3-next.0
  - @features/flow-pay-feature-tour@0.11.2-next.0
  - @features/platform-feature-flags@0.13.3-next.0
  - @features/flow-predictions@0.5.1-next.0
  - @domain/entity-account-balance-history@0.4.1-next.0
  - @domain/entity-account-context@0.2.1-next.0
  - @domain/entity-account-receive@0.2.1-next.0
  - @domain/entity-account-status@0.2.1-next.0
  - @features/platform-account-discovery@0.3.1-next.0
  - @devtools/account-discovery@0.3.1-next.0
  - @domain/entity-currency@0.5.3-next.0
  - @domain/entity-network@0.2.1-next.0
  - @domain/entity-account-data@0.7.1-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0

## 0.18.0

### Minor Changes

- [#25657](https://github.com/LedgerHQ/ledger-live/pull/25657) [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Select, complete and add discovered accounts from the account discovery devtool.

- [#25428](https://github.com/LedgerHQ/ledger-live/pull/25428) [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Follow coin-modules ADR-079: the coin module account status answers `activated` instead of `isOnboarded`, each field optional, and the asset activation gate no longer names its method

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25580](https://github.com/LedgerHQ/ledger-live/pull/25580) [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the data of accounts discovery found before they are added, through a discoveredAccounts register; move discovery behind the edge-only `@features/platform-account-discovery/descriptor` entry

- [#25381](https://github.com/LedgerHQ/ledger-live/pull/25381) [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Hide the custom data of account ids (Aleo: the view key) in DevTools

- [#25577](https://github.com/LedgerHQ/ledger-live/pull/25577) [`152fccc`](https://github.com/LedgerHQ/ledger-live/commit/152fccc90360e9a937dc39b7d9af985d269c42fa) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive DevTools: the deeplink comes before the receive list, and a Verify hint toggle shows the hint again or marks it as seen

### Patch Changes

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`67e32e5`](https://github.com/LedgerHQ/ledger-live/commit/67e32e57f1d22d5097200032dc2e7b9c49cf1e7e), [`aca6818`](https://github.com/LedgerHQ/ledger-live/commit/aca68184987bd9251ea8cb814ad317a583888174), [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4), [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`5992665`](https://github.com/LedgerHQ/ledger-live/commit/599266587ecabbe12307d9eac9a85b88e0ab99e2), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4), [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58), [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237), [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9), [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533), [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b), [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c), [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16), [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00), [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb), [`3b1afb5`](https://github.com/LedgerHQ/ledger-live/commit/3b1afb550854b13348417fdc3f20d22153f7088b), [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a), [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342), [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6), [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c), [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae), [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a), [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4), [`3c87df2`](https://github.com/LedgerHQ/ledger-live/commit/3c87df2aae7e25b46bc58cf55ade07233181b83b), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074)]:
  - @shared/feature-flags@0.33.0
  - @features/platform-device-onboarding@0.8.0
  - @domain/entity-currency-crypto@0.21.0
  - @domain/entity-account-context@0.2.0
  - @features/platform-account-discovery@0.3.0
  - @devtools/account-discovery@0.3.0
  - @domain/entity-account-status@0.2.0
  - @features/flow-receive@0.4.0
  - @domain/entity-account-descriptor@0.8.0
  - @domain/entity-account@0.5.0
  - @domain/entity-network@0.2.0
  - @domain/entity-derivation@0.3.0
  - @domain/entity-account-balance@0.4.0
  - @domain/entity-account-balance-history@0.4.0
  - @domain/entity-account-data@0.7.0
  - @domain/entity-account-operation@0.4.0
  - @domain/entity-account-receive@0.2.0
  - @domain/api-account-data@0.7.0
  - @features/platform-account-source-portfolio@0.2.0
  - @features/platform-predictions@0.5.0
  - @features/flow-predictions@0.5.0
  - @domain/entity-client-identity@0.7.0
  - @shared/api-services@0.14.0
  - @devtools/registry@0.11.0
  - @features/flow-pay-feature-tour@0.11.1
  - @features/platform-feature-flags@0.13.2
  - @domain/api-currency-token@0.9.1
  - @domain/entity-currency@0.5.2
  - @domain/entity-account-name@0.5.1
  - @features/flow-pay-card-auth@0.14.1
  - @domain/api-account-portfolio@0.3.1
  - @domain/api-card-management@0.10.1
  - @features/platform-card@0.10.2
  - @features/flow-pay-card-wallets@0.6.6
  - @features/flow-pay-card-widget@0.8.1

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
