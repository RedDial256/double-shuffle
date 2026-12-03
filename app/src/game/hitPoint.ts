import { config } from './config';

/**
 * Where the shuffle stick hits the cube's face, seen from behind the cube
 * (docs/decisions.md D-30). Any point on the face can be hit; each axis runs
 * from -1 to 1, with 0 at the centre:
 *
 *  - horizontal: -1 is the left edge, 1 the right edge. A hit left of centre
 *    sends the cube right, and a hit right of centre sends it left, more so
 *    the further out it is.
 *  - vertical: -1 is the top edge, 1 the bottom edge. A hit above the centre
 *    drives the cube down into the ice: a "low" shot that grips (more
 *    friction, shorter, easier to judge). A hit below lifts it: the cube
 *    skims with little friction for a short distance, then slides as normal.
 *    Both grow with the distance from the centre.
 */
export type HitPoint = {
  horizontal: number;
  vertical: number;
};

export const centreHit: Readonly<HitPoint> = Object.freeze({
  horizontal: 0,
  vertical: 0,
});

const clampAxis = (value: number) => Math.max(-1, Math.min(1, value));

/** The same point, kept on the face. */
export const clampHitPoint = (point: HitPoint): HitPoint => ({
  horizontal: clampAxis(point.horizontal),
  vertical: clampAxis(point.vertical),
});

export type ShotGrip = 'low' | 'standard' | 'lifted';

/**
 * How far above or below the centre a hit has to be before it counts as a
 * low or a lifted shot in words. The physics scale smoothly from the centre.
 */
const GRIP_NAME_THRESHOLD = 1 / 3;

export type HitShot = {
  /** Turn from the aimed direction, in radians. Positive turns right (+x). */
  angle: number;
  /** Power after the hit, 0 to 1. */
  power: number;
  grip: ShotGrip;
  /** Multiplier on the ice's damping for the whole slide. */
  dampScale: number;
  /** Blocks the cube skims with almost no friction before it grips. */
  skimBlocks: number;
};

/** 0 at the centre of the face, 1 at a corner. */
export const hitOffCentre = (point: HitPoint) =>
  Math.min(1, Math.hypot(point.horizontal, point.vertical) / Math.SQRT2);

/** The grip a hit point gives, in words. */
export const gripOf = (point: HitPoint): ShotGrip => {
  if (point.vertical <= -GRIP_NAME_THRESHOLD) return 'low';
  if (point.vertical >= GRIP_NAME_THRESHOLD) return 'lifted';
  return 'standard';
};

/**
 * What a hit does to the throw. `random` returns numbers in [0, 1), like
 * `Math.random`; the further the hit is from the centre, the more it wobbles
 * the angle and the power, so edge hits are riskier.
 */
export const shotFromHit = (
  hitPoint: HitPoint,
  power: number,
  random: () => number
): HitShot => {
  const point = clampHitPoint(hitPoint);
  const offCentre = hitOffCentre(point);
  // Centred noise in [-1, 1), scaled by how far off centre the hit was.
  const wobble = () => (random() * 2 - 1) * offCentre;
  const toRadians = Math.PI / 180;

  const angle =
    (-point.horizontal * config.hitAngleDeg +
      wobble() * config.hitJitterAngleDeg) *
    toRadians;
  const wobbledPower = Math.max(
    0,
    Math.min(1, power * (1 + wobble() * config.hitJitterPower))
  );

  const above = Math.max(0, -point.vertical);
  const below = Math.max(0, point.vertical);
  return {
    angle,
    power: wobbledPower,
    grip: gripOf(point),
    dampScale: 1 + above * (config.lowShotDampScale - 1),
    skimBlocks: below * config.liftedSkimBlocks,
  };
};
