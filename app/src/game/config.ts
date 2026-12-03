/**
 * Global tunables for Double Shuffle: board geometry, colours, timings and the
 * physics that every mode shares. Per-match rules (target score, cubes per
 * round, wind charges, wind strength) live in a `GameMode` (`mode.ts`).
 *
 * All distances are in BLOCKS (1 block = 1 metre in the physics world = one
 * sulphur cube across). Speeds are blocks/second. The rink runs down +Y and
 * both teams throw from the NEAR (bottom) end towards the FAR (top) end
 * (docs/decisions.md D-01):
 *
 *   y = 0 ................ outer edge of the far platform
 *   y = yIceFar .......... "back of the table": the 4-point overhang line
 *   y = yIceNear ......... the starting line
 *   y = yBoardEnd ........ outer edge of the shooter's own platform
 */

/**
 * Pixels per block. Some speeds below were first tuned in pixels, and `px()`
 * keeps those numbers readable by converting them to blocks.
 */
const PX = 48;
export const px = (pixels: number) => pixels / PX;

export const config = {
  // Board layout, in blocks
  rinkWidth: 15,
  platform: 5,
  band: 3,
  neutral: 20,
  divider: 0.4,
  /**
   * How much of each platform the game screen shows, in blocks. A cube past
   * the back edge has fallen off and isn't drawn, so the far platform only
   * needs a sliver; the shooter's platform keeps room to slide the cube
   * sideways and to show a cube knocked back onto it (docs/decisions.md D-27).
   */
  viewFarPlatform: 1,
  viewNearPlatform: 2.5,

  // Throw physics (blocks/s)
  launchSpeedMin: px(430),
  launchSpeedMax: px(2220),
  // Pulling the shuffle stick back in the throw panel (D-30)
  /** Pull length for full power when the screen has room for it. */
  throwPullFullPowerPx: 220,
  /** Full power never needs more than this share of the room below the finger. */
  throwPullRoomShare: 0.85,
  /** Shortest full-power pull, so a pull started low isn't twitchy. */
  throwPullMinFullPowerPx: 60,
  /** A pull shorter than this doesn't throw. */
  throwPullDeadZonePx: 12,

  // Aiming on the board instead, by pulling back from the cube (D-30)
  /** Pull length for full power when the screen has room for it. */
  aimDragFullPowerPx: 320,
  /** Full power never needs more than this share of the room below the finger. */
  aimDragRoomShare: 0.85,
  /** Shortest full-power pull, so a drag started low isn't twitchy. */
  aimDragMinFullPowerPx: 96,
  aimMaxAngleDeg: 22,

  // Where the stick hits the cube's face (hitPoint.ts, D-30)
  /** Turn from a hit on the left or right edge, in degrees. */
  hitAngleDeg: 6,
  /** Most a corner hit can wobble the angle, in degrees. */
  hitJitterAngleDeg: 2.5,
  /** Most a corner hit can wobble the power, as a share of it. */
  hitJitterPower: 0.06,
  /** Ice damping multiplier for a hit on the top edge (a low shot that grips). */
  lowShotDampScale: 1.3,
  /** Blocks a hit on the bottom edge (a lifted shot) skims before it grips. */
  liftedSkimBlocks: 5,
  /** Linear damping while a lifted shot skims. */
  liftedSkimDamp: 0.1,

  dampIce: 1.02,
  dampDivider: 3.0,
  dampPlatform: 6.0,
  angularDamp: 4.0,
  wallBounce: 0.45,
  /** Concrete, like the cubes in the original build (D-30). */
  cubeBounce: 0.6,
  stopSpeed: px(16),
  stopTime: 0.22,

  // Wind charges
  dispenserSpacing: 3,
  windTravelSpeed: px(1150),
  windMaxTravel: 9,
  windBackwardPenaltySpeed: px(40),
  /** Charge detonates when it is this close to a cube's centre. */
  windTriggerDistance: 1.05,
  /** How long a blast's ring and the flash on the cubes it hits last. */
  windBlastFlashSeconds: 0.5,

  // Random bumpers (bumpers.ts, D-31)
  /** Half the side of a bumper, in blocks: a whole block of ice. */
  bumperHalfSize: 0.5,
  /** Bounce off a bumper: a block of ice, as lively as the cubes. */
  bumperBounce: 0.6,
  /** Room left between two bumpers, so a cube can pass between them. */
  bumperGap: 1.2,
  /** A bumper only appears at least this many blocks from any cube. */
  bumperCubeClearance: 2,
  /** How long a bumper stays on the ice. */
  bumperLifetimeSeconds: { min: 4, max: 10 },
  /** Wait between one bumper appearing and the next. */
  bumperSpawnDelaySeconds: { min: 0.5, max: 2.5 },
  /** Time a bumper takes to grow in, and to shrink away. */
  bumperFadeSeconds: 0.35,
  /** Room left between a bumper and the side walls. */
  bumperWallGap: 1,

  // Spread of a throw (throwSpread.ts, D-32)
  /** One standard deviation of the angle a throw strays from the aim, in degrees. */
  throwSpreadSigmaDeg: 2,
  /** A throw never strays more than this many standard deviations. */
  throwSpreadMaxSigmas: 2,

  // Timings (seconds)
  maxSlideSeconds: 25,
  resolveDelay: 0.9,
  /** How long the end-of-round summary stays up before the next round. */
  roundBreakDelay: 9,

  /** The default names; the player can recolour and so rename the teams. */
  teamNames: ['Red', 'Blue'] as readonly [string, string],
};

export const iceLength = () => config.band * 6 + config.neutral;
export const yIceFar = () => config.platform;
export const yIceNear = () => yIceFar() + iceLength();
export const yBoardEnd = () => yIceNear() + config.platform;
export const halfWidth = () => config.rinkWidth / 2;
/** Top and bottom of the part of the board the game screen shows. */
export const yViewTop = () => yIceFar() - config.viewFarPlatform;
export const yViewBottom = () => yIceNear() + config.viewNearPlatform;

/** Band boundaries at the scoring (far) end, nearest the edge first. */
export const farBandBoundaries = () =>
  [1, 2, 3].map((bandIndex) => yIceFar() + config.band * bandIndex);

/** Same for the decorative bands at the shooter's end. */
export const nearBandBoundaries = () =>
  [1, 2, 3].map((bandIndex) => yIceNear() - config.band * bandIndex);

export const isOnDivider = (worldY: number): boolean => {
  const half = config.divider / 2;
  return [...farBandBoundaries(), ...nearBandBoundaries()].some(
    (boundaryY) => Math.abs(worldY - boundaryY) <= half
  );
};

/** Linear damping for whatever surface is under `y`. */
export const dampAt = (worldY: number): number => {
  if (worldY > yIceNear()) return config.dampPlatform;
  // Past the far edge there is only air: a cube hanging over it slides on
  // the ice under its back half until it stops or drops.
  if (worldY < yIceFar()) return config.dampIce;
  if (isOnDivider(worldY)) return config.dampDivider;
  return config.dampIce;
};

export type Dispenser = {
  x: number;
  y: number;
  /** Unit vector pointing into the rink. */
  nx: number;
  ny: number;
};

export const dispensers = (): Dispenser[] => {
  const out: Dispenser[] = [];
  const hw = halfWidth();
  for (
    let dispenserY = yIceFar() + config.dispenserSpacing;
    dispenserY < yIceNear() - 0.02;
    dispenserY += config.dispenserSpacing
  ) {
    out.push({ x: -hw, y: dispenserY, nx: 1, ny: 0 });
    out.push({ x: hw, y: dispenserY, nx: -1, ny: 0 });
  }
  return out;
};
