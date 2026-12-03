import { Pressable, StyleSheet } from 'react-native';

import { colors, opacity, radii, spacing } from '../theme';

import { Icon } from './icons/Icon';

/**
 * Small button in the score band that opens the Pause menu. It shows only
 * the pause icon, so its name comes from the accessibility label (D-38).
 */
export const PauseButton = ({ onPress }: { onPress: () => void }) => {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Pause the game">
      <Icon name="pause" />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    borderColor: colors.accent,
    padding: spacing['3xs'],
    borderRadius: radii.md,
  },
  pressed: { opacity: opacity.pressed },
});
