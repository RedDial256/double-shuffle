import { create } from 'zustand';

import { centreHit, type HitPoint } from '../game/hitPoint';

import type { AimShot } from './aimShot';

interface ThrowState {
  /** Where the next throw will strike the cube's face. */
  hitPoint: Readonly<HitPoint>;
  /** Power of the pull on the stick in progress, 0 to 1, or 0 when there is none. */
  pullPower: number;
  /** The pull-back in progress when aiming on the board, or null. */
  boardShot: AimShot | null;
  chooseHitPoint: (hitPoint: Readonly<HitPoint>) => void;
  setPullPower: (pullPower: number) => void;
  setBoardShot: (boardShot: AimShot | null) => void;
  /** Back to a centre hit and no pull, for a new throw. */
  reset: () => void;
}

/**
 * The throw being set up, in the throw panel or on the board. The board reads
 * it to draw the guide line. Not saved: each throw starts from a centre hit.
 */
export const useThrowStore = create<ThrowState>()((set) => ({
  hitPoint: centreHit,
  pullPower: 0,
  boardShot: null,
  chooseHitPoint: (hitPoint) => set({ hitPoint }),
  setPullPower: (pullPower) => set({ pullPower }),
  setBoardShot: (boardShot) => set({ boardShot }),
  reset: () => set({ hitPoint: centreHit, pullPower: 0, boardShot: null }),
}));
