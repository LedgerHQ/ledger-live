# @features/flow-device-onboarding

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The device onboarding journey of a Ledger device: the screens, sheets and pure logic of the seeded
and unseeded funnels. The state machine it reads is `@features/platform-device-onboarding`. The app
only composes it.

## Usage

The root entry holds the types, the pure logic the app calls (`toSetupStage`, `exitOutcome`,
tracking helpers) and the hooks (`useSessionReconnect`). The views are native for now:

```tsx
import { toSetupStage, useSessionReconnect } from "@features/flow-device-onboarding";
import { ReconnectSheet, SetupStepper } from "@features/flow-device-onboarding/native";
```

| Entry | Holds |
| --- | --- |
| `.` | Types, logic, hooks |
| `./native` | `ReconnectSheet`, `SetupInfo`, `SetupStepper`, `UpdateOfferSheets` |
| `./testing` | Test ids, shared with the app tests and the E2E page objects |

The views open links with `useOpenLink` from `@shared/linking`: mount a `LinkingProvider` above them.

## Layout

- `logic/`: pure functions, no React.
- `copy/`: hooks that turn i18n keys into labels.
- `hooks/`: React hooks shared by several screens.
- `components/` and `screens/<Screen>/components/`: views, MVVM.
