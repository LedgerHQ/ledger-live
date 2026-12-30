# @devtools/cli

> [!CAUTION]
> **Status: UNSTABLE** — New package; commands may change.

Controls a running **dev build** of Ledger Wallet, desktop or mobile, from the command line: feature flags, theme and language. It connects to the app as a `tool` of the [relay](../relay/README.md), so the app needs no change and web-tools can stay open.

## Usage

From the repository root:

```sh
devtools/cli/src/main.ts apps
devtools/cli/src/main.ts flags list
devtools/cli/src/main.ts flags enable deviceOnboarding
devtools/cli/src/main.ts flags reset deviceOnboarding
devtools/cli/src/main.ts theme dark
devtools/cli/src/main.ts language fr
```

`--help` prints every command. Results go to stdout, progress and errors to stderr, and a failure exits with code 1 and prints `<CODE>: <message>`. The codes are in [`errors.ts`](./src/errors.ts).

- **Relay:** the CLI starts it in the background when none is listening, and leaves it running. That relay stops once neither the CLI nor web-tools has been connected for 30 minutes. The CLI prints the process id and the log file, which holds the Wi-Fi URL and its token.
- **First connection:** a running app retries the relay every 5 seconds at most, so the CLI waits up to 8 seconds after it starts the relay or forwards an Android port. To find every app, it waits the full 8 seconds unless `--app` is a number printed by `apps`. Otherwise a running app is already connected, and the CLI fails after 1.5 seconds without one.
- **Several apps:** pick one with `--app`, which takes an app id (`lld`, `lwm`), a platform (`ios`, `android`, `desktop`) or a number printed by `apps`.
- **Android:** the CLI runs `adb reverse` for each connected device, only without `--app` or with `lwm` or `android`: every app on the device can then reach the relay.
- **iPhone:** see [Mobile Discovery](../relay/README.md#mobile-discovery).

An override persists in the app until it is reset, like one set from the DevTools screen.

## Import boundaries

This package may import `@devtools/transport`, `@devtools/protocols` and `@devtools/relay`, per `DEVTOOLS_ALLOWED_IMPORTS`. Every other `@devtools/*` import is forbidden: see [devtools-import-boundary](../../.agents/skills/devtools-import-boundary/SKILL.md).

Node runs the sources as they are, so relative imports name the `.ts` file and the syntax must be erasable.
