import { describe, expect, it } from '@jest/globals';

import { config } from '../../game/config';
import {
  fullPowerPullPx,
  hitPointAt,
  isOnFace,
  pullPower,
} from '../throwInput';

describe('pullPower', () => {
  it('ignores a forward or tiny pull', () => {
    expect(pullPower(-40, 400)).toBe(0);
    expect(pullPower(config.throwPullDeadZonePx - 1, 400)).toBe(0);
  });

  it('grows with the pull and caps at full power', () => {
    const full = fullPowerPullPx(400);
    expect(pullPower(full / 2, 400)).toBeCloseTo(0.5);
    expect(pullPower(full, 400)).toBe(1);
    expect(pullPower(full * 2, 400)).toBe(1);
  });

  it('fits full power in the room below the finger', () => {
    expect(fullPowerPullPx(1000)).toBe(config.throwPullFullPowerPx);
    expect(fullPowerPullPx(200)).toBeCloseTo(200 * config.throwPullRoomShare);
    expect(fullPowerPullPx(20)).toBe(config.throwPullMinFullPowerPx);
  });
});

describe('hitPointAt', () => {
  it('maps the face onto -1 to 1 on each axis', () => {
    expect(hitPointAt(0, 0, 90)).toEqual({ horizontal: -1, vertical: -1 });
    expect(hitPointAt(45, 45, 90)).toEqual({ horizontal: 0, vertical: 0 });
    const point = hitPointAt(60, 30, 90);
    expect(point.horizontal).toBeCloseTo(1 / 3);
    expect(point.vertical).toBeCloseTo(-1 / 3);
  });

  it('pulls a touch just off the face onto its edge', () => {
    expect(hitPointAt(-10, 100, 90)).toEqual({ horizontal: -1, vertical: 1 });
  });
});

describe('isOnFace', () => {
  it('counts the face and a margin above and beside it', () => {
    expect(isOnFace(45, 45, 90, 16)).toBe(true);
    expect(isOnFace(-10, -10, 90, 16)).toBe(true);
    expect(isOnFace(100, 85, 90, 16)).toBe(true);
    expect(isOnFace(-20, 45, 90, 16)).toBe(false);
  });

  it('leaves the stick below the face for pulling', () => {
    expect(isOnFace(45, 95, 90, 16)).toBe(false);
    expect(isOnFace(45, 120, 90, 16)).toBe(false);
    expect(isOnFace(10, 10, 0, 16)).toBe(false);
  });
});
