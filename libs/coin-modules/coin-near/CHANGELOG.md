# @ledgerhq/coin-near

## 1.11.0

### Minor Changes

- [#25186](https://github.com/LedgerHQ/ledger-live/pull/25186) [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 1.11.0-next.0

### Minor Changes

- [#25186](https://github.com/LedgerHQ/ledger-live/pull/25186) [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 1.10.0

### Minor Changes

- [#25625](https://github.com/LedgerHQ/ledger-live/pull/25625) [`8cd250d`](https://github.com/LedgerHQ/ledger-live/commit/8cd250d6a72300ec032e4cf24a65494f0bfe60f7) Thanks [@semeano](https://github.com/semeano)! - Show incoming NEAR received by receipt (NEAR Intents payouts) in the account history

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0

## 1.10.0-next.0

### Minor Changes

- [#25625](https://github.com/LedgerHQ/ledger-live/pull/25625) [`8cd250d`](https://github.com/LedgerHQ/ledger-live/commit/8cd250d6a72300ec032e4cf24a65494f0bfe60f7) Thanks [@semeano](https://github.com/semeano)! - Show incoming NEAR received by receipt (NEAR Intents payouts) in the account history

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0

## 1.9.0

### Minor Changes

- [#25488](https://github.com/LedgerHQ/ledger-live/pull/25488) [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde) Thanks [@semeano](https://github.com/semeano)! - fix(coin-near): partition the native balance between the liquid funds and the staking positions, summed by the generic adapter through `partitionsNativeBalance`, so staked NEAR is counted once

- [#25502](https://github.com/LedgerHQ/ledger-live/pull/25502) [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take a NEAR gas refund landing after the account's own transaction as explained, instead of reading the history again for an hour

- [#25502](https://github.com/LedgerHQ/ledger-live/pull/25502) [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Fix duplicated operations after switching a NEAR account from the generic bridge back to the legacy one

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
