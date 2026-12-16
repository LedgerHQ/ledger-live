# @ledgerhq/coin-zcash

## 1.5.0

### Minor Changes

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take the Zcash NU8 activation height from the coin config and pass it to the signer and the transaction builder

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

### Patch Changes

- Updated dependencies [[`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/wallet-btc@2.1.0
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 1.5.0-next.0

### Minor Changes

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take the Zcash NU8 activation height from the coin config and pass it to the signer and the transaction builder

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

### Patch Changes

- Updated dependencies [[`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/wallet-btc@2.1.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 1.4.0

### Minor Changes

- [#25969](https://github.com/LedgerHQ/ledger-live/pull/25969) [`a326635`](https://github.com/LedgerHQ/ledger-live/commit/a32663550d29f28ef8b5cb2750ae74aa70e71aa9) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep unspent transparent UTXOs whose funding operation was pruned from persisted history

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

- [#25949](https://github.com/LedgerHQ/ledger-live/pull/25949) [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7) Thanks [@KVNLS](https://github.com/KVNLS)! - Make coin-zcash own its signer types so it no longer depends on the private live-signer-zcash, which is now source-only

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0
  - @ledgerhq/wallet-btc@2.0.0

## 1.4.0-next.0

### Minor Changes

- [#25969](https://github.com/LedgerHQ/ledger-live/pull/25969) [`a326635`](https://github.com/LedgerHQ/ledger-live/commit/a32663550d29f28ef8b5cb2750ae74aa70e71aa9) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep unspent transparent UTXOs whose funding operation was pruned from persisted history

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

- [#25949](https://github.com/LedgerHQ/ledger-live/pull/25949) [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7) Thanks [@KVNLS](https://github.com/KVNLS)! - Make coin-zcash own its signer types so it no longer depends on the private live-signer-zcash, which is now source-only

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0
  - @ledgerhq/wallet-btc@2.0.0

## 1.3.1

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/wallet-btc@2.0.0
  - @ledgerhq/hw-app-btc@13.0.0
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0
  - @ledgerhq/live-signer-zcash@0.13.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
