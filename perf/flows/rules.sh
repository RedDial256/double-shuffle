#!/usr/bin/env bash
# Open Rules from Home, scroll through it, go back and open it again.
source "$(dirname "$0")/../lib/device.sh"

launch_app
sleep 2
for visit in 1 2; do
  log "rules visit $visit"
  on_screen home
  tap_label 'Rules'
  sleep 1.5
  on_screen rules
  scroll_down
  sleep 0.8
  scroll_down
  sleep 0.8
  tap_label 'Back'
  sleep 1.5
done
