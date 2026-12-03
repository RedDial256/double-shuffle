import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, opacity, radii, spacing, textVariants } from '../theme';

import { Icon } from './icons/Icon';
import type { IconName } from './icons/paths';

/**
 * A full-width menu button. `primary` is the main action on a screen (filled
 * with the accent colour); `secondary` is outlined. An icon, when given, sits
 * before the label and never replaces it (D-38).
 */
export const MenuButton = ({
  label,
  icon,
  onPress,
  variant = 'secondary',
  accessibilityHint,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  accessibilityHint?: string;
}) => {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
      ]}>
      {icon && (
        <Icon
          name={icon}
          color={isPrimary ? colors.text.onAccent : colors.text.primary}
        />
      )}
      <Text style={[styles.label, isPrimary && styles.primaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  secondary: {
    backgroundColor: colors.transparent,
    borderColor: colors.border.subtle,
  },
  pressed: { opacity: opacity.pressed },
  label: { ...textVariants.button, color: colors.text.primary },
  primaryLabel: { color: colors.text.onAccent },
});
