# @devtools/cloud-sync

## 0.5.1-next.0

### Patch Changes

- Updated dependencies []:
  - @features/platform-wallet-sync@0.2.1-next.0

## 0.5.0

### Minor Changes

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

### Patch Changes

- Updated dependencies [[`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268)]:
  - @shared/cloud-sync@0.5.0
  - @features/platform-wallet-sync@0.2.0

## 0.5.0-next.0

### Minor Changes

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

### Patch Changes

- Updated dependencies [[`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16), [`97ff0dd`](https://github.com/LedgerHQ/ledger-live/commit/97ff0dd3cd5c6464b1b158dce238ae54e810e268)]:
  - @shared/cloud-sync@0.5.0-next.0
  - @features/platform-wallet-sync@0.2.0-next.0

## 0.4.1

### Patch Changes

- Updated dependencies [[`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b)]:
  - @shared/cloud-sync@0.4.0

## 0.4.1-next.0

### Patch Changes

- Updated dependencies [[`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b)]:
  - @shared/cloud-sync@0.4.0-next.0

## 0.4.0

### Minor Changes

- [#24320](https://github.com/LedgerHQ/ledger-live/pull/24320) [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the native devtools with Lumen and the desktop: tiles for the categories, kind and owner tags, one icon per tool, Lumen inputs, one horizontal gutter

- [#24300](https://github.com/LedgerHQ/ledger-live/pull/24300) [`43d4d30`](https://github.com/LedgerHQ/ledger-live/commit/43d4d308546a4013f2e230a42235015377eaa694) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Build the web env, cloud sync and trustchain devtools on Lumen: inputs, buttons, banners and tags replace the raw elements, and the env table uses the Lumen data table

## 0.4.0-next.0

### Minor Changes

- [#24320](https://github.com/LedgerHQ/ledger-live/pull/24320) [`d02425e`](https://github.com/LedgerHQ/ledger-live/commit/d02425e29efe55595b51556e598fde0f9c34574f) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Align the native devtools with Lumen and the desktop: tiles for the categories, kind and owner tags, one icon per tool, Lumen inputs, one horizontal gutter

- [#24300](https://github.com/LedgerHQ/ledger-live/pull/24300) [`43d4d30`](https://github.com/LedgerHQ/ledger-live/commit/43d4d308546a4013f2e230a42235015377eaa694) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Build the web env, cloud sync and trustchain devtools on Lumen: inputs, buttons, banners and tags replace the raw elements, and the env table uses the Lumen data table

## 0.3.0

### Minor Changes

- [#23888](https://github.com/LedgerHQ/ledger-live/pull/23888) [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065) Thanks [@zel-kass](https://github.com/zel-kass)! - Bump Lumen to lumen-design-core 0.1.34, lumen-ui-react 0.1.67, lumen-ui-rnative 0.1.70, lumen-utils-shared 0.1.18 and lumen-lint-plugin 0.1.1. `cn` now comes from `@ledgerhq/lumen-design-core/cn` (the local helpers re-export it), the `Apex` icon is renamed `NanoGen5`, the removed `BellNotification` and `ShieldCheckNotification` icons are replaced by the plain icon inside a red `DotIndicator`, `FormattedValue` is imported from `@ledgerhq/lumen-ui-react` instead of `@ledgerhq/lumen-utils-shared`, Tailwind font classes that produce no CSS under the Lumen preset are dropped, and the `clsx`, `tailwind-merge`, `@radix-ui/react-switch` and `@radix-ui/react-checkbox` declarations Lumen no longer needs are removed.

### Patch Changes

- Updated dependencies []:
  - @shared/cloud-sync@0.3.0

## 0.3.0-next.0

### Minor Changes

- [#23888](https://github.com/LedgerHQ/ledger-live/pull/23888) [`7ce8446`](https://github.com/LedgerHQ/ledger-live/commit/7ce8446db105f07bf142ab3bba9627875178f065) Thanks [@zel-kass](https://github.com/zel-kass)! - Bump Lumen to lumen-design-core 0.1.34, lumen-ui-react 0.1.67, lumen-ui-rnative 0.1.70, lumen-utils-shared 0.1.18 and lumen-lint-plugin 0.1.1. `cn` now comes from `@ledgerhq/lumen-design-core/cn` (the local helpers re-export it), the `Apex` icon is renamed `NanoGen5`, the removed `BellNotification` and `ShieldCheckNotification` icons are replaced by the plain icon inside a red `DotIndicator`, `FormattedValue` is imported from `@ledgerhq/lumen-ui-react` instead of `@ledgerhq/lumen-utils-shared`, Tailwind font classes that produce no CSS under the Lumen preset are dropped, and the `clsx`, `tailwind-merge`, `@radix-ui/react-switch` and `@radix-ui/react-checkbox` declarations Lumen no longer needs are removed.

### Patch Changes

- Updated dependencies []:
  - @shared/cloud-sync@0.3.0

## 0.2.0

### Minor Changes

- [#22306](https://github.com/LedgerHQ/ledger-live/pull/22306) [`845ac4a`](https://github.com/LedgerHQ/ledger-live/commit/845ac4a101b405b6c93333e335115ef1105ef824) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Restore translucent status backgrounds with the Lumen `-transparent` tokens after status colors became solid.

- [#22145](https://github.com/LedgerHQ/ledger-live/pull/22145) [`6844ca4`](https://github.com/LedgerHQ/ledger-live/commit/6844ca4e220c98ff99dd5d259dab339223624847) Thanks [@ysitbon](https://github.com/ysitbon)! - Put every devtools package under knip and remove the dead code it found

  Dual-platform packages run knip once per platform through `createDualPlatformKnipConfig`, so a
  suffix-less `./Tool` specifier resolves to the right twin instead of orphaning both. Removed: the
  unreachable `Expand` component, the `metadata` and web-only `hooks` barrels, and the named exports
  that duplicated a default export. `@devtools/protocols` now enumerates its two subpath exports
  instead of a `./*` wildcard.

## 0.2.0-next.0

### Minor Changes

- [#22306](https://github.com/LedgerHQ/ledger-live/pull/22306) [`845ac4a`](https://github.com/LedgerHQ/ledger-live/commit/845ac4a101b405b6c93333e335115ef1105ef824) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Restore translucent status backgrounds with the Lumen `-transparent` tokens after status colors became solid.

- [#22145](https://github.com/LedgerHQ/ledger-live/pull/22145) [`6844ca4`](https://github.com/LedgerHQ/ledger-live/commit/6844ca4e220c98ff99dd5d259dab339223624847) Thanks [@ysitbon](https://github.com/ysitbon)! - Put every devtools package under knip and remove the dead code it found

  Dual-platform packages run knip once per platform through `createDualPlatformKnipConfig`, so a
  suffix-less `./Tool` specifier resolves to the right twin instead of orphaning both. Removed: the
  unreachable `Expand` component, the `metadata` and web-only `hooks` barrels, and the named exports
  that duplicated a default export. `@devtools/protocols` now enumerates its two subpath exports
  instead of a `./*` wildcard.

## 0.1.1

### Patch Changes

- Updated dependencies [[`a8c34d0`](https://github.com/LedgerHQ/ledger-live/commit/a8c34d0d9469b4e11339edfbef53445e58194fd8)]:
  - @shared/cloud-sync@0.3.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies [[`a8c34d0`](https://github.com/LedgerHQ/ledger-live/commit/a8c34d0d9469b4e11339edfbef53445e58194fd8)]:
  - @shared/cloud-sync@0.3.0-next.0
