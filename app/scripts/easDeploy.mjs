#!/usr/bin/env node
// Automatic internal deploy for one platform (#19, docs/roadmap.md Deploys).
// Run by .github/workflows/deploy.yml for each release:
//   node scripts/easDeploy.mjs --platform android --label v0.2.1
// Needs the EAS CLI on the PATH and EXPO_TOKEN in the environment.
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

// Node 22 strips the types from deployPlan.ts, which jest also tests.
import {
  AUTO_BUILD_PREFIX,
  planDeploy,
  PREVIEW_PROFILE,
} from './deployPlan.ts';

const { values } = parseArgs({
  options: {
    platform: { type: 'string' },
    /** The release tag or commit, for the build or update message. */
    label: { type: 'string', default: 'local' },
    'dry-run': { type: 'boolean', default: false },
  },
});
const platform = values.platform;
if (platform !== 'android' && platform !== 'ios') {
  throw new Error('--platform must be android or ios');
}
// A tag stays whole; a commit hash is shortened.
const label = /^[0-9a-f]{40}$/.test(values.label)
  ? values.label.slice(0, 7)
  : values.label;

/**
 * Runs a command and returns its standard output, failing loudly.
 * @param {string} command
 * @param {string[]} args
 * @returns {string}
 */
const run = (command, args) => {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} exited with ${result.status}`
    );
  }
  return result.stdout;
};

/** @param {string} line */
const summary = (line) => {
  console.log(line);
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) appendFileSync(file, `${line}\n`);
};

const { runtimeVersion: fingerprint } = JSON.parse(
  run('npx', ['expo-updates', 'runtimeversion:resolve', '--platform', platform])
);

const builds = JSON.parse(
  run('eas', [
    'build:list',
    '--platform',
    platform,
    '--limit',
    '50',
    '--json',
    '--non-interactive',
  ])
);

const plan = planDeploy({ fingerprint, builds, now: new Date() });
summary(`**${platform}**: ${plan.action}. ${plan.reason}`);

if (values['dry-run'] || plan.action === 'skip') process.exit(0);

/**
 * Runs an EAS command with its output in the job log, which has the build or
 * update link.
 * @param {string[]} args
 */
const runShown = (args) => {
  const result = spawnSync('eas', args, { stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Error(`eas ${args.join(' ')} exited with ${result.status}`);
  }
};

if (plan.action === 'update') {
  runShown([
    'update',
    '--channel',
    PREVIEW_PROFILE,
    '--platform',
    platform,
    '--message',
    label,
    '--non-interactive',
  ]);
} else {
  runShown([
    'build',
    '--profile',
    PREVIEW_PROFILE,
    '--platform',
    platform,
    '--message',
    `${AUTO_BUILD_PREFIX} ${label}`,
    '--non-interactive',
    '--no-wait',
  ]);
}
