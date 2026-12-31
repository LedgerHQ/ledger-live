# E2E Tests - Mobile

## Introduction

This folder contains the end-to-end tests for the **Ledger Wallet Mobile** app.

## Migration from Detox

[`MIGRATION.md`](MIGRATION.md) shows how far each Detox spec has come. Refresh it with the `/e2e-mobile-detox-wdio-review` skill, never by hand. The words it uses are in the skill's [glossary](../../.agents/skills/e2e-mobile-detox-wdio-review/GLOSSARY.md).

## Running tests

Build the desired app:

```bash
# ANDROID
$ pnpm nx run live-mobile:e2e:build:android

# iOS
$ pnpm nx run live-mobile:e2e:build:ios
```

Execute tests using the Nx targets:

| Mode | Command |
| --- | --- |
| Staging | `pnpm nx run lwm-e2e-tests:run:ios-staging` / `:run:android-staging` |
| Debug | `pnpm nx run lwm-e2e-tests:run:ios-debug` / `:run:android-debug` |
| Prerelease (production) | `pnpm nx run lwm-e2e-tests:run:ios-prerelease` / `:run:android-prerelease` |

The env files are the single source of truth for profile values.

```bash
# Target a spec:
$ pnpm nx run lwm-e2e-tests:run:android-staging -- --spec specs/my-android-spec.spec.ts
```

## Running tests in parallel

WDIO handles parallel worker delegation out of the box.

To run tests in parallel set the desired amount of workers with `E2E_WDIO_INSTANCES`.

For example, to run specs with 3 emulators in parallel follow these steps:

1. Boot all 3 emulators (Android) / simulators (iOS)
2. Set the env var in your terminal: `export E2E_WDIO_INSTANCES=3`
3. Launch the tests for the relevant platform, eg `pnpm nx run lwm-e2e-tests:run:android-staging`

## Running app under test in debug mode

Running the app in debug mode allows us to see bridge logs, inspect the UI, etc.

Use the `*-debug` configuration, which sets `E2E_DEBUG_APP=true` alongside the staging environment variables:

```bash
$ pnpm nx run lwm-e2e-tests:run:android-debug -- --spec specs/swapETH_ETH_USDT.spec.ts
```

## Running wdio in debug mode

Running wdio in debug mode allows you to set breakpoints and inspect the runtime at any point.

Use the `--inspect-wdio` flag to enable debugging, for example:

```bash
$ pnpm nx run lwm-e2e-tests:run:android-staging -- --inspect-wdio --spec specs/my-spec.spec.ts
```

You can also activate interactive debugging with the `driver.debug()` command at any point in your test scripts. The interactive debugger will pause the test and allow you to interact with the wdio API, inspect elements, and execute commands in real-time. You can read more about it in the [WebdriverIO debugging docs](https://webdriver.io/docs/debugging.html).

## Pointing to a specific platform version

It is possible to point to a custom Android or iOS platform version.

Just set the `E2E_WDIO_ANDROID_VERSION` or `E2E_WDIO_IOS_VERSION` env var.

## Feature flags

Set `E2E_MOBILE_FEATURE_FLAGS` to a preset from [`utils/featureFlags.ts`](utils/featureFlags.ts), such as `account-detail`, and `E2E_FEATURE_FLAGS_JSON` to override single flags. On CI, use the workflow's `feature_flags` and `feature_flags_json` inputs. The order the layers apply in is in the [E2E conventions](../docs/e2e-conventions.md#feature-flags).

```bash
E2E_MOBILE_FEATURE_FLAGS=account-detail pnpm nx run lwm-e2e-tests:run:android-staging -- --spec specs/my-spec.spec.ts
```

## Failure videos and device logs

A failing test gets a screen recording and the device logs (logcat on Android, the simulator syslog on iOS) attached to its Allure result.

- **Video:** recorded on the last retry only, so on CI it covers the retried attempt. Local runs have no retries and record nothing unless you set `E2E_FORCE_VIDEO=true`, which records every attempt.
- **Device logs:** always captured locally. On CI they're captured only when `E2E_DEVICE_LOGS=true`, which the WDIO workflow sets when it builds the AI artifact (`generate_ai_artifacts`).
- **AI artifact:** with `generate_ai_artifacts`, the workflow runs the [`build-wdio-ai-artifact`](../../tools/actions/composites/build-wdio-ai-artifact/action.yml) composite on the raw Allure results and uploads `{ios,android}-ai-analysis`: the latest attempt of every test and, for a test that never passed, its failed attempts with their hook containers and their text attachments under `attachments/`.

```bash
E2E_FORCE_VIDEO=true pnpm nx run lwm-e2e-tests:run:android-staging -- --spec specs/my-spec.spec.ts
```

## Unit tests

The WDIO services and helpers in `services/` and `utils/` have unit tests next to them, written with
`node:test` as in `libs/live-e2e-shared`. They need no device and run in the lint CI job.

```bash
pnpm nx run lwm-e2e-tests:test
```

Keep them out of `specs/`, where `*.test.ts` files are spec helpers, not unit tests.

## Documentation

For more information on specific topics refer to the following files in the `docs` folder:

- [`architectural-overview.md`](docs/architectural-overview.md) for parallel worker, Appium, and host-bridge architecture.
- [`context-handling.md`](docs/context-handling.md) for context switching and webview handling.
- [`troubleshooting.md`](docs/troubleshooting.md) for common errors and their fixes.
- [`stall-watchdog.md`](docs/stall-watchdog.md) for how a frozen worker is killed, retried and reported.
- [`e2e-mobile-conventions.md`](docs/e2e-mobile-conventions.md) for the rules every spec MUST follow, such as declaring what it broadcasts from.
