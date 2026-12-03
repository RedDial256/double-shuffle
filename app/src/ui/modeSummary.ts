import type { GameMode } from '../game/mode';
import { hasBumpers } from '../game/mode';

import type { IconName } from './icons/paths';

const plural = (count: number, singular: string, pluralForm: string) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

/** One rule of a mode, shown as an icon and a number in the mode picker. */
export type ModeSummaryItem = {
  icon: IconName;
  value: number;
  /** The same rule in words, for screen readers. */
  words: string;
};

/**
 * A mode's rules as icon and number pairs: cubes each, points to win, wind
 * charges and, when there are any, bumpers (D-38).
 */
export const modeSummaryItems = (
  mode: Readonly<GameMode>
): ModeSummaryItem[] => [
  {
    icon: 'cube',
    value: mode.cubesPerRound,
    words: `${plural(mode.cubesPerRound, 'cube', 'cubes')} each`,
  },
  {
    icon: 'trophy',
    value: mode.targetScore,
    words: `first to ${mode.targetScore}`,
  },
  {
    icon: 'wind',
    value: mode.windChargesPerThrow,
    words: plural(mode.windChargesPerThrow, 'wind charge', 'wind charges'),
  },
  ...(hasBumpers(mode)
    ? [
        {
          icon: 'box' as const,
          value: mode.bumpers,
          words: plural(mode.bumpers, 'bumper', 'bumpers'),
        },
      ]
    : []),
];

/** One line describing a mode's rules, read out for the mode picker. */
export const modeSummary = (mode: Readonly<GameMode>): string =>
  modeSummaryItems(mode)
    .map((item) => item.words)
    .join(', ');

/** A short pitch for each preset, by id. */
export const modeTaglines: Record<string, string> = {
  quick: 'A short match for a few minutes.',
  classic: 'The rulebook rules.',
  chaotic: 'More wind charges, stronger blasts and more bumpers.',
  custom: 'Set your own rules.',
};
