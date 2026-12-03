# Double Shuffle

Read `README.md` first, then the docs in `docs/`. The Expo app lives in `app/`
and has its own `app/AGENTS.md`.

## Keep the roadmap current

`docs/roadmap.md` is the plan to v1. Whenever a change finishes a roadmap item,
opens or closes a decision, or changes scope, update `docs/roadmap.md` in the
same change and bump its "Last updated" date. Delete finished or stale content
rather than striking it out, and put the reasoning for decisions in
`docs/decisions.md`. Keep the GitHub milestones and issues in step with it.

## Working with the user

* Record feedback the user gives that will matter in future sessions in this
  file, in the same change or in a small follow-up PR.
* Every minor version must include features that are interesting to the
  player. When planning a release, pair infrastructure or tuning work with
  player-facing features rather than shipping it alone (D-22).
* Prefer an explicit control (a button or toggle) over a gesture whose
  meaning depends on where the finger lands: the user found that kind of
  gesture unreliable (D-36). Keep buttons that float over the board compact,
  with two-line labels where they fit, stacked in one column rather than side
  by side, so they hide little of the rink. They share one fixed width, set
  by the widest label, so they look uniform and none resizes when its label
  changes.

## Assets and licences

* Every image, texture, sound, font, icon or animation must be original or
  under a licence that allows it (CC0, CC BY with credit, OFL), and is listed
  in `docs/assets.md` in the same PR (D-38).
* Never use Minecraft assets, not even shuffled, recoloured, traced or
  filtered: an altered asset is still a derivative work. The user raised this
  and wants it treated as a hard rule.
* The repository is public: don't commit screenshots, wiki captures or other
  people's images. Research references live in `docs/reference/`, which git
  ignores.

## Workflow

* Do code work on a branch, in a git worktree. Never edit the main checkout
  directly.
* Changes reach `main` through pull requests.
* Branch names are `claude/<issue>-<short-description>` in kebab-case, for
  example `claude/21-add-new-feature` or `claude/33-fix-game-loop-bug`. When
  there is no issue for the work, leave the number out:
  `claude/fix-game-loop-bug`.
* Agents keep their open PRs up to date with main and resolve merge conflicts
  without being asked.
* Every PR runs the rnsec security audit.
* GitHub Actions orchestrates CI (typecheck, lint, tests) and the EAS deploys
  described in `docs/roadmap.md`.

## Labels

Keep the label set small. Use only these, plus GitHub's defaults:

* `blocked`: waiting on another issue, PR or external dependency.
* `waiting-user-input`: needs an answer, decision or action from the user.
* `hotfix`: urgent fix that should ship as soon as possible.
* `bugfix`: fixes a bug.
* `needs-manual-test`: add it to every PR whose behaviour Claude could not
  verify itself (touch and gestures, physics feel, on-device performance,
  sound, haptics, visuals, EAS builds), with a "How to test" section in the PR
  body giving exact steps and what to look for. The user removes the label
  after testing.
* `high-priority`: do this before other work in its milestone.

## Stack decisions

* Navigation uses Expo Router.
* Versioning is SemVer, automated with release-please and Conventional
  Commits: 0.x during development, then `1.0.0-beta.N`, `1.0.0-rc.N`,
  `1.0.0`. Pre-release labels use a dot (`beta.10` sorts after `beta.9`).

## Conventions

* Styles use the design tokens in `app/src/theme` (spacing, colours, font sizes
  and weights, radii, opacity), never hardcoded values. Spacing comes from the
  scale 2, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64. Name tokens by role or
  scale step (`spacing.md`, `colors.accent`), never by their value, and don't
  add a token for zero. Text uses one of the eight `textVariants` rather than
  its own size and weight. Grow the token set when a screen needs a new value,
  and keep `docs/design-system.md` in step.
* Everything in English: code, comments, UI text, commit messages, docs.
* Declare object shapes with `type`, never `interface`
  (`@typescript-eslint/consistent-type-definitions`).
* Write functions as arrow functions assigned to a `const`, React components
  and Expo Router screens included, never as `function` declarations
  (`func-style`, `react/function-component-definition`). A screen's default
  export is `const HomeScreen = () => …` followed by
  `export default HomeScreen;`. Declare a function before code that runs at
  module load calls it, since a `const` is not hoisted.
* Variables and functions have names that explain their purpose. No
  single-letter names (`e`, `v`, `s`, `i`…): write `event`, `view`, `state`,
  `index`. ESLint's `id-length` rule warns about them; don't add new ones.
* Fix lint warnings at the source. If ESLint flags something the code really
  needs, change the rule in `app/eslint.config.mjs` (with a comment saying
  why) instead of leaving the warning. The app uses the automatic JSX
  runtime, so `import React` is not needed for JSX.
* `app/CHANGELOG.md` is generated by release-please and listed in
  `app/.prettierignore`. Don't format or hand-edit it.
* Commit messages follow Conventional Commits (`feat:`, `fix:`, `chore:` …).
  commitlint enforces it: a `commit-msg` hook (installed by `npm install` in
  `app/`) checks each commit, and CI checks the PR title, which becomes the
  squash-merge commit on `main`.
* Commit messages never mention conversations, sessions or AI authorship: no
  `Co-Authored-By` trailers for an AI, no session links.
* Pull request descriptions follow the same rule: no "Requested by" or
  project-thread line, no "Generated with Claude Code" footer, no session
  links. Keep them to what changed and how it was tested.
  Write or edit PR descriptions with the GitHub integration tools
  (`create_pull_request` / `update_pull_request`), not `gh api` or `gh pr`:
  edits made through `gh` get a "Generated by Claude Code" footer appended
  automatically.
