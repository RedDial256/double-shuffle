/** Opacity levels for whole elements. For translucent fills use a colour token. */
export const opacity = {
  /** A hint behind the main mark, such as the spread cone under the aim line. */
  faint: 0.15,
  /** Something that no longer counts, such as a killed team's rack. */
  disabled: 0.3,
  /** Pushed into the background, such as cubes that did not score. */
  dimmed: 0.4,
  /** A button while a finger is on it. */
  pressed: 0.8,
  full: 1,
} as const;
