# @ledgerhq/wallet-btc

## 2.1.0

### Minor Changes

- [#26184](https://github.com/LedgerHQ/ledger-live/pull/26184) [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af) Thanks [@qperrot](https://github.com/qperrot)! - Keep an unconfirmed Bitcoin transaction and its change in the history and balance while the explorer still reports it from the mempool

- [#26461](https://github.com/LedgerHQ/ledger-live/pull/26461) [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Keep the Bitcoin receive address unused when two syncs of the same account overlap

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

## 2.1.0-next.0

### Minor Changes

- [#26184](https://github.com/LedgerHQ/ledger-live/pull/26184) [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af) Thanks [@qperrot](https://github.com/qperrot)! - Keep an unconfirmed Bitcoin transaction and its change in the history and balance while the explorer still reports it from the mempool

- [#26461](https://github.com/LedgerHQ/ledger-live/pull/26461) [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8) Thanks [@ypolishchuk-ledger](https://github.com/ypolishchuk-ledger)! - Keep the Bitcoin receive address unused when two syncs of the same account overlap

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

## 2.0.0

### Major Changes

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

## 2.0.0-next.0

### Major Changes

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

## 1.3.0

### Minor Changes

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#25012](https://github.com/LedgerHQ/ledger-live/pull/25012) [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a) Thanks [@dilaouid](https://github.com/dilaouid)! - Add Bitcoin Signet currency (bitcoin_signet)

- [#24975](https://github.com/LedgerHQ/ledger-live/pull/24975) [`7692d02`](https://github.com/LedgerHQ/ledger-live/commit/7692d02a905fd17f638b71fe868e63576462371b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Use @noble/hashes hmac instead of create-hmac in bip32 derivation

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
