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

## 0.18.0-next.0

### Minor Changes

- [#25657](https://github.com/LedgerHQ/ledger-live/pull/25657) [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Select, complete and add discovered accounts from the account discovery devtool.

- [#25428](https://github.com/LedgerHQ/ledger-live/pull/25428) [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Follow coin-modules ADR-079: the coin module account status answers `activated` instead of `isOnboarded`, each field optional, and the asset activation gate no longer names its method

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25580](https://github.com/LedgerHQ/ledger-live/pull/25580) [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the data of accounts discovery found before they are added, through a discoveredAccounts register; move discovery behind the edge-only `@features/platform-account-discovery/descriptor` entry

- [#25381](https://github.com/LedgerHQ/ledger-live/pull/25381) [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Hide the custom data of account ids (Aleo: the view key) in DevTools

- [#25577](https://github.com/LedgerHQ/ledger-live/pull/25577) [`152fccc`](https://github.com/LedgerHQ/ledger-live/commit/152fccc90360e9a937dc39b7d9af985d269c42fa) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Receive DevTools: the deeplink comes before the receive list, and a Verify hint toggle shows the hint again or marks it as seen

### Patch Changes

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`5befcc7`](https://github.com/LedgerHQ/ledger-live/commit/5befcc7d3a56005bd5aedda561005541d723e956), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`67e32e5`](https://github.com/LedgerHQ/ledger-live/commit/67e32e57f1d22d5097200032dc2e7b9c49cf1e7e), [`aca6818`](https://github.com/LedgerHQ/ledger-live/commit/aca68184987bd9251ea8cb814ad317a583888174), [`632ad25`](https://github.com/LedgerHQ/ledger-live/commit/632ad25e76668e3b2e682e47231a9e40781c02b4), [`fd07a09`](https://github.com/LedgerHQ/ledger-live/commit/fd07a09d0173d98646695b640080212a94bc9a5a), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`ef04300`](https://github.com/LedgerHQ/ledger-live/commit/ef04300008fd43cd44b74d252653d72c13a4175a), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`5992665`](https://github.com/LedgerHQ/ledger-live/commit/599266587ecabbe12307d9eac9a85b88e0ab99e2), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`e1effae`](https://github.com/LedgerHQ/ledger-live/commit/e1effae27267fcbb14150d17fe2086459d34f8f5), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4), [`3b1517c`](https://github.com/LedgerHQ/ledger-live/commit/3b1517ccc795bd9db1661b7ae4a2fd4e97918f58), [`f60f5cf`](https://github.com/LedgerHQ/ledger-live/commit/f60f5cf9649b38011656bde091713fc3f404c237), [`8fa7713`](https://github.com/LedgerHQ/ledger-live/commit/8fa7713bdf17583286e3c2cd4cd0fdd75b11a0b9), [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533), [`31557d8`](https://github.com/LedgerHQ/ledger-live/commit/31557d8791d9ab9fb63132ddbd03e91320e5ef7b), [`43ab12c`](https://github.com/LedgerHQ/ledger-live/commit/43ab12c6ed56e638dadeecb2b623b233ac7afd5c), [`141fa5b`](https://github.com/LedgerHQ/ledger-live/commit/141fa5bac5b997f2c243248b29aa23bc78eacf16), [`9aae059`](https://github.com/LedgerHQ/ledger-live/commit/9aae059686c0668d32da2f83be3bfa5803c8d489), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00), [`5dcb721`](https://github.com/LedgerHQ/ledger-live/commit/5dcb721fabb3ad922f9751a6c1d7a9b3045fe9eb), [`3b1afb5`](https://github.com/LedgerHQ/ledger-live/commit/3b1afb550854b13348417fdc3f20d22153f7088b), [`2d03bcd`](https://github.com/LedgerHQ/ledger-live/commit/2d03bcde5ad9e1020cfc5c89fd1eef47678e645a), [`4ff7ba9`](https://github.com/LedgerHQ/ledger-live/commit/4ff7ba9df28fd5aba07a336c2b4bffc6a43be342), [`d822947`](https://github.com/LedgerHQ/ledger-live/commit/d8229475e9bb4cab8830be6566de6bb79a9d55b6), [`3158647`](https://github.com/LedgerHQ/ledger-live/commit/315864750caca883908aacb8f648710be980756c), [`7716eba`](https://github.com/LedgerHQ/ledger-live/commit/7716eba4f80e7f80b3a03f526a4300a8f645edae), [`b3e594b`](https://github.com/LedgerHQ/ledger-live/commit/b3e594b5b57e841703cf5b93806e06914de8239a), [`9be8d2b`](https://github.com/LedgerHQ/ledger-live/commit/9be8d2bcf55c9b751d2bbfb67af6faeb1f4660a4), [`3c87df2`](https://github.com/LedgerHQ/ledger-live/commit/3c87df2aae7e25b46bc58cf55ade07233181b83b), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074)]:
  - @shared/feature-flags@0.33.0-next.0
  - @features/platform-device-onboarding@0.8.0-next.0
  - @domain/entity-currency-crypto@0.21.0-next.0
  - @domain/entity-account-context@0.2.0-next.0
  - @features/platform-account-discovery@0.3.0-next.0
  - @devtools/account-discovery@0.3.0-next.0
  - @domain/entity-account-status@0.2.0-next.0
  - @features/flow-receive@0.4.0-next.0
  - @domain/entity-account-descriptor@0.8.0-next.0
  - @domain/entity-account@0.5.0-next.0
  - @domain/entity-network@0.2.0-next.0
  - @domain/entity-derivation@0.3.0-next.0
  - @domain/entity-account-balance@0.4.0-next.0
  - @domain/entity-account-balance-history@0.4.0-next.0
  - @domain/entity-account-data@0.7.0-next.0
  - @domain/entity-account-operation@0.4.0-next.0
  - @domain/entity-account-receive@0.2.0-next.0
  - @domain/api-account-data@0.7.0-next.0
  - @features/platform-account-source-portfolio@0.2.0-next.0
  - @features/platform-predictions@0.5.0-next.0
  - @features/flow-predictions@0.5.0-next.0
  - @domain/entity-client-identity@0.7.0-next.0
  - @shared/api-services@0.14.0-next.0
  - @devtools/registry@0.11.0-next.0
  - @features/flow-pay-feature-tour@0.11.1-next.0
  - @features/platform-feature-flags@0.13.2-next.0
  - @domain/api-currency-token@0.9.1-next.0
  - @domain/entity-currency@0.5.2-next.0
  - @domain/entity-account-name@0.5.1-next.0
  - @features/flow-pay-card-auth@0.14.1-next.0
  - @domain/api-account-portfolio@0.3.1-next.0
  - @domain/api-card-management@0.10.1-next.0
  - @features/platform-card@0.10.2-next.0
  - @features/flow-pay-card-wallets@0.6.6-next.0
  - @features/flow-pay-card-widget@0.8.1-next.0

## 0.17.0

### Minor Changes

- [#24868](https://github.com/LedgerHQ/ledger-live/pull/24868) [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-status DevTools tool, reading the `accountStatus` and `assetStatus` kinds per account and asset with the gates they make, and both kinds to the mock source

- [#25155](https://github.com/LedgerHQ/ledger-live/pull/25155) [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an account discovery DevTools page: scan a currency with the scan accounts Device Intent and list the accounts found with what the scan cost

- [#24882](https://github.com/LedgerHQ/ledger-live/pull/24882) [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the Ledger Sync result of an add or remove member run when the device disconnects after the user approved it, unless Ledger Sync was reset in between. Each app orders late results with its own result order, passed in every add and remove member input. Ledger Wallet Desktop tracks the activation when the result arrives, so a late activation is tracked too.

- [#24945](https://github.com/LedgerHQ/ledger-live/pull/24945) [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive list and deeplink sections to the receive DevTools tool: the bindings list each account and token from the account model, and the apps open receive through their current receive openers

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc), [`0ed522e`](https://github.com/LedgerHQ/ledger-live/commit/0ed522eb7807af4e815f2aa3fd7d2bc18a1d35fc), [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673), [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3), [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143), [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41), [`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced), [`99b84d2`](https://github.com/LedgerHQ/ledger-live/commit/99b84d26e7fe249a2d322d54472790afffaa4807), [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294), [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707), [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2), [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7), [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2), [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`36284d6`](https://github.com/LedgerHQ/ledger-live/commit/36284d633c1961face1500f58fa2fc271cfb8ab5), [`74c967e`](https://github.com/LedgerHQ/ledger-live/commit/74c967eb7dda848648df0db683910140b5d6e906), [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e), [`d5ff357`](https://github.com/LedgerHQ/ledger-live/commit/d5ff357b5df4d890cd22574d1cabd96168d0aa84), [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3), [`2267444`](https://github.com/LedgerHQ/ledger-live/commit/226744400780b00d6468f890d06a821440fb5608), [`4ef9ecd`](https://github.com/LedgerHQ/ledger-live/commit/4ef9ecde87b79d3667170d74e69443203f4b2280), [`9300f96`](https://github.com/LedgerHQ/ledger-live/commit/9300f9670ca7e76be132ea6fffc24c04c0f0b3ea), [`d27f68a`](https://github.com/LedgerHQ/ledger-live/commit/d27f68ac780099cbd47e533709ebef83f9345d89), [`9f6f480`](https://github.com/LedgerHQ/ledger-live/commit/9f6f48031fad77047e3a6377838816229ba4da5b), [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6), [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499), [`655ced5`](https://github.com/LedgerHQ/ledger-live/commit/655ced54a202288883b740f67a3edecdd38247b5), [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5), [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4), [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9), [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70), [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303), [`0025948`](https://github.com/LedgerHQ/ledger-live/commit/0025948951c9d894ce1e21f5f11b2a5a0b24b141), [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da), [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e), [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb), [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc), [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea), [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550), [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a), [`7fffee2`](https://github.com/LedgerHQ/ledger-live/commit/7fffee2e21d1a9b056d026bd2ff50431a1b2793a), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43)]:
  - @domain/entity-currency-crypto@0.20.0
  - @features/platform-device-onboarding@0.7.0
  - @devtools/registry@0.10.0
  - @features/flow-receive@0.3.0
  - @domain/entity-account-status@0.1.0
  - @shared/feature-flags@0.32.0
  - @domain/entity-account-descriptor@0.7.0
  - @domain/entity-derivation@0.2.0
  - @features/flow-pay-card-auth@0.14.0
  - @domain/api-card-management@0.10.0
  - @domain/api-currency-token@0.9.0
  - @devtools/account-discovery@0.2.0
  - @features/platform-device-intent@5.6.0
  - @features/platform-intent-wallet-sync@0.4.0
  - @shared/live-config-overrides@0.3.0
  - @features/flow-predictions@0.4.0
  - @domain/entity-account-name@0.5.0
  - @features/flow-pay-card-widget@0.8.0
  - @features/platform-account-discovery@0.2.0
  - @features/platform-intent-scan-accounts@0.3.0
  - @features/flow-pay-feature-tour@0.11.0
  - @domain/entity-currency@0.5.1
  - @features/platform-account-source-portfolio@0.1.1
  - @features/platform-feature-flags@0.13.1
  - @domain/api-account-data@0.6.1
  - @domain/entity-account@0.4.1
  - @domain/entity-account-balance@0.3.2
  - @domain/entity-account-balance-history@0.3.1
  - @domain/entity-account-data@0.6.1
  - @domain/entity-account-operation@0.3.1
  - @domain/entity-account-receive@0.1.1
  - @features/flow-pay-card-wallets@0.6.5
  - @features/platform-card@0.10.1
  - @features/platform-predictions@0.4.2
  - @devtools/intent-wallet-sync@0.2.1
  - @features/flow-account-detail-analytics-notice@0.4.0

## 0.17.0-next.0

### Minor Changes

- [#24868](https://github.com/LedgerHQ/ledger-live/pull/24868) [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-status DevTools tool, reading the `accountStatus` and `assetStatus` kinds per account and asset with the gates they make, and both kinds to the mock source

- [#25155](https://github.com/LedgerHQ/ledger-live/pull/25155) [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an account discovery DevTools page: scan a currency with the scan accounts Device Intent and list the accounts found with what the scan cost

- [#24882](https://github.com/LedgerHQ/ledger-live/pull/24882) [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e) Thanks [@ysitbon](https://github.com/ysitbon)! - Keep the Ledger Sync result of an add or remove member run when the device disconnects after the user approved it, unless Ledger Sync was reset in between. Each app orders late results with its own result order, passed in every add and remove member input. Ledger Wallet Desktop tracks the activation when the result arrives, so a late activation is tracked too.

- [#24945](https://github.com/LedgerHQ/ledger-live/pull/24945) [`f5045dc`](https://github.com/LedgerHQ/ledger-live/commit/f5045dc9e69cf20b791779042acbaaf52b73b516) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the receive list and deeplink sections to the receive DevTools tool: the bindings list each account and token from the account model, and the apps open receive through their current receive openers

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`d1f10fb`](https://github.com/LedgerHQ/ledger-live/commit/d1f10fbe2b9a1c9a90d28e0b79a7113932437bdc), [`0ed522e`](https://github.com/LedgerHQ/ledger-live/commit/0ed522eb7807af4e815f2aa3fd7d2bc18a1d35fc), [`aff97a0`](https://github.com/LedgerHQ/ledger-live/commit/aff97a0a8888e85a66b8d121f41adfa2ea884673), [`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`27f3e4e`](https://github.com/LedgerHQ/ledger-live/commit/27f3e4eb74ac31f0f53aa55803ad7f082f669fe3), [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143), [`ce2c91d`](https://github.com/LedgerHQ/ledger-live/commit/ce2c91dde08828cc6a213ab19ba1e13efccacc41), [`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced), [`99b84d2`](https://github.com/LedgerHQ/ledger-live/commit/99b84d26e7fe249a2d322d54472790afffaa4807), [`fe1f525`](https://github.com/LedgerHQ/ledger-live/commit/fe1f5257edcee5b92db6153e9f7d619104446294), [`e53d295`](https://github.com/LedgerHQ/ledger-live/commit/e53d295fcb840a2e8a8433daac282a6f22098707), [`6157b78`](https://github.com/LedgerHQ/ledger-live/commit/6157b78b2e7055b1389f7ed64a2fcccf26200c39), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2), [`c47814c`](https://github.com/LedgerHQ/ledger-live/commit/c47814c94967febb435d0dcb77cc2f8de7f2c3f7), [`2306c28`](https://github.com/LedgerHQ/ledger-live/commit/2306c2891e5ed4b13c36496bf22e184fa0dbf9d2), [`6942305`](https://github.com/LedgerHQ/ledger-live/commit/694230569140fdc32c9ea7a0f0e906c4d2ded0a7), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`36284d6`](https://github.com/LedgerHQ/ledger-live/commit/36284d633c1961face1500f58fa2fc271cfb8ab5), [`74c967e`](https://github.com/LedgerHQ/ledger-live/commit/74c967eb7dda848648df0db683910140b5d6e906), [`76bab76`](https://github.com/LedgerHQ/ledger-live/commit/76bab76cf7009c9d5f6f54b2608157b3f0419a4e), [`d5ff357`](https://github.com/LedgerHQ/ledger-live/commit/d5ff357b5df4d890cd22574d1cabd96168d0aa84), [`3b117a7`](https://github.com/LedgerHQ/ledger-live/commit/3b117a73628de3dc530c2fa8cd20486c7a2718b3), [`2267444`](https://github.com/LedgerHQ/ledger-live/commit/226744400780b00d6468f890d06a821440fb5608), [`4ef9ecd`](https://github.com/LedgerHQ/ledger-live/commit/4ef9ecde87b79d3667170d74e69443203f4b2280), [`9300f96`](https://github.com/LedgerHQ/ledger-live/commit/9300f9670ca7e76be132ea6fffc24c04c0f0b3ea), [`d27f68a`](https://github.com/LedgerHQ/ledger-live/commit/d27f68ac780099cbd47e533709ebef83f9345d89), [`9f6f480`](https://github.com/LedgerHQ/ledger-live/commit/9f6f48031fad77047e3a6377838816229ba4da5b), [`a8363ee`](https://github.com/LedgerHQ/ledger-live/commit/a8363eeb2cd97ce1942bfe0938ec317536e630c6), [`bda46c4`](https://github.com/LedgerHQ/ledger-live/commit/bda46c496fdacc801de3264d2854e00eb38b8499), [`655ced5`](https://github.com/LedgerHQ/ledger-live/commit/655ced54a202288883b740f67a3edecdd38247b5), [`7c824f3`](https://github.com/LedgerHQ/ledger-live/commit/7c824f377ec4a7bcc86f3edb71a198d7ea6ca9a5), [`ac052f5`](https://github.com/LedgerHQ/ledger-live/commit/ac052f5c42e9151f445e3ff4b20e811fbcfa84b4), [`fa94370`](https://github.com/LedgerHQ/ledger-live/commit/fa943701719e0fd0d6f9fb28f1c8bb90f6a7c5c9), [`de9c09c`](https://github.com/LedgerHQ/ledger-live/commit/de9c09c26ebca7c2dbceb9494de70a2c16c75a70), [`c20c157`](https://github.com/LedgerHQ/ledger-live/commit/c20c157c991dbfcd47f9300b997f74fac0f6d303), [`0025948`](https://github.com/LedgerHQ/ledger-live/commit/0025948951c9d894ce1e21f5f11b2a5a0b24b141), [`3c9c36d`](https://github.com/LedgerHQ/ledger-live/commit/3c9c36d4b6aba6232f04e124157bd8df08cf89da), [`b15271c`](https://github.com/LedgerHQ/ledger-live/commit/b15271ca307f00e929474a1560e64fd2af49b75e), [`85a7d14`](https://github.com/LedgerHQ/ledger-live/commit/85a7d14d54b4f7f411a3789e310e6f1b8d2d79bb), [`c4792da`](https://github.com/LedgerHQ/ledger-live/commit/c4792da62785d15ebbb543c81f444aeb6a62bafc), [`4ff1d9a`](https://github.com/LedgerHQ/ledger-live/commit/4ff1d9a587abb474300d0e1c188eeb62b0de66ea), [`f7f5295`](https://github.com/LedgerHQ/ledger-live/commit/f7f529560de8f7ee9d2ddf98f048610b9335d550), [`c5ad33d`](https://github.com/LedgerHQ/ledger-live/commit/c5ad33db466f7a5eaf24a70f571afdbf2496979a), [`7fffee2`](https://github.com/LedgerHQ/ledger-live/commit/7fffee2e21d1a9b056d026bd2ff50431a1b2793a), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43)]:
  - @domain/entity-currency-crypto@0.20.0-next.0
  - @features/platform-device-onboarding@0.7.0-next.0
  - @devtools/registry@0.10.0-next.0
  - @features/flow-receive@0.3.0-next.0
  - @domain/entity-account-status@0.1.0-next.0
  - @shared/feature-flags@0.32.0-next.0
  - @domain/entity-account-descriptor@0.7.0-next.0
  - @domain/entity-derivation@0.2.0-next.0
  - @features/flow-pay-card-auth@0.14.0-next.0
  - @domain/api-card-management@0.10.0-next.0
  - @domain/api-currency-token@0.9.0-next.0
  - @devtools/account-discovery@0.2.0-next.0
  - @features/platform-device-intent@5.6.0-next.0
  - @features/platform-intent-wallet-sync@0.4.0-next.0
  - @shared/live-config-overrides@0.3.0-next.0
  - @features/flow-predictions@0.4.0-next.0
  - @domain/entity-account-name@0.5.0-next.0
  - @features/flow-pay-card-widget@0.8.0-next.0
  - @features/platform-account-discovery@0.2.0-next.0
  - @features/platform-intent-scan-accounts@0.3.0-next.0
  - @features/flow-pay-feature-tour@0.11.0-next.0
  - @domain/entity-currency@0.5.1-next.0
  - @features/platform-account-source-portfolio@0.1.1-next.0
  - @features/platform-feature-flags@0.13.1-next.0
  - @domain/api-account-data@0.6.1-next.0
  - @domain/entity-account@0.4.1-next.0
  - @domain/entity-account-balance@0.3.2-next.0
  - @domain/entity-account-balance-history@0.3.1-next.0
  - @domain/entity-account-data@0.6.1-next.0
  - @domain/entity-account-operation@0.3.1-next.0
  - @domain/entity-account-receive@0.1.1-next.0
  - @features/flow-pay-card-wallets@0.6.5-next.0
  - @features/platform-card@0.10.1-next.0
  - @features/platform-predictions@0.4.2-next.0
  - @devtools/intent-wallet-sync@0.2.1-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0

## 0.16.0

### Minor Changes

- [#24604](https://github.com/LedgerHQ/ledger-live/pull/24604) [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a Receive DevTools tool to toggle the newReceiveFlow feature flag and its excluded families

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

- [#24667](https://github.com/LedgerHQ/ledger-live/pull/24667) [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7) Thanks [@deepyjr](https://github.com/deepyjr)! - Show and force in the account-detail DevTools tool whether the install is eligible for the Analytics banner

- [#24798](https://github.com/LedgerHQ/ledger-live/pull/24798) [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the receive verify hint state from `@features/flow-pay-request/state` to `@features/flow-receive/state`

- [#24691](https://github.com/LedgerHQ/ledger-live/pull/24691) [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-receive DevTools tool, reading the `receive` kind per account, and the `receive` kind to the mock source

- [#24592](https://github.com/LedgerHQ/ledger-live/pull/24592) [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync intents DevTool, which runs the add member and remove member intents on the Device Intent Executor of each app and logs every job state, with the app renderers, executor wrappers and session SDK it needs

- [#24473](https://github.com/LedgerHQ/ledger-live/pull/24473) [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions DevTool on desktop and mobile to inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup. `@domain/entity-predictions` gets `resetPredictionsIntroSeen`

### Patch Changes

- Updated dependencies [[`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a), [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99), [`1d97ca7`](https://github.com/LedgerHQ/ledger-live/commit/1d97ca78b8e326c5bdd1af98199dd9e9aa06b4c5), [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc), [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf), [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b), [`d1e1f5f`](https://github.com/LedgerHQ/ledger-live/commit/d1e1f5f156ff95ae5fd7ebdeaec3b5d628d671b7), [`d5d2516`](https://github.com/LedgerHQ/ledger-live/commit/d5d2516e82d0ee1984fcff0357cc0406eca91c48), [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7), [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c), [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1), [`4ce1aca`](https://github.com/LedgerHQ/ledger-live/commit/4ce1acad62b9bb4b186a6fba14fce381b699d2c2), [`2ccdc0f`](https://github.com/LedgerHQ/ledger-live/commit/2ccdc0f0b1020daca45dfbd1444a79e2aae0bd36), [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2), [`d593a3d`](https://github.com/LedgerHQ/ledger-live/commit/d593a3d4a21bcdc6e28a193521b949c1323a4a5b), [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806), [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193), [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927), [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251), [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a), [`8d68514`](https://github.com/LedgerHQ/ledger-live/commit/8d6851405315262fdb54a003dcad1d07f2010c31), [`83d314d`](https://github.com/LedgerHQ/ledger-live/commit/83d314dcad271f5c7bdc2cf04eea1a37d94f3b5a), [`797f57b`](https://github.com/LedgerHQ/ledger-live/commit/797f57b5789439d03259a434cfab6dcaddb84126), [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9), [`4a749db`](https://github.com/LedgerHQ/ledger-live/commit/4a749db93ffbb57b2296315869df761a6a2ed6ec), [`91056c1`](https://github.com/LedgerHQ/ledger-live/commit/91056c17c325bf042f6449c3ed74412adcb84899), [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03), [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c), [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @shared/feature-flags@0.31.0
  - @features/platform-feature-flags@0.13.0
  - @features/platform-device-onboarding@0.6.0
  - @devtools/registry@0.9.0
  - @domain/api-account-data@0.6.0
  - @domain/entity-account-descriptor@0.6.0
  - @features/platform-account-source-portfolio@0.1.0
  - @domain/entity-account@0.4.0
  - @domain/entity-account-receive@0.1.0
  - @domain/entity-account-data@0.6.0
  - @domain/entity-account-operation@0.3.0
  - @domain/entity-client-identity@0.6.0
  - @features/flow-account-detail-analytics-notice@0.4.0
  - @features/flow-receive@0.2.0
  - @features/platform-card@0.10.0
  - @devtools/intent-wallet-sync@0.2.0
  - @features/platform-intent-wallet-sync@0.3.0
  - @shared/env@0.14.0
  - @features/flow-pay-card-auth@0.13.0
  - @features/flow-pay-feature-tour@0.10.0
  - @domain/api-account-portfolio@0.3.0
  - @domain/entity-predictions@0.4.0
  - @features/flow-predictions@0.3.0
  - @features/platform-device-intent@5.5.0
  - @domain/entity-account-balance-history@0.3.0
  - @domain/entity-account-balance@0.3.1
  - @domain/entity-account-name@0.4.1
  - @features/platform-predictions@0.4.1
  - @features/flow-pay-card-wallets@0.6.4
  - @features/flow-pay-card-widget@0.7.0

## 0.16.0-next.0

### Minor Changes

- [#24604](https://github.com/LedgerHQ/ledger-live/pull/24604) [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add a Receive DevTools tool to toggle the newReceiveFlow feature flag and its excluded families

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

- [#24667](https://github.com/LedgerHQ/ledger-live/pull/24667) [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7) Thanks [@deepyjr](https://github.com/deepyjr)! - Show and force in the account-detail DevTools tool whether the install is eligible for the Analytics banner

- [#24798](https://github.com/LedgerHQ/ledger-live/pull/24798) [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Move the receive verify hint state from `@features/flow-pay-request/state` to `@features/flow-receive/state`

- [#24691](https://github.com/LedgerHQ/ledger-live/pull/24691) [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account-receive DevTools tool, reading the `receive` kind per account, and the `receive` kind to the mock source

- [#24592](https://github.com/LedgerHQ/ledger-live/pull/24592) [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the Ledger Sync intents DevTool, which runs the add member and remove member intents on the Device Intent Executor of each app and logs every job state, with the app renderers, executor wrappers and session SDK it needs

- [#24473](https://github.com/LedgerHQ/ledger-live/pull/24473) [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add the Predictions DevTool on desktop and mobile to inspect and reset what the Predictions onboarding stored, and preview the trading wallet setup. `@domain/entity-predictions` gets `resetPredictionsIntroSeen`

### Patch Changes

- Updated dependencies [[`4aa3244`](https://github.com/LedgerHQ/ledger-live/commit/4aa32442c63cd17bd2894d63ad0721d51e0ca41a), [`79fbc3e`](https://github.com/LedgerHQ/ledger-live/commit/79fbc3e91945f78c42bc69c79ca4daf8df331a99), [`1d97ca7`](https://github.com/LedgerHQ/ledger-live/commit/1d97ca78b8e326c5bdd1af98199dd9e9aa06b4c5), [`0e964a8`](https://github.com/LedgerHQ/ledger-live/commit/0e964a897b6d740d172a55060b8aba960800b2cc), [`6ae0717`](https://github.com/LedgerHQ/ledger-live/commit/6ae07170880c92bf6944ff42449eeb25991d1edf), [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`6baeada`](https://github.com/LedgerHQ/ledger-live/commit/6baeadaca277a70109580c0d939278ebf729922b), [`d1e1f5f`](https://github.com/LedgerHQ/ledger-live/commit/d1e1f5f156ff95ae5fd7ebdeaec3b5d628d671b7), [`d5d2516`](https://github.com/LedgerHQ/ledger-live/commit/d5d2516e82d0ee1984fcff0357cc0406eca91c48), [`17a6fe5`](https://github.com/LedgerHQ/ledger-live/commit/17a6fe50223648ab962217e1388633d1d67c63a7), [`e8305c7`](https://github.com/LedgerHQ/ledger-live/commit/e8305c7492cc970261e24069e52f040aec65f03c), [`e2afea1`](https://github.com/LedgerHQ/ledger-live/commit/e2afea14298ebf9fa64c61b9cc4d5eca740decc1), [`4ce1aca`](https://github.com/LedgerHQ/ledger-live/commit/4ce1acad62b9bb4b186a6fba14fce381b699d2c2), [`2ccdc0f`](https://github.com/LedgerHQ/ledger-live/commit/2ccdc0f0b1020daca45dfbd1444a79e2aae0bd36), [`81d566b`](https://github.com/LedgerHQ/ledger-live/commit/81d566bd4b2fc0b72f4317aee917975601cd97b2), [`d593a3d`](https://github.com/LedgerHQ/ledger-live/commit/d593a3d4a21bcdc6e28a193521b949c1323a4a5b), [`b04379b`](https://github.com/LedgerHQ/ledger-live/commit/b04379bbbb8fcbebcfd7fe49e2ad8226ffa6d806), [`99d2480`](https://github.com/LedgerHQ/ledger-live/commit/99d2480ce988754fb2595a0fa0d7612ddfe77193), [`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927), [`44fc466`](https://github.com/LedgerHQ/ledger-live/commit/44fc466224cb5f03d68cda98d3cc23e652b38251), [`5dff2e5`](https://github.com/LedgerHQ/ledger-live/commit/5dff2e54adbff5b6bc5ad2e57bbd6c5e6f85271a), [`8d68514`](https://github.com/LedgerHQ/ledger-live/commit/8d6851405315262fdb54a003dcad1d07f2010c31), [`83d314d`](https://github.com/LedgerHQ/ledger-live/commit/83d314dcad271f5c7bdc2cf04eea1a37d94f3b5a), [`797f57b`](https://github.com/LedgerHQ/ledger-live/commit/797f57b5789439d03259a434cfab6dcaddb84126), [`c5d0d84`](https://github.com/LedgerHQ/ledger-live/commit/c5d0d8489518b9c5635ed8aa415eb7187f4124d9), [`4a749db`](https://github.com/LedgerHQ/ledger-live/commit/4a749db93ffbb57b2296315869df761a6a2ed6ec), [`91056c1`](https://github.com/LedgerHQ/ledger-live/commit/91056c17c325bf042f6449c3ed74412adcb84899), [`8b743fb`](https://github.com/LedgerHQ/ledger-live/commit/8b743fb4d98b915eac60d3b7a991dbe6a03f2b03), [`205aa4b`](https://github.com/LedgerHQ/ledger-live/commit/205aa4b7d5ef984fb020e08a05ca47ad08dff95c), [`3a6ddb3`](https://github.com/LedgerHQ/ledger-live/commit/3a6ddb3fbd9d18c8005b9aef84597c8dc92dcfab), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @shared/feature-flags@0.31.0-next.0
  - @features/platform-feature-flags@0.13.0-next.0
  - @features/platform-device-onboarding@0.6.0-next.0
  - @devtools/registry@0.9.0-next.0
  - @domain/api-account-data@0.6.0-next.0
  - @domain/entity-account-descriptor@0.6.0-next.0
  - @features/platform-account-source-portfolio@0.1.0-next.0
  - @domain/entity-account@0.4.0-next.0
  - @domain/entity-account-receive@0.1.0-next.0
  - @domain/entity-account-data@0.6.0-next.0
  - @domain/entity-account-operation@0.3.0-next.0
  - @domain/entity-client-identity@0.6.0-next.0
  - @features/flow-account-detail-analytics-notice@0.4.0-next.0
  - @features/flow-receive@0.2.0-next.0
  - @features/platform-card@0.10.0-next.0
  - @devtools/intent-wallet-sync@0.2.0-next.0
  - @features/platform-intent-wallet-sync@0.3.0-next.0
  - @shared/env@0.14.0-next.0
  - @features/flow-pay-card-auth@0.13.0-next.0
  - @features/flow-pay-feature-tour@0.10.0-next.0
  - @domain/api-account-portfolio@0.3.0-next.0
  - @domain/entity-predictions@0.4.0-next.0
  - @features/flow-predictions@0.3.0-next.0
  - @features/platform-device-intent@5.5.0-next.0
  - @domain/entity-account-balance-history@0.3.0-next.0
  - @domain/entity-account-balance@0.3.1-next.0
  - @domain/entity-account-name@0.4.1-next.0
  - @features/platform-predictions@0.4.1-next.0
  - @features/flow-pay-card-wallets@0.6.4
  - @features/flow-pay-card-widget@0.7.0

## 0.15.0

### Minor Changes

- [#24215](https://github.com/LedgerHQ/ledger-live/pull/24215) [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each operation in the fiat a query asks for, at its date, with the `countervalue` query

- [#24214](https://github.com/LedgerHQ/ledger-live/pull/24214) [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the operations of one asset of an account with the `filterAsset` query

- [#24325](https://github.com/LedgerHQ/ledger-live/pull/24325) [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4) Thanks [@deepyjr](https://github.com/deepyjr)! - Add an account-detail DevTools tool to reset the Account Detail card that redirects to Analytics

- [#24393](https://github.com/LedgerHQ/ledger-live/pull/24393) [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the account-detail DevTools tool on mobile to reset the Account Detail Analytics card

- [#24311](https://github.com/LedgerHQ/ledger-live/pull/24311) [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff) Thanks [@ysitbon](https://github.com/ysitbon)! - Brand the fiat currency ticker as `FiatCurrencyTicker` (three uppercase letters) in `@domain/entity-currency-fiat` and use it for operation countervalues and the analytics fiat, replacing `CountervalueTicker` and the unused `FiatCurrencyId`.

- [#24272](https://github.com/LedgerHQ/ledger-live/pull/24272) [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor network as `NetworkId`, distinct from `CryptoCurrencyId`, bridged only by `currencyIdFromNetwork` and `networkFromCurrencyId`

- [#24415](https://github.com/LedgerHQ/ledger-live/pull/24415) [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the coin-config DevTool on desktop and mobile to override LiveConfig values. The overrides slice moves to the new @shared/live-config-overrides package, and mobile now keeps the overrides across restarts

- [#24370](https://github.com/LedgerHQ/ledger-live/pull/24370) [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4) Thanks [@ysitbon](https://github.com/ysitbon)! - Add `CryptoOrTokenCurrencyIdSchema` and `CryptoOrTokenCurrencyId` to `@domain/entity-currency`, replacing the duplicated `BalanceAssetIdSchema`, `ContactCurrencyIdSchema` and the send flow's local union. Runtime parsing is unchanged.

- [#24303](https://github.com/LedgerHQ/ledger-live/pull/24303) [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d) Thanks [@ysitbon](https://github.com/ysitbon)! - Split device onboarding by job: `@features/platform-device-onboarding` runs the actor with `useDeviceOnboardingActor`, and `@devtools/bindings` builds the devtool's log, context and next states with `useDeviceOnboardingToolState` and `useDeviceOnboardingToolProps`. The mobile funnel no longer imports `@devtools/*`, and the desktop device onboarding code moves under DevTools

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

### Patch Changes

- Updated dependencies [[`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78), [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4), [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a), [`59280f5`](https://github.com/LedgerHQ/ledger-live/commit/59280f54cb1b4cf679f926dfeac4848103b0ac42), [`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f), [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9), [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138), [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d), [`43d4d30`](https://github.com/LedgerHQ/ledger-live/commit/43d4d308546a4013f2e230a42235015377eaa694), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25), [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4), [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898), [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a), [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866), [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b), [`a91dbd5`](https://github.com/LedgerHQ/ledger-live/commit/a91dbd56ae26c2f7601166d39995d1cfd6c3de02), [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24), [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`80b6233`](https://github.com/LedgerHQ/ledger-live/commit/80b62337e7e2b754004ca5f93b9f7d569015e1eb), [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98), [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec), [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775)]:
  - @shared/feature-flags@0.30.0
  - @domain/entity-account-operation@0.2.0
  - @features/flow-account-detail-analytics-notice@0.3.0
  - @devtools/registry@0.8.0
  - @domain/entity-currency-crypto@0.19.0
  - @domain/entity-currency-fiat@0.6.0
  - @domain/entity-account-descriptor@0.5.0
  - @domain/api-account-data@0.5.0
  - @devtools/env@0.3.0
  - @features/platform-device-onboarding@0.5.0
  - @shared/env@0.13.0
  - @features/platform-feature-flags@0.12.0
  - @shared/live-config-overrides@0.2.0
  - @domain/entity-currency@0.5.0
  - @domain/entity-account-balance@0.3.0
  - @domain/entity-account-balance-history@0.2.0
  - @domain/api-currency-token@0.8.0
  - @domain/api-account-portfolio@0.2.0
  - @features/flow-pay-request@0.10.0
  - @domain/api-card-management@0.9.0
  - @domain/entity-account@0.3.0
  - @domain/entity-account-data@0.5.0
  - @domain/entity-account-name@0.4.0
  - @features/flow-pay-card-auth@0.12.0
  - @features/flow-pay-card-widget@0.7.0
  - @features/flow-pay-feature-tour@0.9.0
  - @features/platform-card@0.9.0
  - @shared/api-services@0.13.0
  - @shared/app-config@0.3.0
  - @features/flow-pay-card-wallets@0.6.4

## 0.15.0-next.0

### Minor Changes

- [#24215](https://github.com/LedgerHQ/ledger-live/pull/24215) [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Value each operation in the fiat a query asks for, at its date, with the `countervalue` query

- [#24214](https://github.com/LedgerHQ/ledger-live/pull/24214) [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the operations of one asset of an account with the `filterAsset` query

- [#24325](https://github.com/LedgerHQ/ledger-live/pull/24325) [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4) Thanks [@deepyjr](https://github.com/deepyjr)! - Add an account-detail DevTools tool to reset the Account Detail card that redirects to Analytics

- [#24393](https://github.com/LedgerHQ/ledger-live/pull/24393) [`cc4eced`](https://github.com/LedgerHQ/ledger-live/commit/cc4eced87a10926e185c430c6e38d9151482266f) Thanks [@deepyjr](https://github.com/deepyjr)! - Add the account-detail DevTools tool on mobile to reset the Account Detail Analytics card

- [#24311](https://github.com/LedgerHQ/ledger-live/pull/24311) [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff) Thanks [@ysitbon](https://github.com/ysitbon)! - Brand the fiat currency ticker as `FiatCurrencyTicker` (three uppercase letters) in `@domain/entity-currency-fiat` and use it for operation countervalues and the analytics fiat, replacing `CountervalueTicker` and the unused `FiatCurrencyId`.

- [#24272](https://github.com/LedgerHQ/ledger-live/pull/24272) [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor network as `NetworkId`, distinct from `CryptoCurrencyId`, bridged only by `currencyIdFromNetwork` and `networkFromCurrencyId`

- [#24415](https://github.com/LedgerHQ/ledger-live/pull/24415) [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the coin-config DevTool on desktop and mobile to override LiveConfig values. The overrides slice moves to the new @shared/live-config-overrides package, and mobile now keeps the overrides across restarts

- [#24370](https://github.com/LedgerHQ/ledger-live/pull/24370) [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4) Thanks [@ysitbon](https://github.com/ysitbon)! - Add `CryptoOrTokenCurrencyIdSchema` and `CryptoOrTokenCurrencyId` to `@domain/entity-currency`, replacing the duplicated `BalanceAssetIdSchema`, `ContactCurrencyIdSchema` and the send flow's local union. Runtime parsing is unchanged.

- [#24303](https://github.com/LedgerHQ/ledger-live/pull/24303) [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d) Thanks [@ysitbon](https://github.com/ysitbon)! - Split device onboarding by job: `@features/platform-device-onboarding` runs the actor with `useDeviceOnboardingActor`, and `@devtools/bindings` builds the devtool's log, context and next states with `useDeviceOnboardingToolState` and `useDeviceOnboardingToolProps`. The mobile funnel no longer imports `@devtools/*`, and the desktop device onboarding code moves under DevTools

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

### Patch Changes

- Updated dependencies [[`39cb975`](https://github.com/LedgerHQ/ledger-live/commit/39cb9752fe05ea8510059b5302f1e44575641b78), [`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`be81b1c`](https://github.com/LedgerHQ/ledger-live/commit/be81b1c79213926d7963e730fc8ccf4323e58db4), [`64c16b8`](https://github.com/LedgerHQ/ledger-live/commit/64c16b8200c14d691b104a99396c00252731be2a), [`59280f5`](https://github.com/LedgerHQ/ledger-live/commit/59280f54cb1b4cf679f926dfeac4848103b0ac42), [`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f), [`d36ed0a`](https://github.com/LedgerHQ/ledger-live/commit/d36ed0a5b624f1842e2ad3a857d502621dfb5fb9), [`72da4b1`](https://github.com/LedgerHQ/ledger-live/commit/72da4b19bd803dc85ef83d3b09a45445f95186fa), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`498cbdd`](https://github.com/LedgerHQ/ledger-live/commit/498cbdd918b0117959e9e0ff9db6adb31191b138), [`4db45b9`](https://github.com/LedgerHQ/ledger-live/commit/4db45b933feabde39ce1bc98796e118eae10f47d), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`e8ca231`](https://github.com/LedgerHQ/ledger-live/commit/e8ca231d007f43839987343437507ea02d0dad0d), [`43d4d30`](https://github.com/LedgerHQ/ledger-live/commit/43d4d308546a4013f2e230a42235015377eaa694), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`62bdc34`](https://github.com/LedgerHQ/ledger-live/commit/62bdc344261d600a3d7d2b78a8cdb9e7b3c97c25), [`3a0d8aa`](https://github.com/LedgerHQ/ledger-live/commit/3a0d8aa1d4904fa0ccc53528ec092bc32a63dcd4), [`96fac1e`](https://github.com/LedgerHQ/ledger-live/commit/96fac1eb64856beb33cc68594e98c25e8b308898), [`0d83181`](https://github.com/LedgerHQ/ledger-live/commit/0d83181e9a96f55811f2ce5532527739bdb7e62a), [`e186896`](https://github.com/LedgerHQ/ledger-live/commit/e186896213df32feb1e6a80e38f45cf189655866), [`8dae360`](https://github.com/LedgerHQ/ledger-live/commit/8dae360c044392da40c67e29416d11bbe34afd8b), [`a91dbd5`](https://github.com/LedgerHQ/ledger-live/commit/a91dbd56ae26c2f7601166d39995d1cfd6c3de02), [`1c210e4`](https://github.com/LedgerHQ/ledger-live/commit/1c210e4b18a75779af04c6a9448c5e3e2dd02b24), [`e0ac369`](https://github.com/LedgerHQ/ledger-live/commit/e0ac36999d2ff30c0788c40a4a7ed80293d72fe0), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`80b6233`](https://github.com/LedgerHQ/ledger-live/commit/80b62337e7e2b754004ca5f93b9f7d569015e1eb), [`b582a36`](https://github.com/LedgerHQ/ledger-live/commit/b582a360738037ab8393a554f304d9e942892287), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`77e21f9`](https://github.com/LedgerHQ/ledger-live/commit/77e21f9395f93b4ede8e70b68f3f74139622a25a), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98), [`0d2268d`](https://github.com/LedgerHQ/ledger-live/commit/0d2268d099e6ad7adac33bcb1e4456a28712a2ec), [`f53d517`](https://github.com/LedgerHQ/ledger-live/commit/f53d517815a694c54cb535ba39ebc1b249a88775)]:
  - @shared/feature-flags@0.30.0-next.0
  - @domain/entity-account-operation@0.2.0-next.0
  - @features/flow-account-detail-analytics-notice@0.3.0-next.0
  - @devtools/registry@0.8.0-next.0
  - @domain/entity-currency-crypto@0.19.0-next.0
  - @domain/entity-currency-fiat@0.6.0-next.0
  - @domain/entity-account-descriptor@0.5.0-next.0
  - @domain/api-account-data@0.5.0-next.0
  - @devtools/env@0.3.0-next.0
  - @features/platform-device-onboarding@0.5.0-next.0
  - @shared/env@0.13.0-next.0
  - @features/platform-feature-flags@0.12.0-next.0
  - @shared/live-config-overrides@0.2.0-next.0
  - @domain/entity-currency@0.5.0-next.0
  - @domain/entity-account-balance@0.3.0-next.0
  - @domain/entity-account-balance-history@0.2.0-next.0
  - @domain/api-currency-token@0.8.0-next.0
  - @domain/api-account-portfolio@0.2.0-next.0
  - @features/flow-pay-request@0.10.0-next.0
  - @domain/api-card-management@0.9.0-next.0
  - @domain/entity-account@0.3.0-next.0
  - @domain/entity-account-data@0.5.0-next.0
  - @domain/entity-account-name@0.4.0-next.0
  - @features/flow-pay-card-auth@0.12.0-next.0
  - @features/flow-pay-card-widget@0.7.0-next.0
  - @features/flow-pay-feature-tour@0.9.0-next.0
  - @features/platform-card@0.9.0-next.0
  - @shared/api-services@0.13.0-next.0
  - @shared/app-config@0.3.0-next.0
  - @features/flow-pay-card-wallets@0.6.4-next.0

## 0.14.0

### Minor Changes

- [#24185](https://github.com/LedgerHQ/ledger-live/pull/24185) [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Store account data status and the operations windows per query, and keep the newest copy of an operation shared by several queries

- [#24169](https://github.com/LedgerHQ/ledger-live/pull/24169) [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account balance histories slice, add a Balance history page to the DevTools Accounts section and serve the balanceHistory kind for mock accounts

- [#24071](https://github.com/LedgerHQ/ledger-live/pull/24071) [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account operations slice and add an Operations page to the DevTools Accounts section

- [#23787](https://github.com/LedgerHQ/ledger-live/pull/23787) [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a `mock-accounts` devtool: `mock:2:…` descriptors served by a lazy-loaded MockSource, with their balances and paginated operations

- [#23772](https://github.com/LedgerHQ/ledger-live/pull/23772) [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(devtools): add the account-portfolio devtool to call the Portfolio service, with a balance history chart and paged history

### Patch Changes

- Updated dependencies [[`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`08324bd`](https://github.com/LedgerHQ/ledger-live/commit/08324bd138b45b83dc0b763cddc284411a4e9577), [`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c), [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11), [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d), [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51), [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb), [`97be95e`](https://github.com/LedgerHQ/ledger-live/commit/97be95ecba1a1989b8d5ccfc5c4bdf96cc60e767), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820), [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4), [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de), [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea)]:
  - @domain/entity-account-operation@0.1.0
  - @domain/entity-account-data@0.4.0
  - @domain/api-account-data@0.4.0
  - @domain/entity-account-balance-history@0.1.0
  - @shared/api-services@0.12.0
  - @domain/entity-currency-crypto@0.18.0
  - @shared/feature-flags@0.29.0
  - @features/platform-feature-flags@0.11.0
  - @devtools/registry@0.7.0
  - @domain/entity-account-descriptor@0.4.0
  - @domain/entity-account@0.2.0
  - @features/platform-device-onboarding@0.4.0
  - @shared/env@0.12.0
  - @domain/entity-account-balance@0.2.2
  - @domain/api-account-portfolio@0.1.1
  - @domain/api-card-management@0.8.4
  - @domain/api-currency-token@0.7.1
  - @features/platform-card@0.8.3
  - @domain/entity-currency@0.4.9
  - @features/flow-pay-feature-tour@0.8.3
  - @domain/entity-account-name@0.3.1
  - @features/flow-pay-card-auth@0.11.1
  - @features/flow-pay-card-wallets@0.6.3
  - @features/flow-pay-card-widget@0.6.2

## 0.14.0-next.0

### Minor Changes

- [#24185](https://github.com/LedgerHQ/ledger-live/pull/24185) [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Store account data status and the operations windows per query, and keep the newest copy of an operation shared by several queries

- [#24169](https://github.com/LedgerHQ/ledger-live/pull/24169) [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account balance histories slice, add a Balance history page to the DevTools Accounts section and serve the balanceHistory kind for mock accounts

- [#24071](https://github.com/LedgerHQ/ledger-live/pull/24071) [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Mount the account operations slice and add an Operations page to the DevTools Accounts section

- [#23787](https://github.com/LedgerHQ/ledger-live/pull/23787) [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a `mock-accounts` devtool: `mock:2:…` descriptors served by a lazy-loaded MockSource, with their balances and paginated operations

- [#23772](https://github.com/LedgerHQ/ledger-live/pull/23772) [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - feat(devtools): add the account-portfolio devtool to call the Portfolio service, with a balance history chart and paged history

### Patch Changes

- Updated dependencies [[`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`08324bd`](https://github.com/LedgerHQ/ledger-live/commit/08324bd138b45b83dc0b763cddc284411a4e9577), [`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`7aeab58`](https://github.com/LedgerHQ/ledger-live/commit/7aeab582f0f6c8d38cf88af0c559dd37d77b9a1c), [`68196b4`](https://github.com/LedgerHQ/ledger-live/commit/68196b4642ad26ccce9b3263e45ee718572acb11), [`f95b426`](https://github.com/LedgerHQ/ledger-live/commit/f95b4268782b5cfd8cb4c14c9b0e5c6384cafa4d), [`a9d19d0`](https://github.com/LedgerHQ/ledger-live/commit/a9d19d080fbf0310c6fb7454784e8ac0682dfb51), [`566902e`](https://github.com/LedgerHQ/ledger-live/commit/566902e2101f69e0216ced4fe000daba775ff6bb), [`97be95e`](https://github.com/LedgerHQ/ledger-live/commit/97be95ecba1a1989b8d5ccfc5c4bdf96cc60e767), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820), [`e275739`](https://github.com/LedgerHQ/ledger-live/commit/e27573929d3e688afbb6544c58274e025867e6e4), [`33fc619`](https://github.com/LedgerHQ/ledger-live/commit/33fc61994dcf0265a4f98e77a2f6947f455ae6de), [`5a6a32d`](https://github.com/LedgerHQ/ledger-live/commit/5a6a32df1c7d16cd6f3e4797002224f352cb2ba9), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea)]:
  - @domain/entity-account-operation@0.1.0-next.0
  - @domain/entity-account-data@0.4.0-next.0
  - @domain/api-account-data@0.4.0-next.0
  - @domain/entity-account-balance-history@0.1.0-next.0
  - @shared/api-services@0.12.0-next.0
  - @domain/entity-currency-crypto@0.18.0-next.0
  - @shared/feature-flags@0.29.0-next.0
  - @features/platform-feature-flags@0.11.0-next.0
  - @devtools/registry@0.7.0-next.0
  - @domain/entity-account-descriptor@0.4.0-next.0
  - @domain/entity-account@0.2.0-next.0
  - @features/platform-device-onboarding@0.4.0-next.0
  - @shared/env@0.12.0-next.0
  - @domain/entity-account-balance@0.2.2-next.0
  - @domain/api-account-portfolio@0.1.1-next.0
  - @domain/api-card-management@0.8.4-next.0
  - @domain/api-currency-token@0.7.1-next.0
  - @features/platform-card@0.8.3-next.0
  - @domain/entity-currency@0.4.9-next.0
  - @features/flow-pay-feature-tour@0.8.3-next.0
  - @domain/entity-account-name@0.3.1-next.0
  - @features/flow-pay-card-auth@0.11.1-next.0
  - @features/flow-pay-card-wallets@0.6.3-next.0
  - @features/flow-pay-card-widget@0.6.2-next.0

## 0.13.0

### Minor Changes

- [#23614](https://github.com/LedgerHQ/ledger-live/pull/23614) [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18) Thanks [@thesan](https://github.com/thesan)! - Add the App config devtool: it shows the default option of the build, then lists each app config switch with its options and their values, the option the session runs on and the one saved for the next. Selecting an option saves its id, and selecting the default removes it so the switch follows the default again; neither reloads. The Reload button (Restart on mobile) only appears while a saved option differs from the current one, and applies every saved change at once: a renderer reload on desktop, an app restart on mobile. A search bar and an All / Switched filter narrow the list. `resolveAppConfig` now returns `{ config, session }`: `session` is what it resolved the session from, which both stores pass to `createAppConfigMiddleware` with their reload. The middleware sets the new `appConfig` slice, saves the `selectAppConfigOption` and `resetAppConfigSwitch` actions to the storage and reloads on `reloadAppConfig`. `ConfigStorage` gains `remove`.

- [#23788](https://github.com/LedgerHQ/ledger-live/pull/23788) [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c) Thanks [@thesan](https://github.com/thesan)! - Add dev values to the app config on staging-default builds: each switch offers Dev | Staging | Prod and each fixed value Dev | Fixed in the App config devtool, which now also lists the fixed values. On Dev the values are text fields; a switch on Dev runs on its default option's values with its dev values on top, and a fixed value on its dev value. The schema of each value parses its dev value when the devtool saves it and again at boot, which ignores an invalid one. Dev values stay stored when another option is picked. Prod-default builds ignore Dev: they never offer it, never read the dev values, and ignore the selections holding `dev` without clearing them. The desktop build now defines `CONFIG_PROFILE` in every mode (`prod` outside development). `resolveAppConfig` now takes an `AppConfigStorage` (`selections` and `devValues`), `resetAppConfigSwitch` becomes `resetAppConfigSelection`, and `selectAppConfigOption` takes `{ id, selectionId }`. Playwright and Detox runs can pass dev values with `appConfigDevValues`.

- [#23589](https://github.com/LedgerHQ/ledger-live/pull/23589) [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an Accounts section to DevTools with Account data, Descriptors and Balance pages

- [#23763](https://github.com/LedgerHQ/ledger-live/pull/23763) [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read an account name by AccountUUID, and add a Names page to the DevTools Accounts section

- [#23604](https://github.com/LedgerHQ/ledger-live/pull/23604) [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d) Thanks [@sarneijim](https://github.com/sarneijim)! - Reset the device onboarding like a quit, and leave the genuine check screen even when quit comes before the device answered

- [#23560](https://github.com/LedgerHQ/ledger-live/pull/23560) [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Remove the legacyTopUp param of lwmPayTab; mobile top-up always opens the Baanx hosted page.

- [#23693](https://github.com/LedgerHQ/ledger-live/pull/23693) [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c) Thanks [@sarneijim](https://github.com/sarneijim)! - Wait in the onboarding machine for a new session before resuming after an OS update

### Patch Changes

- Updated dependencies [[`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18), [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284), [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2), [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd), [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c), [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c), [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb), [`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7), [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`d316d23`](https://github.com/LedgerHQ/ledger-live/commit/d316d23562d9fc50834d308bf978f548aa032c57), [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a), [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94), [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d), [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c), [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f), [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`c742800`](https://github.com/LedgerHQ/ledger-live/commit/c742800474dca6346e83690f414c31a747b0755f), [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc), [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2), [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c)]:
  - @shared/app-config@0.2.0
  - @devtools/registry@0.6.0
  - @shared/feature-flags@0.28.0
  - @domain/entity-currency-crypto@0.17.0
  - @domain/api-account-data@0.3.0
  - @domain/entity-account-descriptor@0.3.0
  - @domain/api-currency-token@0.7.0
  - @shared/api-services@0.11.0
  - @features/platform-device-onboarding@0.3.0
  - @features/platform-feature-flags@0.10.0
  - @domain/entity-account-data@0.3.0
  - @domain/entity-account-name@0.3.0
  - @features/flow-pay-card-auth@0.11.0
  - @domain/entity-currency@0.4.8
  - @features/flow-pay-feature-tour@0.8.2
  - @domain/entity-account-balance@0.2.1
  - @devtools/env@0.2.0
  - @features/flow-pay-card-wallets@0.6.2
  - @features/flow-pay-card-widget@0.6.1
  - @features/flow-pay-request@0.9.1
  - @shared/env@0.11.0
  - @domain/entity-account@0.1.1
  - @domain/api-card-management@0.8.3
  - @features/platform-card@0.8.2

## 0.13.0-next.0

### Minor Changes

- [#23614](https://github.com/LedgerHQ/ledger-live/pull/23614) [`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18) Thanks [@thesan](https://github.com/thesan)! - Add the App config devtool: it shows the default option of the build, then lists each app config switch with its options and their values, the option the session runs on and the one saved for the next. Selecting an option saves its id, and selecting the default removes it so the switch follows the default again; neither reloads. The Reload button (Restart on mobile) only appears while a saved option differs from the current one, and applies every saved change at once: a renderer reload on desktop, an app restart on mobile. A search bar and an All / Switched filter narrow the list. `resolveAppConfig` now returns `{ config, session }`: `session` is what it resolved the session from, which both stores pass to `createAppConfigMiddleware` with their reload. The middleware sets the new `appConfig` slice, saves the `selectAppConfigOption` and `resetAppConfigSwitch` actions to the storage and reloads on `reloadAppConfig`. `ConfigStorage` gains `remove`.

- [#23788](https://github.com/LedgerHQ/ledger-live/pull/23788) [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c) Thanks [@thesan](https://github.com/thesan)! - Add dev values to the app config on staging-default builds: each switch offers Dev | Staging | Prod and each fixed value Dev | Fixed in the App config devtool, which now also lists the fixed values. On Dev the values are text fields; a switch on Dev runs on its default option's values with its dev values on top, and a fixed value on its dev value. The schema of each value parses its dev value when the devtool saves it and again at boot, which ignores an invalid one. Dev values stay stored when another option is picked. Prod-default builds ignore Dev: they never offer it, never read the dev values, and ignore the selections holding `dev` without clearing them. The desktop build now defines `CONFIG_PROFILE` in every mode (`prod` outside development). `resolveAppConfig` now takes an `AppConfigStorage` (`selections` and `devValues`), `resetAppConfigSwitch` becomes `resetAppConfigSelection`, and `selectAppConfigOption` takes `{ id, selectionId }`. Playwright and Detox runs can pass dev values with `appConfigDevValues`.

- [#23589](https://github.com/LedgerHQ/ledger-live/pull/23589) [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add an Accounts section to DevTools with Account data, Descriptors and Balance pages

- [#23763](https://github.com/LedgerHQ/ledger-live/pull/23763) [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read an account name by AccountUUID, and add a Names page to the DevTools Accounts section

- [#23604](https://github.com/LedgerHQ/ledger-live/pull/23604) [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d) Thanks [@sarneijim](https://github.com/sarneijim)! - Reset the device onboarding like a quit, and leave the genuine check screen even when quit comes before the device answered

- [#23560](https://github.com/LedgerHQ/ledger-live/pull/23560) [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844) Thanks [@liviuciulinaru](https://github.com/liviuciulinaru)! - Remove the legacyTopUp param of lwmPayTab; mobile top-up always opens the Baanx hosted page.

- [#23693](https://github.com/LedgerHQ/ledger-live/pull/23693) [`bfaac14`](https://github.com/LedgerHQ/ledger-live/commit/bfaac14201bb12b1f4b6e6a6d68ab4a0daa55b5c) Thanks [@sarneijim](https://github.com/sarneijim)! - Wait in the onboarding machine for a new session before resuming after an OS update

### Patch Changes

- Updated dependencies [[`3bc8d98`](https://github.com/LedgerHQ/ledger-live/commit/3bc8d98b404d2f0c65cb7845025f316a5a8d2b18), [`bf9665d`](https://github.com/LedgerHQ/ledger-live/commit/bf9665df5c5cbd287d740afb4d51933943d99284), [`0c04ab2`](https://github.com/LedgerHQ/ledger-live/commit/0c04ab223b387417a27eebbf64459bcd17ea3dc2), [`a405f99`](https://github.com/LedgerHQ/ledger-live/commit/a405f99bb6bf9b2c88a4f28f7f0ef3339bac63cd), [`2925816`](https://github.com/LedgerHQ/ledger-live/commit/29258167ffa59d7ad3337cdf2ed9ba5e37a1e86c), [`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c), [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb), [`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7), [`e8f69f6`](https://github.com/LedgerHQ/ledger-live/commit/e8f69f6cecfb104cddd8438ca6fcbd8995f1d488), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`d316d23`](https://github.com/LedgerHQ/ledger-live/commit/d316d23562d9fc50834d308bf978f548aa032c57), [`dbaf56d`](https://github.com/LedgerHQ/ledger-live/commit/dbaf56ddb47f5a43221feba193700cf40f4a46df), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a), [`8fd06da`](https://github.com/LedgerHQ/ledger-live/commit/8fd06da45f7c15ed712e8e1f15719e3165fa6f94), [`cc184a6`](https://github.com/LedgerHQ/ledger-live/commit/cc184a681ef7716368e8df7bab1a05abb9cb576d), [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c), [`4216add`](https://github.com/LedgerHQ/ledger-live/commit/4216addd84f49f073e5bd7c0ae7019f40799955f), [`16c5384`](https://github.com/LedgerHQ/ledger-live/commit/16c53841ba22597fa03608205c7ccac9c121e844), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`c742800`](https://github.com/LedgerHQ/ledger-live/commit/c742800474dca6346e83690f414c31a747b0755f), [`8d462cb`](https://github.com/LedgerHQ/ledger-live/commit/8d462cbfd64fec0e533396e7b7316a17550733bc), [`ffd02a9`](https://github.com/LedgerHQ/ledger-live/commit/ffd02a95c452560d606ad30588f15ff5d2182763), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2), [`4031174`](https://github.com/LedgerHQ/ledger-live/commit/40311746f2633cf914b42999781266e64d54dc7c)]:
  - @shared/app-config@0.2.0-next.0
  - @devtools/registry@0.6.0-next.0
  - @shared/feature-flags@0.28.0-next.0
  - @domain/entity-currency-crypto@0.17.0-next.0
  - @domain/api-account-data@0.3.0-next.0
  - @domain/entity-account-descriptor@0.3.0-next.0
  - @domain/api-currency-token@0.7.0-next.0
  - @shared/api-services@0.11.0-next.0
  - @features/platform-device-onboarding@0.3.0-next.0
  - @features/platform-feature-flags@0.10.0-next.0
  - @domain/entity-account-data@0.3.0-next.0
  - @domain/entity-account-name@0.3.0-next.0
  - @features/flow-pay-card-auth@0.11.0-next.0
  - @domain/entity-currency@0.4.8-next.0
  - @features/flow-pay-feature-tour@0.8.2-next.0
  - @domain/entity-account-balance@0.2.1-next.0
  - @devtools/env@0.2.0
  - @features/flow-pay-card-wallets@0.6.2-next.0
  - @features/flow-pay-card-widget@0.6.1-next.0
  - @features/flow-pay-request@0.9.1-next.0
  - @shared/env@0.11.0
  - @domain/entity-account@0.1.1-next.0
  - @domain/api-card-management@0.8.3-next.0
  - @features/platform-card@0.8.2-next.0

## 0.12.0

### Minor Changes

- [#23151](https://github.com/LedgerHQ/ledger-live/pull/23151) [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show and export QA onboarding logs with the device answers and the machine context, and toggle the deviceOnboarding flag from the devtool

- [#23102](https://github.com/LedgerHQ/ledger-live/pull/23102) [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280) Thanks [@sarneijim](https://github.com/sarneijim)! - Move the shared device onboarding machine to features/platform

- [#23472](https://github.com/LedgerHQ/ledger-live/pull/23472) [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083) Thanks [@sarneijim](https://github.com/sarneijim)! - Add connectUnseededDevice to deviceOnboarding and edit that mock from the mobile onboarding devtool

### Patch Changes

- Updated dependencies [[`a86963c`](https://github.com/LedgerHQ/ledger-live/commit/a86963c2401573e3d5fef6b9623bae1e23126178), [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9), [`39529a8`](https://github.com/LedgerHQ/ledger-live/commit/39529a8a0df1a57d4e75218f098a4b367452627c), [`ead8b59`](https://github.com/LedgerHQ/ledger-live/commit/ead8b59eafe301b82efbe38bf6d2379b6e77b233), [`b79ccab`](https://github.com/LedgerHQ/ledger-live/commit/b79ccab839cc7916ff3ecd910479904f87a6e59d), [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574), [`75498cf`](https://github.com/LedgerHQ/ledger-live/commit/75498cf55065bccf17d09b780866ae031c01701a), [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711), [`ed10647`](https://github.com/LedgerHQ/ledger-live/commit/ed10647dedd2642ac5316f89595b618180097e33), [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1), [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280), [`2c6e74a`](https://github.com/LedgerHQ/ledger-live/commit/2c6e74a12a542cb47507ec98ae85ace8fa526171), [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083), [`02b383b`](https://github.com/LedgerHQ/ledger-live/commit/02b383b7d11352d121556bb6f0a076c2b960b9eb)]:
  - @shared/feature-flags@0.27.0
  - @shared/env@0.11.0
  - @features/flow-pay-card-widget@0.6.0
  - @features/flow-pay-request@0.9.0
  - @features/platform-device-onboarding@0.2.0
  - @features/flow-pay-feature-tour@0.8.1
  - @features/platform-feature-flags@0.9.1
  - @features/flow-pay-card-auth@0.10.1
  - @domain/entity-currency@0.4.7
  - @shared/api-services@0.10.1
  - @devtools/registry@0.5.3
  - @devtools/env@0.2.0
  - @features/flow-pay-card-wallets@0.6.1
  - @domain/api-card-management@0.8.2
  - @features/platform-card@0.8.1

## 0.12.0-next.0

### Minor Changes

- [#23151](https://github.com/LedgerHQ/ledger-live/pull/23151) [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show and export QA onboarding logs with the device answers and the machine context, and toggle the deviceOnboarding flag from the devtool

- [#23102](https://github.com/LedgerHQ/ledger-live/pull/23102) [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280) Thanks [@sarneijim](https://github.com/sarneijim)! - Move the shared device onboarding machine to features/platform

- [#23472](https://github.com/LedgerHQ/ledger-live/pull/23472) [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083) Thanks [@sarneijim](https://github.com/sarneijim)! - Add connectUnseededDevice to deviceOnboarding and edit that mock from the mobile onboarding devtool

### Patch Changes

- Updated dependencies [[`a86963c`](https://github.com/LedgerHQ/ledger-live/commit/a86963c2401573e3d5fef6b9623bae1e23126178), [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9), [`39529a8`](https://github.com/LedgerHQ/ledger-live/commit/39529a8a0df1a57d4e75218f098a4b367452627c), [`ead8b59`](https://github.com/LedgerHQ/ledger-live/commit/ead8b59eafe301b82efbe38bf6d2379b6e77b233), [`b79ccab`](https://github.com/LedgerHQ/ledger-live/commit/b79ccab839cc7916ff3ecd910479904f87a6e59d), [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574), [`75498cf`](https://github.com/LedgerHQ/ledger-live/commit/75498cf55065bccf17d09b780866ae031c01701a), [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711), [`ed10647`](https://github.com/LedgerHQ/ledger-live/commit/ed10647dedd2642ac5316f89595b618180097e33), [`004d896`](https://github.com/LedgerHQ/ledger-live/commit/004d8965c325b6ff60d5a2ebcc1c763b7a7bf4d1), [`4d77514`](https://github.com/LedgerHQ/ledger-live/commit/4d775144f5032153be92d736a2f029aeb1223280), [`2c6e74a`](https://github.com/LedgerHQ/ledger-live/commit/2c6e74a12a542cb47507ec98ae85ace8fa526171), [`b88647d`](https://github.com/LedgerHQ/ledger-live/commit/b88647dca4c613663bca4ba0d62c2296b95ac083), [`02b383b`](https://github.com/LedgerHQ/ledger-live/commit/02b383b7d11352d121556bb6f0a076c2b960b9eb)]:
  - @shared/feature-flags@0.27.0-next.0
  - @shared/env@0.11.0-next.0
  - @features/flow-pay-card-widget@0.6.0-next.0
  - @features/flow-pay-request@0.9.0-next.0
  - @features/platform-device-onboarding@0.2.0-next.0
  - @features/flow-pay-feature-tour@0.8.1-next.0
  - @features/platform-feature-flags@0.9.1-next.0
  - @features/flow-pay-card-auth@0.10.1-next.0
  - @domain/entity-currency@0.4.7-next.0
  - @shared/api-services@0.10.1-next.0
  - @devtools/registry@0.5.3-next.0
  - @devtools/env@0.2.0
  - @features/flow-pay-card-wallets@0.6.1-next.0
  - @domain/api-card-management@0.8.2-next.0
  - @features/platform-card@0.8.1-next.0

## 0.11.0

### Minor Changes

- [#22880](https://github.com/LedgerHQ/ledger-live/pull/22880) [`1b78e74`](https://github.com/LedgerHQ/ledger-live/commit/1b78e7406cc6b871ebf50590a03f47848c1718a9) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Pay card devtool: add the card live app and card disclaimer toggles on web, and keep only one card face on at a time.

- [#22869](https://github.com/LedgerHQ/ledger-live/pull/22869) [`eb65ce4`](https://github.com/LedgerHQ/ledger-live/commit/eb65ce49ea0fa2d2c44f79fd2b0f8de365ae5e53) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add feature-flag scenarios for the native Pay card, Card live app login, and CL Card disclaimer

- [#23150](https://github.com/LedgerHQ/ledger-live/pull/23150) [`4dec481`](https://github.com/LedgerHQ/ledger-live/commit/4dec481cf274c6db74c334e5a74df574a8d04f54) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Keep the device onboarding session in the machine context, follow a new session on reconnect, and let the host run the exit actions

### Patch Changes

- Updated dependencies [[`20bf9b0`](https://github.com/LedgerHQ/ledger-live/commit/20bf9b0c8694e9a3c873da1e81fd6b310410205c), [`4028b7e`](https://github.com/LedgerHQ/ledger-live/commit/4028b7e53019ef07b2e94a6559c5f8a6ba54b82f), [`23455ab`](https://github.com/LedgerHQ/ledger-live/commit/23455abfdc26b44eedd77a1c990a6721dadd3f5c), [`bf29f88`](https://github.com/LedgerHQ/ledger-live/commit/bf29f888316e5d8d9049b763a8c77ce9850f07df), [`c9b7594`](https://github.com/LedgerHQ/ledger-live/commit/c9b75949c8f01cade6b061bd5b6ecb0af5b0ec5f), [`01ee590`](https://github.com/LedgerHQ/ledger-live/commit/01ee5909821c32b21577295f03f57a970e8fad2f), [`e7996b4`](https://github.com/LedgerHQ/ledger-live/commit/e7996b4bb9f13726af09cc5202d26d1e471563ef), [`eb23867`](https://github.com/LedgerHQ/ledger-live/commit/eb23867603dc4e80723cdfe5486c28bc88d57014), [`ff5e1b0`](https://github.com/LedgerHQ/ledger-live/commit/ff5e1b0f5a315aaccd3e23aeb8ccd2c7d48730f4), [`f5fa6e1`](https://github.com/LedgerHQ/ledger-live/commit/f5fa6e18fe429074cda26578f8b0c4642927e0d6), [`29b0e0c`](https://github.com/LedgerHQ/ledger-live/commit/29b0e0c324494c21d82f5deb26f6774c3c5aca6f), [`f3b3c1c`](https://github.com/LedgerHQ/ledger-live/commit/f3b3c1c8479c2ae12d6a57eef030b04b2e665483), [`77e7162`](https://github.com/LedgerHQ/ledger-live/commit/77e716257785645b79027b580fcef2dfbab7ad3b), [`57921f9`](https://github.com/LedgerHQ/ledger-live/commit/57921f955b6c07389cb78d4c087c881667858dc2), [`514d6f9`](https://github.com/LedgerHQ/ledger-live/commit/514d6f937e082fa8b86d87bcf170cc2ec57d51e0), [`eb65ce4`](https://github.com/LedgerHQ/ledger-live/commit/eb65ce49ea0fa2d2c44f79fd2b0f8de365ae5e53), [`f45fc80`](https://github.com/LedgerHQ/ledger-live/commit/f45fc8027562e53cdbd3500a2884084df6a4af8e), [`4dec481`](https://github.com/LedgerHQ/ledger-live/commit/4dec481cf274c6db74c334e5a74df574a8d04f54), [`dce4fb6`](https://github.com/LedgerHQ/ledger-live/commit/dce4fb6a4ec291153cc5b4d5a0d5000f777007e1), [`bed3cf9`](https://github.com/LedgerHQ/ledger-live/commit/bed3cf9bd880e00d51fc90849dca3741b9ab779f), [`91ad9a0`](https://github.com/LedgerHQ/ledger-live/commit/91ad9a0e481e3935f80089a800293a4733aef450), [`2b2eee6`](https://github.com/LedgerHQ/ledger-live/commit/2b2eee6a4abfb86615f3e5a628f518b5a9c58dad), [`9717369`](https://github.com/LedgerHQ/ledger-live/commit/97173699dce7021d1c78713a72c4d79406324877), [`63c700c`](https://github.com/LedgerHQ/ledger-live/commit/63c700c28652b8a48e4ef57a6b73380b12434e61), [`69284e8`](https://github.com/LedgerHQ/ledger-live/commit/69284e8fff6db3afdf4b0c05254214baa8e4762b), [`bcd25fd`](https://github.com/LedgerHQ/ledger-live/commit/bcd25fd87bda9e7e8b7c3ee2a243d3e241adc0b0), [`f482212`](https://github.com/LedgerHQ/ledger-live/commit/f48221278738b5b3accf7199c23e6dd84c48c27e)]:
  - @features/flow-pay-request@0.8.0
  - @shared/feature-flags@0.26.0
  - @shared/api-services@0.10.0
  - @shared/env@0.10.0
  - @ledgerhq/device-onboarding@0.5.0
  - @features/platform-card@0.8.0
  - @features/flow-pay-card-auth@0.10.0
  - @features/platform-feature-flags@0.9.0
  - @features/flow-pay-feature-tour@0.8.0
  - @features/flow-pay-card-wallets@0.6.0
  - @domain/entity-currency@0.4.6
  - @domain/api-card-management@0.8.1
  - @devtools/registry@0.5.2
  - @features/flow-pay-card-widget@0.5.1
  - @domain/entity-card-asset-mapping@0.7.0

## 0.11.0-next.0

### Minor Changes

- [#22880](https://github.com/LedgerHQ/ledger-live/pull/22880) [`1b78e74`](https://github.com/LedgerHQ/ledger-live/commit/1b78e7406cc6b871ebf50590a03f47848c1718a9) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Pay card devtool: add the card live app and card disclaimer toggles on web, and keep only one card face on at a time.

- [#22869](https://github.com/LedgerHQ/ledger-live/pull/22869) [`eb65ce4`](https://github.com/LedgerHQ/ledger-live/commit/eb65ce49ea0fa2d2c44f79fd2b0f8de365ae5e53) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add feature-flag scenarios for the native Pay card, Card live app login, and CL Card disclaimer

- [#23150](https://github.com/LedgerHQ/ledger-live/pull/23150) [`4dec481`](https://github.com/LedgerHQ/ledger-live/commit/4dec481cf274c6db74c334e5a74df574a8d04f54) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Keep the device onboarding session in the machine context, follow a new session on reconnect, and let the host run the exit actions

### Patch Changes

- Updated dependencies [[`20bf9b0`](https://github.com/LedgerHQ/ledger-live/commit/20bf9b0c8694e9a3c873da1e81fd6b310410205c), [`4028b7e`](https://github.com/LedgerHQ/ledger-live/commit/4028b7e53019ef07b2e94a6559c5f8a6ba54b82f), [`23455ab`](https://github.com/LedgerHQ/ledger-live/commit/23455abfdc26b44eedd77a1c990a6721dadd3f5c), [`bf29f88`](https://github.com/LedgerHQ/ledger-live/commit/bf29f888316e5d8d9049b763a8c77ce9850f07df), [`c9b7594`](https://github.com/LedgerHQ/ledger-live/commit/c9b75949c8f01cade6b061bd5b6ecb0af5b0ec5f), [`01ee590`](https://github.com/LedgerHQ/ledger-live/commit/01ee5909821c32b21577295f03f57a970e8fad2f), [`e7996b4`](https://github.com/LedgerHQ/ledger-live/commit/e7996b4bb9f13726af09cc5202d26d1e471563ef), [`eb23867`](https://github.com/LedgerHQ/ledger-live/commit/eb23867603dc4e80723cdfe5486c28bc88d57014), [`ff5e1b0`](https://github.com/LedgerHQ/ledger-live/commit/ff5e1b0f5a315aaccd3e23aeb8ccd2c7d48730f4), [`f5fa6e1`](https://github.com/LedgerHQ/ledger-live/commit/f5fa6e18fe429074cda26578f8b0c4642927e0d6), [`29b0e0c`](https://github.com/LedgerHQ/ledger-live/commit/29b0e0c324494c21d82f5deb26f6774c3c5aca6f), [`f3b3c1c`](https://github.com/LedgerHQ/ledger-live/commit/f3b3c1c8479c2ae12d6a57eef030b04b2e665483), [`77e7162`](https://github.com/LedgerHQ/ledger-live/commit/77e716257785645b79027b580fcef2dfbab7ad3b), [`57921f9`](https://github.com/LedgerHQ/ledger-live/commit/57921f955b6c07389cb78d4c087c881667858dc2), [`514d6f9`](https://github.com/LedgerHQ/ledger-live/commit/514d6f937e082fa8b86d87bcf170cc2ec57d51e0), [`eb65ce4`](https://github.com/LedgerHQ/ledger-live/commit/eb65ce49ea0fa2d2c44f79fd2b0f8de365ae5e53), [`f45fc80`](https://github.com/LedgerHQ/ledger-live/commit/f45fc8027562e53cdbd3500a2884084df6a4af8e), [`4dec481`](https://github.com/LedgerHQ/ledger-live/commit/4dec481cf274c6db74c334e5a74df574a8d04f54), [`dce4fb6`](https://github.com/LedgerHQ/ledger-live/commit/dce4fb6a4ec291153cc5b4d5a0d5000f777007e1), [`bed3cf9`](https://github.com/LedgerHQ/ledger-live/commit/bed3cf9bd880e00d51fc90849dca3741b9ab779f), [`91ad9a0`](https://github.com/LedgerHQ/ledger-live/commit/91ad9a0e481e3935f80089a800293a4733aef450), [`2b2eee6`](https://github.com/LedgerHQ/ledger-live/commit/2b2eee6a4abfb86615f3e5a628f518b5a9c58dad), [`9717369`](https://github.com/LedgerHQ/ledger-live/commit/97173699dce7021d1c78713a72c4d79406324877), [`63c700c`](https://github.com/LedgerHQ/ledger-live/commit/63c700c28652b8a48e4ef57a6b73380b12434e61), [`69284e8`](https://github.com/LedgerHQ/ledger-live/commit/69284e8fff6db3afdf4b0c05254214baa8e4762b), [`bcd25fd`](https://github.com/LedgerHQ/ledger-live/commit/bcd25fd87bda9e7e8b7c3ee2a243d3e241adc0b0), [`f482212`](https://github.com/LedgerHQ/ledger-live/commit/f48221278738b5b3accf7199c23e6dd84c48c27e)]:
  - @features/flow-pay-request@0.8.0-next.0
  - @shared/feature-flags@0.26.0-next.0
  - @shared/api-services@0.10.0-next.0
  - @shared/env@0.10.0-next.0
  - @ledgerhq/device-onboarding@0.5.0-next.0
  - @features/platform-card@0.8.0-next.0
  - @features/flow-pay-card-auth@0.10.0-next.0
  - @features/platform-feature-flags@0.9.0-next.0
  - @features/flow-pay-feature-tour@0.8.0-next.0
  - @features/flow-pay-card-wallets@0.6.0-next.0
  - @domain/entity-currency@0.4.6-next.0
  - @domain/api-card-management@0.8.1-next.0
  - @devtools/registry@0.5.2-next.0
  - @features/flow-pay-card-widget@0.5.1-next.0
  - @domain/entity-card-asset-mapping@0.7.0

## 0.10.0

### Minor Changes

- [#22899](https://github.com/LedgerHQ/ledger-live/pull/22899) [`3b5a959`](https://github.com/LedgerHQ/ledger-live/commit/3b5a959ffd24bc06a91bb608924c0575d62eb753) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Pay card devtool: add the card live app and card disclaimer toggles on web, and keep only one card face on at a time.

- [#22442](https://github.com/LedgerHQ/ledger-live/pull/22442) [`70d0b90`](https://github.com/LedgerHQ/ledger-live/commit/70d0b90b67ff013f19318378c78a3f3d442f773b) Thanks [@tonykhaov](https://github.com/tonykhaov)! - fix(pay-card): keep lifecycle tracking waiting on onboarding refetches

  `useCardOnboardingStatus` now reports `isFetching` next to `isLoading`, which covers the first
  read only. The lifecycle tracking and the Pay Card devtool read it, so a milestone is no longer
  derived from onboarding signals that a refetch is about to replace.

- [#22889](https://github.com/LedgerHQ/ledger-live/pull/22889) [`fe55ea3`](https://github.com/LedgerHQ/ledger-live/commit/fe55ea349a8227d398bd570e68a8756392a4dd21) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Add feature-flag scenarios for the native Pay card, Card live app login, and CL Card disclaimer

- [#22522](https://github.com/LedgerHQ/ledger-live/pull/22522) [`e19e6cf`](https://github.com/LedgerHQ/ledger-live/commit/e19e6cf36074363d22085b6c85c54ef964eb382c) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Fix the cropped transaction name and date on a card charge funded by several assets, and round card crypto amounts like the rest of the product. A devtool action and a mock fixture now produce such a charge.

### Patch Changes

- Updated dependencies [[`b42673e`](https://github.com/LedgerHQ/ledger-live/commit/b42673eed68aba6b2885486d7294f5f9163f721d), [`cee85b4`](https://github.com/LedgerHQ/ledger-live/commit/cee85b47d7d1f414e23935e77c9ad22d98ddf994), [`bc28500`](https://github.com/LedgerHQ/ledger-live/commit/bc2850004d7cbc59aac8093b3739bfcc351daf43), [`5adf8f3`](https://github.com/LedgerHQ/ledger-live/commit/5adf8f3b844e21895aa17f96a620a2dfa6b679ad), [`d6866e7`](https://github.com/LedgerHQ/ledger-live/commit/d6866e7dc7ced8898ac585d4e34d9667d9ad7f17), [`f8c92f9`](https://github.com/LedgerHQ/ledger-live/commit/f8c92f9300d4b8268949ed7aff5a6781ed7f60a8), [`7fd570c`](https://github.com/LedgerHQ/ledger-live/commit/7fd570cd3868a675dad0d77136734eab63f11bd1), [`739334b`](https://github.com/LedgerHQ/ledger-live/commit/739334b0d854a3b11d9a2b6ba47ce022dc0797d9), [`b4599a5`](https://github.com/LedgerHQ/ledger-live/commit/b4599a58f817aa233be256d6f755a0fd4d0fc8a5), [`83fac3e`](https://github.com/LedgerHQ/ledger-live/commit/83fac3e00782840d1f118180dfb9afb9a484952c), [`b6a9b53`](https://github.com/LedgerHQ/ledger-live/commit/b6a9b531267360fdca64b8db22dd8781aa414dd9), [`68f4179`](https://github.com/LedgerHQ/ledger-live/commit/68f41798cae68cd1b91f291d5447514b80fd6f49), [`ea90542`](https://github.com/LedgerHQ/ledger-live/commit/ea90542540f47a76c18cf5f440bb98b9be71c837), [`e8518d7`](https://github.com/LedgerHQ/ledger-live/commit/e8518d7f0b88096552c6a8f74ffe5752bc517a39), [`56640ba`](https://github.com/LedgerHQ/ledger-live/commit/56640ba2c03cec8555f7452da785c8dd949ec010), [`5ff6348`](https://github.com/LedgerHQ/ledger-live/commit/5ff6348d1505e805bdbbff64685b0b97bc2a8981), [`41eca65`](https://github.com/LedgerHQ/ledger-live/commit/41eca657432071ba1d22029b79be85ca3eff6a94), [`912b087`](https://github.com/LedgerHQ/ledger-live/commit/912b0877538bd06cc7187b90e2eab8182fe55034), [`defb949`](https://github.com/LedgerHQ/ledger-live/commit/defb949c02d9d0d935882eb8e8617d000e18b163), [`70d0b90`](https://github.com/LedgerHQ/ledger-live/commit/70d0b90b67ff013f19318378c78a3f3d442f773b), [`3d41eab`](https://github.com/LedgerHQ/ledger-live/commit/3d41eab30728e94a21c53d4d4d9fe6eec27a5ce1), [`ae229f2`](https://github.com/LedgerHQ/ledger-live/commit/ae229f27b250d6bdd06af1b06a2912a8c556a27c), [`3fdebf4`](https://github.com/LedgerHQ/ledger-live/commit/3fdebf4a84f5630192e50aef9a0a60b0c56f6a2f), [`a39ba90`](https://github.com/LedgerHQ/ledger-live/commit/a39ba900d889155ebc4fe2cab88f82a715e3f605), [`fc6f187`](https://github.com/LedgerHQ/ledger-live/commit/fc6f1878bb1fa7f0c87c18478abbb194c6edee0d), [`6fa8121`](https://github.com/LedgerHQ/ledger-live/commit/6fa81215cdeade45495994d5dc7dc0477c097e2c), [`fe55ea3`](https://github.com/LedgerHQ/ledger-live/commit/fe55ea349a8227d398bd570e68a8756392a4dd21), [`dccea32`](https://github.com/LedgerHQ/ledger-live/commit/dccea322ed808abfa4e6829364fe945cd0a58383), [`86dbc48`](https://github.com/LedgerHQ/ledger-live/commit/86dbc48147fa1a16aa79c81f844ffe5117b29494), [`b8a4056`](https://github.com/LedgerHQ/ledger-live/commit/b8a405658b70b0ca43ec94bff53c5d13e2c16487), [`4f0fdc3`](https://github.com/LedgerHQ/ledger-live/commit/4f0fdc3d78ac46e4396106eaf10e20ca6c0ed3cf), [`0e98a58`](https://github.com/LedgerHQ/ledger-live/commit/0e98a58c4f313f55c088be010a360c6d85ea7d43), [`c119e0d`](https://github.com/LedgerHQ/ledger-live/commit/c119e0d38f626314cf679bfa06420ce0e4bca03b), [`e19e6cf`](https://github.com/LedgerHQ/ledger-live/commit/e19e6cf36074363d22085b6c85c54ef964eb382c), [`8c486aa`](https://github.com/LedgerHQ/ledger-live/commit/8c486aabe3dbd100b21e43d3f344fda5142858ed), [`df5d8c9`](https://github.com/LedgerHQ/ledger-live/commit/df5d8c96892094fc6faf06992f415e88ff64b5c8)]:
  - @domain/api-card-management@0.8.0
  - @features/flow-pay-card-wallets@0.5.0
  - @features/platform-card@0.7.0
  - @features/flow-pay-card-auth@0.9.0
  - @features/flow-pay-card-widget@0.5.0
  - @shared/feature-flags@0.25.0
  - @shared/env@0.9.0
  - @features/flow-pay-feature-tour@0.7.0
  - @features/flow-pay-request@0.7.0
  - @shared/api-services@0.9.0
  - @devtools/registry@0.5.1
  - @features/platform-feature-flags@0.8.1
  - @domain/entity-currency@0.4.5

## 0.10.0-next.4

### Patch Changes

- Updated dependencies [[`5ff6348`](https://github.com/LedgerHQ/ledger-live/commit/5ff6348d1505e805bdbbff64685b0b97bc2a8981)]:
  - @features/flow-pay-card-auth@0.9.0-next.3

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
