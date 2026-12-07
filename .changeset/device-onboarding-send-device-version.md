---
"live-mobile": minor
"ledger-live-desktop": minor
"@features/flow-device-onboarding": minor
"@features/platform-device-onboarding-analytics": minor
---

Send what the machine knows of the connected device (firmware version, setup step, firmware check, recovery state) with the `onboarding_started` event. The app-wide property for the last saved device is now `lastKnownDeviceVersion`, so the two no longer overwrite each other.
