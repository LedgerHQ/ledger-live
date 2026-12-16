# @features/platform-device-os-update

## 0.5.0-next.0

### Minor Changes

- [#26512](https://github.com/LedgerHQ/ledger-live/pull/26512) [`0a6b7c3`](https://github.com/LedgerHQ/ledger-live/commit/0a6b7c3d6daa6e600f12bbb3d6a3bc5b488ac8e4) Thanks [@benruseau](https://github.com/benruseau)! - Warn about the apps that will be removed by an OS update before it starts

## 0.4.0

### Minor Changes

- [#25211](https://github.com/LedgerHQ/ledger-live/pull/25211) [`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2) Thanks [@benruseau](https://github.com/benruseau)! - Show the target OS version name with its provider suffix in the OS update banner and What's new

### Patch Changes

- Updated dependencies [[`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2)]:
  - @domain/entity-device-os-update@0.4.0

## 0.4.0-next.0

### Minor Changes

- [#25211](https://github.com/LedgerHQ/ledger-live/pull/25211) [`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2) Thanks [@benruseau](https://github.com/benruseau)! - Show the target OS version name with its provider suffix in the OS update banner and What's new

### Patch Changes

- Updated dependencies [[`0e667e6`](https://github.com/LedgerHQ/ledger-live/commit/0e667e61b34339dc31695190ed92141ab68259b2)]:
  - @domain/entity-device-os-update@0.4.0-next.0

## 0.3.0

### Minor Changes

- [#25233](https://github.com/LedgerHQ/ledger-live/pull/25233) [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64) Thanks [@benruseau](https://github.com/benruseau)! - Fix OS update recovery: close an open app, stop unexplained retry loops, fix the error sheet crash

- [#25104](https://github.com/LedgerHQ/ledger-live/pull/25104) [`abecf1a`](https://github.com/LedgerHQ/ledger-live/commit/abecf1a8fa14910523e425b3be642a291445a1e3) Thanks [@benruseau](https://github.com/benruseau)! - Show the "Update on your computer" sheet instead of hiding the OS update when its transport is not supported (LIVE-41614)

### Patch Changes

- Updated dependencies [[`21ae1aa`](https://github.com/LedgerHQ/ledger-live/commit/21ae1aac42f7243a7c6461265838f6f7753faf3c), [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64)]:
  - @domain/entity-device-os-update@0.3.0
  - @features/platform-device-kit@0.3.0

## 0.3.0-next.0

### Minor Changes

- [#25233](https://github.com/LedgerHQ/ledger-live/pull/25233) [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64) Thanks [@benruseau](https://github.com/benruseau)! - Fix OS update recovery: close an open app, stop unexplained retry loops, fix the error sheet crash

- [#25104](https://github.com/LedgerHQ/ledger-live/pull/25104) [`abecf1a`](https://github.com/LedgerHQ/ledger-live/commit/abecf1a8fa14910523e425b3be642a291445a1e3) Thanks [@benruseau](https://github.com/benruseau)! - Show the "Update on your computer" sheet instead of hiding the OS update when its transport is not supported (LIVE-41614)

### Patch Changes

- Updated dependencies [[`21ae1aa`](https://github.com/LedgerHQ/ledger-live/commit/21ae1aac42f7243a7c6461265838f6f7753faf3c), [`985a2b0`](https://github.com/LedgerHQ/ledger-live/commit/985a2b00fe07437e1f33e702f37820a8d5a2fc64)]:
  - @domain/entity-device-os-update@0.3.0-next.0
  - @features/platform-device-kit@0.3.0-next.0

## 0.2.0

### Minor Changes

- [#24748](https://github.com/LedgerHQ/ledger-live/pull/24748) [`5972f37`](https://github.com/LedgerHQ/ledger-live/commit/5972f37a38d6ff98616418d3b8591d64317f21db) Thanks [@benruseau](https://github.com/benruseau)! - Add `@features/platform-device-os-update`, the OS update engine: it resolves the OS updates of a device and runs them through the orchestrator state machines, with a headless React binding.

### Patch Changes

- Updated dependencies [[`06a0fa7`](https://github.com/LedgerHQ/ledger-live/commit/06a0fa71248a6ef3ad1d7b419ff58cf472493c31), [`10fb629`](https://github.com/LedgerHQ/ledger-live/commit/10fb62977042ac845ae0970d0d06597eb248c3e8)]:
  - @domain/entity-device-os-update@0.2.0
  - @features/platform-device-kit@0.2.0

## 0.2.0-next.0

### Minor Changes

- [#24748](https://github.com/LedgerHQ/ledger-live/pull/24748) [`5972f37`](https://github.com/LedgerHQ/ledger-live/commit/5972f37a38d6ff98616418d3b8591d64317f21db) Thanks [@benruseau](https://github.com/benruseau)! - Add `@features/platform-device-os-update`, the OS update engine: it resolves the OS updates of a device and runs them through the orchestrator state machines, with a headless React binding.

### Patch Changes

- Updated dependencies [[`06a0fa7`](https://github.com/LedgerHQ/ledger-live/commit/06a0fa71248a6ef3ad1d7b419ff58cf472493c31), [`10fb629`](https://github.com/LedgerHQ/ledger-live/commit/10fb62977042ac845ae0970d0d06597eb248c3e8)]:
  - @domain/entity-device-os-update@0.2.0-next.0
  - @features/platform-device-kit@0.2.0-next.0
