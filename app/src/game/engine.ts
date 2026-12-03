/**
 * Match engine: physics (planck), turn loop, wind charges and the win
 * condition.
 *
 * Framework-free on purpose: the React/Skia layer only calls the public
 * methods, calls `update(dt)` every frame and reads the public state.
 */
import type { Body } from 'planck';
import { Box, Vec2, World } from 'planck';

import type { Bumper } from './bumpers';
import {
  bumperBlocks,
  bumperReach,
  distanceToBumper,
  drawSeconds,
  findBumperSpot,
} from './bumpers';
import {
  config,
  dampAt,
  dispensers,
  halfWidth,
  yBoardEnd,
  yIceFar,
  yIceNear,
} from './config';
import {
  centreHit,
  type HitPoint,
  type HitShot,
  shotFromHit,
} from './hitPoint';
import type { GameMode } from './mode';
import { defaultMode } from './mode';
import type { CubeState, RoundResult } from './scoring';
import { scoreRound } from './scoring';
import { drawThrowDeviation } from './throwSpread';

export type Phase =
  'aiming' | 'sliding' | 'resolving' | 'round_break' | 'game_over';

export type Cube = {
  id: number;
  team: number;
  state: CubeState;
  knockedBack: boolean;
  /** Damping multiplier from the hit, until the cube settles (D-30). */
  dampScale: number;
  /** Blocks left of a lifted shot's low-friction skim. */
  skimLeft: number;
  /** Seconds left of the flash a wind blast leaves on the cube it hits. */
  blastedFor: number;
  body: Body;
  slowFor: number;
  // Mirrors of the body, refreshed every step so render/scoring read plain data.
  x: number;
  y: number;
  angle: number;
  forwardEdgeY: number;
};

export type WindCharge = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  travelled: number;
  exploded: boolean;
  /** Seconds of blast flash left. */
  flash: number;
  blastX: number;
  blastY: number;
};

const FIXED_DT = 1 / 120;
const HALF = 0.5;

export type EngineEvent =
  | { type: 'state' } // anything the HUD should re-read
  | { type: 'message'; text: string; seconds: number }
  | { type: 'round_ended'; result: RoundResult; round: number }
  | { type: 'game_over'; winner: number };

type Listener = (event: EngineEvent) => void;

export class GameEngine {
  /** Rules of the current match, set by `startMatch()`. */
  mode: Readonly<GameMode> = defaultMode;
  /** What the messages call each team; the player can rename them by colour. */
  teamNames: readonly [string, string] = config.teamNames;
  phase: Phase = 'aiming';
  scores: [number, number] = [0, 0];
  roundIndex = 0;
  firstShooter = 0;
  currentTeam = 0;
  shotsLeft: [number, number] = [0, 0];
  roundKilled: [boolean, boolean] = [false, false];
  windChargesLeft = 0;
  /** Random numbers for the hit wobble; tests replace it to be repeatable. */
  random: () => number = Math.random;
  /** What the last throw's hit did, for the throw panel. */
  lastShot: HitShot | null = null;

  /**
   * Random numbers for where bumpers appear and how long they stay; tests
   * replace it to make a match repeatable.
   */
  bumperRandom: () => number = Math.random;
  /** The bumpers on the ice right now, never any in a mode without them. */
  bumpers: Bumper[] = [];
  /**
   * Random numbers for how far each throw strays from the aim; tests
   * replace it to make a throw repeatable (D-32).
   */
  spreadRandom: () => number = Math.random;
  /** Angle the last throw strayed from the aim, in radians (D-32). */
  lastDeviation = 0;
  cubes: Cube[] = [];
  charges: WindCharge[] = [];
  liveCube: Cube | null = null;
  lastResult: RoundResult | null = null;
  /** 1-based number of the round `lastResult` belongs to. */
  lastResultRound = 0;
  winner = -1;
  /**
   * While paused, `update` does nothing. Physics, wind charges and the
   * between-throw timers all run on the engine's own clock, so they freeze
   * exactly where they were.
   */
  paused = false;

  private world: World;
  private bumperBodies = new Map<number, Body>();
  /** The two side walls, so their bounce can be changed live. */
  private wallBodies: Body[] = [];
  /** Id of the last cube whose throw has been given its spread. */
  private spreadCubeId = -1;
  /** Clock time when the next bumper may appear. */
  private nextBumperAt = 0;
  private nextId = 0;
  private acc = 0;
  private slideTime = 0;
  private timers: { at: number; fn: () => void }[] = [];
  private clock = 0;
  private listeners = new Set<Listener>();

  constructor() {
    this.world = this.buildWorld();
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(event: EngineEvent) {
    this.listeners.forEach((listener) => listener(event));
  }

  private buildWorld(): World {
    const world = new World({ gravity: Vec2(0, 0) });
    // Side walls run the whole length of the board. The ends are open: a cube
    // that crosses them leaves play.
    const hw = halfWidth();
    const len = yBoardEnd();
    const thick = 2;
    for (const side of [-1, 1]) {
      const wall = world.createBody({
        type: 'static',
        position: Vec2(side * (hw + thick / 2), len / 2),
      });
      this.wallBodies.push(wall);
      wall.createFixture({
        shape: new Box(thick / 2, len / 2 + 5),
        friction: 0,
        restitution: config.wallBounce,
      });
    }
    return world;
  }

  /**
   * Applies `config.wallBounce` and `config.cubeBounce` to the walls and the
   * cubes already on the board. The debug panel calls it after changing
   * them; new cubes pick the values up anyway.
   */
  refreshMaterials() {
    for (const wall of this.wallBodies) {
      for (
        let fixture = wall.getFixtureList();
        fixture;
        fixture = fixture.getNext()
      ) {
        fixture.setRestitution(config.wallBounce);
      }
    }
    for (const cube of this.cubes) {
      for (
        let fixture = cube.body.getFixtureList();
        fixture;
        fixture = fixture.getNext()
      ) {
        fixture.setRestitution(config.cubeBounce);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Match / round flow
  // -------------------------------------------------------------------------

  /** Start a new match. Without a `mode`, the previous match's rules are kept. */
  startMatch(mode: Readonly<GameMode> = this.mode) {
    this.mode = Object.freeze({ ...mode });
    this.scores = [0, 0];
    this.roundIndex = 0;
    this.firstShooter = 0;
    this.winner = -1;
    this.timers = [];
    this.clearBumpers();
    this.startRound();
  }

  restart() {
    this.startMatch();
  }

  /** Skip the rest of the round summary and start the next round now. */
  nextRound() {
    if (this.phase !== 'round_break') return;
    this.timers = [];
    this.startRound();
  }

  private startRound() {
    this.clearCubes();
    this.shotsLeft = [this.mode.cubesPerRound, this.mode.cubesPerRound];
    this.roundKilled = [false, false];
    this.lastResult = null;
    this.beginTurn(this.firstShooter);
  }

  private beginTurn(team: number) {
    this.currentTeam = team;
    this.phase = 'aiming';
    this.windChargesLeft = this.mode.windChargesPerThrow;
    this.slideTime = 0;

    const body = this.world.createBody({
      type: 'dynamic',
      position: Vec2(0, yIceNear() - HALF),
      angularDamping: config.angularDamp,
      bullet: true,
    });
    body.createFixture({
      shape: new Box(HALF, HALF),
      density: 1,
      friction: 0,
      restitution: config.cubeBounce,
    });
    body.setAwake(false);

    const cube: Cube = {
      id: this.nextId++,
      team,
      state: 'racked',
      knockedBack: false,
      blastedFor: 0,
      dampScale: 1,
      skimLeft: 0,
      body,
      slowFor: 0,
      x: 0,
      y: yIceNear() - HALF,
      angle: 0,
      forwardEdgeY: yIceNear() - 2 * HALF,
    };
    this.cubes.push(cube);
    this.liveCube = cube;
    this.sync(cube);
    this.emit({ type: 'state' });
  }

  private advanceTurn() {
    const other = 1 - this.currentTeam;
    if (this.canThrow(other)) this.beginTurn(other);
    else if (this.canThrow(this.currentTeam)) this.beginTurn(this.currentTeam);
    else this.endRound();
  }

  private canThrow(team: number) {
    return this.shotsLeft[team] > 0 && !this.roundKilled[team];
  }

  private endRound() {
    this.phase = 'round_break';
    const result = scoreRound(this.cubes);
    this.lastResult = result;
    this.lastResultRound = this.roundIndex + 1;

    for (const team of [0, 1]) {
      this.scores[team] += result.points[team];
      if (!this.mode.allowNegativeMatchScore) {
        this.scores[team] = Math.max(0, this.scores[team]);
      }
    }
    this.emit({ type: 'round_ended', result, round: this.roundIndex });

    const winner = this.findWinner();
    if (winner !== -1) {
      this.phase = 'game_over';
      this.winner = winner;
      this.emit({ type: 'game_over', winner });
      this.emit({ type: 'state' });
      return;
    }

    this.roundIndex += 1;
    if (this.mode.alternateFirstShooter) {
      this.firstShooter = 1 - this.firstShooter;
    }
    this.after(config.roundBreakDelay, () => {
      if (this.phase === 'round_break') this.startRound();
    });
    this.emit({ type: 'state' });
  }

  private findWinner(): number {
    const reached = [0, 1].filter(
      (team) => this.scores[team] >= this.mode.targetScore
    );
    if (reached.length === 0) return -1;
    if (reached.length === 1) return reached[0];
    // Both crossed the line in the same round — the higher total takes it.
    return this.scores[0] >= this.scores[1] ? 0 : 1;
  }

  /** Takes every bumper off the ice, for a new match. */
  private clearBumpers() {
    for (const body of this.bumperBodies.values()) this.world.destroyBody(body);
    this.bumperBodies.clear();
    this.bumpers = [];
    this.nextBumperAt = this.clock;
  }

  /**
   * Ages the bumpers, takes away the ones whose time is up and adds a new
   * one when it is due. Runs in every phase, whoever's turn it is, so the
   * ice keeps changing while a player aims (D-31).
   */
  private stepBumpers(dt: number) {
    if (this.phase === 'game_over') return;
    for (const bumper of this.bumpers) bumper.age += dt;
    for (const bumper of this.bumpers) {
      if (bumper.age < bumper.lifetime) continue;
      const body = this.bumperBodies.get(bumper.id);
      if (body) this.world.destroyBody(body);
      this.bumperBodies.delete(bumper.id);
    }
    this.bumpers = this.bumpers.filter(
      (bumper) => bumper.age < bumper.lifetime
    );

    if (this.bumpers.length >= this.mode.bumpers) return;
    if (this.clock < this.nextBumperAt) return;
    this.nextBumperAt =
      this.clock +
      drawSeconds(config.bumperSpawnDelaySeconds, this.bumperRandom);
    const cubes = this.cubes
      .filter((cube) => this.isOnBoard(cube))
      .map((cube) => ({
        x: cube.x,
        y: cube.y,
        reach: HALF * Math.SQRT2,
        clearance: config.bumperCubeClearance,
      }));
    const bumpers = this.bumpers.map((bumper) => ({
      x: bumper.x,
      y: bumper.y,
      reach: bumperReach(bumper.halfSize),
      clearance: config.bumperGap,
    }));
    const spot = findBumperSpot(this.bumperRandom, [...cubes, ...bumpers]);
    if (!spot) return;
    const bumper: Bumper = {
      id: this.nextId++,
      ...spot,
      halfSize: config.bumperHalfSize,
      age: 0,
      lifetime: drawSeconds(config.bumperLifetimeSeconds, this.bumperRandom),
    };
    const body = this.world.createBody({
      type: 'static',
      position: Vec2(bumper.x, bumper.y),
    });
    body.createFixture({
      shape: new Box(bumper.halfSize, bumper.halfSize),
      friction: 0,
      restitution: config.bumperBounce,
    });
    this.bumperBodies.set(bumper.id, body);
    this.bumpers.push(bumper);
  }

  private clearCubes() {
    for (const cube of this.cubes) this.world.destroyBody(cube.body);
    this.cubes = [];
    this.charges = [];
    this.liveCube = null;
  }

  // -------------------------------------------------------------------------
  // Throwing
  // -------------------------------------------------------------------------

  canAim() {
    return this.phase === 'aiming' && this.liveCube !== null;
  }

  /** Slide the racked cube along the starting line. */
  placeCubeAtX(targetX: number) {
    if (!this.canAim() || !this.liveCube) return;
    const limit = halfWidth() - 0.6;
    const px = Math.max(-limit, Math.min(limit, targetX));
    this.liveCube.body.setPosition(Vec2(px, yIceNear() - HALF));
    this.sync(this.liveCube);
  }

  /**
   * Throw the live cube. `dx, dy` is the aimed direction (forward is -Y) and
   * `power` runs from 0 to 1. `hitPoint` is where the shuffle stick struck the
   * cube's face: it turns the throw, changes how it grips the ice and adds a
   * little wobble off centre (hitPoint.ts).
   */
  launch(
    dx: number,
    dy: number,
    power: number,
    hitPoint: Readonly<HitPoint> = centreHit
  ) {
    const cube = this.liveCube;
    if (!this.canAim() || !cube) return;
    this.phase = 'sliding';
    this.slideTime = 0;
    cube.state = 'live';
    cube.slowFor = 0;
    const shot = shotFromHit(
      hitPoint,
      Math.max(0, Math.min(1, power)),
      this.random
    );
    cube.dampScale = shot.dampScale;
    cube.skimLeft = shot.skimBlocks;
    this.lastShot = shot;
    const speed =
      config.launchSpeedMin +
      (config.launchSpeedMax - config.launchSpeedMin) * shot.power;
    const cos = Math.cos(shot.angle);
    const sin = Math.sin(shot.angle);
    // Rotate the aimed direction; with forward as -Y, a positive angle turns
    // towards +X.
    const directionX = dx * cos - dy * sin;
    const directionY = dx * sin + dy * cos;
    cube.body.setAwake(true);
    cube.body.setLinearVelocity(Vec2(directionX * speed, directionY * speed));
    this.emit({ type: 'state' });
  }

  // -------------------------------------------------------------------------
  // Wind charges
  // -------------------------------------------------------------------------

  get defendingTeam() {
    return 1 - this.currentTeam;
  }

  canFireWindCharge() {
    return this.phase === 'sliding' && this.windChargesLeft > 0;
  }

  /** Fire the dispenser closest to a world point. */
  fireWindChargeNear(wx: number, wy: number): boolean {
    if (!this.canFireWindCharge()) return false;
    let best = null as ReturnType<typeof dispensers>[number] | null;
    let bestD = Infinity;
    for (const dispenser of dispensers()) {
      const dist = Math.hypot(dispenser.x - wx, dispenser.y - wy);
      if (dist < bestD) {
        bestD = dist;
        best = dispenser;
      }
    }
    if (!best) return false;
    this.charges.push({
      x: best.x,
      y: best.y,
      dx: best.nx,
      dy: best.ny,
      travelled: 0,
      exploded: false,
      flash: 0,
      blastX: 0,
      blastY: 0,
    });
    this.windChargesLeft -= 1;
    this.emit({ type: 'state' });
    return true;
  }

  private stepCharges(dt: number) {
    for (const charge of this.charges) {
      if (charge.exploded) {
        charge.flash -= dt;
        continue;
      }
      const step = config.windTravelSpeed * dt;
      charge.x += charge.dx * step;
      charge.y += charge.dy * step;
      charge.travelled += step;

      const hitCube = this.cubes.some(
        (cube) =>
          this.isOnBoard(cube) &&
          Math.hypot(cube.x - charge.x, cube.y - charge.y) <
            config.windTriggerDistance
      );
      // A charge also bursts against a bumper, as it would against a wall.
      const hitBumper = this.bumpers.some(
        (bumper) =>
          distanceToBumper(bumper, charge.x, charge.y) <
          config.windTriggerDistance - HALF
      );
      if (hitCube || hitBumper || charge.travelled >= config.windMaxTravel) {
        this.detonate(charge);
      }
    }
    this.charges = this.charges.filter(
      (charge) => !charge.exploded || charge.flash > 0
    );
  }

  private detonate(charge: WindCharge) {
    charge.exploded = true;
    charge.flash = config.windBlastFlashSeconds;
    charge.blastX = charge.x;
    charge.blastY = charge.y;
    const radius = this.mode.windBlastRadius;

    for (const cube of this.cubes) {
      if (!this.isOnBoard(cube)) continue;
      const ox = cube.x - charge.x;
      const oy = cube.y - charge.y;
      const dist = Math.hypot(ox, oy);
      if (dist > radius) continue;
      // A bumper between the blast and the cube takes the wind for it.
      const shielded = this.bumpers.some((bumper) =>
        bumperBlocks(bumper, charge.x, charge.y, cube.x, cube.y)
      );
      if (shielded) continue;

      // Directly away from ground zero; a cube dead on top gets pushed along
      // the charge's own heading instead of nowhere.
      const ax = dist > 0.01 ? ox / dist : charge.dx;
      const ay = dist > 0.01 ? oy / dist : charge.dy;
      const impulse = this.mode.windBlastImpulse * (1 - dist / radius);

      this.disturb(cube);
      cube.blastedFor = config.windBlastFlashSeconds;
      cube.body.applyLinearImpulse(
        Vec2(ax * impulse, ay * impulse),
        cube.body.getWorldCenter(),
        true
      );

      // +Y is backwards (towards the shooter's own platform): a push that
      // leaves the thrown cube heading that way costs the throw a point.
      // Only the cube being thrown can earn the penalty (docs/decisions.md D-15);
      // anything else the blast catches is just moved.
      if (
        cube === this.liveCube &&
        cube.body.getLinearVelocity().y > config.windBackwardPenaltySpeed
      ) {
        cube.knockedBack = true;
      }
    }
    this.emit({ type: 'state' });
  }

  // -------------------------------------------------------------------------
  // Cube state
  // -------------------------------------------------------------------------

  isOnBoard(cube: Cube) {
    return (
      cube.state === 'racked' ||
      cube.state === 'live' ||
      cube.state === 'settled'
    );
  }

  private disturb(cube: Cube) {
    if (cube.state === 'settled') {
      cube.state = 'live';
      cube.slowFor = 0;
      cube.body.setAwake(true);
    }
  }

  private sync(cube: Cube) {
    const position = cube.body.getPosition();
    cube.x = position.x;
    cube.y = position.y;
    cube.angle = cube.body.getAngle();
    const extent =
      HALF * (Math.abs(Math.cos(cube.angle)) + Math.abs(Math.sin(cube.angle)));
    cube.forwardEdgeY = cube.y - extent;
  }

  private stepCube(cube: Cube, dt: number) {
    if (cube.state === 'racked' || !this.isOnBoard(cube)) return;
    const velocity = cube.body.getLinearVelocity();
    const speed = Math.hypot(velocity.x, velocity.y);

    // A cube at rest can still be barged by a later throw (takeout shot).
    if (cube.state === 'settled') {
      if (speed > config.stopSpeed) {
        cube.state = 'live';
        cube.slowFor = 0;
      } else {
        return;
      }
    }

    // A lifted shot skims at first, then grips; a low one grips harder.
    if (cube.skimLeft > 0) {
      cube.skimLeft = Math.max(0, cube.skimLeft - speed * dt);
      cube.body.setLinearDamping(config.liftedSkimDamp);
    } else {
      cube.body.setLinearDamping(dampAt(cube.y) * cube.dampScale);
    }

    // Every part of the cube past the far edge of the ice: nothing holds it up
    // any more and it drops. A cube with any part still on the ice stays in
    // play, as a block does in Minecraft (docs/decisions.md D-03).
    const rearEdgeY = 2 * cube.y - cube.forwardEdgeY;
    if (rearEdgeY < yIceFar()) {
      this.leaveBoard(cube, 'off_the_back', 'off_the_back');
      return;
    }

    // All the way back onto the shooter's own platform: every part of the
    // cube is behind the starting line (docs/decisions.md D-16).
    if (cube.forwardEdgeY > yIceNear()) {
      if (cube.knockedBack) {
        this.leaveBoard(cube, 'killed_back', 'round_killer');
      } else this.leaveBoard(cube, 'off_the_back', 'off_the_back'); // D-06: no penalty
      return;
    }

    if (speed < config.stopSpeed) {
      cube.slowFor += dt;
      if (cube.slowFor >= config.stopTime) this.settle(cube);
    } else {
      cube.slowFor = 0;
    }
  }

  private settle(cube: Cube) {
    cube.state = 'settled';
    // The hit's effect lasts one slide; a barged cube slides as normal.
    cube.dampScale = 1;
    cube.skimLeft = 0;
    cube.body.setLinearVelocity(Vec2(0, 0));
    cube.body.setAngularVelocity(0);
  }

  private leaveBoard(cube: Cube, state: CubeState, reason: string) {
    cube.state = state;
    cube.body.setLinearVelocity(Vec2(0, 0));
    cube.body.setActive(false);

    if (reason === 'round_killer') {
      const team = cube.team;
      this.roundKilled[team] = true;
      this.shotsLeft[team] = 0;
      this.emit({
        type: 'message',
        text: `THE ROUND KILLER!\n${this.teamNames[team]} loses the rest of the round.`,
        seconds: 3,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Frame loop
  // -------------------------------------------------------------------------

  private after(seconds: number, fn: () => void) {
    this.timers.push({ at: this.clock + seconds, fn });
  }

  setTeamNames(teamNames: readonly [string, string]) {
    this.teamNames = teamNames;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  /** Advance by `dt` real seconds, in fixed physics steps. */
  update(dt: number) {
    if (this.paused) return;
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= FIXED_DT) {
      this.acc -= FIXED_DT;
      this.step(FIXED_DT);
    }
  }

  private step(dt: number) {
    this.clock += dt;
    // Before the physics step, so the cube leaves the line on its new heading.
    this.applyThrowSpread();
    this.world.step(dt, 8, 3);
    for (const cube of this.cubes) {
      if (this.isOnBoard(cube)) this.sync(cube);
      cube.blastedFor = Math.max(0, cube.blastedFor - dt);
    }
    for (const cube of this.cubes) this.stepCube(cube, dt);
    this.stepCharges(dt);
    this.stepBumpers(dt);

    if (this.phase === 'sliding') {
      this.slideTime += dt;
      if (this.slideTime > config.maxSlideSeconds) {
        for (const cube of this.cubes) {
          if (cube.state === 'live') this.settle(cube);
        }
      }
      if (this.boardIsStill()) this.resolveThrow();
    }

    if (this.timers.length) {
      const due = this.timers.filter((timer) => timer.at <= this.clock);
      this.timers = this.timers.filter((timer) => timer.at > this.clock);
      due.forEach((timer) => timer.fn());
    }
  }

  /**
   * Turns a throw off its aim once, as it leaves the stick, by an angle
   * drawn from a normal distribution (throwSpread.ts). From then on the cube
   * goes straight until something hits it.
   */
  private applyThrowSpread() {
    const cube = this.phase === 'sliding' ? this.liveCube : null;
    if (!cube || cube.state !== 'live' || this.spreadCubeId === cube.id) {
      return;
    }
    this.spreadCubeId = cube.id;
    const deviation = drawThrowDeviation(this.spreadRandom);
    this.lastDeviation = deviation;
    const velocity = cube.body.getLinearVelocity();
    // With forward as -Y, a positive angle turns towards +X.
    const cos = Math.cos(deviation);
    const sin = Math.sin(deviation);
    cube.body.setLinearVelocity(
      Vec2(
        velocity.x * cos - velocity.y * sin,
        velocity.x * sin + velocity.y * cos
      )
    );
  }

  private boardIsStill() {
    return !this.cubes.some((cube) => cube.state === 'live');
  }

  private resolveThrow() {
    this.phase = 'resolving';
    this.shotsLeft[this.currentTeam] = Math.max(
      0,
      this.shotsLeft[this.currentTeam] - 1
    );
    this.liveCube = null;
    this.emit({ type: 'state' });
    this.after(config.resolveDelay, () => {
      if (this.phase === 'resolving') this.advanceTurn();
    });
  }
}
