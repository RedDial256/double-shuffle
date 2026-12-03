import { describe, expect, it } from '@jest/globals';

import { chaoticMode, classicMode, customMode } from '../../game/mode';
import { modeSummary, modeSummaryItems } from '../modeSummary';

describe('modeSummary', () => {
  it('describes the Classic rules', () => {
    expect(modeSummary(classicMode)).toBe(
      '4 cubes each, first to 15, 2 wind charges, 3 bumpers'
    );
  });

  it('uses the singular for one wind charge and one bumper', () => {
    expect(
      modeSummary(customMode({ windChargesPerThrow: 1, bumpers: 1 }))
    ).toBe('4 cubes each, first to 15, 1 wind charge, 1 bumper');
  });

  it('leaves bumpers out when a mode has none', () => {
    expect(modeSummary(customMode({ bumpers: 0 }))).toBe(
      '4 cubes each, first to 15, 2 wind charges'
    );
    expect(modeSummary(chaoticMode)).toBe(
      '4 cubes each, first to 15, 3 wind charges, 5 bumpers'
    );
  });
});

describe('modeSummaryItems', () => {
  it('pairs an icon with each number of the Classic rules', () => {
    expect(
      modeSummaryItems(classicMode).map(({ icon, value }) => [icon, value])
    ).toEqual([
      ['cube', 4],
      ['trophy', 15],
      ['wind', 2],
      ['box', 3],
    ]);
  });

  it('leaves the bumper out when a mode has none', () => {
    expect(
      modeSummaryItems(customMode({ bumpers: 0 })).map((item) => item.icon)
    ).toEqual(['cube', 'trophy', 'wind']);
  });
});
