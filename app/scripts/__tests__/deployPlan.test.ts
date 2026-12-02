import { describe, expect, it } from '@jest/globals';

import {
  AUTO_BUILD_PREFIX,
  AUTO_BUILDS_PER_MONTH,
  type EasBuild,
  planDeploy,
} from '../deployPlan';

const now = new Date('2026-12-15T12:00:00Z');

const build = (fields: Partial<EasBuild>): EasBuild => ({
  status: 'FINISHED',
  createdAt: '2026-12-10T10:00:00Z',
  buildProfile: 'preview',
  runtimeVersion: 'old',
  message: `${AUTO_BUILD_PREFIX} abc123`,
  ...fields,
});

describe('planDeploy', () => {
  it('builds when there is no preview build yet', () => {
    expect(planDeploy({ fingerprint: 'new', builds: [], now }).action).toBe(
      'build'
    );
  });

  it('publishes an update when the fingerprint matches the latest build', () => {
    const builds = [
      build({ runtimeVersion: 'older', createdAt: '2026-12-01T10:00:00Z' }),
      build({ runtimeVersion: 'new', createdAt: '2026-12-12T10:00:00Z' }),
    ];
    expect(planDeploy({ fingerprint: 'new', builds, now }).action).toBe(
      'update'
    );
  });

  it('counts a build still in the queue as the latest', () => {
    const builds = [build({ runtimeVersion: 'new', status: 'IN_QUEUE' })];
    expect(planDeploy({ fingerprint: 'new', builds, now }).action).toBe(
      'update'
    );
  });

  it('ignores failed builds and other profiles when matching', () => {
    const builds = [
      build({ runtimeVersion: 'new', status: 'ERRORED' }),
      build({ runtimeVersion: 'new', buildProfile: 'production' }),
    ];
    expect(planDeploy({ fingerprint: 'new', builds, now }).action).toBe(
      'build'
    );
  });

  it('builds when the native code changed and the month has room', () => {
    const builds = Array.from({ length: AUTO_BUILDS_PER_MONTH - 1 }, () =>
      build({})
    );
    expect(planDeploy({ fingerprint: 'new', builds, now }).action).toBe(
      'build'
    );
  });

  it("skips once the month's automatic builds are used up", () => {
    const builds = Array.from({ length: AUTO_BUILDS_PER_MONTH }, () =>
      build({})
    );
    const plan = planDeploy({ fingerprint: 'new', builds, now });
    expect(plan.action).toBe('skip');
    expect(plan.reason).toContain(`${AUTO_BUILDS_PER_MONTH}`);
  });

  it('leaves manual, cancelled and last month builds out of the count', () => {
    const builds = [
      ...Array.from({ length: AUTO_BUILDS_PER_MONTH }, () =>
        build({ createdAt: '2026-11-20T10:00:00Z' })
      ),
      ...Array.from({ length: AUTO_BUILDS_PER_MONTH }, () =>
        build({ message: 'manual build' })
      ),
      ...Array.from({ length: AUTO_BUILDS_PER_MONTH }, () =>
        build({ status: 'CANCELED' })
      ),
    ];
    expect(planDeploy({ fingerprint: 'new', builds, now }).action).toBe(
      'build'
    );
  });
});
