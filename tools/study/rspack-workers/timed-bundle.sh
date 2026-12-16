#!/usr/bin/env bash
set -euo pipefail

platform=$1
probe="$GITHUB_WORKSPACE/tools/study/rspack-workers/probe.cjs"
out="$RUNNER_TEMP/study-$platform.jsbundle"

echo "nproc=$(nproc) cgroup=$(cat /proc/self/cgroup) cpu.max=$(cat /sys/fs/cgroup/cpu.max) memory.max=$(cat /sys/fs/cgroup/memory.max)"
node -p '`os.cpus=${os.cpus().length} availableParallelism=${os.availableParallelism()}`'
cp /sys/fs/cgroup/cpu.stat "$RUNNER_TEMP/cpu.stat.before"

cd "$GITHUB_WORKSPACE/apps/ledger-live-mobile"
start=$(date +%s)
DETOX=1 NODE_OPTIONS="--max-old-space-size=8192 --require $probe" \
  pnpm exec react-native bundle --platform "$platform" --entry-file index.js \
  --bundle-output "$out" --dev false --minify false 2>&1 | tee "$RUNNER_TEMP/study-bundle.log"
wall=$(($(date +%s) - start))

probe_line=$(grep -o '\[probe\].*"workersSpawned":[1-9].*' "$RUNNER_TEMP/study-bundle.log" | tail -1 || true)
echo "::notice::rspack_workers_study platform=$platform runner=$RUNNER_NAME loader_workers=${RSPACK_LOADER_WORKER_THREADS:-config} bundle_wall_s=$wall $probe_line"
echo "cpu.stat before/after:"
paste "$RUNNER_TEMP/cpu.stat.before" /sys/fs/cgroup/cpu.stat
echo "memory.peak=$(cat /sys/fs/cgroup/memory.peak 2>/dev/null || echo unavailable)"
echo "memory.events:"
cat /sys/fs/cgroup/memory.events 2>/dev/null || echo unavailable
sha256sum "$out"
