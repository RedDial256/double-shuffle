import { describe, expect, it } from '@jest/globals';

import { seededRandom } from '../bumpers';
import { yIceNear } from '../config';
import { GameEngine } from '../engine';
import { classicMode } from '../mode';
import {
  drawSlideWobble,
  slideHeading,
  slideOffset,
  slidePath,
  spreadAngle,
  spreadAt,
  steadySlide,
} from '../slideWobble';

const DT = 1 / 60;
const classicWithoutBumpers = { ...classicMode, bumpers: 0 };

/** Throw straight ahead and record the cube's path until it stops. */
function throwStraight(seed: number, power: number) {
  const engine = new GameEngine();
  engine.slideRandom = seededRandom(seed);
  engine.startMatch(classicWithoutBumpers);
  const cube = engine.liveCube;
  if (!cube) throw new Error('no cube racked');
  const startX = cube.x;
  const startY = cube.y;
  engine.launch(0, -1, power);
  const path: { along: number; across: number }[] = [];
  for (let elapsed = 0; engine.phase === 'sliding'; elapsed += DT) {
    if (elapsed > 30) throw new Error('the throw never stopped');
    engine.update(DT);
    path.push({ along: startY - cube.y, across: cube.x - startX });
  }
  return path;
}

describe('the wobble of a thrown cube', () => {
  it('never leaves the cone, for any wobble', () => {
    const random = seededRandom(7);
    for (let draw = 0; draw < 200; draw += 1) {
      const wobble = drawSlideWobble(random);
      for (let distance = 0; distance <= 40; distance += 0.25) {
        expect(Math.abs(slideOffset(wobble, distance))).toBeLessThanOrEqual(
          spreadAt(distance) + 1e-9
        );
      }
    }
  });

  it('starts on the aimed line and heading along it', () => {
    const wobble = drawSlideWobble(seededRandom(3));
    expect(slideOffset(wobble, 0)).toBe(0);
    expect(Math.abs(slideHeading(wobble, 0))).toBeLessThan(spreadAngle());
  });

  it('wobbles both ways across a long slide', () => {
    const wobble = { ...drawSlideWobble(seededRandom(11)), drift: 0 };
    const headings = Array.from({ length: 120 }, (_, step) =>
      slideHeading(wobble, step * 0.25)
    );
    expect(Math.max(...headings)).toBeGreaterThan(0);
    expect(Math.min(...headings)).toBeLessThan(0);
  });

  it('keeps a steady slide on the aimed line', () => {
    const path = slidePath(steadySlide, 30, 0.5);
    for (let index = 1; index < path.length; index += 2) {
      expect(path[index]).toBeCloseTo(0);
    }
  });

  it('repeats exactly under the same seed', () => {
    expect(throwStraight(42, 0.8)).toEqual(throwStraight(42, 0.8));
  });

  it('sends the same throw to different places under different seeds', () => {
    const landings = [1, 2, 3, 4, 5].map(
      (seed) => throwStraight(seed, 0.8).at(-1)?.across ?? 0
    );
    expect(new Set(landings.map((across) => across.toFixed(2))).size).toBe(5);
    expect(landings.some((across) => Math.abs(across) > 0.2)).toBe(true);
  });

  it('keeps the thrown cube inside the cone on the ice', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const point of throwStraight(seed, 1)) {
        // A little slack for the fixed physics step.
        expect(Math.abs(point.across)).toBeLessThanOrEqual(
          spreadAt(point.along) + 0.05
        );
      }
    }
  });

  it("doesn't change how far a throw goes", () => {
    const reaches = [1, 2, 3].map(
      (seed) => throwStraight(seed, 0.6).at(-1)?.along ?? 0
    );
    for (const reach of reaches) {
      expect(reach).toBeCloseTo(reaches[0], 0);
    }
    expect(reaches[0]).toBeLessThan(yIceNear());
  });
});
