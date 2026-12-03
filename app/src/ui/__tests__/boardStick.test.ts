import { describe, expect, it } from '@jest/globals';

import { boardStickOutline, boardStickShape } from '../boardStick';

/** A cube is one block wide, so its faces are half a block from its centre. */
const CUBE_HALF = 0.5;

const tipDistance = (pull: number) => {
  const shape = boardStickShape(pull);
  return shape.baseDistance - shape.prongLength;
};

describe('boardStickShape', () => {
  it('rests narrower than the cube, with the prong tips on its back face', () => {
    const shape = boardStickShape(0);
    expect(shape.innerWidth).toBeLessThan(1);
    expect(tipDistance(0)).toBeCloseTo(CUBE_HALF);
  });

  it('wraps the cube at full power: a little wider, prongs past its back face', () => {
    const shape = boardStickShape(1);
    expect(shape.innerWidth).toBeGreaterThan(1);
    expect(shape.innerWidth).toBeLessThan(1.5);
    expect(tipDistance(1)).toBeLessThan(CUBE_HALF);
  });

  it('comes back and grows steadily with the pull', () => {
    const pulls = [0, 0.25, 0.5, 0.75, 1];
    const shapes = pulls.map(boardStickShape);
    shapes.slice(1).forEach((shape, index) => {
      const previous = shapes[index];
      expect(shape.baseDistance).toBeGreaterThan(previous.baseDistance);
      expect(shape.innerWidth).toBeGreaterThan(previous.innerWidth);
      expect(shape.prongLength).toBeGreaterThan(previous.prongLength);
    });
  });

  it('clamps pulls outside 0 to 1', () => {
    expect(boardStickShape(-1)).toEqual(boardStickShape(0));
    expect(boardStickShape(2)).toEqual(boardStickShape(1));
  });
});

describe('boardStickOutline', () => {
  it('draws a U open towards the cube and a shaft behind it', () => {
    const shape = boardStickShape(1);
    const { head, shaft } = boardStickOutline(shape);
    expect(head).toHaveLength(8);
    expect(shaft).toHaveLength(4);
    const nearest = Math.min(...head.map((point) => point.back));
    const widest = Math.max(...head.map((point) => Math.abs(point.across)));
    expect(nearest).toBeCloseTo(tipDistance(1));
    expect(widest).toBeCloseTo(shape.innerWidth / 2 + shape.prongThickness);
    const shaftStart = Math.min(...shaft.map((point) => point.back));
    expect(shaftStart).toBeCloseTo(shape.baseDistance + shape.prongThickness);
  });
});
