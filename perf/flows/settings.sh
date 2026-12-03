#!/usr/bin/env bash
# Open Settings and flip the Sound and Haptics toggles, ending as they began.
source "$(dirname "$0")/../lib/device.sh"

launch_app
sleep 2
tap_label 'Settings'
sleep 1.5
on_screen settings
for toggle in Sound Haptics Sound Haptics; do
  tap_label "$toggle"
  sleep 0.6
done
tap_label 'Back'
sleep 1.5
