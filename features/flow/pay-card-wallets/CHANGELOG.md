# @features/flow-pay-card-wallets

## 0.7.1

### Patch Changes

- Updated dependencies []:
  - @domain/api-card-management@0.10.3
  - @domain/entity-currency@0.5.4

## 0.7.1-next.0

### Patch Changes

- Updated dependencies []:
  - @domain/api-card-management@0.10.3-next.0
  - @domain/entity-currency@0.5.4-next.0

## 0.7.0

### Minor Changes

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

### Patch Changes

- Updated dependencies []:
  - @domain/api-card-management@0.10.2
  - @domain/entity-currency@0.5.3

## 0.7.0-next.0

### Minor Changes

- [#26073](https://github.com/LedgerHQ/ledger-live/pull/26073) [`7758d8f`](https://github.com/LedgerHQ/ledger-live/commit/7758d8f641ace80622387d22134eb95255944cfb) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test

### Patch Changes

- Updated dependencies []:
  - @domain/api-card-management@0.10.2-next.0
  - @domain/entity-currency@0.5.3-next.0

## 0.6.6

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.5.2
  - @domain/api-card-management@0.10.1

## 0.6.6-next.0

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.5.2-next.0
  - @domain/api-card-management@0.10.1-next.0

## 0.6.5

### Patch Changes

- Updated dependencies [[`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced)]:
  - @domain/api-card-management@0.10.0
  - @domain/entity-currency@0.5.1

## 0.6.5-next.0

### Patch Changes

- Updated dependencies [[`5af6447`](https://github.com/LedgerHQ/ledger-live/commit/5af6447acb234632ed35feec4735b415d1993ced)]:
  - @domain/api-card-management@0.10.0-next.0
  - @domain/entity-currency@0.5.1-next.0

## 0.6.4

### Patch Changes

- Updated dependencies [[`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-currency@0.5.0
  - @domain/api-card-management@0.9.0

## 0.6.4-next.0

### Patch Changes

- Updated dependencies [[`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f)]:
  - @domain/entity-currency@0.5.0-next.0
  - @domain/api-card-management@0.9.0-next.0

## 0.6.3

### Patch Changes

- Updated dependencies []:
  - @domain/api-card-management@0.8.4
  - @domain/entity-currency@0.4.9

## 0.6.3-next.0

### Patch Changes

- Updated dependencies []:
  - @domain/api-card-management@0.8.4-next.0
  - @domain/entity-currency@0.4.9-next.0

## 0.6.2

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.4.8
  - @domain/api-card-management@0.8.3

## 0.6.2-next.0

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.4.8-next.0
  - @domain/api-card-management@0.8.3-next.0

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.4.7
  - @domain/api-card-management@0.8.2

## 0.6.1-next.0

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.4.7-next.0
  - @domain/api-card-management@0.8.2-next.0

## 0.6.0

### Minor Changes

- [#22649](https://github.com/LedgerHQ/ledger-live/pull/22649) [`514d6f9`](https://github.com/LedgerHQ/ledger-live/commit/514d6f937e082fa8b86d87bcf170cc2ec57d51e0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Show a newly linked Card asset when the user comes back to Pay from Baanx.

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.4.6
  - @domain/api-card-management@0.8.1

## 0.6.0-next.0

### Minor Changes

- [#22649](https://github.com/LedgerHQ/ledger-live/pull/22649) [`514d6f9`](https://github.com/LedgerHQ/ledger-live/commit/514d6f937e082fa8b86d87bcf170cc2ec57d51e0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Show a newly linked Card asset when the user comes back to Pay from Baanx.

### Patch Changes

- Updated dependencies []:
  - @domain/entity-currency@0.4.6-next.0
  - @domain/api-card-management@0.8.1-next.0

## 0.5.0

### Minor Changes

- [#22404](https://github.com/LedgerHQ/ledger-live/pull/22404) [`b42673e`](https://github.com/LedgerHQ/ledger-live/commit/b42673eed68aba6b2885486d7294f5f9163f721d) Thanks [@philipptpunkt](https://github.com/philipptpunkt)! - Read the card cashback banner from `GET /v1/card/cashback`

  - Add `getCardCashback` endpoint, resolving the asset's `currency`/`network` pair (both nullable) to its `ledgerId`
  - Remove `getRewardWallet` (`GET /v1/wallet/reward`), its schema, types, mock and handlers
  - `useCardCashback` replaces `useCardRewardWallet` in the reward banner
  - Banner subtitle now shows the rate and ticker: "Total cashback · 1% in BTC"
  - `cardRewardsAvailable` / `cardRewardCurrency` analytics now read the cashback (amount > 0)

- [#22353](https://github.com/LedgerHQ/ledger-live/pull/22353) [`ae229f2`](https://github.com/LedgerHQ/ledger-live/commit/ae229f27b250d6bdd06af1b06a2912a8c556a27c) Thanks [@philipptpunkt](https://github.com/philipptpunkt)! - Show a counter-value on the card rewards banner.

  - The reward wallet now carries the currency it is denominated in, like a linked wallet does.
  - The banner prices it with the host's rates and leads with the counter-value.
  - The amount is formatted as a token, not as fiat.
  - A reward nothing can price shows the asset amount alone.
  - `priceWallet` is renamed `getCounterValue`: it converts an amount, it does not price a wallet.

### Patch Changes

- Updated dependencies [[`b42673e`](https://github.com/LedgerHQ/ledger-live/commit/b42673eed68aba6b2885486d7294f5f9163f721d), [`83fac3e`](https://github.com/LedgerHQ/ledger-live/commit/83fac3e00782840d1f118180dfb9afb9a484952c), [`ae229f2`](https://github.com/LedgerHQ/ledger-live/commit/ae229f27b250d6bdd06af1b06a2912a8c556a27c), [`e19e6cf`](https://github.com/LedgerHQ/ledger-live/commit/e19e6cf36074363d22085b6c85c54ef964eb382c)]:
  - @domain/api-card-management@0.8.0
  - @domain/entity-currency@0.4.5

## 0.5.0-next.0

### Minor Changes

- [#22404](https://github.com/LedgerHQ/ledger-live/pull/22404) [`b42673e`](https://github.com/LedgerHQ/ledger-live/commit/b42673eed68aba6b2885486d7294f5f9163f721d) Thanks [@philipptpunkt](https://github.com/philipptpunkt)! - Read the card cashback banner from `GET /v1/card/cashback`

  - Add `getCardCashback` endpoint, resolving the asset's `currency`/`network` pair (both nullable) to its `ledgerId`
  - Remove `getRewardWallet` (`GET /v1/wallet/reward`), its schema, types, mock and handlers
  - `useCardCashback` replaces `useCardRewardWallet` in the reward banner
  - Banner subtitle now shows the rate and ticker: "Total cashback · 1% in BTC"
  - `cardRewardsAvailable` / `cardRewardCurrency` analytics now read the cashback (amount > 0)

- [#22353](https://github.com/LedgerHQ/ledger-live/pull/22353) [`ae229f2`](https://github.com/LedgerHQ/ledger-live/commit/ae229f27b250d6bdd06af1b06a2912a8c556a27c) Thanks [@philipptpunkt](https://github.com/philipptpunkt)! - Show a counter-value on the card rewards banner.

  - The reward wallet now carries the currency it is denominated in, like a linked wallet does.
  - The banner prices it with the host's rates and leads with the counter-value.
  - The amount is formatted as a token, not as fiat.
  - A reward nothing can price shows the asset amount alone.
  - `priceWallet` is renamed `getCounterValue`: it converts an amount, it does not price a wallet.

### Patch Changes

- Updated dependencies [[`b42673e`](https://github.com/LedgerHQ/ledger-live/commit/b42673eed68aba6b2885486d7294f5f9163f721d), [`83fac3e`](https://github.com/LedgerHQ/ledger-live/commit/83fac3e00782840d1f118180dfb9afb9a484952c), [`ae229f2`](https://github.com/LedgerHQ/ledger-live/commit/ae229f27b250d6bdd06af1b06a2912a8c556a27c), [`e19e6cf`](https://github.com/LedgerHQ/ledger-live/commit/e19e6cf36074363d22085b6c85c54ef964eb382c)]:
  - @domain/api-card-management@0.8.0-next.0
  - @domain/entity-currency@0.4.5-next.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
