import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, opacity, radii, spacing, textVariants } from '../theme';

type Props = {
  /** Two short lines, so the button covers little of the board. */
  lines: readonly [string, string];
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint: string;
  /** Lit up while its mode is on, for a button that toggles one. */
  selected?: boolean;
  /**
   * Every label the button can show, for one whose label changes. The button
   * is sized to fit the widest, so it keeps its size when the label changes.
   */
  allLabels?: readonly (readonly [string, string])[];
};

/**
 * A small button that floats over the game screen, such as the throw view
 * toggle. Its label sits on two lines to keep it narrow.
 */
export const BoardToolButton = ({
  lines,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  selected,
  allLabels = [],
}: Props) => {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={spacing['2xs']}
      style={({ pressed }) => [
        styles.button,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}>
      <View>
        {/* Invisible copies of the other labels widen the button to fit the
            widest of them without making it taller. */}
        {allLabels.map((labelLines) => (
          <Text
            key={labelLines.join(' ')}
            style={[styles.label, styles.sizer]}
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            {labelLines.join('\n')}
          </Text>
        ))}
        <Text style={[styles.label, selected && styles.selectedLabel]}>
          {lines.join('\n')}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: spacing['2xs'],
    paddingHorizontal: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface,
  },
  selected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  pressed: { opacity: opacity.pressed },
  label: {
    ...textVariants.label,
    color: colors.text.primary,
    textAlign: 'center',
  },
  selectedLabel: { color: colors.text.onAccent },
  sizer: { height: 0, opacity: 0, overflow: 'hidden' },
});
