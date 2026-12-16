# @ledgerhq/coin-sui

## 3.1.0

### Minor Changes

- [#26175](https://github.com/LedgerHQ/ledger-live/pull/26175) [`990d6fb`](https://github.com/LedgerHQ/ledger-live/commit/990d6fb635eb0ee5ed64ad7ed834f2445d1e6159) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - Raise `HistoryPrunedError` (with `lowestAvailableHeight` when reported) when a Sui node rejects a history or checkpoint request below its earliest available checkpoint.

- [#26165](https://github.com/LedgerHQ/ledger-live/pull/26165) [`afc5557`](https://github.com/LedgerHQ/ledger-live/commit/afc5557496888a3a4ef97196a020568f82e3574d) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Fix Sui GraphQL account sync failing when the server cannot resolve a checkpoint digest

- [#26406](https://github.com/LedgerHQ/ledger-live/pull/26406) [`eaa1056`](https://github.com/LedgerHQ/ledger-live/commit/eaa105608cf06738e276107d8f9b426357603ee8) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump gql.tada and @gql.tada/internal to versions whose peer range accepts TypeScript 7

- [#25189](https://github.com/LedgerHQ/ledger-live/pull/25189) [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset on operations and block transactions

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 3.1.0-next.0

### Minor Changes

- [#26175](https://github.com/LedgerHQ/ledger-live/pull/26175) [`990d6fb`](https://github.com/LedgerHQ/ledger-live/commit/990d6fb635eb0ee5ed64ad7ed834f2445d1e6159) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - Raise `HistoryPrunedError` (with `lowestAvailableHeight` when reported) when a Sui node rejects a history or checkpoint request below its earliest available checkpoint.

- [#26165](https://github.com/LedgerHQ/ledger-live/pull/26165) [`afc5557`](https://github.com/LedgerHQ/ledger-live/commit/afc5557496888a3a4ef97196a020568f82e3574d) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Fix Sui GraphQL account sync failing when the server cannot resolve a checkpoint digest

- [#26406](https://github.com/LedgerHQ/ledger-live/pull/26406) [`eaa1056`](https://github.com/LedgerHQ/ledger-live/commit/eaa105608cf06738e276107d8f9b426357603ee8) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump gql.tada and @gql.tada/internal to versions whose peer range accepts TypeScript 7

- [#25189](https://github.com/LedgerHQ/ledger-live/pull/25189) [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset on operations and block transactions

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 3.0.0

### Major Changes

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

### Minor Changes

- [#25707](https://github.com/LedgerHQ/ledger-live/pull/25707) [`7ebee1c`](https://github.com/LedgerHQ/ledger-live/commit/7ebee1c455d0989eb6a221f8bb56f6ac53c55d73) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Keep each token's history when two tokens of an account share a ticker (USDC and Wormhole's USDC): the stored token accounts are found by token id, not by ticker

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0
  - @ledgerhq/hw-app-sui@1.13.0

## 3.0.0-next.0

### Major Changes

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

### Minor Changes

- [#25707](https://github.com/LedgerHQ/ledger-live/pull/25707) [`7ebee1c`](https://github.com/LedgerHQ/ledger-live/commit/7ebee1c455d0989eb6a221f8bb56f6ac53c55d73) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Keep each token's history when two tokens of an account share a ticker (USDC and Wormhole's USDC): the stored token accounts are found by token id, not by ticker

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0
  - @ledgerhq/hw-app-sui@1.13.0

## 2.4.1

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0
  - @ledgerhq/hw-app-sui@1.13.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
