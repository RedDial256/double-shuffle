import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing, textVariants } from '../theme';
import { Icon } from '../ui/icons/Icon';
import type { IconName } from '../ui/icons/paths';
import { ScreenHeader } from '../ui/ScreenHeader';
import { useSettingsStore } from '../ui/settingsStore';
import { TeamPicker } from '../ui/TeamPicker';
import { useTeams } from '../ui/useTeams';

/**
 * Settings: the sound and haptics toggles, each team's colour and symbol,
 * all saved on the device, and the app version. Opened from Home, or from Pause to change them mid-match. Sound
 * and haptics themselves arrive with M4; the toggles are saved now so the
 * player's choice is already there when they do.
 */
const SettingsScreen = () => {
  // The full version, including any pre-release label (app.config.ts).
  const version = Constants.expoConfig?.version ?? 'unknown';
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const setSoundEnabled = useSettingsStore((state) => state.setSoundEnabled);
  const setHapticsEnabled = useSettingsStore(
    (state) => state.setHapticsEnabled
  );
  const teams = useTeams();
  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Settings" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.body}>
        <ToggleRow
          label="Sound"
          icon={soundEnabled ? 'volume-2' : 'volume-x'}
          value={soundEnabled}
          onValueChange={setSoundEnabled}
        />
        <ToggleRow
          label="Haptics"
          icon="vibrate"
          value={hapticsEnabled}
          onValueChange={setHapticsEnabled}
        />
        <Text style={styles.label} accessibilityRole="header">
          Teams
        </Text>
        <TeamPicker team={0} teams={teams} />
        <TeamPicker team={1} teams={teams} />
        <View style={styles.version}>
          <Text style={styles.label}>Version</Text>
          <Text style={styles.value}>{version}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsScreen;

const ToggleRow = ({
  label,
  icon,
  value,
  onValueChange,
}: {
  label: string;
  icon: IconName;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => {
  return (
    <View style={styles.row}>
      <View style={styles.rowLabel}>
        <Icon name={icon} />
        <Text style={styles.value}>{label}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.indicatorOff, true: colors.accent }}
        thumbColor={colors.text.primary}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.md, gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  version: { gap: spacing['2xs'] },
  label: { ...textVariants.caption, color: colors.text.secondary },
  value: { ...textVariants.body, color: colors.text.primary },
});
