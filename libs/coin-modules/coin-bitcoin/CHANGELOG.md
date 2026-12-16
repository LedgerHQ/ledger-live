# @ledgerhq/coin-bitcoin

## 1.6.0

### Minor Changes

- [#26184](https://github.com/LedgerHQ/ledger-live/pull/26184) [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af) Thanks [@qperrot](https://github.com/qperrot)! - Keep an unconfirmed Bitcoin transaction and its change in the history and balance while the explorer still reports it from the mempool

- [#26351](https://github.com/LedgerHQ/ledger-live/pull/26351) [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122) Thanks [@qperrot](https://github.com/qperrot)! - Leave unconfirmed incoming Bitcoin funds out of the spendable balance so it matches what Send max can spend

- [#26283](https://github.com/LedgerHQ/ledger-live/pull/26283) [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Report the native fee asset of each fee

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

### Patch Changes

- Updated dependencies [[`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/wallet-btc@2.1.0
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 1.6.0-next.0

### Minor Changes

- [#26184](https://github.com/LedgerHQ/ledger-live/pull/26184) [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af) Thanks [@qperrot](https://github.com/qperrot)! - Keep an unconfirmed Bitcoin transaction and its change in the history and balance while the explorer still reports it from the mempool

- [#26351](https://github.com/LedgerHQ/ledger-live/pull/26351) [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122) Thanks [@qperrot](https://github.com/qperrot)! - Leave unconfirmed incoming Bitcoin funds out of the spendable balance so it matches what Send max can spend

- [#26283](https://github.com/LedgerHQ/ledger-live/pull/26283) [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Report the native fee asset of each fee

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

### Patch Changes

- Updated dependencies [[`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/wallet-btc@2.1.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 1.5.1

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0
  - @ledgerhq/wallet-btc@2.0.0

## 1.5.1-next.0

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0
  - @ledgerhq/wallet-btc@2.0.0

## 1.5.0

### Minor Changes

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

- [#24754](https://github.com/LedgerHQ/ledger-live/pull/24754) [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb) Thanks [@qperrot](https://github.com/qperrot)! - Sign the caller's custom fee over a forwarded fee rate

- [#25328](https://github.com/LedgerHQ/ledger-live/pull/25328) [`62afcbf`](https://github.com/LedgerHQ/ledger-live/commit/62afcbf91ddf5c622d670140ce21cd1f34b2992f) Thanks [@qperrot](https://github.com/qperrot)! - Price a fee estimate with the absolute fee the caller passes, and validate that fee as crafting imposes it

- [#25327](https://github.com/LedgerHQ/ledger-live/pull/25327) [`25ecb6d`](https://github.com/LedgerHQ/ledger-live/commit/25ecb6db88a4a6566cdc4e6259d42369a5335e2f) Thanks [@qperrot](https://github.com/qperrot)! - Add listPendingOperations and getPendingTransaction, with a pending transaction's inputs and size for replacing it

- [#24754](https://github.com/LedgerHQ/ledger-live/pull/24754) [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb) Thanks [@qperrot](https://github.com/qperrot)! - Do not offer the change of an own transaction replaced or dropped since as spendable

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/wallet-btc@2.0.0
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
