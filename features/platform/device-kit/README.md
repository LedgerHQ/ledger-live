# @features/platform-device-kit

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

The Device Management Kit (DMK) integration shared by the device features.

## Exports

- `createActiveDeviceStore`: follows the DMK sessions of the connected devices and which one is
  active. A new session becomes active only when no device is active yet or when the active device
  comes back on it; switching to another device takes `setActive`, which the host calls after a
  connection the user completed. When the active session closes, its device stays active and the
  store keeps when it disconnected. It also keeps, per session, the
  lock state from the DMK session state (fresh only when the session refresher is on) and, with
  `batteryPollingInterval`, the last battery read of the models that report it. It never sends a
  command while `canSendCommand` says a legacy job holds the session, nor while `setPaused(true)`,
  which also pauses the session refreshers. It never connects or disconnects a device. Create one
  per DMK instance, at the app root. `ActiveDeviceState` and its pure transitions are exported for
  tests.
- `getDeviceVerdict`: the one verdict a device status shows. The highest wins: Dropped (the active
  device is gone while another one stays connected) or Not connected, then Locked, Update needed,
  Battery low (under 15 %), then Ready. An unknown fact never raises one.
- `createDeviceActionStateMachine`: runs a DMK device action as an xstate actor, and outputs an
  `Either`: `Right(output)` once completed, `Left(error)` on a device action error.
- `DeviceActionStoppedError`: the `Left` of a device action that was stopped before
  its output. An actor failure becomes an `UnknownDAError` whose `cause` keeps the original value.
- `findLastConnectedDevice`: the most recent DMK session opened over USB (`wired`) or BLE, if any.
- `isDeviceLockedError`, `isDeviceDisconnectedError`, `isRefusedByUserError`: tell what a DMK error
  means, whether it comes tagged, as a status word, or nested in `error`, `originalError`, `cause`
  or `err` (cycles included). `isDeviceDisconnectedError` also matches transport disconnections
  (`DisconnectError`, `WebHidSendReportError`).
