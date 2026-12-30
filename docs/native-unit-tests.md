# Native unit tests (Kotlin and Swift)

The native modules shipped by `shared/` packages have unit tests: JVM tests for Kotlin and SwiftPM tests for Swift.
[`shared/native-performance`](../shared/native-performance) is the reference package.

## Run them

From the package folder, or with `pnpm nx run <package>:<target>` from the root:

| Target | Runs | Needs |
| --- | --- | --- |
| `pnpm test:android` | JUnit tests through the mobile app's Gradle project, and a JaCoCo report in `android/build/reports/coverage/test/debug/` | JDK 17+, the Android SDK, and `pnpm i` (Gradle autolinking reads `node_modules`) |
| `pnpm test:ios` | `swift test` with coverage and a coverage summary. CI sets `SONAR_SWIFT_COVERAGE` to also write SonarCloud's generic report | Xcode 16+. The script picks `/Applications/Xcode.app` when the Command Line Tools are selected, because they don't ship Swift Testing |

In an IDE, open `apps/ledger-live-mobile/android` in Android Studio, or the package's `Package.swift` in Xcode, and run the tests from the editor.

Neither target is part of `test`, so JS-only work needs no JDK or Xcode.

## Add Kotlin tests

- Put them in `android/src/test/java/`. [`native-unit-tests.gradle`](../apps/ledger-live-mobile/android/native-unit-tests.gradle) gives every `shared/` module JUnit 4, MockK and Truth, plus JaCoCo coverage. The module's `build.gradle` doesn't change.
- Keep logic in plain Kotlin and inject what reads the system, such as `LaunchClock` in native-performance.
- Stub Android statics with `mockkStatic` (see `AppStartupModuleTest`).
- `Arguments.createMap()` loads a native library the JVM can't load: stub it with `mockkStatic(Arguments::class)` returning `JavaOnlyMap()`.
- Test logic, not views: Robolectric isn't set up, so code that needs a real `Context`, `View` or resources stays in a thin, untested adapter.

## Add Swift tests

- Move the logic out of the React Native module into plain Swift in `ios/Core/`: Foundation only, no React or UIKit, because the tests run on macOS. The podspec's `ios/**` glob already compiles it into the pod, so the React Native module becomes a thin adapter.
- Add a `Package.swift` at the package root whose target path is `ios/Core`, with Swift Testing tests in `Tests/<Name>Tests/`. Both stay outside `ios/`, so the podspec and `Podfile.lock` don't change.
- A new file in `ios/Core/` reaches an existing local Pods project only after `pnpm mobile pod`, because CocoaPods lists the files of a development pod at install time.

## CI

[`test-mobile-native-reusable.yml`](../.github/workflows/test-mobile-native-reusable.yml) runs on pull requests that change native code:

- `determine-affected` (`nx-affected-reusable.yml`) selects each package for the platform whose files changed. A change that reaches the package through a dependency, such as a react-native bump, or a change to this tooling selects both platforms.
- Kotlin runs on a Linux runner and Swift on a Mac.
- Their coverage reaches SonarCloud through the `scan-sonar` job.
- Glue such as `*Package.kt`, `MainActivity.kt` and `AppDelegate.swift` is left out of the coverage gate in `sonar-project.properties`.
