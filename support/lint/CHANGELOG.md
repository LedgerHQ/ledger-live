# @support/lint

## 0.4.0

### Minor Changes

- [#25652](https://github.com/LedgerHQ/ledger-live/pull/25652) [`3e6f123`](https://github.com/LedgerHQ/ledger-live/commit/3e6f1232fae1076b89219072d01d8c01eb739d36) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the `legacy-ui` oxlint plugin, exported as `@support/lint/legacy-ui`, with a waiver list of the app files that still import a legacy UI module

- [#25747](https://github.com/LedgerHQ/ledger-live/pull/25747) [`3711735`](https://github.com/LedgerHQ/ledger-live/commit/3711735b596df4e8ffe79417f352621aaa679fc0) Thanks [@ysitbon](https://github.com/ysitbon)! - Lint the Desktop `src/mvvm` folder with the Lumen web rules: logical spacing, position, border and text-align classes, and no class that Tailwind does not generate

## 0.4.0-next.0

### Minor Changes

- [#25652](https://github.com/LedgerHQ/ledger-live/pull/25652) [`3e6f123`](https://github.com/LedgerHQ/ledger-live/commit/3e6f1232fae1076b89219072d01d8c01eb739d36) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the `legacy-ui` oxlint plugin, exported as `@support/lint/legacy-ui`, with a waiver list of the app files that still import a legacy UI module

- [#25747](https://github.com/LedgerHQ/ledger-live/pull/25747) [`3711735`](https://github.com/LedgerHQ/ledger-live/commit/3711735b596df4e8ffe79417f352621aaa679fc0) Thanks [@ysitbon](https://github.com/ysitbon)! - Lint the Desktop `src/mvvm` folder with the Lumen web rules: logical spacing, position, border and text-align classes, and no class that Tailwind does not generate

## 0.3.0

### Minor Changes

- [#24879](https://github.com/LedgerHQ/ledger-live/pull/24879) [`9ee4204`](https://github.com/LedgerHQ/ledger-live/commit/9ee42047d0845284611bab3b43c8bd5fce88d049) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the platform-suffix waiver lists and their helper: `suffix-imports/no-platform-suffix` is an error in every package of the `features-flow`, `features-platform` and `shared` presets

- [#24854](https://github.com/LedgerHQ/ledger-live/pull/24854) [`2fc4fef`](https://github.com/LedgerHQ/ledger-live/commit/2fc4fef39c4ac503c90074dacac30c3476994320) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the `redux-slices/selectors-in-slice` rule, on in the domain, shared and features presets with a waiver list per preset, and export `REDUX_SLICES_PLUGIN` from `@support/lint/plugins`

## 0.3.0-next.0

### Minor Changes

- [#24879](https://github.com/LedgerHQ/ledger-live/pull/24879) [`9ee4204`](https://github.com/LedgerHQ/ledger-live/commit/9ee42047d0845284611bab3b43c8bd5fce88d049) Thanks [@ysitbon](https://github.com/ysitbon)! - Remove the platform-suffix waiver lists and their helper: `suffix-imports/no-platform-suffix` is an error in every package of the `features-flow`, `features-platform` and `shared` presets

- [#24854](https://github.com/LedgerHQ/ledger-live/pull/24854) [`2fc4fef`](https://github.com/LedgerHQ/ledger-live/commit/2fc4fef39c4ac503c90074dacac30c3476994320) Thanks [@ysitbon](https://github.com/ysitbon)! - Add the `redux-slices/selectors-in-slice` rule, on in the domain, shared and features presets with a waiver list per preset, and export `REDUX_SLICES_PLUGIN` from `@support/lint/plugins`

## 0.2.0

### Minor Changes

- [#24788](https://github.com/LedgerHQ/ledger-live/pull/24788) [`30d2193`](https://github.com/LedgerHQ/ledger-live/commit/30d219301dec785b19d60d958be2d9f36393af62) Thanks [@ysitbon](https://github.com/ysitbon)! - Export `SUFFIX_IMPORTS_PLUGIN` from `@support/lint/plugins` so configs outside the preset chain can load the platform-suffix rule

## 0.2.0-next.0

### Minor Changes

- [#24788](https://github.com/LedgerHQ/ledger-live/pull/24788) [`30d2193`](https://github.com/LedgerHQ/ledger-live/commit/30d219301dec785b19d60d958be2d9f36393af62) Thanks [@ysitbon](https://github.com/ysitbon)! - Export `SUFFIX_IMPORTS_PLUGIN` from `@support/lint/plugins` so configs outside the preset chain can load the platform-suffix rule
