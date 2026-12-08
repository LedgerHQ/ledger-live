# live-dmk-shared

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Platform-agnostic shared logic for the Ledger Device Management Kit (DMK) integration in Ledger Live. Contains device discovery interfaces, device-action orchestration, transport abstractions, and cross-platform services used by both the desktop and mobile DMK adapters.

## What it does

- Defines the `DeviceDiscoveryService` interface and a `DefaultDeviceDiscoveryService` implementation
- Provides device-action orchestration types and helpers for executing operations on a connected device
- Abstracts transport-level concepts shared across platforms
- Implements cross-platform services:
  - `LedgerLiveLogger` — logging adapter bridging DMK events to Ledger Live's log system
  - `LiveBlindSigningReporter` — reports blind-signing events for analytics/safety
  - `UserHashService` — hashed user identifier for DMK telemetry
- `DeviceIntentTrackingProvider` / `useDeviceIntentTracking` — shared context contract for
  platform-specific Device Intent Executor tracking
- `DeviceIntentExecutorHeaderContext` / `OverrideDeviceIntentExecutorHeader` — shared
  header-override contract for platform-specific Device Intent Executor chrome
- Centralises DMK configuration

## Entry points

- `@ledgerhq/live-dmk-shared` — everything that does not need React. It must not import `react`
  or any `.tsx` file, so that non-React consumers (CLIs, coin testers) can read it from source.
- `@ledgerhq/live-dmk-shared/react` — the React contexts, components and hooks:
  `DeviceIntentTrackingProvider`, `useDeviceIntentTracking`,
  `OverrideDeviceIntentExecutorHeader`, `DeviceIntentExecutorHeaderContext` and
  `useDeviceIntentExecutorHeaderOverrideRequests`. Their types (`SourceFlow`,
  `DeviceIntentTrackingProperties`, `DeviceIntentTrackingContextValue`,
  `DeviceIntentExecutorHeaderContextValue`) stay exported from the root.

## Key exports / concepts

- `deviceConnectivity/` — code shared by the device connection flows:
  - `DeviceDiscoveryService` / `DefaultDeviceDiscoveryService` — discovery service both platforms extend
  - `Device`, `DeviceDiscoveryStartArgs`, `DeviceConnectionResult` — discovery and connection data types
  - `ConnectivityUIStateTypes` and the discovery, connection and unknown error UI states
- `connectDevice/` — the connect device state machine and use case:
  - `targetSessionId` (use case input) — binds the connection to one DMK session: no discovery and no disconnection of other devices; a missing session emits `UnknownError` with a `TargetSessionNotFoundError`, and a session whose model is outside `acceptedDeviceModelIds` emits it with a `TargetSessionModelNotAcceptedError`; both complete the observable
  - `ConnectDeviceUIState` / `ConnectDeviceUIStateTypes` — its UI states, including the shared error states
  - `MatchedDevice`, `KnownDevice` (alias of `Device`) — data types for known devices
- `connectNewDevice/` — the state machine and use case that connect a device the user has not connected before:
  - `DefaultConnectNewDeviceStateMachine` — discovers devices, connects to the selected one, and owns the device not found and success delays
  - `connectNewDeviceUseCase` — exposes the state machine as an `Observable` of UI states, started on subscribe and stopped on unsubscribe
  - `ConnectNewDeviceUIState` / `ConnectNewDeviceUIStateTypes` — its UI states, including the shared error states
  - `SelectableDevice` — a device of the `Discovering` list. Its `key` stays the same while the list shows it: use it as the row key. Check `isAvailable` before you call `onSelect`: an available device has `isAvailable: true` and an `onSelect` callback. A device that discovery no longer reports has `isAvailable: false` and no `onSelect`.
  - `ConnectNewDeviceGetDiscoveredDeviceKey` — type of the `getDiscoveredDeviceKey` input. It returns the same key for the same device in every discovery update, so that the device list keeps its order.
  - `ConnectNewDeviceFilterListedDevices` — type of the optional `filterListedDevices` input. It selects the `ListedDevice`s that `Discovering` shows. A hidden device keeps its position in the list.
  - `embedded` — optional input, `false` by default. `true` is the embedded mode, for a parent state machine that runs the flow with its own discovery service, already scanning, and ends it itself (see the [spec](src/connectNewDevice/ConnectNewDeviceStateMachine.spec.md#embedded-mode)).
  - `EmbeddedConnectNewDeviceUIState` — the UI states that a parent shows in embedded mode: all the states without `Done`, `Terminated` and `UnknownError`.
- `connectKnownOrNewDevice/` — the device list of My Wallet. It lists the known, connected and discovered devices, connects, disconnects and removes a device, and embeds `connectNewDevice` in embedded mode to add a new device (see the [spec](src/connectKnownOrNewDevice/ConnectKnownOrNewDeviceStateMachine.spec.md)):
  - `connectKnownOrNewDeviceUseCase` — returns `uiStates`, an `Observable` of UI states, with `pause` and `resume`. Each subscription starts a new state machine, stopped on unsubscribe.
  - `ConnectKnownOrNewDeviceUIState` / `ConnectKnownOrNewDeviceUIStateTypes` — its UI states, including the shared error states
  - `DeviceListItem` / `SelectableDeviceListItem` / `DeviceListItemStatuses` — the rows of the list, with their status and connectivity
- `LedgerLiveLogger`, `LiveBlindSigningReporter`, `UserHashService` — shared services
- `transport/` — shared transport interface definitions

## Diagrams

The Lucid document [LW device discovery and connectivity with DMK](https://lucid.app/lucidchart/2536447a-30cc-48ca-8607-643edd84d1f4/edit) has the architecture, the state machines and the screenshots of `connectDevice` and `connectNewDevice`, and the design of the My Wallet device list. The `*.spec.md` file next to each state machine is the source of its rules.

## Usage context

Consumed by `libs/live-dmk-desktop` and `libs/live-dmk-mobile`. Not used directly by the apps.
