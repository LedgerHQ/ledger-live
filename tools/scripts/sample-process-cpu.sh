#!/usr/bin/env bash
# Usage: sample-process-cpu.sh start <work-dir> | report <work-dir> <out-dir>
set -euo pipefail

command=${1:?start or report}
work=${2:?work dir}
log="$work/process-top.log"

case "$command" in
  start)
    mkdir -p "$work"
    LC_ALL=C nohup top -b -c -d 5 -w 512 > "$log" 2>&1 &
    echo $! > "$work/process-top.pid"
    ;;
  report)
    out=${3:?out dir}
    mkdir -p "$out"
    kill "$(cat "$work/process-top.pid")" 2>/dev/null || true
    LC_ALL=C awk -v csv="$out/process-cpu.csv" -v cores="${CPU_COUNT:-$(nproc)}" '
      function mib(value) {
        if (value ~ /g$/) return value * 1024
        if (value ~ /m$/) return value + 0
        if (value ~ /t$/) return value * 1024 * 1024
        return value / 1024
      }
      function group(line) {
        if (line ~ /qemu-system|\/emulator\/|netsimd/) return "emulators"
        if (line ~ /\.appium\/node_modules\/\.bin\/appium/) return "appium-server"
        if (line ~ /adb .*logcat/) return "adb-logcat"
        if (line ~ /(^|[ \/])adb /) return "adb-other"
        if (line ~ /@wdio|wdio\.js| wdio run /) return "wdio"
        if (line ~ /live-cli|apps\/cli|--appjson/) return "ledger-live-cli"
        return "other"
      }
      function flush(   name) {
        if (frame > 1) {
          samples++
          for (name in cpu) {
            printf "%s,%s,%.1f,%.0f\n", time, name, cpu[name], rss[name] > csv
            total[name] += cpu[name]
            if (cpu[name] > peak[name]) peak[name] = cpu[name]
            if (rss[name] > peakRss[name]) peakRss[name] = rss[name]
          }
        }
        split("", cpu)
        split("", rss)
      }
      BEGIN { print "time,group,cpu_percent,rss_mb" > csv }
      /^top - / { flush(); frame++; time = $3; next }
      $1 ~ /^[0-9]+$/ && NF >= 12 {
        name = group($0)
        cpu[name] += $9
        rss[name] += mib($6)
      }
      END {
        flush()
        if (!samples) { print "No CPU samples."; exit }
        printf "### CPU per process group (%d samples, 5 s apart, %d CPUs)\n\n", samples, cores
        print "| Group | Mean cores | Peak cores | Share of runner (mean) | Peak memory MB |"
        print "|---|---|---|---|---|"
        for (name in total)
          printf "| %s | %.2f | %.2f | %.1f%% | %.0f |\n", name, total[name] / samples / 100, peak[name] / 100, total[name] / samples / cores, peakRss[name]
      }
    ' "$log" > "$out/process-cpu-summary.md"
    gzip -c "$log" > "$out/process-top.log.gz"
    cat "$out/process-cpu-summary.md"
    ;;
  *)
    echo "Unknown command: $command" >&2
    exit 1
    ;;
esac
