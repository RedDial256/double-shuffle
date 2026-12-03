import { afterEach, describe, expect, it } from '@jest/globals';

import { config } from '../config';
import { GameEngine } from '../engine';
import { classicMode } from '../mode';
import {
  formatKnobs,
  isKnobChanged,
  resetKnob,
  resetKnobs,
  setKnob,
  stepKnob,
  type TuningKnob,
  tuningKnobs,
} from '../tuning';

const knob = (key: string): TuningKnob => {
  const found = tuningKnobs.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No knob ${key}`);
  return found;
};

const newEngine = () => {
  const engine = new GameEngine();
  engine.startMatch(classicMode);
  return engine;
};

let engine = newEngine();

afterEach(() => {
  // The knobs change the shared config: put it back for the next test.
  resetKnobs(engine);
  engine = newEngine();
});

describe('tuning knobs', () => {
  it('cover what the playtests need to tune', () => {
    const keys = tuningKnobs.map((candidate) => candidate.key);
    for (const key of [
      'dampIce',
      'launchSpeedMax',
      'windTravelSpeed',
      'windBlastImpulse',
      'aimDragFullPowerPx',
      'cubeBounce',
      'wallBounce',
      'bumpers',
    ]) {
      expect(keys).toContain(key);
    }
  });

  it('start inside their own range', () => {
    for (const candidate of tuningKnobs) {
      const value = candidate.read(engine);
      expect(value).toBeGreaterThanOrEqual(candidate.min);
      expect(value).toBeLessThanOrEqual(candidate.max);
    }
  });

  it('step a config value live and keep it in range', () => {
    const drag = knob('dampIce');
    const before = config.dampIce;
    stepKnob(engine, drag, 1);
    expect(config.dampIce).toBeCloseTo(before + drag.step);
    expect(isKnobChanged(engine, drag)).toBe(true);
    setKnob(engine, drag, 999);
    expect(config.dampIce).toBe(drag.max);
  });

  it("change the match's mode without touching the preset", () => {
    const blast = knob('windBlastImpulse');
    setKnob(engine, blast, 10);
    expect(engine.mode.windBlastImpulse).toBe(10);
    expect(classicMode.windBlastImpulse).not.toBe(10);
    expect(Object.isFrozen(engine.mode)).toBe(true);
  });

  it('change one end of a range', () => {
    const longest = knob('bumperLifetimeSeconds.max');
    setKnob(engine, longest, 20);
    expect(config.bumperLifetimeSeconds.max).toBe(20);
    expect(config.bumperLifetimeSeconds.min).toBe(4);
  });

  it('gives cubes already on the board the new bounce', () => {
    setKnob(engine, knob('cubeBounce'), 0.25);
    const fixture = engine.liveCube!.body.getFixtureList()!;
    expect(fixture.getRestitution()).toBeCloseTo(0.25);
  });

  it('reset one knob and leave the others', () => {
    const before = config.dampIce;
    setKnob(engine, knob('dampIce'), 2);
    setKnob(engine, knob('wallBounce'), 0.9);
    resetKnob(engine, knob('dampIce'));
    expect(config.dampIce).toBe(before);
    expect(isKnobChanged(engine, knob('dampIce'))).toBe(false);
    expect(config.wallBounce).toBe(0.9);
    expect(isKnobChanged(engine, knob('wallBounce'))).toBe(true);
  });

  it('reset every changed knob', () => {
    const before = config.cubeBounce;
    setKnob(engine, knob('cubeBounce'), 0.2);
    setKnob(engine, knob('bumpers'), 7);
    resetKnobs(engine);
    expect(config.cubeBounce).toBe(before);
    expect(engine.mode.bumpers).toBe(classicMode.bumpers);
    expect(isKnobChanged(engine, knob('cubeBounce'))).toBe(false);
  });

  it('copy out every value and mark the changed ones', () => {
    setKnob(engine, knob('wallBounce'), 0.3);
    const text = formatKnobs(engine);
    expect(text.split('\n')).toHaveLength(tuningKnobs.length);
    expect(text).toContain('config.ts: wallBounce = 0.30 *');
    expect(text).toContain('mode.ts: bumpers = 3');
    expect(text).not.toContain('bumpers = 3 *');
  });
});
