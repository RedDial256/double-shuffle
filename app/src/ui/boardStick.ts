/**
 * The shuffle stick drawn behind the cube in board aim, seen from above. Its
 * head is open towards the cube, like the stick in the throw panel. Sizes are
 * in blocks (a cube is 1 block wide) and depend on how far the shooter has
 * pulled back, from 0 (at rest) to 1 (full power).
 *
 * At rest the head is narrower than the cube and its prong tips touch the
 * cube's back face. As the pull builds the stick comes back and grows, so it
 * looks like it is lifted towards the shooter. At full power it is a little
 * wider than the cube and its prongs reach past the cube's back face, either
 * side of it, so the head wraps the cube.
 */
export type BoardStickShape = {
  /** Gap between the two prongs. */
  innerWidth: number;
  /** Thickness of the prongs and of the bar that joins them. */
  prongThickness: number;
  /** Length of the prongs, measured on their inner side. */
  prongLength: number;
  /** From the cube's centre back to the inner side of the joining bar. */
  baseDistance: number;
  shaftWidth: number;
  /** Long enough to run off the bottom of the board. */
  shaftLength: number;
};

const REST: BoardStickShape = {
  innerWidth: 0.7,
  prongThickness: 0.14,
  prongLength: 0.3,
  baseDistance: 0.8,
  shaftWidth: 0.28,
  shaftLength: 5,
};

const FULL_PULL: BoardStickShape = {
  innerWidth: 1.2,
  prongThickness: 0.2,
  prongLength: 1,
  baseDistance: 1.3,
  shaftWidth: 0.4,
  shaftLength: 5,
};

/** How long the stick takes to strike forward when the cube is thrown, in ms. */
export const STICK_STRIKE_MS = 90;
/** How long it takes to fade once it has struck, in ms. */
export const STICK_FADE_MS = 220;
/** How long it takes to ease back to rest when a pull is undone, in ms. */
export const STICK_RETURN_MS = 160;

/** The stick's shape for a pull from 0 (at rest) to 1 (full power). */
export const boardStickShape = (pull: number): BoardStickShape => {
  'worklet';
  const share = Math.max(0, Math.min(1, pull));
  const blend = (rest: number, full: number) => rest + (full - rest) * share;
  return {
    innerWidth: blend(REST.innerWidth, FULL_PULL.innerWidth),
    prongThickness: blend(REST.prongThickness, FULL_PULL.prongThickness),
    prongLength: blend(REST.prongLength, FULL_PULL.prongLength),
    baseDistance: blend(REST.baseDistance, FULL_PULL.baseDistance),
    shaftWidth: blend(REST.shaftWidth, FULL_PULL.shaftWidth),
    shaftLength: blend(REST.shaftLength, FULL_PULL.shaftLength),
  };
};

/** A point beside the aim line: `across` to its right, `back` behind the cube. */
export type StickPoint = { across: number; back: number };

/**
 * Outlines of the stick's head (a U open towards the cube) and of its shaft,
 * in the stick's own frame: `across` the aim line and `back` from the cube's
 * centre, away from where the throw goes.
 */
export const boardStickOutline = (
  shape: BoardStickShape
): { head: StickPoint[]; shaft: StickPoint[] } => {
  'worklet';
  const innerHalf = shape.innerWidth / 2;
  const outerHalf = innerHalf + shape.prongThickness;
  const tipBack = shape.baseDistance - shape.prongLength;
  const baseOuterBack = shape.baseDistance + shape.prongThickness;
  const shaftHalf = shape.shaftWidth / 2;
  return {
    head: [
      { across: -outerHalf, back: tipBack },
      { across: -innerHalf, back: tipBack },
      { across: -innerHalf, back: shape.baseDistance },
      { across: innerHalf, back: shape.baseDistance },
      { across: innerHalf, back: tipBack },
      { across: outerHalf, back: tipBack },
      { across: outerHalf, back: baseOuterBack },
      { across: -outerHalf, back: baseOuterBack },
    ],
    shaft: [
      { across: -shaftHalf, back: baseOuterBack },
      { across: shaftHalf, back: baseOuterBack },
      { across: shaftHalf, back: baseOuterBack + shape.shaftLength },
      { across: -shaftHalf, back: baseOuterBack + shape.shaftLength },
    ],
  };
};
