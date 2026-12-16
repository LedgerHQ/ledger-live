# @features/flow-predictions

## 0.5.2

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0
  - @shared/ui-info-state@0.10.1
  - @features/platform-predictions@0.5.1

## 0.5.2-next.0

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0
  - @shared/ui-info-state@0.10.1-next.0
  - @features/platform-predictions@0.5.1-next.0

## 0.5.1

### Patch Changes

- Updated dependencies [[`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967)]:
  - @shared/ui-info-state@0.10.0
  - @shared/ui-queued-bottom-sheet@0.9.0

## 0.5.1-next.0

### Patch Changes

- Updated dependencies [[`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967)]:
  - @shared/ui-info-state@0.10.0-next.0
  - @shared/ui-queued-bottom-sheet@0.9.0-next.0

## 0.5.0

### Minor Changes

- [#25242](https://github.com/LedgerHQ/ledger-live/pull/25242) [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Show a filled Predictions order's market and amounts: `custom.predictions.signOrder` takes a `display` (event and market titles, outcome and its Yes / No side, image on Polymarket's image host only). A filled order's description says what was bought for the amount signed ("You bought 16.13 shares for $5.00", or "You paid $5.00"), with the market under it; other statuses don't show the market

- [#25477](https://github.com/LedgerHQ/ledger-live/pull/25477) [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Sign Predictions sales in the native sheet

- [#25158](https://github.com/LedgerHQ/ledger-live/pull/25158) [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Add `custom.predictions.signOrder` and `custom.predictions.reportOrder`: Ledger Wallet signs the Predictions buy order on the device in its own sheet, accepting only MoonPay's `BoxPolymarketPlaceOrder` authorization for an all-or-nothing buy and refusing to sign it once expired, then shows the order's result: in the same dialog on desktop, and on mobile on its own page once the locked "Placing your order" sheet has gone. `signOrder` answers a `walletOrderId` that `reportOrder` takes with the order's `status`, so a late report can't reach a newer order

- [#25157](https://github.com/LedgerHQ/ledger-live/pull/25157) [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2) Thanks [@YazhuEth](https://github.com/YazhuEth)! - Share the Predictions account binding's signing prompt and the trading wallet setup sheet, ahead of order signing. An unknown or non-EVM account now rejects with `PredictionsAccountNotFound` (was `PredictionsBindingAccountNotFound`)

- [#25161](https://github.com/LedgerHQ/ledger-live/pull/25161) [`d407275`](https://github.com/LedgerHQ/ledger-live/commit/d40727531dcf33f855e91c216d65c23f80dcc4b4) Thanks [@kentoforik](https://github.com/kentoforik)! - Add a step test ID to the Predictions sheet dialog on desktop

### Patch Changes

- Updated dependencies [[`5c7f0ef`](https://github.com/LedgerHQ/ledger-live/commit/5c7f0ef8aaebce9ac0dcf1eb509dd0756f389b10), [`9926208`](https://github.com/LedgerHQ/ledger-live/commit/99262089b408c9423f7c0f0507009fee7c89f84b), [`d31eec1`](https://github.com/LedgerHQ/ledger-live/commit/d31eec1e59aab0eda7eef99482af65dcc0510b69), [`9c3c1a4`](https://github.com/LedgerHQ/ledger-live/commit/9c3c1a456a6b7d1506c929888d876c2c027e636d), [`97d46f8`](https://github.com/LedgerHQ/ledger-live/commit/97d46f861b980f0065039b5c9b08a6fd5f69f3c0), [`c49c8df`](https://github.com/LedgerHQ/ledger-live/commit/c49c8dfd7fbb1649ad65a8b8c079dfabc30071e2), [`5ac8385`](https://github.com/LedgerHQ/ledger-live/commit/5ac8385c5dcd43b8bc0686e6c0c98d14358c0e00)]:
  - @shared/ui-info-state@0.9.0
  - @features/platform-predictions@0.5.0
  - @shared/linking@0.5.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
