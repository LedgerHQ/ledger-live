#!/usr/bin/env bash
# Builds a filtered artifact directory for AI analysis from raw Allure results.
# Keeps the latest attempt of every test and, for a test that never passed, its failed attempts
# with their hook containers, and their text attachments under attachments/.
set -euo pipefail
shopt -s nullglob

RESULTS="${RESULTS:-e2e/mobile-v2/artifacts/allure/results}"
OUT="${OUT:-e2e/mobile-v2/artifacts/artifacts-ai}"

if [[ ! -d "$RESULTS" ]]; then
  echo "No results directory $RESULTS, skipping AI artifact build." >&2
  exit 0
fi

if [[ -z "$OUT" ]]; then
  echo "Error: OUT is empty. Aborting." >&2
  exit 1
fi

# A bare "-" means $OLDPWD to cd, so every relative path goes through "./".
[[ "$RESULTS" == /* ]] || RESULTS="./$RESULTS"
[[ "$OUT" == /* ]] || OUT="./$OUT"

physical_dir() {
  local dir="$1"
  CDPATH="" cd -P -- "$dir" && printf '%s/' "${PWD%/}"
}

if [[ -e "$OUT" || -L "$OUT" ]] && [[ ! -d "$OUT" ]]; then
  echo "Error: OUT='$OUT' exists and is not a directory, refusing to delete it. Aborting." >&2
  exit 1
fi

if [[ -d "$OUT" ]]; then
  results_abs="$(physical_dir "$RESULTS")"
  out_abs="$(physical_dir "$OUT")"
  work_abs="$(physical_dir .)"
  if [[ "$results_abs" == "$out_abs"* || "$work_abs" == "$out_abs"* ]]; then
    echo "Error: OUT='$OUT' contains RESULTS or the working directory, refusing to delete it. Aborting." >&2
    exit 1
  fi
fi

rm -rf "$OUT"
mkdir -p "$OUT/attachments"

for f in environment.properties categories.json executor.json; do
  [[ -f "$RESULTS/$f" ]] && cp "$RESULTS/$f" "$OUT/"
done

results=("$RESULTS"/*-result.json)
if [[ ${#results[@]} -eq 0 ]]; then
  echo "No result files found in $RESULTS, skipping AI artifact build." >&2
  exit 0
fi

TEXT_ATTACHMENTS='[.. | .attachments? // empty | .[]
  | select((.type // "") | (startswith("image/") or startswith("video/")) | not)
  | .source]'

index=$(jq -n '
  def testId: .historyId // .fullName // .name;
  def isFailure: .status == "failed" or .status == "broken";

  [inputs | { file: input_filename, result: . }]
  | group_by(.result | testId)
  | map(
      any(.result.status == "passed") as $passed
      | {
        final: max_by(.result.stop // 0),
        failedAttempts: (if $passed then [] else map(select(.result | isFailure)) end),
        passed: $passed
      })
  | {
      files: ([.[].final.file] + [.[].failedAttempts[].file] | unique),
      failedUuids: [.[].failedAttempts[].result.uuid],
      attachments: ([.[].failedAttempts[].result | '"$TEXT_ATTACHMENTS"'[]] | unique),
      statistic: (map(if .passed then "passed"
          elif (.failedAttempts | length) > 0 then (.failedAttempts | max_by(.result.stop // 0)).result.status
          else .final.result.status end)
        | reduce .[] as $status ({ total: 0, passed: 0, failed: 0, broken: 0, skipped: 0, unknown: 0 };
          .total += 1 | .[$status] += 1))
    }
' "${results[@]}")

failed_uuids=$(jq -c '.failedUuids' <<<"$index")
attachments=$(jq -r '.attachments[]' <<<"$index")

for container in "$RESULTS"/*-container.json; do
  if jq -e --argjson uuids "$failed_uuids" 'any(.children[]?; IN($uuids[]))' "$container" >/dev/null; then
    cp "$container" "$OUT/"
    attachments+=$'\n'$(jq -r "(.befores // []) + (.afters // []) | ${TEXT_ATTACHMENTS}[]" "$container")
  fi
done

while IFS= read -r file; do
  cp "$file" "$OUT/"
done < <(jq -r '.files[]' <<<"$index")

while IFS= read -r source; do
  [[ -n "$source" && "$source" != */* && -f "$RESULTS/$source" && ! -L "$RESULTS/$source" ]] && cp "$RESULTS/$source" "$OUT/attachments/"
done < <(sort -u <<<"$attachments")

jq '{ statistic }' <<<"$index" >"$OUT/summary.json"
