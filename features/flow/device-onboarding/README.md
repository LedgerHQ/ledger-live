# @features/flow-device-onboarding

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The device onboarding journey of a Ledger device: the screens, sheets and pure logic of the seeded
and unseeded funnels. The state machine it reads is `@features/platform-device-onboarding`. The app
only composes it.

## Usage

The root entry holds the types, the pure logic the app calls (`toSetupStage`, `exitOutcome`,
tracking helpers) and the hooks (`useSessionReconnect`). The views are native for now, and the web side starts with the dialog the funnel sheets share and the Ledger Sync offer:

```tsx
import { toSetupStage, useSessionReconnect } from "@features/flow-device-onboarding";
import { ReconnectSheet, SetupStepper } from "@features/flow-device-onboarding/native";
```

| Entry | Holds |
| --- | --- |
| `.` | Types, logic, hooks |
| `./native` | `ReconnectSheet`, `SetupInfo`, `SetupStepper`, `UpdateOfferSheets` |
| `./web` | `FunnelDialog`, the Lumen dialog that holds a funnel sheet: `isOpen`, `onClose`, `ariaLabel`, and `suspended` while another funnel dialog is up. `SyncOfferScreen`, the Ledger Sync offer (S9, offer phase only), and its slot types. Also `exitOutcome`, so Desktop does not load the root entry and its React Native typings |
| `./testing` | Test ids, shared with the app tests and the E2E page objects |

The views open links with `useOpenLink` from `@shared/linking`: mount a `LinkingProvider` above them.

## Layout

- `logic/`: pure functions, no React.
- `copy/`: hooks that turn i18n keys into labels.
- `hooks/`: React hooks shared by several screens.
- `components/` and `screens/<Screen>/components/`: views, MVVM.

## Ledger Sync offer on the web

`SyncOfferScreen` from `./web` takes `onActivate`, `onSkip`, `onQuit`, `funnelProps` and `renderSkipLedgerSync`, the slot that renders the "Are you sure?" confirmation (Desktop mounts a Lumen dialog on `FunnelDialog`). It shows the offer only, with no glow and no "Learn more", following the Figma; the synchronizing and success phases come with the activation. It shares `useSyncOfferScreenViewModel` and its copy with native, which pass the slot in from the ports.
