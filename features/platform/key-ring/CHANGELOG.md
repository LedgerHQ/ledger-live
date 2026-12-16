# @features/platform-key-ring

## 0.3.0-next.0

### Minor Changes

- [#26640](https://github.com/LedgerHQ/ledger-live/pull/26640) [`f4265ce`](https://github.com/LedgerHQ/ledger-live/commit/f4265ce36bb20db7de25208a4445973119d7cafb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/domain-service` 1.10.2, `@ledgerhq/evm-tools` 2.1.2, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.1, `@ledgerhq/ledger-key-ring-protocol` 1.4.0), `axios` to 1.22.0 and `@noble/curves` to 2.5.0.

- [#26493](https://github.com/LedgerHQ/ledger-live/pull/26493) [`6c81d38`](https://github.com/LedgerHQ/ledger-live/commit/6c81d387f0d2feec907eded727997a4cba8c81cd) Thanks [@ysitbon](https://github.com/ysitbon)! - Add a key ring form to the Ledger Sync intents devtool, read the debug key tree through typed readers, and reduce the key ring slice actions in the web tools DevTools mirror

### Patch Changes

- Updated dependencies [[`6c81d38`](https://github.com/LedgerHQ/ledger-live/commit/6c81d387f0d2feec907eded727997a4cba8c81cd)]:
  - @domain/entity-key-ring@0.3.0-next.0

## 0.2.0

### Minor Changes

- [#26343](https://github.com/LedgerHQ/ledger-live/pull/26343) [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the key ring trust package, and the watcher and rotation re-encryption on key ring streams, not used by any app yet. `liveSlug` is no longer exported by `@features/platform-wallet-sync/legacy`: the main entry and the new `./slug` entry export it

### Patch Changes

- Updated dependencies [[`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`240efb7`](https://github.com/LedgerHQ/ledger-live/commit/240efb7523fc88769d7c4e0a5a4a6478e040f65a)]:
  - @features/platform-device-intent@5.7.0
  - @shared/cloud-sync@0.5.0
  - @domain/entity-key-ring@0.2.0

## 0.2.0-next.0

### Minor Changes

- [#26343](https://github.com/LedgerHQ/ledger-live/pull/26343) [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the key ring trust package, and the watcher and rotation re-encryption on key ring streams, not used by any app yet. `liveSlug` is no longer exported by `@features/platform-wallet-sync/legacy`: the main entry and the new `./slug` entry export it

### Patch Changes

- Updated dependencies [[`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`240efb7`](https://github.com/LedgerHQ/ledger-live/commit/240efb7523fc88769d7c4e0a5a4a6478e040f65a)]:
  - @features/platform-device-intent@5.7.0-next.0
  - @shared/cloud-sync@0.5.0-next.0
  - @domain/entity-key-ring@0.2.0-next.0
