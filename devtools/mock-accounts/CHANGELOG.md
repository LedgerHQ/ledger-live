# @devtools/mock-accounts

## 0.8.0

### Minor Changes

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @domain/entity-account@0.7.0
  - @domain/entity-currency-crypto@0.23.0
  - @domain/entity-derivation-path@0.5.0
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-gate@0.3.0
  - @domain/entity-account-descriptor@0.10.0
  - @domain/entity-account-receive@0.3.0
  - @domain/api-account-data@0.9.0
  - @domain/entity-account-balance@0.5.1
  - @domain/entity-account-balance-history@0.4.2
  - @domain/entity-account-data@0.7.2
  - @domain/entity-account-operation@0.5.1
  - @domain/entity-network@0.2.2

## 0.8.0-next.0

### Minor Changes

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @domain/entity-account@0.7.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @domain/entity-derivation-path@0.5.0-next.0
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-gate@0.3.0-next.0
  - @domain/entity-account-descriptor@0.10.0-next.0
  - @domain/entity-account-receive@0.3.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @domain/entity-account-balance@0.5.1-next.0
  - @domain/entity-account-balance-history@0.4.2-next.0
  - @domain/entity-account-data@0.7.2-next.0
  - @domain/entity-account-operation@0.5.1-next.0
  - @domain/entity-network@0.2.2-next.0

## 0.7.0

### Minor Changes

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

### Patch Changes

- Updated dependencies [[`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345)]:
  - @domain/entity-account-operation@0.5.0
  - @domain/entity-account-balance@0.5.0
  - @domain/entity-account-descriptor@0.9.0
  - @domain/api-account-data@0.8.0
  - @domain/entity-currency-crypto@0.22.0
  - @domain/entity-derivation@0.4.0
  - @domain/entity-account@0.6.0
  - @domain/entity-account-balance-history@0.4.1
  - @domain/entity-account-receive@0.2.1
  - @domain/entity-account-status@0.2.1
  - @domain/entity-network@0.2.1
  - @domain/entity-account-data@0.7.1

## 0.7.0-next.0

### Minor Changes

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

### Patch Changes

- Updated dependencies [[`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345)]:
  - @domain/entity-account-operation@0.5.0-next.0
  - @domain/entity-account-balance@0.5.0-next.0
  - @domain/entity-account-descriptor@0.9.0-next.0
  - @domain/api-account-data@0.8.0-next.0
  - @domain/entity-currency-crypto@0.22.0-next.0
  - @domain/entity-derivation@0.4.0-next.0
  - @domain/entity-account@0.6.0-next.0
  - @domain/entity-account-balance-history@0.4.1-next.0
  - @domain/entity-account-receive@0.2.1-next.0
  - @domain/entity-account-status@0.2.1-next.0
  - @domain/entity-network@0.2.1-next.0
  - @domain/entity-account-data@0.7.1-next.0

## 0.6.0

### Minor Changes

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f)]:
  - @domain/entity-currency-crypto@0.21.0
  - @domain/entity-account-status@0.2.0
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

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
