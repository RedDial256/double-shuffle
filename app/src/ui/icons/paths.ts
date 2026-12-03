/**
 * The icons the app draws, as SVG path data on a 24 × 24 grid.
 *
 * Apart from `ownIconPaths`, they are copied from pixelarticons 2.4.2
 * (https://pixelarticons.com), by Gerrit Halfmann, under the MIT licence (see
 * `LICENSE.pixelarticons` beside this file). Only the icons the app uses are here, so the package isn't a
 * dependency (D-38). An icon made of several SVG `<path>` elements keeps them
 * apart, since their windings differ and joining them would punch holes
 * where they overlap. The cross on `volume-x` is moved up a fraction of a
 * pixel so it lands on the grid like the rest.
 *
 * The team cube and the team symbols are ours. The bumper, wind charge and Round Killer get icons
 * of our own during the art pass; `box`, `wind` and `bomb` stand in.
 */

/**
 * Turns pixel art drawn as text, one character per 2 × 2 pixel of the grid
 * (`X` filled), into path data: one rectangle per run of filled pixels.
 */
const pixelArtPath = (rows: readonly string[]): string =>
  rows
    .flatMap((row, rowIndex) =>
      [...row.matchAll(/X+/g)].map(
        (run) =>
          `M${(run.index ?? 0) * 2} ${rowIndex * 2}h${run[0].length * 2}v2h-${run[0].length * 2}z`
      )
    )
    .join('');

/** Our own icons, drawn for Double Shuffle on the same grid. */
const ownIconPaths = {
  /** A team's cube, seen from above, with a shine in its top left corner. */
  cube: [
    pixelArtPath([
      '............',
      '............',
      '...XXXXXX...',
      '..XXXXXXXX..',
      '..X..XXXXX..',
      '..X.XXXXXX..',
      '..XXXXXXXX..',
      '..XXXXXXXX..',
      '..XXXXXXXX..',
      '...XXXXXX...',
    ]),
  ],
  /** A team symbol: a filled circle. */
  circle: [
    pixelArtPath([
      '............',
      '....XXXX....',
      '..XXXXXXXX..',
      '..XXXXXXXX..',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
      '..XXXXXXXX..',
      '..XXXXXXXX..',
      '....XXXX....',
    ]),
  ],
  /** A team symbol: a cross. */
  cross: [
    pixelArtPath([
      '............',
      '.XX......XX.',
      '.XXX....XXX.',
      '..XXX..XXX..',
      '...XXXXXX...',
      '....XXXX....',
      '....XXXX....',
      '...XXXXXX...',
      '..XXX..XXX..',
      '.XXX....XXX.',
      '.XX......XX.',
    ]),
  ],
  /** A team symbol: a triangle. */
  triangle: [
    pixelArtPath([
      '............',
      '.....XX.....',
      '.....XX.....',
      '....XXXX....',
      '....XXXX....',
      '...XXXXXX...',
      '...XXXXXX...',
      '..XXXXXXXX..',
      '..XXXXXXXX..',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
    ]),
  ],
  /** A team symbol: a diamond. */
  diamond: [
    pixelArtPath([
      '............',
      '.....XX.....',
      '....XXXX....',
      '...XXXXXX...',
      '..XXXXXXXX..',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
      '..XXXXXXXX..',
      '...XXXXXX...',
      '....XXXX....',
      '.....XX.....',
    ]),
  ],
  /** A team symbol: a heart. */
  heart: [
    pixelArtPath([
      '............',
      '............',
      '..XXX..XXX..',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
      '.XXXXXXXXXX.',
      '..XXXXXXXX..',
      '...XXXXXX...',
      '....XXXX....',
      '.....XX.....',
    ]),
  ],
} as const;

export const iconPaths = {
  ...ownIconPaths,
  'arrow-left': [
    'M20 11v2H4v-2zM8 13v2H6v-2zm2 2v2H8v-2zm2 2v2h-2v-2zm-4-6V9H6v2z',
    'M10 15V7H8v8zm2 2V5h-2v12z',
  ],
  'arrows-horizontal': [
    'M13 13v-2h10v2zm6 2v-2h2v2zm-2 2v-2h2v2zm2-6V9h2v2z',
    'M17 15V7h2v8zm-6-2v-2H1v2zm-6 2v-2H3v2zm2 2v-2H5v2zm-2-6V9H3v2z',
    'M7 15V7H5v8z',
  ],
  bomb: [
    'M12 6H14V10H16V12H18V18H16V20H14V22H6V20H4V18H2V12H4V10H6V6H10V4H12V6ZM12 16H14V14H12V16ZM10 14H12V12H10V14ZM22 13H20V11H22V13ZM22 10H20V6H22V10ZM20 6H18V4H20V6ZM18 4H12V2H18V4Z',
  ],
  'book-open': [
    'M2 3h9v2H2zM0 19h11v2H0zM13 3h9v2h-9zm0 16h11v2H13zM11 5h2v18h-2zM0 5h2v14H0zm22 0h2v14h-2zm-7 2h5v2h-5zm0 4h5v2h-5zm0 4h2v2h-2z',
  ],
  box: [
    'M14 4h4v2h-4zm-4-2h4v2h-4zM6 8h4v2H6zm0 10h4v2H6zm4-8h4v2h-4zm0 10h4v2h-4zm4-12h4v2h-4zm0 10h4v2h-4zM6 4h4v2H6zM2 6h4v2H2zm0 10h4v2H2zM18 6h4v2h-4zm0 10h4v2h-4z',
    'M2 6h2v12H2zm18 0h2v12h-2zm-8 6h2v8h-2z',
  ],
  check: [
    'M10 18H8v-2h2v2Zm-2-2H6v-2h2v2Zm4-2v2h-2v-2h2Zm-6 0H4v-2h2v2Zm8 0h-2v-2h2v2Zm2-2h-2v-2h2v2Zm2-2h-2V8h2v2Zm2-2h-2V6h2v2Z',
  ],
  'circle-question': [
    'M18 22H6V20H18V22ZM6 20H4V18H6V20ZM20 20H18V18H20V20ZM4 18H2V6H4V18ZM13 18H11V16H13V18ZM22 18H20V6H22V18ZM15 13H13V15H11V11H15V13ZM17 11H15V8H17V11ZM9 10H7V8H9V10ZM15 8H9V6H15V8ZM6 6H4V4H6V6ZM20 6H18V4H20V6ZM18 4H6V2H18V4Z',
  ],
  clock: [
    'M6 2h12v2H6zM2 6h2v12H2zm18 0h2v12h-2zm-2-2h2v2h-2zM4 4h2v2H4zm2 18h12v-2H6zm12-2h2v-2h-2zM4 20h2v-2H4zm7-14h2v7h-2zm2 7h2v2h-2zm2 2h2v2h-2z',
  ],
  hand: [
    'M21 7h2v5h-2zm-4-2h2v7h-2zm-4-2h2v8h-2zM9 3h2v8H9zM5 5h2v8H5zm14 0h2v2h-2zm-4-2h2v2h-2zm-4-2h2v2h-2zM7 3h2v2H7zm-4 8h2v2H3zm-2 2h2v2H1zm0 2h2v2H1zm2 2h2v2H3zm2 2h2v2H5zm2 2h12v2H7zm12-2h2v2h-2zm2-7h2v7h-2zM5 13h2v2H5zm2 2h2v2H7z',
  ],
  home: [
    'M4 20h16v2H4zm16-10h2v10h-2zM2 10h2v10H2zm2-2h2v2H4zm2-2h2v2H6zm2-2h2v2H8zm2-2h4v2h-4zm4 2h2v2h-2zm2 2h2v2h-2zm2 2h2v2h-2zM8 14h2v6H8zm2-2h4v2h-4zm4 2h2v6h-2z',
  ],
  pause: ['M10 20H4V4h6v16Zm8-16v16h-6V4h6Zm-4 2v12h2V6h-2ZM6 18h2V6H6v12Z'],
  play: [
    'M15 11h-2V9h2zm0 4h-2v-2h2zm-2 2h-2v-2h2zm0-8h-2V7h2zm-2-2H9V5h2zM9 21H7V3h2zm6-8h2v-2h-2zm-6 4h2v2H9z',
  ],
  reload: [
    'M16 4h2v6h-2zm-2-2h2v2h-2zm0 2h2v8h-2zM4 8H2v5h2z',
    'M4 6h16v2H4zm4 14H6v-6h2zm2 2H8v-2h2zm0-2H8v-8h2zm10-4h2v-5h-2z',
    'M20 18H4v-2h16z',
  ],
  'settings-cog': [
    'M4 20h3v-2h4v4h2v-4h4v2h-2v4H9v-4H7v2H2v-5h2v3Zm18 2h-5v-2h3v-3h2v5ZM6 11H2v2h4v4H4v-2H0V9h4V7h2v4Zm14-2h4v6h-4v2h-2v-4h4v-2h-4V7h2v2Zm-6 7h-4v-2h4v2Zm-4-2H8v-4h2v4Zm6 0h-2v-4h2v4Zm-2-4h-4V8h4v2ZM7 4H4v3H2V2h5v2Zm8 0h2V2h5v5h-2V4h-3v2h-4V2h-2v4H7V4h2V0h6v4Z',
  ],
  target: [
    'M5 1h14v2H5zM3 3h2v2H3zm0 16h2v2H3zm16 0h2v2h-2zm0-16h2v2h-2zm2 2h2v14h-2zM5 21h14v2H5zM1 5h2v14H1zm8 0h6v2H9zM5 9h2v6H5zm4 8h6v2H9zm8-8h2v6h-2zm-6 0h2v2h-2zM7 7h2v2H7zm0 8h2v2H7zm8 0h2v2h-2zm0-8h2v2h-2zm-6 4h2v2H9zm2 2h2v2h-2zm2-2h2v2h-2z',
  ],
  trophy: [
    'M16 17H13V19H15V21H9V19H11V17H8V15H16V17ZM18 5H22V11H20V7H18V11H20V13H18V15H16V5H8V15H6V13H4V11H6V7H4V11H2V5H6V3H18V5Z',
  ],
  vibrate: [
    'M8 3h8v2H8zm0 16h8v2H8zM6 5h2v14H6zm10 0h2v14h-2zm-5 11h2v2h-2zm13-9h-2v2h2zM0 7h2v2H0zm22 2h-2v2h2zM2 9h2v2H2zm22 2h-2v2h2zM0 11h2v2H0zm22 2h-2v2h2zM2 13h2v2H2zm22 2h-2v2h2zM0 15h2v2H0z',
  ],
  'volume-2': [
    'M13 22h-2v-2H9v-2h2V6H9V4h2V2h2v20Zm-4-4H7v-2h2v2Zm10 0h-4v-2h4v2ZM7 10H5v4h2v2H3V8h4v2Zm14 6h-2V8h2v8Zm-4-2h-2v-4h2v4ZM9 8H7V6h2v2Zm10 0h-4V6h4v2Z',
  ],
  'volume-x': [
    'M13 22h-2v-2H9v-2h2V6H9V4h2V2h2zm-4-4H7v-2h2zm-2-8H5v4h2v2H3V8h4zm10 5h-2v-2h2v-2h-2V9h2v2h2v2h-2zm4 0h-2v-2h2zm0-4h-2V9h2zM9 8H7V6h2z',
  ],
  wind: [
    'M2 7h10v2H2zm10-4h2v4h-2zM7 1h5v2H7zM2 11h18v2H2zm18-4h2v4h-2zm-4-2h4v2h-4zM2 17h12v-2H2zm12 2h2v-2h-2zm-5 2h5v-2H9z',
  ],
} as const satisfies Record<string, readonly string[]>;

/** The name of an icon in `iconPaths`, as pixelarticons names it. */
export type IconName = keyof typeof iconPaths;

/** The side of the square grid every icon is drawn on. */
export const ICON_GRID_SIZE = 24;
