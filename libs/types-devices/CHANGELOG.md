# @ledgerhq/types-devices

## 7.2.0

### Minor Changes

- [#23846](https://github.com/LedgerHQ/ledger-live/pull/23846) [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359) Thanks [@gre-ledger](https://github.com/gre-ledger)! - fix: ship lib and lib-es in the npm tarballs again, which pnpm 11 dropped

## 7.2.0-next.0

### Minor Changes

- [#23846](https://github.com/LedgerHQ/ledger-live/pull/23846) [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359) Thanks [@gre-ledger](https://github.com/gre-ledger)! - fix: ship lib and lib-es in the npm tarballs again, which pnpm 11 dropped

## 7.1.0

### Minor Changes

- [#22343](https://github.com/LedgerHQ/ledger-live/pull/22343) [`387619d`](https://github.com/LedgerHQ/ledger-live/commit/387619d7be17b3d7cd86031430769c6bb6638a68) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the `documentation` doc-gen CLI: remove the `doc` script and `documentation` devDependency, and the related `micromark` patch in `.pnpmfile.cjs`

## 7.1.0-next.0

### Minor Changes

- [#22343](https://github.com/LedgerHQ/ledger-live/pull/22343) [`387619d`](https://github.com/LedgerHQ/ledger-live/commit/387619d7be17b3d7cd86031430769c6bb6638a68) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the `documentation` doc-gen CLI: remove the `doc` script and `documentation` devDependency, and the related `micromark` patch in `.pnpmfile.cjs`

## 7.0.0

### Major Changes

- [#20746](https://github.com/LedgerHQ/ledger-live/pull/20746) [`a7b0bae`](https://github.com/LedgerHQ/ledger-live/commit/a7b0baeaa4e7b2fb180e7ab28ce92a6287b46a68) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove redundant device and transport exports.

  | Removed exports                                            | Migration guidelines                                                                                                                                                |
  | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `Transport`, `Observer`, `DescriptorEvent`, `Subscription` | For LedgerJS usage, import the corresponding types from `@ledgerhq/hw-transport`. Note that LedgerJS is deprecated; migrate to Device Management Kit when possible. |
  | `BluetoothInfos`                                           | Import `BluetoothInfos` from `@ledgerhq/devices`, where it remains available. No migration is required when using Device Management Kit.                            |
  | `DevicesWithTouchScreen`                                   | No replacement is planned yet.                                                                                                                                      |
  | `ChargingModes`, `BatteryStatusFlags`                      | No replacement is planned yet. Battery-related operations are supported by Device Management Kit.                                                                   |

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
