# @ledgerhq/ledger-wallet-framework

## 4.1.0

### Minor Changes

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

## 4.1.0-next.0

### Minor Changes

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

## 4.0.0

### Major Changes

- [#25924](https://github.com/LedgerHQ/ledger-live/pull/25924) [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Remove the unused NFT metadata batcher and its response types

### Minor Changes

- [#25698](https://github.com/LedgerHQ/ledger-live/pull/25698) [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Preserve device-derived seedIdentifier, generic-coin-framework xpub, explicit used: false from getAccountShape, and Canton/Concordium placeholder sync in account discovery

- [#25964](https://github.com/LedgerHQ/ledger-live/pull/25964) [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Remove the unused NFT activation check and the NFT_CURRENCIES env var, Celo accounts resync once

- [#26045](https://github.com/LedgerHQ/ledger-live/pull/26045) [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Count the deposit alone as delegated for EVM staking: coin-evm's `Stake.amount` now includes the pending rewards, shown apart as `pendingRewards`. Adds the optional `BridgeApi.getDelegatedAmount`.

### Patch Changes

- Updated dependencies [[`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/types-live@7.0.0

## 4.0.0-next.0

### Major Changes

- [#25924](https://github.com/LedgerHQ/ledger-live/pull/25924) [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Remove the unused NFT metadata batcher and its response types

### Minor Changes

- [#25698](https://github.com/LedgerHQ/ledger-live/pull/25698) [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Preserve device-derived seedIdentifier, generic-coin-framework xpub, explicit used: false from getAccountShape, and Canton/Concordium placeholder sync in account discovery

- [#25964](https://github.com/LedgerHQ/ledger-live/pull/25964) [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Remove the unused NFT activation check and the NFT_CURRENCIES env var, Celo accounts resync once

- [#26045](https://github.com/LedgerHQ/ledger-live/pull/26045) [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Count the deposit alone as delegated for EVM staking: coin-evm's `Stake.amount` now includes the pending rewards, shown apart as `pendingRewards`. Adds the optional `BridgeApi.getDelegatedAmount`.

### Patch Changes

- Updated dependencies [[`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/types-live@7.0.0-next.0

## 3.14.0

### Minor Changes

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

- [#25582](https://github.com/LedgerHQ/ledger-live/pull/25582) [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653) Thanks [@qperrot](https://github.com/qperrot)! - Show a failed token transfer as a failed send of its attempted amount, without moving the token balance history

- [#25488](https://github.com/LedgerHQ/ledger-live/pull/25488) [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde) Thanks [@semeano](https://github.com/semeano)! - fix(coin-near): partition the native balance between the liquid funds and the staking positions, summed by the generic adapter through `partitionsNativeBalance`, so staked NEAR is counted once

- [#25583](https://github.com/LedgerHQ/ledger-live/pull/25583) [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-concordium stateless: `createBridges` takes a `Context`, and the proxy tuning, fee fallbacks, cache TTLs and WalletConnect relay come from `config_currency_concordium*`. `assignFromAccountRaw` may return a promise, which deserialization awaits.

- [#25502](https://github.com/LedgerHQ/ledger-live/pull/25502) [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take a NEAR gas refund landing after the account's own transaction as explained, instead of reading the history again for an hour

### Patch Changes

- Updated dependencies [[`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252)]:
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
