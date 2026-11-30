import { describe, expect, it } from '@jest/globals';

import { classicMode } from '../../game/mode';
import { spriteSlots } from '../spriteSlots';

describe('spriteSlots', () => {
  it('matches the classic rules', () => {
    expect(spriteSlots(classicMode)).toEqual({
      cubes: 8,
      charges: 4,
      bumpers: 3,
    });
  });

  it('follows the cubes, wind charges and bumpers of the match', () => {
    const bigMatch = {
      ...classicMode,
      cubesPerRound: 6,
      windChargesPerThrow: 3,
      bumpers: 6,
    };
    expect(spriteSlots(bigMatch)).toEqual({
      cubes: 12,
      charges: 6,
      bumpers: 6,
    });
    const smallMatch = {
      ...classicMode,
      cubesPerRound: 2,
      windChargesPerThrow: 1,
      bumpers: 0,
    };
    expect(spriteSlots(smallMatch)).toEqual({
      cubes: 4,
      charges: 2,
      bumpers: 0,
    });
  });
});
