# @ledgerhq/coin-celo

## 5.0.1

### Patch Changes

- Updated dependencies [[`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/hw-app-eth@7.15.0
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 5.0.1-next.0

### Patch Changes

- Updated dependencies [[`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/hw-app-eth@7.15.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 5.0.0

### Major Changes

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25826](https://github.com/LedgerHQ/ledger-live/pull/25826) [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Route the Celo module logs through the context logger and drop its `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies

### Minor Changes

- [#25964](https://github.com/LedgerHQ/ledger-live/pull/25964) [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Remove the unused NFT activation check and the NFT_CURRENCIES env var, Celo accounts resync once

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0
  - @ledgerhq/hw-app-eth@7.14.2

## 5.0.0-next.0

### Major Changes

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25826](https://github.com/LedgerHQ/ledger-live/pull/25826) [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Route the Celo module logs through the context logger and drop its `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies

### Minor Changes

- [#25964](https://github.com/LedgerHQ/ledger-live/pull/25964) [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Remove the unused NFT activation check and the NFT_CURRENCIES env var, Celo accounts resync once

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0
  - @ledgerhq/hw-app-eth@7.14.2-next.0

## 4.3.0

### Minor Changes

- [#25388](https://github.com/LedgerHQ/ledger-live/pull/25388) [`e6192a1`](https://github.com/LedgerHQ/ledger-live/commit/e6192a1f22ba6226a1ec6aeee31c02412ed4c911) Thanks [@amaslakov](https://github.com/amaslakov)! - Report CELO as the native asset only in `getBalance`, `listOperations` and `getBlock`: GoldToken transfers become native operations, and its balance, which mirrors the native one, is left out. With these balances `validateIntent` finds none for a GoldToken transfer: send CELO as the native asset

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0
  - @ledgerhq/hw-app-eth@7.14.1

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
