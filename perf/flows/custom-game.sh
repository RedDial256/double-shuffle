#!/usr/bin/env bash
# Start a Custom match and play the first throws with the shuffle stick.
source "$(dirname "$0")/../lib/device.sh"

launch_app
sleep 2
tap_label 'Play'
sleep 1.5
on_screen new-match
tap_label 'Custom'
sleep 1
tap_label 'Start Custom'
sleep 3
on_screen game
for throw_number in 1 2 3 4; do
  log "throw $throw_number"
  throw_cube 330
  # Wait for the cube to stop and the next team to be ready.
  sleep 7
done
