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

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
