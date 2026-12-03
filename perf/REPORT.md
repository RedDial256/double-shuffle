# Performance report

Results of the Flashlight flows in this folder. Add a section per run, newest
first, and keep the raw results in `results/<date>/`. See
[README.md](README.md) to rerun.

## 2026-12-03: 0.2.0 on a Redmi Note 14 Pro (#15)

**Setup.** Xiaomi 24115RA8EG (Redmi Note 14 Pro 5G), Android 16, HyperOS
3.0, 1220 × 2712 at 120 Hz, plugged in. The installed app is the 0.2.0
release build (not debuggable, so no development overhead), installed on
2026-12-01, plus any EAS update it had received on the preview channel.
Five iterations per flow, measured every 500 ms. The first measure of each
iteration (the app starting) is left out of the averages. Raw data:
[results/2026-12-03](results/2026-12-03/).

| Flow | Iterations | Avg FPS | 5th pct FPS | Time < 60 FPS | Avg CPU | UI thread CPU | JS thread CPU | Avg RAM (MB) | Peak RAM (MB) |
|---|---|---|---|---|---|---|---|---|---|
| Home, idle after cold start | 5 | 116 | 114 | 0% | 8% | 8% | 0% | 194 | 196 |
| Rules, open and scroll twice | 5 | 108 | 86 | 0% | 44% | 21% | 5% | 208 | 217 |
| History, open and scroll twice | 5 | 116 | 102 | 0% | 37% | 19% | 2% | 205 | 213 |
| Settings, flip the toggles | 5 | 119 | 111 | 0% | 24% | 18% | 2% | 203 | 208 |
| New match, step through Custom options | 5 | 119 | 110 | 0% | 25% | 17% | 2% | 206 | 213 |
| Custom match, four throws | 5 | 110 | 70 | 0% | 79% | 34% | 15% | 269 | 311 |

CPU is a share of one core, summed over the app's threads (100% is one core
fully busy; the phone has eight). In the match the rest of the CPU goes almost
all to `RenderThread` (27%), which draws the Skia board.

### Findings

* **No measure fell below 60 FPS in any flow.** The menus stay at 108 to
  119 FPS on average. The match averages 110 FPS; its worst half-second
  windows sit around 100 FPS in four of the five runs, with one dip to 62.
* **The match is the only heavy screen.** It uses about three times the CPU
  of the menus, spread over the UI thread (34%), the render thread (27%) and
  the JS thread (15%). The JS thread, where the physics runs, is far from
  saturated, so moving the loop off it (the fallback in the roadmap) isn't
  needed for this phone.
* **Rules is the busiest menu screen** (44% CPU, 5th percentile 86 FPS)
  while it scrolls its long text. History, with less text, stays higher.
* **Memory is stable.** The menus sit at 194 to 217 MB, and opening Rules or
  History twice doesn't grow it. A match adds about 65 MB on average, peaking
  at 311 MB, and the app is restarted between iterations, so this run doesn't
  show whether that memory is released after a match.
* **Idle Home still uses 8% of the UI thread.** Small, but nothing on Home
  animates; worth a look with a profiler if battery use matters later.

### Compared with the manual check

The manual numbers came from a development build with the Expo perf monitor,
so they are not directly comparable: a development build runs unoptimised JS
and the dev tools add memory and work.

| Screen | Manual (dev build) | Flashlight (release) |
|---|---|---|
| Home | 120 FPS falling to 59 and staying there; about 250 MB | 116 FPS throughout; about 195 MB |
| Rules | Swinging between 120 and 59; 270 to 285 MB | 108 FPS average, never below 60; up to 217 MB |
| History | Swinging; about 290 MB | 116 FPS average; up to 213 MB |
| Settings and Custom options | Down to 95 FPS; up to 300 MB | 119 FPS average, 5th percentile 110; up to 213 MB |
| Custom match | UI 110 to 120 FPS, JS 100 to 120; about 380 MB | 110 FPS average, 5th percentile 70; peak 311 MB |
| Tuning panel | Down to 85 FPS | Not measured: development builds only |

The 59 FPS on an idle Home is most likely the phone lowering its refresh rate
when nothing changes on screen (HyperOS does this to save battery), which the
perf monitor reports as a drop. Flashlight reported 114 FPS or more on Home
throughout, so it doesn't show that drop. RAM is about 50 to 70 MB lower here across the board, which
fits the dev build's overhead.

**Conclusion:** on this phone the 0.2.0 build meets the v1 target of 60 FPS on
a mid-range Android phone with room to spare. The match is the place to watch
as the board gets more art and effects.
