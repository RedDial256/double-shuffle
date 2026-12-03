# Assets and licences

_Last updated: 2026-12-03_

Every image, texture, sound, font, icon and animation in the repository is
listed here with where it came from and under which licence. The rules behind
it are in `decisions.md` (D-38). Keep this file in the same change that adds,
replaces or removes an asset.

## What may go in

* **Original work** made for Double Shuffle (drawn, recorded or generated in
  code by us). Preferred.
* **CC0 or public domain**, for example Kenney or CC0 packs on OpenGameArt.
  Record the source anyway.
* **CC BY** (and CC BY-SA for an image shown unchanged): only with the credit
  shown in the app's credits screen (#103) and listed here.
* **Fonts** under the SIL Open Font License or another free licence that
  allows bundling in an app.
* **Code libraries** under permissive licences (MIT, BSD, Apache-2.0, ISC,
  0BSD, BlueOak-1.0.0, CC0, Python-2.0). The credits screen (#103) checks
  this list in CI.

## What may not go in

* Anything taken from Minecraft or derived from it: textures, sounds, music,
  fonts, models, skins, logos. Shuffling, recolouring, tracing, filtering or
  downscaling a Mojang asset still makes a derivative work, so it is out too.
  Minecraft's [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
  and [EULA](https://www.minecraft.net/en-us/eula) don't allow its assets in a
  separate game.
* Hermitcraft logos, player skins or creators' avatars without written
  permission (see #84).
* Licences with NC (non-commercial) or ND (no derivatives), "free for personal
  use" assets, and anything whose licence we can't find.
* Images found on the web, in wikis or in screenshots of other people's work,
  including as reference material in the repository: the repository is
  public. Keep research references in the ignored `docs/reference/`.

An asset generated with an AI tool counts as original only if the tool's terms
give us the rights and the prompt doesn't ask for Minecraft's look by name.
Record the tool in the register.

## Register

| Path | What | Source | Author | Licence |
|---|---|---|---|---|
| `app/assets/icon.png`, `splash-icon.png`, `android-icon-*.png`, `favicon.png` | App icon, splash and favicon | Expo's `create-expo-app` template | Expo | Template placeholder, to replace before release (#101) |
| Board, cubes, rink, HUD | Drawn in code with Skia and React Native views | Original | Double Shuffle | Same as the project's code |
| Text | System font | The device | Apple / Google | Not bundled |

`assets/audio/`, `assets/fonts/` and `assets/sprites/` are empty. No sound,
bundled font or texture ships yet.

## Research references

The rink screenshots, rulebook captures and wiki tables that `game-design.md`
describes are other people's work, so they left the public repository on
2026-12-03. Keep them locally in `docs/reference/`, which `.gitignore`
excludes, so they never get committed again. A fresh clone doesn't have them.
