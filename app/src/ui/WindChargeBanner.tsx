import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, textVariants } from '../theme';

import { Icon } from './icons/Icon';

/**
 * While a cube slides, tells the defender to fire and shows one wind icon per
 * wind charge they have left, in their team's colour (D-38).
 */
export const WindChargeBanner = ({
  color,
  prompt,
  chargesLeft,
}: {
  /** The colour of the defending team, who fires the charges. */
  color: string;
  prompt: string;
  chargesLeft: number;
}) => {
  const chargesInWords = `${chargesLeft} wind ${chargesLeft === 1 ? 'charge' : 'charges'} left`;
  return (
    <View
      style={styles.banner}
      accessible
      accessibilityLabel={`${prompt}, ${chargesInWords}`}
      accessibilityLiveRegion="polite">
      <Text style={styles.prompt}>{prompt}</Text>
      <View style={styles.charges}>
        {chargesLeft === 0 ? (
          <Text style={styles.none}>No charges left</Text>
        ) : (
          Array.from({ length: chargesLeft }, (_, chargeIndex) => (
            <Icon key={chargeIndex} name="wind" color={color} />
          ))
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  prompt: { ...textVariants.label, color: colors.text.primary },
  charges: { flexDirection: 'row', gap: spacing['2xs'] },
  none: { ...textVariants.label, color: colors.text.secondary },
});
