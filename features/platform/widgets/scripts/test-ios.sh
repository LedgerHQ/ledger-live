#!/usr/bin/env bash
# Runs the Swift package tests on an iOS simulator: IOS_SIMULATOR_ID, or the first available iPhone.
set -euo pipefail
cd "$(dirname "$0")/../ios"

simulator="${IOS_SIMULATOR_ID:-$(xcrun simctl list devices available --json | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
print(next(d["udid"] for runtime, ds in devices.items() if "iOS" in runtime for d in ds if d["name"].startswith("iPhone")))
')}"

xcodebuild test -scheme Widgets-Package -destination "id=${simulator}" -quiet
