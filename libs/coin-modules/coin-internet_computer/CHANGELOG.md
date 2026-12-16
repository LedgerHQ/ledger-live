# @ledgerhq/coin-internet_computer

## 5.1.0

### Minor Changes

- [#26285](https://github.com/LedgerHQ/ledger-live/pull/26285) [`7ff38b6`](https://github.com/LedgerHQ/ledger-live/commit/7ff38b65144977181042cedc536ff3d732ffdd47) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Report the native fee asset of each fee

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 5.1.0-next.0

### Minor Changes

- [#26285](https://github.com/LedgerHQ/ledger-live/pull/26285) [`7ff38b6`](https://github.com/LedgerHQ/ledger-live/commit/7ff38b65144977181042cedc536ff3d732ffdd47) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Report the native fee asset of each fee

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 5.0.0

### Major Changes

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

### Minor Changes

- [#25749](https://github.com/LedgerHQ/ledger-live/pull/25749) [`4701325`](https://github.com/LedgerHQ/ledger-live/commit/4701325541002e78b2c5873f484b1a7bc9b71a56) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Encode the ICP transaction hash input locally and drop the cbor dependency, which truncates its output on Node 26

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0

## 5.0.0-next.0

### Major Changes

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

### Minor Changes

- [#25749](https://github.com/LedgerHQ/ledger-live/pull/25749) [`4701325`](https://github.com/LedgerHQ/ledger-live/commit/4701325541002e78b2c5873f484b1a7bc9b71a56) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Encode the ICP transaction hash input locally and drop the cbor dependency, which truncates its output on Node 26

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0

## 4.0.0

### Major Changes

- [#25452](https://github.com/LedgerHQ/ledger-live/pull/25452) [`df87327`](https://github.com/LedgerHQ/ledger-live/commit/df87327cc5a200a198fac23ee926ffff764f89de) Thanks [@amaslakov](https://github.com/amaslakov)! - Read the Internet Computer node URL from the coin config. Breaking: `createBridges` takes a `Context` instead of an optional config getter.

### Minor Changes

- [#25484](https://github.com/LedgerHQ/ledger-live/pull/25484) [`da0570f`](https://github.com/LedgerHQ/ledger-live/commit/da0570ffe3f734d6d1e5432a501699f01f043e71) Thanks [@amaslakov](https://github.com/amaslakov)! - Fix an account sync missing a transaction the index lists after the sync reached its height

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
