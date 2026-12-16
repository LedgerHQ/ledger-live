#!/usr/bin/env bash
# Boots Android emulators in parallel for mobile E2E CI (one per serial in EMULATOR_SERIALS).
#
# Required environment:
#   AVD_NAME — base AVD name; also starts "${AVD_NAME}_2", "${AVD_NAME}_3", ... (see duplicate-avd step).
#
# Optional environment:
#   AVD_OPTIONS       — extra emulator flags (word-split like the workflow; may be empty)
#   EMULATOR_COUNT    — number of emulators to boot when EMULATOR_SERIALS is unset (default: 3)
#   EMULATOR_SERIALS  — space-separated adb serials, one port per AVD in order
#                       (default: emulator-5554, emulator-5556, ... for EMULATOR_COUNT)
#   EMULATOR_CORE_DUMPS — non-empty to keep qemu core dumps (emulator diagnostics)
#
# Requires: ANDROID_HOME, adb on PATH, prlimit

set -uo pipefail

log() {
  echo "[$(date +%H:%M:%S)] $*"
}

ts() {
  local tag=$1
  while IFS= read -r line; do
    echo "[$(date +%H:%M:%S)] [$tag] $line"
  done
}

wait_boot_completed() {
  local serial=$1
  adb -s "$serial" wait-for-device shell "while [ \"\$(getprop sys.boot_completed)\" != 1 ]; do sleep 1; done"
}

disable_ui_animations() {
  local serial=$1
  adb -s "$serial" shell settings put global window_animation_scale 0
  adb -s "$serial" shell settings put global transition_animation_scale 0
  adb -s "$serial" shell settings put global animator_duration_scale 0
}

# The emulated Wi-Fi delays every packet the guest receives by 100–300 ms; cellular does not.
use_cellular_network() {
  local serial=$1 dump net
  adb -s "$serial" shell svc wifi disable
  for _ in $(seq 30); do
    dump=$(adb -s "$serial" shell dumpsys connectivity)
    net=$(sed -n 's/.*Active default network: \([0-9]*\).*/\1/p' <<<"$dump")
    if [[ -n "$net" && "$(grep -F "NetworkAgentInfo{network{$net}" <<<"$dump")" == *"Transports: CELLULAR"* ]]; then
      log "📶 $serial is on cellular"
      return 0
    fi
    sleep 2
  done
  log "⚠️ $serial is not on cellular after 60 s"
}

: "${AVD_NAME:?AVD_NAME is required}"
: "${ANDROID_HOME:?ANDROID_HOME is required}"

# QAA-1509: a crashed qemu otherwise stays attached for up to a minute while it pipes a ~1 GB core
# to systemd-coredump. The kernel skips piped core dumps when RLIMIT_CORE is exactly 1 byte.
if [[ -n "${EMULATOR_CORE_DUMPS:-}" ]]; then
  log "🧯 Emulator core dumps on"
elif prlimit --pid $$ --core=1; then
  log "🧯 Emulator core dumps off"
else
  log "⚠️ Could not disable emulator core dumps"
fi

if [[ -n "${EMULATOR_SERIALS:-}" ]]; then
  IFS=' ' read -r -a SERIALS <<<"$EMULATOR_SERIALS"
else
  emulator_count="${EMULATOR_COUNT:-3}"
  if [[ ! "$emulator_count" =~ ^[1-9][0-9]*$ ]]; then
    log "ERROR: EMULATOR_COUNT must be a positive integer, got: $emulator_count"
    exit 1
  fi
  SERIALS=()
  for ((i = 0; i < emulator_count; i++)); do
    SERIALS+=("emulator-$((5554 + i * 2))")
  done
fi

expected_count="${#SERIALS[@]}"
if ((expected_count == 0)); then
  log "ERROR: EMULATOR_SERIALS must contain at least one serial"
  exit 1
fi
# adb only finds emulators by itself on even ports from 5554 to 5584.
for serial in "${SERIALS[@]}"; do
  port="${serial#emulator-}"
  if [[ ! "$serial" =~ ^emulator-[0-9]+$ ]] || ((port < 5554 || port > 5584 || port % 2)); then
    log "ERROR: $serial in EMULATOR_SERIALS is not emulator-<even port from 5554 to 5584>"
    exit 1
  fi
done

AVD_NAMES=("$AVD_NAME")
for ((i = 2; i <= expected_count; i++)); do
  AVD_NAMES+=("${AVD_NAME}_${i}")
done

log "🛫 Starting $expected_count emulator(s)..."
for i in "${!AVD_NAMES[@]}"; do
  # A fixed port per AVD, so a serial that fails to boot names its AVD. With -port, the emulator
  # also starts no gRPC server: started together without it, they raced to create its JWK folder
  # and one aborted ("Failed to create jwk directory").
  port="${SERIALS[$i]#emulator-}"
  # shellcheck disable=SC2086
  "$ANDROID_HOME/emulator/emulator" -avd "${AVD_NAMES[$i]}" -port "$port" ${AVD_OPTIONS:-} \
    -no-snapshot-save 2>&1 | ts "EMU$((i + 1))" &
done

log "⏳ Waiting for $expected_count emulator(s) to connect..."
while [[ "$(adb devices 2>/dev/null | grep -c emulator || true)" -lt "$expected_count" ]]; do
  sleep 2
done
log "✅ $expected_count emulator(s) connected"

log "⏳ Waiting for all emulators to finish booting..."
for serial in "${SERIALS[@]}"; do
  wait_boot_completed "$serial"
  use_cellular_network "$serial"
  log "✅ $serial booted"
done
log "✅ All $expected_count emulator(s) are fully booted"

for serial in "${SERIALS[@]}"; do
  disable_ui_animations "$serial"
done
