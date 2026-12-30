#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: AWS_PROFILE=<profile> DEVICE_FARM_PROJECT=<project name> $0 <simulator .app> <tests.zip>" >&2
  exit 2
}

[ $# -eq 2 ] && [ -n "${AWS_PROFILE:-}" ] && [ -n "${DEVICE_FARM_PROJECT:-}" ] || usage
app="$1"
tests="$2"

script_dir="$(cd "$(dirname "$0")" && pwd)"
source "$script_dir/common.sh"
package_dir="$(cd "$script_dir/../.." && pwd)"
artifacts_dir="$package_dir/artifacts"
farm_dir="$artifacts_dir/device-farm"
test_spec="$script_dir/ios-testspec.yml"
device_name="${DEVICE_FARM_DEVICE:-Apple iPhone 16 Simulator}"
device_os="${DEVICE_FARM_OS:-26}"
run_name="ios-e2e-$(date +%Y%m%d-%H%M%S)-$$"
timeout_minutes=20
work_dir="$(mktemp -d "${TMPDIR:-/tmp}/ios-e2e.XXXXXX")"

run_requested=false
run_arn=""

download() { curl --fail --silent --show-error --output "$1" "$2"; }

run_status() { device_farm get-run --arn "$run_arn" --query run.status; }

find_run_by_name() {
  run_arn="$(device_farm list-runs --arn "$project_arn" \
    --query "runs[?name=='$run_name'].arn" 2>/dev/null | first_match)"
  [ -n "$run_arn" ]
}

is_run_stopping() {
  device_farm stop-run --arn "$run_arn" --query run.status >/dev/null 2>&1 || true
  case "$(run_status 2>/dev/null)" in
    STOPPING | COMPLETED) return 0 ;;
    *) return 1 ;;
  esac
}

stop_run() {
  if { [ -n "$run_arn" ] || wait_until 15 find_run_by_name; } && wait_until 60 is_run_stopping; then
    echo "✓ Run stopped"
    return 0
  fi
  echo "WARNING: RUN $run_name MAY STILL BE BILLED, for $timeout_minutes minutes at most. Stop it in the AWS console." >&2
  return 1
}

cleanup() {
  local code=$?
  trap - EXIT
  trap '' INT TERM HUP
  set +e
  if [ "$run_requested" = true ]; then
    stop_run || [ $code -ne 0 ] || code=1
  fi
  exit $code
}

check_prerequisites() {
  check_tools aws curl zip unzip
  [ -d "$app" ] || fail "No app at $app"
  [ -f "$tests" ] || fail "No test package at $tests"
  find_account
}

find_project_and_device() {
  find_project
  find_device IOS "$device_name" "$device_os"
}

upload_files() {
  local ipa="$work_dir/ledgerlivemobile.ipa"
  mkdir "$work_dir/Payload"
  cp -R "$app" "$work_dir/Payload/ledgerlivemobile.app"
  (cd "$work_dir" && zip -qryX "$ipa" Payload)
  app_arn="$(upload "$ipa" IOS_APP)" || fail "AWS rejected the app"
  tests_arn="$(upload "$tests" APPIUM_NODE_TEST_PACKAGE)" || fail "AWS rejected the test package"
  test_spec_arn="$(upload "$test_spec" APPIUM_NODE_TEST_SPEC)" || fail "AWS rejected the test spec"
}

run_tests() {
  local status previous="" deadline=$((SECONDS + (timeout_minutes + 15) * 60))
  run_requested=true
  run_arn="$(device_farm schedule-run --project-arn "$project_arn" --app-arn "$app_arn" \
    --name "$run_name" --configuration billingMethod=METERED \
    --device-selection-configuration "{\"filters\":[{\"attribute\":\"ARN\",\"operator\":\"IN\",\"values\":[\"$device_arn\"]}],\"maxDevices\":1}" \
    --test "type=APPIUM_NODE,testPackageArn=$tests_arn,testSpecArn=$test_spec_arn" \
    --execution-configuration "jobTimeoutMinutes=$timeout_minutes" --query run.arn | first_match)"
  [ -n "$run_arn" ] || fail "AWS did not return a run"
  while [ "$previous" != COMPLETED ]; do
    [ $SECONDS -lt $deadline ] || fail "The run did not finish in time"
    status="$(run_status)"
    [ "$status" = "$previous" ] || echo "  $(date +%T) $status"
    previous="$status"
    [ "$status" = COMPLETED ] || sleep "$poll_seconds"
  done
  run_requested=false
}

# CI artifacts of a public repository are public, and the log mask does not cover files.
hide_account() {
  local file
  while IFS= read -r file; do
    sed "s/$account/***/g" "$file" >"$work_dir/hidden"
    cp "$work_dir/hidden" "$file"
  done < <(grep -rlI "$account" "$artifacts_dir" || true)
}

download_results() {
  local artifacts type url videos=0 results
  mkdir -p "$farm_dir"
  artifacts="$(device_farm list-artifacts --arn "$run_arn" --type FILE --query 'artifacts[].[type,url]')"
  while read -r type url; do
    case "$type" in
      TESTSPEC_OUTPUT) download "$farm_dir/testspec-output.txt" "$url" ;;
      CUSTOMER_ARTIFACT) download "$work_dir/customer-artifacts.zip" "$url" ;;
      VIDEO)
        videos=$((videos + 1))
        download "$farm_dir/video-$videos.mp4" "$url"
        ;;
    esac
  done <<<"$artifacts"

  if [ -f "$work_dir/customer-artifacts.zip" ]; then
    mkdir "$work_dir/customer-artifacts"
    unzip -q "$work_dir/customer-artifacts.zip" -d "$work_dir/customer-artifacts"
    results="$(find "$work_dir/customer-artifacts" -type d -name e2e-artifacts)"
    [ -z "$results" ] || cp -R "$results/." "$artifacts_dir/"
    find "$work_dir/customer-artifacts" -type f -name appium.log -exec cp {} "$farm_dir/" \;
  fi
  hide_account
}

show_results() {
  local result minutes
  read -r result minutes <<<"$(device_farm get-run --arn "$run_arn" \
    --query 'run.[result,deviceMinutes.total]')"
  echo
  grep -aE '✓|✖|[0-9]+ (passing|failing)|Spec Files:|\] Error:' "$farm_dir/testspec-output.txt" | cut -c1-240 || true
  echo "AWS result: $result"
  print_cost "$minutes"
  [ "$result" = PASSED ] || fail "The tests did not pass"
  [ -n "$(find "$artifacts_dir/allure/results" -name '*-result.json' 2>/dev/null)" ] ||
    fail "AWS returned no test results"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

step "Check prerequisites" check_prerequisites
step "Find the project and the simulator" find_project_and_device
step "Upload the app and the tests" upload_files
step "Run the tests on $device_name" run_tests
step "Download the results" download_results
show_results
