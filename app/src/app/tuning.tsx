import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  formatKnobs,
  isKnobChanged,
  resetKnob,
  resetKnobs,
  stepKnob,
  type TuningKnob,
  tuningKnobs,
} from '../game/tuning';
import { colors, opacity, radii, spacing, textVariants } from '../theme';
import { useGameEngine } from '../ui/GameEngineContext';
import { MenuButton } from '../ui/MenuButton';
import { ScreenHeader } from '../ui/ScreenHeader';

/**
 * Live physics tuning for playtests (#17, D-34), only in development builds.
 * Opened from Pause; the match waits underneath and picks the new values up
 * when it resumes.
 */
const TuningScreen = () => {
  const engine = useGameEngine();
  // The knobs live outside React: bump this to redraw after a change.
  const [, setRevision] = useState(0);
  const redraw = () => setRevision((revision) => revision + 1);

  const step = (knob: TuningKnob, steps: number) => {
    stepKnob(engine, knob, steps);
    redraw();
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Tune physics" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.note}>
          Changes apply at once and last until the app reloads. Values marked
          “this match” reset when a new match starts.
        </Text>
        {tuningKnobs.map((knob) => (
          <KnobRow
            key={knob.key}
            label={knob.label}
            value={knob.read(engine).toFixed(knob.decimals)}
            changed={isKnobChanged(engine, knob)}
            canDecrease={knob.read(engine) > knob.min}
            canIncrease={knob.read(engine) < knob.max}
            onStep={(steps) => step(knob, steps)}
            onReset={() => {
              resetKnob(engine, knob);
              redraw();
            }}
          />
        ))}
        <View style={styles.actions}>
          <MenuButton
            label="Share values"
            accessibilityHint="Shares every value as text, to paste into an issue"
            onPress={() => {
              void Share.share({ message: formatKnobs(engine) });
            }}
          />
          <MenuButton
            label="Reset all"
            onPress={() => {
              resetKnobs(engine);
              redraw();
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default TuningScreen;

const KnobRow = ({
  label,
  value,
  changed,
  canDecrease,
  canIncrease,
  onStep,
  onReset,
}: {
  label: string;
  value: string;
  changed: boolean;
  canDecrease: boolean;
  canIncrease: boolean;
  onStep: (steps: number) => void;
  onReset: () => void;
}) => {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, changed && styles.changed]}>{label}</Text>
      <View style={styles.controls}>
        <StepButton
          symbol="−"
          enabled={canDecrease}
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => onStep(-1)}
        />
        <Text
          style={[styles.value, changed && styles.changed]}
          accessibilityLabel={`${label}: ${value}`}>
          {value}
        </Text>
        <StepButton
          symbol="+"
          enabled={canIncrease}
          accessibilityLabel={`Increase ${label}`}
          onPress={() => onStep(1)}
        />
        <StepButton
          symbol="↺"
          enabled={changed}
          accessibilityLabel={`Reset ${label}`}
          onPress={onReset}
        />
      </View>
    </View>
  );
};

const StepButton = ({
  symbol,
  enabled,
  accessibilityLabel,
  onPress,
}: {
  symbol: string;
  enabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !enabled }}
      style={({ pressed }) => [
        styles.stepButton,
        !enabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Text style={styles.stepSymbol}>{symbol}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.md, gap: spacing.sm },
  note: { ...textVariants.caption, color: colors.text.secondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  label: { ...textVariants.label, color: colors.text.primary, flex: 1 },
  changed: { color: colors.accent },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  value: {
    ...textVariants.label,
    color: colors.text.primary,
    minWidth: spacing['5xl'],
    textAlign: 'center',
  },
  stepButton: {
    width: spacing['3xl'],
    height: spacing['3xl'],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  stepSymbol: { ...textVariants.button, color: colors.text.primary },
  disabled: { opacity: opacity.disabled },
  pressed: { opacity: opacity.pressed },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});
