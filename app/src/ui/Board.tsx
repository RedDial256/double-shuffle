import { useEffect, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';

import {
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Line,
  Path,
  Rect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import { GestureDetector } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { bumperScale } from '../game/bumpers';
import {
  config,
  dispensers,
  farBandBoundaries,
  halfWidth,
  iceLength,
  nearBandBoundaries,
  yBoardEnd,
  yIceFar,
  yIceNear,
  yViewBottom,
  yViewTop,
} from '../game/config';
import type { GameEngine } from '../game/engine';
import { spreadLimit, spreadSigma } from '../game/throwSpread';
import { colors, opacity as opacityLevels } from '../theme';

import {
  boardStickOutline,
  boardStickShape,
  STICK_FADE_MS,
  STICK_RETURN_MS,
  STICK_STRIKE_MS,
  type StickPoint,
} from './boardStick';
import { useSettingsStore } from './settingsStore';
import { spriteSlots } from './spriteSlots';
import { useThrowStore } from './throwStore';
import { useBoardGesture } from './useBoardGesture';
import { useEngineState } from './useEngineState';

/**
 * Per cube: x, y, angle, visible, blast flash (1 just hit, fading to 0).
 * Per charge: x, y, radius, alpha, and whether it has exploded (1) or is
 * still flying (0).
 */
const CUBE_STRIDE = 5;
const CHARGE_STRIDE = 5;
/** Length of the guide line before any pull, in blocks. */
const GUIDE_MIN_REACH = 4;
/** Share of the ice the guide adds at full power. */
const GUIDE_REACH_SHARE = 0.85;
/** Radius of a wind charge in flight, in blocks. */
const BOLT_RADIUS = 0.5;
/** Per bumper: x, y, half size, alpha. */
const BUMPER_STRIDE = 4;
/** How long the board-aim stick takes to appear, in ms. */
const STICK_APPEAR_MS = 150;

/**
 * What the board-aim stick is doing: hidden, at rest behind the cube,
 * following a pull-back, or striking forward after a throw.
 */
type StickPhase = 'hidden' | 'resting' | 'pulling';

const shade = (hex: string, amount: number): string => {
  const packedColor = parseInt(hex.slice(1), 16);
  const ch = (channel: number) =>
    Math.max(
      0,
      Math.min(
        255,
        Math.round(
          channel + (amount >= 0 ? (255 - channel) * amount : channel * amount)
        )
      )
    );
  const red = ch((packedColor >> 16) & 255);
  const green = ch((packedColor >> 8) & 255);
  const blue = ch(packedColor & 255);
  return `#${((1 << 24) | (red << 16) | (green << 8) | blue).toString(16).slice(1)}`;
};

type Props = {
  engine: GameEngine;
};

export const Board = ({ engine }: Props) => {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEngineState(engine);
  const frame = useSharedValue<number[]>([]);
  const aim = useSharedValue<number[]>([0, 0, 0, 0, 0, 0]);
  // The stick behind the cube in board aim: where it points ([cube x, cube
  // y, throw direction x, direction y]), how far it is pulled back (0 to 1)
  // and how visible it is.
  const stickPose = useSharedValue<number[]>([0, 0, 0, -1]);
  const stickPull = useSharedValue(0);
  const stickOpacity = useSharedValue(0);

  // Fit the ice, the walls and a slice of each platform on screen (D-11,
  // D-27). The rest of the platforms falls outside the canvas.
  const worldW = config.rinkWidth + 2;
  const viewTop = yViewTop();
  const worldH = yViewBottom() - viewTop;
  const scale = size.w ? Math.min(size.w / worldW, size.h / worldH) : 1;
  // World x = 0 is the centre line of the rink, so it maps to mid-screen.
  const ox = size.w / 2;
  const oy = (size.h - worldH * scale) / 2 - viewTop * scale;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let stickPhase: StickPhase = 'hidden';
    let stickDirection = { x: 0, y: -1 };
    const loop = (now: number) => {
      engine.update((now - last) / 1000);
      last = now;
      const out: number[] = [];
      // Read every frame: a new match can change how many sprites there are.
      const frameSlots = spriteSlots(engine.mode);
      for (let slotIndex = 0; slotIndex < frameSlots.cubes; slotIndex++) {
        const cube = engine.cubes[slotIndex];
        if (cube && engine.isOnBoard(cube)) {
          out.push(
            cube.x,
            cube.y,
            cube.angle,
            1,
            cube.blastedFor / config.windBlastFlashSeconds
          );
        } else out.push(0, 0, 0, 0, 0);
      }
      for (let slotIndex = 0; slotIndex < frameSlots.charges; slotIndex++) {
        const charge = engine.charges[slotIndex];
        if (!charge) out.push(0, 0, 0, 0, 0);
        else if (charge.exploded) {
          // The ring grows out to the blast radius as the flash fades.
          const flashLeft = Math.max(
            0,
            charge.flash / config.windBlastFlashSeconds
          );
          out.push(
            charge.blastX,
            charge.blastY,
            engine.mode.windBlastRadius * (1 - flashLeft * flashLeft * 0.7),
            flashLeft,
            1
          );
        } else out.push(charge.x, charge.y, BOLT_RADIUS, 1, 0);
      }
      for (let slotIndex = 0; slotIndex < frameSlots.bumpers; slotIndex++) {
        const bumper = engine.bumpers[slotIndex];
        if (bumper) {
          out.push(
            bumper.x,
            bumper.y,
            bumper.halfSize * bumperScale(bumper),
            1
          );
        } else out.push(0, 0, 0, 0);
      }
      frame.value = out;

      // While lining up, a guide shows where the throw is heading. In the
      // stick view it follows the chosen hit and reaches further as the pull
      // builds power; on the board it follows the pull-back drag.
      const liveCube = engine.liveCube;
      if (engine.phase === 'aiming' && liveCube) {
        const { hitPoint, pullPower, boardShot } = useThrowStore.getState();
        const aimOnBoard = useSettingsStore.getState().throwView === 'board';
        let guide: number[] = [0, 0, 0, 0, 0, 0];
        if (aimOnBoard && boardShot) {
          const reach =
            GUIDE_MIN_REACH + boardShot.power * iceLength() * GUIDE_REACH_SHARE;
          guide = [
            1,
            liveCube.x,
            liveCube.y,
            liveCube.x + boardShot.directionX * reach,
            liveCube.y + boardShot.directionY * reach,
            boardShot.power,
          ];
        } else if (!aimOnBoard) {
          const turn =
            (-hitPoint.horizontal * config.hitAngleDeg * Math.PI) / 180;
          const reach =
            GUIDE_MIN_REACH + pullPower * iceLength() * GUIDE_REACH_SHARE;
          guide = [
            pullPower > 0 ? 1 : opacityLevels.dimmed,
            liveCube.x,
            liveCube.y,
            liveCube.x + Math.sin(turn) * reach,
            liveCube.y - Math.cos(turn) * reach,
            pullPower,
          ];
        }
        aim.value = guide;
      } else if (aim.value[0] !== 0) {
        aim.value = [0, 0, 0, 0, 0, 0];
      }

      // In board aim a stick sits behind the cube. It follows the pull-back,
      // eases back to rest when the pull is undone, and strikes forward and
      // fades when the cube is thrown.
      const boardShot = useThrowStore.getState().boardShot;
      const stickShown =
        engine.phase === 'aiming' &&
        liveCube !== null &&
        useSettingsStore.getState().throwView === 'board';
      if (stickShown && liveCube) {
        if (stickPhase === 'hidden') {
          stickDirection = { x: 0, y: -1 };
          stickPull.value = 0;
          stickOpacity.value = withTiming(1, { duration: STICK_APPEAR_MS });
          stickPhase = 'resting';
        }
        if (boardShot) {
          stickDirection = { x: boardShot.directionX, y: boardShot.directionY };
          // Setting the value directly cancels a return still under way.
          stickPull.value = boardShot.power;
          stickPhase = 'pulling';
        } else if (stickPhase === 'pulling') {
          stickPull.value = withTiming(0, { duration: STICK_RETURN_MS });
          stickPhase = 'resting';
        }
        stickPose.value = [
          liveCube.x,
          liveCube.y,
          stickDirection.x,
          stickDirection.y,
        ];
      } else if (stickPhase !== 'hidden') {
        // The pose stays where the cube was, so the stick strikes the spot
        // the cube left from.
        if (stickPhase === 'pulling') {
          stickPull.value = withTiming(0, {
            duration: STICK_STRIKE_MS,
            easing: Easing.in(Easing.quad),
          });
          stickOpacity.value = withDelay(
            STICK_STRIKE_MS,
            withTiming(0, { duration: STICK_FADE_MS })
          );
        } else {
          stickOpacity.value = withTiming(0, { duration: STICK_FADE_MS });
        }
        stickPhase = 'hidden';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine, frame, aim, stickPose, stickPull, stickOpacity]);

  const gesture = useBoardGesture(engine, {
    scale,
    ox,
    oy,
    height: size.h,
  });

  const onLayout = (event: LayoutChangeEvent) =>
    setSize({
      w: event.nativeEvent.layout.width,
      h: event.nativeEvent.layout.height,
    });

  const dispenserList = useMemo(() => dispensers(), []);
  // Re-read on every render: the engine emits a state event when a match starts.
  const slots = spriteSlots(engine.mode);
  // During the round summary, ring the cubes that scored and dim the rest.
  const showResult =
    (engine.phase === 'round_break' || engine.phase === 'game_over') &&
    engine.lastResult;
  const scoring = new Set(showResult ? engine.lastResult?.scoring : []);
  const hw = halfWidth();
  const yFar = yIceFar();
  const yNear = yIceNear();

  return (
    <View style={styles.fill} onLayout={onLayout}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ translateX: ox }, { translateY: oy }, { scale }]}>
          {/* Platforms */}
          <Rect
            x={-hw}
            y={0}
            width={hw * 2}
            height={yFar}
            color={colors.board.platform}
          />
          <Rect
            x={-hw}
            y={yNear}
            width={hw * 2}
            height={yBoardEnd() - yNear}
            color={colors.board.platform}
          />
          {/* Ice */}
          <Rect
            x={-hw}
            y={yFar}
            width={hw * 2}
            height={yNear - yFar}
            color={colors.board.ice}
          />
          {/* Far (live) bands, deepest first, then the decorative near bands */}
          {[0, 1, 2].map((bandIndex) => (
            <Rect
              key={`fb${bandIndex}`}
              x={-hw}
              y={yFar + config.band * bandIndex}
              width={hw * 2}
              height={config.band}
              color={colors.board.iceBands[bandIndex]}
            />
          ))}
          {[0, 1, 2].map((bandIndex) => (
            <Rect
              key={`nb${bandIndex}`}
              x={-hw}
              y={yNear - config.band * (bandIndex + 1)}
              width={hw * 2}
              height={config.band}
              color={colors.board.iceBands[bandIndex]}
            />
          ))}
          {[...farBandBoundaries(), ...nearBandBoundaries()].map(
            (boundaryY, boundaryIndex) => (
              <Rect
                key={`d${boundaryIndex}`}
                x={-hw}
                y={boundaryY - config.divider / 2}
                width={hw * 2}
                height={config.divider}
                color={colors.board.divider}
              />
            )
          )}
          {/* Starting line */}
          <Rect
            x={-hw}
            y={yNear - 0.1}
            width={hw * 2}
            height={0.2}
            color={colors.board.startLine}
          />
          {/* Walls + dispensers */}
          <Rect
            x={-hw - 1}
            y={0}
            width={1}
            height={yBoardEnd()}
            color={colors.board.wall}
          />
          <Rect
            x={hw}
            y={0}
            width={1}
            height={yBoardEnd()}
            color={colors.board.wall}
          />
          {dispenserList.map((dispenser, dispenserIndex) => (
            <Rect
              key={`disp${dispenserIndex}`}
              x={dispenser.x < 0 ? dispenser.x - 0.9 : dispenser.x}
              y={dispenser.y - 0.4}
              width={0.9}
              height={0.8}
              color={colors.board.dispenser}
            />
          ))}

          {/* Random bumpers, growing in and shrinking away */}
          {Array.from({ length: slots.bumpers }, (_, slotIndex) => (
            <BumperSprite
              key={`b${slotIndex}`}
              frame={frame}
              offset={
                slots.cubes * CUBE_STRIDE +
                slots.charges * CHARGE_STRIDE +
                slotIndex * BUMPER_STRIDE
              }
            />
          ))}

          {/* The stick in board aim, under the cubes it reaches around */}
          <BoardStickSprite
            pose={stickPose}
            pull={stickPull}
            opacity={stickOpacity}
          />

          {/* Cubes */}
          {Array.from({ length: slots.cubes }, (_, slotIndex) => (
            <CubeSprite
              key={`c${slotIndex}`}
              frame={frame}
              index={slotIndex}
              team={engine.cubes[slotIndex]?.team ?? 0}
              knocked={engine.cubes[slotIndex]?.knockedBack ?? false}
              highlight={
                !showResult
                  ? 'none'
                  : scoring.has(engine.cubes[slotIndex]!)
                    ? 'scored'
                    : 'dimmed'
              }
            />
          ))}

          {/* Wind charges / blasts */}
          {Array.from({ length: slots.charges }, (_, slotIndex) => (
            <ChargeSprite
              key={`w${slotIndex}`}
              frame={frame}
              offset={slots.cubes * CUBE_STRIDE + slotIndex * CHARGE_STRIDE}
            />
          ))}

          <AimOverlay aim={aim} team={engine.currentTeam} />
        </Group>
      </Canvas>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} />
      </GestureDetector>
    </View>
  );
};

const CubeSprite = ({
  frame,
  index,
  team,
  knocked,
  highlight,
}: {
  frame: SharedValue<number[]>;
  index: number;
  team: number;
  knocked: boolean;
  highlight: 'none' | 'scored' | 'dimmed';
}) => {
  const base = colors.team[team];
  const transform = useDerivedValue(() => {
    const frameValues = frame.value;
    const offset = index * CUBE_STRIDE;
    return [
      { translateX: frameValues[offset] ?? 0 },
      { translateY: frameValues[offset + 1] ?? 0 },
      { rotate: frameValues[offset + 2] ?? 0 },
    ];
  });
  const opacity = useDerivedValue(
    () => frame.value[index * CUBE_STRIDE + 3] ?? 0
  );
  const blastOpacity = useDerivedValue(
    () => (frame.value[index * CUBE_STRIDE + 4] ?? 0) * 0.85
  );
  return (
    <Group transform={transform} opacity={opacity}>
      {highlight === 'scored' && (
        <Rect
          x={-0.72}
          y={-0.72}
          width={1.44}
          height={1.44}
          color={colors.board.scoredRing}
          style="stroke"
          strokeWidth={0.14}
        />
      )}
      <Group
        opacity={
          highlight === 'dimmed' ? opacityLevels.dimmed : opacityLevels.full
        }>
        <Rect
          x={-0.5}
          y={-0.5}
          width={1}
          height={1}
          color={shade(base, -0.25)}
        />
        <Rect x={-0.38} y={-0.38} width={0.76} height={0.76} color={base} />
        <Rect
          x={-0.18}
          y={-0.18}
          width={0.36}
          height={0.36}
          color={shade(base, 0.35)}
        />
        {knocked && (
          <Rect
            x={-0.1}
            y={-0.1}
            width={0.2}
            height={0.2}
            color={colors.board.knockedMarker}
          />
        )}
      </Group>
      {/* A wind blast just hit this cube. */}
      <Rect
        x={-0.5}
        y={-0.5}
        width={1}
        height={1}
        color={colors.board.blastFlash}
        opacity={blastOpacity}
      />
    </Group>
  );
};

/** How far a bumper's shadow falls, as a share of its half size. */
const BUMPER_SHADOW_SHIFT = 0.35;
/** Width of the lit top and left edges, as a share of the half size. */
const BUMPER_HIGHLIGHT_WIDTH = 0.18;

/**
 * A block of ice raised a level above the rink, seen from above: a pale
 * square lit from the top left, with its shadow falling to the bottom right.
 * Drawn as a unit square from -1 to 1, scaled to the block's half size.
 */
const BumperSprite = ({
  frame,
  offset,
}: {
  frame: SharedValue<number[]>;
  /** Where this bumper's values start in `frame`, after cubes and charges. */
  offset: number;
}) => {
  const transform = useDerivedValue(() => [
    { translateX: frame.value[offset] ?? 0 },
    { translateY: frame.value[offset + 1] ?? 0 },
    { scale: frame.value[offset + 2] ?? 0 },
  ]);
  const opacity = useDerivedValue(() => frame.value[offset + 3] ?? 0);
  return (
    <Group transform={transform} opacity={opacity}>
      <Rect
        x={-1 + BUMPER_SHADOW_SHIFT}
        y={-1 + BUMPER_SHADOW_SHIFT}
        width={2}
        height={2}
        color={colors.board.bumperShadow}
      />
      <Rect x={-1} y={-1} width={2} height={2} color={colors.board.bumper} />
      <Rect
        x={-1}
        y={-1}
        width={2}
        height={BUMPER_HIGHLIGHT_WIDTH}
        color={colors.board.bumperHighlight}
      />
      <Rect
        x={-1}
        y={-1}
        width={BUMPER_HIGHLIGHT_WIDTH}
        height={2}
        color={colors.board.bumperHighlight}
      />
      <Rect
        x={-1}
        y={-1}
        width={2}
        height={2}
        color={colors.board.bumperEdge}
        style="stroke"
        strokeWidth={0.12}
      />
    </Group>
  );
};

/**
 * A closed path through `points`, given in the stick's frame, placed on the
 * board at the cube in `pose` and turned to face the throw.
 */
const stickPath = (points: StickPoint[], pose: number[]) => {
  'worklet';
  const [cubeX, cubeY, directionX, directionY] = pose;
  const builder = Skia.PathBuilder.Make();
  points.forEach((point, pointIndex) => {
    // Right of the throw is (-directionY, directionX); back is its reverse.
    const worldX = cubeX - directionY * point.across - directionX * point.back;
    const worldY = cubeY + directionX * point.across - directionY * point.back;
    if (pointIndex === 0) builder.moveTo(worldX, worldY);
    else builder.lineTo(worldX, worldY);
  });
  builder.close();
  return builder.detach();
};

/**
 * The shuffle stick behind the cube in board aim (`boardStick.ts`). It comes
 * back and grows with the pull, and at full power its head wraps the cube.
 */
const BoardStickSprite = ({
  pose,
  pull,
  opacity,
}: {
  pose: SharedValue<number[]>;
  pull: SharedValue<number>;
  opacity: SharedValue<number>;
}) => {
  const outline = useDerivedValue(() =>
    boardStickOutline(boardStickShape(pull.value))
  );
  const headPath = useDerivedValue(() =>
    stickPath(outline.value.head, pose.value)
  );
  const shaftPath = useDerivedValue(() =>
    stickPath(outline.value.shaft, pose.value)
  );
  return (
    <Group opacity={opacity}>
      <Path path={shaftPath} color={colors.stick.shaft} />
      <Path
        path={shaftPath}
        color={colors.stick.head}
        style="stroke"
        strokeWidth={0.06}
      />
      <Path path={headPath} color={colors.stick.head} />
    </Group>
  );
};

const ChargeSprite = ({
  frame,
  offset,
}: {
  frame: SharedValue<number[]>;
  /** Where this charge's values start in `frame`, after all the cubes. */
  offset: number;
}) => {
  const cx = useDerivedValue(() => frame.value[offset] ?? 0);
  const cy = useDerivedValue(() => frame.value[offset + 1] ?? 0);
  const center = useDerivedValue(() => vec(cx.value, cy.value));
  const radius = useDerivedValue(() => frame.value[offset + 2] ?? 0);
  const alpha = useDerivedValue(() => frame.value[offset + 3] ?? 0);
  const exploded = useDerivedValue(() => frame.value[offset + 4] ?? 0);

  // In flight: a pale ball of wind with a blue swirl inside.
  const boltOpacity = useDerivedValue(() => (exploded.value ? 0 : alpha.value));
  const swirlRadius = useDerivedValue(() => radius.value * 0.5);
  // Exploded: a pale burst and a blue ring that grows and fades.
  const burstOpacity = useDerivedValue(() =>
    exploded.value ? alpha.value * 0.6 : 0
  );
  const ringOpacity = useDerivedValue(() => (exploded.value ? alpha.value : 0));
  return (
    <Group>
      <Circle
        c={center}
        r={radius}
        color={colors.board.windCharge}
        opacity={burstOpacity}
      />
      <Circle
        c={center}
        r={radius}
        color={colors.board.windSwirl}
        opacity={ringOpacity}
        style="stroke"
        strokeWidth={0.3}
      />
      <Group opacity={boltOpacity}>
        <Circle c={center} r={radius} color={colors.board.windCharge} />
        <Circle
          c={center}
          r={radius}
          color={colors.board.windSwirl}
          style="stroke"
          strokeWidth={0.1}
        />
        <Circle
          c={center}
          r={swirlRadius}
          color={colors.board.windSwirl}
          style="stroke"
          strokeWidth={0.09}
        />
      </Group>
    </Group>
  );
};

/** Aim lines shorter than this, in blocks, draw no cone. */
const MIN_CONE_REACH = 0.25;
/** Half-widths of the cone per block of reach: the hard limit, and 1 σ. */
const CONE_LIMIT_TANGENT = Math.tan(spreadLimit());
const CONE_SIGMA_TANGENT = Math.tan(spreadSigma());

/**
 * A wedge from the cube along the aim line in `aim` ([active, originX,
 * originY, tipX, tipY, power]), `tangent` blocks wide either side per block
 * of reach.
 */
const useConePath = (aim: SharedValue<number[]>, tangent: number) => {
  return useDerivedValue(() => {
    const [, originX, originY, tipX, tipY] = aim.value;
    const builder = Skia.PathBuilder.Make();
    const reach = Math.hypot(tipX - originX, tipY - originY);
    if (reach < MIN_CONE_REACH) return builder.detach();
    // Right of the aim: +X on a straight throw, as in throwSpread.ts.
    const rightX = -(tipY - originY) / reach;
    const rightY = (tipX - originX) / reach;
    const spread = reach * tangent;
    builder.moveTo(originX, originY);
    builder.lineTo(tipX + rightX * spread, tipY + rightY * spread);
    builder.lineTo(tipX - rightX * spread, tipY - rightY * spread);
    builder.close();
    return builder.detach();
  });
};

const AimOverlay = ({
  aim,
  team,
}: {
  aim: SharedValue<number[]>;
  team: number;
}) => {
  const color = shade(colors.team[team], 0.2);
  const p1 = useDerivedValue(() => vec(aim.value[1], aim.value[2]));
  const p2 = useDerivedValue(() => vec(aim.value[3], aim.value[4]));
  const opacity = useDerivedValue(() => aim.value[0]);
  // Where a throw can go (D-32): the whole cone, and a denser middle where
  // about two throws in three land.
  const limitCone = useConePath(aim, CONE_LIMIT_TANGENT);
  const sigmaCone = useConePath(aim, CONE_SIGMA_TANGENT);
  return (
    <Group opacity={opacity}>
      <Path path={limitCone} color={color} opacity={opacityLevels.faint} />
      <Path path={sigmaCone} color={color} opacity={opacityLevels.faint} />
      <Path
        path={limitCone}
        color={color}
        opacity={opacityLevels.dimmed}
        style="stroke"
        strokeWidth={0.06}
      />
      <Line p1={p1} p2={p2} color={color} style="stroke" strokeWidth={0.12}>
        <DashPathEffect intervals={[0.4, 0.3]} />
      </Line>
    </Group>
  );
};

const styles = StyleSheet.create({ fill: { flex: 1 } });
