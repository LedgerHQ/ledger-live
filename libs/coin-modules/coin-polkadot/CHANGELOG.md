# @ledgerhq/coin-polkadot

## 9.7.0

### Minor Changes

- [#25185](https://github.com/LedgerHQ/ledger-live/pull/25185) [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

- [#26151](https://github.com/LedgerHQ/ledger-live/pull/26151) [`692aabe`](https://github.com/LedgerHQ/ledger-live/commit/692aabe0577b11ee74be3b72e853956611c7d0d0) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(dot): Report no native fee in listOperations when Asset Hub charged the fee in another asset

- [#26278](https://github.com/LedgerHQ/ledger-live/pull/26278) [`ae5f881`](https://github.com/LedgerHQ/ledger-live/commit/ae5f8818e962abe892a779767fa9fc32ef7243f9) Thanks [@qperrot](https://github.com/qperrot)! - Send a single indexer request per page in Polkadot listOperations instead of one Sidecar request per operation

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 9.7.0-next.0

### Minor Changes

- [#25185](https://github.com/LedgerHQ/ledger-live/pull/25185) [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

- [#26151](https://github.com/LedgerHQ/ledger-live/pull/26151) [`692aabe`](https://github.com/LedgerHQ/ledger-live/commit/692aabe0577b11ee74be3b72e853956611c7d0d0) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(dot): Report no native fee in listOperations when Asset Hub charged the fee in another asset

- [#26278](https://github.com/LedgerHQ/ledger-live/pull/26278) [`ae5f881`](https://github.com/LedgerHQ/ledger-live/commit/ae5f8818e962abe892a779767fa9fc32ef7243f9) Thanks [@qperrot](https://github.com/qperrot)! - Send a single indexer request per page in Polkadot listOperations instead of one Sidecar request per operation

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 9.6.0

### Minor Changes

- [#25684](https://github.com/LedgerHQ/ledger-live/pull/25684) [`aa325f1`](https://github.com/LedgerHQ/ledger-live/commit/aa325f17b78f1bf7d04f441853a2ecbda6474c74) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - Fix the `operations` API on Asset Hub networks: let the indexer client pick its page size (the indexer rejects `limit=0`), stop returning a `next` cursor that no request honors, and use a zero fee when the indexer omits `partialFee` on fee-free extrinsics instead of returning `NaN` amounts

- [#26103](https://github.com/LedgerHQ/ledger-live/pull/26103) [`31b12db`](https://github.com/LedgerHQ/ledger-live/commit/31b12dbf30422587700278413d050f16619bd6d4) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(polkadot): set feesPayer and exclude fee from the op value in listOperations matching getBlock

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0

## 9.6.0-next.0

### Minor Changes

- [#25684](https://github.com/LedgerHQ/ledger-live/pull/25684) [`aa325f1`](https://github.com/LedgerHQ/ledger-live/commit/aa325f17b78f1bf7d04f441853a2ecbda6474c74) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - Fix the `operations` API on Asset Hub networks: let the indexer client pick its page size (the indexer rejects `limit=0`), stop returning a `next` cursor that no request honors, and use a zero fee when the indexer omits `partialFee` on fee-free extrinsics instead of returning `NaN` amounts

- [#26103](https://github.com/LedgerHQ/ledger-live/pull/26103) [`31b12db`](https://github.com/LedgerHQ/ledger-live/commit/31b12dbf30422587700278413d050f16619bd6d4) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(polkadot): set feesPayer and exclude fee from the op value in listOperations matching getBlock

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0

## 9.5.0

### Minor Changes

- [#25322](https://github.com/LedgerHQ/ledger-live/pull/25322) [`1049173`](https://github.com/LedgerHQ/ledger-live/commit/1049173dd551ad24deb427d55f2aa5dfc8f28f09) Thanks [@cunhabruno](https://github.com/cunhabruno)! - Reuse the cached metadata registry in the broadcast dry-run instead of rebuilding it

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
