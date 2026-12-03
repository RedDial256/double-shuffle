import type { ThrowView } from './settingsStore';

/**
 * What a drag on the board does while the shooter lines up in the board
 * view: throw (pull back from the cube) or move the cube along the starting
 * line. A button next to the view toggle switches between them, so the
 * player always knows what a drag will do (docs/decisions.md D-36).
 */
export type BoardTouchMode = 'throw' | 'move';

/** What a new touch on the board starts. */
export type BoardTouchAction = 'wind-charge' | 'place' | 'aim' | 'none';

type BoardTouchContext = {
  /** A cube is sliding: a touch fires a wind charge. */
  sliding: boolean;
  /** The shooter is lining up and may throw. */
  canAim: boolean;
  throwView: ThrowView;
  boardTouchMode: BoardTouchMode;
};

/**
 * Picks what a touch on the board does. It depends only on the game's state
 * and the player's choices, never on where the finger lands, so a drag that
 * starts on the cube does the same as one that starts beside it.
 */
export const boardTouchAction = (
  context: BoardTouchContext
): BoardTouchAction => {
  if (context.sliding) return 'wind-charge';
  if (!context.canAim) return 'none';
  // In the stick view the throw happens in the panel, so the board only
  // lines the cube up.
  if (context.throwView === 'stick') return 'place';
  return context.boardTouchMode === 'move' ? 'place' : 'aim';
};
