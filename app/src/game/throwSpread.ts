/**
 * How far a throw strays from the aim (docs/decisions.md D-32).
 *
 * In the Minecraft original a thrown block never goes exactly where it was
 * aimed. Here each throw draws one angle off the aim from a normal
 * distribution, at the moment it leaves the stick. The cube then travels
 * straight along that heading, and only a hit (a wall, a cube, a bumper, a
 * wind blast) changes its course.
 *
 * Most throws stay close to the aim: about two in three land within one
 * standard deviation (`config.throwSpreadSigmaDeg`) and nearly all within
 * two. The draw is clamped at `throwSpreadMaxSigmas` standard deviations, so
 * the cone the aim preview draws is a hard limit.
 *
 * Framework-free, like the rest of `game/`.
 */
import { config } from './config';

const FULL_TURN = 2 * Math.PI;
/** Smallest uniform draw, so the logarithm below stays finite. */
const SMALLEST_DRAW = 1e-12;

/** One standard deviation of the throw's angle, in radians. */
export const spreadSigma = (): number => {
  return (config.throwSpreadSigmaDeg * Math.PI) / 180;
};

/** Widest angle a throw can stray either side of the aim, in radians. */
export const spreadLimit = (): number => {
  return config.throwSpreadMaxSigmas * spreadSigma();
};

/**
 * A standard normal number (mean 0, standard deviation 1) from two uniform
 * draws in [0, 1), by the Box-Muller transform.
 */
export const standardNormal = (random: () => number): number => {
  const radiusDraw = Math.max(SMALLEST_DRAW, random());
  const angleDraw = random();
  return Math.sqrt(-2 * Math.log(radiusDraw)) * Math.cos(FULL_TURN * angleDraw);
};

/**
 * The angle a throw strays from the aim, in radians: normal around 0 and
 * clamped to `spreadLimit()`. Positive turns right of the aim (towards +X on
 * a straight throw).
 */
export const drawThrowDeviation = (random: () => number): number => {
  const limit = spreadLimit();
  const deviation = standardNormal(random) * spreadSigma();
  return Math.max(-limit, Math.min(limit, deviation));
};

/**
 * A random source under which every throw goes exactly where it was aimed,
 * for tests that aim at exact spots: a first draw of 1 makes the Box-Muller
 * radius, and so the deviation, 0.
 */
export const noSpread = () => 1;
