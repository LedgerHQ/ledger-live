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

## 0.13.0-next.0

### Minor Changes

- [#24116](https://github.com/LedgerHQ/ledger-live/pull/24116) [`ed22b28`](https://github.com/LedgerHQ/ledger-live/commit/ed22b28719c1beff10352eb33901035a02b8555c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Pass the receivers of the unified address the user entered to the Zcash signer, and report a device refusal of them as UserAddressRefusedOnDevice

## 0.12.0

### Minor Changes

- [#23670](https://github.com/LedgerHQ/ledger-live/pull/23670) [`9d96483`](https://github.com/LedgerHQ/ledger-live/commit/9d96483342e32c626abd69143b3cd24a075254bf) Thanks [@cted-ledger](https://github.com/cted-ledger)! - bump @ledgerhq/device-signer-kit-zcash to 0.9.0, which signs mainnet transparent transactions under the nu7 branch id from the nu7 mainnet activation height

## 0.12.0-next.0

### Minor Changes

- [#23670](https://github.com/LedgerHQ/ledger-live/pull/23670) [`9d96483`](https://github.com/LedgerHQ/ledger-live/commit/9d96483342e32c626abd69143b3cd24a075254bf) Thanks [@cted-ledger](https://github.com/cted-ledger)! - bump @ledgerhq/device-signer-kit-zcash to 0.9.0, which signs mainnet transparent transactions under the nu7 branch id from the nu7 mainnet activation height

## 0.11.0

### Minor Changes

- [#23343](https://github.com/LedgerHQ/ledger-live/pull/23343) [`9365d3a`](https://github.com/LedgerHQ/ledger-live/commit/9365d3ad499ac5c80d445e7816c30adbfe05ffd8) Thanks [@cted-ledger](https://github.com/cted-ledger)! - take the zcash network from the account's currency instead of the zaino url, and pass it to the device signer for transparent sends; the viewing-key export keeps the testnet coin type (1') instead of rejecting it

- [#23671](https://github.com/LedgerHQ/ledger-live/pull/23671) [`e505c53`](https://github.com/LedgerHQ/ledger-live/commit/e505c537cafd5f44999f201cfe0a773a90cf5671) Thanks [@cted-ledger](https://github.com/cted-ledger)! - bump @ledgerhq/device-signer-kit-zcash to 0.9.0, which signs mainnet transparent transactions under the nu7 branch id from the nu7 mainnet activation height

## 0.11.0-next.1

### Minor Changes

- [#23671](https://github.com/LedgerHQ/ledger-live/pull/23671) [`e505c53`](https://github.com/LedgerHQ/ledger-live/commit/e505c537cafd5f44999f201cfe0a773a90cf5671) Thanks [@cted-ledger](https://github.com/cted-ledger)! - bump @ledgerhq/device-signer-kit-zcash to 0.9.0, which signs mainnet transparent transactions under the nu7 branch id from the nu7 mainnet activation height

## 0.11.0-next.0

### Minor Changes

- [#23343](https://github.com/LedgerHQ/ledger-live/pull/23343) [`9365d3a`](https://github.com/LedgerHQ/ledger-live/commit/9365d3ad499ac5c80d445e7816c30adbfe05ffd8) Thanks [@cted-ledger](https://github.com/cted-ledger)! - take the zcash network from the account's currency instead of the zaino url, and pass it to the device signer for transparent sends; the viewing-key export keeps the testnet coin type (1') instead of rejecting it

## 0.10.0

### Minor Changes

- [#20368](https://github.com/LedgerHQ/ledger-live/pull/20368) [`8a93a70`](https://github.com/LedgerHQ/ledger-live/commit/8a93a701d631bd18b6c5125f77588802c0325b4c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Report a real error when the coin being spent came from a V6 (NU6.3 / Ironwood) transaction and the installed Zcash app cannot read one.

  The signer kit fails such a send before any APDU is exchanged, and its error reached Ledger Live as `new Error(details._tag)` — the whole diagnosis being `ZcashAppCommandError`, a tag a dozen unrelated causes share. It now rejects with `UnsupportedV6SourceTransaction`, carrying the kit's own message, which names the app version installed on the device. The kit error is matched on its error code or its tag, so a rename of either one on its own still reaches the mapping. Signing is untouched: the app rejected such a transaction before and after, producing no signature — only the reported error differs.

## 0.10.0-next.0

### Minor Changes

- [#20368](https://github.com/LedgerHQ/ledger-live/pull/20368) [`8a93a70`](https://github.com/LedgerHQ/ledger-live/commit/8a93a701d631bd18b6c5125f77588802c0325b4c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Report a real error when the coin being spent came from a V6 (NU6.3 / Ironwood) transaction and the installed Zcash app cannot read one.

  The signer kit fails such a send before any APDU is exchanged, and its error reached Ledger Live as `new Error(details._tag)` — the whole diagnosis being `ZcashAppCommandError`, a tag a dozen unrelated causes share. It now rejects with `UnsupportedV6SourceTransaction`, carrying the kit's own message, which names the app version installed on the device. The kit error is matched on its error code or its tag, so a rename of either one on its own still reaches the mapping. Signing is untouched: the app rejected such a transaction before and after, producing no signature — only the reported error differs.

## 0.9.0

### Minor Changes

- [#20360](https://github.com/LedgerHQ/ledger-live/pull/20360) [`ec0be9c`](https://github.com/LedgerHQ/ledger-live/commit/ec0be9c545259dd0dc2d2578dfabef3211f72e76) Thanks [@may01](https://github.com/may01)! - Add Ironwood PCZT v2 type re-exports to the live-signer-zcash bridge

## 0.9.0-next.0

### Minor Changes

- [#20360](https://github.com/LedgerHQ/ledger-live/pull/20360) [`ec0be9c`](https://github.com/LedgerHQ/ledger-live/commit/ec0be9c545259dd0dc2d2578dfabef3211f72e76) Thanks [@may01](https://github.com/may01)! - Add Ironwood PCZT v2 type re-exports to the live-signer-zcash bridge

## 0.8.0

### Minor Changes

- [#20295](https://github.com/LedgerHQ/ledger-live/pull/20295) [`7b4b965`](https://github.com/LedgerHQ/ledger-live/commit/7b4b965ce521cc6289ebeba50cca1a317f3417cd) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Fix Zcash sends failing before the device prompt when the coin being spent came from a V4-format transaction (PROD-12599).

  Signing a transparent Zcash transaction whose input came from a V4 (Sapling-format) transaction failed immediately: no review screen appeared on the device, and Ledger Live showed "Something went wrong" with no detail. V4 is still valid on mainnet and still emitted by exchanges and older wallets, while Ledger Live itself emits V5 — so an account funded from within Ledger Live never hit this, which is why the failure looked intermittent. It is in fact deterministic, decided by which software created the funding transaction.

  `serializedPreviousTransactionOverride` carries the source transaction's raw on-chain bytes so the device can compute the correct ZIP-244 txid for a V5 transaction, whose Orchard bundle the signer kit's serialization would otherwise strip. It was being set for every version. The kit chunks a V4 transaction expecting Ledger's internal serialization, whose header carries a consensus branch id absent from the on-chain bytes; given those bytes it read the input count four bytes late and threw while chunking that input. The override is now restricted to the versions that need it, and a V4 source transaction goes back through the serialization path that has always handled it, its Sapling fields travelling in `extraData` as before.

  The decision is made per input, which is what a send spending several coins looks like from the outside: the V5 inputs are chunked and their trusted inputs obtained from the device first, then the transaction dies when the V4 input's turn comes. The device has already answered several times by then, yet no review screen is ever reached — so the failure looks like a device problem rather than a serialization one.

  Untagged device action errors are also no longer flattened into a message-less `Error`, so a failure inside a device action task names itself in the logs instead of surfacing only as "Something went wrong".

## 0.8.0-next.0

### Minor Changes

- [#20295](https://github.com/LedgerHQ/ledger-live/pull/20295) [`7b4b965`](https://github.com/LedgerHQ/ledger-live/commit/7b4b965ce521cc6289ebeba50cca1a317f3417cd) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Fix Zcash sends failing before the device prompt when the coin being spent came from a V4-format transaction (PROD-12599).

  Signing a transparent Zcash transaction whose input came from a V4 (Sapling-format) transaction failed immediately: no review screen appeared on the device, and Ledger Live showed "Something went wrong" with no detail. V4 is still valid on mainnet and still emitted by exchanges and older wallets, while Ledger Live itself emits V5 — so an account funded from within Ledger Live never hit this, which is why the failure looked intermittent. It is in fact deterministic, decided by which software created the funding transaction.

  `serializedPreviousTransactionOverride` carries the source transaction's raw on-chain bytes so the device can compute the correct ZIP-244 txid for a V5 transaction, whose Orchard bundle the signer kit's serialization would otherwise strip. It was being set for every version. The kit chunks a V4 transaction expecting Ledger's internal serialization, whose header carries a consensus branch id absent from the on-chain bytes; given those bytes it read the input count four bytes late and threw while chunking that input. The override is now restricted to the versions that need it, and a V4 source transaction goes back through the serialization path that has always handled it, its Sapling fields travelling in `extraData` as before.

  The decision is made per input, which is what a send spending several coins looks like from the outside: the V5 inputs are chunked and their trusted inputs obtained from the device first, then the transaction dies when the V4 input's turn comes. The device has already answered several times by then, yet no review screen is ever reached — so the failure looks like a device problem rather than a serialization one.

  Untagged device action errors are also no longer flattened into a message-less `Error`, so a failure inside a device action task names itself in the logs instead of surfacing only as "Something went wrong".

## 0.7.0

### Minor Changes

- [#20349](https://github.com/LedgerHQ/ledger-live/pull/20349) [`f715aa5`](https://github.com/LedgerHQ/ledger-live/commit/f715aa516225f72124e083e3ffa0f254b9d5df4f) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Fix Zcash sends failing before the device prompt when the coin being spent came from a V4-format transaction (PROD-12599).

  Signing a transparent Zcash transaction whose input came from a V4 (Sapling-format) transaction failed immediately: no review screen appeared on the device, and Ledger Live showed "Something went wrong" with no detail. V4 is still valid on mainnet and still emitted by exchanges and older wallets, while Ledger Live itself emits V5 — so an account funded from within Ledger Live never hit this, which is why the failure looked intermittent. It is in fact deterministic, decided by which software created the funding transaction.

  `serializedPreviousTransactionOverride` carries the source transaction's raw on-chain bytes so the device can compute the correct ZIP-244 txid for a V5 transaction, whose Orchard bundle the signer kit's serialization would otherwise strip. It was being set for every version. The kit chunks a V4 transaction expecting Ledger's internal serialization, whose header carries a consensus branch id absent from the on-chain bytes; given those bytes it read the input count four bytes late and threw while chunking that input. The override is now restricted to the versions that need it, and a V4 source transaction goes back through the serialization path that has always handled it, its Sapling fields travelling in `extraData` as before.

  The decision is made per input, which is what a send spending several coins looks like from the outside: the V5 inputs are chunked and their trusted inputs obtained from the device first, then the transaction dies when the V4 input's turn comes. The device has already answered several times by then, yet no review screen is ever reached — so the failure looks like a device problem rather than a serialization one.

  Untagged device action errors are also no longer flattened into a message-less `Error`, so a failure inside a device action task names itself in the logs instead of surfacing only as "Something went wrong".

- [#20021](https://github.com/LedgerHQ/ledger-live/pull/20021) [`0afef49`](https://github.com/LedgerHQ/ledger-live/commit/0afef49b60283afb44172de65891e435c2f0d637) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take `@ledgerhq/device-signer-kit-zcash` 0.4.3, which asks the device for a spend-auth signature only on real Orchard spends. The dummy padding spend of a single-spend bundle is self-signed host-side by the PCZT IO finalizer, so signing it on-device too made the device return one signature more than the finalizer had unsigned actions, and the transaction was rejected. Sending from a shielded balance with a single note now goes through.

### Patch Changes

- Updated dependencies [[`1070564`](https://github.com/LedgerHQ/ledger-live/commit/107056410174d3da2d45c468232a8d742aea021f)]:
  - @ledgerhq/errors@7.0.0

## 0.7.0-next.1

### Minor Changes

- [#20349](https://github.com/LedgerHQ/ledger-live/pull/20349) [`f715aa5`](https://github.com/LedgerHQ/ledger-live/commit/f715aa516225f72124e083e3ffa0f254b9d5df4f) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Fix Zcash sends failing before the device prompt when the coin being spent came from a V4-format transaction (PROD-12599).

  Signing a transparent Zcash transaction whose input came from a V4 (Sapling-format) transaction failed immediately: no review screen appeared on the device, and Ledger Live showed "Something went wrong" with no detail. V4 is still valid on mainnet and still emitted by exchanges and older wallets, while Ledger Live itself emits V5 — so an account funded from within Ledger Live never hit this, which is why the failure looked intermittent. It is in fact deterministic, decided by which software created the funding transaction.

  `serializedPreviousTransactionOverride` carries the source transaction's raw on-chain bytes so the device can compute the correct ZIP-244 txid for a V5 transaction, whose Orchard bundle the signer kit's serialization would otherwise strip. It was being set for every version. The kit chunks a V4 transaction expecting Ledger's internal serialization, whose header carries a consensus branch id absent from the on-chain bytes; given those bytes it read the input count four bytes late and threw while chunking that input. The override is now restricted to the versions that need it, and a V4 source transaction goes back through the serialization path that has always handled it, its Sapling fields travelling in `extraData` as before.

  The decision is made per input, which is what a send spending several coins looks like from the outside: the V5 inputs are chunked and their trusted inputs obtained from the device first, then the transaction dies when the V4 input's turn comes. The device has already answered several times by then, yet no review screen is ever reached — so the failure looks like a device problem rather than a serialization one.

  Untagged device action errors are also no longer flattened into a message-less `Error`, so a failure inside a device action task names itself in the logs instead of surfacing only as "Something went wrong".

## 0.7.0-next.0

### Minor Changes

- [#20021](https://github.com/LedgerHQ/ledger-live/pull/20021) [`0afef49`](https://github.com/LedgerHQ/ledger-live/commit/0afef49b60283afb44172de65891e435c2f0d637) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take `@ledgerhq/device-signer-kit-zcash` 0.4.3, which asks the device for a spend-auth signature only on real Orchard spends. The dummy padding spend of a single-spend bundle is self-signed host-side by the PCZT IO finalizer, so signing it on-device too made the device return one signature more than the finalizer had unsigned actions, and the transaction was rejected. Sending from a shielded balance with a single note now goes through.

### Patch Changes

- Updated dependencies [[`1070564`](https://github.com/LedgerHQ/ledger-live/commit/107056410174d3da2d45c468232a8d742aea021f)]:
  - @ledgerhq/errors@7.0.0-next.0

## 0.6.0

### Minor Changes

- [#19727](https://github.com/LedgerHQ/ledger-live/pull/19727) [`887f8c9`](https://github.com/LedgerHQ/ledger-live/commit/887f8c93e66c2730cbecc1adc09b6a2faa95bba6) Thanks [@semeano](https://github.com/semeano)! - Fix wrong ZIP-244 txid

## 0.6.0-next.0

### Minor Changes

- [#19727](https://github.com/LedgerHQ/ledger-live/pull/19727) [`887f8c9`](https://github.com/LedgerHQ/ledger-live/commit/887f8c93e66c2730cbecc1adc09b6a2faa95bba6) Thanks [@semeano](https://github.com/semeano)! - Fix wrong ZIP-244 txid

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
