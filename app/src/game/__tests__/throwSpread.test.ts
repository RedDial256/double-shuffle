import { describe, expect, it } from '@jest/globals';

import { seededRandom } from '../bumpers';
import { GameEngine } from '../engine';
import { classicMode } from '../mode';
import {
  drawThrowDeviation,
  spreadLimit,
  spreadSigma,
  standardNormal,
} from '../throwSpread';

const DT = 1 / 60;
const classicWithoutBumpers = { ...classicMode, bumpers: 0 };

/** Throw straight ahead and record the cube's path until it stops. */
const throwStraight = (seed: number, power: number) => {
  const engine = new GameEngine();
  engine.spreadRandom = seededRandom(seed);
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
  return { path, deviation: engine.lastDeviation };
};

describe('the spread of a throw', () => {
  it('draws normal numbers with mean 0 and standard deviation 1', () => {
    const random = seededRandom(5);
    const draws = Array.from({ length: 20000 }, () => standardNormal(random));
    const mean = draws.reduce((sum, draw) => sum + draw, 0) / draws.length;
    const variance =
      draws.reduce((sum, draw) => sum + (draw - mean) ** 2, 0) / draws.length;
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(Math.sqrt(variance)).toBeCloseTo(1, 1);
    const withinOneSigma =
      draws.filter((draw) => Math.abs(draw) <= 1).length / draws.length;
    expect(withinOneSigma).toBeCloseTo(0.683, 1);
  });

  it('never strays past the cone', () => {
    const random = seededRandom(9);
    for (let draw = 0; draw < 5000; draw += 1) {
      expect(Math.abs(drawThrowDeviation(random))).toBeLessThanOrEqual(
        spreadLimit()
      );
    }
    expect(spreadLimit()).toBeGreaterThan(spreadSigma());
  });

  it('goes straight on the drawn heading after the throw', () => {
    const { path, deviation } = throwStraight(3, 0.7);
    expect(deviation).not.toBe(0);
    for (const point of path.slice(1)) {
      if (point.along < 0.5) continue;
      expect(point.across / point.along).toBeCloseTo(Math.tan(deviation), 3);
    }
  });

  it('repeats exactly under the same seed', () => {
    expect(throwStraight(42, 0.8)).toEqual(throwStraight(42, 0.8));
  });

  it('sends the same throw to different places under different seeds', () => {
    const landings = [1, 2, 3, 4, 5].map(
      (seed) => throwStraight(seed, 0.8).path.at(-1)?.across ?? 0
    );
    expect(new Set(landings.map((across) => across.toFixed(2))).size).toBe(5);
  });

  it("doesn't change how far a throw goes", () => {
    const travelled = [1, 2, 3].map((seed) => {
      const last = throwStraight(seed, 0.6).path.at(-1);
      return Math.hypot(last?.along ?? 0, last?.across ?? 0);
    });
    for (const distance of travelled) {
      expect(distance).toBeCloseTo(travelled[0], 1);
    }
  });
});
