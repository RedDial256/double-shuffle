#!/usr/bin/env bash
# Open New match, pick Custom and step through its options, ending with the
# values it started with so every iteration sees the same screen.
source "$(dirname "$0")/../lib/device.sh"

launch_app
sleep 2
tap_label 'Play'
sleep 1.5
on_screen new-match
tap_label 'Custom'
sleep 1
# Bring every Custom option above the footer.
scroll_down
sleep 1
on_screen new-match-custom
for option in 'Points to win' 'Cubes per round' 'Wind charges per throw' 'Bumpers on the ice'; do
  tap_label "Increase $option"
  sleep 0.4
  tap_label "Decrease $option"
  sleep 0.4
done
for strength in Strong Gentle Normal; do
  tap_label "$strength"
  sleep 0.4
done
tap_label 'Back'
sleep 1.5
