import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, opacity, radii, spacing, textVariants } from '../theme';

type Props = {
  /** Two short lines, so the button covers little of the board. */
  lines: readonly [string, string];
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint: string;
  /** Lit up while its mode is on, for a button that toggles one. */
  selected?: boolean;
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
      <Text style={[styles.label, selected && styles.selectedLabel]}>
        {lines.join('\n')}
      </Text>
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
});
