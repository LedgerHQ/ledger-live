#!/usr/bin/env bash
# Measurement branch only (beads lp-00h). Builds the e2e JS bundle twice, without and with
# RSDOCTOR=1, and prints wall time, pod memory peak, bundle hash and sizes for each.
# Calls the bundle script directly so the Nx cache cannot replay it; deps come from build:llm:deps.
# Run from apps/ledger-live-mobile with PLATFORM (ios|android) and DETOX set.
set -euo pipefail

: "${PLATFORM:?PLATFORM must be ios or android}"
REPORT=../../rsdoctor/mobile/rsdoctor-data.json

# cgroup v2 first, v1 as a fallback. memory.peak cannot be reset between variants, so sample current usage.
read_memory() {
  cat /sys/fs/cgroup/memory.current 2>/dev/null || cat /sys/fs/cgroup/memory/memory.usage_in_bytes
}

echo "| variant | wall_s | pod_peak_gib | bundle_sha | bundle_kb | report_kb |" | tee -a "$GITHUB_STEP_SUMMARY"
echo "|---|---|---|---|---|---|" | tee -a "$GITHUB_STEP_SUMMARY"

for VARIANT in base rsdoctor; do
  case "$VARIANT" in
    base) RSDOCTOR_VALUE=0 ;;
    rsdoctor) RSDOCTOR_VALUE=1 ;;
  esac
  rm -rf ../../rsdoctor/mobile main.jsbundle
  echo "pod memory before $VARIANT: $(read_memory) bytes"

  (while :; do read_memory || true; sleep 1; done) > "/tmp/mem.$VARIANT" &
  SAMPLER=$!
  START=$SECONDS
  RSDOCTOR=$RSDOCTOR_VALUE pnpm "bundle:$PLATFORM" --dev false --minify false
  WALL=$((SECONDS - START))
  kill "$SAMPLER" 2>/dev/null || true

  PEAK=$(sort -n "/tmp/mem.$VARIANT" | tail -1 | awk '{printf "%.1f", $1 / 2^30}')
  SHA=$(sha256sum main.jsbundle | cut -c1-12)
  BUNDLE_KB=$(du -k main.jsbundle | cut -f1)
  REPORT_KB=$(du -k "$REPORT" 2>/dev/null | cut -f1 || true)
  echo "| $PLATFORM $VARIANT | $WALL | $PEAK | $SHA | $BUNDLE_KB | ${REPORT_KB:-none} |" | tee -a "$GITHUB_STEP_SUMMARY"
done
