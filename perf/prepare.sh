#!/usr/bin/env bash
# Put the app's saved settings in the state the flows expect, once before a
# run: the shuffle stick as the throw view. The flows can't check the screen
# while measuring, so they rely on this. It changes the player's saved throw
# view on the device.
source "$(dirname "$0")/lib/device.sh"

adb shell am force-stop "$APP_ID"
launch_app
sleep 2
tap_label 'Play'
sleep 1.5
on_screen new-match
tap_label 'Custom'
sleep 1
tap_label 'Start Custom'
sleep 3
if dump_labels | grep -q '^Use the shuffle stick'; then
  log "switching the throw view to the shuffle stick"
  on_screen game-board-aim
  tap_label 'Use the shuffle stick'
  sleep 1
fi
adb shell am force-stop "$APP_ID"
