# Sourced by run-android.sh and run-ios.sh.

export AWS_PAGER=""
poll_seconds="${DEVICE_FARM_POLL_SECONDS:-3}"
usd_per_device_minute=0.17

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

step() {
  local name="$1" started_at=$SECONDS
  shift
  echo "→ $name"
  "$@"
  echo "  $((SECONDS - started_at))s"
}

wait_until() {
  local deadline=$((SECONDS + $1))
  shift
  until "$@"; do
    [ $SECONDS -lt $deadline ] || return 1
    sleep "$poll_seconds"
  done
}

# A CI job holds the keys of its cache role in these variables, which win over AWS_PROFILE.
with_device_farm_account() {
  env -u AWS_ACCESS_KEY_ID -u AWS_SECRET_ACCESS_KEY -u AWS_SESSION_TOKEN AWS_REGION=us-west-2 "$@"
}

device_farm() { with_device_farm_account aws devicefarm "$@" --output text; }

# With text output the AWS CLI applies --query to each page, so a match can be on any line.
first_match() { awk '$1 != "" && $1 != "None" && match_ == "" { match_ = $1 } END { print match_ }'; }

check_tools() {
  local tool
  for tool in "$@"; do
    command -v "$tool" >/dev/null || fail "$tool is not installed"
  done
}

find_account() {
  account="$(with_device_farm_account aws sts get-caller-identity --query Account --output text 2>/dev/null)" ||
    fail "Not signed in to AWS. Run: aws sso login --profile $AWS_PROFILE"
}

find_project() {
  project_arn="$(device_farm list-projects \
    --query "projects[?name=='$DEVICE_FARM_PROJECT'].arn" | first_match)"
  [ -n "$project_arn" ] || fail "No Device Farm project named $DEVICE_FARM_PROJECT"
}

find_device() {
  local platform="$1" name="$2" os="$3"
  device_arn="$(device_farm list-devices --filters \
    "attribute=PLATFORM,operator=EQUALS,values=$platform" \
    attribute=DEVICE_TYPE,operator=EQUALS,values=VIRTUAL \
    --query "devices[?name=='$name' && starts_with(os, '$os')].arn" | first_match)"
  [ -n "$device_arn" ] || fail "No virtual device named $name with OS $os"
}

upload_status() { device_farm get-upload --arn "$1" --query upload.status; }

is_upload_processed() {
  case "$(upload_status "$1")" in
    SUCCEEDED | FAILED) return 0 ;;
    *) return 1 ;;
  esac
}

upload() {
  local file="$1" type="$2" created arn url
  created="$(device_farm create-upload --project-arn "$project_arn" --name "$(basename "$file")" \
    --type "$type" --content-type application/octet-stream --query 'upload.[arn,url]')" || return 1
  read -r arn url <<<"$created"
  curl --fail --silent --show-error --output /dev/null \
    --header 'Content-Type: application/octet-stream' --upload-file "$file" "$url" || return 1
  wait_until 300 is_upload_processed "$arn" || return 1
  if [ "$(upload_status "$arn")" != SUCCEEDED ]; then
    device_farm get-upload --arn "$arn" --query 'upload.[message,metadata]' >&2
    return 1
  fi
  echo "$arn"
}

print_cost() {
  awk -v minutes="$1" -v price="$usd_per_device_minute" \
    'BEGIN { printf "%.2f device minutes, about $%.2f\n", minutes, minutes * price }'
}
