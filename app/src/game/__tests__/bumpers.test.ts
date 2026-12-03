import { describe, expect, it } from '@jest/globals';

import type { Bumper } from '../bumpers';
import {
  bumperArea,
  bumperBlocks,
  bumperReach,
  bumperScale,
  distanceToBumper,
  findBumperSpot,
  seededRandom,
} from '../bumpers';
import {
  config,
  farBandBoundaries,
  halfWidth,
  isOnDivider,
  nearBandBoundaries,
  yIceNear,
} from '../config';
import { GameEngine } from '../engine';
import type { GameMode } from '../mode';
import { chaoticMode, classicMode, customMode } from '../mode';
import { noSpread } from '../throwSpread';

const DT = 1 / 60;
const CUBE_REACH = 0.5 * Math.SQRT2;

const runWhile = (
  engine: GameEngine,
  keepGoing: (engine: GameEngine) => boolean,
  maxSeconds = 60
) => {
  for (let elapsed = 0; elapsed < maxSeconds; elapsed += DT) {
    if (!keepGoing(engine)) return;
    engine.update(DT);
  }
  throw new Error(`timed out in phase ${engine.phase}`);
};

const runFor = (
  engine: GameEngine,
  seconds: number,
  onStep: (engine: GameEngine) => void = () => {}
) => {
  for (let elapsed = 0; elapsed < seconds; elapsed += DT) {
    engine.update(DT);
    onStep(engine);
  }
};

const seededEngine = (mode: Readonly<GameMode>, seed: number) => {
  const engine = new GameEngine();
  // Throws go exactly where they are aimed (D-32).
  engine.spreadRandom = noSpread;
  engine.bumperRandom = seededRandom(seed);
  engine.startMatch(mode);
  return engine;
};

describe('finding a spot for a bumper', () => {
  it('keeps every bumper in the neutral zone, off the dividers and walls', () => {
    const neutralFar = farBandBoundaries()[2];
    const neutralNear = nearBandBoundaries()[2];
    const random = seededRandom(1);
    for (let attempt = 0; attempt < 500; attempt++) {
      const spot = findBumperSpot(random)!;
      const top = spot.y - config.bumperHalfSize;
      const bottom = spot.y + config.bumperHalfSize;
      expect(top).toBeGreaterThan(neutralFar + config.divider / 2);
      expect(bottom).toBeLessThan(neutralNear - config.divider / 2);
      expect(bottom).toBeLessThan(yIceNear());
      expect(isOnDivider(top)).toBe(false);
      expect(isOnDivider(bottom)).toBe(false);
      expect(Math.abs(spot.x) + config.bumperHalfSize).toBeLessThan(
        halfWidth()
      );
    }
  });

  it('leaves the clearance free around each obstacle', () => {
    const area = bumperArea();
    const cube = {
      x: (area.minX + area.maxX) / 2,
      y: (area.minY + area.maxY) / 2,
      reach: CUBE_REACH,
      clearance: config.bumperCubeClearance,
    };
    const random = seededRandom(2);
    for (let attempt = 0; attempt < 500; attempt++) {
      const spot = findBumperSpot(random, [cube]);
      if (!spot) continue;
      const gap =
        Math.hypot(spot.x - cube.x, spot.y - cube.y) -
        cube.reach -
        bumperReach(config.bumperHalfSize);
      expect(gap).toBeGreaterThanOrEqual(config.bumperCubeClearance);
    }
  });

  it('gives up when the ice is too crowded', () => {
    const area = bumperArea();
    const everything = {
      x: (area.minX + area.maxX) / 2,
      y: (area.minY + area.maxY) / 2,
      reach: 100,
      clearance: 0,
    };
    expect(findBumperSpot(seededRandom(3), [everything])).toBeNull();
  });

  it('repeats the same spot from the same seed', () => {
    expect(findBumperSpot(seededRandom(7))).toEqual(
      findBumperSpot(seededRandom(7))
    );
    expect(findBumperSpot(seededRandom(7))).not.toEqual(
      findBumperSpot(seededRandom(8))
    );
  });
});

describe('bumperBlocks', () => {
  const bumper: Bumper = {
    id: 0,
    x: 0,
    y: 0,
    halfSize: 0.5,
    age: 0,
    lifetime: 5,
  };

  it('sees a bumper standing on the line between two points', () => {
    expect(bumperBlocks(bumper, -3, 0, 3, 0)).toBe(true);
    expect(bumperBlocks(bumper, -2, -2, 2, 2)).toBe(true);
  });

  it('ignores a bumper beside the line or beyond its end', () => {
    expect(bumperBlocks(bumper, -3, 1, 3, 1)).toBe(false);
    expect(bumperBlocks(bumper, -3, 0, -1, 0)).toBe(false);
  });
});

describe('bumperScale', () => {
  const bumper = (age: number): Bumper => ({
    id: 0,
    x: 0,
    y: 0,
    halfSize: config.bumperHalfSize,
    age,
    lifetime: 5,
  });

  it('grows in, stays full size, then shrinks away', () => {
    expect(bumperScale(bumper(0))).toBe(0);
    expect(bumperScale(bumper(config.bumperFadeSeconds / 2))).toBeCloseTo(0.5);
    expect(bumperScale(bumper(2.5))).toBe(1);
    expect(bumperScale(bumper(5 - config.bumperFadeSeconds / 2))).toBeCloseTo(
      0.5
    );
    expect(bumperScale(bumper(5))).toBe(0);
  });
});

describe('bumpers in a match', () => {
  it('never appear in a mode with bumpers off', () => {
    const engine = seededEngine(customMode({ bumpers: 0 }), 1);
    runFor(engine, 10, (game) => expect(game.bumpers).toEqual([]));
  });

  it('start appearing as soon as the match starts', () => {
    const engine = seededEngine(classicMode, 1);
    runFor(engine, 0.1);
    expect(engine.bumpers.length).toBeGreaterThan(0);
  });

  it('keep changing while a player aims, up to the mode’s count', () => {
    for (const mode of [classicMode, chaoticMode]) {
      const engine = seededEngine(mode, 4);
      const seen = new Set<number>();
      let most = 0;
      runFor(engine, 40, (game) => {
        expect(game.phase).toBe('aiming');
        for (const bumper of game.bumpers) seen.add(bumper.id);
        most = Math.max(most, game.bumpers.length);
      });
      expect(most).toBe(mode.bumpers);
      // Each one lasts at most 10 s, so 40 s brings many new ones.
      expect(seen.size).toBeGreaterThan(mode.bumpers * 3);
    }
  });

  it('vanish when their time is up', () => {
    const engine = seededEngine(classicMode, 5);
    runFor(engine, 0.1);
    const firstIds = engine.bumpers.map((bumper) => bumper.id);
    runFor(engine, config.bumperLifetimeSeconds.max + 0.1);
    const ids = engine.bumpers.map((bumper) => bumper.id);
    for (const id of firstIds) expect(ids).not.toContain(id);
  });

  it(`never appear within ${config.bumperCubeClearance} blocks of a cube`, () => {
    const engine = seededEngine(chaoticMode, 6);
    const checked = new Set<number>();
    const checkNewBumpers = (game: GameEngine) => {
      for (const bumper of game.bumpers) {
        if (checked.has(bumper.id)) continue;
        checked.add(bumper.id);
        for (const cube of game.cubes.filter((one) => game.isOnBoard(one))) {
          const gap =
            Math.hypot(bumper.x - cube.x, bumper.y - cube.y) -
            CUBE_REACH -
            bumperReach(bumper.halfSize);
          expect(gap).toBeGreaterThanOrEqual(config.bumperCubeClearance);
        }
      }
    };
    // Leave cubes all over the ice, then watch the bumpers that follow.
    for (let throwIndex = 0; throwIndex < 6; throwIndex++) {
      engine.placeCubeAtX(((throwIndex % 3) - 1) * 2);
      engine.launch(0, -1, 0.35 + throwIndex * 0.08);
      runWhile(engine, (game) => {
        checkNewBumpers(game);
        return game.phase === 'sliding' || game.phase === 'resolving';
      });
      runFor(engine, 3, checkNewBumpers);
    }
    expect(checked.size).toBeGreaterThan(10);
  });

  it('are all taken away when a new match starts', () => {
    const engine = seededEngine(chaoticMode, 7);
    runFor(engine, 5);
    const oldIds = engine.bumpers.map((bumper) => bumper.id);
    engine.restart();
    expect(engine.bumpers).toEqual([]);
    runFor(engine, 0.1);
    for (const bumper of engine.bumpers) {
      expect(oldIds).not.toContain(bumper.id);
    }
  });

  it('stops a cube thrown straight at a bumper', () => {
    const engine = seededEngine(classicMode, 11);
    runFor(engine, 0.1);
    // Line up with the nearest bumper and keep it there for the throw.
    const target = [...engine.bumpers].sort(
      (first, second) => second.y - first.y
    )[0];
    target.lifetime = 1000;
    const throwAt = (game: GameEngine) => {
      game.placeCubeAtX(target.x);
      const cube = game.liveCube!;
      game.launch(0, -1, 0.8);
      runWhile(game, (state) => state.phase === 'sliding');
      return cube;
    };
    // Without bumpers the same throw slides past the bumper's spot.
    const freeCube = throwAt(seededEngine(customMode({ bumpers: 0 }), 11));
    expect(freeCube.y).toBeLessThan(target.y - target.halfSize);
    // With it, the cube bounces off its near face and stays short of it.
    const blockedCube = throwAt(engine);
    expect(blockedCube.y).toBeGreaterThan(target.y + target.halfSize);
  });

  it('bursts a wind charge that runs into a bumper', () => {
    const engine = seededEngine(chaoticMode, 2);
    runFor(engine, 0.1);
    const bumper = engine.bumpers[0];
    bumper.lifetime = 1000;
    engine.launch(0, -1, 0.2);
    expect(engine.fireWindChargeNear(-halfWidth(), bumper.y)).toBe(true);
    const charge = engine.charges[0];
    runWhile(engine, () => !charge.exploded, 5);
    // It goes off against the bumper's near face, never inside or past it.
    expect(charge.blastX).toBeLessThan(bumper.x - bumper.halfSize);
    expect(distanceToBumper(bumper, charge.blastX, charge.blastY)).toBeLessThan(
      config.windTriggerDistance
    );
  });

  describe('a bumper between a blast and a cube', () => {
    /** Red's cube stops mid-ice; a charge then flies straight at it. */
    const blastAheadOfStoppedCube = (withBumper: boolean) => {
      const engine = seededEngine(customMode({ bumpers: 0 }), 3);
      const red = engine.liveCube!;
      engine.launch(0, -1, 0.4);
      runWhile(engine, (game) => game.phase !== 'aiming');
      expect(red.state).toBe('settled');
      if (withBumper) {
        // Stands right between the blast and the cube.
        engine.bumpers.push({
          id: -1,
          x: red.x,
          y: red.y - 1.2,
          halfSize: config.bumperHalfSize,
          age: 1,
          lifetime: 1000,
        });
      }
      engine.placeCubeAtX(5);
      engine.launch(0, -1, 0.3);
      const charge = {
        x: red.x,
        y: red.y - 2.3,
        // Heading straight for the cube.
        dx: 0,
        dy: 1,
        travelled: 0,
        exploded: false,
        flash: 0,
        blastX: 0,
        blastY: 0,
      };
      engine.charges.push(charge);
      const stoppedAt = red.y;
      runWhile(engine, (game) => game.phase === 'sliding');
      return { red, stoppedAt, charge };
    };

    it('takes the blast for the cube', () => {
      const { red, stoppedAt, charge } = blastAheadOfStoppedCube(true);
      // The charge went off against the bumper, short of the cube.
      expect(charge.exploded).toBe(true);
      expect(charge.blastY).toBeLessThan(stoppedAt - 1.7);
      expect(red.blastedFor).toBe(0);
      expect(red.y).toBeCloseTo(stoppedAt, 5);
    });

    it('lets the blast through when the bumper is not there', () => {
      const { red, stoppedAt } = blastAheadOfStoppedCube(false);
      expect(red.y).toBeGreaterThan(stoppedAt + 1);
    });
  });
});
