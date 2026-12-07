---
"live-mobile": minor
"ledger-live-desktop": minor
"@features/flow-device-onboarding": minor
"@features/platform-device-onboarding-analytics": minor
---

Send the firmware version of the connected device with the `onboarding_started` event as `deviceVersion`. The app-wide property for the last saved device is now `lastKnownDeviceVersion`, so the two no longer overwrite each other.
