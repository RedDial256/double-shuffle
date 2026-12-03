# Performance tests

End-to-end performance tests for Android, measured with
[Flashlight](https://docs.flashlight.dev/test). Each flow is a shell script
that drives the installed app with adb; `flashlight test` runs it several
times, measuring the app's frame rate, CPU per thread and RAM, and averages
the iterations.

The latest results and how to read them are in [REPORT.md](REPORT.md).

## Requirements

* Flashlight, installed with `curl https://get.flashlight.dev | bash` (it
  lives in `~/.flashlight/bin`).
* The Android SDK platform tools (`adb`). The scripts look in
  `$ANDROID_HOME/platform-tools` or `~/Library/Android/sdk/platform-tools`.
* One Android device connected over USB with USB debugging on. On Xiaomi
  phones (MIUI or HyperOS) also turn on **USB debugging (Security settings)**
  in Developer options, or adb can't tap or swipe.
* The app installed on the device. Measure a release or preview build (the
  EAS `preview` profile), not a development build: a dev build runs the JS
  unoptimised and its numbers mean little.
* Node.js, for the summary.

## Running

```bash
perf/run.sh                     # every flow, 5 iterations each
perf/run.sh rules custom-game   # only some flows
ITERATIONS=10 perf/run.sh       # more iterations for steadier numbers
```

A full run takes about 15 minutes. Results land in `perf/results/<date>/`:
one Flashlight JSON per flow, `summary.md` with the table, and the web report
in `report/report.html`. To compare two runs, give the report both sets of
files:

```bash
flashlight report perf/results/2026-12-03/rules.json perf/results/2027-01-10/rules.json
```

Before the flows, `prepare.sh` sets the throw view to the shuffle stick, since
the flows can't check the screen while measuring. That changes the saved
setting on the phone.

Keep the phone unlocked, plugged in and on the same refresh-rate setting
between runs, and don't touch it while a run is going.

## Flows

| Flow | What it does |
|---|---|
| `home-idle` | Cold start, then 12 s idle on Home. |
| `rules` | Opens Rules from Home, scrolls twice, goes back; twice. |
| `history` | The same for History. |
| `settings` | Opens Settings and flips Sound and Haptics on and off. |
| `custom-setup` | Opens New match, picks Custom, steps each option up and down and taps each wind strength. |
| `custom-game` | Starts a Custom match and makes four throws with the shuffle stick. |

The physics tuning panel is only in development builds, so it has no flow.

## How the flows work

`lib/device.sh` holds the helpers. Flashlight closes the app before each
iteration, so every flow starts with `launch_app`. `tap_label` taps an element
by its accessibility label. Reading the screen (`uiautomator dump`) takes a
few seconds and makes the app do work that would show in the measurements, so
each label's position is read once and cached in `perf/.cache/` (ignored by
git), per device and per screen: a flow calls `on_screen <name>` when it moves
to another screen or scrolls. `run.sh` runs each flow once before measuring to fill it.

If a screen's layout changes, delete `perf/.cache/` so the positions are read
again. A new flow is a new script in `flows/` plus its duration and title in
`run.sh`.

The flows use plain adb rather than Maestro to need nothing beyond
Flashlight. If they grow more complex (waiting for elements, assertions),
moving them to Maestro flows would be easier to maintain; Flashlight runs
those the same way (`--testCommand "maestro test flow.yaml"`).
