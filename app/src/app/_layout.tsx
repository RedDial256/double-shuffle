import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors } from '../theme';
import { GameEngineProvider } from '../ui/GameEngineContext';

/** A card from Home, a modal when the route was opened from Pause. */
const pageOrModalFromPause = ({
  route,
}: {
  route: { params?: object };
}): {
  presentation: 'modal' | 'card';
} => {
  return {
    presentation:
      (route.params as { from?: string } | undefined)?.from === 'pause'
        ? 'modal'
        : 'card',
  };
};

const RootLayout = () => {
  return (
    <GestureHandlerRootView style={rootStyle}>
      <GameEngineProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="new-match" />
          {/* No swipe back out of a match: leaving goes through Pause. */}
          <Stack.Screen name="game" options={{ gestureEnabled: false }} />
          <Stack.Screen
            name="pause"
            options={{
              presentation: 'transparentModal',
              animation: 'fade',
              contentStyle: { backgroundColor: colors.transparent },
            }}
          />
          {/*
            Rules and Settings open as pages from Home and as modals from
            Pause: a page can't be pushed above a modal on iOS, so they say
            which one they are.
          */}
          <Stack.Screen name="rules" options={pageOrModalFromPause} />
          <Stack.Screen name="history" />
          <Stack.Screen name="settings" options={pageOrModalFromPause} />
          {/* Development builds only: the Pause menu hides the way in. */}
          <Stack.Screen name="tuning" options={pageOrModalFromPause} />
        </Stack>
      </GameEngineProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;

const rootStyle = { flex: 1 } as const;
