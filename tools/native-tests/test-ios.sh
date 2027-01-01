#!/usr/bin/env bash
# Runs the Swift unit tests of the given package folders (default: the current one): see docs/native-unit-tests.md
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/../.." && pwd -P)

if [[ -z "${DEVELOPER_DIR:-}" && "$(xcode-select -p)" == /Library/Developer/CommandLineTools* ]]; then
  # Swift Testing ships with Xcode, not with the Command Line Tools.
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
  if [[ ! -d "$DEVELOPER_DIR" ]]; then
    echo "Swift Testing needs Xcode: install it, or run xcode-select -s with its path." >&2
    exit 1
  fi
fi

swift_major=$(swift --version 2>/dev/null | sed -nE 's/.*Swift version ([0-9]+).*/\1/p' | head -1) || true
if [[ -z "$swift_major" || "$swift_major" -lt 6 ]]; then
  echo "Swift Testing needs Swift 6 or later (Xcode 16+), found: $(swift --version 2>&1 | head -1)" >&2
  exit 1
fi

package_dirs=("${@:-.}")
sonar_entries=""

for dir in "${package_dirs[@]}"; do
  package=$(cd "$dir" && pwd -P)
  swift test --package-path "$package" --enable-code-coverage

  bin_path=$(swift build --package-path "$package" --show-bin-path)
  bundle=$(find "$bin_path" -maxdepth 1 -name '*.xctest' | head -1)
  binary="$bundle/Contents/MacOS/$(basename "$bundle" .xctest)"
  cov_args=(-instr-profile "$bin_path/codecov/default.profdata" "$binary" -ignore-filename-regex '/(\.build|Tests)/')

  xcrun llvm-cov report "${cov_args[@]}"

  if [[ -n "${SONAR_SWIFT_COVERAGE:-}" ]]; then
    sonar_entries+=$(xcrun llvm-cov export -format=lcov "${cov_args[@]}" | awk -v root="$repo_root/" '
      /^SF:/ {
        file = substr($0, 4)
        if (index(file, root) == 1) file = substr(file, length(root) + 1)
        printf "  <file path=\"%s\">\n", file
      }
      /^DA:/ {
        split(substr($0, 4), line, ",")
        printf "    <lineToCover lineNumber=\"%s\" covered=\"%s\"/>\n", line[1], (line[2] > 0 ? "true" : "false")
      }
      /^end_of_record/ { print "  </file>" }
    ')$'\n'
  fi
done

if [[ -n "${SONAR_SWIFT_COVERAGE:-}" ]]; then
  mkdir -p "$(dirname "$SONAR_SWIFT_COVERAGE")"
  printf '<coverage version="1">\n%s</coverage>\n' "$sonar_entries" > "$SONAR_SWIFT_COVERAGE"
fi
