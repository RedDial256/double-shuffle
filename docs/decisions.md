# Decisions Log

Running record of the calls made while implementing the game, per
`docs/implementation-brief.md` Section 7: where the design docs left a question
open, a placeholder choice was made, written down here, and flagged back rather
than guessed silently.

Every one of these is cheap to change — the numbers all live in
`app/src/game/config.ts`.

---

## D-01 — Both teams throw from the same end

**Status: confirmed by the user on 2026-11-26.**

`game-design.md` Section 1 says the two players "stand at opposite ends of a
long ice rink" and Section 4 says "the zones a player is aiming for are the
ones nearest their opponent".

That cannot be squared with the scoring rule. Rulebook page 6 (the
`docs/reference/regras-6-pontos.webp` capture) is a worked example, and it draws **red and
blue cubes interleaved inside the same bands**:

```
-------------------
        3
[R]
-------------------
        2
[R]
   [B]       [B]
[R]   [R]
      [B] [B]
```

with the result `Red: 5  Blue: 0`. Red's cube in band 3 scores 3, Red's cube at
the top of band 2 scores 2, the two Reds behind Blue's leading cube score
nothing, and Blue scores nothing at all because Red holds the front. That only
works if both teams' cubes are lying in the **same** set of bands and are
compared directly against each other.

Two more things point the same way: the overhead reference shot shows a single
rack holding **both** red and blue cubes at one end, and the Round Killer rule
(p.9) talks about one "starting line" and one "wood platform".

So the implementation is: **both teams throw from the same (near) end towards
the same (far) end, alternating throws.** The rink is still symmetric and both
ends are still marked, exactly as in the reference build — which is what real
table shuffleboard does, because you swap ends between rounds. The far bands
are the live ones; the near bands are decorative.

If you meant something different by "opposite ends", this is the one decision
worth correcting before any more work goes on top of it.

## D-02 — Rink dimensions: 15 x 48 blocks, not 15 x 80

`game-design.md` Section 13 flags "is the rink symmetric end-to-end (implying
~80x15 blocks total)" as open. 80 blocks was tried and is too long to read on a
phone: at 720x1280 portrait the whole rink only fills about a third of the
screen width, and the cubes end up ~16 px across.

Current layout, 48 blocks end to end:

| Section | Blocks |
|---|---|
| Wood platform (each end) | 5 |
| Zone 3 / zone 2 / zone 1 band (each) | 3 |
| Neutral ice | 20 |
| **Total length** | **48** |
| Width | 15 |

That gives 38 blocks of ice to slide down, and leaves a gutter down each side
of the screen wide enough for the score lights. `platform`, `band` and
`neutral` in `config.ts` re-lay the whole board (visuals, walls, dispensers and
scoring) when changed.

## D-03 — 4 points is an overhang test, not a painted band

Rulebook page 7: *"If even a single pixel of a puck is hanging over the back of
the table without falling, that's a 4 pointer!"* So the 4 is not a fourth
strip of ice — it is the condition "my leading edge is past the back edge
and I am still on the table". Implemented that way in `zoneValue()` in
`app/src/game/scoring.ts`.

A cube stays on the table while any part of it is still on the ice, as a block
does in Minecraft: it only drops, scoring nothing, once its back edge has
crossed the line too. The port first dropped a cube as soon as its centre
crossed, which threw out cubes that were still half on the ice (0.2.0
playtest). Past the edge the cube slides with the ice's damping, since there is
nothing under that part to slow it down.

## D-04 — Qualified points resolve upwards

Page 7: *"A puck is officially in the point range as long as a single pixel is
touching the ice of that section."* A cube straddling two bands therefore
qualifies for both, and the implementation gives it the **higher** one, because
everything else about the game rewards getting further forward. Every scoring
decision uses the cube's leading edge (rotation included), never its centre.

## D-05 — The windburst penalty replaces the cube's points

Section 5 of the design doc says a backwards push is "a -1 point penalty to the
shooter for that cube", without saying whether that is instead of or on top of
whatever the cube would otherwise be worth.

Implemented as **instead of**: a cube the windburst pushed backwards is worth
exactly -1 to its own team and is excluded from the lead comparison. Applying
it on top would usually be invisible, since a cube that got shoved backwards is
almost never the one holding the front.

The flag is set when a blast leaves the cube travelling backwards faster than
`windBackwardPenaltySpeed` (just under 1 block/s), which stops a glancing sideways nudge
from counting.

## D-06 — Knockouts do not trigger the Round Killer or the -1

`game-design.md` Section 13 asks whether a knockout shot can also trigger these.
Both rules are written as consequences of a **windburst** specifically
("due to a perfectly timed wind burst", p.9), so:

* Only a wind charge can set the -1 flag.
* Only a cube carrying that flag can trigger the Round Killer.
* A cube that ends up behind the starting line for any other reason (bounced
  off another cube, say) simply leaves play for 0, with no penalty.

A knockout that pushes an opponent's cube off the far end still removes it from
play with 0 points, as Section 6 describes.

## D-07 — Match totals are clamped at zero

Nothing in the rulebook says what happens if a team's penalties outweigh their
points in the opening round. Round scores can be negative, but the running match
total floors at 0. Flip `allowNegativeMatchScore` in the `GameMode` (`mode.ts`) to change
this.

## D-08 — The first thrower alternates each round

Open question in Section 13. Red opens round 1, Blue opens round 2, and so on
(`alternateFirstShooter`). Within a round the teams simply alternate, except
that a round-killed team is skipped and the other finishes at their own pace,
as page 9 requires.

## D-09 — Defaults: 4 cubes each, first to 15

4 cubes per team per round comes straight from the reference rack; 15 points
comes from the rulebook (p.2). With single-digit round scores that lands at
roughly 4-8 rounds a match, which felt like the right pacing target. Both are
`cubesPerRound` and `targetScore`.

## D-10 — Wind-charge input: tap anywhere, nearest dispenser fires

Open question in the brief. The dispensers sit in both side walls every 3
blocks, matching the reference build. While a cube is sliding, the defending
team taps anywhere and the dispenser closest to the tap fires a charge straight
across the ice. The charge takes real time to cross, so *when* you tap is the
skill, and firing one slightly ahead of the cube is what produces a backwards
push — which is how "a perfectly timed wind burst" ends up meaning something
mechanically.

No timing window, no cooldown; just the 2-per-throw limit from page 8.

## D-11 — Camera holds the whole rink

The design doc fixes 2D top-down for v1 but not the framing. Chasing the cube
means aiming at a target you cannot see, which is much worse than small cubes,
so `Board.tsx` scales the whole board to fit the screen at all times. There's
no follow mode yet; adding one would mean animating the canvas transform
towards the live cube if the punch-in turns out to feel better.

## D-12 — Layout is generated from config

Nothing about the board is hand-placed. `Board.tsx` draws the rink, bands,
walls and dispensers from `config.ts`, and `engine.ts` builds its physics walls
and scoring lines from the same functions (`yIceFar()`, `farBandBoundaries()`,
`dispensers()` and so on). It keeps the board, the physics and the scoring
reading from one set of numbers while the game is being balanced. Once the
proportions settle and real art arrives, swapping the drawn rectangles for
images is a contained change inside `Board.tsx`.

## D-13 — Placeholder art only

Per the brief's IP note, nothing is traced or extracted from the reference
screenshots. Everything on screen is flat coloured rectangles drawn in code.

## D-14 — Switched the stack from Godot to React Native

**Status: done.** The first playable build was written in Godot 4 with
GDScript. It has since been ported to **React Native with Expo**, and the
Godot project was removed.

Why: React Native is what the user already knows, so they can read, change and
debug the game without learning a new engine and language first. The game is a
2D top-down board with a handful of bodies, which doesn't need a game engine's
editor or scene tree, and keeping everything in one TypeScript codebase also
covers the menus, settings and store work that would have needed a React
Native shell around Godot anyway.

What replaced what:

| Concern | Before (Godot) | Now (React Native) |
|---|---|---|
| App shell, build | Godot export presets | Expo (`app/app.json`, EAS for store builds) |
| Rendering | Godot 2D nodes | `@shopify/react-native-skia` canvas in `Board.tsx` |
| Per-frame animation | engine loop | `requestAnimationFrame` loop + `react-native-reanimated` shared values |
| Physics | Godot 2D physics | `planck` (Box2D port) in `engine.ts` |
| Tunables | autoload config script | `app/src/game/config.ts` |
| Scoring | scoring script | `app/src/game/scoring.ts` (pure functions) |
| Turns, rounds, wind charges | game manager + entity scripts | `app/src/game/engine.ts` (framework-free class) |
| Touch input | aim controller script | `app/src/ui/useAim.ts` |
| HUD | HUD and score-light scripts | `app/src/ui/Hud.tsx` |

Units changed in the port: distances are now in blocks (1 block = 1 metre in
the physics world = one cube across) instead of pixels, so the old pixel values
were divided by 48 in `config.ts`. Every rule decision above (D-01 to D-13)
carried over unchanged.

The in-game rulebook was not ported at the time. It has since been rebuilt as a
React Native screen (D-21).

## D-15 — Only the thrown cube can earn the windburst penalty

The rulebook's -1 is "a penalty to the shooter for that cube", and the Round
Killer talks about "the cube" the windburst sends back, so both refer to the
cube being thrown. The port flagged *every* cube a blast pushed backwards,
which meant a defender who caught their own settled cube in the blast lost a
point, and a shooter could be penalised for cubes thrown on earlier turns.

Now only the cube currently being thrown can be marked knocked back. A blast
still moves every cube in its radius, and those cubes can still be pushed off
either end for 0 points; they just don't carry the -1 or trigger the Round
Killer.

## D-16 — "All the way back onto the platform" means the whole cube

The Round Killer (p.9) fires when a windburst sends the cube "all the way back
onto the wood platform behind the shooter's own starting line". The port
checked whether the cube's centre was more than a block past the line, so a
knocked-back cube that stopped on the platform just behind the line stayed in
play and only cost -1. The check is now "every part of the cube is behind the
starting line" (its leading edge, rotation included, has crossed it), the
mirror image of the 4-point overhang test at the far end.

## D-17 — Releases: release-please on `app/`, plain `vX.Y.Z` tags

release-please treats `app/` as the one package, because that is where
`package.json` lives, and `package.json` is the only place the version is
written (`app.config.ts` reads it). The tag leaves out the component name
(`v0.1.0`, not `app-v0.1.0`), since the repository ships one app.

The side effect is that only commits touching `app/` count towards a release.
That matches what a release is for: a new build of the app.

The first release is set with `initial-version: 0.1.0` and an empty manifest
rather than a `release-as` in the config, which would have to be removed by
hand after the release. The iOS version is the numeric part of the version,
because App Store Connect rejects pre-release labels.

## D-18 — Per-match rules live in a GameMode

Presets, the Custom mode and the rotating modes after v1 all need rules that
change from match to match, so the match rules moved out of the global
`config` into a `GameMode` (`app/src/game/mode.ts`) that `startMatch(mode)`
copies into the engine. `restart()` keeps the current mode.

A `GameMode` holds the target score, cubes per round, wind charges per throw,
whether the first thrower alternates, whether match totals can go negative,
and the wind strength (blast radius and impulse), which the roadmap's Chaotic
preset and the Custom mode's "wind strength" option need. Everything else stays
global: board geometry (it would re-lay the rink and the art), colours, team
names, timings, throw speeds, damping and the aim controls. Those are tuned once
by playtesting (M2) rather than varied per mode; any of them can move into
`GameMode` later if a mode needs it.

`classicMode` is the rulebook rules and the default, so a match started
without a mode plays exactly as before.

## D-20 — Design tokens in `app/src/theme`

Styles had colours, spacing and font sizes written inline, and ESLint's
`react-native/no-color-literals` warned about them. The app now has a small
set of design tokens in `app/src/theme` (spacing, colours, font sizes and
weights, radii, opacity), documented in `docs/design-system.md`.

* Spacing uses the usual React Native scale (2, 4, 8, 12, 16, 20, 24, 28, 32,
  40, 48, 56, 64) with t-shirt names (`3xs` … `md` 16 … `7xl`), the same
  naming as font sizes. Keys equal to the values (`spacing[12]`) were tried
  first and dropped: a token named after its value can never change value,
  which defeats the point of a token. There is no zero token; `0` is written
  as a literal.
* Colours have two layers: a raw `palette` named by hue, and semantic `colors`
  named by role that components use. The board and team colours moved out of
  the game `config.ts`, which now holds only rules and physics.
* Off-scale values snapped to the nearest step, which changes a few pixels:
  the score-light gap 3 → 4, the toast padding 14 → 16, and the banner font
  13 → 14.
* Text has eight fixed variants (`display`, `title`, `heading`, `score`,
  `body`, `button`, `label`, `caption`) instead of free size and weight
  pairs. They cover every text in the HUD, the Rules screen and the round
  summary; the HUD's turn banner moved from weight 700 to 800 and the final
  score on the game-over screen became the bold `score` style.
* Tokens are plain constants, not a theme context: there is one theme, and a
  context can wrap them later if a second one is ever needed.

## D-21 — The Rules screen is a modal that pauses the game

The rulebook comes back as a full-screen modal opened by a Rules button in the
bottom-right corner of the game, rather than a separate route: Expo Router and
the Home/Game/Rules screens arrive in M3, and the text can move into a route
then without changes.

Opening the rules pauses the engine (`GameEngine.setPaused`). Physics, wind
charges and the between-throw and round-break timers all run on the engine's
own clock, so a sliding cube or a pending round break waits until the players
close the rules. M3's Pause modal can reuse the same switch.

The text lives in `app/src/ui/rulebook.ts` as data and reads its numbers
(target score, cubes per round, wind charges per throw) from `config`, so it
stays true when those defaults change or a game mode overrides them. It keeps
the original rulebook's "Eyes Out Ray Finkle!" aside as an Easter egg. Styles
use the design tokens (D-20); the book-style look comes in M4.

## D-22 — 0.2.0 is the app shell plus feel and balance

M2 (Feel and balance) on its own has little a player would notice: a frame
rate measurement, a gesture-handler port, a debug panel and playtests. The
rule for releases is that every minor version includes features that are
interesting to the player, so 0.2.0 bundles M2 with M3 (App shell), which
brings Home, Settings, the presets, the Custom mode and the game over flow.

M3 goes first. The fps measurement and the playtests then run on the build
players will actually get, with navigation, the Pause modal and the presets,
instead of on today's single screen, and the playtests can try the presets
too. M1's last item, sizing the cube slots from the match, comes before M3
because the Custom mode changes cubes per round.

## D-23 — A manual internal Android build for 0.1.0

0.1.0 goes to internal testers as a manual `eas build --profile preview`
Android APK, installed from the EAS link or QR code. The automatic flow in
`roadmap.md` (Deploys, issue #19) still comes in M2; this only adds what a
manual build needs.

* `app/eas.json` has a single `preview` profile with `distribution: internal`
  and `buildType: apk`. The `development` and `production` profiles come with
  issue #36.
* `appVersionSource: remote` lets EAS own the Android version code from the
  first build, so it never has to be bumped by hand.
* The Android package and iOS bundle ID are provisionally
  `com.reddial.doubleshuffle`. Open decision 7 can still change them before the
  first store upload in M5; the only cost is that testers reinstall the app.
* iOS waits for an Apple Developer account, as the Deploys section says.

## D-23 — Throwing from the shooter's point of view, in 0.2.0

The 0.1.0 playtest found the top-down pull-back hard to control and short on
power. In the original build, players stand behind the cube and hit it with a
shuffle stick, and where they hit it changes the shot: the left of the cube
sends it right, the right sends it left, and hitting low or high changes its
trajectory. That choice, and the risk of an off-centre hit, is a big part of
the fun.

0.2.0 brings it in full rather than in steps: the game screen splits into the
board on top (about 70%) and a throw panel below with the cube up close and an
original stick. The shooter picks one of nine hit points and swipes the stick
into it. The game stays 2D and top-down, so "trajectory" becomes how the cube
grips the ice (more friction for a low shot, a short low-friction skim for a
lifted one) rather than real height. A little randomness grows with distance
from the centre.

The cube material starts from concrete in the original (bounciness about 0.6,
knockback resistance 0.4, so wind blasts scale by about 0.6) and is tuned in
playtests. The gesture-handler move and the clearer aiming feedback were
separate M2 items; they are part of this work now, since the throw panel
replaces the old aiming.

The throw comes after the M3 screens and before the fps measurement and the
playtests, so those measure the final throw. Only the mechanic is borrowed:
the stick, the cube close-up and the panel are original art.

## D-24 — Expo Router layout

Routes live in `app/src/app/`: `index` (Home), `game`, `pause`, `rules` and
`settings`.

* **One engine for the app**, held in a React context (`GameEngineProvider`
  in the root layout), so the Game screen and the Pause modal over it work on
  the same match. Each visit to the Game screen starts a new match.
* **Pause is a transparent modal route** over the game. It pauses the engine
  while it is mounted (the same switch as D-21) and resumes when it closes, so
  Resume and Android's back button behave the same. On the Game screen,
  Android's back button opens Pause instead of leaving the match, and the iOS
  swipe-back gesture is off.
* **Rules is a route** opened from Home or from Pause. The old full-screen
  `Modal` and the in-game Rules button are gone; Pause has a Rules button.
* **Settings opens from Home or from Pause**, the same way as Rules, so the
  player can turn sound or haptics off mid-match. The match stays paused
  underneath.
* **The entry stays custom** (`index.ts` → `registerApp`). On web, CanvasKit
  has to load before any Skia component is imported, so `registerApp.web.ts`
  loads it and then requires `expo-router/entry`; native requires the entry
  straight away. The web build is a single-page app (`web.output: single`).

## D-25 — Presets and the Custom mode

A match starts from a New match screen: pick a preset or Custom, then Start.

| Mode | Cubes each | Target | Wind charges per throw | Wind |
|---|---|---|---|---|
| Quick | 3 | 9 | 2 | Classic |
| Classic | 4 | 15 | 2 | Classic (the rulebook) |
| Chaotic | 4 | 15 | 3 | blast radius ×1.3, impulse ×1.4 |

Custom sets four options, each within safe limits: points to win 5 to 20,
cubes per round 2 to 6, wind charges per throw 0 to 4, and wind strength
Gentle (radius ×0.8, impulse ×0.7), Normal or Strong (×1.3, ×1.4). The upper
limits keep the HUD's score lights and rack on one line on a phone, and the
lower ones keep a round worth playing. Values read back from the device are
clamped the same way.

The numbers are a first guess and are tuned in the playtests (M2). Restart
keeps the mode; a new mode needs a new match from Home.

## D-26 — Saved settings with Zustand and AsyncStorage

The player's choices live in one Zustand store (`app/src/ui/settingsStore.ts`)
with the `persist` middleware writing to
`@react-native-async-storage/async-storage`: the mode picked for the next
match, the Custom options, and the sound and haptics toggles. They survive an
app restart.

* **Zustand** over React context: screens subscribe to the slice they read,
  without a provider, and `persist` handles saving and reading back. It is
  plain JavaScript, so it runs in Expo Go and in the unit tests.
* **AsyncStorage** is the key-value store Expo recommends and ships in Expo
  Go. The settings are a few small values with nothing secret in them, so
  neither SQLite nor SecureStore is needed.
* Only data is saved, never actions. Whatever is read back goes through
  `sanitizeSavedSettings`: an unknown mode falls back to Classic, Custom
  values are clamped (D-25), and a missing toggle is on. A change to the saved
  shape bumps `SAVED_SETTINGS_VERSION`.
* Reading back is asynchronous, so the first frame after launch shows the
  defaults. Nothing on Home depends on the saved values, so it doesn't show.
* The sound and haptics toggles are saved now and take effect when sound and
  haptics land (M4).
* `use-effect-reducer` was installed but unused, and is removed. The game
  engine stays outside React and keeps its own state (`src/game/`); only app
  state goes in the store.
* Unistyles was considered and left out: it needs native modules
  (react-native-nitro-modules) and so a development build, for little gain
  over the token-based `StyleSheet`s already in place.

## D-27 — Score band above the board, platforms cropped

The game screen is a column: a score band on top, then the board.

* The band holds both scores, the score lights, the cubes left, whose turn it
  is and the Pause button. Nothing is drawn over the rink any more, and the
  Pause button no longer covers the shooter's platform.
* The board no longer shows both platforms in full (this refines D-11). It
  fits the ice, the walls, 1 block of the far platform and 2.5 blocks of the
  shooter's platform (`viewFarPlatform`, `viewNearPlatform` in `config.ts`).
  A cube past the back edge has fallen off and isn't drawn, so the far
  platform only needs a sliver. The shooter's platform keeps room to slide the
  cube sideways and to show a cube knocked back onto it.
* The band takes about 95 points of height, and the cropping wins that back:
  on a tall phone the rink ends up a few percent larger than before, with
  nothing overlapping it. The board still fits by height on phones, so narrow
  dark strips remain at the sides;
  removing them would mean widening the rink, which changes the physics
  (option 3 in #62), or filling them with scenery (option 1). The user chose
  cropping.
* The physics and the rink's proportions (D-02) don't change.

## D-28 — Stronger, more visible windbursts, and heavier cubes

The 0.1.0 playtest found the windbursts barely visible and too weak: a
defender could almost never push a cube back to the starting line, so the
Round Killer didn't happen.

* The target: a clean hit can send a stopped cube from the middle of the ice
  back past the starting line, but never one from the far scoring bands.
* Classic's `windBlastImpulse` goes from `px(620)` to `px(1786)` (×2.9). The
  linear falloff with distance stays, so cubes near the edge of the blast are
  only nudged. Measured with the engine: a clean hit sends a cube stopped at
  mid-ice back onto the platform, and one stopped in the far bands 20 to 30
  blocks back, still well short of the line. A cube still sliding forward
  loses less, since the blast first has to cancel its speed. Timing is still
  the skill.
* A first try at ×4.5 (`px(2790)`) sent even cubes from the far bands all the
  way back; the user's review cut it twice by 20%.
* Cubes drag more: `dampIce` goes from 0.85 to 1.02 (+20%), and
  `launchSpeedMax` from `px(1850)` to `px(2220)` (+20%) so a throw still
  reaches the same spots and a full-power throw still goes off the back. With
  linear damping the range stays the same and the cube stops sooner: a
  full-power throw settles in about 2.1 s instead of 2.9 s.
* Gentle, Strong and Chaotic keep their multipliers on top of the new base.
* This drops the earlier idea (#17) of scaling blasts down by about 0.6 for a
  concrete cube. Whatever material the cube ends up with, the net push must
  keep the Round Killer a real threat.
* A charge in flight is drawn bigger (radius 0.5 blocks) and pale, like a
  ball of wind: a near-white body with blue swirl rings, drawn from scratch
  in the spirit of the original's wind charges with no game textures. A
  blast is a pale burst plus a blue ring that grows to the blast radius over
  `windBlastFlashSeconds` (0.5 s, up from 0.22), and every cube it hits
  flashes white for the same time.
* Charges grazed cubes without going off, so `windTriggerDistance` goes from
  0.75 to 1.05 blocks from the cube's centre: a charge now bursts when it
  touches any part of the cube's side.
* The numbers are a starting point for the M2 playtests.

## D-29 — History page

Home has a History entry next to Rules. The page is text only, kept as data
in `app/src/ui/history.ts` and drawn by the same `TextPage` component as the
rulebook.

* Sections: shuffleboard's history, how it scores and the curling rule Double
  Shuffle adds, Hermitcraft, "Shuffled to Bits", credits, and a line saying the
  game is a fan tribute not affiliated with Hermitcraft, Mojang or Microsoft.
* Facts were checked against public sources: Wikipedia's Shuffleboard article
  (Tudor England, Henry VIII, deck shuffleboard, Daytona Beach in 1913) and
  the St. Petersburg Shuffleboard Club's history page (founded 1924, "the
  first strictly shuffleboard club"). Hermitcraft's start in 2012 comes from
  the r/HermitCraft wiki.
* Couldn't confirm from a public source: the Season 11 dates and the details of
  the "Shuffled to Bits" build. The text says only what the design doc
  already relies on (Skizzleman and ImpulseSV built it in Season 11), and the
  user reviews the final wording.
* No links for now, so nothing leaves the app. No logos, skins, screenshots
  or textures.

## D-30 — The point-of-view throw

This builds the throw planned in D-23 (the second D-23, on throwing from the
shooter's point of view).

* **Layout.** Under the score band, the board takes 70% of the height and the
  throw panel 30%. The panel shows the shooter's cube up close in the team's
  colour, with a 3×3 guide on its face. Below it is an original wooden
  shuffle stick whose head is a rectangle open at the top, as in the
  original build, so the cube sits between two prongs. The panel also has a
  power bar and a line saying whose turn it is and what to do. It is dimmed
  while nobody can throw.
* **Input.** A touch on the face, or within 20 px of its top and sides, puts
  the hit point under the finger, and dragging moves it. Any point counts,
  not only the nine squares: the user found nine fixed spots restrictive and
  the squares hard to hit. A touch anywhere else in the panel grabs the
  stick. Pull it back (down) and let go to throw. The pull's length sets the
  power: full power at 220 px, or at 85% of the room below the finger when
  there is less, never under 60 px, and nothing below a 12 px dead zone. The
  stick lines up under the hit point and slides back with the pull,
  stopping above the prompt. An earlier version swiped up from anywhere,
  which players didn't find. Lining up is a drag on the board, and the
  defender's tap on the board still fires a wind charge. Both use
  react-native-gesture-handler 3's hook API (`usePanGesture`,
  `GestureDetector`) on the JS thread, which replaces the Responder-based
  `useAim` (closes #16).
* **Board aim.** A button swaps to the earlier pull-back aim on the board,
  which the user wanted to keep next to the more authentic stick view. It
  floats in the same spot in both views, at the top left of the panel, so
  in board aim it doesn't sit over the platform where the cube is lined up.
  It is outside both touch areas. In board aim the panel is hidden and
  the board fills the screen. A drag pulls back from the cube (the
  `aimDrag*` settings, up to 22° to each side), and the Move cube button
  switches a drag to lining up (D-36). The throw is a centre hit. The choice is
  saved with the settings as `throwView` (`'stick'` or `'board'`).
* **What a hit does** (`src/game/hitPoint.ts`, `engine.launch(dx, dy, power,
  hitPoint)`). Each axis runs from -1 to 1, and every effect scales with the
  distance from the centre:
  * Across: a hit on the left edge turns the throw 6° right, and one on the
    right edge 6° left. Halfway out is 3°.
  * Up and down: a hit on the top edge is a low shot, with 1.3× the ice
    damping for the whole slide. A hit on the bottom edge lifts the cube: it
    skims the first 5 blocks with almost no damping (0.1), then slides as
    normal. The game stays 2D, so "height" is friction, not flight. The
    label beside the cube calls a hit a third of the way out or more
    "grips" or "skims".
  * Wobble: up to ±2.5° and ±6% power at a corner, scaling with distance
    from the centre. A centre hit is exact. The engine takes its random
    numbers from `engine.random`, so tests are repeatable.
  * The effect lasts one slide. A cube that settles and is later barged
    slides as normal.
* **Guide.** While lining up, a dashed line on the board shows the hit's
  direction. It grows with the pull's power. In board aim it follows the
  pull-back.
* **Cube material.** `cubeBounce` goes from 0.55 to 0.6, after the concrete
  in the original. Wind blasts are not scaled down (D-28).
* The numbers are a first guess for the M2 playtests and the debug panel
  (#17).

## D-31 — Random bumpers that come and go

Random bumpers (#79) were out of scope in the brief. The user asked for them
in 0.2.0, as an option per mode, because the original has them.

* **On in every preset.** The original has them, so Classic and Quick have up
  to 3 on the ice at once and Chaotic up to 5. Custom sets the count from 0
  (off) to 8.
* **They keep changing, in real time.** From the start of a match a new
  bumper appears every 0.5 to 2.5 seconds, up to the mode's count, and each
  stays 4 to 10 seconds. It runs in every phase, whoever's turn it is and
  while a player is still aiming, so there is no layout to learn (the
  rulebook: "No need to look for a pattern, there isn't one"). They carry on
  across rounds and are cleared only for a new match. They stop at game
  over.
* **Never next to a cube.** A bumper only appears at least 2 blocks
  (`bumperCubeClearance`) from any cube on the ice, so it never traps or
  shoves a cube by appearing. Two bumpers keep a cube's width and a bit more
  (`bumperGap`) between them, so a cube can always pass.
* **The neutral zone only.** Bumpers sit on the plain ice between the two
  ends, clear of the dividers, the scoring bands and the side walls, so they
  change the way through but never the score of a cube that has stopped.
* **Raised blocks of ice.** As in the original, a bumper is a block of the
  rink's own ice that rises one level: a square the size of a cube, fixed in
  place, that bounces cubes off its flat faces (`bumperBounce` 0.6). A bumper
  grows in and shrinks away over 0.35 s, so a player sees it arrive and leave;
  the body is there for its whole life.
* **Bumpers stop the wind.** A wind charge bursts when it touches a bumper,
  as it does on a cube's side. A bumper also shelters what is behind it: a
  cube in the blast radius is only pushed when the straight line from the
  blast to its centre misses every bumper (a ray against the square, the slab
  test). This came from the 0.2.0 review; the first version let charges and
  blasts pass through.
* **Original art.** A paler blue square than the ice, lit along its top and
  left edges, with a soft shadow to the bottom right to show it stands a
  level above the rink.

The counts, lifetimes and delay are a first guess for the M2 playtests.

## D-32 — A throw strays from the aim by a normal amount

A throw went exactly where it was aimed, so the same throw always landed in
the same place. In the Minecraft original a thrown block never quite goes
where it was aimed. The user asked for that, with a small cone in the aim
preview showing how far a throw can stray (#82).

* **One deviation, at the throw.** As the cube leaves the stick the engine
  draws one angle off the aim from a normal distribution
  (`throwSpread.ts`), and turns the throw by it. From then on the cube goes
  straight on that heading; only a hit (a wall, a cube, a bumper, a wind
  blast) changes its course. The first version wobbled the cube all along
  its slide; the user asked for a fixed course instead.
* **Normal, clamped.** The standard deviation is `throwSpreadSigmaDeg` (2°),
  so about two throws in three stray less than 2° and about 95% less than
  4°. The draw is clamped at `throwSpreadMaxSigmas` (2) standard
  deviations, so the cone in the preview is a hard limit. At the far end of
  the ice, 4° is about 2.4 blocks either way.
* **Direction only.** Turning the velocity keeps the speed, so the spread
  changes where a throw goes, never how far.
* **The preview shows the cone.** A faint wedge in the team colour around the
  dashed aim line, to the 2σ limit, with a denser middle to 1σ where most
  throws land. It reaches as far as the aim line. The actual angle is drawn
  only at the throw, so the preview never gives it away.
* **Repeatable in tests.** The engine draws the angle from `spreadRandom`,
  which tests seed, as `bumperRandom` does for bumpers. Tests that aim at
  exact spots use `noSpread`.

The standard deviation is a first guess for the M2 playtests, and belongs on
the debug panel with the other physics numbers.

## D-33 — 0.2.0 ships before the rest of M2

The user releases 0.2.0 with what is on `main`: the app shell, the
point-of-view throw, bumpers and the throw spread. The rest of M2 moves to
0.2.1: the debug panel (#17), automatic internal deploys (#19) and the type
check and tests in CI. The frame rate on a mid-range Android phone (#15) is
measured on the 0.2.0 build, so it covers the game players actually get, and
any performance fix it calls for ships in 0.2.1 or 0.3.0.
## D-34 — A physics tuning panel in development builds

Playtests need to try numbers without a rebuild (#17).

* **Where.** Pause has a **Tune physics** entry in development builds only
  (`__DEV__`). It opens `/tuning` as a modal over the paused match.
* **What.** One row per knob, with − and + buttons that move it by a fixed
  step within a range: ice drag, top launch speed, wind charge speed, wind
  blast push, the full-power pull for the stick and for board aim, the edge
  hit turn, the top hit's extra drag, the bottom hit's skim, cube and wall
  bounce, the bumper count, and the shortest and longest bumper lifetime and
  spawn delay. The knobs live in `src/game/tuning.ts`.
* **How long a change lasts.** Knobs on `config` change it in place and last
  until the app reloads. The wind blast push and the bumper count belong to
  the match's mode, so they swap in a copy of it and last until a new match
  starts from the menu; the presets are never touched. Bounce is applied to
  the walls and the cubes already on the board at once
  (`engine.refreshMaterials()`). Nothing is saved.
* **Getting values out.** Changed rows turn the accent colour. **Share
  values** sends every value as `file: key = value` lines, changed ones
  marked with `*`, through the system share sheet, so they can go into an
  issue and back into `config.ts` or `mode.ts`. Each row's ↺ button puts
  that knob back, and **Reset all** at the bottom puts back everything the
  panel changed.
* The share sheet avoids adding a clipboard dependency for a development
  tool.
## D-35 — Automatic internal deploys

This builds the Deploys flow in the roadmap (#19).

* **App side.** `expo-updates` is installed. `app.json` sets the
  `fingerprint` runtime version policy and the EAS Update URL, and the
  `preview` profile in `eas.json` builds to the `preview` channel. A build
  only takes updates made for its own fingerprint, so a JS update can never
  reach a build with different native code.
* **When.** Once per release, not on every merge: the user prefers testers
  to get each version as it is released. `release-please.yml` calls
  `.github/workflows/deploy.yml` with the new tag when it creates a release;
  a release made with the default token can't trigger another workflow, so a
  `release: published` trigger would never fire. It can also be run by hand
  from the Actions tab. It skips with a note when the `EXPO_TOKEN` secret is
  missing. (The first version ran after CI on every push to `main`.)
* **What.** `app/scripts/easDeploy.mjs` resolves the fingerprint with
  `expo-updates runtimeversion:resolve`, reads the last 50 builds with
  `eas build:list` and lets `planDeploy` (`app/scripts/deployPlan.ts`,
  tested with Jest) decide:
  * The latest `preview` build that hasn't failed or been cancelled has the
    same fingerprint: `eas update` to the `preview` channel.
  * Otherwise `eas build --profile preview --no-wait`, with the message
    `auto: <tag>`, so the job doesn't wait for the build queue.
  * Automatic builds are those messages. Once 10 of them were started on a
    platform this UTC month (cancelled ones don't count), the workflow
    skips the build and says so, leaving 5 for manual builds.
* **iOS** runs only when the repository variable `EAS_IOS_ENABLED` is
  `true`, since ad hoc builds need an Apple Developer account.
* **Why a script in Node, not TypeScript with tsx:** Node 22 runs
  `deployPlan.ts` directly by stripping its types, so the workflow needs no
  extra dependency, and Jest tests the same file.
* **Unsigned updates, for now.** rnsec flags `EXPO_UPDATES_NO_CODE_SIGNING`
  as HIGH, and it is in the baseline on purpose. EAS Update code signing
  needs a paid EAS plan, the updates only reach internal preview builds
  over HTTPS from Expo's servers, and the risk it guards against is a
  tampered update. Revisit before store builds in M5.

## D-36 — A button to move the cube in board aim

* **The problem.** In board aim, lining the cube up worked only some of the
  time. The board picked between aiming and lining up by where the finger
  landed: below the starting line it lined up, above it aimed. The cube
  itself sits just above the line, so a touch on the cube aimed instead of
  moving it, and the strip of platform below the line is only 2.5 blocks
  tall (about 40 to 50 px on a phone), next to the system's gesture area at
  the bottom of the screen. A pull-back started low on that strip also
  moved the cube instead of aiming.
* **The fix.** A Move cube button sits above the view toggle, shown only
  in board aim. While it is lit, a drag anywhere on the board slides the
  cube along the starting line; otherwise a drag anywhere pulls back to
  throw. Where the finger lands no longer matters (`boardTouchAction` in
  `src/ui/boardTouch.ts`). The mode stays until the player presses the
  button again, and each match starts in throw mode. It isn't saved.
* **The stick view is unchanged.** There a drag on the board always lines
  up and the panel throws, so nothing is ambiguous and it has no Move cube
  button.
* **Two-line labels, in one column.** Both floating buttons put their label
  on two lines ("Board / aim", "Stick / view", "Move / cube") so they cover
  less of the board (`BoardToolButton`). Move cube sits above the view
  toggle rather than beside it, so the pair is one narrow column, and the
  view toggle stays where it is in both views.
* **One fixed width.** Every floating button is as wide as the widest of
  their labels (`boardToolLabels`), so Move cube and the view toggle line
  up, and the view toggle doesn't shrink or grow when it switches between
  "Board aim" and "Stick view".

## D-37 — Performance measured with Flashlight

* **The measurement.** End-to-end flows in `perf/` drive the 0.2.0 release
  build with adb while Flashlight measures frame rate, CPU per thread and
  RAM: Home, Rules, History, Settings, the Custom options and a Custom match
  with four throws, five iterations each. Results and findings are in
  `perf/REPORT.md`.
* **The result.** On a Redmi Note 14 Pro 5G (120 Hz) no measure fell below
  60 fps. Menus average 108 to 119 fps; the match averages 110 fps with its
  worst windows around 100 fps, using 15% of a core on the JS thread. RAM
  peaks at 311 MB in a match.
* **The decision.** The physics stays on the JS thread. Moving the loop to
  `useFrameCallback` or cutting per-frame allocations isn't needed for v1's
  60 fps target; rerun the flows when the board gets more art or effects.
* **Why adb rather than Maestro.** The flows need nothing installed beyond
  Flashlight. They tap by accessibility label with positions cached per
  screen, so reading the screen never shows in the measurements. If they
  need waits or assertions, Maestro flows are the next step.

## D-38 — Icons from pixelarticons, drawn with Skia

* **The inspection (#100).** Every screen in 0.3.0 was walked through on a
  phone and a tablet. The app has no icons: Home, Pause and the floating
  board buttons are words only, the HUD's two rows of lights have no legend,
  and the New match cards describe each mode in one dense line of capitals.
* **The choice.** Icons start from [pixelarticons](https://pixelarticons.com)
  (MIT): about a thousand icons on a 24 × 24 pixel grid, which fits the voxel
  look. Each icon is one SVG path, so we copy only the paths we use into a
  data file and draw them with `Skia.Path.MakeFromSVGString` in one `Icon`
  component. That adds no dependency, and the same component draws on the
  Skia board and in React Native views. The MIT notice goes in the credits.
* **Why not the others.** Lucide (ISC) and Phosphor (MIT) are thin, rounded
  line icons that don't match the pixel look, and ship 23 to 27 MB packages.
  `@expo/vector-icons` is icon fonts with the same problem, and can't draw in
  Skia.
* **Game-specific icons are ours.** The team cube, the bumper, the wind
  charge and the Round Killer are drawn by us on the same 24 × 24 grid during
  the art pass; pixelarticons' `box`, `wind` and `bomb` stand in until then.
* **Where.** Play/Resume `play`, Pause `pause`, Rules `book-open`, History
  `clock`, Settings `settings-cog`, Back `arrow-left`, Restart `reload`, Quit
  to Home `home`, Sound `volume-2`/`volume-x`, Haptics `vibrate`, Replay
  tutorial and help `circle-question`, Board aim `target`, Stick view `hand`,
  Move cube `arrows-horizontal`, wind charge `wind`, bumper `box`, Round
  Killer `bomb`, win and target score `trophy`, Next/OK `check`.
* **Rules.** An icon never replaces the label of an explicit control (D-36).
  Icon-only buttons (Pause, Back) carry an accessibility label. Sizes are
  multiples of the grid so the pixels stay sharp: `iconSize` tokens 24, 36
  and 48.
* **Building it (#96).** A fourth size, `sm` 12, marks the HUD's score
  lights and rack: pixelarticons draw in 2 × 2 blocks, so at 12 each block
  is one point and stays sharp. The web build draws icons as inline SVG,
  since every Skia canvas there takes one of the browser's few WebGL
  contexts. The team `cube` icon is our own; the bumper still uses `box`.
* **Team colours and symbols (#96).** Five colours (red, blue, green,
  orange, purple) and five symbols of our own (circle, cross, triangle,
  diamond, heart), filled so they read on a cube a few points wide. A team
  is named after its colour, so a green team is "Green" in every message.
  Picking what the other team has swaps the two, so the teams can never
  look alike. The symbol is drawn on every cube on the board and beside the
  team's name in the HUD. Defaults: red circle, blue cross.
* **Team colours and symbols.** Each team gets a symbol as well as a colour,
  so teams never differ by colour alone. Both can be changed in Settings;
  the defaults are red and blue, each with its own symbol (ties in with #33).

## D-39 — Motion with Reanimated and Skia, not Lottie

* **The choice.** Animations use Reanimated and Skia, which the app already
  ships, rather than `lottie-react-native`.
* **Why.** No new native dependency; colours and timings come from the
  design tokens (new `duration` and `easing` tokens); the system "reduce
  motion" setting is read with Reanimated's `useReducedMotion`; and we don't
  depend on LottieFiles assets, whose Lottie Simple License is neither CC0
  nor ours. Lottie stays an option only if a designer ever hands us Lottie
  files.
* **Where.** The onboarding hints (the three-phase hand, the spotlight
  arrow, the scoring band numbers lighting up), a pulse on the ice and a
  blowing wind icon in the wind charge phase, bumpers growing in and
  shrinking out, score lights filling one by one in the round summary, the
  Round Killer flash and screen shake (#32), the trophy and pixel confetti
  on a win, and a slight press on buttons.
* **Reduce motion.** No shake or confetti, fades only, and the tutorial hand
  becomes a still picture with an arrow.
* **Performance.** Animations run as worklets on the UI thread, and the
  physics stays on the JS thread (D-37). Rerun `perf/run.sh` before and
  after.

## D-40 — Onboarding: a guided quick game in seven steps

* **Entry.** On first launch Play offers "First time? Learn in 2 minutes"
  with Learn and Skip. Afterwards it lives on Home (help icon) and in
  Settings (Replay tutorial). Finished or skipped is saved in the settings
  store.
* **The match.** A Tutorial mode: 2 cubes a team, first to 3, 1 wind charge,
  bumpers only from round 2. Blue throws scripted shots; the player throws
  Red freely. A cube that stops short or slides off gets a hint ("pull
  harder") and the throw is retried without counting. Free throws with
  guidance answer the open question in #92, because they feel like the game.
* **Steps.**
  1. The rink: spotlight on the scoring bands, the numbers 1, 2, 3 light up
     one by one.
  2. Throwing: spotlight on the throw panel, and a hand shows the gesture in
     three phases, in a loop: an open hand over the cube, one finger comes
     down and touches the cube, the finger drags down to pull the stick and
     lets go. The step waits for the player's throw.
  3. Aiming: touching the side of the cube curves the throw; spotlight on
     the label that changes ("curves left").
  4. Wind charges: after Blue's throw, the player fires: spotlight on the
     ice, the hand taps, the wind counter is highlighted.
  5. Scoring: at the end of the round, spotlight on the summary and an arrow
     to the cube furthest forward.
  6. Bumpers: in round 2 a bumper appears, with a spotlight and its
     animation.
  7. Round Killer and winning: a short explanation with the bomb and trophy
     icons, ending on "Play for real".
* **The `Spotlight` component.** A dimmed layer (the `scrim` token) with a
  cut-out drawn in Skia, not a blur, which is costly on a mid-range Android
  phone and can be tried later. An animated arrow, a caption of at most two
  lines, and Next and Skip always visible (D-36). The step text is data next
  to `app/src/ui/rulebook.ts`, with tests for order and text.
* **Other findings for the same issues.** The scoring bands get their
  numbers drawn on the ice; the HUD gets a cube icon before the cubes left
  and a trophy at the end of the score lights; the wind charge phase gets a
  banner with the wind icon and a counter; the stick-view prompt gets
  shorter. The tablet layout (the rink fills about 38% of the width) is left
  for the art pass.
* **Order.** Icons first (#96), then the motion pieces and the `Spotlight`
  (#99), then the onboarding that uses both (#92).
