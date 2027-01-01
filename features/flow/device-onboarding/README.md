# @features/flow-device-onboarding

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The device onboarding journey of a Ledger device: the screens, sheets and pure logic of the seeded
and unseeded funnels. The state machine it reads is `@features/platform-device-onboarding`. The app
only composes it.

## Usage

The root entry holds the types, the pure logic the app calls (`toSetupStage`, `exitOutcome`,
tracking helpers) and the hooks (`useSessionReconnect`). The views are native for now, and the web side starts with the dialog the funnel sheets share, the checks screen, the Ledger Sync offer and the Setup screen:

```tsx
import { toSetupStage, useSessionReconnect } from "@features/flow-device-onboarding";
import { ReconnectSheet, SetupStepper } from "@features/flow-device-onboarding/native";
```

| Entry | Holds |
| --- | --- |
| `.` | Types, logic, hooks, `ChecksScreen`, the genuine check screen on both platforms |
| `./native` | `ReconnectSheet`, `SetupInfo`, `SetupStepper`, `UpdateOfferSheets` |
| `./web` | `FunnelDialog`, the Lumen dialog that holds a funnel sheet: `isOpen`, `onClose`, `ariaLabel`, and `suspended` while another funnel dialog is up. `SyncOfferScreen`, the Ledger Sync screen (S9: offer, synchronizing and success phases), and its slot types. `SetupScreen` (with its info card and dialog) and `SetupStepper`, on the ViewModels they share with `./native`. `SelectDeviceGroupScreen`, the "I don't see my device" list of device groups: the app passes the groups and what Continue does. `BackCloseBar`, the back and close buttons of the desktop screens. Also `exitOutcome`, so Desktop does not load the root entry and its React Native typings |
| `./testing` | Test ids, shared with the app tests and the E2E page objects |

The views open links with `useOpenLink` from `@shared/linking`: mount a `LinkingProvider` above them.

## Layout

- `logic/`: pure functions, no React.
- `copy/`: hooks that turn i18n keys into labels.
- `hooks/`: React hooks shared by several screens.
- `components/` and `screens/<Screen>/components/`: views, MVVM.

## Checks screen

`ChecksScreen` is one screen on both platforms. `toChecksScreenProps` (root entry) turns the machine state into its props, so each app only adds what it owns: the device, the experimental settings header and how to open the settings. The Container and ViewModel are shared; `ChecksView.native.tsx` and `ChecksView.web.tsx` draw it. The error and not genuine sheets are described once, by `toErrorSheet` and `toNotGenuineSheet`, and each view only renders them: a bottom sheet on mobile, a `FunnelDialog` on desktop.

The check starts only from the idle call to action. Neither view starts it by itself.

## Setup screen

The unseeded setup screen has no button to start the check or to contact support. Closing a check error there only asks to leave, without pausing the checks, so the failed check is still there on `Continue setup`: a network error retries it, and a not genuine device shows its sheet again.

## Ledger Sync offer on the web

`SyncOfferScreen` from `./web` takes `phase`, `onActivate`, `onSkip`, `onQuit`, `onContinue`, `funnelProps` and `renderSkipLedgerSync`, the slot that renders the "Are you sure?" confirmation (Desktop mounts a Lumen dialog on `FunnelDialog`). It has no glow and no "Learn more", following the Figma. The `offer` phase shows Activate and Skip; `synchronizing` shows the loading animation and title; `success` shows the success animation with Continue. Every phase keeps the close button and has no back or help button. The host picks the phase from the activation state. Desktop mounts the screen over the funnel in two cases: after an unseeded setup (and its Recover pitch), when the install is eligible and the device is still connected, and on a seeded device when the machine reaches its `syncOffer` exit. The seeded offer's skip confirmation keeps "No, go back"; the unseeded one offers to enable sync (`isUnseeded`). It shares `useSyncOfferScreenViewModel` and its copy with native, which pass the slot in from the ports.

The quit confirmation (`QuitConfirmationModel`) takes an optional `screenTracking`, which the view sends as a `TrackScreen` while the dialog is open, and an optional `onDismiss`, so closing it with the cross, Escape or the backdrop is not a `Continue setup` click. A host that passes neither (mobile) sends nothing.
