#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: AWS_PROFILE=<profile> DEVICE_FARM_PROJECT=<project name> $0 <staging|prerelease> <spec>..." >&2
  exit 2
}

[ $# -ge 2 ] && [ -n "${AWS_PROFILE:-}" ] && [ -n "${DEVICE_FARM_PROJECT:-}" ] || usage
mode="$1"
shift
case "$mode" in
  staging) variant=e2e ;;
  prerelease) variant=e2ePreRelease ;;
  *) usage ;;
esac

package_dir="$(cd "$(dirname "$0")/.." && pwd)"
repo_dir="$(cd "$package_dir/../.." && pwd)"
apk="$repo_dir/apps/ledger-live-mobile/android/app/build/outputs/apk/$variant/app-x86_64-$variant.apk"
device_name="${DEVICE_FARM_DEVICE:-Google Pixel 10 Emulator}"
device_os="${DEVICE_FARM_OS:-16}"
devices="${DEVICE_FARM_DEVICES:-1}"
[[ "$devices" =~ ^[1-9]$ ]] || { echo "DEVICE_FARM_DEVICES must be a number from 1 to 9" >&2; exit 2; }
session_name="e2e-$(date +%Y%m%d-%H%M%S)-$$"
log="$package_dir/artifacts/device-farm/$session_name.log"
first_adb_port=5038
poll_seconds="${DEVICE_FARM_POLL_SECONDS:-3}"

export AWS_PAGER=""
export PATH="$PATH:${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$HOME/.local/bin"

project_arn=""
session_arns=()
sessions_requested=0
sessions_requested_at=0
bridges_started=0
step_name=""
step_started_at=0
timings=""

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

# A CI job holds the keys of its cache role in these variables, which win over AWS_PROFILE.
with_device_farm_account() {
  env -u AWS_ACCESS_KEY_ID -u AWS_SECRET_ACCESS_KEY -u AWS_SESSION_TOKEN AWS_REGION=us-west-2 "$@"
}

device_farm() { with_device_farm_account aws devicefarm "$@" --output text; }

# With text output the AWS CLI applies --query to each page, so a match can be on any line.
first_match() { awk '$1 != "" && $1 != "None" && match_ == "" { match_ = $1 } END { print match_ }'; }

adb_port() { echo $((first_adb_port + $1)); }

on_device() {
  local index="$1"
  shift
  adb -P "$(adb_port "$index")" "$@"
}

bridge_dir() { echo "/tmp/device-farm-$UID/$(adb_port "$1")"; }

# Device Connect keeps one bridge per runtime directory, so each device gets its own.
device_connect() {
  local dir
  dir="$(bridge_dir "$1")"
  shift
  TMPDIR="$dir" XDG_RUNTIME_DIR="$dir" with_device_farm_account devicefarm-connect "$@"
}

finish_step() {
  [ -n "$step_name" ] || return 0
  timings+="$(printf '%5ss  %s' $((SECONDS - step_started_at)) "$step_name")"$'\n'
  step_name=""
}

step() {
  step_name="$1"
  step_started_at=$SECONDS
  shift
  echo "→ $step_name"
  "$@"
  finish_step
}

wait_until() {
  local deadline=$((SECONDS + $1))
  shift
  until "$@"; do
    [ $SECONDS -lt $deadline ] || return 1
    sleep "$poll_seconds"
  done
}

session_status() {
  device_farm get-remote-access-session --arn "$1" --query remoteAccessSession.status
}

stop_session() {
  device_farm stop-remote-access-session --arn "$1" --query remoteAccessSession.status \
    >/dev/null 2>&1 || true
  case "$(session_status "$1" 2>/dev/null)" in
    STOPPING | COMPLETED) return 0 ;;
    *) return 1 ;;
  esac
}

find_session_by_name() {
  session_arns[$1]="$(device_farm list-remote-access-sessions --arn "$project_arn" \
    --query "remoteAccessSessions[?name=='$session_name-$1'].arn" 2>/dev/null | first_match)"
  [ -n "${session_arns[$1]}" ]
}

stop_requested_session() {
  local index="$1"
  if [ -z "${session_arns[$index]:-}" ] && ! wait_until 15 find_session_by_name "$index"; then
    echo "WARNING: no session named $session_name-$index was found. Check the AWS console." >&2
    return 1
  fi
  if ! wait_until 60 stop_session "${session_arns[$index]}"; then
    echo "WARNING: SESSION $session_name-$index MAY STILL BE RUNNING AND BILLED. Stop it in the AWS console." >&2
    return 1
  fi
  echo "✓ Session $((index + 1)) stopped"
}

report_cost() {
  awk -v n="$sessions_requested" -v s=$((SECONDS - sessions_requested_at)) \
    'BEGIN { printf "Sessions: %d x %ds, about $%.2f\n", n, s, n * s / 60 * 0.17 }'
}

cleanup() {
  local code=$? index
  trap - EXIT
  trap '' INT TERM HUP
  set +e
  finish_step
  for ((index = 0; index < sessions_requested; index++)); do
    stop_requested_session "$index" || [ $code -ne 0 ] || code=1
  done
  for ((index = 0; index < bridges_started; index++)); do
    device_connect "$index" bridge stop >/dev/null 2>&1
  done
  printf '\n%s' "$timings"
  [ $sessions_requested -eq 0 ] || report_cost
  [ ! -f "$log" ] || echo "Log: $log"
  exit $code
}

is_port_open() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

check_prerequisites() {
  local tool index port
  for tool in aws adb curl devicefarm-connect node pnpm; do
    command -v "$tool" >/dev/null || fail "$tool is not installed"
  done
  [ -f "$apk" ] || fail "No APK at $apk"
  [ -n "${SEED:-}" ] || fail "SEED is not exported"
  if [ "${REMOTE_SPECULOS:-}" = true ]; then
    [ -n "${SPECULINHO_URL:-}" ] || fail "SPECULINHO_URL is not exported"
  else
    [ -n "${COINAPPS:-}" ] || fail "COINAPPS is not exported"
    docker info >/dev/null 2>&1 || fail "Docker is not running"
  fi
  for ((index = 0; index < devices; index++)); do
    port="$(adb_port "$index")"
    mkdir -p "$(bridge_dir "$index")" || fail "Could not create $(bridge_dir "$index")"
    if is_port_open "$port"; then
      fail "Port $port is busy. Stop the Device Connect bridge that uses it:" \
        "devicefarm-connect bridge stop, or TMPDIR=$(bridge_dir "$index") devicefarm-connect bridge stop"
    fi
  done
  with_device_farm_account aws sts get-caller-identity >/dev/null 2>&1 ||
    fail "Not signed in to AWS. Run: aws sso login --profile $AWS_PROFILE"
}

find_project_and_device() {
  project_arn="$(device_farm list-projects \
    --query "projects[?name=='$DEVICE_FARM_PROJECT'].arn" | first_match)"
  [ -n "$project_arn" ] || fail "No Device Farm project named $DEVICE_FARM_PROJECT"
  device_arn="$(device_farm list-devices --query "devices[?name=='$device_name'].arn" --filters \
    attribute=PLATFORM,operator=EQUALS,values=ANDROID \
    attribute=DEVICE_TYPE,operator=EQUALS,values=VIRTUAL \
    "attribute=OS_VERSION,operator=EQUALS,values=$device_os" | first_match)"
  [ -n "$device_arn" ] || fail "No virtual device named $device_name with OS $device_os"
}

is_upload_processed() {
  case "$(device_farm get-upload --arn "$app_arn" --query upload.status)" in
    SUCCEEDED) return 0 ;;
    FAILED) fail "AWS rejected the APK" ;;
    *) return 1 ;;
  esac
}

upload_app() {
  local created upload_url
  created="$(device_farm create-upload --project-arn "$project_arn" --name "$(basename "$apk")" \
    --type ANDROID_APP --content-type application/octet-stream --query 'upload.[arn,url]')"
  read -r app_arn upload_url <<<"$created"
  curl --fail --silent --show-error --output /dev/null \
    --header 'Content-Type: application/octet-stream' --upload-file "$apk" "$upload_url"
  wait_until 300 is_upload_processed || fail "The APK was not processed in time"
}

is_session_running() {
  case "$(session_status "$1")" in
    RUNNING) return 0 ;;
    STOPPING | COMPLETED) fail "The session ended before it was ready" ;;
    *) return 1 ;;
  esac
}

request_session() {
  sessions_requested=$(($1 + 1))
  session_arns[$1]="$(device_farm create-remote-access-session --project-arn "$project_arn" \
    --device-arn "$device_arn" --app-arn "$app_arn" --name "$session_name-$1" \
    --configuration '{"billingMethod":"METERED","parameters":{"appium:version":"3"}}' \
    --query remoteAccessSession.arn | first_match)"
  [ -n "${session_arns[$1]}" ] || fail "AWS did not return a session"
}

start_sessions() {
  local index
  sessions_requested_at=$SECONDS
  for ((index = 0; index < devices; index++)); do request_session "$index"; done
  for ((index = 0; index < devices; index++)); do
    wait_until 600 is_session_running "${session_arns[$index]}" ||
      fail "Session $((index + 1)) did not start in time"
  done
}

is_app_installed() {
  [[ "$(on_device "$1" shell pm list packages com.ledger.live 2>/dev/null)" == *package:com.ledger.live* ]]
}

is_bluetooth_on() {
  [ "$(on_device "$1" shell settings get global bluetooth_on 2>/dev/null | tr -d '\r')" = 1 ]
}

connect_device() {
  bridges_started=$(($1 + 1))
  device_connect "$1" bridge start --port "$(adb_port "$1")" --allow-adb-reverse
  device_connect "$1" device add --session-arn "${session_arns[$1]}"
  wait_until 120 is_app_installed "$1" || fail "The app is not installed on device $(($1 + 1))"
  is_bluetooth_on "$1" || on_device "$1" shell svc bluetooth enable
  wait_until 30 is_bluetooth_on "$1" || fail "Bluetooth is still off on device $(($1 + 1))"
}

connect_devices() {
  local index
  for ((index = 0; index < devices; index++)); do connect_device "$index"; done
}

hide_secrets() {
  sed -u -E \
    -e 's#remote-endpoint/[^/" ]+#remote-endpoint/***#g' \
    -e 's#(wsToken[^A-Za-z0-9]+)[A-Za-z0-9_-]+#\1***#g'
}

run_wdio() {
  (
    cd "$repo_dir"
    unset AWS_PROFILE # Nx would read its S3 cache with it
    NX_TUI=false E2E_DEVICE_PROVIDER=aws E2E_WDIO_INSTANCES=$devices \
      pnpm nx run "lwm-e2e-tests:run:android-$mode" --output-style=static -- "$@"
  ) 2>&1
}

build_test_dependencies() {
  local output
  output="$(run_wdio --help)" || fail "The build failed:"$'\n'"$output"
}

show_results() {
  grep --line-buffered -E 'passing|failing|✓|✖|Spec Files:|Error:' || true
}

appium_url() {
  device_farm get-remote-access-session --arn "$1" \
    --query remoteAccessSession.endpoints.remoteDriverEndpoint | first_match
}

run_specs() {
  local spec index url urls=() specs=()
  for spec in "$@"; do specs+=(--spec "$spec"); done
  for ((index = 0; index < devices; index++)); do
    url="$(appium_url "${session_arns[$index]}")"
    [ -n "$url" ] || fail "Session $((index + 1)) has no Appium endpoint"
    urls+=("$url")
  done
  export E2E_AWS_APPIUM_URL="${urls[*]}"
  mkdir -p "$(dirname "$log")"
  run_wdio "${specs[@]}" | hide_secrets | tee "$log" | show_results
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

step "Check prerequisites" check_prerequisites
step "Build what the tests need" build_test_dependencies
step "Find the project and the device" find_project_and_device
step "Upload the APK" upload_app
step "Start the sessions" start_sessions
step "Connect the devices" connect_devices
step "Run the specs" run_specs "$@"
