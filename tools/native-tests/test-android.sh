#!/usr/bin/env bash
# Runs the Kotlin unit tests of the given package folders (default: the current one): see docs/native-unit-tests.md
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/../.." && pwd -P)
android_project="$repo_root/apps/ledger-live-mobile/android"

tasks=()
for dir in "${@:-.}"; do
  package_name=$(node -p "require('$(cd "$dir" && pwd -P)/package.json').name")
  gradle_project=${package_name#@}
  tasks+=(":${gradle_project//\//_}:createDebugUnitTestCoverageReport")
done

"$android_project/gradlew" -p "$android_project" "${tasks[@]}"
