import { StyleSheet } from 'react-native';

import { colors } from '../theme';

import { type TeamColor, teamColors } from './teams';

const styleEach = <Style>(makeStyle: (color: string) => Style) =>
  Object.fromEntries(
    teamColors.map((teamColor) => [
      teamColor,
      makeStyle(colors.team[teamColor]),
    ])
  ) as Record<TeamColor, Style>;

/** Text in a team's colour, by colour. */
export const teamTextStyles = StyleSheet.create(
  styleEach((color) => ({ color }))
);

/** A fill in a team's colour, by colour. */
export const teamFillStyles = StyleSheet.create(
  styleEach((color) => ({ backgroundColor: color }))
);
