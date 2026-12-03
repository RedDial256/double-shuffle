#!/usr/bin/env node
// Turn Flashlight result files into a Markdown table, one row per flow, with
// the numbers averaged over every iteration. Usage:
//   node perf/summarize.mjs perf/results/2026-12-03/*.json

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

/** Thread names React Native gives the JS thread on Android. */
const JS_THREAD_PREFIX = 'mqt_v_js';
const UI_THREAD_NAME = 'UI Thread';
/** Below this the player can see the stutter on any screen. */
const SMOOTH_FPS_FLOOR = 60;

const average = (values) =>
  values.length === 0
    ? 0
    : values.reduce((total, value) => total + value, 0) / values.length;

const percentile = (values, share) => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((first, second) => first - second);
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
};

const sumThreads = (perName, matches) =>
  Object.entries(perName)
    .filter(([threadName]) => matches(threadName))
    .reduce((total, [, usage]) => total + usage, 0);

const summarizeFile = (filePath) => {
  const results = JSON.parse(readFileSync(filePath, 'utf8'));
  // The first measure of an iteration covers the app starting up, which
  // would drag every frame rate down; cold start has its own flow.
  const measures = results.iterations.flatMap((iteration) =>
    iteration.measures.slice(1)
  );
  const frameRates = measures.map((measure) => measure.fps);
  const memory = measures.map((measure) => measure.ram);
  const totalCpu = measures.map((measure) =>
    sumThreads(measure.cpu.perName, () => true)
  );
  const uiThreadCpu = measures.map(
    (measure) => measure.cpu.perName[UI_THREAD_NAME] ?? 0
  );
  const jsThreadCpu = measures.map((measure) =>
    sumThreads(measure.cpu.perName, (threadName) =>
      threadName.startsWith(JS_THREAD_PREFIX)
    )
  );
  const slowShare =
    frameRates.filter((frameRate) => frameRate < SMOOTH_FPS_FLOOR).length /
    Math.max(1, frameRates.length);

  return {
    flow: results.name ?? basename(filePath, '.json'),
    iterations: results.iterations.length,
    averageFps: average(frameRates),
    lowFps: percentile(frameRates, 0.05),
    slowShare,
    averageCpu: average(totalCpu),
    uiThreadCpu: average(uiThreadCpu),
    jsThreadCpu: average(jsThreadCpu),
    averageRam: average(memory),
    peakRam: Math.max(...memory),
  };
};

const formatRow = (summary) =>
  [
    summary.flow,
    summary.iterations,
    summary.averageFps.toFixed(0),
    summary.lowFps.toFixed(0),
    `${(summary.slowShare * 100).toFixed(0)}%`,
    `${summary.averageCpu.toFixed(0)}%`,
    `${summary.uiThreadCpu.toFixed(0)}%`,
    `${summary.jsThreadCpu.toFixed(0)}%`,
    summary.averageRam.toFixed(0),
    summary.peakRam.toFixed(0),
  ].join(' | ');

const resultFiles = process.argv.slice(2);
if (resultFiles.length === 0) {
  console.error('Usage: node perf/summarize.mjs <results.json>...');
  process.exit(1);
}

console.log(
  '| Flow | Iterations | Avg FPS | 5th pct FPS | Time < 60 FPS | Avg CPU | UI thread CPU | JS thread CPU | Avg RAM (MB) | Peak RAM (MB) |'
);
console.log('|---|---|---|---|---|---|---|---|---|---|');
resultFiles
  .map(summarizeFile)
  .forEach((summary) => console.log(`| ${formatRow(summary)} |`));
