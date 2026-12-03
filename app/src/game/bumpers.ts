/**
 * Random bumpers: blocks of ice that rise a level out of the neutral ice
 * for cubes to bounce off
 * (docs/decisions.md D-31). From the start of a match they keep popping up
 * and vanishing, each at a random spot for a random time, whoever's turn it
 * is, so there is no layout to learn.
 *
 * Framework-free and pure: the engine hands in its random source and what
 * is already on the ice, so tests can repeat a spawn exactly.
 */
import { config, halfWidth, yIceFar, yIceNear } from './config';

export type Bumper = {
  id: number;
  x: number;
  y: number;
  /** Half the side of the square block, in blocks. */
  halfSize: number;
  /** Seconds since it appeared. */
  age: number;
  /** Seconds it stays on the ice before it vanishes. */
  lifetime: number;
};

/** A spot already taken on the ice, such as a cube or another bumper. */
export type IceObstacle = {
  x: number;
  y: number;
  /** Distance from the centre that the obstacle reaches. */
  reach: number;
  /** Room a new bumper must leave between itself and this obstacle. */
  clearance: number;
};

/** A range of seconds, drawn at random between the two. */
export type SecondsRange = {
  min: number;
  max: number;
};

/** How many random tries to find a free spot before waiting for the next. */
const PLACEMENT_ATTEMPTS = 60;

/**
 * The part of the ice a bumper's centre may sit in: the neutral zone, kept
 * clear of the dividers on both sides and of the side walls.
 */
export const bumperArea = () => {
  const edgeGap = config.divider / 2 + config.bumperHalfSize;
  const scoringBandsDepth = config.band * 3;
  const wallGap = config.bumperWallGap + config.bumperHalfSize;
  return {
    minX: -halfWidth() + wallGap,
    maxX: halfWidth() - wallGap,
    minY: yIceFar() + scoringBandsDepth + edgeGap,
    maxY: yIceNear() - scoringBandsDepth - edgeGap,
  };
};

/** A number of seconds from `range.min` to `range.max`. */
export const drawSeconds = (
  range: Readonly<SecondsRange>,
  random: () => number
) => range.min + random() * (range.max - range.min);

/**
 * Finds a random free spot for a new bumper in the neutral zone, or null if
 * the ice is too crowded right now. The spot leaves each obstacle's
 * clearance free, so a bumper never appears on or next to a cube.
 */
export const findBumperSpot = (
  random: () => number,
  obstacles: readonly IceObstacle[] = []
): { x: number; y: number } | null => {
  const area = bumperArea();
  // A square block reaches furthest at its corners.
  const reach = bumperReach(config.bumperHalfSize);
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
    const spot = {
      x: area.minX + random() * (area.maxX - area.minX),
      y: area.minY + random() * (area.maxY - area.minY),
    };
    const isFree = obstacles.every(
      (obstacle) =>
        Math.hypot(obstacle.x - spot.x, obstacle.y - spot.y) >=
        obstacle.reach + reach + obstacle.clearance
    );
    if (isFree) return spot;
  }
  return null;
};

/** Distance from a point to the nearest part of a bumper, 0 inside it. */
export const distanceToBumper = (
  bumper: Readonly<Bumper>,
  pointX: number,
  pointY: number
): number => {
  const outsideX = Math.max(0, Math.abs(pointX - bumper.x) - bumper.halfSize);
  const outsideY = Math.max(0, Math.abs(pointY - bumper.y) - bumper.halfSize);
  return Math.hypot(outsideX, outsideY);
};

/**
 * Whether the straight line from one point to another passes through a
 * bumper, for a wind blast that a bumper stands in the way of. Uses the slab
 * test on the bumper's square.
 */
export const bumperBlocks = (
  bumper: Readonly<Bumper>,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): boolean => {
  let enter = 0;
  let leave = 1;
  const axes = [
    [fromX, toX - fromX, bumper.x],
    [fromY, toY - fromY, bumper.y],
  ] as const;
  for (const [start, delta, centre] of axes) {
    const low = centre - bumper.halfSize;
    const high = centre + bumper.halfSize;
    if (Math.abs(delta) < 1e-9) {
      if (start < low || start > high) return false;
      continue;
    }
    const first = (low - start) / delta;
    const second = (high - start) / delta;
    enter = Math.max(enter, Math.min(first, second));
    leave = Math.min(leave, Math.max(first, second));
    if (enter > leave) return false;
  }
  return true;
};

/** Distance from a bumper's centre to its corners. */
export const bumperReach = (halfSize: number) => halfSize * Math.SQRT2;

/**
 * How big a bumper looks, 0 to 1: it grows in when it appears and shrinks
 * away before it vanishes, so its arrival and departure can be seen.
 */
export const bumperScale = (bumper: Readonly<Bumper>): number => {
  const fade = config.bumperFadeSeconds;
  const growing = bumper.age / fade;
  const shrinking = (bumper.lifetime - bumper.age) / fade;
  return Math.max(0, Math.min(1, growing, shrinking));
};

/**
 * A small seeded random source (mulberry32), for tests and for replaying a
 * match. Returns numbers from 0 (included) to 1 (excluded).
 */
export const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};
