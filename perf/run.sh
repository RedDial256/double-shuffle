#!/usr/bin/env bash
# Measure the app on the connected Android device with Flashlight, one
# `flashlight test` per flow, then summarise the results.
#
#   perf/run.sh                    # every flow
#   perf/run.sh rules custom-game  # only these flows
#   ITERATIONS=10 perf/run.sh      # more iterations (default 5)
#
# Results go to perf/results/<date>/, with the web report in report/ there.

set -euo pipefail

PERF_DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="$HOME/.flashlight/bin:${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$PATH"

readonly app_id="${APP_ID:-com.reddial.doubleshuffle}"
readonly iterations="${ITERATIONS:-5}"
readonly results_dir="${RESULTS_DIR:-$PERF_DIR/results/$(date +%Y-%m-%d)}"

# Measured time per flow in ms, a little longer than the flow takes, so every
# iteration covers the same span.
flow_duration() {
  case "$1" in
    home-idle) echo 12000 ;;
    rules | history) echo 12000 ;;
    settings) echo 8000 ;;
    custom-setup) echo 14000 ;;
    custom-game) echo 36000 ;;
    *) echo 15000 ;;
  esac
}

flow_title() {
  case "$1" in
    home-idle) echo 'Home, idle after cold start' ;;
    rules) echo 'Rules, open and scroll twice' ;;
    history) echo 'History, open and scroll twice' ;;
    settings) echo 'Settings, flip the toggles' ;;
    custom-setup) echo 'New match, step through Custom options' ;;
    custom-game) echo 'Custom match, four throws' ;;
    *) echo "$1" ;;
  esac
}

if [[ $# -gt 0 ]]; then
  flows=("$@")
else
  flows=(home-idle rules history settings custom-setup custom-game)
fi

mkdir -p "$results_dir"
adb get-state >/dev/null
echo "Device: $(adb shell getprop ro.product.model), Android $(adb shell getprop ro.build.version.release)"
echo "App: $app_id $(adb shell dumpsys package "$app_id" | awk -F= '/versionName/ { print $2; exit }')"

bash "$PERF_DIR/prepare.sh"

for flow in "${flows[@]}"; do
  flow_script="$PERF_DIR/flows/$flow.sh"
  [[ -f "$flow_script" ]] || { echo "No flow named $flow" >&2; exit 1; }
  echo "== $flow"
  # The warm-up run fills the label cache, so measured runs never read the
  # screen.
  flashlight test \
    --bundleId "$app_id" \
    --beforeAllCommand "adb shell am force-stop $app_id && bash '$flow_script'" \
    --testCommand "bash '$flow_script'" \
    --duration "$(flow_duration "$flow")" \
    --iterationCount "$iterations" \
    --resultsTitle "$(flow_title "$flow")" \
    --resultsFilePath "$results_dir/$flow.json"
done

# Summarise in the order the flows ran, including flows from earlier runs
# into the same folder.
result_files=()
for flow in "${flows[@]}"; do result_files+=("$results_dir/$flow.json"); done
for result_file in "$results_dir"/*.json; do
  [[ " ${result_files[*]} " == *" $result_file "* ]] || result_files+=("$result_file")
done
node "$PERF_DIR/summarize.mjs" "${result_files[@]}" | tee "$results_dir/summary.md"
flashlight report "${result_files[@]}" --output-dir "$results_dir/report" >/dev/null
echo "Web report: $results_dir/report/report.html"
