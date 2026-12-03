#!/usr/bin/env bash
# Shared helpers for the Flashlight flows: drive the app on the connected
# Android device with adb, without Maestro.
#
# Taps find their target by accessibility label. Reading the screen with
# `uiautomator dump` takes seconds and makes the app walk its accessibility
# tree, which would show up in the measurements, so each label's position is
# looked up once and kept in a cache per device. The first run of a flow (the
# warm-up Flashlight runs with --beforeAllCommand) fills it. Positions are
# kept per screen: flows call `on_screen <name>` whenever the screen (or its
# scroll position) changes, so a label is never tapped where it was on another
# screen.

set -euo pipefail

readonly APP_ID="${APP_ID:-com.reddial.doubleshuffle}"
readonly APP_ACTIVITY="${APP_ACTIVITY:-.MainActivity}"

PERF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly PERF_DIR

# adb from the Android SDK when it isn't on the PATH.
if ! command -v adb >/dev/null 2>&1; then
  export PATH="${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$PATH"
fi

device_serial="$(adb get-serialno)"
readonly device_serial
readonly label_cache="$PERF_DIR/.cache/labels-$device_serial.tsv"
mkdir -p "$PERF_DIR/.cache"
touch "$label_cache"

log() { echo "[perf] $*" >&2; }

current_screen="home"

# Name the screen the next taps happen on, e.g. `on_screen rules`.
on_screen() {
  current_screen="$1"
}

# Cold start the app on its first screen and wait for the activity.
launch_app() {
  adb shell am start -W -n "$APP_ID/$APP_ACTIVITY" >/dev/null
}

# Print one line per labelled node on screen: label, then its bounds
# "left top right bottom". The label is the accessibility label when there is
# one, otherwise the text.
dump_labels() {
  adb exec-out uiautomator dump /dev/tty 2>/dev/null |
    sed 's/></>\n</g' |
    sed -n 's/.*text="\([^"]*\)".*content-desc="\([^"]*\)".*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1\t\2\t\3 \4 \5 \6/p' |
    awk -F'\t' '{ label = ($2 != "") ? $2 : $1; if (label != "") print label "\t" $3 }'
}

# Bounds of a label on the current screen, from the cache when it is there,
# otherwise read from the screen.
label_bounds() {
  local label="$1"
  local cached
  cached="$(cached_bounds "$label" <"$label_cache")"
  if [[ -z "$cached" ]]; then
    log "looking up \"$label\" on screen $current_screen"
    local screen_labels
    # Keep the first match of each label, which is the outer, pressable node.
    screen_labels="$(dump_labels | awk -F'\t' -v screen="$current_screen" '!seen[$1]++ { print screen "\t" $0 }')"
    echo "$screen_labels" >>"$label_cache"
    cached="$(cached_bounds "$label" <<<"$screen_labels")"
  fi
  if [[ -z "$cached" ]]; then
    log "\"$label\" is not on screen $current_screen"
    return 1
  fi
  echo "$cached"
}

# Read "screen, label, bounds" lines and print the bounds of this label on
# the current screen.
cached_bounds() {
  awk -F'\t' -v screen="$current_screen" -v wanted="$1" \
    '$1 == screen && $2 == wanted { print $3; exit }'
}

# Tap the centre of the element with this label.
tap_label() {
  local bounds left top right bottom
  bounds="$(label_bounds "$1")" || exit 1
  read -r left top right bottom <<<"$bounds"
  adb shell input tap $(((left + right) / 2)) $(((top + bottom) / 2))
}

press_back() {
  adb shell input keyevent KEYCODE_BACK
}

# Scroll the screen content up by about half the screen.
scroll_down() {
  local width height
  read -r width height <<<"$(adb shell wm size | awk -F'[ x]' '/Physical/ { print $3, $4 }')"
  adb shell input swipe $((width / 2)) $((height * 3 / 4)) $((width / 2)) $((height / 4)) 400
}

# Throw with the shuffle stick: press in the throw panel's right side, clear
# of the cube's face and of the view toggle at the top left, and pull down by
# `pull_px` pixels before letting go. A longer pull is a stronger throw.
throw_cube() {
  local pull_px="${1:-330}"
  local bounds left top right bottom
  bounds="$(label_bounds 'Throw panel')" || exit 1
  read -r left top right bottom <<<"$bounds"
  local start_x=$((right - (right - left) / 8))
  local start_y=$((top + (bottom - top) / 4))
  adb shell input swipe "$start_x" "$start_y" "$start_x" $((start_y + pull_px)) 500
}
