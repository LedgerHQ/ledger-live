---
name: mobile-compatibility-change
description: Prompt the user to tell customer support when Ledger Wallet Mobile stops supporting some phones or OS versions. Read when changing or reviewing minSdkVersion, the iOS deployment target, supported CPU architectures, required hardware features or iOS device families in apps/ledger-live-mobile, and before opening a PR that does.
---

# Mobile compatibility change

Customer support must hear about users who can no longer install or update the app. This is manual until [LIVE-44969](https://ledgerhq.atlassian.net/browse/LIVE-44969) automates it; delete this skill then.

## What counts

Paths are relative to `apps/ledger-live-mobile/`. A change counts when it **excludes devices that are supported today**.

| Platform | Setting | File |
| --- | --- | --- |
| Android | `minSdkVersion` raised | `android/build.gradle` |
| Android | ABI removed from `reactNativeArchitectures` | `android/gradle.properties` |
| Android | `uses-feature` becomes required: added without `required="false"`, or changed to `true` | `android/app/src/main/AndroidManifest.xml` |
| iOS | deployment target raised | `ios/Podfile`, `ios/ledgerlivemobile.xcodeproj/project.pbxproj` |
| iOS | `UIRequiredDeviceCapabilities` entry added | `ios/ledgerlivemobile/Info.plist` |
| iOS | device removed from `TARGETED_DEVICE_FAMILY` | `ios/ledgerlivemobile.xcodeproj/project.pbxproj` |

`compileSdkVersion` and `targetSdkVersion` do not count on their own.

## What to do

1. Confirm the old and new values from the diff against the PR base.
2. Tell the user, in your reply, that customer support needs to be notified in [this Slack channel](https://ledger.enterprise.slack.com/archives/C5TENNMKJ).
3. Give them this draft to paste. **Do not post it yourself.**

```text
Ledger Wallet Mobile compatibility change
Platform: <Android | iOS>
Change: <old> → <new>, in OS versions users know (e.g. Android 7.1, not API 25)
Who is affected: <devices or OS versions that lose support>
PR: <link>
Expected release: <version and date, or "not known yet">
```

4. Remind them to check whether the public help pages listing supported OS versions need an update.

Ask for the expected release if you don't know it; the version in `package.json` is not necessarily the next one. A merge to `develop` does not reach users until that release is in the stores, so the message must not read as if support has already ended.
