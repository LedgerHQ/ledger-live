#!/usr/bin/env bash
# Builds a filtered artifact directory for AI analysis from raw Allure results.
# Keeps the final attempt of every test, plus the text attachments of tests that never passed.
set -euo pipefail
shopt -s nullglob

RESULTS="${RESULTS:-e2e/mobile-v2/artifacts/allure/results}"
OUT="${OUT:-e2e/mobile-v2/artifacts/artifacts-ai}"

if [[ -z "$OUT" || "$OUT" == "/" || "$OUT" == "." || "$(realpath "$OUT" 2>/dev/null || echo "$OUT")" == "$(realpath "$RESULTS")" ]]; then
  echo "Error: OUT='$OUT' is unsafe to delete. Aborting." >&2
  exit 1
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

containers=("$RESULTS"/*-container.json)
if [[ ${#containers[@]} -eq 0 ]]; then
  containers=(/dev/null)
fi

index=$(jq -n --slurpfile containers <(cat "${containers[@]}") '
  def testId: .historyId // .fullName // .name;
  def textAttachments:
    [.. | .attachments? // empty | .[]
      | select((.type // "") | (startswith("image/") or startswith("video/")) | not)
      | .source];

  [inputs | { file: input_filename, result: . }]
  | group_by(.result | testId)
  | map(
      (map(select(.result.status == "passed")) | max_by(.result.stop // 0)) as $passed
      | {
          final: ($passed // max_by(.result.stop // 0)),
          failedAttempts: (if $passed then [] else
            map(.result | select(.status == "failed" or .status == "broken")) end)
        })
  | [.[].failedAttempts[].uuid] as $failedUuids
  | {
      files: map(.final.file),
      attachments: (
        [.[].failedAttempts[] | textAttachments[]]
        + [$containers[]
            | select(any(.children[]?; . as $child | $failedUuids | index($child)))
            | (.befores // [], .afters // []) | textAttachments[]]
        | unique),
      statistic: (map(.final.result.status)
        | reduce .[] as $status ({ total: 0 }; .total += 1 | .[$status] += 1))
    }
' "${results[@]}")

while IFS= read -r file; do
  cp "$file" "$OUT/"
done < <(jq -r '.files[]' <<<"$index")

while IFS= read -r source; do
  [[ -f "$RESULTS/$source" ]] && cp "$RESULTS/$source" "$OUT/attachments/"
done < <(jq -r '.attachments[]' <<<"$index")

jq '{ statistic }' <<<"$index" >"$OUT/summary.json"
