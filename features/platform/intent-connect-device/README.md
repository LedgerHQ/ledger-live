# @features/platform-intent-connect-device

> [!CAUTION]
> **Status: UNSTABLE** — part of the Device Intent Executor (DIE) rollout; API may change.

Cross-platform [Device Intent](../device-intent/README.md) that connects a Ledger device, ensures
the requested app is open during DIE Phase 2, reports the connected device and app metadata via
`onResult`, and completes immediately.

It backs Wallet API `device.transport` and `device.select` flows across Ledger Wallet Mobile and
Ledger Wallet Desktop.

## Exports

### `@features/platform-intent-connect-device`

- `connectDeviceIntentDefinition` — cross-platform `IntentDefinition` (`label`, flags, `job`).
- `connectDeviceIntentJob` — `Job` that maps `DeviceConnectionResult` and `DeviceExtractedContext`
  into `ConnectDeviceIntentResult`, reports it via `onResult`, and completes immediately.
- `ConnectDeviceIntentResult`, `ConnectDeviceIntentJobState`, `ConnectDeviceIntentDefinition`,
  `ConnectDeviceIntentPlatformDefinition`, `ConnectDeviceIntent`.

### `@features/platform-intent-connect-device/react`

- `ConnectDeviceIntentComponent` — renderless intent component (`() => null`).
- `connectDeviceIntentPlatformDefinition` — platform definition combining
  `connectDeviceIntentDefinition` with `ConnectDeviceIntentComponent`.
- `useConnectDeviceOrchestration` — shared React orchestration hook wiring a connect request to
  `DeviceIntentExecutor` props, with `buildDeviceInitializationInput` injected by the host app.
- `useDeviceConnectQueue` — generic FIFO queue managing queued device connect requests and
  drawer dismissal lifecycle.
- `useDeviceIntentConnectEnabled` — evaluates the `llmWalletApiDeviceIntentConnect` per-manifest
  feature flag.
