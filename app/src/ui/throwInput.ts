import { config } from '../game/config';
import { clampHitPoint, type HitPoint } from '../game/hitPoint';

/**
 * Screen distance of a full-power pull on the shuffle stick, from a pull that
 * starts with `roomBelowStartPx` of screen below the finger. The finger can't
 * pull past the bottom of the screen, so full power has to fit in the room
 * there, down to a floor that keeps the control from getting twitchy.
 */
export const fullPowerPullPx = (roomBelowStartPx: number): number => {
  const reachable = roomBelowStartPx * config.throwPullRoomShare;
  return Math.max(
    config.throwPullMinFullPowerPx,
    Math.min(config.throwPullFullPowerPx, reachable)
  );
};

/**
 * Power for a pull that has moved the stick `pullDownPx` pixels back (down
 * the screen; negative when it moved up). Below the dead zone it is 0, so a
 * stray touch never throws.
 */
export const pullPower = (
  pullDownPx: number,
  roomBelowStartPx: number
): number => {
  if (pullDownPx < config.throwPullDeadZonePx) return 0;
  return Math.min(1, pullDownPx / fullPowerPullPx(roomBelowStartPx));
};

/**
 * Whether a touch, relative to the face's top-left corner, lands on the
 * cube's face or within `marginPx` of its top and sides. `size` is the
 * face's side. There is no margin below the face: the stick sits there, and a
 * touch on it pulls the stick.
 */
export const isOnFace = (
  touchX: number,
  touchY: number,
  size: number,
  marginPx: number
): boolean => {
  if (size <= 0) return false;
  return (
    touchX >= -marginPx &&
    touchY >= -marginPx &&
    touchX <= size + marginPx &&
    touchY <= size
  );
};

/**
 * The hit point under a touch on the cube's face. The touch is relative to
 * the face's top-left corner and `size` is its side; a touch just off the
 * face is pulled onto its edge.
 */
export const hitPointAt = (
  touchX: number,
  touchY: number,
  size: number
): HitPoint => {
  if (size <= 0) return { horizontal: 0, vertical: 0 };
  return clampHitPoint({
    horizontal: (touchX / size) * 2 - 1,
    vertical: (touchY / size) * 2 - 1,
  });
};
