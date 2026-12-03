import { useCallback, useEffect, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '../theme';
import { isAppInForeground } from '../ui/appState';
import { Board } from '../ui/Board';
import { BoardTouchToggle } from '../ui/BoardTouchToggle';
import { useGameEngine } from '../ui/GameEngineContext';
import { Hud } from '../ui/Hud';
import { useMatchSetup } from '../ui/matchSetup';
import { useSettingsStore } from '../ui/settingsStore';
import { teamNamesOf } from '../ui/teams';
import { ThrowPanel } from '../ui/ThrowPanel';
import { useThrowStore } from '../ui/throwStore';
import { ThrowViewToggle } from '../ui/ThrowViewToggle';
import { useTeams } from '../ui/useTeams';

/** Shares of the height under the score band for the board and the throw panel. */
const BOARD_SHARE = 7;
const PANEL_SHARE = 3;

/** The match itself: the board, the HUD and a way into the Pause menu. */
const GameScreen = () => {
  const engine = useGameEngine();
  const { selectedMode } = useMatchSetup();
  const throwView = useSettingsStore((state) => state.throwView);
  const teams = useTeams();

  // The engine's messages name the teams as the player coloured them, even
  // when that changes from Settings mid-match.
  useEffect(() => {
    engine.setTeamNames(teamNamesOf(teams));
  }, [engine, teams]);

  // Every visit to this screen is a new match, with the mode picked before
  // it. Changing the mode mid-match (not possible today) must not restart.
  const [startMode] = useState(selectedMode);
  useEffect(() => {
    engine.startMatch(startMode);
    engine.setPaused(false);
    useThrowStore.getState().setBoardTouchMode('throw');
  }, [engine, startMode]);

  const openPause = useCallback(() => router.push('/pause'), []);

  // Leaving the app (home button, app switcher, a call) pauses the match at
  // once and shows the Pause menu on return, so a sliding cube waits.
  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener('change', (appState) => {
        if (isAppInForeground(appState)) return;
        engine.setPaused(true);
        openPause();
      });
      return () => subscription.remove();
    }, [engine, openPause])
  );

  // Android's back button pauses instead of quitting the match.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          openPause();
          return true;
        }
      );
      return () => subscription.remove();
    }, [openPause])
  );

  return (
    <SafeAreaView style={styles.root}>
      <Hud
        engine={engine}
        board={
          <View style={styles.fill}>
            {throwView === 'stick' ? (
              <>
                <View style={styles.board}>
                  <Board engine={engine} />
                </View>
                <View style={styles.throwPanel}>
                  <ThrowPanel engine={engine} />
                </View>
              </>
            ) : (
              <Board engine={engine} />
            )}
            <View style={styles.toggles}>
              {throwView === 'board' && (
                <View style={styles.moveCubeToggle}>
                  <BoardTouchToggle />
                </View>
              )}
              <ThrowViewToggle />
            </View>
          </View>
        }
        onPause={openPause}
        onQuitToHome={() => router.dismissTo('/')}
      />
    </SafeAreaView>
  );
};

export default GameScreen;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  // In the stick view the board takes about 70% under the score band and the
  // throw panel the rest; aiming on the board, the board fills it all
  // (docs/decisions.md D-30).
  board: { flex: BOARD_SHARE },
  throwPanel: { flex: PANEL_SHARE },
  // The view toggle floats in the same spot in both views, at the top left
  // of the throw panel, and outside the touch areas so a press on it is never
  // taken for a throw. In the board view the Move cube toggle sits above it,
  // in a narrow column that hides little of the board, and the view toggle
  // doesn't move.
  toggles: {
    position: 'absolute',
    top: `${(BOARD_SHARE / (BOARD_SHARE + PANEL_SHARE)) * 100}%`,
    left: spacing.xs,
    marginTop: spacing.xs,
  },
  moveCubeToggle: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    marginBottom: spacing.xs,
  },
});
