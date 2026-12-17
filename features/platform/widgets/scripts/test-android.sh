#!/usr/bin/env bash
# Runs the Android library's Robolectric tests through the app's Gradle project, which links the library.
set -euo pipefail
cd "$(dirname "$0")/../../../../apps/ledger-live-mobile/android"
./gradlew :features_platform-widgets:testDebugUnitTest
