# @features/flow-device-onboarding

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The device onboarding journey of a Ledger device: the screens, sheets and pure logic of the seeded
and unseeded funnels. The state machine it reads is `@features/platform-device-onboarding`. The app
only composes it.

## Usage

The root entry holds the types, the pure logic the app calls (`toSetupStage`, `exitOutcome`,
tracking helpers) and the hooks (`useSessionReconnect`). The views are native for now, and the web side starts with the dialog the funnel sheets share and the checks screen:

```tsx
import { toSetupStage, useSessionReconnect } from "@features/flow-device-onboarding";
import { ReconnectSheet, SetupStepper } from "@features/flow-device-onboarding/native";
```

| Entry | Holds |
| --- | --- |
| `.` | Types, logic, hooks, `ChecksScreen`, the genuine check screen on both platforms |
| `./native` | `ReconnectSheet`, `SetupInfo`, `SetupStepper`, `UpdateOfferSheets` |
| `./web` | `FunnelDialog`, the Lumen dialog that holds a funnel sheet: `isOpen`, `onClose`, `ariaLabel`, and `suspended` while another funnel dialog is up. Also `exitOutcome`, so Desktop does not load the root entry and its React Native typings |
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
