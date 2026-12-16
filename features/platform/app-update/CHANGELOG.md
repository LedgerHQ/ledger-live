# @features/platform-app-update

## 0.2.0-next.0

### Minor Changes

- [#26640](https://github.com/LedgerHQ/ledger-live/pull/26640) [`f4265ce`](https://github.com/LedgerHQ/ledger-live/commit/f4265ce36bb20db7de25208a4445973119d7cafb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/domain-service` 1.10.2, `@ledgerhq/evm-tools` 2.1.2, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.1, `@ledgerhq/ledger-key-ring-protocol` 1.4.0), `axios` to 1.22.0 and `@noble/curves` to 2.5.0.

## 0.1.0

### Minor Changes

- [#23108](https://github.com/LedgerHQ/ledger-live/pull/23108) [`bcea51b`](https://github.com/LedgerHQ/ledger-live/commit/bcea51b0b2c9ef09b9e068f97ed3c67a0e45e188) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@noble/curves` to 2.4.0 (ESM-only), use the `.js` subpaths and pass `prehash: false` where a digest is signed or verified. CommonJS consumers of `@ledgerhq/hw-app-btc` and `@ledgerhq/wallet-btc` now need Node >= 20.19 (synchronous `require(esm)`) or an ESM-capable bundler.

## 0.1.0-next.0

### Minor Changes

- [#23108](https://github.com/LedgerHQ/ledger-live/pull/23108) [`bcea51b`](https://github.com/LedgerHQ/ledger-live/commit/bcea51b0b2c9ef09b9e068f97ed3c67a0e45e188) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@noble/curves` to 2.4.0 (ESM-only), use the `.js` subpaths and pass `prehash: false` where a digest is signed or verified. CommonJS consumers of `@ledgerhq/hw-app-btc` and `@ledgerhq/wallet-btc` now need Node >= 20.19 (synchronous `require(esm)`) or an ESM-capable bundler.
