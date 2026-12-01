---
"live-mobile": minor
---

chore(rn-upgrade): drop unused expo dom-webview from autolinking (LIVE-42612)

Leave `@expo/dom-webview` out of Expo autolinking: the app has no `"use dom"` components, and its webviews use `react-native-webview`. The app registers one native module fewer at launch.
