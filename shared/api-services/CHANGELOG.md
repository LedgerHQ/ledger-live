# @shared/api-services

## 0.16.0

### Minor Changes

- [#25665](https://github.com/LedgerHQ/ledger-live/pull/25665) [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Add the Agent Intent BFF service and its endpoints: intents, intent counts, crafting, signing, rejecting and agent profiles

- [#26430](https://github.com/LedgerHQ/ledger-live/pull/26430) [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the CVS language mapping

## 0.16.0-next.0

### Minor Changes

- [#25665](https://github.com/LedgerHQ/ledger-live/pull/25665) [`07cd42b`](https://github.com/LedgerHQ/ledger-live/commit/07cd42b3bf9a7375e52694537110991f2b6b13fe) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Add the Agent Intent BFF service and its endpoints: intents, intent counts, crafting, signing, rejecting and agent profiles

- [#26430](https://github.com/LedgerHQ/ledger-live/pull/26430) [`b37e73c`](https://github.com/LedgerHQ/ledger-live/commit/b37e73c9aebe2a6be134b803d6b6827c43f4e00c) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Add the CVS language mapping

## 0.15.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25190](https://github.com/LedgerHQ/ledger-live/pull/25190) [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the Earn positions data layer: the `earn` service, the earn position entity with the rate of each position, and the endpoint that reads the positions of a wallet address

### Patch Changes

- Updated dependencies [[`73f5822`](https://github.com/LedgerHQ/ledger-live/commit/73f582223511882c1214e0c3996e234ae7d6bfdc)]:
  - @shared/auth@0.10.0

## 0.15.0-next.0

### Minor Changes

- [#25765](https://github.com/LedgerHQ/ledger-live/pull/25765) [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Validate DADA responses item by item, brand interest rate and aggregated asset currency ids, and move the FetchBaseQueryError helpers to @shared/api-services

- [#25190](https://github.com/LedgerHQ/ledger-live/pull/25190) [`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the Earn positions data layer: the `earn` service, the earn position entity with the rate of each position, and the endpoint that reads the positions of a wallet address

### Patch Changes

- Updated dependencies [[`73f5822`](https://github.com/LedgerHQ/ledger-live/commit/73f582223511882c1214e0c3996e234ae7d6bfdc)]:
  - @shared/auth@0.10.0-next.0

## 0.14.0

### Minor Changes

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
