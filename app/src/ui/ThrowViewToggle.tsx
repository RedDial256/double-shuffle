import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, opacity, radii, spacing, textVariants } from '../theme';

import { useSettingsStore } from './settingsStore';

/**
 * A small button that swaps how the shooter throws: the shuffle stick in the
 * panel under the board, or a pull-back on the board itself (D-30). The
 * choice is saved with the settings.
 */
export const ThrowViewToggle = () => {
  const throwView = useSettingsStore((state) => state.throwView);
  const setThrowView = useSettingsStore((state) => state.setThrowView);
  const onStick = throwView === 'stick';
  return (
    <Pressable
      onPress={() => setThrowView(onStick ? 'board' : 'stick')}
      accessibilityRole="button"
      accessibilityLabel={
        onStick ? 'Aim on the board' : 'Use the shuffle stick'
      }
      accessibilityHint="Changes how you throw"
      hitSlop={spacing.sm}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={styles.label}>{onStick ? 'Board aim' : 'Stick view'}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: opacity.pressed },
  label: { ...textVariants.label, color: colors.text.primary },
});
