import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, opacity, radii, spacing, textVariants } from '../theme';

import {
  type BoardTool,
  boardToolIcons,
  boardToolLabels,
} from './boardToolLabels';
import { Icon } from './icons/Icon';

type Props = {
  /**
   * Which button: picks its icon and its label, two short lines so the
   * button covers little of the board.
   */
  tool: BoardTool;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint: string;
  /** Lit up while its mode is on, for a button that toggles one. */
  selected?: boolean;
};

/**
 * A small button that floats over the game screen, such as the throw view
 * toggle. A small icon sits above its label, which takes two lines to keep
 * it narrow, and every such button is as wide as the widest label in
 * `boardToolLabels`.
 */
export const BoardToolButton = ({
  tool,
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
      <View style={styles.content}>
        <Icon
          name={boardToolIcons[tool]}
          color={selected ? colors.text.onAccent : colors.text.primary}
        />
        {/* Invisible copies of every label widen the button to fit the widest
            of them without making it taller. */}
        {Object.values(boardToolLabels).map((labelLines) => (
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
          {boardToolLabels[tool].join('\n')}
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
  content: { alignItems: 'center', gap: spacing['3xs'] },
  label: {
    ...textVariants.label,
    color: colors.text.primary,
    textAlign: 'center',
  },
  selectedLabel: { color: colors.text.onAccent },
  sizer: { height: 0, opacity: 0, overflow: 'hidden' },
});
