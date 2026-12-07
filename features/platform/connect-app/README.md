# @features/platform-connect-app

> [!NOTE]
> **Status: UNSTABLE** — Under active development; the API may change.

Prepares a connected Ledger device for a Device Intent: opens the requested app with the DMK Connect
App device action and reports the device context.

## Exports

- `createConnectAppDeviceInitializer({ runEnsureAppReady, onState })`: the device initializer of the
  Device Intent Executor (`@features/platform-device-intent`). Its job runs the injected
  `runEnsureAppReady` on the connected session, emits the `EnsureAppReadyState`s, and reports the
  extracted device context with `onResult` once the app is ready. A disconnection error makes the
  job fail with that error; every other failure is an `EnsureAppReadyState`. `onState` receives
  every state, for example to track failures.
- `ConnectAppDeviceAction` and `EnsureAppReadyDeviceAction`: the DMK device actions that open the
  app, with their input, output and error types.
- `EnsureAppReadyState` and its state type enums, `isRetryableState`, and the state mapping
  helpers (`buildExtractedContext`, `mapConnectAppDAPendingStatus`, `mapConnectAppDAErrorStatus`).
- `LedgerDeviceModelId`: the Ledger Wallet ids of the device models the DMK supports, used by the
  states.

The apps inject `runEnsureAppReady` because the use case that builds the device action input lives
in `@ledgerhq/live-common`, which packages under `features/` cannot import.
