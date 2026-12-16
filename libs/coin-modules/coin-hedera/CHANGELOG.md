# @ledgerhq/coin-hedera

## 3.6.0

### Minor Changes

- [#26403](https://github.com/LedgerHQ/ledger-live/pull/26403) [`773506c`](https://github.com/LedgerHQ/ledger-live/commit/773506c00c7bc4b5d44b48dbe261ccf0f14da9db) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Report the HBAR and each token moved by one Hedera transfer or contract call as their own operations, and merge repeated ERC20 transfers of one token into one operation

- [#25188](https://github.com/LedgerHQ/ledger-live/pull/25188) [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset on operations and block transactions

- [#26327](https://github.com/LedgerHQ/ledger-live/pull/26327) [`32c77ab`](https://github.com/LedgerHQ/ledger-live/commit/32c77abb0e57a4b6164e503d6910d6c54bfdd143) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Report non-staking account updates as an UPDATE_ACCOUNT operation in getBlock

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 3.6.0-next.0

### Minor Changes

- [#26403](https://github.com/LedgerHQ/ledger-live/pull/26403) [`773506c`](https://github.com/LedgerHQ/ledger-live/commit/773506c00c7bc4b5d44b48dbe261ccf0f14da9db) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Report the HBAR and each token moved by one Hedera transfer or contract call as their own operations, and merge repeated ERC20 transfers of one token into one operation

- [#25188](https://github.com/LedgerHQ/ledger-live/pull/25188) [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset on operations and block transactions

- [#26327](https://github.com/LedgerHQ/ledger-live/pull/26327) [`32c77ab`](https://github.com/LedgerHQ/ledger-live/commit/32c77abb0e57a4b6164e503d6910d6c54bfdd143) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Report non-staking account updates as an UPDATE_ACCOUNT operation in getBlock

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 3.5.2

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0

## 3.5.2-next.0

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0

## 3.5.1

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
