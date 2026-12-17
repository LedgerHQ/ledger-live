# @features/platform-device-onboarding

> [!CAUTION]
> **Status: UNSTABLE** — The shared onboarding API is under active development.

Headless device onboarding shared by Ledger Wallet Desktop and Ledger Wallet Mobile. It drives a
device from the moment the app has a DMK session on it to the moment the app knows what to open
next, and contains no screens, navigation or transport of its own. Its React hooks only call what
the host provides.

Design and rationale live in the [technical plan](https://ledgerhq.atlassian.net/wiki/spaces/Engagement/pages/7354843176/1+Device+onboarding+shared+logic).

## What it does

- Reads the device and routes it: the legacy flow, the pre-seed checks, or an interrupted update
- Waits for the user once, on entry, before it touches a device it can drive
- Runs the mandatory genuine check and the firmware check, and offers an available update
- Holds an unseeded Nano's firmware update until it is seeded, when its firmware cannot update before
- Shows the on-device waiting screen to an unseeded touchscreen while the checks run
- Hands the OS update over to the app's own update flow, then re-reads the device
- Follows naming, PIN, seed creation and restore by reading the onboarding step — it never sets them
- Handles a lock, a transport loss and a quit from any state
- Reports where it got to, and leaves the session open for the app

## Mental model

The machine **decides**. The host (the app) **acts**. Only the host touches the world.

```
          world (device, live session, navigation, Redux)
                 ▲                                   ▲
                 │ reads the live session            │ runs the effects
          ┌──────┴──────────┐                 ┌──────┴────────────┐
          │      HOST       │                 │  provided action   │
          │  stampSession   │                 │  leaveOnboarding   │
          └──────┬──────────┘                 └──────▲────────────┘
                 │ { type, sessionId }               │ entry of a final state
                 ▼                                   │
 event ──► [ machine: next = f(context, event) ] ────┘
```

The machine is **pure**: the next state comes only from the current state and the event. It never
reads the live session, the store or the navigation.

Why: when the machine read the live session itself, the session could change with no event. The
same event could then give a different result, and the log could not show why.

## Driving the machine

The app opens a DMK session and starts the machine with the session id as data.

```ts
const actor = createActor(
  deviceOnboardingMachine.provide({
    actions: { leaveOnboarding: (_, { reason }) => leave(reason) },
  }),
  { input: { dmk, sessionId, deviceId, deviceModelId, offerSync } },
).start();
```

Screens show the current state and send the user's events: `CONTINUE`, `RETRY`, `SKIP`, `CLOSE`,
`QUIT`, `USER_ACCEPT`, `USER_DECLINE`. `CONTINUE` starts the flow after the first device read, and
leaves the success screen once both checks have passed. That screen stays up until the user
continues, so Ledger Sync is not opened before they can see it. A session change while it is up
runs the checks again. A firmware update shows the screen again, even when the device keeps the
same session id.

The app also sends what only it can see: `LOCKED`, `UNLOCKED` and `TRANSPORT_LOST` from
`sessionListener`, and `FIRMWARE_UPDATE_FLOW_CLOSED` when its firmware update flow returns on a
session that can still be read. `FIRMWARE_UPDATE_RECONNECT_REQUIRED` means that flow returned after
the device rebooted, or after the connection dropped: the machine waits, and the host opens the next
session.

`FIRMWARE_UPDATE_RECONNECT_REQUIRED` and `FIRMWARE_UPDATE_FLOW_CLOSED` set
`context.returningFromFirmwareUpdate`, and entering `awaitingStart` or `checks` clears it. While it is set, the waiting states between the update and the checks are not a new
screen, so a screen can keep showing the checks.

`FIRMWARE_UPDATE_FLOW_CLOSED` carries a `reason`: `userClosed` when the user left the update flow
after it opened without updating, `neverOpened` when it never opened (no update to show, or the user
went back first). Of the two, only `userClosed` sets
`context.skipNeedsConfirmation`, so the next update offer asks the user to confirm the skip. It stays
set until the update is answered (accepted, declined, skipped or found up to date), however many
locks or session changes come in between. A screen reads the flag, and keeps no counter of its own.
`FIRMWARE_UPDATE_RECONNECT_REQUIRED` takes an optional `updated`. When the user left the update flow
after the connection dropped, the host sends `updated: false`, and the machine sets
`skipNeedsConfirmation` the same way. `updated: true` or no value leaves it as it is.

### The session

`context.sessionId` is the session the machine talks to. Only 3 events change it:

| Event | When the app sends it |
|---|---|
| `SESSION_READY` | When the new session is open. It leaves `awaitingSession` and `awaitingSessionAfterFirmwareUpdate`. Watch the session after sending it on the post-update wait: a lock reported before the transition would be ignored. |
| `SESSION_CHANGED` | When the app moves to a new session in the middle of a run. |
| `FIRMWARE_UPDATE_FLOW_CLOSED` | When the firmware update returns on a session that can still be read, with the `reason` it closed. |

The app sends these events without the id. `stampSession(event, currentSessionId)` adds it,
because only the app knows the live session.

Why events: a session change is then in the log and in tests, like any other step.

Two rules for the app:

- Send `SESSION_CHANGED` **before** you watch the new session. Why: a locked device reports `LOCKED`
  as soon as it is watched, and unlock polling must start on the new session.
- After a `TRANSPORT_LOST`, open the new session, restart `sessionListener` on it, and only then send
  `SESSION_READY`. Why: a listener on the dead session cannot report the new one.

A new session starts the checks over (firmware answer, genuine failure, paused checks), because they
belong to the old session. A genuine result is kept only for the session it was made on. A firmware
update reboots onto a new session and drops that result, so the genuine check runs again.

### Hosting a run

`useDeviceOnboardingRun` keeps the run for a host: it adopts a connection, listens to the
session, reconnects after a firmware update, releases the session and drops it when the transport
goes away. It imports no transport, no navigation and no `live-dmk-*`. The host provides:

| Input | What the host gives |
|---|---|
| `connector` | `connect({ pairedDeviceId, expectedDevice })` returns a stream of `connected` (with a `DeviceOnboardingConnection`) or `failed` (a reason and an optional `retry`). The hook reuses a `retry` only when the next `connect` asks for the same target, and otherwise starts a new connection. The connector decides what to connect: the paired device, a known device, a discovery pick, a mock server. `expectedDevice` is set while the device reboots after an OS update. |
| `createPorts(connection)` | The `DeviceOnboardingPorts` for that connection |
| `leaveOnboarding(reason, context)` | The host's exit action. `isExitDeferredToHost` says when the exit is left to the host, as after an unseeded setup, and also for a seeded device's Ledger Sync offer when the host passes `defersSyncOffer` (Desktop shows that offer itself, Mobile takes it through its own exit) |
| `flags` | `offerSync`, `connectSeededDevice` and `connectUnseededDevice`: the machine input flags, read by the host from its feature flag |

The hook is generic over the host's device type, which only needs the fields of `OnboardingDevice`.
A connection to another Ledger than the last one the run accepted (another device id or model, an OS update reboot included) discards the machine and starts a new one. The same Ledger on a new session keeps it. After a lost transport the machine waits in `awaitingSession`: the host sends `SESSION_READY` once the replacement session is watched: `useResumeAfterReconnect` sends it once `sendableEvents` offers it and a session is still open.
`isRebootedDevice` says whether a connection is the same device after an OS update. Its BLE name
rule (an old "Ledger … 1A2B" matches the new "1A2B") mirrors `matchDeviceByName` in `live-dmk-mobile`,
which this package cannot import: change both together.

`useFirmwareUpdateHandover` hands the update over to the host's own update flow. The host gives it
`latestFirmware` (`pending`, `available` with the update, or `unavailable`), `hasDevice` once it
knows the device, and `openFirmwareUpdate(update, handlers)`. It calls
`handlers.onLeaveUpdateFlow({ updated })` when the user leaves the flow, and `handlers.onRefocus()`
when the screen that opened it gets the focus back. The hook sends `FIRMWARE_UPDATE_FLOW_CLOSED` (`userClosed` once the
update flow opened, `neverOpened` before that, or when `latestFirmware` is `unavailable`) or asks for
a reconnection with `onReconnectRequired({ updated })`. When the session is already gone, an unavailable update asks for the reconnection too, with no `updated` value, so the skip confirmation is not set. It keeps no count of the returns: the
machine holds `skipNeedsConfirmation`.

### The exit

Every final state runs the `leaveOnboarding` action once, with one reason. The lib does nothing in
it: the app gives it with `provide`. Why: the lib does not know the app's store or navigation, and
an action on the final state runs exactly once, so the app needs no "did it run already?" check.

The machine output also carries the session id, the device and the reason.

| Reason | Meaning |
|---|---|
| `completed` | The setup is done. A device that was already set up also ends here when the app did not pass `offerSync`. |
| `offerLedgerSync` | The device was already set up, and the app passed `offerSync`. A device that was just set up never takes this exit. |
| `legacyFallback` | The device needs the old onboarding flow. |
| `resumeFirmwareUpdate` | The device is in bootloader or OSU mode: a firmware update was interrupted. |
| `userQuit` | The user quit. |

The session stays open after the exit, so the app can keep using it.

## Key exports / concepts

- `deviceOnboardingMachine` — the flow. `machine.ts` is the graph, `internals/contextActions.ts`
  the bookkeeping
- `stampSession` — adds the live session id to the session events. The app calls it, not the machine
- `OnboardingEvent`, `DeviceOnboardingInput`, `DeviceOnboardingContext`, `DeviceOnboardingOutput` —
  the language the machine and the screens speak
- `firmwareRules.ts` — the pure decisions the transitions ask from model, firmware and seeded state:
  which devices leave for the legacy flow (`requiresLegacyFlow`) and which hold their firmware
  update until they are seeded (`updateWaitsForSeed`)
- `postSetupFirmware.ts` — how the machine and the apps read that held-back update: its states
  (`asChecksState`, `isFirmwareCheckFailed`, `isFirmwareUpdateDelegated`) and when leaving finishes
  the setup instead of quitting it (`isHeldBackUpdatePending`, `finishesSetupOnQuit`)
- `deviceReady.ts` — when the device reports its setup done, Recovery Key backup included
  (`reportsSetupDone`): the machine's rule to leave the setup, shared with the apps' analytics
- `internals/` — what only the package uses: the machine's actions, `isTouchscreen` and
  `firmwareSettled`. The barrel never re-exports it
- `useDeviceOnboardingActor` — runs the machine in React: the snapshot, `send`, the exit, and the
  start, discard and reset of a run. The run hook below builds on it
- `useDeviceOnboardingRun` — the host's run around that actor (connection, session listener,
  reconnection after an OS update), `useFirmwareUpdateHandover`, `runTypes.ts` (the connector and
  connection types: `DeviceOnboardingConnector`, `DeviceOnboardingConnection`, `OnboardingDevice`,
  `OnboardingRun`), `rebootedDevice.ts` (`isRebootedDevice`) and `exitStatus.ts`
  (`isExitDeferredToHost`)
- `host/` — what the apps and the devtool use around the machine: the session events
  (`stampSession`), the deprecated flat context, the devtool payloads, the event log and the next
  states
- `actors/` — the only code that talks to the device: `readDeviceState`, `genuineCheck`,
  `firmwareCheck`, `toggleEarlyCheck`, `seedPolling`, `unlockPolling`. Each gets the session id as
  input and reports through events only
- `withRetries`, `createRetryPolicy` — back the retries of the device checks, so a failure event
  means the retries are done
- `sessionListener` — maps DMK session status changes to onboarding events. The app owns the
  subscription, since it owns the session
- `ToggleEarlyCheckCommand` — the `e0 03` APDU, which DMK exposes no command for. Import DMK's own
  once it ships
- `device/` — what two actors each share, kept out of `actors/` so those read as onboarding policy
- `./testing` — a test kit (a kit with only the methods a test needs, and streams a test can push to)

## Usage context

Consumed by `apps/ledger-live-mobile`, `apps/ledger-live-desktop`, `@features/flow-device-onboarding`,
`@features/platform-device-onboarding-analytics`, `@devtools/device-onboarding`, and `@devtools/bindings`.
The apps open the session, send its events, give `leaveOnboarding` and render the screens. The package
imports neither app, nor `live-dmk-desktop`, `live-dmk-mobile`, or any legacy onboarding flow.

How each host wires it:

- **Mobile** (`LLM/features/DeviceOnboarding`): `hooks/useDeviceOnboarding.ts` calls
  `useDeviceOnboardingRun` with a connector (`utils/deviceConnector.ts`, on `connectDevice` of
  `live-dmk-mobile`), a ports factory (`utils/ports.ts`, BLE and HID transports), `useLeaveOnboarding`
  as the exit action and the `deviceOnboarding` flag.
  `hooks/useFirmwareUpdateHandoverAdapter.ts` adapts
  `useFirmwareUpdateHandover` to `useGetLatestAvailableFirmware`, the `FirmwareUpdate` screen and
  `useFocusEffect`. `DeviceOnboardingProvider` shares the session with the screens, and the funnel
  reads the machine through the helpers of this package (`asChecksState`, `isFirmwareUpdateDelegated`).
- **Desktop** (`LLD/features/DeviceOnboarding`): the QA screen and the devtool (`DevTools/DeviceOnboarding`)
  run `useDeviceOnboardingRun` with a connector (`utils/deviceConnector.ts`, on `live-dmk-desktop`) and a
  ports factory (`utils/ports.ts`). The QA screen runs it inside `DeviceOnboardingQaTool` of
  `@features/flow-settings-debug` and passes the desktop wiring as the `useRunHost` of its port.
  `hooks/useFirmwareUpdateHandoverAdapter.ts` adapts `useFirmwareUpdateHandover` to
  `useGetLatestAvailableFirmware` and the `UpdateFirmwareModal` drawer. `useDeviceOnboardingRunHost`
  (`LLD/hooks`) calls it and `useResumeAfterReconnect` for both desktop hosts.
  The end of the seeded funnel is headless for now: `useFunnelExits` returns the `onLeave` of the
  run hook (with `applyExits` off it only reports the exit) and calls `completeSeededOnboarding` once
  per run, `useOfferSync` reads the `deviceOnboarding` flag, `lldWalletSync` and the trustchain,
  and `useLedgerSyncActivation` runs the Ledger Sync add member intent on DIE without the Wallet Sync
  drawer.
  `useFunnelExits` sends `resumeFirmwareUpdate` by the `ldmkOsUpdates` flag and the device model. Off, it
  goes to `/onboarding/firmware-recovery` (`screens/FirmwareRecovery`), a route the routing guard lets
  through before onboarding completes. It reuses the Manager connection, renders the Manager
  `FirmwareUpdate` entry directly (the screen looks up the firmware itself), and goes back to the funnel
  when the update ends or is cancelled. On, a Stax, Flex or Nano Gen5 goes to the legacy sync
  onboarding, where `OsUpdateRecoveryHost` recovers a device in bootloader or OSU mode with the OS
  update flow. A Nano S Plus or Nano X has no sync onboarding and keeps the firmware recovery route,
  which mounts `OsUpdateRecoveryHost` so a bootloader Continue starts the OS update recovery and
  returns to the funnel when it is done. Neither path completes onboarding.

## Validation

```sh
pnpm nx run @features/platform-device-onboarding:typecheck
pnpm nx run @features/platform-device-onboarding:test
pnpm nx run @features/platform-device-onboarding:lint
```
