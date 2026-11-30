import { describe, expect, it } from '@jest/globals';

import { chaoticMode, classicMode, customMode } from '../../game/mode';
import { modeSummary } from '../modeSummary';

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
