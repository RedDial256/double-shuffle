# Double Shuffle — Roadmap to v1

_Last updated: 2026-12-03_

This is the living plan for getting Double Shuffle to a solid v1. It sits next
to `game-design.md` (the rules), `implementation-brief.md` (scope and
conventions) and `decisions.md` (every judgement call, with reasons).

## Keeping this file current

* Update it in the same change that finishes a milestone item, closes or opens
  a decision, or changes scope. Bump the date above.
* Keep it short. Delete finished items and anything stale instead of
  striking them out; git history and the GitHub milestones keep the record.
  Reasoning behind a decision goes in `decisions.md`, not here.
* Each milestone maps to a GitHub milestone with the same name, and each
  bullet to one or more issues. If they disagree, fix whichever is wrong.

## Definition of a solid v1

v1 is ready when all of these are true:

1. A full pass-and-play match runs on physical Android and iOS devices with no
   crashes or blocking bugs.
2. The rules are covered by automated tests, including the rulebook's worked
   examples.
3. The physics is tuned by playtesting: a match takes 4 to 8 rounds, about 10
   to 15 minutes, at 60 fps on a mid-range Android phone.
4. Original art (voxel style, no Minecraft textures), sound and basic haptics.
5. A minimal app shell: Home, Game, Rules, Pause, Game over, Settings,
   History.
6. Signed EAS builds on Play internal testing and TestFlight.

**Out of v1:** puck cam, the ruleset variant, online play, monetisation.
Random bumpers moved into v1 and 0.2.0 at the user's request (D-31).

## Where we are

The React Native port covers the Original rules (D-01 to D-16), with unit
tests for scoring and the engine, plus presets, a Custom mode, random
bumpers that come and go on the ice (D-31) and throws that stray from the aim
by a normal amount, inside a cone shown in the aim preview (D-32). The
framework-free engine lives in `app/src/game`, and the Skia board and HUD in
`app/src/ui`. ESLint, Prettier, commitlint, release-please and the rnsec
security audit are set up.

Open work is tracked as GitHub issues, one milestone per section below.

**Technical debt seen in the code:**

* The engine runs on the JS thread from `requestAnimationFrame` and copies a
  new array into a shared value every frame. Measured fine on a mid-range
  Android phone (D-37); rerun `perf/run.sh` when the board gets heavier.
* The physics numbers have never been playtested.

## Decisions

| # | Decision | Status | Blocks |
|---|---|---|---|
| 1 | Both teams throw from the same end (D-01) | Decided: yes, as implemented | — |
| 2 | Navigation | Decided: Expo Router | — |
| 3 | Settings | Decided: 2 or 3 presets plus a Custom mode with a few options | — |
| 4 | Which presets, which Custom options | Decided: Quick, Classic, Chaotic and Custom (D-25) | — |
| 5 | Game loop on the JS thread or the UI thread | Decided: stays on the JS thread, measured well above 60 fps (D-37) | — |
| 6 | Analytics tool | To investigate | M5 |
| 7 | Bundle ID, store name, icon | To investigate | M5 |
| 8 | Deploys | Decided: automatic internal EAS builds, with room for manual ones. Play internal testing and TestFlight only from M5 | M2 |
| 9 | Versioning | Decided: automated SemVer with release-please, 0.x → beta → rc → 1.0.0 (D-17) | — |
| 10 | Throwing from the shooter's point of view (split screen, hit point on the cube) | Decided: all of it in 0.2.0 (D-23) | — |
| 11 | Empty space beside the rink on tall screens | Decided: crop the platforms so the rink scales up (D-27) | — |
| 12 | Lining up the cube in board aim | Decided: a Move cube toggle instead of guessing from where the finger lands (D-36) | — |
| 13 | E2E test tool (Maestro, Detox) and where it runs (EAS Workflows or GitHub Actions) | To investigate (#93) | M4 |
| 14 | Icons: a library or our own, and where to use them | To investigate (#96, after the #100 inspection) | M4 |
| 15 | Animations: Lottie or Skia/Reanimated, and where to use them | To investigate (#99, after the #100 inspection) | M4 |
| 16 | Assets: original or freely licensed only, listed in `assets.md` | Decided (D-38) | — |
| 17 | Licence for the game's code | To decide by the user (#102) | M5 |

## Milestones

| Milestone | Depends on | Can run alongside |
|---|---|---|
| M0 Foundation | — | M1 |
| M1 Complete loop | — | M0 |
| M2 Feel and balance | M1, M3 (measured on the shell) | — |
| M3 App shell | M1 | — |
| M4 Art, sound, haptics | M2 (stable proportions) | M3 |
| M5 Release | M3, M4 | — |

Art comes after balance on purpose: the rink proportions can still change
(D-02), and art made before then would need redoing.

### Milestones by version

Every minor version ships something a player notices, not only tuning or
infrastructure (D-22).

| Version | Contents | Status |
|---|---|---|
| 0.1.0 | M0 and most of M1 | Released |
| 0.2.0 | M3, the point-of-view throw, bumpers and the throw spread | Releasing |
| 0.2.1 | The rest of M2: debug panel, internal deploys and playtests | Planned |
| Later | M4, then M5 as betas | To plan |

**0.2.0 ships without the rest of M2.** The playtests run on the 0.2.0
build, so they test what players will actually use, and the debug panel and
automatic deploys follow in 0.2.1 (D-33). The fps measurement on that build
called for no performance fixes (D-37).

### M0 — Foundation

All items done; CI runs ESLint, Prettier, `tsc --noEmit` and the tests on
every PR and push to `main`, next to commitlint, release-please and rnsec.

**Done when:** `main` is green in CI, docs match the code, and 0.1.0 has been
released.

### M1 — Complete loop

All items done; the board sizes its cube and wind charge sprites from the
match.

**Done when:** a full match plays on a device, at least as well as the Godot
version did, with the rules tested.

### M2 — Feel and balance

Part of 0.2.1, after 0.2.0 ships.

* At least 5 two-player playtest sessions, with findings logged in
  `decisions.md`.

**Done when:** playtest matches land at 10 to 15 minutes and nobody feels a
throw or wind charge was unfair.

### M3 — App shell

Part of 0.2.0, first.

**Done when:** you can open the app, play, pause, change a setting and start
again without touching code.

### M4 — Art, sound, haptics

* Original voxel art drawn from scratch: cubes, ice, walls, dispensers, wood
  platform.
* Book-style UI for Rules and menus, built on the design tokens in
  `app/src/theme` (see `design-system.md`).
* Sound with `expo-audio` (throw, slide, impact, blast, Round Killer, win) and
  haptics with `expo-haptics`.
* Juice: blast particles, lights filling up, a big Round Killer moment.
* Accessibility: tell teams apart by shape or pattern, not colour alone;
  readable text sizes.
* A general UX inspection first, because onboarding, icons and animations
  overlap: one proposal for all three, then concrete tasks in each issue
  (#100).
* Onboarding: a short guided quick game on first launch that teaches the
  rules step by step, with arrows and a blurred or dimmed background on what
  matters. Skippable and replayable (#92).
* E2E tests before each release: first explore the tools (Maestro and Maestro
  Studio, Detox), then run the critical flows in the release flow and deploy
  the preview build only if they pass (#93).
* Iconography: first explore and propose icons (a library such as
  `@expo/vector-icons`, Lucide or Phosphor, or our own in the voxel style) and
  where they go, then add them on the design tokens (#96).
* Lottie animations (or Skia/Reanimated) for onboarding hints, animated
  icons and key moments, respecting "reduce motion" (#99).
* Licensing: every asset original or freely licensed and listed in
  `assets.md` (D-38). Replace the Expo template icon and splash (#101) and add
  a Credits screen with asset credits and open-source licences (#103).

**Done when:** no placeholder rectangles remain, every key moment has sound
and vibration, a new player learns the rules from the quick game, and a
failing E2E flow blocks the preview deploy.

### M5 — Release

* `app.json` / `app.config.ts`: bundle IDs, name, icons, splash.
* EAS profiles `development`, `preview`, `production`.
* Add `eas submit` to the deploy flow for Play internal testing and TestFlight.
* **Gameplay analytics**, to feed the modes after v1: mode and options
  chosen, match length and round count, result, wind charge use, Round
  Killers, matches abandoned midway. No personal data, consent where the law
  requires it (GDPR), and an off switch in Settings.
* Crash reporting.
* Test on a small device matrix: one iPhone, one mid-range Android, one
  tablet.
* Store metadata and a privacy policy that describes the analytics. No
  Minecraft or Hermitcraft trademarks in the name or store images.
* Betas and release candidates on Play internal testing and TestFlight.

**Done when:** friends install from TestFlight or Play and play without help.

## Deploys

Until M5, deploys are internal EAS builds only, not store tracks. The flow
below runs in `.github/workflows/deploy.yml` (D-35); README (Internal builds)
has the setup and the manual commands.

**EAS Free plan limits** ([pricing](https://expo.dev/pricing),
[FAQ](https://docs.expo.dev/billing/faq/), checked 2026-11-26):

| Resource | Free | Starter ($19/month) |
|---|---|---|
| Builds | 15 Android + 15 iOS a month, low priority | $45 credit, then about $1–2 per Android and $2–4 per iOS build |
| Build timeout | 45 min | 2 h |
| EAS Workflows minutes | 60 a month (build jobs use the build quota) | usage-based |
| EAS Update | 1,000 MAU | 3,000 MAU, then usage-based |
| Quota used up | Builds stop until the 1st of next month; never charged | overage billed |

Builds that fail within 3 minutes don't count (up to 10 a month, Free only;
[changelog](https://expo.dev/changelog/2024-05-02-fast-failed-builds-exclusion)).

**Flow until M5:**

1. Merging the release PR tags a version (see `releasing.md`), and
   `release-please.yml` calls the deploy for that tag. CI (tsc, lint, tests)
   has already passed on every PR that went into it.
2. Compute the native fingerprint, the `fingerprint` runtime version
   (`expo-updates runtimeversion:resolve`).
   From M4, the E2E flows run here, and a failure stops the deploy (#93).
3. Same fingerprint as the last build: publish `eas update` to the `preview`
   channel. Existing builds pick it up, and no build is used.
4. Different fingerprint: `eas build --profile preview` with
   `distribution: internal`. Android ships as an APK installed from a link or
   QR code, and iOS as an ad hoc build.
5. Manual deploys when needed: `eas build` from the command line, or
   `eas build --local`, which uses no quota.

**Room for manual deploys:** after 10 automatic native builds per platform in a
month, the workflow stops building and only publishes updates. The other 5 are
kept for manual deploys.

**iOS:** an ad hoc build needs an Apple Developer account ($99/year) and every
test iPhone registered (`eas device:create`). Without an account, internal iOS
testing stays on the simulator until M5.

**Why GitHub Actions rather than EAS Workflows:** the Free plan's 60 Workflows
minutes run out quickly if fingerprinting and updates run there on every push.
On GitHub Actions only the builds count against EAS.

**Move to Starter** if native builds often pass 15 per platform, or the
low-priority queue slows playtests down.

## Versioning

SemVer, with pre-releases before 1.0.0. How to cut releases and switch
phases: `releasing.md`.

| Phase | Versions | When |
|---|---|---|
| Development | 0.1.0, 0.1.1, 0.2.0 … | M0 to M4. Minor for features, patch for fixes |
| Beta | 1.0.0-beta.1, 1.0.0-beta.2 … | M5, on Play internal testing and TestFlight |
| Release candidate | 1.0.0-rc.1, 1.0.0-rc.2 … | Feature freeze, fixes only |
| Stable | 1.0.0, 1.0.1, 1.1.0 … | In the stores |

Pre-release labels use a dot (`beta.10` sorts after `beta.9`; `beta-10` would
sort before `beta-2`).

**Automation:**

* **Conventional Commits** (`feat:`, `fix:`, `feat!:`), checked by commitlint
  in a `commit-msg` hook and, on the PR title, in CI.
* **release-please** as a GitHub Action keeps a release PR open with the next
  version and the CHANGELOG. Merging it creates the tag and the GitHub
  Release.
* In 0.x, `bump-minor-pre-major` so a breaking change bumps the minor instead
  of jumping to 1.0.0.
* Betas and RCs use the `prerelease` strategy with `prerelease-type: beta`,
  then `rc`. Going to 1.0.0 is a `Release-As: 1.0.0` commit. Beta and RC
  GitHub Releases are marked as pre-releases.
* **One source for the version:** `package.json`, read by `app.config.ts`.
* **Store limit:** iOS only accepts numeric versions, so the
  `1.0.0-beta.2` binary ships as `1.0.0`. The full version lives in the tag,
  the release and the Settings screen.
* **Build numbers** (iOS `buildNumber`, Android `versionCode`) are managed by
  EAS with `appVersionSource: remote` and `autoIncrement`.
* **EAS Update** uses the `fingerprint` `runtimeVersion` policy, so an update
  only reaches compatible builds.

## After v1: rotating modes

After launch, the game collects analytics and uses them to create modes that
rotate, both our own and fan-made.

* **Phase 1, observe:** the M5 analytics show which presets and Custom options
  people use, how long matches last and where people quit.
* **Phase 2, our modes:** design modes from that data and rotate them (for
  example, a mode of the week). Because modes are data (M3), a new one can ship
  by remote config or EAS Update, without a store release.
* **Phase 3, fan-made modes:** let players share a Custom mode (a code or a
  link) and pick the best for the rotation. Moderation and a stable mode
  format come first.

## Risks

* **Android performance** with physics on the JS thread. Measured well above
  60 fps on 0.2.0 (D-37); the Flashlight flows in `perf/` catch regressions,
  and the fallback is identified.
* **Balance.** The numbers are reasoned, not tested, and each preset adds
  tuning work. Use the debug panel, logged playtests, and safe limits on
  Custom options.
* **Analytics privacy.** Collecting data needs correct consent and privacy
  policies in both stores. Collect only anonymous gameplay events and pick the
  tool early in M5.
* **Expo churn** every SDK. Follow `app/AGENTS.md` (versioned docs,
  `expo install`, `expo-doctor` in CI).
* **IP.** The game is inspired by a Minecraft build. Original or freely
  licensed assets only, each listed in `assets.md` (D-38); no Minecraft
  asset, even altered; no third-party images in the public repository; no
  trademarks in the store listing.

## Next steps

1. Release 0.2.1, which deploys the internal build to testers (D-35).
2. On that build: the playtests on a real device, tuning with the debug
   panel (D-34).
3. Investigate the analytics tool and the bundle ID (decisions 6 and 7).
