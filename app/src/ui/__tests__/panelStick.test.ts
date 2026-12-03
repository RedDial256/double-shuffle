import { describe, expect, it } from '@jest/globals';

import { panelStickLayout } from '../panelStick';

const face = { left: 100, top: 10, size: 120 };
const faceBottom = face.top + face.size;
const faceCentreX = face.left + face.size / 2;

const innerWidth = (pull: number) => {
  const stick = panelStickLayout(pull, face);
  return stick.headWidth - stick.prong * 2;
};

describe('panelStickLayout', () => {
  it('wraps the cube at rest: a little wider, prongs beside the face', () => {
    const stick = panelStickLayout(0, face);
    expect(innerWidth(0)).toBeGreaterThan(face.size);
    expect(innerWidth(0)).toBeLessThan(face.size * 1.3);
    expect(stick.centreX).toBe(faceCentreX);
    // The prong tips rise above the face's bottom edge...
    expect(stick.headTop).toBeLessThan(faceBottom);
    // ...and the bar joining them stays below it.
    expect(stick.headTop + stick.headHeight - stick.prong).toBeGreaterThan(
      faceBottom
    );
  });

  it('comes back clear of the cube and grows bigger at full power', () => {
    const rest = panelStickLayout(0, face);
    const full = panelStickLayout(1, face);
    expect(full.headTop).toBeGreaterThan(faceBottom);
    expect(full.headWidth).toBeGreaterThan(rest.headWidth);
    expect(full.centreX).toBe(faceCentreX);
  });

  it('grows steadily with the pull', () => {
    const pulls = [0, 0.25, 0.5, 0.75, 1];
    const sticks = pulls.map((pull) => panelStickLayout(pull, face));
    sticks.slice(1).forEach((stick, index) => {
      const previous = sticks[index];
      expect(stick.headWidth).toBeGreaterThan(previous.headWidth);
      expect(stick.headHeight).toBeGreaterThan(previous.headHeight);
      expect(stick.shaftWidth).toBeGreaterThan(previous.shaftWidth);
      expect(stick.headTop).toBeGreaterThan(previous.headTop);
    });
  });

  it('clamps pulls outside 0 to 1', () => {
    expect(panelStickLayout(-1, face)).toEqual(panelStickLayout(0, face));
    expect(panelStickLayout(2, face)).toEqual(panelStickLayout(1, face));
  });
});
