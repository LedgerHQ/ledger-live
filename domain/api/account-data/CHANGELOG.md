# @domain/api-account-data

## 0.9.0

### Minor Changes

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @domain/entity-account@0.7.0
  - @domain/entity-account-descriptor@0.10.0
  - @domain/entity-account-data@0.7.2

## 0.9.0-next.0

### Minor Changes

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

### Patch Changes

- Updated dependencies [[`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @domain/entity-account@0.7.0-next.0
  - @domain/entity-account-descriptor@0.10.0-next.0
  - @domain/entity-account-data@0.7.2-next.0

## 0.8.0

### Minor Changes

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

### Patch Changes

- Updated dependencies [[`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345)]:
  - @domain/entity-account-descriptor@0.9.0
  - @domain/entity-account@0.6.0
  - @domain/entity-account-data@0.7.1

## 0.8.0-next.0

### Minor Changes

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

### Patch Changes

- Updated dependencies [[`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345)]:
  - @domain/entity-account-descriptor@0.9.0-next.0
  - @domain/entity-account@0.6.0-next.0
  - @domain/entity-account-data@0.7.1-next.0

## 0.7.0

### Minor Changes

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25423](https://github.com/LedgerHQ/ledger-live/pull/25423) [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - useAccountData and useAccountDataBatch take the AccountUUID and read the descriptor from the accounts slice

### Patch Changes

- Updated dependencies [[`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f)]:
  - @domain/entity-account-descriptor@0.8.0
  - @domain/entity-account@0.5.0
  - @domain/entity-account-data@0.7.0

## 0.7.0-next.0

### Minor Changes

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25423](https://github.com/LedgerHQ/ledger-live/pull/25423) [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - useAccountData and useAccountDataBatch take the AccountUUID and read the descriptor from the accounts slice

### Patch Changes

- Updated dependencies [[`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f)]:
  - @domain/entity-account-descriptor@0.8.0-next.0
  - @domain/entity-account@0.5.0-next.0
  - @domain/entity-account-data@0.7.0-next.0

## 0.6.1

### Patch Changes

- Updated dependencies [[`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143)]:
  - @domain/entity-account-descriptor@0.7.0
  - @domain/entity-account-data@0.6.1

## 0.6.1-next.0

### Patch Changes

- Updated dependencies [[`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143)]:
  - @domain/entity-account-descriptor@0.7.0-next.0
  - @domain/entity-account-data@0.6.1-next.0

## 0.6.0

### Minor Changes

- [#24606](https://github.com/LedgerHQ/ledger-live/pull/24606) [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Cancel a router read with an abort `signal`; the source sees `target.signal`, aborted once every coalesced read for that account has

- [#24611](https://github.com/LedgerHQ/ledger-live/pull/24611) [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add `router.sourcesFor(descriptor)`: the ranked sources serving the descriptor's purpose, for other source capabilities to route on

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

### Patch Changes

- Updated dependencies [[`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163)]:
  - @domain/entity-account-descriptor@0.6.0
  - @domain/entity-account-data@0.6.0

## 0.6.0-next.0

### Minor Changes

- [#24606](https://github.com/LedgerHQ/ledger-live/pull/24606) [`9f10baf`](https://github.com/LedgerHQ/ledger-live/commit/9f10bafef466914b2536c7e509ff7c3c2c49b5c8) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Cancel a router read with an abort `signal`; the source sees `target.signal`, aborted once every coalesced read for that account has

- [#24611](https://github.com/LedgerHQ/ledger-live/pull/24611) [`0fc43ab`](https://github.com/LedgerHQ/ledger-live/commit/0fc43ab03928e17d2da761f747ec0c449228d4aa) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add `router.sourcesFor(descriptor)`: the ranked sources serving the descriptor's purpose, for other source capabilities to route on

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

### Patch Changes

- Updated dependencies [[`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a), [`8064394`](https://github.com/LedgerHQ/ledger-live/commit/806439433d2c57b13db5a513688db52195bfc163)]:
  - @domain/entity-account-descriptor@0.6.0-next.0
  - @domain/entity-account-data@0.6.0-next.0

## 0.5.0

### Minor Changes

- [#24272](https://github.com/LedgerHQ/ledger-live/pull/24272) [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor network as `NetworkId`, distinct from `CryptoCurrencyId`, bridged only by `currencyIdFromNetwork` and `networkFromCurrencyId`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

### Patch Changes

- Updated dependencies [[`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-account-descriptor@0.5.0
  - @domain/entity-account-data@0.5.0

## 0.5.0-next.0

### Minor Changes

- [#24272](https://github.com/LedgerHQ/ledger-live/pull/24272) [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor network as `NetworkId`, distinct from `CryptoCurrencyId`, bridged only by `currencyIdFromNetwork` and `networkFromCurrencyId`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

### Patch Changes

- Updated dependencies [[`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-account-descriptor@0.5.0-next.0
  - @domain/entity-account-data@0.5.0-next.0

## 0.4.0

### Minor Changes

- [#24185](https://github.com/LedgerHQ/ledger-live/pull/24185) [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Store account data status and the operations windows per query, and keep the newest copy of an operation shared by several queries

- [#23787](https://github.com/LedgerHQ/ledger-live/pull/23787) [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a `mock-accounts` devtool: `mock:2:…` descriptors served by a lazy-loaded MockSource, with their balances and paginated operations

### Patch Changes

- Updated dependencies [[`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820)]:
  - @domain/entity-account-data@0.4.0
  - @domain/entity-account-descriptor@0.4.0

## 0.4.0-next.0

### Minor Changes

- [#24185](https://github.com/LedgerHQ/ledger-live/pull/24185) [`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Store account data status and the operations windows per query, and keep the newest copy of an operation shared by several queries

- [#23787](https://github.com/LedgerHQ/ledger-live/pull/23787) [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add a `mock-accounts` devtool: `mock:2:…` descriptors served by a lazy-loaded MockSource, with their balances and paginated operations

### Patch Changes

- Updated dependencies [[`304b8b2`](https://github.com/LedgerHQ/ledger-live/commit/304b8b2575f6adfa895b50b6697febd1ccab7e7e), [`b79c360`](https://github.com/LedgerHQ/ledger-live/commit/b79c360ab24df820c11299c080538fd40ddef820)]:
  - @domain/entity-account-data@0.4.0-next.0
  - @domain/entity-account-descriptor@0.4.0-next.0

## 0.3.0

### Minor Changes

- [#23893](https://github.com/LedgerHQ/ledger-live/pull/23893) [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add source purposes, `router.addSource` and the `addAccountDataSource` thunk to add account data sources at runtime

- [#23960](https://github.com/LedgerHQ/ledger-live/pull/23960) [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - A source rejects an account with `AccountDataNotServedError` to hand it to the next ranked source

- [#23959](https://github.com/LedgerHQ/ledger-live/pull/23959) [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - `addSource` and `addAccountDataSource` take `{ first: true }` to rank a runtime source ahead of the app's

### Patch Changes

- Updated dependencies [[`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a)]:
  - @domain/entity-account-descriptor@0.3.0
  - @domain/entity-account-data@0.3.0

## 0.3.0-next.0

### Minor Changes

- [#23893](https://github.com/LedgerHQ/ledger-live/pull/23893) [`20102d3`](https://github.com/LedgerHQ/ledger-live/commit/20102d3d6f99cdfa8e8e14f9c3b86f960adef64c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add source purposes, `router.addSource` and the `addAccountDataSource` thunk to add account data sources at runtime

- [#23960](https://github.com/LedgerHQ/ledger-live/pull/23960) [`f51f724`](https://github.com/LedgerHQ/ledger-live/commit/f51f72470d118331f3c3219ed28f13039df309cb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - A source rejects an account with `AccountDataNotServedError` to hand it to the next ranked source

- [#23959](https://github.com/LedgerHQ/ledger-live/pull/23959) [`2dc1bee`](https://github.com/LedgerHQ/ledger-live/commit/2dc1beef8479530302204a9563b541ba9f7dbc2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - `addSource` and `addAccountDataSource` take `{ first: true }` to rank a runtime source ahead of the app's

### Patch Changes

- Updated dependencies [[`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7), [`5b2d7d9`](https://github.com/LedgerHQ/ledger-live/commit/5b2d7d9b4369e56196c8c70889b701df7225da7a)]:
  - @domain/entity-account-descriptor@0.3.0-next.0
  - @domain/entity-account-data@0.3.0-next.0

## 0.2.0

### Minor Changes

- [#23400](https://github.com/LedgerHQ/ledger-live/pull/23400) [`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): add the account data framework

  Kind registry and `accountData` status slice, source contract and router (ranking, batching, concurrency, pagination affinity), `fetchAccountData` / `fetchMoreAccountData` and the `useAccountData` hook. Both apps register the status slice and inject the router into the thunk `extraArgument`, with no source yet.

### Patch Changes

- Updated dependencies [[`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c)]:
  - @domain/entity-account-data@0.2.0
  - @domain/entity-account-descriptor@0.2.1

## 0.2.0-next.0

### Minor Changes

- [#23400](https://github.com/LedgerHQ/ledger-live/pull/23400) [`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-data): add the account data framework

  Kind registry and `accountData` status slice, source contract and router (ranking, batching, concurrency, pagination affinity), `fetchAccountData` / `fetchMoreAccountData` and the `useAccountData` hook. Both apps register the status slice and inject the router into the thunk `extraArgument`, with no source yet.

### Patch Changes

- Updated dependencies [[`beea4cd`](https://github.com/LedgerHQ/ledger-live/commit/beea4cd9cccfbfa99a03bfb878f83353ef89d41c)]:
  - @domain/entity-account-data@0.2.0-next.0
  - @domain/entity-account-descriptor@0.2.1-next.0
