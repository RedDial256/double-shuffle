/**
 * The wobble of a thrown cube (docs/decisions.md D-32).
 *
 * In the Minecraft original a sliding block never quite holds its line, so
 * the same throw doesn't land in the same place twice. Here each throw draws
 * a `SlideWobble`: a slow drift to one side plus a wiggle. Together they give
 * the cube's sideways offset from the aimed line at every distance along it,
 * and that offset never leaves a cone of `config.slideSpreadDeg` either side
 * of the aim. The aim preview draws the same cone, so what players see before
 * a throw is the whole range the cube can stray.
 *
 * Framework-free, like the rest of `game/`: the engine turns the offset into
 * a heading for the cube's velocity, and the board draws sample paths from
 * the same functions.
 */
import { config } from './config';

export interface SlideWobble {
  /** Side and strength of the drift, from -1 (full left) to 1 (full right). */
  drift: number;
  /** Wavelength of the long wiggle, in blocks. */
  longWavelength: number;
  longPhase: number;
  /** Wavelength of the short wiggle, in blocks. */
  shortWavelength: number;
  shortPhase: number;
}

/** A wobble that keeps the cube on the aimed line. */
export const steadySlide: Readonly<SlideWobble> = Object.freeze({
  drift: 0,
  longWavelength: 1,
  longPhase: 0,
  shortWavelength: 1,
  shortPhase: 0,
});

/** Share of the wiggle that comes from the long wave; the rest is the short one. */
const LONG_WIGGLE_SHARE = 0.65;
/** Step for the slope of the offset, in blocks. */
const SLOPE_STEP = 0.02;
const FULL_TURN = 2 * Math.PI;

const between = (range: { min: number; max: number }, random: () => number) =>
  range.min + (range.max - range.min) * random();

/** Draw the wobble for one throw. */
export function drawSlideWobble(random: () => number): SlideWobble {
  return {
    drift: 2 * random() - 1,
    longWavelength: between(config.slideLongWavelengthBlocks, random),
    longPhase: FULL_TURN * random(),
    shortWavelength: between(config.slideShortWavelengthBlocks, random),
    shortPhase: FULL_TURN * random(),
  };
}

/** Half-width of the cone at `distance` blocks along the aim. */
export function spreadAt(distance: number): number {
  return Math.max(0, distance) * Math.tan(spreadAngle());
}

/** Half-angle of the cone, in radians. */
export function spreadAngle(): number {
  return (config.slideSpreadDeg * Math.PI) / 180;
}

/**
 * Sideways offset from the aimed line, in blocks, after `distance` blocks of
 * slide. Positive is to the right of the aim (towards +X on a straight
 * throw). Always within `spreadAt(distance)`.
 */
export function slideOffset(
  wobble: Readonly<SlideWobble>,
  distance: number
): number {
  if (distance <= 0) return 0;
  const spread = spreadAt(distance);
  const driftShare = config.slideDriftShare;
  // The drift builds over the first few blocks instead of kicking in at the
  // throw: distance² / (distance + ramp) starts flat and never passes
  // `distance`.
  const ramp = config.slideDriftRampBlocks;
  const driftOffset =
    driftShare *
    wobble.drift *
    Math.tan(spreadAngle()) *
    ((distance * distance) / (distance + ramp));
  // The wiggle can't swing wider than its share of the cone (narrow near the
  // cube) nor than `slideWiggleBlocks` (so it doesn't zig-zag far away).
  // 1 - e^-x stays below both x and 1.
  const wiggleCap = config.slideWiggleBlocks;
  const wiggleWidth =
    wiggleCap * (1 - Math.exp(-((1 - driftShare) * spread) / wiggleCap));
  const wiggle =
    LONG_WIGGLE_SHARE *
      Math.sin(
        (FULL_TURN * distance) / wobble.longWavelength + wobble.longPhase
      ) +
    (1 - LONG_WIGGLE_SHARE) *
      Math.sin(
        (FULL_TURN * distance) / wobble.shortWavelength + wobble.shortPhase
      );
  // Start the wiggle from the aimed line: subtract where it would have been.
  const wiggleAtStart =
    LONG_WIGGLE_SHARE * Math.sin(wobble.longPhase) +
    (1 - LONG_WIGGLE_SHARE) * Math.sin(wobble.shortPhase);
  const wiggleOffset = (wiggleWidth * (wiggle - wiggleAtStart)) / 2;
  return driftOffset + wiggleOffset;
}

/**
 * Heading of the slide relative to the aim, in radians, after `distance`
 * blocks: the slope of `slideOffset`. Positive turns right of the aim.
 */
export function slideHeading(
  wobble: Readonly<SlideWobble>,
  distance: number
): number {
  const before = Math.max(0, distance - SLOPE_STEP);
  const after = distance + SLOPE_STEP;
  const slope =
    (slideOffset(wobble, after) - slideOffset(wobble, before)) /
    (after - before);
  return Math.atan(slope);
}

/**
 * Points along a wobbling slide, as [along, across] pairs in blocks from the
 * cube, every `step` blocks up to `length`. The aim preview draws these.
 */
export function slidePath(
  wobble: Readonly<SlideWobble>,
  length: number,
  step: number
): number[] {
  const points: number[] = [];
  for (let along = 0; along <= length; along += step) {
    points.push(along, slideOffset(wobble, along));
  }
  return points;
}
