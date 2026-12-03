import { create } from 'zustand';

import { centreHit, type HitPoint } from '../game/hitPoint';

import type { AimShot } from './aimShot';
import type { BoardTouchMode } from './boardTouch';

interface ThrowState {
  /** Where the next throw will strike the cube's face. */
  hitPoint: Readonly<HitPoint>;
  /** Power of the pull on the stick in progress, 0 to 1, or 0 when there is none. */
  pullPower: number;
  /** The pull-back in progress when aiming on the board, or null. */
  boardShot: AimShot | null;
  /** Whether a drag on the board throws or moves the cube, in the board view. */
  boardTouchMode: BoardTouchMode;
  chooseHitPoint: (hitPoint: Readonly<HitPoint>) => void;
  setPullPower: (pullPower: number) => void;
  setBoardShot: (boardShot: AimShot | null) => void;
  setBoardTouchMode: (boardTouchMode: BoardTouchMode) => void;
  /** Back to a centre hit and no pull, for a new throw. Keeps the touch mode. */
  reset: () => void;
}

/**
 * The throw being set up, in the throw panel or on the board. The board reads
 * it to draw the guide line. Not saved: each throw starts from a centre hit,
 * and each match in throw mode.
 */
export const useThrowStore = create<ThrowState>()((set) => ({
  hitPoint: centreHit,
  pullPower: 0,
  boardShot: null,
  boardTouchMode: 'throw',
  chooseHitPoint: (hitPoint) => set({ hitPoint }),
  setPullPower: (pullPower) => set({ pullPower }),
  setBoardShot: (boardShot) => set({ boardShot }),
  setBoardTouchMode: (boardTouchMode) => set({ boardTouchMode }),
  reset: () => set({ hitPoint: centreHit, pullPower: 0, boardShot: null }),
}));
