# @features/platform-wallet-sync

## 0.2.1-next.0

### Patch Changes

- Updated dependencies [[`f4265ce`](https://github.com/LedgerHQ/ledger-live/commit/f4265ce36bb20db7de25208a4445973119d7cafb), [`6c81d38`](https://github.com/LedgerHQ/ledger-live/commit/6c81d387f0d2feec907eded727997a4cba8c81cd)]:
  - @features/platform-key-ring@0.3.0-next.0

## 0.2.0

### Minor Changes

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26343](https://github.com/LedgerHQ/ledger-live/pull/26343) [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the key ring trust package, and the watcher and rotation re-encryption on key ring streams, not used by any app yet. `liveSlug` is no longer exported by `@features/platform-wallet-sync/legacy`: the main entry and the new `./slug` entry export it

### Patch Changes

- Updated dependencies [[`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268)]:
  - @shared/cloud-sync@0.5.0
  - @features/platform-key-ring@0.2.0

## 0.2.0-next.0

### Minor Changes

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26343](https://github.com/LedgerHQ/ledger-live/pull/26343) [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the key ring trust package, and the watcher and rotation re-encryption on key ring streams, not used by any app yet. `liveSlug` is no longer exported by `@features/platform-wallet-sync/legacy`: the main entry and the new `./slug` entry export it

### Patch Changes

- Updated dependencies [[`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268)]:
  - @shared/cloud-sync@0.5.0-next.0
  - @features/platform-key-ring@0.2.0-next.0

## 0.1.4

### Patch Changes

- Updated dependencies [[`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b)]:
  - @shared/cloud-sync@0.4.0

## 0.1.4-next.0

### Patch Changes

- Updated dependencies [[`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b)]:
  - @shared/cloud-sync@0.4.0-next.0

## 0.1.3

### Patch Changes

- Updated dependencies [[`a8c34d0`](https://github.com/LedgerHQ/ledger-live/commit/a8c34d0d9469b4e11339edfbef53445e58194fd8)]:
  - @shared/cloud-sync-module@0.4.0
  - @shared/cloud-sync@0.3.0

## 0.1.3-next.0

### Patch Changes

- Updated dependencies [[`a8c34d0`](https://github.com/LedgerHQ/ledger-live/commit/a8c34d0d9469b4e11339edfbef53445e58194fd8)]:
  - @shared/cloud-sync-module@0.4.0-next.0
  - @shared/cloud-sync@0.3.0-next.0

## 0.1.2

### Patch Changes

- Updated dependencies [[`9e0c703`](https://github.com/LedgerHQ/ledger-live/commit/9e0c703631379409b5a9bee047832e9ac147a249)]:
  - @shared/cloud-sync-module@0.3.0
  - @shared/cloud-sync@0.2.0

## 0.1.2-next.0

### Patch Changes

- Updated dependencies [[`9e0c703`](https://github.com/LedgerHQ/ledger-live/commit/9e0c703631379409b5a9bee047832e9ac147a249)]:
  - @shared/cloud-sync-module@0.3.0-next.0
  - @shared/cloud-sync@0.2.0-next.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`c4a8141`](https://github.com/LedgerHQ/ledger-live/commit/c4a8141369e63e875fb5bfc9aef3f53362150338), [`43bf6d8`](https://github.com/LedgerHQ/ledger-live/commit/43bf6d8f6600f70b7c2a85615660e7e150e798bf)]:
  - @shared/cloud-sync@0.1.0
  - @shared/cloud-sync-module@0.2.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies [[`c4a8141`](https://github.com/LedgerHQ/ledger-live/commit/c4a8141369e63e875fb5bfc9aef3f53362150338), [`43bf6d8`](https://github.com/LedgerHQ/ledger-live/commit/43bf6d8f6600f70b7c2a85615660e7e150e798bf)]:
  - @shared/cloud-sync@0.1.0-next.0
  - @shared/cloud-sync-module@0.2.0-next.0

## 0.1.0

### Minor Changes

- [#20346](https://github.com/LedgerHQ/ledger-live/pull/20346) [`6c2808d`](https://github.com/LedgerHQ/ledger-live/commit/6c2808d7bbd94ad68f5ee89432da1c620db8ca70) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(ddd): add @features/platform-wallet-sync package — platform-level orchestration for WalletSync: watch loop, incremental update handlers, trustchain lifecycle

### Patch Changes

- Updated dependencies [[`bf20a35`](https://github.com/LedgerHQ/ledger-live/commit/bf20a3538b12b1e38a3f049add2c1a84f4e3a129)]:
  - @shared/cloud-sync-module@0.1.0

## 0.1.0-next.0

### Minor Changes

- [#20346](https://github.com/LedgerHQ/ledger-live/pull/20346) [`6c2808d`](https://github.com/LedgerHQ/ledger-live/commit/6c2808d7bbd94ad68f5ee89432da1c620db8ca70) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(ddd): add @features/platform-wallet-sync package — platform-level orchestration for WalletSync: watch loop, incremental update handlers, trustchain lifecycle

### Patch Changes

- Updated dependencies [[`bf20a35`](https://github.com/LedgerHQ/ledger-live/commit/bf20a3538b12b1e38a3f049add2c1a84f4e3a129)]:
  - @shared/cloud-sync-module@0.1.0-next.0
