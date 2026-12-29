# ConnectNewDeviceStateMachine

`ConnectNewDeviceStateMachine` drives the DMK-based connection to a device the
user has not connected before. It discovers devices, lets the user select one,
connects to it, and reports the result. Unlike `ConnectDeviceStateMachine`, it
does no known-device matching and does not reuse an existing session.

## State Diagram

```mermaid
stateDiagram-v2
  [*] --> Discovering

  state Discovering {
    state autoConnectChoice <<choice>>
    [*] --> autoConnectChoice
    autoConnectChoice --> WaitingForFirstDevice: autoConnect
    autoConnectChoice --> ListingDevices: no autoConnect
    WaitingForFirstDevice --> WaitingForFirstDevice: DevicesDiscovered, no available device
    WaitingForFirstDevice --> ListingDevices: DevicesDiscovered, two or more available devices
    ListingDevices --> ListingDevices: DevicesDiscovered
  }

  Discovering --> Discovering: device not found delay elapsed
  Discovering --> Connecting: UserTapsDevice
  WaitingForFirstDevice --> Connecting: DevicesDiscovered, one available device
  Discovering --> DiscoveryError: DiscoveryError

  DiscoveryError --> Discovering: Ignore, skipping failed transport
  DiscoveryError --> Discovering: Close in embedded mode, same as ignore
  DiscoveryError --> RetryDiscovery: Retry, when retry is available
  DiscoveryError --> Terminated: Close in standalone mode

  RetryDiscovery --> Discovering: retry succeeds
  RetryDiscovery --> Discovering: Ignore, skipping failed transport
  RetryDiscovery --> Discovering: Close in embedded mode, same as ignore
  RetryDiscovery --> DiscoveryError: retry returns or throws an error
  RetryDiscovery --> Terminated: Close in standalone mode, dropping the retry

  Connecting --> Connected: DMK connect succeeds
  Connecting --> Done: DMK connect succeeds, with a zero success delay
  Connecting --> ConnectionError: DMK connect fails

  ConnectionError --> Connecting: Retry, with the same device
  ConnectionError --> ListingDevices: Ignore, to select another device
  ConnectionError --> ListingDevices: Close, same as ignore

  Connected --> Done: success delay elapsed

  Done --> [*]
  Terminated --> [*]
```

## Notes

- The discovery service is the source of truth for the discovery state: the
  machine reads `isRunning` and `ignoredTransportIds` from it.
- `Discovering` starts the discovery service, if it is not running, with the
  transports that its last start ignored, and emits the device list.
  `scanningTransports` is the discovery service `transportIds` without its
  `ignoredTransportIds`.
- The device list keeps the order in which the devices were first discovered,
  so that a device does not move under the user's finger. When discovery no
  longer reports a device, the device stays at its position with
  `isAvailable: false` and has no `onSelect` callback. When discovery reports
  it again, it becomes available again at the same position. The injected
  `getDiscoveredDeviceKey` tells which discovered device is the same device
  from one discovery update to the next. Each listed device has this `key`,
  so that the UI can use it as the row key.
- The injected `filterListedDevices`, when given, selects the listed devices
  that `Discovering` emits. The machine keeps the hidden devices in its list,
  so that a hidden device keeps its position when it shows again.
- Each entry into `Discovering` clears the device list, the selection and
  the errors, sets `showDeviceNotFound` to `false` and starts the device not
  found delay (`DEFAULT_DEVICE_NOT_FOUND_DELAY`, 5 s). When the delay elapses,
  `Discovering` is emitted again with `showDeviceNotFound: true`. Leaving
  `Discovering` cancels the delay.
- On each entry into `Discovering`, a choice goes to `WaitingForFirstDevice`
  with `autoConnect: true`, and to `ListingDevices` otherwise. `autoConnect`
  defaults to `false`. In the code, the choice is the transient
  `ChoosingSelectionMode` state.
- `WaitingForFirstDevice` waits for the first discovery result that has an
  available device, after `filterListedDevices`. With exactly one, the machine
  selects it and goes to `Connecting` without emitting it in `Discovering`.
  With more, it emits the list and goes to `ListingDevices`, where the user
  selects. Both sub-states emit the same `Discovering` UI state.
- Ignoring or closing a connection error goes straight to `ListingDevices`: the
  user selects the device, because auto-connect would only retry the failed
  device.
- Discovery errors stop discovery. `retry` is only set when the error has a
  resolution that is not `"none"`. Ignoring a discovery error starts discovery
  again without the transports that the discovery service ignored and without
  the error `transportId`. A successful retry starts discovery again. A failed retry emits
  the returned error, or an unknown discovery error if the retry throws.
- The discovery error state has a `close` action for when the user closes its
  sheet. In standalone mode, it moves to `Terminated`, also while a retry runs:
  the retry result is then dropped. In embedded mode, it does the same as ignore.
- `Connecting` stops discovery. If the selected device already has an open DMK
  session (same id and transport), the machine uses that session. Otherwise, it
  connects the selected discovered device with `connectSession`: without
  `multiSession`, it starts the disconnection of the other devices' sessions
  without waiting for it and keeps the DMK session refresher off. With it, the
  other sessions stay open and the new one is polled every
  `multiSession.pollingInterval` ms.
- A connection failure is mapped with `mapConnectionError` (for example BLE
  pairing refused, or pairing removed on the device) and emitted with `retry`
  and `ignore`. Retry connects again to the same device. Ignore goes back to
  `Discovering`, with the ignored transports kept, so that the user can select
  another device. Its `close` action does the same as ignore.
- Only the error states handle `close`. A late `close` from a sheet that closes
  after a retry or an ignore does nothing.
- `Connected` is the visible success state. After the success delay
  (`DEFAULT_SUCCESS_DELAY`, 1.5 s), the machine moves to `Done`. `Connected`
  and `Done` carry the connected device, so that the UI can show its transport.
- `Done` emits the `Done` UI state and calls `onConnected` one time with the
  DMK session, the connected device and the legacy compatibility fields.
- `Terminated` emits the `Terminated` UI state and calls `onClose` one time.
- `stop()` stops discovery and the timers, and calls neither `onConnected` nor
  `onClose`. A session that opens after `stop()`, or that waits for the success
  delay, stays open: the next connection uses it if it selects the same device,
  or starts its disconnection otherwise.
- When an action fails, the machine stops discovery and sends the error to
  `observer.error`. The use
  case then emits the unknown error. A failure of this cleanup is logged, and
  the error is still sent.
- Both delays can be injected with `deviceNotFoundDelay` and `successDelay`.
  With a `successDelay` of zero or less, a connection goes straight from
  `Connecting` to `Done`, and `Connected` is never emitted.

## Embedded mode

![Standalone and embedded mode](./standalone-and-embedded-mode.svg)

The diagram is an export of the "Standalone and embedded mode" section of the
[connectNewDevice page in Lucid](https://lucid.app/lucidchart/2536447a-30cc-48ca-8607-643edd84d1f4/edit?page=n02LR2vHe3XN).

With `embedded: true`, a parent machine gives its discovery service, already
scanning, and ends the flow itself. The default, `embedded: false`, is the
standalone mode that the notes above describe. In embedded mode:

- `Discovering` does not start the discovery service again while it runs.
- Closing a discovery error does the same as ignore. The machine never goes to
  `Terminated` and never calls `onClose`: only the parent ends the flow.
- `Connecting` stops discovery, as in standalone mode. The parent starts it
  again.
- `stop()` does not stop the discovery service. As in standalone mode, a
  session that is still opening or that waits for the success delay stays open,
  and the parent lists it as a connected device.
- When an action fails, the machine sends the error to `observer.error`, and
  stops neither the discovery service nor the session.
- A parent shows the `EmbeddedConnectNewDeviceUIState` states: all the UI
  states without `Done`, `Terminated` and `UnknownError`.
