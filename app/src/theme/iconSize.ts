/**
 * Icon sizes in density independent pixels. Icons are drawn on a 24 × 24
 * pixel grid, so every size is a multiple of half the grid (12) and each pixel
 * of an icon covers a whole number of density independent pixels, which
 * keeps it sharp (D-38).
 */
export const iconSize = {
  /**
   * Small marks in the HUD, beside score lights and rack cubes. One pixel of
   * the icon is one density independent pixel.
   */
  sm: 12,
  /** Beside a button label or a line of text. The default. */
  md: 24,
  /** Above a label, or on its own in a larger button. */
  lg: 36,
  /** A headline moment, such as the winner. */
  xl: 48,
} as const;

export type IconSizeToken = keyof typeof iconSize;
