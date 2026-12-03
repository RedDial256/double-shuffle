import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, textVariants } from '../theme';

import { Icon } from './icons/Icon';
import { useSettingsStore } from './settingsStore';
import {
  type Team,
  teamColorNames,
  teamColors,
  type TeamSymbol,
  teamSymbols,
} from './teams';
import { teamFillStyles, teamTextStyles } from './teamStyles';

/** Side of a colour swatch or symbol button, in density independent pixels. */
const CHOICE_SIZE = 40;

/** Words for each symbol, for screen readers. */
const symbolNames: Record<TeamSymbol, string> = {
  circle: 'Circle',
  cross: 'Cross',
  triangle: 'Triangle',
  diamond: 'Diamond',
  heart: 'Heart',
};

/**
 * One team's colour and symbol in Settings (D-38). Picking what the other
 * team has swaps the two, so the teams never look the same.
 */
export const TeamPicker = ({
  team,
  teams,
}: {
  team: number;
  teams: readonly [Team, Team];
}) => {
  const setTeamLook = useSettingsStore((state) => state.setTeamLook);
  const own = teams[team];
  const other = teams[1 - team];
  return (
    <View style={styles.block}>
      <View style={styles.heading}>
        <Icon name={own.symbol} color={own.color} />
        <Text style={[styles.name, teamTextStyles[own.colorId]]}>
          {own.name}
        </Text>
      </View>
      <View
        style={styles.choices}
        accessibilityRole="radiogroup"
        accessibilityLabel={`Team ${team + 1} colour`}>
        {teamColors.map((teamColor) => {
          const selected = teamColor === own.colorId;
          return (
            <Pressable
              key={teamColor}
              onPress={() => setTeamLook(team, { color: teamColor })}
              accessibilityRole="radio"
              accessibilityLabel={teamColorNames[teamColor]}
              accessibilityHint={
                teamColor === other.colorId
                  ? `Swaps colours with ${other.name}`
                  : undefined
              }
              accessibilityState={{ selected }}
              style={[
                styles.choice,
                teamFillStyles[teamColor],
                selected && styles.selected,
              ]}
            />
          );
        })}
      </View>
      <View
        style={styles.choices}
        accessibilityRole="radiogroup"
        accessibilityLabel={`${own.name} symbol`}>
        {teamSymbols.map((symbol) => {
          const selected = symbol === own.symbol;
          return (
            <Pressable
              key={symbol}
              onPress={() => setTeamLook(team, { symbol })}
              accessibilityRole="radio"
              accessibilityLabel={symbolNames[symbol]}
              accessibilityHint={
                symbol === other.symbol
                  ? `Swaps symbols with ${other.name}`
                  : undefined
              }
              accessibilityState={{ selected }}
              style={[
                styles.choice,
                styles.symbol,
                selected && styles.selected,
              ]}>
              <Icon name={symbol} color={own.color} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  block: { gap: spacing.xs },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: textVariants.heading,
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  choice: {
    width: CHOICE_SIZE,
    height: CHOICE_SIZE,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.transparent,
  },
  symbol: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.border.subtle,
  },
  selected: { borderColor: colors.text.primary },
});
