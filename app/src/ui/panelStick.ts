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
  innerWidth: 0.28,
  headHeight: 0.2,
  prong: 0.07,
  shaftWidth: 0.12,
} as const;
const FULL_PULL = {
  /** A little wider than the cube, so the prongs pass either side of it. */
  innerWidth: 1.08,
  headHeight: 0.6,
  prong: 0.1,
  shaftWidth: 0.2,
  /** How far up the face the prong tips reach, as a share of the face. */
  tipsUpFace: 0.35,
} as const;

/** How long the stick takes to strike forward when the cube is thrown, in ms. */
export const STICK_STRIKE_MS = 90;
/** How long it takes to ease back to rest when a pull is let go, in ms. */
export const STICK_RETURN_MS = 160;

/**
 * The stick under the cube's face for a pull from 0 (at rest) to 1 (full
 * power). At rest it sits just below the face, lined up under the hit
 * point. As the pull builds it comes back towards the shooter, so it grows
 * like something coming closer, and centres on the cube. At full power its
 * head is a little wider than the cube and its prongs rise either side of
 * the face, so the head wraps the cube. The face is drawn over the stick.
 */
export const panelStickLayout = (
  pull: number,
  face: PanelFace,
  hitCentreX: number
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
  return {
    centreX: blend(hitCentreX, face.left + face.size / 2),
    headTop: blend(
      faceBottom + spacing['2xs'],
      faceBottom - face.size * FULL_PULL.tipsUpFace
    ),
    headWidth: innerWidth + prong * 2,
    headHeight: face.size * blend(REST.headHeight, FULL_PULL.headHeight),
    prong,
    shaftWidth: face.size * blend(REST.shaftWidth, FULL_PULL.shaftWidth),
  };
};
