import { useLayoutEffect, useRef } from 'react';

import { usePanGesture } from 'react-native-gesture-handler';

import type { GameEngine } from '../game/engine';

import { type AimDrag, shotFromDrag } from './aimShot';
import { boardTouchAction } from './boardTouch';
import { useSettingsStore } from './settingsStore';
import { useThrowStore } from './throwStore';

/** How screen pixels map onto the board's world coordinates. */
export type BoardTransform = {
  scale: number;
  ox: number;
  oy: number;
  /** Height of the board's touch area in screen pixels. */
  height: number;
};

/** A pull-back shorter than this power is a slip, not a throw. */
const MIN_BOARD_THROW_POWER = 0.02;

type TouchMode = 'none' | 'placing' | 'aiming';

/**
 * Touch input on the board half of the game screen (`boardTouchAction`):
 *  - while the shooter lines up in the stick view, a drag anywhere on the
 *    board slides the cube along the starting line under the finger, since
 *    throwing happens in the panel;
 *  - in the board view, the Move cube button picks what a drag does: in
 *    throw mode it pulls back from the cube to aim and letting go throws
 *    (docs/decisions.md D-30), in move mode it slides the cube (D-36);
 *  - while a cube slides, a touch fires the wind-charge dispenser nearest it.
 */
export const useBoardGesture = (
  engine: GameEngine,
  transform: BoardTransform
) => {
  const transformRef = useRef(transform);
  // Keep the latest layout for the handlers without rebuilding the gesture.
  useLayoutEffect(() => {
    transformRef.current = transform;
  });
  const touch = useRef({
    mode: 'none' as TouchMode,
    drag: { startX: 0, startY: 0, currentX: 0, currentY: 0 } as AimDrag,
    roomBelowStartPx: 0,
  });

  const toWorld = (screenX: number, screenY: number) => {
    const current = transformRef.current;
    return {
      x: (screenX - current.ox) / current.scale,
      y: (screenY - current.oy) / current.scale,
    };
  };

  const currentShot = () =>
    shotFromDrag(
      touch.current.drag,
      transformRef.current.scale,
      touch.current.roomBelowStartPx
    );

  return usePanGesture({
    // Run on the JS thread: the handlers call into the engine.
    runOnJS: true,
    minDistance: 0,
    onBegin: (event) => {
      const worldPoint = toWorld(event.x, event.y);
      const current = touch.current;
      current.mode = 'none';
      const action = boardTouchAction({
        sliding: engine.phase === 'sliding',
        canAim: engine.canAim(),
        throwView: useSettingsStore.getState().throwView,
        boardTouchMode: useThrowStore.getState().boardTouchMode,
      });
      if (action === 'wind-charge') {
        engine.fireWindChargeNear(worldPoint.x, worldPoint.y);
      } else if (action === 'aim') {
        current.mode = 'aiming';
        current.drag = {
          startX: worldPoint.x,
          startY: worldPoint.y,
          currentX: worldPoint.x,
          currentY: worldPoint.y,
        };
        current.roomBelowStartPx = transformRef.current.height - event.y;
      } else if (action === 'place') {
        current.mode = 'placing';
        engine.placeCubeAtX(worldPoint.x);
      }
    },
    onUpdate: (event) => {
      const current = touch.current;
      if (current.mode === 'none' || !engine.canAim()) return;
      const worldPoint = toWorld(event.x, event.y);
      if (current.mode === 'placing') {
        engine.placeCubeAtX(worldPoint.x);
        return;
      }
      current.drag.currentX = worldPoint.x;
      current.drag.currentY = worldPoint.y;
      const shot = currentShot();
      useThrowStore.getState().setBoardShot(shot.power > 0 ? shot : null);
    },
    onFinalize: (event) => {
      const current = touch.current;
      const wasAiming = current.mode === 'aiming';
      current.mode = 'none';
      useThrowStore.getState().setBoardShot(null);
      if (!wasAiming || event.canceled || !engine.canAim()) return;
      const shot = currentShot();
      if (shot.power > MIN_BOARD_THROW_POWER) {
        engine.launch(shot.directionX, shot.directionY, shot.power);
        useThrowStore.getState().reset();
      }
    },
  });
};
