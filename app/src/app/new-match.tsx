import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  customLimits,
  type GameMode,
  presetModes,
  type WindStrength,
  windStrengths,
} from '../game/mode';
import { colors, radii, spacing, textVariants } from '../theme';
import { Icon } from '../ui/icons/Icon';
import { type ModeChoice, useMatchSetup } from '../ui/matchSetup';
import { MenuButton } from '../ui/MenuButton';
import { modeSummary, modeSummaryItems, modeTaglines } from '../ui/modeSummary';
import { ScreenHeader } from '../ui/ScreenHeader';
import { Stepper } from '../ui/Stepper';

/** Pick the rules before a match: a preset, or Custom with a few options. */
const NewMatchScreen = () => {
  const {
    modeChoice,
    customSettings,
    selectedMode,
    chooseMode,
    updateCustomSettings,
  } = useMatchSetup();

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="New match" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.body}>
        {presetModes.map((mode) => (
          <ModeCard
            key={mode.id}
            choice={mode.id}
            name={mode.name}
            mode={mode}
            selected={modeChoice === mode.id}
            onSelect={chooseMode}
          />
        ))}
        <ModeCard
          choice="custom"
          name="Custom"
          mode={modeChoice === 'custom' ? selectedMode : undefined}
          selected={modeChoice === 'custom'}
          onSelect={chooseMode}>
          <View style={styles.customOptions}>
            <Stepper
              label="Points to win"
              value={customSettings.targetScore}
              {...customLimits.targetScore}
              onChange={(targetScore) => updateCustomSettings({ targetScore })}
            />
            <Stepper
              label="Cubes per round"
              value={customSettings.cubesPerRound}
              {...customLimits.cubesPerRound}
              onChange={(cubesPerRound) =>
                updateCustomSettings({ cubesPerRound })
              }
            />
            <Stepper
              label="Wind charges per throw"
              value={customSettings.windChargesPerThrow}
              {...customLimits.windChargesPerThrow}
              onChange={(windChargesPerThrow) =>
                updateCustomSettings({ windChargesPerThrow })
              }
            />
            <WindStrengthPicker
              value={customSettings.windStrength}
              onChange={(windStrength) =>
                updateCustomSettings({ windStrength })
              }
            />
            <Stepper
              label="Bumpers on the ice"
              value={customSettings.bumpers}
              {...customLimits.bumpers}
              onChange={(bumpers) => updateCustomSettings({ bumpers })}
            />
          </View>
        </ModeCard>
      </ScrollView>
      <View style={styles.footer}>
        <MenuButton
          label={`Start ${selectedMode.name}`}
          variant="primary"
          onPress={() => router.replace('/game')}
        />
      </View>
    </SafeAreaView>
  );
};

export default NewMatchScreen;

/**
 * A selectable mode, with its rules as icon and number pairs. The Custom card
 * shows its tagline until it is selected, then its rules and options.
 */
const ModeCard = ({
  choice,
  name,
  mode,
  selected,
  onSelect,
  children,
}: {
  choice: ModeChoice;
  name: string;
  /** The rules to summarise; without them the card shows its tagline. */
  mode?: Readonly<GameMode>;
  selected: boolean;
  onSelect: (choice: ModeChoice) => void;
  children?: ReactNode;
}) => {
  return (
    <View style={[styles.card, selected && styles.cardSelected]}>
      <Pressable
        onPress={() => onSelect(choice)}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        style={styles.cardHeader}>
        <Text style={styles.cardName}>{name}</Text>
        {modeTaglines[choice] && (choice !== 'custom' || !mode) && (
          <Text style={styles.cardTagline}>{modeTaglines[choice]}</Text>
        )}
        {mode && <ModeSummaryRow mode={mode} />}
      </Pressable>
      {selected && children}
    </View>
  );
};

/** Cubes, points to win, wind charges and bumpers, each as icon and number. */
const ModeSummaryRow = ({ mode }: { mode: Readonly<GameMode> }) => {
  return (
    <View
      style={styles.summaryRow}
      accessible
      accessibilityLabel={modeSummary(mode)}>
      {modeSummaryItems(mode).map((item) => (
        <View key={item.icon} style={styles.summaryItem}>
          <Icon name={item.icon} color={colors.text.secondary} />
          <Text style={styles.summaryValue}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
};

const WindStrengthPicker = ({
  value,
  onChange,
}: {
  value: WindStrength;
  onChange: (windStrength: WindStrength) => void;
}) => {
  const strengths = Object.keys(windStrengths) as WindStrength[];
  return (
    <View style={styles.windRow}>
      <Text style={styles.windLabel}>Wind strength</Text>
      <View style={styles.segments} accessibilityRole="radiogroup">
        {strengths.map((strength) => {
          const isSelected = strength === value;
          return (
            <Pressable
              key={strength}
              onPress={() => onChange(strength)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              style={[styles.segment, isSelected && styles.segmentSelected]}>
              <Text
                style={[
                  styles.segmentLabel,
                  isSelected && styles.segmentLabelSelected,
                ]}>
                {windStrengths[strength].label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.md, gap: spacing.sm },
  footer: {
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border.subtle,
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardSelected: { borderColor: colors.accent },
  cardHeader: { gap: spacing['3xs'] },
  cardName: { ...textVariants.heading, color: colors.text.primary },
  cardTagline: { ...textVariants.body, color: colors.text.primary },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
    rowGap: spacing['2xs'],
    marginTop: spacing['2xs'],
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['2xs'],
  },
  summaryValue: { ...textVariants.score, color: colors.text.primary },
  customOptions: { gap: spacing.sm },
  windRow: { gap: spacing.xs },
  windLabel: { ...textVariants.body, color: colors.text.primary },
  segments: { flexDirection: 'row', gap: spacing.xs },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  segmentSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  segmentLabel: { ...textVariants.label, color: colors.text.primary },
  segmentLabelSelected: { color: colors.text.onAccent },
});
