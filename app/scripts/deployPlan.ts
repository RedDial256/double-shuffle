/**
 * Decides what an automatic internal deploy does for one platform (#19,
 * docs/roadmap.md Deploys): publish an over-the-air update when the native
 * fingerprint matches the last preview build, build again when it changed,
 * or skip once the month's automatic builds are used up.
 */

/** The fields of `eas build:list --json` that the plan reads. */
export type EasBuild = {
  status: string;
  createdAt: string;
  buildProfile?: string | null;
  runtimeVersion?: string | null;
  message?: string | null;
};

export const PREVIEW_PROFILE = 'preview';
/** Automatic builds carry this message prefix, so they can be counted. */
export const AUTO_BUILD_PREFIX = 'auto:';
/**
 * Automatic native builds per platform per month. The Free plan allows 15,
 * so 5 stay free for manual deploys.
 */
export const AUTO_BUILDS_PER_MONTH = 10;

/** Builds that never produced, or never will produce, an app. */
const DEAD_STATUSES = new Set(['ERRORED', 'CANCELED']);

export type DeployPlan =
  | { action: 'update'; reason: string }
  | { action: 'build'; reason: string }
  | { action: 'skip'; reason: string };

const sameUtcMonth = (first: Date, second: Date) =>
  first.getUTCFullYear() === second.getUTCFullYear() &&
  first.getUTCMonth() === second.getUTCMonth();

export const planDeploy = ({
  fingerprint,
  builds,
  now,
}: {
  fingerprint: string;
  builds: readonly EasBuild[];
  now: Date;
}): DeployPlan => {
  const previewBuilds = builds.filter(
    (build) => build.buildProfile === PREVIEW_PROFILE
  );
  const latest = previewBuilds
    .filter((build) => !DEAD_STATUSES.has(build.status))
    .sort((first, second) =>
      second.createdAt.localeCompare(first.createdAt)
    )[0];

  if (latest?.runtimeVersion === fingerprint) {
    return {
      action: 'update',
      reason: `Native fingerprint ${fingerprint} matches the last preview build.`,
    };
  }

  // A cancelled build costs nothing; any other started build counts.
  const autoBuildsThisMonth = previewBuilds.filter(
    (build) =>
      build.status !== 'CANCELED' &&
      (build.message ?? '').startsWith(AUTO_BUILD_PREFIX) &&
      sameUtcMonth(new Date(build.createdAt), now)
  ).length;
  if (autoBuildsThisMonth >= AUTO_BUILDS_PER_MONTH) {
    return {
      action: 'skip',
      reason: `The native code changed, but ${autoBuildsThisMonth} automatic builds already ran this month. Build by hand if one is needed.`,
    };
  }
  return {
    action: 'build',
    reason: latest
      ? `Native fingerprint changed from ${latest.runtimeVersion ?? 'unknown'} to ${fingerprint}.`
      : 'No preview build yet.',
  };
};
