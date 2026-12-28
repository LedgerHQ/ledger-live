# @support/jest/features-flow

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Shared jest configuration for `features/flow/*` packages.

`createFlowJestConfig()` returns a dual-project jest config:

- **web** (`*.web.test.ts?(x)` and unsuffixed `*.test.ts?(x)`): jsdom environment, for Desktop.
- **native** (`*.native.test.ts?(x)`) — node environment, for Mobile.

Both projects transpile TS/TSX with `@swc/jest` and retry a failing test once on CI
(`@ledgerhq/test-quarantine/jest-retries`). The config reports to sonar, test quarantine and, on
CI, `github-actions`. The projects, the common mocks and the reporters come from the core shared
with `@support/jest/shared` (see [the package README](../README.md)); this preset adds the native
mocks below, the native resolver, the Lumen utils and design tokens transform allowlist, and the
web polyfills.

The Native project resolves the `react-native` conditional export for workspace `@features/*`
and `@shared/*` packages only. This keeps flow package imports platform-correct without changing each consumer's
Jest config, while third-party Node dependencies retain their default resolution.

## Lumen handling

The Lumen barrels and subpaths (`@ledgerhq/lumen-ui-react`, `@ledgerhq/lumen-ui-rnative`)
and `@ledgerhq/crypto-icons` are heavy ESM packages with large peer graphs. Instead of
transforming them and installing every peer, this package redirects them (via
`moduleNameMapper`) to a generic **Proxy passthrough stub**: every named export becomes
a component that renders its children. Native `Banner` and `Button` expose their visible
description, actions, and labels, while web tooltip primitives and `InteractiveIcon` retain their
accessible test shape. The web `Select` runs its `render` trigger and `renderItem` rows: every item is
rendered as an `option` that reports its value through `onValueChange`.

The Web `Avatar` boundary renders `fallbackText` and exposes fallback color and size through
`data-*` attributes for consumer tests. It deliberately does not reproduce Lumen's color-selection
rules.

As a result:

- Adding a new Lumen component or symbol to a screen needs **no** test-config change.
- Hook exports (`use*`) return a mutable `{ current: null }` ref stub.
- Consumers don't need to install Lumen's peer dependencies (radix, class-variance-authority, …).

Tests therefore assert on your own layout/view-model wiring, not on real Lumen internals.

The Native project also maps `react-native-svg` to host elements. The real package reads React
Native internals that the lightweight `react-native` mock does not provide; the SVG mock preserves
test IDs and accessibility props without loading that native implementation.

It maps `react-native-sortables`, which ships ESM only, to a grid that renders every item at rest
in data order, so a view that holds the Pay Card manage drawer renders with no gesture.

## Queued bottom sheet

The Native project maps `@shared/ui-queued-bottom-sheet` to the double that package ships
(`@shared/ui-queued-bottom-sheet/testing/module-mock`), resolved from the consuming package's own
dependency on it. Sheet-hosting views therefore render in tests without the queue and adapter
providers the app supplies, and with no per-test mock. See
[the package README](../../../shared/ui-queued-bottom-sheet/README.md#testing) for the double's
contract, and `jest.mock` the module in a test that needs the provider or the queue hooks.

## Web environment polyfills

`setup/web.cts`, run after the core's web setup (which mocks `window.matchMedia`), polyfills the
Encoding API (`TextEncoder` / `TextDecoder`) on the jsdom global.
jsdom doesn't implement it, unlike every runtime this code ships to (browsers, React Native,
Node), so a package reading `TextEncoder` at module-eval time — `@ledgerhq/device-contacts-kit`
does — throws `ReferenceError` the moment a web test imports it, even transitively.

The same file installs the fetch primitives (`fetch`, `Response`, `Request`, streams,
`BroadcastChannel`) from `undici`, which MSW reads on import. Without them a web test throws
`ReferenceError: Response is not defined` before a single assertion runs. The native project
needs none of this: it runs on node, which has them already.

## Usage

```js
// features/flow/<pkg>/jest.config.js
module.exports = require("@support/jest/features-flow").createFlowJestConfig();
```

Top-level options (e.g. `passWithNoTests`) go at the root of the argument:

```js
module.exports = require("@support/jest/features-flow").createFlowJestConfig({
  passWithNoTests: true,
});
```

### Per-project overrides

`webOverrides` and `nativeOverrides` follow the [override rule](../README.md#overrides):

```js
const path = require("path");
const {
  createFlowJestConfig,
  nativeModuleNameMapper,
  webSetupFilesAfterEnv,
} = require("@support/jest/features-flow");

module.exports = createFlowJestConfig({
  webOverrides: {
    setupFilesAfterEnv: [...webSetupFilesAfterEnv, path.resolve(__dirname, "jest/setup.web.js")],
  },
  nativeOverrides: {
    moduleNameMapper: {
      ...nativeModuleNameMapper,
      "^my-native-dep$": path.resolve(__dirname, "jest/mocks/my-native-dep.js"),
    },
  },
});
```

### Native-only packages

`createFlowNativeJestConfig()` returns the native project alone, for a package without web tests.
It takes the same options as `createFlowJestConfig()` except `webOverrides`, and needs neither
`jest-environment-jsdom` nor `@testing-library/jest-dom`.

```js
module.exports = require("@support/jest/features-flow").createFlowNativeJestConfig();
```

Add the dependencies:

```jsonc
// package.json
"devDependencies": {
  "@ledgerhq/test-quarantine": "workspace:*",
  "@support/jest": "workspace:*"
}
```
