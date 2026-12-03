import { colors } from '../theme';

import type { IconName } from './icons/paths';

/** A colour a team can pick, named as in `colors.team`. */
export type TeamColor = keyof typeof colors.team;

/** The team colours in the order Settings offers them. */
export const teamColors = Object.keys(colors.team) as TeamColor[];

/** A team is called by its colour: "Red", "Green"… */
export const teamColorNames: Record<TeamColor, string> = {
  red: 'Red',
  blue: 'Blue',
  green: 'Green',
  orange: 'Orange',
  purple: 'Purple',
};

/**
 * The symbols a team can pick, so teams never differ by colour alone (#33).
 * They are our own filled shapes, which stay readable on a small cube.
 */
export const teamSymbols = [
  'circle',
  'cross',
  'triangle',
  'diamond',
  'heart',
] as const satisfies readonly IconName[];

export type TeamSymbol = (typeof teamSymbols)[number];

/** A team's choices, as saved with the settings. */
export type TeamLook = { color: TeamColor; symbol: TeamSymbol };

/** Both teams' choices, indexed by team. */
export type TeamLooks = readonly [TeamLook, TeamLook];

/** Red with a circle and blue with a cross, unless the player changes them. */
export const defaultTeamLooks: TeamLooks = Object.freeze([
  { color: 'red', symbol: 'circle' },
  { color: 'blue', symbol: 'cross' },
]) as TeamLooks;

/**
 * Gives `team` a new colour or symbol. When the other team has it already,
 * the two teams swap, so they never look the same.
 */
export const withTeamLook = (
  looks: TeamLooks,
  team: number,
  change: Partial<TeamLook>
): TeamLooks => {
  const otherTeam = 1 - team;
  const next: [TeamLook, TeamLook] = [{ ...looks[0] }, { ...looks[1] }];
  if (change.color && change.color !== looks[team].color) {
    if (looks[otherTeam].color === change.color) {
      next[otherTeam].color = looks[team].color;
    }
    next[team].color = change.color;
  }
  if (change.symbol && change.symbol !== looks[team].symbol) {
    if (looks[otherTeam].symbol === change.symbol) {
      next[otherTeam].symbol = looks[team].symbol;
    }
    next[team].symbol = change.symbol;
  }
  return next;
};

const isTeamColor = (value: unknown): value is TeamColor =>
  teamColors.includes(value as TeamColor);

const isTeamSymbol = (value: unknown): value is TeamSymbol =>
  teamSymbols.includes(value as TeamSymbol);

/**
 * Turns whatever was saved into two valid, different looks. Anything unknown,
 * or two teams that would look the same, falls back to the defaults.
 */
export const sanitizeTeamLooks = (saved: unknown): TeamLooks => {
  if (!Array.isArray(saved) || saved.length !== 2) return defaultTeamLooks;
  const looks = saved.map((look: unknown, team) => {
    const fields =
      typeof look === 'object' && look !== null
        ? (look as Partial<Record<keyof TeamLook, unknown>>)
        : {};
    return {
      color: isTeamColor(fields.color)
        ? fields.color
        : defaultTeamLooks[team].color,
      symbol: isTeamSymbol(fields.symbol)
        ? fields.symbol
        : defaultTeamLooks[team].symbol,
    };
  }) as [TeamLook, TeamLook];
  if (
    looks[0].color === looks[1].color ||
    looks[0].symbol === looks[1].symbol
  ) {
    return defaultTeamLooks;
  }
  return looks;
};

/** How a team appears in the match: its name, colour and symbol. */
export type Team = {
  name: string;
  colorId: TeamColor;
  /** The colour itself, for Skia drawing. */
  color: string;
  symbol: TeamSymbol;
};

export const teamsFromLooks = (looks: TeamLooks): readonly [Team, Team] =>
  looks.map((look) => ({
    name: teamColorNames[look.color],
    colorId: look.color,
    color: colors.team[look.color],
    symbol: look.symbol,
  })) as unknown as readonly [Team, Team];

/** The two teams' names, for the engine's messages and the rulebook. */
export const teamNamesOf = (
  teams: readonly [Team, Team]
): readonly [string, string] => [teams[0].name, teams[1].name];
