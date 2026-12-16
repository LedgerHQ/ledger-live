# @ledgerhq/live-signer-zcash

## 0.15.0

### Minor Changes

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take the Zcash NU8 activation height from the coin config and pass it to the signer and the transaction builder

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

## 0.15.0-next.0

### Minor Changes

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take the Zcash NU8 activation height from the coin config and pass it to the signer and the transaction builder

- [#26399](https://github.com/LedgerHQ/ledger-live/pull/26399) [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Keep outputs funded by Zcash V7 transactions out of legacy transparent sends, and say why when they are needed

## 0.14.0

### Minor Changes

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

- [#25949](https://github.com/LedgerHQ/ledger-live/pull/25949) [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7) Thanks [@KVNLS](https://github.com/KVNLS)! - Make coin-zcash own its signer types so it no longer depends on the private live-signer-zcash, which is now source-only

## 0.14.0-next.0

### Minor Changes

- [#25673](https://github.com/LedgerHQ/ledger-live/pull/25673) [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Bump context-module 2.11.0, the Ethereum signer kit 1.19.0 and the Zcash signer kit 0.11.0, and send the Ledger Wallet sign reports through the v2 sign reporter

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

- [#25949](https://github.com/LedgerHQ/ledger-live/pull/25949) [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7) Thanks [@KVNLS](https://github.com/KVNLS)! - Make coin-zcash own its signer types so it no longer depends on the private live-signer-zcash, which is now source-only

## 0.13.0

### Minor Changes

- [#24116](https://github.com/LedgerHQ/ledger-live/pull/24116) [`ed22b28`](https://github.com/LedgerHQ/ledger-live/commit/ed22b28719c1beff10352eb33901035a02b8555c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Pass the receivers of the unified address the user entered to the Zcash signer, and report a device refusal of them as UserAddressRefusedOnDevice

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
