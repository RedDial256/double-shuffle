import { describe, expect, it } from '@jest/globals';

import { spacing } from '../../theme';
import { panelStickLayout } from '../panelStick';

const face = { left: 100, top: 10, size: 120 };
const faceBottom = face.top + face.size;
const faceCentreX = face.left + face.size / 2;
const hitCentreX = 130;

const innerWidth = (pull: number) => {
  const stick = panelStickLayout(pull, face, hitCentreX);
  return stick.headWidth - stick.prong * 2;
};

describe('panelStickLayout', () => {
  it('rests just under the face, narrower than it, under the hit point', () => {
    const stick = panelStickLayout(0, face, hitCentreX);
    expect(stick.headTop).toBe(faceBottom + spacing['2xs']);
    expect(stick.headWidth).toBeLessThan(face.size);
    expect(stick.centreX).toBe(hitCentreX);
  });

  it('wraps the cube at full power: a little wider, prongs beside the face', () => {
    const stick = panelStickLayout(1, face, hitCentreX);
    expect(innerWidth(1)).toBeGreaterThan(face.size);
    expect(innerWidth(1)).toBeLessThan(face.size * 1.2);
    expect(stick.centreX).toBe(faceCentreX);
    // The prong tips rise above the face's bottom edge...
    expect(stick.headTop).toBeLessThan(faceBottom);
    // ...and the bar joining them stays below it.
    expect(stick.headTop + stick.headHeight - stick.prong).toBeGreaterThan(
      faceBottom
    );
  });

  it('grows steadily with the pull', () => {
    const pulls = [0, 0.25, 0.5, 0.75, 1];
    const sticks = pulls.map((pull) =>
      panelStickLayout(pull, face, hitCentreX)
    );
    sticks.slice(1).forEach((stick, index) => {
      const previous = sticks[index];
      expect(stick.headWidth).toBeGreaterThan(previous.headWidth);
      expect(stick.headHeight).toBeGreaterThan(previous.headHeight);
      expect(stick.shaftWidth).toBeGreaterThan(previous.shaftWidth);
      // The head comes back: its bottom moves down the screen.
      expect(stick.headTop + stick.headHeight).toBeGreaterThan(
        previous.headTop + previous.headHeight
      );
    });
  });

  it('clamps pulls outside 0 to 1', () => {
    expect(panelStickLayout(-1, face, hitCentreX)).toEqual(
      panelStickLayout(0, face, hitCentreX)
    );
    expect(panelStickLayout(2, face, hitCentreX)).toEqual(
      panelStickLayout(1, face, hitCentreX)
    );
  });
});
