import { spacing } from '../theme';

/** Where the cube's face sits in the throw panel, in pixels. */
export type PanelFace = { left: number; top: number; size: number };

/** Where to draw the stick in the throw panel, in pixels. */
export type PanelStickLayout = {
  /** Middle of the head and the shaft. */
  centreX: number;
  /** Top of the prongs. */
  headTop: number;
  /** Outer width of the head, prongs included. */
  headWidth: number;
  headHeight: number;
  /** Thickness of the prongs and of the bar that joins them. */
  prong: number;
  shaftWidth: number;
};

/** Sizes as shares of the face, at rest and at full power. */
const REST = {
  /**
   * Wider than the cube, so the prongs pass either side of it with a clear
   * gap.
   */
  innerWidth: 1.2,
  headHeight: 0.6,
  prong: 0.1,
  shaftWidth: 0.2,
  /** How far above the face's bottom edge the prong tips reach. */
  tipsAboveFaceBottom: 0.35,
} as const;
const FULL_PULL = {
  innerWidth: 1.5,
  headHeight: 0.72,
  prong: 0.13,
  shaftWidth: 0.26,
  /** Below the face: pulled clear of the cube. */
  tipsAboveFaceBottom: -0.06,
} as const;

/** How long the stick takes to strike forward when the cube is thrown, in ms. */
export const STICK_STRIKE_MS = 90;
/** How long it takes to ease back to rest when a pull is let go, in ms. */
export const STICK_RETURN_MS = 160;

/**
 * The stick behind the cube's face for a pull from 0 (at rest) to 1 (full
 * power), centred on the cube. At rest its head is a little wider than the
 * cube and the prongs rise either side of the face, so the head wraps the
 * cube. As the pull builds it comes back towards the shooter: it slides
 * down clear of the cube and grows, like something coming closer. The face
 * is drawn over the stick.
 */
export const panelStickLayout = (
  pull: number,
  face: PanelFace
): PanelStickLayout => {
  'worklet';
  const share = Math.max(0, Math.min(1, pull));
  const blend = (rest: number, full: number) => rest + (full - rest) * share;
  const prong = Math.max(
    spacing['3xs'],
    face.size * blend(REST.prong, FULL_PULL.prong)
  );
  const innerWidth = face.size * blend(REST.innerWidth, FULL_PULL.innerWidth);
  const faceBottom = face.top + face.size;
  const tipsAbove = blend(
    REST.tipsAboveFaceBottom,
    FULL_PULL.tipsAboveFaceBottom
  );
  return {
    centreX: face.left + face.size / 2,
    headTop: faceBottom - face.size * tipsAbove,
    headWidth: innerWidth + prong * 2,
    headHeight: face.size * blend(REST.headHeight, FULL_PULL.headHeight),
    prong,
    shaftWidth: face.size * blend(REST.shaftWidth, FULL_PULL.shaftWidth),
  };
};
