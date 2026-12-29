---
"live-mobile": minor
"ledger-live-desktop": minor
"@features/flow-pay-card-auth": minor
"@shared/linking": minor
---

chore(rn-upgrade): bump react native to 0.88.2 and expo to sdk 58 (LIVE-41849)

Bump react-native 0.86.3 to 0.88.2, Expo SDK 57 to 58.1.5 and React 19.2.3 to 19.3.0, with every expo-\* module on the SDK 58 version. Re-key the react-native patch on 0.88.2, drop the expo and expo-modules-core SDK 57 patches, and map the react-native `setup-env` export in the mobile Jest config.
