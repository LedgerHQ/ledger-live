# @features/platform-wallet-sync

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

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
