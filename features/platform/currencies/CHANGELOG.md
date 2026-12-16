# @features/platform-currencies

## 0.16.1

### Patch Changes

- Updated dependencies [[`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79)]:
  - @shared/api-services@0.16.0
  - @domain/entity-currency-crypto@0.23.0
  - @features/platform-feature-flags@0.13.4
  - @domain/api-currency-token@0.9.3
  - @domain/entity-currency-token@0.6.3

## 0.16.1-next.0

### Patch Changes

- Updated dependencies [[`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe), [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79)]:
  - @shared/api-services@0.16.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @features/platform-feature-flags@0.13.4-next.0
  - @domain/api-currency-token@0.9.3-next.0
  - @domain/entity-currency-token@0.6.3-next.0

## 0.16.0

### Minor Changes

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06)]:
  - @shared/api-services@0.15.0
  - @domain/entity-currency-crypto@0.22.0
  - @domain/api-currency-token@0.9.2
  - @features/platform-feature-flags@0.13.3
  - @domain/entity-currency-token@0.6.2

## 0.16.0-next.0

### Minor Changes

- [#25739](https://github.com/LedgerHQ/ledger-live/pull/25739) [`2c591d2`](https://github.com/LedgerHQ/ledger-live/commit/2c591d296787966afdd26cd4018706d9300d9ec0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Modular Drawer and Crypto Assets List developer tools into DevTools on desktop and mobile

### Patch Changes

- Updated dependencies [[`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06)]:
  - @shared/api-services@0.15.0-next.0
  - @domain/entity-currency-crypto@0.22.0-next.0
  - @domain/api-currency-token@0.9.2-next.0
  - @features/platform-feature-flags@0.13.3-next.0
  - @domain/entity-currency-token@0.6.2-next.0

## 0.15.0

### Minor Changes

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a)]:
  - @domain/entity-currency-crypto@0.21.0
  - @shared/api-services@0.14.0
  - @features/platform-feature-flags@0.13.2
  - @domain/api-currency-token@0.9.1
  - @domain/entity-currency-token@0.6.1

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
