# @ledgerhq/concordium-core

## 0.10.0

### Minor Changes

- [#24488](https://github.com/LedgerHQ/ledger-live/pull/24488) [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab) Thanks [@gre-ledger](https://github.com/gre-ledger)! - chore: upgrade bs58 to 6.0.0 and bs58check to 4.0.0, drop @types/bs58 and @types/bs58check

## 0.10.0-next.0

### Minor Changes

- [#24488](https://github.com/LedgerHQ/ledger-live/pull/24488) [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab) Thanks [@gre-ledger](https://github.com/gre-ledger)! - chore: upgrade bs58 to 6.0.0 and bs58check to 4.0.0, drop @types/bs58 and @types/bs58check

## 0.9.0

### Minor Changes

- [#23846](https://github.com/LedgerHQ/ledger-live/pull/23846) [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359) Thanks [@gre-ledger](https://github.com/gre-ledger)! - fix: ship lib and lib-es in the npm tarballs again, which pnpm 11 dropped

## 0.9.0-next.0

### Minor Changes

- [#23846](https://github.com/LedgerHQ/ledger-live/pull/23846) [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359) Thanks [@gre-ledger](https://github.com/gre-ledger)! - fix: ship lib and lib-es in the npm tarballs again, which pnpm 11 dropped

## 0.8.0

### Minor Changes

- [#22087](https://github.com/LedgerHQ/ledger-live/pull/22087) [`736a0d5`](https://github.com/LedgerHQ/ledger-live/commit/736a0d5ba692e2342df4fc503056524359d35d65) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Carry a PLT memo as CBOR, the way a CCD memo already is

  A PLT memo went on chain as raw UTF-8 while a CCD memo went as a CBOR text
  string. The chain types them identically — a CBOR value in `Memo` under one
  256-byte cap — and only the envelope differs, so the codec is now shared.

  `encodePltMemo` emits `tag 24(byte string(CBOR text string))`; tag 24 declares
  the content to be CBOR, which the previous untagged bytes denied. Both paths
  bound the memo with `MAX_MEMO_LENGTH` (254), leaving room for the CBOR header;
  `PLT_MAX_MEMO_SIZE` is gone. The device app's PLT screen does not decode the
  content yet, so the wallet side lands first and the two ship together.

  `decodeMemoFromCbor` now requires the value to fill the buffer and reads
  integers as well as text strings. Without the first, `616263` decoded to `"b"`.

  PLT reads try CBOR and fall back to printable text, since the node strips the
  tag and the proxy reports bare bytes either way — so earlier memos still
  display. Integers are excluded there: `"0"` through `"7"` are `0x30`-`0x37`,
  CBOR major type 1, so a single-digit reference would read as `-17` through
  `-24`. The reverse holds for the rarer case, a negative integer reading as its
  printable head byte. Nothing separates the two, and text is what senders write.

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
