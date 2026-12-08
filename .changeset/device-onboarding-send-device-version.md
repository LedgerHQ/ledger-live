---
"live-mobile": minor
"@features/flow-device-onboarding": minor
"@features/platform-device-onboarding-analytics": minor
---

Send more device data with the onboarding events: the connected device props (with `onboardingDeviceVersion`) on `onboarding_started`, the firmware offer on the OS update pages, a reason on the checks error page, `exit_reason` on `onboarding_aborted` (now also sent for an unseeded device), and a new `onboarding_legacy_fallback` event.
