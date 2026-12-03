#!/usr/bin/env bash
# Install the APK on the running emulator and run the Maestro flows. Used by
# .github/workflows/e2e.yml inside android-emulator-runner; run it locally
# the same way with an emulator or device connected:
#
#   e2e/ci-run.sh path/to/app.apk [flow ...]

set -euo pipefail

E2E_DIR="$(cd "$(dirname "$0")" && pwd)"
readonly apk_path="$1"
shift
readonly output_dir="${E2E_OUTPUT_DIR:-$E2E_DIR/output}"

mkdir -p "$output_dir"
adb install -r "$apk_path"
# Let a freshly booted emulator settle, then close any system dialog (such
# as a launcher that isn't responding) that would cover the app.
sleep 20
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null || true

flows=("$@")
[[ ${#flows[@]} -gt 0 ]] || flows=("$E2E_DIR/flows")

# On a failure, print what was on screen and the app's errors, so the job
# log shows why without downloading the artifact.
show_failure() {
  echo "::group::Screen at the failure"
  maestro hierarchy 2>/dev/null | grep -E '"(text|accessibilityText|bounds)" : "[^"]+"' || true
  echo "::endgroup::"
  echo "::group::Steps Maestro ran"
  find "$output_dir/debug" -name 'commands-*.json' -exec jq -r \
    '.[] | "\(.metadata.status) \(.command | keys[0]) \(.command | .[keys[0]] | (.selector.textRegex // .textRegex // .startPoint // "")) \(.metadata.error.message // "")"' {} + || true
  echo "::endgroup::"
  echo "::group::App errors from logcat"
  adb logcat -d -s ReactNativeJS:V AndroidRuntime:E ReactNative:E expo-updates:V | tail -200 || true
  echo "::endgroup::"
}

maestro test "${flows[@]}" \
  --format junit \
  --output "$output_dir/report.xml" \
  --test-output-dir "$output_dir" \
  --debug-output "$output_dir/debug" || {
  show_failure
  exit 1
}
