#!/usr/bin/env bash
# Measurement branch only (beads lp-00h, lp-chf). Builds the mobile JS bundle once per variant and
# prints wall time, CPU used and CFS throttling, pod memory peak, bundle hash and sizes for each.
# Calls the bundle script directly so the Nx cache cannot replay it; deps come from build:llm:deps.
# Run from apps/ledger-live-mobile with PLATFORM (ios|android) and DETOX set.
set -euo pipefail

: "${PLATFORM:?PLATFORM must be ios or android}"
REPORT=../../rsdoctor/mobile/rsdoctor-data.json
REPORT_COPIES="${RUNNER_TEMP:-/tmp}/rsdoctor-reports"
mkdir -p "$REPORT_COPIES"

QUOTA=$(node -p 'os.availableParallelism()')
HALF=$(( QUOTA / 2 > 0 ? QUOTA / 2 : 1 ))
echo "nproc=$(nproc) os.cpus=$(node -p 'os.cpus().length') availableParallelism=$QUOTA cpu.max=$(cat /sys/fs/cgroup/cpu.max 2>/dev/null || echo n/a)"

# name;extra env (space separated);minify flag ("" = Repack default, minified for --dev false)
VARIANTS=(
  "base;RSDOCTOR=0;--minify false"
  "base-rust-half;RSDOCTOR=0 RAYON_NUM_THREADS=$HALF TOKIO_WORKER_THREADS=$HALF;--minify false"
  "rsd;RSDOCTOR=1;--minify false"
  "rsd-noplugins;RSDOCTOR=1 RSDOCTOR_PLUGINS=0;--minify false"
  "rsd-noparse;RSDOCTOR=1 RSDOCTOR_PARSE_BUNDLE=0;--minify false"
  "rsd-nolinter;RSDOCTOR=1 RSDOCTOR_LINTER=0;--minify false"
  "rsd-lean;RSDOCTOR=1 RSDOCTOR_PLUGINS=0 RSDOCTOR_PARSE_BUNDLE=0 RSDOCTOR_LINTER=0;--minify false"
  "job-min;RSDOCTOR=1 DETOX=0;"
  "job-nomin;RSDOCTOR=1 DETOX=0;--minify false"
)

# cgroup v2 first, v1 as a fallback. memory.peak cannot be reset between variants, so sample current usage.
read_memory() {
  cat /sys/fs/cgroup/memory.current 2>/dev/null || cat /sys/fs/cgroup/memory/memory.usage_in_bytes
}
cpu_stat() {
  awk -v k="$1" '$1 == k { print $2 }' /sys/fs/cgroup/cpu.stat 2>/dev/null || echo 0
}

echo "| variant | wall_s | cores_used | throttled_periods | throttled_s | pod_peak_gib | bundle_sha | bundle_kb | report_kb |" | tee -a "$GITHUB_STEP_SUMMARY"
echo "|---|---|---|---|---|---|---|---|---|" | tee -a "$GITHUB_STEP_SUMMARY"

for SPEC in "${VARIANTS[@]}"; do
  IFS=';' read -r VARIANT EXTRA_ENV MINIFY <<< "$SPEC"
  rm -rf ../../rsdoctor/mobile main.jsbundle
  echo "::group::$PLATFORM $VARIANT ($EXTRA_ENV ${MINIFY:-minified})"

  (while :; do read_memory || true; sleep 1; done) > "/tmp/mem.$VARIANT" &
  SAMPLER=$!
  U0=$(cpu_stat usage_usec); P0=$(cpu_stat nr_periods); T0=$(cpu_stat nr_throttled); TU0=$(cpu_stat throttled_usec)
  START=$SECONDS
  # shellcheck disable=SC2086 # EXTRA_ENV and MINIFY are deliberately word-split
  env $EXTRA_ENV pnpm "bundle:$PLATFORM" --dev false $MINIFY
  WALL=$((SECONDS - START))
  U1=$(cpu_stat usage_usec); P1=$(cpu_stat nr_periods); T1=$(cpu_stat nr_throttled); TU1=$(cpu_stat throttled_usec)
  kill "$SAMPLER" 2>/dev/null || true
  echo "::endgroup::"

  CORES=$(awk -v u=$((U1 - U0)) -v w="$WALL" 'BEGIN { printf "%.1f", (w > 0 ? u / 1e6 / w : 0) }')
  THROTTLED="$((T1 - T0))/$((P1 - P0))"
  THROTTLED_S=$(awk -v t=$((TU1 - TU0)) 'BEGIN { printf "%.0f", t / 1e6 }')
  PEAK=$(sort -n "/tmp/mem.$VARIANT" | tail -1 | awk '{printf "%.1f", $1 / 2^30}')
  SHA=$(sha256sum main.jsbundle | cut -c1-12)
  BUNDLE_KB=$(du -k main.jsbundle | cut -f1)
  REPORT_KB=$(du -k "$REPORT" 2>/dev/null | cut -f1 || true)
  [ -f "$REPORT" ] && gzip -1 -c "$REPORT" > "$REPORT_COPIES/$PLATFORM-$VARIANT.json.gz"
  echo "| $PLATFORM $VARIANT | $WALL | $CORES | $THROTTLED | $THROTTLED_S | $PEAK | $SHA | $BUNDLE_KB | ${REPORT_KB:-none} |" | tee -a "$GITHUB_STEP_SUMMARY"
done
