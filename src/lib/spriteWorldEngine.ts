import {
  PERSONALITY_META,
  type ArcadeSprite,
  type CarriedItemId,
  type SpritePersonalityId,
  type SpriteTrait,
} from './sprites';

export type WorldBiomeId = 'meadow' | 'arcade' | 'reef' | 'space';
export type FaceMood = 'normal' | 'happy' | 'sleepy' | 'surprised';

export type ActorState =
  | 'wander'
  | 'rest'
  | 'happy'
  | 'climb_walk'
  | 'climb_up'
  | 'tree_perch'
  | 'climb_down'
  | 'hopscotch_draw'
  | 'hopscotch_hop'
  | 'hopscotch_queue'
  | 'smoke_walk'
  | 'smoke_break'
  | 'skate_ollie'
  | 'keepy_uppies'
  | 'tree_nap'
  | 'snack_munch'
  | 'event'
  | 'spectate'
  | 'tag_chase';

export interface PerchSpot {
  id: string;
  x: number;
  y: number;
}

export interface ClimbTree {
  id: string;
  x: number;
  baseY: number;
  trunkTopY: number;
  canopyR: number;
  perches: readonly PerchSpot[];
  shadeSpot: { x: number; y: number };
}

export interface WallSpot {
  id: string;
  x: number;
  y: number;
  leanDir: 1 | -1;
}

export interface BenchSpot {
  id: string;
  x: number;
  y: number;
}

export interface WorldLayout {
  w: number;
  h: number;
  biome: WorldBiomeId;
  minY: number;
  maxY: number;
  trees: readonly ClimbTree[];
  turf: { xMin: number; xMax: number; yMin: number; yMax: number; cx: number; cy: number };
  pavement: { xMin: number; xMax: number; yMin: number; yMax: number; cy: number };
  walls: readonly WallSpot[];
  benches: readonly BenchSpot[];
}

export interface HopscotchGrid {
  id: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  activeHopperId: string | null;
  queueIds: string[];
  squares: readonly { num: number; x: number; y: number }[];
}

export interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

export interface FallingLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface TVConsoleEvent {
  kind: 'tv_console';
  id: string;
  x: number;
  y: number;
  tvActorId: string;
  consoleActorId: string;
  phase: 'approach' | 'playing' | 'finale';
  elapsed: number;
  duration: number;
  outcome: 'win' | 'rage' | 'highfive';
  winnerId: string;
  screenHue: number;
}

export interface BoomboxJamEvent {
  kind: 'boombox_jam';
  id: string;
  x: number;
  y: number;
  hostId: string;
  dancerIds: string[];
  elapsed: number;
  duration: number;
}

export interface TreePrankEvent {
  kind: 'tree_prank';
  id: string;
  treeId: string;
  climberId: string;
  pranksterId: string;
  mode: 'shake' | 'wave';
  phase: 'approach' | 'action';
  elapsed: number;
  duration: number;
}

export interface SnackShareEvent {
  kind: 'snack_share';
  id: string;
  x: number;
  y: number;
  sharerId: string;
  receiverId: string;
  phase: 'approach' | 'eating';
  elapsed: number;
  duration: number;
}

export interface RPSDuelEvent {
  kind: 'rps_duel';
  id: string;
  x: number;
  y: number;
  actorAId: string;
  actorBId: string;
  phase: 'approach' | 'countdown' | 'reveal';
  elapsed: number;
  duration: number;
  moveA: 'rock' | 'paper' | 'scissors';
  moveB: 'rock' | 'paper' | 'scissors';
  winnerId: string | 'tie';
  announced: boolean;
}

export interface PickupSportEvent {
  kind: 'pickup_sport';
  id: string;
  sport: 'soccer' | 'football';
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  teamAIds: string[];
  teamBIds: string[];
  scoreA: number;
  scoreB: number;
  ballX: number;
  ballY: number;
  ballVx: number;
  ballVy: number;
  ballZ: number;
  ballVz: number;
  holderId: string | null;
  goalBanner: string;
  goalBannerTimer: number;
  elapsed: number;
  duration: number;
  passCooldown: number;
  celebrateTimer: number;
}

export type WorldEvent =
  | TVConsoleEvent
  | BoomboxJamEvent
  | TreePrankEvent
  | SnackShareEvent
  | RPSDuelEvent
  | PickupSportEvent;

export interface SimActor {
  sprite: ArcadeSprite;
  isNeighbor: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  phase: number;
  walkPhase: number;
  blinkTimer: number;
  blinkDuration: number;
  talkTimer: number;
  faceMood: FaceMood;
  hopHeight: number;
  hopVel: number;
  state: ActorState;
  stateTimer: number;
  maxStateTimer: number;
  cooldowns: Record<string, number>;
  activityText: string;
  thoughtIcon: string;
  thoughtTimer: number;
  emote: string;
  emoteTimer: number;
  pendingReply: string | null;
  pendingReplyDelay: number;
  welcomeTimer: number;
  size: number;
  // Contextual state slots (all cleared cleanly on resetActorToWander)
  eventId: string | null;
  team: 'A' | 'B' | null;
  treeId: string | null;
  perchId: string | null;
  wallId: string | null;
  targetX: number;
  targetY: number;
  targetActorId: string | null;
  hopSquareIdx: number;
  hopStepTimer: number;
  skateDir: 1 | -1;
  skateOllieDone: boolean;
  juggleCount: number;
  juggleBallY: number;
  juggleBallVy: number;
  smokePuffTimer: number;
  spectateTargetId: string | null;
  spectateCheerTimer: number;
}

export interface EngineCallbacks {
  onTicker: (message: string, icon?: string) => void;
  onBurst: (x: number, y: number, color: string, symbol?: string, confetti?: boolean) => void;
  onChirp: (pitchIndex?: number, type?: OscillatorType, duration?: number) => void;
}

export interface WorldSimState {
  events: WorldEvent[];
  hopscotch: HopscotchGrid | null;
  smokePuffs: SmokePuff[];
  fallingLeaves: FallingLeaf[];
  treeShake: Record<string, number>;
  matcherTimer: number;
  spectatorTimer: number;
  banterTimer: number;
}

export function createWorldSimState(): WorldSimState {
  return {
    events: [],
    hopscotch: null,
    smokePuffs: [],
    fallingLeaves: [],
    treeShake: {},
    matcherTimer: 1.1,
    spectatorTimer: 2.2,
    banterTimer: 3.5,
  };
}

export function computeWorldLayout(w: number, h: number, biome: WorldBiomeId): WorldLayout {
  const isFloat = biome === 'reef' || biome === 'space';
  const minY = isFloat ? h * 0.24 : h * 0.36;
  const maxY = h - 22;

  const leftTreeX = Math.max(66, w * 0.11);
  const leftTreeBaseY = h * 0.56;
  const rightTreeX = Math.min(w - 66, w * 0.89);
  const rightTreeBaseY = h * 0.58;

  const trees: ClimbTree[] = [
    {
      id: 'tree-left',
      x: leftTreeX,
      baseY: leftTreeBaseY,
      trunkTopY: leftTreeBaseY - 96,
      canopyR: 52,
      perches: [
        { id: 'tree-left-p1', x: leftTreeX - 24, y: leftTreeBaseY - 94 },
        { id: 'tree-left-p2', x: leftTreeX + 26, y: leftTreeBaseY - 82 },
      ],
      shadeSpot: { x: leftTreeX + 26, y: leftTreeBaseY + 12 },
    },
    {
      id: 'tree-right',
      x: rightTreeX,
      baseY: rightTreeBaseY,
      trunkTopY: rightTreeBaseY - 98,
      canopyR: 54,
      perches: [
        { id: 'tree-right-p1', x: rightTreeX - 26, y: rightTreeBaseY - 86 },
        { id: 'tree-right-p2', x: rightTreeX + 22, y: rightTreeBaseY - 98 },
      ],
      shadeSpot: { x: rightTreeX - 28, y: rightTreeBaseY + 12 },
    },
  ];

  const turf = {
    xMin: w * 0.24,
    xMax: w * 0.76,
    yMin: h * 0.46,
    yMax: h * 0.72,
    cx: w * 0.5,
    cy: h * 0.59,
  };

  const pavement = {
    xMin: Math.max(76, w * 0.12),
    xMax: Math.min(w - 76, w * 0.88),
    yMin: h * 0.78,
    yMax: h * 0.92,
    cy: h * 0.85,
  };

  const walls: WallSpot[] = [
    { id: 'wall-left', x: w * 0.23, y: h * 0.41, leanDir: 1 },
    { id: 'wall-right', x: w * 0.77, y: h * 0.41, leanDir: -1 },
  ];

  const benches: BenchSpot[] = [
    { id: 'bench-left', x: w * 0.37, y: h * 0.41 },
    { id: 'bench-right', x: w * 0.63, y: h * 0.41 },
  ];

  return { w, h, biome, minY, maxY, trees, turf, pavement, walls, benches };
}

export function hasTrait(sp: ArcadeSprite, trait: SpriteTrait): boolean {
  return sp.traits.includes(trait);
}

export function hasItem(sp: ArcadeSprite, item: CarriedItemId): boolean {
  return sp.carriedItems.includes(item);
}

export function canSmoke(sp: ArcadeSprite): boolean {
  return hasTrait(sp, 'rebel') || hasTrait(sp, 'chill') || hasItem(sp, 'cigarette');
}

export function setThought(actor: SimActor, icon: string, duration = 2.6) {
  actor.thoughtIcon = icon;
  actor.thoughtTimer = duration;
}

export function speak(actor: SimActor, line: string, duration = 2.5, mood: FaceMood = 'happy') {
  actor.emote = line;
  actor.emoteTimer = duration;
  actor.talkTimer = Math.min(duration, 1.35);
  actor.faceMood = mood;
}

export function isActorIdle(actor: SimActor): boolean {
  return actor.state === 'wander' || actor.state === 'rest';
}

export function isOnCooldown(actor: SimActor, key: string): boolean {
  return (actor.cooldowns[key] ?? 0) > 0;
}

export function setCooldown(actor: SimActor, key: string, sec: number) {
  actor.cooldowns[key] = sec;
}

export function resetActorToWander(actor: SimActor, layout: WorldLayout, activity = 'Strolling around') {
  actor.state = 'wander';
  actor.eventId = null;
  actor.team = null;
  actor.treeId = null;
  actor.perchId = null;
  actor.wallId = null;
  actor.targetActorId = null;
  actor.spectateTargetId = null;
  actor.skateOllieDone = false;
  actor.hopSquareIdx = 0;
  actor.activityText = activity;
  actor.faceMood = 'normal';
  const pMeta = PERSONALITY_META[actor.sprite.personality];
  const speed = (24 + Math.random() * 24) * pMeta.speedMult;
  const ang = Math.random() * Math.PI * 2;
  actor.vx = Math.cos(ang) * speed;
  actor.vy = Math.sin(ang) * speed * 0.46;
  actor.stateTimer = 2.2 + Math.random() * 2.8;
  actor.maxStateTimer = actor.stateTimer;
  // Gently clamp back into walkable area if they were perched in a tree
  actor.y = Math.max(layout.minY, Math.min(layout.maxY, actor.y));
}

function moveToward(actor: SimActor, tx: number, ty: number, speed: number, arriveDist = 12): boolean {
  const dx = tx - actor.x;
  const dy = ty - actor.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= arriveDist) {
    actor.vx = 0;
    actor.vy = 0;
    return true;
  }
  actor.vx = (dx / dist) * speed;
  actor.vy = (dy / dist) * speed;
  if (Math.abs(actor.vx) > 2) actor.facing = actor.vx >= 0 ? 1 : -1;
  return false;
}

function createHopscotchGrid(layout: WorldLayout, creatorId: string): HopscotchGrid {
  const startX = Math.max(layout.pavement.xMin + 52, Math.min(layout.pavement.xMax - 175, layout.w * 0.36 + (Math.random() - 0.5) * layout.w * 0.2));
  const cy = layout.pavement.cy;
  const cell = 22;
  const squares = [
    { num: 1, x: startX, y: cy },
    { num: 2, x: startX + cell, y: cy },
    { num: 3, x: startX + cell * 2, y: cy - cell * 0.52 },
    { num: 4, x: startX + cell * 2, y: cy + cell * 0.52 },
    { num: 5, x: startX + cell * 3, y: cy },
    { num: 6, x: startX + cell * 4, y: cy - cell * 0.52 },
    { num: 7, x: startX + cell * 4, y: cy + cell * 0.52 },
    { num: 8, x: startX + cell * 5, y: cy },
  ];
  return {
    id: `hop-${Date.now()}-${Math.random()}`,
    x: startX,
    y: cy,
    life: 0,
    maxLife: 28,
    activeHopperId: creatorId,
    queueIds: [],
    squares,
  };
}

// =========================================================================
// REUSABLE INTERACTION REGISTRY (PAIR SYNERGIES + GROUP PICKUP SPORTS!)
// =========================================================================
interface InteractionRule {
  id: string;
  cooldown: number;
  tryStart: (
    actors: SimActor[],
    layout: WorldLayout,
    sim: WorldSimState,
    cb: EngineCallbacks
  ) => boolean;
}

const INTERACTION_REGISTRY: readonly InteractionRule[] = [
  // 1. TV + GAME CONSOLE FLAGSHIP SYNERGY
  {
    id: 'tv_console',
    cooldown: 22,
    tryStart(actors, layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'tv_console')) return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'tv_console'));
      if (idle.length < 2) return false;

      const tvHolder =
        idle.find((a) => hasItem(a.sprite, 'tv')) ??
        idle.find((a) => hasTrait(a.sprite, 'gamer'));
      if (!tvHolder) return false;

      const consoleHolder =
        idle.find((a) => a.sprite.id !== tvHolder.sprite.id && hasItem(a.sprite, 'game_console')) ??
        idle.find(
          (a) =>
            a.sprite.id !== tvHolder.sprite.id &&
            hasTrait(a.sprite, 'gamer') &&
            hasItem(tvHolder.sprite, 'tv')
        );
      if (!consoleHolder) return false;

      const spotX = Math.max(layout.w * 0.24, Math.min(layout.w * 0.76, (tvHolder.x + consoleHolder.x) * 0.5));
      const spotY = layout.h * 0.44 + (Math.random() - 0.5) * 26;
      const outcomes: readonly ('win' | 'rage' | 'highfive')[] = ['win', 'rage', 'highfive'];
      const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
      const winnerId = Math.random() > 0.5 ? tvHolder.sprite.id : consoleHolder.sprite.id;

      const ev: TVConsoleEvent = {
        kind: 'tv_console',
        id: `tv-${Date.now()}`,
        x: spotX,
        y: spotY,
        tvActorId: tvHolder.sprite.id,
        consoleActorId: consoleHolder.sprite.id,
        phase: 'approach',
        elapsed: 0,
        duration: 15.5,
        outcome,
        winnerId,
        screenHue: Math.floor(Math.random() * 360),
      };
      sim.events.push(ev);

      tvHolder.state = 'event';
      tvHolder.eventId = ev.id;
      tvHolder.stateTimer = 17;
      tvHolder.maxStateTimer = 17;
      tvHolder.activityText = `Hooked up a console with ${consoleHolder.sprite.name}`;
      setThought(tvHolder, '📺?', 3.2);
      setCooldown(tvHolder, 'tv_console', 26);

      consoleHolder.state = 'event';
      consoleHolder.eventId = ev.id;
      consoleHolder.stateTimer = 17;
      consoleHolder.maxStateTimer = 17;
      consoleHolder.activityText = `Gaming on TV with ${tvHolder.sprite.name}`;
      setThought(consoleHolder, '🎮!', 3.2);
      setCooldown(consoleHolder, 'tv_console', 26);

      cb.onTicker(`⚡ ${tvHolder.sprite.name} & ${consoleHolder.sprite.name} plugged a console into a TV!`, '🎮');
      cb.onChirp(3, 'triangle');
      return true;
    },
  },

  // 2. SPONTANEOUS GROUP PICKUP SPORTS (1v1, 2v2, or 3v3 SOCCER / FOOTBALL!)
  {
    id: 'pickup_sport',
    cooldown: 26,
    tryStart(actors, layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'pickup_sport')) return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'pickup_sport'));
      if (idle.length < 2) return false;

      const initiator = idle.find(
        (a) =>
          hasItem(a.sprite, 'soccer_ball') ||
          hasItem(a.sprite, 'football') ||
          hasTrait(a.sprite, 'sports_fan')
      );
      if (!initiator) return false;

      const sport: 'soccer' | 'football' = hasItem(initiator.sprite, 'football')
        ? 'football'
        : hasItem(initiator.sprite, 'soccer_ball')
          ? 'soccer'
          : Math.random() > 0.42
            ? 'soccer'
            : 'football';

      // Recruit compatible nearby sprites (prefer sports_fan, playful, social) up to 6 total (even count!)
      const candidates = idle
        .filter((a) => a.sprite.id !== initiator.sprite.id)
        .sort((a, b) => {
          const scoreA =
            (hasTrait(a.sprite, 'sports_fan') ? 3 : 0) +
            (hasTrait(a.sprite, 'playful') || hasTrait(a.sprite, 'social') ? 1 : 0);
          const scoreB =
            (hasTrait(b.sprite, 'sports_fan') ? 3 : 0) +
            (hasTrait(b.sprite, 'playful') || hasTrait(b.sprite, 'social') ? 1 : 0);
          return scoreB - scoreA;
        });

      const recruited: SimActor[] = [initiator];
      for (const c of candidates) {
        if (recruited.length >= 6) break;
        recruited.push(c);
      }
      // Keep even balanced teams (1v1, 2v2, or 3v3)
      if (recruited.length % 2 !== 0 && recruited.length > 2) recruited.pop();
      if (recruited.length < 2) return false;

      const perSide = recruited.length / 2;
      const teamA = recruited.slice(0, perSide);
      const teamB = recruited.slice(perSide);
      const halfW = Math.min(200, (layout.turf.xMax - layout.turf.xMin) * 0.46);
      const halfH = Math.min(68, (layout.turf.yMax - layout.turf.yMin) * 0.46);

      const ev: PickupSportEvent = {
        kind: 'pickup_sport',
        id: `sport-${Date.now()}`,
        sport,
        cx: layout.turf.cx,
        cy: layout.turf.cy,
        halfW,
        halfH,
        teamAIds: teamA.map((a) => a.sprite.id),
        teamBIds: teamB.map((a) => a.sprite.id),
        scoreA: 0,
        scoreB: 0,
        ballX: layout.turf.cx,
        ballY: layout.turf.cy,
        ballVx: (Math.random() > 0.5 ? 1 : -1) * 40,
        ballVy: (Math.random() - 0.5) * 30,
        ballZ: 24,
        ballVz: 90,
        holderId: null,
        goalBanner: '',
        goalBannerTimer: 0,
        elapsed: 0,
        duration: 21 + Math.random() * 6,
        passCooldown: 0.6,
        celebrateTimer: 0,
      };
      sim.events.push(ev);

      const sportLabel = sport === 'soccer' ? 'Soccer' : 'Football';
      const icon = sport === 'soccer' ? '⚽!' : '🏈!';
      for (const p of teamA) {
        p.state = 'event';
        p.eventId = ev.id;
        p.team = 'A';
        p.stateTimer = ev.duration + 2;
        p.maxStateTimer = ev.duration + 2;
        p.activityText = `Playing ${perSide}v${perSide} ${sportLabel}`;
        setThought(p, icon, 2.4);
        setCooldown(p, 'pickup_sport', 28);
      }
      for (const p of teamB) {
        p.state = 'event';
        p.eventId = ev.id;
        p.team = 'B';
        p.stateTimer = ev.duration + 2;
        p.maxStateTimer = ev.duration + 2;
        p.activityText = `Playing ${perSide}v${perSide} ${sportLabel}`;
        setThought(p, icon, 2.4);
        setCooldown(p, 'pickup_sport', 28);
      }
      speak(initiator, sport === 'soccer' ? 'Pickup soccer!!' : 'Touchdown time!!', 2.2, 'happy');
      cb.onTicker(
        `${sport === 'soccer' ? '⚽' : '🏈'} ${recruited.length} sprites started a ${perSide}v${perSide} pickup ${sport} match!`,
        sport === 'soccer' ? '⚽' : '🏈'
      );
      cb.onChirp(4, 'triangle');
      return true;
    },
  },

  // 3. TREE CLIMBER + PRANKSTER (SHAKE TRUNK OR WAVE UP!)
  {
    id: 'tree_prank',
    cooldown: 16,
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'tree_prank')) return false;
      const perched = actors.find((a) => a.state === 'tree_perch' && a.treeId && !isOnCooldown(a, 'tree_prank'));
      if (!perched || !perched.treeId) return false;

      const prankster = actors.find(
        (a) =>
          a.sprite.id !== perched.sprite.id &&
          isActorIdle(a) &&
          !isOnCooldown(a, 'tree_prank') &&
          (hasTrait(a.sprite, 'rebel') || hasTrait(a.sprite, 'playful') || a.sprite.personality === 'mischievous')
      );
      if (!prankster) return false;

      const mode: 'shake' | 'wave' =
        hasTrait(prankster.sprite, 'rebel') || prankster.sprite.personality === 'mischievous'
          ? 'shake'
          : Math.random() > 0.4
            ? 'shake'
            : 'wave';

      const ev: TreePrankEvent = {
        kind: 'tree_prank',
        id: `prank-${Date.now()}`,
        treeId: perched.treeId,
        climberId: perched.sprite.id,
        pranksterId: prankster.sprite.id,
        mode,
        phase: 'approach',
        elapsed: 0,
        duration: 6.5,
      };
      sim.events.push(ev);

      prankster.state = 'event';
      prankster.eventId = ev.id;
      prankster.stateTimer = 7.5;
      prankster.maxStateTimer = 7.5;
      prankster.activityText =
        mode === 'shake' ? `Shaking ${perched.sprite.name}'s tree` : `Waving up at ${perched.sprite.name}`;
      setThought(prankster, mode === 'shake' ? '😈!' : '👋', 2.4);
      setCooldown(prankster, 'tree_prank', 20);
      setCooldown(perched, 'tree_prank', 20);
      // Extend perch slightly so climber stays up for the prank
      perched.stateTimer = Math.max(perched.stateTimer, 5.2);

      cb.onTicker(
        mode === 'shake'
          ? `🌳 ${prankster.sprite.name} ran over to shake ${perched.sprite.name}'s tree!`
          : `🌳 ${prankster.sprite.name} waved up at ${perched.sprite.name} in the branches!`,
        '🌳'
      );
      return true;
    },
  },

  // 4. BOOMBOX + DANCER/CROWD STREET JAM
  {
    id: 'boombox_jam',
    cooldown: 24,
    tryStart(actors, layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'boombox_jam')) return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'boombox_jam'));
      if (idle.length < 2) return false;

      const host = idle.find((a) => hasItem(a.sprite, 'boombox') || hasTrait(a.sprite, 'musician'));
      if (!host) return false;

      const dancers = idle
        .filter(
          (a) =>
            a.sprite.id !== host.sprite.id &&
            (hasTrait(a.sprite, 'social') || hasTrait(a.sprite, 'playful') || hasTrait(a.sprite, 'musician'))
        )
        .slice(0, 3);
      if (dancers.length === 0) return false;

      const jx = Math.max(layout.pavement.xMin + 80, Math.min(layout.pavement.xMax - 80, host.x));
      const jy = layout.pavement.cy - 10;

      const ev: BoomboxJamEvent = {
        kind: 'boombox_jam',
        id: `jam-${Date.now()}`,
        x: jx,
        y: jy,
        hostId: host.sprite.id,
        dancerIds: dancers.map((d) => d.sprite.id),
        elapsed: 0,
        duration: 11.5,
      };
      sim.events.push(ev);

      host.state = 'event';
      host.eventId = ev.id;
      host.stateTimer = 13;
      host.maxStateTimer = 13;
      host.activityText = 'Spinning beats on the boombox';
      setThought(host, '🎵!', 2.6);
      setCooldown(host, 'boombox_jam', 28);

      for (const d of dancers) {
        d.state = 'event';
        d.eventId = ev.id;
        d.stateTimer = 13;
        d.maxStateTimer = 13;
        d.activityText = `Dancing at ${host.sprite.name}'s street jam`;
        setThought(d, '🎶', 2.4);
        setCooldown(d, 'boombox_jam', 26);
      }

      cb.onTicker(`🎵 ${host.sprite.name} dropped a boombox for a ${dancers.length + 1}-sprite street jam!`, '🎵');
      cb.onChirp(5, 'triangle');
      return true;
    },
  },

  // 5. SNACK + TIRED / CHILL SPRITE SHARING FOOD
  {
    id: 'snack_share',
    cooldown: 20,
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'snack_share')) return false;
      const sharer = actors.find(
        (a) => isActorIdle(a) && !isOnCooldown(a, 'snack_share') && hasItem(a.sprite, 'snack')
      );
      if (!sharer) return false;

      const receiver = actors.find(
        (a) =>
          a.sprite.id !== sharer.sprite.id &&
          !isOnCooldown(a, 'snack_share') &&
          (a.state === 'tree_nap' || a.state === 'rest' || (isActorIdle(a) && (hasTrait(a.sprite, 'chill') || a.sprite.personality === 'foodie')))
      );
      if (!receiver) return false;

      const ev: SnackShareEvent = {
        kind: 'snack_share',
        id: `snack-${Date.now()}`,
        x: receiver.x,
        y: receiver.y,
        sharerId: sharer.sprite.id,
        receiverId: receiver.sprite.id,
        phase: 'approach',
        elapsed: 0,
        duration: 8.5,
      };
      sim.events.push(ev);

      sharer.state = 'event';
      sharer.eventId = ev.id;
      sharer.stateTimer = 10;
      sharer.maxStateTimer = 10;
      sharer.activityText = `Sharing a snack with ${receiver.sprite.name}`;
      setThought(sharer, '🍪?', 2.5);
      setCooldown(sharer, 'snack_share', 24);

      receiver.state = 'event';
      receiver.eventId = ev.id;
      receiver.stateTimer = 10;
      receiver.maxStateTimer = 10;
      receiver.activityText = `Sharing snacks with ${sharer.sprite.name}`;
      setThought(receiver, '♥!', 2.5);
      setCooldown(receiver, 'snack_share', 24);

      cb.onTicker(`🍪 ${sharer.sprite.name} shared a snack with ${receiver.sprite.name}!`, '🍪');
      return true;
    },
  },

  // 6. TWO GAMERS / RIVALS ROCK-PAPER-SCISSORS DUEL
  {
    id: 'rps_duel',
    cooldown: 18,
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'rps_duel')) return false;
      const idle = actors.filter(
        (a) =>
          isActorIdle(a) &&
          !isOnCooldown(a, 'rps_duel') &&
          (hasTrait(a.sprite, 'gamer') || hasTrait(a.sprite, 'rebel') || hasTrait(a.sprite, 'social'))
      );
      if (idle.length < 2) return false;

      // Pick a nearby pair
      let pair: [SimActor, SimActor] | null = null;
      for (let i = 0; i < idle.length && !pair; i++) {
        for (let j = i + 1; j < idle.length; j++) {
          if (Math.hypot(idle[i].x - idle[j].x, idle[i].y - idle[j].y) < 230) {
            pair = [idle[i], idle[j]];
            break;
          }
        }
      }
      if (!pair) return false;

      const [a, b] = pair;
      const moves: readonly ('rock' | 'paper' | 'scissors')[] = ['rock', 'paper', 'scissors'];
      const moveA = moves[Math.floor(Math.random() * 3)];
      const moveB = moves[Math.floor(Math.random() * 3)];
      let winnerId: string | 'tie' = 'tie';
      if (
        (moveA === 'rock' && moveB === 'scissors') ||
        (moveA === 'paper' && moveB === 'rock') ||
        (moveA === 'scissors' && moveB === 'paper')
      ) {
        winnerId = a.sprite.id;
      } else if (moveA !== moveB) {
        winnerId = b.sprite.id;
      }

      const ev: RPSDuelEvent = {
        kind: 'rps_duel',
        id: `rps-${Date.now()}`,
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        actorAId: a.sprite.id,
        actorBId: b.sprite.id,
        phase: 'approach',
        elapsed: 0,
        duration: 7.4,
        moveA,
        moveB,
        winnerId,
        announced: false,
      };
      sim.events.push(ev);

      a.state = 'event';
      a.eventId = ev.id;
      a.stateTimer = 8.5;
      a.maxStateTimer = 8.5;
      a.activityText = `Playing Rock-Paper-Scissors vs ${b.sprite.name}`;
      setThought(a, '✊!', 2.0);
      setCooldown(a, 'rps_duel', 22);

      b.state = 'event';
      b.eventId = ev.id;
      b.stateTimer = 8.5;
      b.maxStateTimer = 8.5;
      b.activityText = `Playing Rock-Paper-Scissors vs ${a.sprite.name}`;
      setThought(b, '✌️!', 2.0);
      setCooldown(b, 'rps_duel', 22);

      cb.onTicker(`✌️ ${a.sprite.name} & ${b.sprite.name} squared off in Rock-Paper-Scissors!`, '✌️');
      return true;
    },
  },
];

// =========================================================================
// SOLO CONTEXTUAL BEHAVIOR PICKER
// =========================================================================
function tryStartSoloBehavior(
  actor: SimActor,
  actors: SimActor[],
  layout: WorldLayout,
  sim: WorldSimState,
  cb: EngineCallbacks
): boolean {
  const sp = actor.sprite;
  const roll = Math.random();

  // 1. Join existing Hopscotch queue if playful!
  if (
    sim.hopscotch &&
    (hasTrait(sp, 'playful') || hasItem(sp, 'chalk')) &&
    !isOnCooldown(actor, 'hopscotch') &&
    sim.hopscotch.queueIds.length < 3 &&
    sim.hopscotch.activeHopperId !== sp.id &&
    !sim.hopscotch.queueIds.includes(sp.id) &&
    roll < 0.34
  ) {
    sim.hopscotch.queueIds.push(sp.id);
    actor.state = 'hopscotch_queue';
    actor.stateTimer = 14;
    actor.maxStateTimer = 14;
    actor.activityText = 'Lining up for hopscotch';
    setThought(actor, '🖍️', 2.2);
    setCooldown(actor, 'hopscotch', 18);
    return true;
  }

  // 2. Tree Climbing (climber or playful near a tree with a free perch!)
  if ((hasTrait(sp, 'climber') || hasTrait(sp, 'playful')) && !isOnCooldown(actor, 'tree_climb') && roll < 0.28) {
    const occupiedPerches = new Set(actors.map((x) => x.perchId).filter(Boolean));
    for (const tree of layout.trees) {
      const freePerch = tree.perches.find((p) => !occupiedPerches.has(p.id));
      if (freePerch) {
        actor.state = 'climb_walk';
        actor.treeId = tree.id;
        actor.perchId = freePerch.id;
        actor.targetX = tree.x;
        actor.targetY = tree.baseY + 4;
        actor.stateTimer = 9;
        actor.maxStateTimer = 9;
        actor.activityText = 'Heading to climb a tree';
        setThought(actor, '🌳', 2.4);
        setCooldown(actor, 'tree_climb', 22);
        return true;
      }
    }
  }

  // 3. Draw Hopscotch Grid on flat pavement (chalk or playful!)
  if (
    !sim.hopscotch &&
    (hasItem(sp, 'chalk') || hasTrait(sp, 'playful')) &&
    !isOnCooldown(actor, 'hopscotch') &&
    roll < 0.44
  ) {
    const grid = createHopscotchGrid(layout, sp.id);
    sim.hopscotch = grid;
    actor.state = 'hopscotch_draw';
    actor.targetX = grid.squares[0].x - 16;
    actor.targetY = grid.squares[0].y;
    actor.stateTimer = 6.5;
    actor.maxStateTimer = 6.5;
    actor.activityText = 'Drawing a hopscotch grid';
    setThought(actor, '🖍️', 2.6);
    setCooldown(actor, 'hopscotch', 26);
    cb.onTicker(`🖍️ ${sp.name} drew a numbered hopscotch grid on the sidewalk!`, '🖍️');
    return true;
  }

  // 4. Smoke Break (STRICTLY rebel or chill / cigarette carriers near wall or tree trunk!)
  if (canSmoke(sp) && !isOnCooldown(actor, 'smoke_break') && roll < 0.56) {
    const wallCandidates = [
      ...layout.walls.map((w) => ({ id: w.id, x: w.x, y: w.y })),
      ...layout.trees.map((t) => ({ id: t.id, x: t.x + (t.x < layout.w * 0.5 ? 20 : -20), y: t.baseY + 4 })),
    ];
    const occupiedWalls = new Set(actors.map((x) => x.wallId).filter(Boolean));
    const freeSpot = wallCandidates.find((s) => !occupiedWalls.has(s.id));
    if (freeSpot) {
      actor.state = 'smoke_walk';
      actor.wallId = freeSpot.id;
      actor.targetX = freeSpot.x;
      actor.targetY = freeSpot.y;
      actor.stateTimer = 8;
      actor.maxStateTimer = 8;
      actor.activityText = 'Heading for a quick smoke break';
      setThought(actor, '💨', 2.4);
      setCooldown(actor, 'smoke_break', 26);
      return true;
    }
  }

  // 5. Ambient Vignette A: Skateboard Ollie on flat pavement!
  if ((hasItem(sp, 'skateboard') || hasTrait(sp, 'rebel') || hasTrait(sp, 'playful')) && !isOnCooldown(actor, 'skate_ollie') && roll < 0.68) {
    actor.state = 'skate_ollie';
    actor.skateDir = actor.x < layout.w * 0.5 ? 1 : -1;
    actor.facing = actor.skateDir;
    actor.skateOllieDone = false;
    actor.targetY = layout.pavement.cy + (Math.random() - 0.5) * 18;
    actor.stateTimer = 4.6;
    actor.maxStateTimer = 4.6;
    actor.activityText = 'Shredding a skateboard ollie';
    setThought(actor, '🛹', 2.2);
    setCooldown(actor, 'skate_ollie', 20);
    return true;
  }

  // 6. Ambient Vignette B: Solo Keepy-Uppies with soccer ball!
  if ((hasItem(sp, 'soccer_ball') || hasTrait(sp, 'sports_fan')) && !isOnCooldown(actor, 'keepy_uppies') && roll < 0.78) {
    actor.state = 'keepy_uppies';
    actor.juggleCount = 0;
    actor.juggleBallY = 24;
    actor.juggleBallVy = 120;
    actor.vx = 0;
    actor.vy = 0;
    actor.stateTimer = 5.4;
    actor.maxStateTimer = 5.4;
    actor.activityText = 'Practicing soccer keepy-uppies';
    setThought(actor, '⚽', 2.2);
    setCooldown(actor, 'keepy_uppies', 20);
    return true;
  }

  // 7. Ambient Vignette C: Tree-Shade Nap!
  if ((hasTrait(sp, 'chill') || sp.personality === 'dreamer' || sp.personality === 'shy') && !isOnCooldown(actor, 'tree_nap') && roll < 0.88) {
    const tree = layout.trees[Math.floor(Math.random() * layout.trees.length)];
    actor.state = 'tree_nap';
    actor.treeId = tree.id;
    actor.targetX = tree.shadeSpot.x + (Math.random() - 0.5) * 18;
    actor.targetY = tree.shadeSpot.y + (Math.random() - 0.5) * 10;
    actor.stateTimer = 6.5;
    actor.maxStateTimer = 6.5;
    actor.activityText = 'Napping in the tree shade';
    setThought(actor, '💤', 2.4);
    setCooldown(actor, 'tree_nap', 22);
    return true;
  }

  // 8. Ambient Vignette D: Snack Break on bench or turf!
  if ((hasItem(sp, 'snack') || sp.personality === 'foodie') && !isOnCooldown(actor, 'snack_munch') && roll < 0.96) {
    const bench = layout.benches[Math.floor(Math.random() * layout.benches.length)];
    actor.state = 'snack_munch';
    actor.targetX = bench.x + (Math.random() - 0.5) * 26;
    actor.targetY = bench.y + 8;
    actor.stateTimer = 5.5;
    actor.maxStateTimer = 5.5;
    actor.activityText = 'Enjoying a quick snack';
    setThought(actor, '🍪', 2.2);
    setCooldown(actor, 'snack_munch', 20);
    return true;
  }

  return false;
}

// =========================================================================
// MAIN SIMULATION STEPPER (60FPS SAFE, ZERO STUCK STATES!)
// =========================================================================
export function stepWorldSimulation(
  dt: number,
  elapsed: number,
  actors: SimActor[],
  layout: WorldLayout,
  sim: WorldSimState,
  cb: EngineCallbacks,
  dragActorId: string | null,
  externalToyActive: boolean
) {
  const actorMap = new Map<string, SimActor>(actors.map((a) => [a.sprite.id, a]));

  // Decrement tree shake timers
  for (const key of Object.keys(sim.treeShake)) {
    sim.treeShake[key] = Math.max(0, sim.treeShake[key] - dt);
  }

  // Update Smoke Puffs
  for (let i = sim.smokePuffs.length - 1; i >= 0; i--) {
    const p = sim.smokePuffs[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      sim.smokePuffs.splice(i, 1);
      continue;
    }
    p.x += (p.vx + Math.sin(elapsed * 3 + i) * 7) * dt;
    p.y += p.vy * dt;
    p.r += dt * 2.8;
  }

  // Update Falling Leaves
  for (let i = sim.fallingLeaves.length - 1; i >= 0; i--) {
    const lf = sim.fallingLeaves[i];
    lf.life += dt;
    if (lf.life >= lf.maxLife) {
      sim.fallingLeaves.splice(i, 1);
      continue;
    }
    lf.x += (lf.vx + Math.sin(elapsed * 5 + i) * 24) * dt;
    lf.y += lf.vy * dt;
    lf.rot += dt * 3.4;
  }

  // Update Hopscotch Grid Lifetime & Queue Promotion
  if (sim.hopscotch) {
    sim.hopscotch.life += dt;
    // Remove missing/interrupted queue members
    sim.hopscotch.queueIds = sim.hopscotch.queueIds.filter((id) => {
      const q = actorMap.get(id);
      return q && q.state === 'hopscotch_queue';
    });
    const curHopper = sim.hopscotch.activeHopperId ? actorMap.get(sim.hopscotch.activeHopperId) : null;
    if (!curHopper || (curHopper.state !== 'hopscotch_draw' && curHopper.state !== 'hopscotch_hop')) {
      sim.hopscotch.activeHopperId = null;
      const nextId = sim.hopscotch.queueIds.shift();
      if (nextId) {
        const nextActor = actorMap.get(nextId);
        if (nextActor) {
          sim.hopscotch.activeHopperId = nextId;
          nextActor.state = 'hopscotch_hop';
          nextActor.hopSquareIdx = 0;
          nextActor.hopStepTimer = 0.2;
          nextActor.stateTimer = 8;
          nextActor.maxStateTimer = 8;
          nextActor.activityText = 'Hopping through hopscotch';
          setThought(nextActor, '1-8!', 1.8);
        }
      }
    }
    if (sim.hopscotch.life >= sim.hopscotch.maxLife && !sim.hopscotch.activeHopperId) {
      sim.hopscotch = null;
    }
  }

  // =========================================================================
  // UPDATE ACTIVE PAIR & GROUP EVENTS
  // =========================================================================
  for (let eIdx = sim.events.length - 1; eIdx >= 0; eIdx--) {
    const ev = sim.events[eIdx];
    ev.elapsed += dt;

    if (ev.kind === 'tv_console') {
      const a = actorMap.get(ev.tvActorId);
      const b = actorMap.get(ev.consoleActorId);
      const expired =
        !a ||
        !b ||
        a.eventId !== ev.id ||
        b.eventId !== ev.id ||
        ev.elapsed >= ev.duration;
      if (expired) {
        if (a && a.eventId === ev.id) resetActorToWander(a, layout);
        if (b && b.eventId === ev.id) resetActorToWander(b, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }

      const seatAx = ev.x - 26;
      const seatBx = ev.x + 26;
      const seatY = ev.y + 18;

      if (ev.phase === 'approach') {
        const arrivedA = moveToward(a, seatAx, seatY, 78, 10);
        const arrivedB = moveToward(b, seatBx, seatY, 78, 10);
        if ((arrivedA && arrivedB) || ev.elapsed > 4.0) {
          ev.phase = 'playing';
          a.x = seatAx;
          a.y = seatY;
          b.x = seatBx;
          b.y = seatY;
          a.facing = 1;
          b.facing = -1;
          a.vx = 0;
          a.vy = 0;
          b.vx = 0;
          b.vy = 0;
          speak(a, 'Player 1 ready!', 2.0, 'happy');
          speak(b, 'Let’s play!!', 2.0, 'happy');
          cb.onBurst(ev.x, ev.y - 6, '#38bdf8', 'PLUGGED IN!');
          cb.onChirp(4, 'triangle');
        }
      } else if (ev.phase === 'playing') {
        a.vx = 0;
        a.vy = 0;
        b.vx = 0;
        b.vy = 0;
        a.facing = 1;
        b.facing = -1;
        ev.screenHue = (ev.screenHue + dt * 110) % 360;
        if (Math.random() < dt * 1.3 && a.hopHeight === 0) a.hopVel = 60;
        if (Math.random() < dt * 1.3 && b.hopHeight === 0) b.hopVel = 60;
        if (ev.elapsed >= ev.duration - 2.4) {
          ev.phase = 'finale';
          const winner = ev.winnerId === a.sprite.id ? a : b;
          const loser = winner === a ? b : a;
          if (ev.outcome === 'win') {
            winner.hopVel = 220;
            setThought(winner, '🏆', 2.4);
            speak(winner, 'GG!! I WON!', 2.2, 'happy');
            speak(loser, 'Nice combo!', 2.2, 'happy');
            cb.onBurst(winner.x, winner.y - 30, '#fbbf24', 'GG!', true);
            cb.onTicker(`🏆 ${winner.sprite.name} beat ${loser.sprite.name} on the console!`, '🏆');
          } else if (ev.outcome === 'rage') {
            winner.hopVel = 180;
            loser.hopVel = 230;
            speak(winner, 'EZ WIN lol', 2.2, 'happy');
            speak(loser, 'NO WAY!! REMATCH!', 2.2, 'surprised');
            setThought(loser, '💢', 2.2);
            cb.onBurst(loser.x, loser.y - 26, '#fb7185', 'RAGE!');
            cb.onTicker(`🎮 ${loser.sprite.name} demanded a console rematch with ${winner.sprite.name}!`, '🎮');
          } else {
            a.hopVel = 190;
            b.hopVel = 190;
            speak(a, 'Co-op cleared!', 2.2, 'happy');
            speak(b, 'High five!!', 2.2, 'happy');
            cb.onBurst(ev.x, ev.y - 20, '#34d399', 'HIGH FIVE!', true);
            cb.onTicker(`🙌 ${a.sprite.name} & ${b.sprite.name} cleared co-op together!`, '🙌');
          }
          cb.onChirp(5, 'triangle');
        }
      }
    } else if (ev.kind === 'boombox_jam') {
      const host = actorMap.get(ev.hostId);
      const dancers = ev.dancerIds.map((id) => actorMap.get(id)).filter((x): x is SimActor => Boolean(x && x.eventId === ev.id));
      if (!host || host.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (host && host.eventId === ev.id) resetActorToWander(host, layout);
        for (const d of dancers) resetActorToWander(d, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      moveToward(host, ev.x - 32, ev.y + 4, 72, 10);
      if (Math.hypot(host.x - (ev.x - 32), host.y - (ev.y + 4)) <= 14) {
        host.facing = 1;
        if (host.hopHeight === 0 && Math.random() < dt * 2.5) host.hopVel = 115;
      }
      dancers.forEach((d, idx) => {
        const ang = (idx / Math.max(1, dancers.length)) * Math.PI - Math.PI * 0.25;
        const tx = ev.x + 36 + Math.cos(ang) * 26;
        const ty = ev.y + Math.sin(ang) * 18;
        const arrived = moveToward(d, tx, ty, 78, 12);
        if (arrived) {
          d.facing = ev.x >= d.x ? 1 : -1;
          if (d.hopHeight === 0 && Math.random() < dt * 3.0) d.hopVel = 135;
        }
      });
    } else if (ev.kind === 'tree_prank') {
      const climber = actorMap.get(ev.climberId);
      const prankster = actorMap.get(ev.pranksterId);
      const tree = layout.trees.find((t) => t.id === ev.treeId);
      if (!climber || !prankster || !tree || prankster.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (prankster && prankster.eventId === ev.id) resetActorToWander(prankster, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      const arrived = moveToward(prankster, tree.x + (tree.x < layout.w * 0.5 ? 18 : -18), tree.baseY + 8, 92, 12);
      if (ev.phase === 'approach' && arrived) {
        ev.phase = 'action';
        prankster.facing = tree.x >= prankster.x ? 1 : -1;
        if (ev.mode === 'shake') {
          sim.treeShake[tree.id] = 2.6;
          speak(prankster, 'Timberrr!!', 2.2, 'happy');
          speak(climber, 'WHOA!! Hey!!', 2.4, 'surprised');
          setThought(climber, '😮!', 2.2);
          cb.onChirp(2, 'triangle');
          // Spawn fluttering pixel leaves!
          const leafColors = layout.biome === 'arcade' ? ['#34d399', '#38bdf8'] : ['#4ade80', '#22c55e', '#fbbf24'];
          for (let k = 0; k < 12; k++) {
            sim.fallingLeaves.push({
              x: tree.x + (Math.random() - 0.5) * tree.canopyR * 1.5,
              y: tree.trunkTopY + (Math.random() - 0.5) * 34,
              vx: (Math.random() - 0.5) * 30,
              vy: 26 + Math.random() * 24,
              rot: Math.random() * Math.PI * 2,
              color: leafColors[k % leafColors.length],
              life: 0,
              maxLife: 2.2 + Math.random() * 0.9,
            });
          }
        } else {
          speak(prankster, 'Nice view up there?', 2.3, 'happy');
          speak(climber, 'Best seat in town!', 2.3, 'happy');
          prankster.hopVel = 120;
        }
      } else if (ev.phase === 'action' && ev.mode === 'shake') {
        prankster.x = tree.x + (tree.x < layout.w * 0.5 ? 18 : -18) + Math.sin(elapsed * 28) * 3;
      }
    } else if (ev.kind === 'snack_share') {
      const sharer = actorMap.get(ev.sharerId);
      const receiver = actorMap.get(ev.receiverId);
      if (!sharer || !receiver || sharer.eventId !== ev.id || receiver.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (sharer && sharer.eventId === ev.id) resetActorToWander(sharer, layout);
        if (receiver && receiver.eventId === ev.id) resetActorToWander(receiver, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      receiver.vx = 0;
      receiver.vy = 0;
      const arrived = moveToward(sharer, receiver.x - 32, receiver.y, 76, 10);
      if (ev.phase === 'approach' && (arrived || ev.elapsed > 3.2)) {
        ev.phase = 'eating';
        sharer.facing = 1;
        receiver.facing = -1;
        speak(sharer, 'Want half?', 2.2, 'happy');
        receiver.pendingReply = 'Bestie!! ♥';
        receiver.pendingReplyDelay = 1.0;
        receiver.faceMood = 'happy';
        cb.onBurst((sharer.x + receiver.x) * 0.5, receiver.y - 24, '#fbbf24', '♥');
        cb.onChirp(4);
      } else if (ev.phase === 'eating') {
        sharer.talkTimer = 0.25;
        receiver.talkTimer = 0.25;
      }
    } else if (ev.kind === 'rps_duel') {
      const a = actorMap.get(ev.actorAId);
      const b = actorMap.get(ev.actorBId);
      if (!a || !b || a.eventId !== ev.id || b.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (a && a.eventId === ev.id) resetActorToWander(a, layout);
        if (b && b.eventId === ev.id) resetActorToWander(b, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      if (ev.phase === 'approach') {
        const okA = moveToward(a, ev.x - 30, ev.y, 82, 8);
        const okB = moveToward(b, ev.x + 30, ev.y, 82, 8);
        if ((okA && okB) || ev.elapsed > 2.2) {
          ev.phase = 'countdown';
          a.facing = 1;
          b.facing = -1;
          a.vx = 0;
          a.vy = 0;
          b.vx = 0;
          b.vy = 0;
          speak(a, '1... 2... 3!', 1.8, 'happy');
          speak(b, 'Shoot!!', 1.8, 'happy');
        }
      } else if (ev.phase === 'countdown') {
        if (a.hopHeight === 0 && Math.random() < dt * 4) a.hopVel = 75;
        if (b.hopHeight === 0 && Math.random() < dt * 4) b.hopVel = 75;
        if (ev.elapsed >= 4.2) {
          ev.phase = 'reveal';
          const iconMap = { rock: '✊', paper: '✋', scissors: '✌️' };
          setThought(a, iconMap[ev.moveA], 3.0);
          setThought(b, iconMap[ev.moveB], 3.0);
          if (!ev.announced) {
            ev.announced = true;
            if (ev.winnerId === 'tie') {
              speak(a, 'TIE!!', 2.2, 'surprised');
              speak(b, 'Again!!', 2.2, 'surprised');
            } else {
              const win = ev.winnerId === a.sprite.id ? a : b;
              const lose = win === a ? b : a;
              win.hopVel = 210;
              speak(win, 'YES!! 🏆', 2.3, 'happy');
              speak(lose, 'Nooo! Rematch!', 2.3, 'surprised');
              cb.onBurst(win.x, win.y - 26, '#fbbf24', 'WIN!');
              cb.onTicker(`✌️ ${win.sprite.name} beat ${lose.sprite.name} at Rock-Paper-Scissors!`, '✌️');
              cb.onChirp(5);
            }
          }
        }
      }
    } else if (ev.kind === 'pickup_sport') {
      const teamA = ev.teamAIds.map((id) => actorMap.get(id)).filter((x): x is SimActor => Boolean(x && x.eventId === ev.id));
      const teamB = ev.teamBIds.map((id) => actorMap.get(id)).filter((x): x is SimActor => Boolean(x && x.eventId === ev.id));
      const allPlayers = [...teamA, ...teamB];

      if (teamA.length === 0 || teamB.length === 0 || ev.elapsed >= ev.duration) {
        if (allPlayers.length > 0 && ev.elapsed >= ev.duration) {
          const msg =
            ev.scoreA > ev.scoreB
              ? `🏆 Cyan wins ${ev.scoreA}-${ev.scoreB}!`
              : ev.scoreB > ev.scoreA
                ? `🏆 Pink wins ${ev.scoreB}-${ev.scoreA}!`
                : `🤝 Pickup ${ev.sport} ended ${ev.scoreA}-${ev.scoreB}!`;
          cb.onTicker(msg, '🏆');
          for (const p of allPlayers) {
            p.hopVel = 160;
            speak(p, 'GG!!', 1.9, 'happy');
          }
        }
        for (const p of allPlayers) resetActorToWander(p, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }

      if (ev.goalBannerTimer > 0) ev.goalBannerTimer -= dt;
      if (ev.passCooldown > 0) ev.passCooldown -= dt;
      if (ev.celebrateTimer > 0) {
        ev.celebrateTimer -= dt;
        for (const p of allPlayers) {
          p.vx *= 0.85;
          p.vy *= 0.85;
          if (p.hopHeight === 0 && Math.random() < dt * 3.5) p.hopVel = 175;
        }
        continue;
      }

      // Ball physics
      if (ev.holderId) {
        const holder = actorMap.get(ev.holderId);
        if (!holder || holder.eventId !== ev.id) {
          ev.holderId = null;
        } else {
          ev.ballX = holder.x + holder.facing * 14;
          ev.ballY = holder.y - 4;
          ev.ballZ = 8;
        }
      } else {
        ev.ballX += ev.ballVx * dt;
        ev.ballY += ev.ballVy * dt;
        ev.ballVx *= Math.pow(0.45, dt);
        ev.ballVy *= Math.pow(0.45, dt);
        ev.ballZ += ev.ballVz * dt;
        ev.ballVz -= 460 * dt;
        if (ev.ballZ < 0) {
          ev.ballZ = 0;
          ev.ballVz = Math.abs(ev.ballVz) > 35 ? -ev.ballVz * 0.55 : 0;
        }
        // Keep ball inside pitch bounds vertically
        if (ev.ballY < ev.cy - ev.halfH) {
          ev.ballY = ev.cy - ev.halfH;
          ev.ballVy = Math.abs(ev.ballVy) * 0.7;
        } else if (ev.ballY > ev.cy + ev.halfH) {
          ev.ballY = ev.cy + ev.halfH;
          ev.ballVy = -Math.abs(ev.ballVy) * 0.7;
        }
      }

      const leftGoalX = ev.cx - ev.halfW;
      const rightGoalX = ev.cx + ev.halfW;

      // Check Score!
      if (ev.ballX <= leftGoalX + 8 || ev.ballX >= rightGoalX - 8) {
        const scoredByA = ev.ballX >= rightGoalX - 8;
        if (scoredByA) ev.scoreA += 1;
        else ev.scoreB += 1;
        const label = ev.sport === 'soccer' ? 'GOAL!!' : 'TOUCHDOWN!!';
        ev.goalBanner = `${scoredByA ? 'CYAN' : 'PINK'} ${label}`;
        ev.goalBannerTimer = 2.6;
        ev.celebrateTimer = 1.9;
        ev.holderId = null;
        ev.ballX = ev.cx;
        ev.ballY = ev.cy;
        ev.ballVx = (scoredByA ? -1 : 1) * 45;
        ev.ballVy = (Math.random() - 0.5) * 35;
        ev.ballZ = 34;
        ev.ballVz = 120;
        cb.onBurst(scoredByA ? rightGoalX : leftGoalX, ev.cy - 18, scoredByA ? '#22d3ee' : '#f472b6', label, true);
        cb.onChirp(5, 'triangle');
        const scorers = scoredByA ? teamA : teamB;
        if (scorers[0]) {
          speak(scorers[0], label, 2.2, 'happy');
          setThought(scorers[0], '🏆', 2.2);
        }
        cb.onTicker(
          `${ev.sport === 'soccer' ? '⚽' : '🏈'} ${label} Cyan ${ev.scoreA} - ${ev.scoreB} Pink!`,
          '🏆'
        );
        continue;
      }

      // AI Movement for Players (Chasers, Receivers, Defenders!)
      const closestA = [...teamA].sort((p1, p2) => Math.hypot(p1.x - ev.ballX, p1.y - ev.ballY) - Math.hypot(p2.x - ev.ballX, p2.y - ev.ballY))[0];
      const closestB = [...teamB].sort((p1, p2) => Math.hypot(p1.x - ev.ballX, p1.y - ev.ballY) - Math.hypot(p2.x - ev.ballX, p2.y - ev.ballY))[0];

      for (const p of allPlayers) {
        const isTeamA = p.team === 'A';
        const attackX = isTeamA ? rightGoalX : leftGoalX;
        const teammates = isTeamA ? teamA : teamB;
        const opponents = isTeamA ? teamB : teamA;

        if (ev.sport === 'football' && ev.holderId === p.sprite.id) {
          // Run toward opponent endzone or throw a spiraling forward pass!
          moveToward(p, attackX, ev.cy + Math.sin(elapsed * 3 + p.phase) * ev.halfH * 0.5, 118, 6);
          const nearDef = opponents.find((o) => Math.hypot(o.x - p.x, o.y - p.y) < 34);
          if (ev.passCooldown <= 0 && (nearDef || Math.random() < dt * 0.9)) {
            const receiver = teammates.find((t) => t.sprite.id !== p.sprite.id);
            if (receiver && Math.random() < 0.72) {
              const dx = receiver.x - p.x;
              const dy = receiver.y - p.y;
              const d = Math.hypot(dx, dy) || 1;
              ev.holderId = null;
              ev.ballVx = (dx / d) * 230;
              ev.ballVy = (dy / d) * 230;
              ev.ballVz = 155;
              ev.passCooldown = 0.9;
              speak(p, 'Go long!!', 1.4, 'happy');
              cb.onChirp(4, 'sine', 0.08);
            } else if (nearDef) {
              // Tackled/tagged — turnover!
              ev.holderId = nearDef.sprite.id;
              ev.passCooldown = 0.8;
              nearDef.hopVel = 130;
              speak(nearDef, 'Intercepted!', 1.5, 'happy');
            }
          }
          continue;
        }

        const isChaser = p === closestA || p === closestB;
        if (isChaser) {
          const speed = 112 + (hasTrait(p.sprite, 'sports_fan') ? 16 : 0);
          moveToward(p, ev.ballX, ev.ballY, speed, 8);
          const distBall = Math.hypot(p.x - ev.ballX, p.y - ev.ballY);
          if (distBall < 24 && ev.ballZ < 30 && ev.passCooldown <= 0) {
            if (ev.sport === 'football' && !ev.holderId) {
              ev.holderId = p.sprite.id;
              ev.passCooldown = 0.75;
              p.hopVel = 110;
              speak(p, 'Got it!', 1.2, 'happy');
            } else if (ev.sport === 'soccer') {
              // Pass to open teammate OR shoot at goal!
              const openMate = teammates.find(
                (t) =>
                  t.sprite.id !== p.sprite.id &&
                  (isTeamA ? t.x > p.x + 15 : t.x < p.x - 15)
              );
              const shootGoal = !openMate || Math.abs(attackX - p.x) < ev.halfW * 0.95 || Math.random() < 0.55;
              const tx = shootGoal ? attackX : openMate!.x;
              const ty = shootGoal ? ev.cy + (Math.random() - 0.5) * 44 : openMate!.y;
              const dx = tx - ev.ballX;
              const dy = ty - ev.ballY;
              const d = Math.hypot(dx, dy) || 1;
              const power = shootGoal ? 250 + Math.random() * 60 : 195;
              ev.ballVx = (dx / d) * power;
              ev.ballVy = (dy / d) * power;
              ev.ballVz = shootGoal ? 115 : 65;
              ev.passCooldown = 0.45;
              p.hopVel = 110;
              if (shootGoal && Math.random() < 0.45) speak(p, 'SHOOT!!', 1.2, 'happy');
              cb.onBurst(ev.ballX, ev.ballY - 6, isTeamA ? '#22d3ee' : '#f472b6');
              cb.onChirp(5, 'triangle', 0.07);
            }
          }
        } else {
          // Wing / Support positioning
          const idx = teammates.indexOf(p);
          const homeX = ev.cx + (isTeamA ? -1 : 1) * (ev.halfW * 0.42) + (ev.ballX - ev.cx) * 0.45;
          const homeY = ev.cy + (idx % 2 === 0 ? -1 : 1) * (ev.halfH * 0.56);
          moveToward(p, Math.max(leftGoalX + 26, Math.min(rightGoalX - 26, homeX)), homeY, 88, 12);
        }
      }
    }
  }

  // =========================================================================
  // PERIODIC INTERACTION MATCHER + SPECTATOR RECRUITER
  // =========================================================================
  if (!externalToyActive) {
    sim.matcherTimer -= dt;
    if (sim.matcherTimer <= 0) {
      sim.matcherTimer = 1.6 + Math.random() * 1.4;
      // Shuffle rule order slightly so every interaction gets fair spotlight!
      const startOffset = Math.floor(Math.random() * INTERACTION_REGISTRY.length);
      for (let i = 0; i < INTERACTION_REGISTRY.length; i++) {
        const rule = INTERACTION_REGISTRY[(startOffset + i) % INTERACTION_REGISTRY.length];
        if (rule.tryStart(actors, layout, sim, cb)) break;
      }
    }

    // Recruit nearby idle sprites to Spectate active Pickup Sports, TV+Console, or Boombox Jam!
    sim.spectatorTimer -= dt;
    if (sim.spectatorTimer <= 0) {
      sim.spectatorTimer = 2.6;
      const watchable = sim.events.find(
        (e) => e.kind === 'pickup_sport' || e.kind === 'tv_console' || e.kind === 'boombox_jam'
      );
      if (watchable) {
        const currentSpecs = actors.filter((a) => a.state === 'spectate' && a.spectateTargetId === watchable.id);
        if (currentSpecs.length < 3) {
          const idleViewer = actors.find((a) => isActorIdle(a) && !isOnCooldown(a, 'spectate'));
          if (idleViewer) {
            const wx = watchable.kind === 'pickup_sport' ? watchable.cx : watchable.x;
            const wy = watchable.kind === 'pickup_sport' ? watchable.cy : watchable.y;
            const sideOffset = (currentSpecs.length - 1) * 44;
            idleViewer.state = 'spectate';
            idleViewer.spectateTargetId = watchable.id;
            idleViewer.targetX = Math.max(54, Math.min(layout.w - 54, wx + sideOffset));
            idleViewer.targetY = Math.max(layout.minY + 4, wy - (watchable.kind === 'pickup_sport' ? watchable.halfH + 22 : 42));
            idleViewer.stateTimer = 5.5 + Math.random() * 3.5;
            idleViewer.maxStateTimer = idleViewer.stateTimer;
            idleViewer.spectateCheerTimer = 1.4;
            idleViewer.activityText =
              watchable.kind === 'pickup_sport'
                ? `Watching pickup ${watchable.sport}`
                : watchable.kind === 'tv_console'
                  ? 'Watching a console match'
                  : 'Watching the street jam';
            setThought(idleViewer, '😮', 2.0);
            setCooldown(idleViewer, 'spectate', 16);
          }
        }
      }
    }
  }

  // =========================================================================
  // UPDATE EACH ACTOR'S INDIVIDUAL STATE MACHINE & TIMERS
  // =========================================================================
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    // Decrement all per-behavior cooldowns
    for (const key of Object.keys(a.cooldowns)) {
      if (a.cooldowns[key] > 0) a.cooldowns[key] = Math.max(0, a.cooldowns[key] - dt);
    }

    const spdNow = Math.hypot(a.vx, a.vy);
    a.phase += dt * 3.8;
    a.walkPhase += dt * (spdNow > 6 ? 12 + spdNow * 0.08 : 2.6);
    a.stateTimer -= dt;
    if (a.thoughtTimer > 0) a.thoughtTimer -= dt;
    if (a.emoteTimer > 0) a.emoteTimer -= dt;
    if (a.talkTimer > 0) a.talkTimer -= dt;
    if (a.welcomeTimer > 0) a.welcomeTimer -= dt;
    if (a.emoteTimer <= 0 && a.state !== 'rest' && a.state !== 'tree_nap') a.faceMood = 'normal';

    // Natural eye blinking
    a.blinkTimer -= dt;
    if (a.blinkTimer <= 0) {
      a.blinkDuration = 0.14;
      a.blinkTimer = 2.4 + Math.random() * 3.4;
    }
    if (a.blinkDuration > 0) a.blinkDuration -= dt;

    // Delayed conversational reply
    if (a.pendingReply) {
      a.pendingReplyDelay -= dt;
      if (a.pendingReplyDelay <= 0) {
        const line = a.pendingReply;
        a.pendingReply = null;
        speak(a, line, 2.5, a.faceMood);
        a.hopVel = Math.max(a.hopVel, 105);
        cb.onChirp(undefined, 'sine', 0.08);
      }
    }

    if (dragActorId === a.sprite.id) continue;

    // Hop gravity (unless perched in a tree)
    if (a.state !== 'climb_up' && a.state !== 'tree_perch' && (a.hopHeight > 0 || a.hopVel > 0)) {
      a.hopHeight += a.hopVel * dt;
      a.hopVel -= (layout.biome === 'space' ? 280 : 580) * dt;
      if (a.hopHeight <= 0) {
        a.hopHeight = 0;
        a.hopVel = 0;
      }
    }

    if (externalToyActive) continue;

    // Event actors are driven by event block above; safety watchdog if event vanished!
    if (a.state === 'event') {
      if (!a.eventId || !sim.events.some((e) => e.id === a.eventId) || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
      } else {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.x = Math.max(38, Math.min(layout.w - 38, a.x));
        a.y = Math.max(layout.minY, Math.min(layout.maxY, a.y));
      }
      continue;
    }

    // --- SOLO STATE HANDLERS ---
    if (a.state === 'climb_walk') {
      const tree = layout.trees.find((t) => t.id === a.treeId);
      if (!tree || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const arrived = moveToward(a, tree.x, tree.baseY + 2, 74, 10);
      if (arrived) {
        a.state = 'climb_up';
        a.stateTimer = 4.0;
        a.maxStateTimer = 4.0;
        a.activityText = 'Climbing up a tree';
        setThought(a, '🌳', 1.8);
      }
    } else if (a.state === 'climb_up') {
      const tree = layout.trees.find((t) => t.id === a.treeId);
      const perch = tree?.perches.find((p) => p.id === a.perchId);
      if (!tree || !perch || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const arrived = moveToward(a, perch.x, perch.y, 72, 6);
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (arrived) {
        a.x = perch.x;
        a.y = perch.y;
        a.vx = 0;
        a.vy = 0;
        a.state = 'tree_perch';
        a.stateTimer = 6.0 + Math.random() * 3.5;
        a.maxStateTimer = a.stateTimer;
        a.activityText = 'Perched on a tree branch';
        speak(a, 'Awesome view!', 2.0, 'happy');
        cb.onChirp(4);
      }
      continue;
    } else if (a.state === 'tree_perch') {
      a.vx = 0;
      a.vy = 0;
      if (Math.random() < dt * 0.55) a.facing = a.facing === 1 ? -1 : 1;
      if (a.stateTimer <= 0) {
        const tree = layout.trees.find((t) => t.id === a.treeId);
        a.state = 'climb_down';
        a.targetX = (tree?.x ?? a.x) + (Math.random() > 0.5 ? 24 : -24);
        a.targetY = (tree?.baseY ?? layout.minY + 30) + 12;
        a.stateTimer = 2.6;
        a.maxStateTimer = 2.6;
        a.activityText = 'Hopping down from tree';
        a.hopVel = 90;
      }
      continue;
    } else if (a.state === 'climb_down') {
      const arrived = moveToward(a, a.targetX, a.targetY, 130, 10);
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (arrived || a.stateTimer <= 0) {
        a.hopVel = 95;
        cb.onBurst(a.x, a.y, a.sprite.color);
        resetActorToWander(a, layout);
      }
      continue;
    } else if (a.state === 'hopscotch_draw') {
      if (!sim.hopscotch || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const arrived = moveToward(a, a.targetX, a.targetY, 82, 10);
      if (arrived) {
        a.state = 'hopscotch_hop';
        a.hopSquareIdx = 0;
        a.hopStepTimer = 0.25;
        a.stateTimer = 8.0;
        a.maxStateTimer = 8.0;
        a.activityText = 'Playing hopscotch (1–8)';
        speak(a, 'Hopscotch time!', 1.8, 'happy');
      }
    } else if (a.state === 'hopscotch_hop') {
      const grid = sim.hopscotch;
      if (!grid || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const sq = grid.squares[a.hopSquareIdx];
      if (!sq) {
        speak(a, 'Cleared 1–8!!', 2.0, 'happy');
        a.hopVel = 185;
        cb.onBurst(a.x, a.y - 18, '#fde047', '★');
        cb.onChirp(5);
        grid.activeHopperId = null;
        resetActorToWander(a, layout);
        continue;
      }
      const arrived = moveToward(a, sq.x, sq.y, 105, 8);
      if (arrived) {
        a.hopStepTimer -= dt;
        if (a.hopStepTimer <= 0) {
          a.hopVel = 125;
          a.hopSquareIdx += 1;
          a.hopStepTimer = 0.42;
          setThought(a, String(sq.num), 0.55);
          cb.onChirp(a.hopSquareIdx % 6, 'sine', 0.06);
        }
      }
    } else if (a.state === 'hopscotch_queue') {
      const grid = sim.hopscotch;
      if (!grid || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const qIdx = Math.max(0, grid.queueIds.indexOf(a.sprite.id));
      moveToward(a, grid.squares[0].x - 30 - qIdx * 24, grid.squares[0].y + (qIdx % 2 === 0 ? -4 : 6), 72, 8);
      a.facing = 1;
    } else if (a.state === 'smoke_walk') {
      if (a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const arrived = moveToward(a, a.targetX, a.targetY, 62, 8);
      if (arrived) {
        a.state = 'smoke_break';
        a.vx = 0;
        a.vy = 0;
        a.stateTimer = 5.5 + Math.random() * 2.5;
        a.maxStateTimer = a.stateTimer;
        a.smokePuffTimer = 0.35;
        a.facing = a.x < layout.w * 0.5 ? 1 : -1;
        a.activityText = 'Leaning on a smoke break';
        setThought(a, '💨', 2.4);
      }
    } else if (a.state === 'smoke_break') {
      a.vx = 0;
      a.vy = 0;
      a.smokePuffTimer -= dt;
      if (a.smokePuffTimer <= 0) {
        a.smokePuffTimer = 0.65 + Math.random() * 0.35;
        sim.smokePuffs.push({
          x: a.x + a.facing * 15,
          y: a.y - a.size * 0.42,
          vx: a.facing * (8 + Math.random() * 8),
          vy: -18 - Math.random() * 12,
          r: 2.6,
          life: 0,
          maxLife: 1.9 + Math.random() * 0.6,
        });
      }
      if (a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
    } else if (a.state === 'skate_ollie') {
      const dy = a.targetY - a.y;
      a.vy = Math.max(-45, Math.min(45, dy * 3));
      a.vx = a.skateDir * 124;
      a.facing = a.skateDir;
      if (!a.skateOllieDone && a.stateTimer < a.maxStateTimer * 0.52) {
        a.skateOllieDone = true;
        a.hopVel = 215;
        speak(a, 'Kickflip!!', 1.6, 'happy');
        cb.onBurst(a.x, a.y - 6, '#fb7185', 'OLLIE!');
        cb.onChirp(5, 'triangle', 0.1);
      }
      if (a.x < layout.pavement.xMin + 12 || a.x > layout.pavement.xMax - 12 || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
    } else if (a.state === 'keepy_uppies') {
      a.vx = 0;
      a.vy = 0;
      a.juggleBallY += a.juggleBallVy * dt;
      a.juggleBallVy -= 340 * dt;
      if (a.juggleBallY <= 8) {
        a.juggleBallY = 8;
        a.juggleBallVy = 155 + Math.random() * 25;
        a.juggleCount += 1;
        a.hopVel = 65;
        setThought(a, `⚽ ${a.juggleCount}`, 0.85);
        cb.onChirp(a.juggleCount % 6, 'sine', 0.06);
      }
      if (a.stateTimer <= 0) {
        if (a.juggleCount >= 4) speak(a, `${a.juggleCount} in a row!`, 1.8, 'happy');
        resetActorToWander(a, layout);
        continue;
      }
    } else if (a.state === 'tree_nap') {
      const arrived = moveToward(a, a.targetX, a.targetY, 52, 10);
      if (arrived) {
        a.vx = 0;
        a.vy = 0;
        a.faceMood = 'sleepy';
        if (a.thoughtTimer <= 0) setThought(a, '💤', 1.8);
      }
      if (a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
    } else if (a.state === 'snack_munch') {
      const arrived = moveToward(a, a.targetX, a.targetY, 64, 10);
      if (arrived) {
        a.vx = 0;
        a.vy = 0;
        a.talkTimer = 0.2;
        a.faceMood = 'happy';
      }
      if (a.stateTimer <= 0) {
        speak(a, 'So good!', 1.6, 'happy');
        resetActorToWander(a, layout);
        continue;
      }
    } else if (a.state === 'spectate') {
      const ev = sim.events.find((e) => e.id === a.spectateTargetId);
      if (!ev || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const arrived = moveToward(a, a.targetX, a.targetY, 74, 10);
      if (arrived) {
        const focusX = ev.kind === 'pickup_sport' ? ev.cx : ev.x;
        a.facing = focusX >= a.x ? 1 : -1;
        a.spectateCheerTimer -= dt;
        if (a.spectateCheerTimer <= 0) {
          a.spectateCheerTimer = 2.0 + Math.random() * 1.4;
          const cheers = ['👏', '😮', '🔥'];
          setThought(a, cheers[Math.floor(Math.random() * cheers.length)], 1.4);
          if (a.hopHeight === 0) a.hopVel = 90;
        }
      }
    } else if (a.state === 'tag_chase') {
      const target = a.targetActorId ? actorMap.get(a.targetActorId) : null;
      if (!target || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
        continue;
      }
      const caught = moveToward(a, target.x, target.y, 88, 28);
      if (caught) {
        cb.onBurst(target.x, target.y - 24, '#f472b6', 'TAG!');
        a.state = 'happy';
        a.stateTimer = 1.6;
        a.hopVel = 175;
        a.activityText = `Tagged ${target.sprite.name}!`;
        speak(a, 'Gotcha!!', 1.7, 'happy');
        target.hopVel = 185;
        speak(target, 'Hey no fair!', 1.9, 'surprised');
        cb.onChirp(3);
      }
    } else if (a.stateTimer <= 0) {
      // Transition from wander / rest / happy -> Try solo contextual vignette, else wander/rest!
      if (!tryStartSoloBehavior(a, actors, layout, sim, cb)) {
        const pers = a.sprite.personality;
        const r = Math.random();
        if (r < 0.14 && actors.length >= 2 && (pers === 'mischievous' || pers === 'hyper')) {
          const other = actors.find((o) => o.sprite.id !== a.sprite.id && isActorIdle(o));
          if (other) {
            a.state = 'tag_chase';
            a.targetActorId = other.sprite.id;
            a.stateTimer = 3.8;
            a.maxStateTimer = 3.8;
            a.activityText = `Chasing ${other.sprite.name} in tag`;
            speak(a, 'TAG!!', 1.6, 'happy');
          } else {
            resetActorToWander(a, layout);
          }
        } else if (r < 0.28) {
          a.state = 'rest';
          a.vx = 0;
          a.vy = 0;
          a.stateTimer = 2.2 + Math.random() * 2.0;
          a.maxStateTimer = a.stateTimer;
          a.faceMood = 'sleepy';
          a.activityText = 'Chilling & taking in the vibes';
        } else {
          resetActorToWander(a, layout);
          if ((a.sprite.motion === 'hop' || pers === 'hyper') && a.hopHeight === 0 && Math.random() < 0.55) {
            a.hopVel = 115 + Math.random() * 45;
          }
        }
      }
    }

    // Integrate position + clamp to world bounds
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.x < 40) {
      a.x = 40;
      a.vx = Math.abs(a.vx);
    } else if (a.x > layout.w - 40) {
      a.x = layout.w - 40;
      a.vx = -Math.abs(a.vx);
    }
    if (a.y < layout.minY) {
      a.y = layout.minY;
      a.vy = Math.abs(a.vy);
    } else if (a.y > layout.maxY) {
      a.y = layout.maxY;
      a.vy = -Math.abs(a.vy);
    }
    if (Math.abs(a.vx) > 2) a.facing = a.vx >= 0 ? 1 : -1;
  }

  // Casual wholesome 2-line banter between passing idle buddies
  sim.banterTimer -= dt;
  if (!externalToyActive && sim.banterTimer <= 0) {
    sim.banterTimer = 5.0 + Math.random() * 3.5;
    const idleList = actors.filter((a) => isActorIdle(a) && a.emoteTimer <= 0 && !a.pendingReply);
    for (let i = 0; i < idleList.length; i++) {
      const a = idleList[i];
      const b = idleList.find(
        (x, idx) => idx > i && Math.hypot(x.x - a.x, x.y - a.y) < 88
      );
      if (b) {
        const pair = pickBanter(a.sprite.personality, b.sprite.personality);
        speak(a, pair[0], 2.4, 'happy');
        b.pendingReply = pair[1];
        b.pendingReplyDelay = 1.15;
        b.faceMood = 'happy';
        break;
      }
    }
  }
}

const QUICK_BANTER: ReadonlyArray<[string, string]> = [
  ['Got any snacks?', 'Hands off my boba!'],
  ['Nice pixels!', 'Fresh out the Holo-Glass!'],
  ['Race to the tree?', 'Already halfway there!'],
  ['Vibe check?', '100% immaculate.'],
  ['1v1 later?', 'Bring your best combo!'],
  ['Are clouds wifi?', 'Whoa... maybe.'],
  ['Looking legendary!', 'Right back at ya!'],
];

function pickBanter(pa: SpritePersonalityId, pb: SpritePersonalityId): [string, string] {
  if (pa === 'mischievous' && (pb === 'chill' || pb === 'shy')) return ['BOO!!', 'AAH! Not cool lol'];
  if (pa === 'foodie' || pb === 'foodie') return ['Smells like s’mores!', 'Save me two!'];
  return QUICK_BANTER[Math.floor(Math.random() * QUICK_BANTER.length)];
}
