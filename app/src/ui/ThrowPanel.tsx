import { useLayoutEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';

import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { config } from '../game/config';
import type { GameEngine } from '../game/engine';
import { gripOf, type HitPoint } from '../game/hitPoint';
import { colors, opacity, radii, spacing, textVariants } from '../theme';

import { hitPointAt, isOnFace, pullPower } from './throwInput';
import { useThrowStore } from './throwStore';
import { useEngineState } from './useEngineState';
import { WindChargeBanner } from './WindChargeBanner';

/** Share of the panel's height the cube's face takes. */
const FACE_HEIGHT_SHARE = 0.55;
/** Share of the panel's width the cube's face may take. */
const FACE_WIDTH_SHARE = 0.45;
/** Stick sizes as shares of the face. */
const STICK_HEAD_WIDTH = 0.42;
const STICK_HEAD_HEIGHT = 0.2;
const STICK_PRONG_THICKNESS = 0.07;
const STICK_SHAFT_WIDTH = 0.12;
/** Diameter of the hit marker, as a share of the face. */
const HIT_MARKER_SIZE = 0.16;
/** Room kept clear for the prompt at the bottom of the panel, in pixels. */
const PROMPT_ROOM = spacing['4xl'];
/** Width of the power meter in pixels. */
const POWER_METER_WIDTH = 10;
/** Lines that split the face into a 3×3 guide. */
const GRID_LINES = [1 / 3, 2 / 3];
/** How far from the centre a hit still counts as straight, in words. */
const STRAIGHT_SHARE = 0.15;

/** Words for what a hit does, for the label beside the cube. */
export const describeHit = (point: HitPoint): string => {
  const turn =
    point.horizontal <= -STRAIGHT_SHARE
      ? 'curves right'
      : point.horizontal >= STRAIGHT_SHARE
        ? 'curves left'
        : '';
  const grip = gripOf(point);
  const gripWords = grip === 'low' ? 'grips' : grip === 'lifted' ? 'skims' : '';
  const parts = [turn, gripWords].filter(Boolean);
  return parts.length ? parts.join(', ') : 'straight';
};

type TouchMode = 'none' | 'hitting' | 'pulling';

/**
 * The bottom of the game screen: the cube up close from the shooter's side,
 * with an original shuffle stick (docs/decisions.md D-30). Touch or drag on
 * the face to pick where the stick hits, then pull the stick back from
 * anywhere else in the panel and let go to throw; the pull's length sets the
 * power.
 */
export const ThrowPanel = ({ engine }: { engine: GameEngine }) => {
  useEngineState(engine);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const hitPoint = useThrowStore((state) => state.hitPoint);
  const power = useThrowStore((state) => state.pullPower);
  const chooseHitPoint = useThrowStore((state) => state.chooseHitPoint);
  const setPullPower = useThrowStore((state) => state.setPullPower);
  const resetThrow = useThrowStore((state) => state.reset);

  const faceSize = Math.max(
    0,
    Math.min(size.height * FACE_HEIGHT_SHARE, size.width * FACE_WIDTH_SHARE)
  );
  const faceLeft = (size.width - faceSize) / 2;
  const faceTop = spacing.xs;

  const touch = useRef({
    mode: 'none' as TouchMode,
    startY: 0,
    roomBelowStartPx: 0,
    power: 0,
  });
  const layout = useRef({ faceLeft, faceTop, faceSize, height: size.height });
  // Keep the latest layout for the handlers without rebuilding the gesture.
  useLayoutEffect(() => {
    layout.current = { faceLeft, faceTop, faceSize, height: size.height };
  });

  const pointOnFace = (touchX: number, touchY: number) => {
    const { faceLeft: left, faceTop: top, faceSize: side } = layout.current;
    return hitPointAt(touchX - left, touchY - top, side);
  };

  const gesture = usePanGesture({
    // Run on the JS thread: the handlers call into the engine and the store.
    runOnJS: true,
    minDistance: 0,
    onBegin: (event) => {
      const current = touch.current;
      current.mode = 'none';
      current.power = 0;
      if (!engine.canAim()) return;
      const {
        faceLeft: left,
        faceTop: top,
        faceSize: side,
        height,
      } = layout.current;
      if (isOnFace(event.x - left, event.y - top, side, spacing.lg)) {
        // On the face: the hit point follows the finger.
        current.mode = 'hitting';
        chooseHitPoint(pointOnFace(event.x, event.y));
        return;
      }
      // Anywhere else: grab the stick and pull it back.
      current.mode = 'pulling';
      current.startY = event.y;
      current.roomBelowStartPx = height - event.y;
    },
    onUpdate: (event) => {
      const current = touch.current;
      if (!engine.canAim()) return;
      if (current.mode === 'hitting') {
        chooseHitPoint(pointOnFace(event.x, event.y));
      } else if (current.mode === 'pulling') {
        current.power = pullPower(
          event.y - current.startY,
          current.roomBelowStartPx
        );
        setPullPower(current.power);
      }
    },
    onFinalize: (event) => {
      const current = touch.current;
      const wasPulling = current.mode === 'pulling';
      current.mode = 'none';
      setPullPower(0);
      if (!wasPulling || event.canceled || !engine.canAim()) return;
      if (current.power > 0) {
        engine.launch(0, -1, current.power, useThrowStore.getState().hitPoint);
        resetThrow();
      }
    },
  });

  const onLayout = (event: LayoutChangeEvent) =>
    setSize({
      width: event.nativeEvent.layout.width,
      height: event.nativeEvent.layout.height,
    });

  const team = engine.currentTeam;
  const ready = engine.canAim();
  const markerSize = faceSize * HIT_MARKER_SIZE;
  const markerLeft = ((hitPoint.horizontal + 1) / 2) * faceSize;
  const markerTop = ((hitPoint.vertical + 1) / 2) * faceSize;

  // The stick lines up under the hit point and follows the pull back.
  const headWidth = faceSize * STICK_HEAD_WIDTH;
  const headHeight = faceSize * STICK_HEAD_HEIGHT;
  const prong = Math.max(spacing['3xs'], faceSize * STICK_PRONG_THICKNESS);
  const shaftWidth = faceSize * STICK_SHAFT_WIDTH;
  const stickCentreX = faceLeft + markerLeft;
  const restTop = faceTop + faceSize + spacing['2xs'];
  // At full power the head stops just above the prompt, so it never leaves
  // the panel even when the finger does.
  const pullRoom = Math.max(
    0,
    size.height - restTop - headHeight - PROMPT_ROOM
  );
  const headTop = restTop + power * pullRoom;
  // The hit label sits right of the power meter, clear of the view toggles
  // that float at the top left of the panel.
  const hitLabelLeft =
    faceLeft + faceSize + spacing.md + POWER_METER_WIDTH + spacing.sm;

  let prompt = '';
  if (ready) {
    prompt = `${config.teamNames[team]}: touch the cube to aim your hit, then pull the stick back and let go`;
  }

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.panel}
        onLayout={onLayout}
        accessibilityLabel="Throw panel"
        accessibilityHint="Touch the cube to choose where to hit it, then pull the stick back and let go to throw">
        {/* Dimmed while it isn't this team's throw; the prompt below isn't,
            so the wind charge banner stays readable. */}
        <View
          style={[StyleSheet.absoluteFill, !ready && styles.waiting]}
          pointerEvents="none">
          {faceSize > 0 && (
            <>
              <View
                style={[
                  styles.face,
                  teamFaceStyles[team],
                  {
                    left: faceLeft,
                    top: faceTop,
                    width: faceSize,
                    height: faceSize,
                  },
                ]}>
                {GRID_LINES.map((share) => (
                  <View
                    key={`column-${share}`}
                    style={[styles.gridColumn, { left: share * faceSize }]}
                  />
                ))}
                {GRID_LINES.map((share) => (
                  <View
                    key={`row-${share}`}
                    style={[styles.gridRow, { top: share * faceSize }]}
                  />
                ))}
                <View
                  style={[
                    styles.target,
                    {
                      left: markerLeft - markerSize / 2,
                      top: markerTop - markerSize / 2,
                      width: markerSize,
                      height: markerSize,
                      borderRadius: markerSize / 2,
                    },
                  ]}
                />
              </View>
              <View
                style={[
                  styles.stickShaft,
                  {
                    left: stickCentreX - shaftWidth / 2,
                    top: headTop + headHeight,
                    width: shaftWidth,
                  },
                ]}
              />
              <View
                style={[
                  styles.stickHead,
                  {
                    left: stickCentreX - headWidth / 2,
                    top: headTop,
                    width: headWidth,
                    height: headHeight,
                    borderLeftWidth: prong,
                    borderRightWidth: prong,
                    borderBottomWidth: prong,
                  },
                ]}
              />
              <View
                style={[
                  styles.powerTrack,
                  {
                    top: faceTop,
                    height: faceSize,
                    left: faceLeft + faceSize + spacing.md,
                  },
                ]}>
                <View
                  style={[
                    styles.powerFill,
                    { height: `${Math.round(power * 100)}%` },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.hitLabel,
                  {
                    top: faceTop + faceSize / 2,
                    left: hitLabelLeft,
                    maxWidth: size.width - hitLabelLeft - spacing.xs,
                  },
                ]}>
                {describeHit(hitPoint)}
              </Text>
            </>
          )}
        </View>
        {engine.phase === 'sliding' ? (
          <View style={styles.promptSlot}>
            <WindChargeBanner
              team={engine.defendingTeam}
              prompt={`${config.teamNames[engine.defendingTeam]}: tap the ice to fire`}
              chargesLeft={engine.windChargesLeft}
            />
          </View>
        ) : (
          <Text style={styles.prompt} accessibilityLiveRegion="polite">
            {prompt}
          </Text>
        )}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  waiting: { opacity: opacity.disabled },
  face: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.stick.head,
  },
  gridColumn: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.stick.grid,
  },
  gridRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.stick.grid,
  },
  target: {
    position: 'absolute',
    backgroundColor: colors.text.primary,
    borderWidth: 2,
    borderColor: colors.stick.head,
  },
  stickShaft: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: colors.stick.shaft,
  },
  // A rectangle open at the top, like the stick's head in the original: the
  // cube sits between the two prongs.
  stickHead: {
    position: 'absolute',
    borderTopWidth: 0,
    borderColor: colors.stick.head,
    backgroundColor: colors.transparent,
  },
  powerTrack: {
    position: 'absolute',
    width: POWER_METER_WIDTH,
    backgroundColor: colors.indicatorOff,
    borderRadius: radii.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  powerFill: { backgroundColor: colors.accent },
  hitLabel: {
    position: 'absolute',
    ...textVariants.label,
    color: colors.text.secondary,
  },
  promptSlot: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.xs,
    alignItems: 'center',
  },
  prompt: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.xs,
    ...textVariants.label,
    color: colors.text.primary,
    textAlign: 'center',
  },
});

/** The cube's face in each team's colour, indexed by team. */
const teamFaceStyles = colors.team.map((teamColor) => ({
  backgroundColor: teamColor,
}));
