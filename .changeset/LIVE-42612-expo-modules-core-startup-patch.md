---
"live-mobile": minor
---

perf(rn-upgrade): patch expo-modules-core to skip ios lookups (LIVE-42612)

Patch expo-modules-core 57.0.24 with an SDK 57 backport of the expo/expo#51042 fix (upstream: expo/expo#51456 and #51455, in 58.0.19), so module definitions skip most Swift protocol conformance lookups at launch. This removes the iOS startup cost that came with the Expo SDK 57 bump (CI simulator cold start: 265 ms faster than before the bump). Remove with expo-modules-core 58.0.19 or newer (LIVE-42613).
