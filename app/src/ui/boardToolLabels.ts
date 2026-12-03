/**
 * The labels of the buttons that float over the board, two short lines each.
 * Every button is sized for the widest of them, so they all share one width
 * and none changes size when its label does (D-36).
 */
export const boardToolLabels = {
  boardAim: ['Board', 'aim'],
  stickView: ['Stick', 'view'],
  moveCube: ['Move', 'cube'],
} as const satisfies Record<string, readonly [string, string]>;

export type BoardToolLabel =
  (typeof boardToolLabels)[keyof typeof boardToolLabels];
