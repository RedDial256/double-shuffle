import { describe, expect, it } from '@jest/globals';

import { boardTouchAction } from '../boardTouch';

const liningUp = {
  sliding: false,
  canAim: true,
  throwView: 'board',
  boardTouchMode: 'throw',
} as const;

describe('boardTouchAction', () => {
  it('fires a wind charge while a cube slides, whatever the mode', () => {
    expect(
      boardTouchAction({ ...liningUp, sliding: true, canAim: false })
    ).toBe('wind-charge');
    expect(
      boardTouchAction({ ...liningUp, sliding: true, boardTouchMode: 'move' })
    ).toBe('wind-charge');
  });

  it('does nothing when nobody can throw', () => {
    expect(boardTouchAction({ ...liningUp, canAim: false })).toBe('none');
  });

  it('aims in the board view in throw mode', () => {
    expect(boardTouchAction(liningUp)).toBe('aim');
  });

  it('moves the cube in the board view in move mode', () => {
    expect(boardTouchAction({ ...liningUp, boardTouchMode: 'move' })).toBe(
      'place'
    );
  });

  it('always moves the cube in the stick view, where the panel throws', () => {
    expect(boardTouchAction({ ...liningUp, throwView: 'stick' })).toBe('place');
    expect(
      boardTouchAction({
        ...liningUp,
        throwView: 'stick',
        boardTouchMode: 'move',
      })
    ).toBe('place');
  });
});
