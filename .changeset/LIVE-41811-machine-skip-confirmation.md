---
"@features/platform-device-onboarding": minor
"@features/flow-device-onboarding": minor
"live-mobile": minor
"ledger-live-desktop": minor
---

Move the "confirm the update skip" knowledge into the onboarding machine: it sets `skipNeedsConfirmation` from the reason the update flow closed, and the unseeded funnel reads it instead of counting returns
