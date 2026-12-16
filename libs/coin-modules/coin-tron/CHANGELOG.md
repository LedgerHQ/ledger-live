# @ledgerhq/coin-tron

## 10.8.0

### Minor Changes

- [#25185](https://github.com/LedgerHQ/ledger-live/pull/25185) [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

## 10.8.0-next.0

### Minor Changes

- [#25185](https://github.com/LedgerHQ/ledger-live/pull/25185) [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

## 10.7.0

### Minor Changes

- [#25862](https://github.com/LedgerHQ/ledger-live/pull/25862) [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af) Thanks [@ishaba](https://github.com/ishaba)! - Add a Tronify eligibility check to the sponsored send API

## 10.7.0-next.0

### Minor Changes

- [#25862](https://github.com/LedgerHQ/ledger-live/pull/25862) [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af) Thanks [@ishaba](https://github.com/ishaba)! - Add a Tronify eligibility check to the sponsored send API

## 10.6.0

### Minor Changes

- [#25582](https://github.com/LedgerHQ/ledger-live/pull/25582) [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653) Thanks [@qperrot](https://github.com/qperrot)! - Show a failed token transfer as a failed send of its attempted amount, without moving the token balance history

- [#25316](https://github.com/LedgerHQ/ledger-live/pull/25316) [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4) Thanks [@ishaba](https://github.com/ishaba)! - Sum TRC20 transfers of one token in one direction within a transaction so none is lost

- [#25313](https://github.com/LedgerHQ/ledger-live/pull/25313) [`d735125`](https://github.com/LedgerHQ/ledger-live/commit/d73512533b0b2e31337953877db54b735e725de5) Thanks [@ishaba](https://github.com/ishaba)! - Time out and retry TronGrid POSTs except broadcasts, and fail the history listing when the minHeight block lookup fails instead of restarting from zero

- [#25284](https://github.com/LedgerHQ/ledger-live/pull/25284) [`a376ffb`](https://github.com/LedgerHQ/ledger-live/commit/a376ffb073b8cebd8d59da988e21361f17d73a70) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency tronweb to v6.5.2

  - Updated `tronweb` to `6.5.2`

- [#25294](https://github.com/LedgerHQ/ledger-live/pull/25294) [`5f2a864`](https://github.com/LedgerHQ/ledger-live/commit/5f2a8649a328cc929e823586b124d5a96d0cae42) Thanks [@ishaba](https://github.com/ishaba)! - Fix the operation history walk stopping early and dropping older operations

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
