# @ledgerhq/transaction-observability

## 0.10.0

### Minor Changes

- [#25929](https://github.com/LedgerHQ/ledger-live/pull/25929) [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4) Thanks [@henri-ly](https://github.com/henri-ly)! - Send `tx_settlement` observability logs to Datadog from Ledger Wallet Desktop

- [#26153](https://github.com/LedgerHQ/ledger-live/pull/26153) [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c) Thanks [@qperrot](https://github.com/qperrot)! - Emit a settlement event when a sync confirms, fails or expires a pending operation, gated on the coinObservability flag

## 0.10.0-next.0

### Minor Changes

- [#25929](https://github.com/LedgerHQ/ledger-live/pull/25929) [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4) Thanks [@henri-ly](https://github.com/henri-ly)! - Send `tx_settlement` observability logs to Datadog from Ledger Wallet Desktop

- [#26153](https://github.com/LedgerHQ/ledger-live/pull/26153) [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c) Thanks [@qperrot](https://github.com/qperrot)! - Emit a settlement event when a sync confirms, fails or expires a pending operation, gated on the coinObservability flag

## 0.9.0

### Minor Changes

- [#24999](https://github.com/LedgerHQ/ledger-live/pull/24999) [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Report the staking action of every native Solana transaction signed with a mode: stake, delegate, undelegate, unstake and split

- [#25934](https://github.com/LedgerHQ/ledger-live/pull/25934) [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Report `earn_transaction_*` for the Lombard and Midas stake programs (LIVE-42920).

  `lombard` and `midas` are now on the staking-app allow list and in the built-in stake-program list. The Earn live-app redirects BTC deposits to Lombard and Midas deposits to Midas, and never signs them, so no event existed for them. A Bitcoin transaction has no staking action, and the Midas calls are not mapped yet. They report `transaction_type: unknown`, with the selector in `raw_transaction_type` for contract calls. Neither app reports a `staking_method`.

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Send `pathway` and `source_type` in lowercase in the `tx_broadcast` Datadog log, so log searches match the values of the log-based metric tags

- [#26058](https://github.com/LedgerHQ/ledger-live/pull/26058) [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

### Patch Changes

- Updated dependencies [[`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c)]:
  - @shared/env@0.15.0
  - @ledgerhq/types-live@7.0.0

## 0.9.0-next.0

### Minor Changes

- [#24999](https://github.com/LedgerHQ/ledger-live/pull/24999) [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Report the staking action of every native Solana transaction signed with a mode: stake, delegate, undelegate, unstake and split

- [#25934](https://github.com/LedgerHQ/ledger-live/pull/25934) [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2) Thanks [@beths-ledger](https://github.com/beths-ledger)! - Report `earn_transaction_*` for the Lombard and Midas stake programs (LIVE-42920).

  `lombard` and `midas` are now on the staking-app allow list and in the built-in stake-program list. The Earn live-app redirects BTC deposits to Lombard and Midas deposits to Midas, and never signs them, so no event existed for them. A Bitcoin transaction has no staking action, and the Midas calls are not mapped yet. They report `transaction_type: unknown`, with the selector in `raw_transaction_type` for contract calls. Neither app reports a `staking_method`.

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Send `pathway` and `source_type` in lowercase in the `tx_broadcast` Datadog log, so log searches match the values of the log-based metric tags

- [#26058](https://github.com/LedgerHQ/ledger-live/pull/26058) [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

### Patch Changes

- Updated dependencies [[`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c)]:
  - @shared/env@0.15.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0

## 0.8.0

### Minor Changes

- [#24686](https://github.com/LedgerHQ/ledger-live/pull/24686) [`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Borrow transaction attempts left pending when the Borrow screen is torn down to the Borrow lifecycle sink on path `borrow`, behind the new `borrowTxLifecycleMonitoring` flag on Desktop and Mobile. Each attempt stays with the product that opened it, so Borrow never closes or reroutes an attempt Earn owns.

- [#25464](https://github.com/LedgerHQ/ledger-live/pull/25464) [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade) Thanks [@Valentin-Ledger](https://github.com/Valentin-Ledger)! - Report Earn live app sign attempts left pending when their webview is torn down as `failure/abandoned` on path `earn`, behind `earnTxLifecycleMonitoring`; each webview only abandons its own attempt, and the mobile Earn tab, which stays mounted, only reports on unmount

### Patch Changes

- Updated dependencies [[`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252)]:
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
