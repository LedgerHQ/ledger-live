# @domain/api-aggregated-assets

## 0.10.0

### Minor Changes

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

### Patch Changes

- Updated dependencies [[`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79)]:
  - @shared/api-services@0.16.0
  - @domain/entity-currency-crypto@0.23.0
  - @domain/entity-interest-rate@0.4.1
  - @domain/api-currency-token@0.9.3
  - @domain/entity-currency@0.5.4
  - @domain/entity-currency-token@0.6.3
  - @domain/entity-aggregated-asset@0.5.1

## 0.10.0-next.0

### Minor Changes

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

### Patch Changes

- Updated dependencies [[`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79)]:
  - @shared/api-services@0.16.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @domain/entity-interest-rate@0.4.1-next.0
  - @domain/api-currency-token@0.9.3-next.0
  - @domain/entity-currency@0.5.4-next.0
  - @domain/entity-currency-token@0.6.3-next.0
  - @domain/entity-aggregated-asset@0.5.1-next.0

## 0.9.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25797](https://github.com/LedgerHQ/ledger-live/pull/25797) [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA cryptoOrTokenCurrencies item by item, so one malformed or unsynthesisable currency is dropped and counted instead of failing the whole response

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c)]:
  - @domain/entity-interest-rate@0.4.0
  - @domain/entity-aggregated-asset@0.5.0
  - @shared/api-services@0.15.0
  - @shared/env@0.15.0
  - @domain/entity-currency-crypto@0.22.0
  - @domain/api-currency-token@0.9.2
  - @domain/entity-currency@0.5.3
  - @domain/entity-currency-token@0.6.2

## 0.9.0-next.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25797](https://github.com/LedgerHQ/ledger-live/pull/25797) [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA cryptoOrTokenCurrencies item by item, so one malformed or unsynthesisable currency is dropped and counted instead of failing the whole response

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c)]:
  - @domain/entity-interest-rate@0.4.0-next.0
  - @domain/entity-aggregated-asset@0.5.0-next.0
  - @shared/api-services@0.15.0-next.0
  - @shared/env@0.15.0-next.0
  - @domain/entity-currency-crypto@0.22.0-next.0
  - @domain/api-currency-token@0.9.2-next.0
  - @domain/entity-currency@0.5.3-next.0
  - @domain/entity-currency-token@0.6.2-next.0

## 0.8.0

### Minor Changes

- [#25430](https://github.com/LedgerHQ/ledger-live/pull/25430) [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the unused sparkline data from market items: drop `sparklineIn7d`, `SparklineSvgData` and the raw `sparkline` field

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a)]:
  - @domain/entity-currency-crypto@0.21.0
  - @shared/api-services@0.14.0
  - @domain/api-currency-token@0.9.1
  - @domain/entity-currency@0.5.2
  - @domain/entity-currency-token@0.6.1

## 0.8.0-next.0

### Minor Changes

- [#25430](https://github.com/LedgerHQ/ledger-live/pull/25430) [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the unused sparkline data from market items: drop `sparklineIn7d`, `SparklineSvgData` and the raw `sparkline` field

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a)]:
  - @domain/entity-currency-crypto@0.21.0-next.0
  - @shared/api-services@0.14.0-next.0
  - @domain/api-currency-token@0.9.1-next.0
  - @domain/entity-currency@0.5.2-next.0
  - @domain/entity-currency-token@0.6.1-next.0

## 0.7.2

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43)]:
  - @domain/entity-currency-crypto@0.20.0
  - @domain/entity-currency-token@0.6.0
  - @domain/api-currency-token@0.9.0
  - @domain/entity-currency@0.5.1

## 0.7.2-next.0

### Patch Changes

- Updated dependencies [[`79e96f7`](https://github.com/LedgerHQ/ledger-live/commit/79e96f7f41181a20bcee56c39fe528c2186eeede), [`7f9d635`](https://github.com/LedgerHQ/ledger-live/commit/7f9d635ec37270cad9b67e4082363716c1b1b464), [`c80f5de`](https://github.com/LedgerHQ/ledger-live/commit/c80f5de17b263d8e111ddd3b3247b04f7b9a687a), [`d3b0f92`](https://github.com/LedgerHQ/ledger-live/commit/d3b0f92aadd5743ec190f72e2212d665a776ce43)]:
  - @domain/entity-currency-crypto@0.20.0-next.0
  - @domain/entity-currency-token@0.6.0-next.0
  - @domain/api-currency-token@0.9.0-next.0
  - @domain/entity-currency@0.5.1-next.0

## 0.7.1

### Patch Changes

- Updated dependencies [[`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927)]:
  - @shared/env@0.14.0

## 0.7.1-next.0

### Patch Changes

- Updated dependencies [[`5a9de42`](https://github.com/LedgerHQ/ledger-live/commit/5a9de42cd3a598f1f8954d58b9536280f5fd2927)]:
  - @shared/env@0.14.0-next.0

## 0.7.0

### Minor Changes

- [#24520](https://github.com/LedgerHQ/ledger-live/pull/24520) [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead) Thanks [@ysitbon](https://github.com/ysitbon)! - Brand `AggregatedAssetId` and `MarketId`, and replace both copies of `dadaIdToMarketId` with the typed `toMarketId` and `parseMarketRef` bridge in `@domain/api-aggregated-assets`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

### Patch Changes

- Updated dependencies [[`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98)]:
  - @domain/entity-currency-crypto@0.19.0
  - @domain/entity-aggregated-asset@0.4.0
  - @shared/env@0.13.0
  - @domain/entity-currency@0.5.0
  - @domain/api-currency-token@0.8.0
  - @shared/api-services@0.13.0
  - @domain/entity-currency-token@0.5.9

## 0.7.0-next.0

### Minor Changes

- [#24520](https://github.com/LedgerHQ/ledger-live/pull/24520) [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead) Thanks [@ysitbon](https://github.com/ysitbon)! - Brand `AggregatedAssetId` and `MarketId`, and replace both copies of `dadaIdToMarketId` with the typed `toMarketId` and `parseMarketRef` bridge in `@domain/api-aggregated-assets`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

### Patch Changes

- Updated dependencies [[`a95a6bc`](https://github.com/LedgerHQ/ledger-live/commit/a95a6bcb630289fde6782430fb511b9c48c9ffcc), [`f781149`](https://github.com/LedgerHQ/ledger-live/commit/f7811490b8965dabe3be45c36b9ffb5e29bd1ead), [`420409b`](https://github.com/LedgerHQ/ledger-live/commit/420409ba20ed5eca81813b15b7dcb85a92de1b5b), [`cea0076`](https://github.com/LedgerHQ/ledger-live/commit/cea0076fb3fd7c19d0e73b99ac76507278e390a4), [`31f7eba`](https://github.com/LedgerHQ/ledger-live/commit/31f7ebace98301cb3e46185a91621aa3ef59bb3b), [`ef95b2e`](https://github.com/LedgerHQ/ledger-live/commit/ef95b2e00e490f024b81bfbf35cb582b5fed8783), [`ad006b9`](https://github.com/LedgerHQ/ledger-live/commit/ad006b94782873e9fe8727dcea96e3adb54f8d28), [`7324065`](https://github.com/LedgerHQ/ledger-live/commit/732406590c11eca310f977f401429e4e1270c4b4), [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f), [`e7b21f8`](https://github.com/LedgerHQ/ledger-live/commit/e7b21f816021dbbe7314ff51bf32cc4d87291b98)]:
  - @domain/entity-currency-crypto@0.19.0-next.0
  - @domain/entity-aggregated-asset@0.4.0-next.0
  - @shared/env@0.13.0-next.0
  - @domain/entity-currency@0.5.0-next.0
  - @domain/api-currency-token@0.8.0-next.0
  - @shared/api-services@0.13.0-next.0
  - @domain/entity-currency-token@0.5.9-next.0

## 0.6.3

### Patch Changes

- Updated dependencies [[`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea)]:
  - @shared/api-services@0.12.0
  - @domain/entity-currency-crypto@0.18.0
  - @shared/env@0.12.0
  - @domain/api-currency-token@0.7.1
  - @domain/entity-currency@0.4.9
  - @domain/entity-currency-token@0.5.8

## 0.6.3-next.0

### Patch Changes

- Updated dependencies [[`0c62d35`](https://github.com/LedgerHQ/ledger-live/commit/0c62d3533f72e450c2235f8d23aa1cdb101486a9), [`9907890`](https://github.com/LedgerHQ/ledger-live/commit/9907890790bf8b804d7cc454a067508df0969137), [`77a85a3`](https://github.com/LedgerHQ/ledger-live/commit/77a85a30abe7b42e5f5b4e0478bec14fa39033cf), [`797b1ab`](https://github.com/LedgerHQ/ledger-live/commit/797b1ab63e4099c962a74170b43275f149c6fbea)]:
  - @shared/api-services@0.12.0-next.0
  - @domain/entity-currency-crypto@0.18.0-next.0
  - @shared/env@0.12.0-next.0
  - @domain/api-currency-token@0.7.1-next.0
  - @domain/entity-currency@0.4.9-next.0
  - @domain/entity-currency-token@0.5.8-next.0

## 0.6.2

### Patch Changes

- Updated dependencies [[`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2)]:
  - @domain/entity-currency-crypto@0.17.0
  - @domain/api-currency-token@0.7.0
  - @shared/api-services@0.11.0
  - @domain/entity-currency@0.4.8
  - @domain/entity-currency-token@0.5.7
  - @shared/env@0.11.0

## 0.6.2-next.0

### Patch Changes

- Updated dependencies [[`e3e0f3a`](https://github.com/LedgerHQ/ledger-live/commit/e3e0f3a5fefbdcf08c8c16d7dc2a3d9f6a6922e0), [`08730f5`](https://github.com/LedgerHQ/ledger-live/commit/08730f575a9ec7d9887f9b64ebf492a6d44ac6e8), [`3a1e006`](https://github.com/LedgerHQ/ledger-live/commit/3a1e0066dfdeaa93e5b087396ee84100a607098a), [`5e2a324`](https://github.com/LedgerHQ/ledger-live/commit/5e2a3245cc163b6cc13ef5fd2b7faa85c84ca153), [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba), [`0953772`](https://github.com/LedgerHQ/ledger-live/commit/0953772eafec52773cf7a19c08295c72a2e296a2)]:
  - @domain/entity-currency-crypto@0.17.0-next.0
  - @domain/api-currency-token@0.7.0-next.0
  - @shared/api-services@0.11.0-next.0
  - @domain/entity-currency@0.4.8-next.0
  - @domain/entity-currency-token@0.5.7-next.0
  - @shared/env@0.11.0

## 0.6.1

### Patch Changes

- Updated dependencies [[`d6ab47c`](https://github.com/LedgerHQ/ledger-live/commit/d6ab47c28339866ad88ef0deba75d314c2f6c4f0), [`393a02a`](https://github.com/LedgerHQ/ledger-live/commit/393a02a42be9f0410b75c0c34203915bcde27e43), [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9), [`7da1ea9`](https://github.com/LedgerHQ/ledger-live/commit/7da1ea9534a1bdde063e31545363a27f0fdf5abb), [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574), [`75498cf`](https://github.com/LedgerHQ/ledger-live/commit/75498cf55065bccf17d09b780866ae031c01701a), [`ad58765`](https://github.com/LedgerHQ/ledger-live/commit/ad58765b6151457022f8587d6ddcad3325ce96ac), [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711), [`37a49df`](https://github.com/LedgerHQ/ledger-live/commit/37a49df18649912157d8f269c3b4153d54b7817e)]:
  - @domain/entity-currency-crypto@0.16.0
  - @shared/env@0.11.0
  - @domain/api-currency-token@0.6.5
  - @domain/entity-currency@0.4.7
  - @domain/entity-currency-token@0.5.6
  - @shared/api-services@0.10.1

## 0.6.1-next.0

### Patch Changes

- Updated dependencies [[`d6ab47c`](https://github.com/LedgerHQ/ledger-live/commit/d6ab47c28339866ad88ef0deba75d314c2f6c4f0), [`393a02a`](https://github.com/LedgerHQ/ledger-live/commit/393a02a42be9f0410b75c0c34203915bcde27e43), [`ee508db`](https://github.com/LedgerHQ/ledger-live/commit/ee508db35d572d43e03cf58e811177cc3b2389a9), [`7da1ea9`](https://github.com/LedgerHQ/ledger-live/commit/7da1ea9534a1bdde063e31545363a27f0fdf5abb), [`f40b1c2`](https://github.com/LedgerHQ/ledger-live/commit/f40b1c20948a5c7921796926f620201f1bb8d574), [`75498cf`](https://github.com/LedgerHQ/ledger-live/commit/75498cf55065bccf17d09b780866ae031c01701a), [`ad58765`](https://github.com/LedgerHQ/ledger-live/commit/ad58765b6151457022f8587d6ddcad3325ce96ac), [`68cebc0`](https://github.com/LedgerHQ/ledger-live/commit/68cebc06f2ec8f4cc38ac1caca779317a8fe0711), [`37a49df`](https://github.com/LedgerHQ/ledger-live/commit/37a49df18649912157d8f269c3b4153d54b7817e)]:
  - @domain/entity-currency-crypto@0.16.0-next.0
  - @shared/env@0.11.0-next.0
  - @domain/api-currency-token@0.6.5-next.0
  - @domain/entity-currency@0.4.7-next.0
  - @domain/entity-currency-token@0.5.6-next.0
  - @shared/api-services@0.10.1-next.0

## 0.6.0

### Minor Changes

- [#22596](https://github.com/LedgerHQ/ledger-live/pull/22596) [`7ff8f5b`](https://github.com/LedgerHQ/ledger-live/commit/7ff8f5b518a19e73005ef974121ce21e593a8e99) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(llc): read `chainId` from config

### Patch Changes

- Updated dependencies [[`87de6a7`](https://github.com/LedgerHQ/ledger-live/commit/87de6a72f75df73aab99da6c420de00004bf7692), [`23455ab`](https://github.com/LedgerHQ/ledger-live/commit/23455abfdc26b44eedd77a1c990a6721dadd3f5c), [`bf29f88`](https://github.com/LedgerHQ/ledger-live/commit/bf29f888316e5d8d9049b763a8c77ce9850f07df), [`c9b7594`](https://github.com/LedgerHQ/ledger-live/commit/c9b75949c8f01cade6b061bd5b6ecb0af5b0ec5f), [`7a2505b`](https://github.com/LedgerHQ/ledger-live/commit/7a2505bd21cc2401e1e887cb5b9713281cb11519), [`90e805d`](https://github.com/LedgerHQ/ledger-live/commit/90e805d9c1b0ef536d1e53489c73b88056731993), [`f45fc80`](https://github.com/LedgerHQ/ledger-live/commit/f45fc8027562e53cdbd3500a2884084df6a4af8e), [`6f2ecf8`](https://github.com/LedgerHQ/ledger-live/commit/6f2ecf89dd1d978038f573738d6e85fe1805b5d9)]:
  - @domain/entity-currency-crypto@0.15.0
  - @shared/api-services@0.10.0
  - @shared/env@0.10.0
  - @domain/api-currency-token@0.6.4
  - @domain/entity-currency@0.4.6
  - @domain/entity-currency-token@0.5.5
  - @domain/entity-aggregated-asset@0.3.0
  - @domain/entity-interest-rate@0.3.0

## 0.6.0-next.0

### Minor Changes

- [#22596](https://github.com/LedgerHQ/ledger-live/pull/22596) [`7ff8f5b`](https://github.com/LedgerHQ/ledger-live/commit/7ff8f5b518a19e73005ef974121ce21e593a8e99) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(llc): read `chainId` from config

### Patch Changes

- Updated dependencies [[`87de6a7`](https://github.com/LedgerHQ/ledger-live/commit/87de6a72f75df73aab99da6c420de00004bf7692), [`23455ab`](https://github.com/LedgerHQ/ledger-live/commit/23455abfdc26b44eedd77a1c990a6721dadd3f5c), [`bf29f88`](https://github.com/LedgerHQ/ledger-live/commit/bf29f888316e5d8d9049b763a8c77ce9850f07df), [`c9b7594`](https://github.com/LedgerHQ/ledger-live/commit/c9b75949c8f01cade6b061bd5b6ecb0af5b0ec5f), [`7a2505b`](https://github.com/LedgerHQ/ledger-live/commit/7a2505bd21cc2401e1e887cb5b9713281cb11519), [`90e805d`](https://github.com/LedgerHQ/ledger-live/commit/90e805d9c1b0ef536d1e53489c73b88056731993), [`f45fc80`](https://github.com/LedgerHQ/ledger-live/commit/f45fc8027562e53cdbd3500a2884084df6a4af8e), [`6f2ecf8`](https://github.com/LedgerHQ/ledger-live/commit/6f2ecf89dd1d978038f573738d6e85fe1805b5d9)]:
  - @domain/entity-currency-crypto@0.15.0-next.0
  - @shared/api-services@0.10.0-next.0
  - @shared/env@0.10.0-next.0
  - @domain/api-currency-token@0.6.4-next.0
  - @domain/entity-currency@0.4.6-next.0
  - @domain/entity-currency-token@0.5.5-next.0
  - @domain/entity-aggregated-asset@0.3.0
  - @domain/entity-interest-rate@0.3.0

## 0.5.3

### Patch Changes

- Updated dependencies [[`5adf8f3`](https://github.com/LedgerHQ/ledger-live/commit/5adf8f3b844e21895aa17f96a620a2dfa6b679ad), [`f1d8aac`](https://github.com/LedgerHQ/ledger-live/commit/f1d8aac1c7c0bc0be9beb1508c1a9ef3cf7affae), [`a896fca`](https://github.com/LedgerHQ/ledger-live/commit/a896fca1974a46f10e915d1212e0947e2d808ad5), [`0e98a58`](https://github.com/LedgerHQ/ledger-live/commit/0e98a58c4f313f55c088be010a360c6d85ea7d43)]:
  - @shared/env@0.9.0
  - @domain/entity-currency-crypto@0.14.0
  - @shared/api-services@0.9.0
  - @domain/api-currency-token@0.6.3
  - @domain/entity-currency@0.4.5
  - @domain/entity-currency-token@0.5.4

## 0.5.3-next.0

### Patch Changes

- Updated dependencies [[`5adf8f3`](https://github.com/LedgerHQ/ledger-live/commit/5adf8f3b844e21895aa17f96a620a2dfa6b679ad), [`f1d8aac`](https://github.com/LedgerHQ/ledger-live/commit/f1d8aac1c7c0bc0be9beb1508c1a9ef3cf7affae), [`a896fca`](https://github.com/LedgerHQ/ledger-live/commit/a896fca1974a46f10e915d1212e0947e2d808ad5), [`0e98a58`](https://github.com/LedgerHQ/ledger-live/commit/0e98a58c4f313f55c088be010a360c6d85ea7d43)]:
  - @shared/env@0.9.0-next.0
  - @domain/entity-currency-crypto@0.14.0-next.0
  - @shared/api-services@0.9.0-next.0
  - @domain/api-currency-token@0.6.3-next.0
  - @domain/entity-currency@0.4.5-next.0
  - @domain/entity-currency-token@0.5.4-next.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
