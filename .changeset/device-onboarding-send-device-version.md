---
"live-mobile": minor
"ledger-live-desktop": minor
"@shared/analytics": minor
"@features/flow-device-onboarding": minor
"@features/platform-device-onboarding-analytics": minor
---

An event's own props now win over the app-wide extra props, except `platform`. Onboarding events send the connected device's `deviceVersion` and `modelId`, so the last saved device no longer replaces them. Also send more device data with the onboarding events: the connected device props on `onboarding_started`, the firmware offer on the OS update pages, a reason on the checks error page, `exit_reason` on `onboarding_aborted` (now also sent for an unseeded device), and a new `onboarding_legacy_fallback` event.
