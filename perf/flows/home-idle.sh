#!/usr/bin/env bash
# Cold start, then leave the app idle on Home.
source "$(dirname "$0")/../lib/device.sh"

launch_app
sleep 12
