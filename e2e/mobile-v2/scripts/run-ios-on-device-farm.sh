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
package_dir="$(cd "$script_dir/.." && pwd)"
artifacts_dir="$package_dir/artifacts"
farm_dir="$artifacts_dir/device-farm"
test_spec="$script_dir/device-farm-ios/testspec.yml"
device_name="${DEVICE_FARM_DEVICE:-Apple iPhone 16 Simulator}"
device_os="${DEVICE_FARM_OS:-26}"
run_name="ios-e2e-$(date +%Y%m%d-%H%M%S)-$$"
timeout_minutes=20
poll_seconds="${DEVICE_FARM_POLL_SECONDS:-10}"
work_dir="$(mktemp -d "${TMPDIR:-/tmp}/ios-e2e.XXXXXX")"

export AWS_PAGER=""

account=""
project_arn=""
run_requested=false
run_arn=""

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

# A CI job holds the keys of its cache role in these variables, which win over AWS_PROFILE.
aws_account() {
  env -u AWS_ACCESS_KEY_ID -u AWS_SECRET_ACCESS_KEY -u AWS_SESSION_TOKEN AWS_REGION=us-west-2 aws "$@"
}

device_farm() { aws_account devicefarm "$@" --output text; }

# With text output the AWS CLI applies --query to each page, so a match can be on any line.
first_match() { awk '$1 != "" && $1 != "None" && match_ == "" { match_ = $1 } END { print match_ }'; }

download() { curl --fail --silent --show-error --output "$1" "$2"; }

run_status() { device_farm get-run --arn "$run_arn" --query run.status; }

find_run_by_name() {
  run_arn="$(device_farm list-runs --arn "$project_arn" \
    --query "runs[?name=='$run_name'].arn" 2>/dev/null | first_match)"
  [ -n "$run_arn" ]
}

stop_run() {
  local attempt
  for attempt in 1 2 3 4 5; do
    if [ -n "$run_arn" ] || find_run_by_name; then
      case "$(run_status 2>/dev/null)" in
        STOPPING | COMPLETED)
          echo "✓ Run stopped"
          return 0
          ;;
      esac
      device_farm stop-run --arn "$run_arn" --query run.status >/dev/null 2>&1
    fi
    [ "$attempt" = 5 ] || sleep 3
  done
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

upload() {
  local file="$1" type="$2" created arn url attempt
  created="$(device_farm create-upload --project-arn "$project_arn" --name "$(basename "$file")" \
    --type "$type" --content-type application/octet-stream --query 'upload.[arn,url]')"
  read -r arn url <<<"$created"
  curl --fail --silent --show-error --output /dev/null \
    --header 'Content-Type: application/octet-stream' --upload-file "$file" "$url"
  for ((attempt = 0; attempt < 100; attempt++)); do
    case "$(device_farm get-upload --arn "$arn" --query upload.status)" in
      SUCCEEDED)
        echo "$arn"
        return 0
        ;;
      FAILED)
        device_farm get-upload --arn "$arn" --query 'upload.[message,metadata]' >&2
        return 1
        ;;
    esac
    sleep 3
  done
  return 1
}

check_prerequisites() {
  local tool
  for tool in aws curl zip unzip; do
    command -v "$tool" >/dev/null || fail "$tool is not installed"
  done
  [ -d "$app" ] || fail "No app at $app"
  [ -f "$tests" ] || fail "No test package at $tests"
  account="$(aws_account sts get-caller-identity --query Account --output text 2>/dev/null)" ||
    fail "Not signed in to AWS. Run: aws sso login --profile $AWS_PROFILE"
}

find_project_and_device() {
  project_arn="$(device_farm list-projects \
    --query "projects[?name=='$DEVICE_FARM_PROJECT'].arn" | first_match)"
  [ -n "$project_arn" ] || fail "No Device Farm project named $DEVICE_FARM_PROJECT"
  device_arn="$(device_farm list-devices --filters \
    attribute=PLATFORM,operator=EQUALS,values=IOS \
    attribute=DEVICE_TYPE,operator=EQUALS,values=VIRTUAL \
    --query "devices[?name=='$device_name' && starts_with(os, '$device_os')].arn" | first_match)"
  [ -n "$device_arn" ] || fail "No $device_name with iOS $device_os"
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
  grep -aE '^ACCESS CHECK|✓|✖|[0-9]+ (passing|failing)|Spec Files:|\] Error:' "$farm_dir/testspec-output.txt" | cut -c1-240 || true
  awk -v result="$result" -v minutes="$minutes" \
    'BEGIN { printf "\nAWS result: %s, %s device minutes, about $%.2f\n", result, minutes, minutes * 0.17 }'
  [ "$result" = PASSED ] || fail "The tests did not pass"
  [ -n "$(find "$artifacts_dir/allure/results" -name '*-result.json' 2>/dev/null)" ] ||
    fail "AWS returned no test results"
}

step() {
  local name="$1" started_at=$SECONDS
  shift
  echo "→ $name"
  "$@"
  echo "  $((SECONDS - started_at))s"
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
