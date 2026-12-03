import { config } from './config';
import type { GameEngine } from './engine';
import type { GameMode } from './mode';

/**
 * Live physics tuning for playtests (#17, docs/decisions.md D-34). Each knob
 * reads and writes one number while the game runs. Knobs on `config` last
 * until the app reloads; knobs on the match's mode last until a new match
 * starts from the menu. None of it is saved.
 */
export type TuningKnob = {
  /** Where the value lives in code, for copying good values back. */
  source: 'config.ts' | 'mode.ts';
  /** The field's name in that file. */
  key: string;
  label: string;
  step: number;
  min: number;
  max: number;
  /** Decimal places to show. */
  decimals: number;
  read: (engine: GameEngine) => number;
  write: (engine: GameEngine, value: number) => void;
};

type ConfigNumberKey = {
  [Key in keyof typeof config]: (typeof config)[Key] extends number
    ? Key
    : never;
}[keyof typeof config];

type ModeNumberKey = 'windBlastImpulse' | 'bumpers';

type RangeKey = 'bumperLifetimeSeconds' | 'bumperSpawnDelaySeconds';

type KnobRange = {
  label: string;
  step: number;
  min: number;
  max: number;
  decimals: number;
};

/** The writable view of `config`, for the knobs only. */
const tunableConfig = config as Record<string, unknown>;

const configKnob = (
  key: ConfigNumberKey,
  range: KnobRange,
  afterWrite?: (engine: GameEngine) => void
): TuningKnob => {
  return {
    source: 'config.ts',
    key,
    ...range,
    read: () => config[key],
    write: (engine, value) => {
      tunableConfig[key] = value;
      afterWrite?.(engine);
    },
  };
};

const rangeKnob = (
  key: RangeKey,
  end: 'min' | 'max',
  range: KnobRange
): TuningKnob => {
  return {
    source: 'config.ts',
    key: `${key}.${end}`,
    ...range,
    read: () => config[key][end],
    write: (_engine, value) => {
      tunableConfig[key] = { ...config[key], [end]: value };
    },
  };
};

const modeKnob = (key: ModeNumberKey, range: KnobRange): TuningKnob => {
  return {
    source: 'mode.ts',
    key,
    ...range,
    read: (engine) => engine.mode[key],
    write: (engine, value) => {
      // The match's mode is frozen: swap in a copy with the new value.
      engine.mode = Object.freeze({
        ...engine.mode,
        [key]: value,
      }) as Readonly<GameMode>;
    },
  };
};

const refreshMaterials = (engine: GameEngine) => engine.refreshMaterials();

/** Everything the debug panel can change, in the order it lists them. */
export const tuningKnobs: readonly TuningKnob[] = [
  configKnob('dampIce', {
    label: 'Ice drag',
    step: 0.02,
    min: 0,
    max: 4,
    decimals: 2,
  }),
  configKnob('launchSpeedMax', {
    label: 'Top launch speed (blocks/s)',
    step: 1,
    min: 10,
    max: 100,
    decimals: 1,
  }),
  configKnob('windTravelSpeed', {
    label: 'Wind charge speed (blocks/s)',
    step: 1,
    min: 5,
    max: 60,
    decimals: 1,
  }),
  modeKnob('windBlastImpulse', {
    label: 'Wind blast push (this match)',
    step: 1,
    min: 0,
    max: 100,
    decimals: 1,
  }),
  configKnob('throwPullFullPowerPx', {
    label: 'Stick pull for full power (px)',
    step: 10,
    min: 60,
    max: 500,
    decimals: 0,
  }),
  configKnob('aimDragFullPowerPx', {
    label: 'Board pull for full power (px)',
    step: 10,
    min: 60,
    max: 600,
    decimals: 0,
  }),
  configKnob('hitAngleDeg', {
    label: 'Edge hit turn (°)',
    step: 0.5,
    min: 0,
    max: 20,
    decimals: 1,
  }),
  configKnob('lowShotDampScale', {
    label: 'Top hit drag ×',
    step: 0.05,
    min: 1,
    max: 3,
    decimals: 2,
  }),
  configKnob('liftedSkimBlocks', {
    label: 'Bottom hit skim (blocks)',
    step: 0.5,
    min: 0,
    max: 15,
    decimals: 1,
  }),
  configKnob(
    'cubeBounce',
    { label: 'Cube bounce', step: 0.05, min: 0, max: 1, decimals: 2 },
    refreshMaterials
  ),
  configKnob(
    'wallBounce',
    { label: 'Wall bounce', step: 0.05, min: 0, max: 1, decimals: 2 },
    refreshMaterials
  ),
  modeKnob('bumpers', {
    label: 'Bumpers at once (this match)',
    step: 1,
    min: 0,
    max: 8,
    decimals: 0,
  }),
  rangeKnob('bumperLifetimeSeconds', 'min', {
    label: 'Bumper stays, shortest (s)',
    step: 0.5,
    min: 0.5,
    max: 30,
    decimals: 1,
  }),
  rangeKnob('bumperLifetimeSeconds', 'max', {
    label: 'Bumper stays, longest (s)',
    step: 0.5,
    min: 0.5,
    max: 30,
    decimals: 1,
  }),
  rangeKnob('bumperSpawnDelaySeconds', 'min', {
    label: 'Next bumper after, shortest (s)',
    step: 0.25,
    min: 0,
    max: 15,
    decimals: 2,
  }),
  rangeKnob('bumperSpawnDelaySeconds', 'max', {
    label: 'Next bumper after, longest (s)',
    step: 0.25,
    min: 0,
    max: 15,
    decimals: 2,
  }),
];

/** Each knob's value before the panel first changed it, by knob key. */
const originals = new Map<string, number>();

/** Rounds to the knob's step, so repeated steps don't drift. */
const snap = (knob: TuningKnob, value: number) =>
  Math.round(value / knob.step) * knob.step;

/** Sets a knob, kept within its range, and remembers where it started. */
export const setKnob = (
  engine: GameEngine,
  knob: TuningKnob,
  value: number
) => {
  if (!originals.has(knob.key)) originals.set(knob.key, knob.read(engine));
  const clamped = Math.max(knob.min, Math.min(knob.max, snap(knob, value)));
  knob.write(engine, clamped);
};

/** Moves a knob by whole steps: 1 up, -1 down. */
export const stepKnob = (
  engine: GameEngine,
  knob: TuningKnob,
  steps: number
) => {
  setKnob(engine, knob, knob.read(engine) + steps * knob.step);
};

/** Whether a knob differs from where it started. */
export const isKnobChanged = (engine: GameEngine, knob: TuningKnob) => {
  const original = originals.get(knob.key);
  return original !== undefined && original !== knob.read(engine);
};

/** Puts one knob back where it started. */
export const resetKnob = (engine: GameEngine, knob: TuningKnob) => {
  const original = originals.get(knob.key);
  if (original === undefined) return;
  knob.write(engine, original);
  originals.delete(knob.key);
};

/** Puts every knob the panel changed back where it started. */
export const resetKnobs = (engine: GameEngine) => {
  for (const knob of tuningKnobs) {
    const original = originals.get(knob.key);
    if (original !== undefined) knob.write(engine, original);
  }
  originals.clear();
};

/**
 * Every knob as `file: key = value` lines, changed ones marked with `*`, so a
 * good set of values can be pasted into an issue and copied back into code.
 */
export const formatKnobs = (engine: GameEngine): string => {
  return tuningKnobs
    .map((knob) => {
      const mark = isKnobChanged(engine, knob) ? ' *' : '';
      const value = knob.read(engine).toFixed(knob.decimals);
      return `${knob.source}: ${knob.key} = ${value}${mark}`;
    })
    .join('\n');
};
