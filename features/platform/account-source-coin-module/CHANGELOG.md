# @features/platform-account-source-coin-module

## 0.8.0-next.0

### Minor Changes

- [#26579](https://github.com/LedgerHQ/ledger-live/pull/26579) [`47d6d16`](https://github.com/LedgerHQ/ledger-live/commit/47d6d16ec996caf1f614ea656316925b36d446c0) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Add the Cardano vote delegation operation type, CIP-129 DRep ID parsing and the vote target type

### Patch Changes

- Updated dependencies [[`47d6d16`](https://github.com/LedgerHQ/ledger-live/commit/47d6d16ec996caf1f614ea656316925b36d446c0)]:
  - @domain/entity-account-operation@0.6.0-next.0

## 0.7.0

### Minor Changes

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-gate@0.3.0
  - @domain/entity-account-descriptor@0.10.0
  - @domain/entity-account-receive@0.3.0
  - @domain/api-account-data@0.9.0
  - @domain/entity-account-balance@0.5.1
  - @domain/entity-account-data@0.7.2
  - @domain/entity-account-operation@0.5.1
  - @domain/entity-account-staking@0.2.1
  - @domain/entity-network@0.2.2

## 0.7.0-next.0

### Minor Changes

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-gate@0.3.0-next.0
  - @domain/entity-account-descriptor@0.10.0-next.0
  - @domain/entity-account-receive@0.3.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @domain/entity-account-balance@0.5.1-next.0
  - @domain/entity-account-data@0.7.2-next.0
  - @domain/entity-account-operation@0.5.1-next.0
  - @domain/entity-account-staking@0.2.1-next.0
  - @domain/entity-network@0.2.2-next.0

## 0.6.0

### Minor Changes

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25746](https://github.com/LedgerHQ/ledger-live/pull/25746) [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read staking kind directly from CoinModuleApi.getStakes in CoinModuleSource

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

### Patch Changes

- Updated dependencies [[`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c)]:
  - @domain/entity-account-operation@0.5.0
  - @domain/entity-account-balance@0.5.0
  - @domain/entity-account-staking@0.2.0
  - @domain/entity-account-descriptor@0.9.0
  - @domain/api-account-data@0.8.0
  - @domain/entity-account-receive@0.2.1
  - @domain/entity-account-status@0.2.1
  - @domain/entity-network@0.2.1
  - @domain/entity-account-data@0.7.1

## 0.6.0-next.0

### Minor Changes

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25746](https://github.com/LedgerHQ/ledger-live/pull/25746) [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read staking kind directly from CoinModuleApi.getStakes in CoinModuleSource

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

### Patch Changes

- Updated dependencies [[`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c)]:
  - @domain/entity-account-operation@0.5.0-next.0
  - @domain/entity-account-balance@0.5.0-next.0
  - @domain/entity-account-staking@0.2.0-next.0
  - @domain/entity-account-descriptor@0.9.0-next.0
  - @domain/api-account-data@0.8.0-next.0
  - @domain/entity-account-receive@0.2.1-next.0
  - @domain/entity-account-status@0.2.1-next.0
  - @domain/entity-network@0.2.1-next.0
  - @domain/entity-account-data@0.7.1-next.0

## 0.5.0

### Minor Changes

- [#25428](https://github.com/LedgerHQ/ledger-live/pull/25428) [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Follow coin-modules ADR-079: the coin module account status answers `activated` instead of `isOnboarded`, each field optional, and the asset activation gate no longer names its method

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

### Patch Changes

- Updated dependencies [[`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e)]:
  - @domain/entity-account-status@0.2.0
  - @domain/entity-account-descriptor@0.8.0
  - @domain/entity-network@0.2.0
  - @domain/entity-account-balance@0.4.0
  - @domain/entity-account-data@0.7.0
  - @domain/entity-account-operation@0.4.0
  - @domain/api-account-data@0.7.0

## 0.5.0-next.0

### Minor Changes

- [#25428](https://github.com/LedgerHQ/ledger-live/pull/25428) [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Follow coin-modules ADR-079: the coin module account status answers `activated` instead of `isOnboarded`, each field optional, and the asset activation gate no longer names its method

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

### Patch Changes

- Updated dependencies [[`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e)]:
  - @domain/entity-account-status@0.2.0-next.0
  - @domain/entity-account-descriptor@0.8.0-next.0
  - @domain/entity-network@0.2.0-next.0
  - @domain/entity-account-balance@0.4.0-next.0
  - @domain/entity-account-data@0.7.0-next.0
  - @domain/entity-account-operation@0.4.0-next.0
  - @domain/api-account-data@0.7.0-next.0

## 0.4.0

### Minor Changes

- [#25244](https://github.com/LedgerHQ/ledger-live/pull/25244) [`301aafa`](https://github.com/LedgerHQ/ledger-live/commit/301aafac69656abedfccbf8acbd4634d9eb6f9bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the accountStatus kind from the coin modules that implement getAccountStatus

### Patch Changes

- Updated dependencies [[`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143)]:
  - @domain/entity-account-status@0.1.0
  - @domain/entity-account-descriptor@0.7.0
  - @domain/api-account-data@0.6.1
  - @domain/entity-account-balance@0.3.2
  - @domain/entity-account-data@0.6.1
  - @domain/entity-account-operation@0.3.1

## 0.4.0-next.0

### Minor Changes

- [#25244](https://github.com/LedgerHQ/ledger-live/pull/25244) [`301aafa`](https://github.com/LedgerHQ/ledger-live/commit/301aafac69656abedfccbf8acbd4634d9eb6f9bb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the accountStatus kind from the coin modules that implement getAccountStatus

### Patch Changes

- Updated dependencies [[`4f46643`](https://github.com/LedgerHQ/ledger-live/commit/4f466432512683457cbdca0ce7b64ddbf678c64d), [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143)]:
  - @domain/entity-account-status@0.1.0-next.0
  - @domain/entity-account-descriptor@0.7.0-next.0
  - @domain/api-account-data@0.6.1-next.0
  - @domain/entity-account-balance@0.3.2-next.0
  - @domain/entity-account-data@0.6.1-next.0
  - @domain/entity-account-operation@0.3.1-next.0

## 0.3.0

### Minor Changes

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

### Patch Changes

- Updated dependencies [[`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @domain/api-account-data@0.6.0
  - @domain/entity-account-descriptor@0.6.0
  - @domain/entity-account-data@0.6.0
  - @domain/entity-account-operation@0.3.0
  - @domain/entity-account-balance@0.3.1

## 0.3.0-next.0

### Minor Changes

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

### Patch Changes

- Updated dependencies [[`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8), [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa), [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163), [`0cf44d5`](https://github.com/LedgerHQ/ledger-live/commit/0cf44d56a449fb0f4448cd6f8e02c880fc47adb2)]:
  - @domain/api-account-data@0.6.0-next.0
  - @domain/entity-account-descriptor@0.6.0-next.0
  - @domain/entity-account-data@0.6.0-next.0
  - @domain/entity-account-operation@0.3.0-next.0
  - @domain/entity-account-balance@0.3.1-next.0

## 0.2.0

### Minor Changes

- [#24214](https://github.com/LedgerHQ/ledger-live/pull/24214) [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the operations of one asset of an account with the `filterAsset` query

### Patch Changes

- Updated dependencies [[`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-account-operation@0.2.0
  - @domain/entity-account-descriptor@0.5.0
  - @domain/api-account-data@0.5.0
  - @domain/entity-account-balance@0.3.0
  - @domain/entity-account-data@0.5.0

## 0.2.0-next.0

### Minor Changes

- [#24214](https://github.com/LedgerHQ/ledger-live/pull/24214) [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the operations of one asset of an account with the `filterAsset` query

### Patch Changes

- Updated dependencies [[`7185de6`](https://github.com/LedgerHQ/ledger-live/commit/7185de6c3886010f3eac7cee2128eb883230e872), [`522d62b`](https://github.com/LedgerHQ/ledger-live/commit/522d62b80064e808746ad88be9c79d8477b1bf44), [`ac116ba`](https://github.com/LedgerHQ/ledger-live/commit/ac116baae8763f331fd21885be36474933b52dff), [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-account-operation@0.2.0-next.0
  - @domain/entity-account-descriptor@0.5.0-next.0
  - @domain/api-account-data@0.5.0-next.0
  - @domain/entity-account-balance@0.3.0-next.0
  - @domain/entity-account-data@0.5.0-next.0

## 0.1.0

### Minor Changes

- [#24113](https://github.com/LedgerHQ/ledger-live/pull/24113) [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88) Thanks [@dilaouid](https://github.com/dilaouid)! - Add the coin module account data source, reading the balance of an account from its coin module, ranked before the full sync source

- [#24177](https://github.com/LedgerHQ/ledger-live/pull/24177) [`e6382fe`](https://github.com/LedgerHQ/ledger-live/commit/e6382fec7ac8b74c432990ecfe9a49224267bb77) Thanks [@dilaouid](https://github.com/dilaouid)! - Read the operations of an account page by page from its coin module, the gas of token transfers included; the apps keep reading operations from the full sync until pending operations are listed

### Patch Changes

- Updated dependencies [[`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820)]:
  - @domain/entity-account-operation@0.1.0
  - @domain/entity-account-data@0.4.0
  - @domain/api-account-data@0.4.0
  - @domain/entity-account-descriptor@0.4.0
  - @domain/entity-account-balance@0.2.2

## 0.1.0-next.0

### Minor Changes

- [#24113](https://github.com/LedgerHQ/ledger-live/pull/24113) [`198fa76`](https://github.com/LedgerHQ/ledger-live/commit/198fa76df6b3048033c21a723be51eebda95bd88) Thanks [@dilaouid](https://github.com/dilaouid)! - Add the coin module account data source, reading the balance of an account from its coin module, ranked before the full sync source

- [#24177](https://github.com/LedgerHQ/ledger-live/pull/24177) [`e6382fe`](https://github.com/LedgerHQ/ledger-live/commit/e6382fec7ac8b74c432990ecfe9a49224267bb77) Thanks [@dilaouid](https://github.com/dilaouid)! - Read the operations of an account page by page from its coin module, the gas of token transfers included; the apps keep reading operations from the full sync until pending operations are listed

### Patch Changes

- Updated dependencies [[`eebea9e`](https://github.com/LedgerHQ/ledger-live/commit/eebea9eabe809bf103fb3b7337d091a17a5faa64), [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820)]:
  - @domain/entity-account-operation@0.1.0-next.0
  - @domain/entity-account-data@0.4.0-next.0
  - @domain/api-account-data@0.4.0-next.0
  - @domain/entity-account-descriptor@0.4.0-next.0
  - @domain/entity-account-balance@0.2.2-next.0
