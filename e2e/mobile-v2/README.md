# E2E Tests - Mobile

## Introduction

This folder contains the end-to-end tests for the **Ledger Wallet Mobile** app.

## Migration from Detox

[`MIGRATION.md`](MIGRATION.md) shows how far each Detox spec has come. Refresh it with the `/e2e-mobile-detox-wdio-review` skill, never by hand. The words it uses are in the skill's [glossary](../../.agents/skills/e2e-mobile-detox-wdio-review/GLOSSARY.md).

## Running tests

Build the desired app:

```bash
# ANDROID
$ nx run live-mobile:e2e-v2:build:android

# iOS
$ nx run live-mobile:e2e-v2:build:ios
```

Build the e2e dependencies:

```bash
$ nx run ledger-live-mobile-e2e-tests-v2:build-e2e-deps
```

Execute tests:

```bash
# ANDROID
$ pnpm android

# iOS
$ pnpm ios

# Target a spec:
$ pnpm android --spec specs/my-android-spec.spec.ts
```

## Running tests in parallel

WDIO handles parallel worker delegation out of the box.

To run tests in parallel set the desired amount of workers with `E2E_WDIO_INSTANCES`.

For example, to run specs with 3 emulators in parallel follow these steps:

1. Boot all 3 emulators (Android) / simulators (iOS)
2. Set the env var in your terminal: `export E2E_WDIO_INSTANCES=3`
3. Launch the tests for the relevant patform, eg `pnpm android`

## Running app under test in debug mode

Running the app in debug mode allows us to see bridge logs, inspect the UI, etc.

1. Set the debug env var in your terminal: `export E2E_DEBUG_APP=true`
2. Launch a test for the relevant patform, eg `pnpm android --spec specs/swapETH_ETH_USDT.spec.ts`

## Running wdio in debug mode

Running wdio in debug mode allows you to set breakpoints and inspect the runtime at any point.

Use the `--inspect-wdio` flag to enable debugging, for example:

```bash
$ pnpm android --inspect-wdio --spec specs/my-spec.spec.ts
```

You can also activate interactive debugging with the `driver.debug()` command at any point in your test scripts. The interactive debugger will pause the test and allow you to interact with the wdio API, inspect elements, and execute commands in real-time. You can read more about it in the [WebdriverIO debugging docs](https://webdriver.io/docs/debugging.html).

## Pointing to a specific platform version

It is possible to point to a custom Android or iOS platform version.

Just set the relevant env var:

```bash
# ANDROID
export E2E_WDIO_ANDROID_VERSION="16.0"

# IOS
export E2E_WDIO_IOS_VERSION="26.3"
```

## Troubleshooting

Common errors and their fixes are in [docs/troubleshooting.md](docs/troubleshooting.md).
