import {
  PERSONALITY_META,
  type ArcadeSprite,
  type CarriedItemId,
  type SpritePersonalityId,
  type SpriteTrait,
} from './sprites';
import { GEAR_CATALOG, computeSpriteGearStats, type SpriteGearLoadout } from './spriteGear';

export const WORLD_WIDTH = 2800;

export type WorldBiomeId = 'meadow' | 'starship' | 'arcade' | 'reef' | 'space';
export type FaceMood = 'normal' | 'happy' | 'sleepy' | 'surprised';
export type WeatherKind = 'clear' | 'rain' | 'blizzard' | 'heatwave';
export type ZoneId = 'woods' | 'mine' | 'town' | 'camp' | 'turf';
export type TimeOfDayPhase = 'day' | 'sunset' | 'night' | 'dawn';
export type WorldPortalId = 'deadblock-outpost' | 'vault-beacon' | 'daily-holoboard';

export interface WorldPortalDef {
  id: WorldPortalId;
  name: string;
  subtitle: string;
  badge: string;
  x: number;
  ny: number; // fraction of canvas height
  zone: ZoneId;
  accent: string;
  glow: string;
  minimapIcon: string;
}

export const WORLD_PORTALS: readonly WorldPortalDef[] = [
  {
    id: 'deadblock-outpost',
    name: 'Outpost Drop Gate',
    subtitle: 'Deadblock Outpost · Play',
    badge: 'FLAGSHIP',
    x: 1035,
    ny: 0.64,
    zone: 'town',
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.52)',
    minimapIcon: '🗼',
  },
  {
    id: 'vault-beacon',
    name: '3D Vault Beacon',
    subtitle: '3D Loot Vault · Open',
    badge: 'VAULT',
    x: 1620,
    ny: 0.64,
    zone: 'town',
    accent: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.52)',
    minimapIcon: '🎁',
  },
  {
    id: 'daily-holoboard',
    name: 'Daily Op Holoboard',
    subtitle: 'Daily Op & Ranks · View',
    badge: 'DAILY OP',
    x: 2145,
    ny: 0.64,
    zone: 'camp',
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.52)',
    minimapIcon: '📡',
  },
];

export const STARSHIP_PORTALS: readonly WorldPortalDef[] = [
  {
    id: 'deadblock-outpost',
    name: 'Drop Pod Airlock',
    subtitle: 'Deadblock Outpost · Play',
    badge: 'DROP POD',
    x: 1035,
    ny: 0.64,
    zone: 'town',
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.55)',
    minimapIcon: '🚀',
  },
  {
    id: 'vault-beacon',
    name: 'Holo-Vault Beacon',
    subtitle: '3D Loot Vault · Open',
    badge: 'VAULT',
    x: 1620,
    ny: 0.64,
    zone: 'town',
    accent: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.55)',
    minimapIcon: '🎁',
  },
  {
    id: 'daily-holoboard',
    name: 'Daily Op Holoboard',
    subtitle: 'Daily Op & Ranks · View',
    badge: 'DAILY OP',
    x: 2145,
    ny: 0.64,
    zone: 'camp',
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.55)',
    minimapIcon: '📡',
  },
];

export function getWorldPortals(biome: WorldBiomeId): readonly WorldPortalDef[] {
  return biome === 'starship' ? STARSHIP_PORTALS : WORLD_PORTALS;
}

export function getTimeOfDayInfo(timeOfDay: number): {
  phase: TimeOfDayPhase;
  label: string;
  darkness: number; // 0 = bright day, 1 = deep night
  starAlpha: number;
  skyTop: string;
  skyMid: string;
} {
  const t = ((timeOfDay % 1) + 1) % 1;
  if (t < 0.42) {
    return { phase: 'day', label: 'Day', darkness: 0.06, starAlpha: 0, skyTop: '#1d4ed8', skyMid: '#38bdf8' };
  }
  if (t < 0.58) {
    const f = (t - 0.42) / 0.16;
    return { phase: 'sunset', label: 'Sunset', darkness: 0.12 + f * 0.48, starAlpha: f * 0.45, skyTop: '#4c1d95', skyMid: '#f97316' };
  }
  if (t < 0.86) {
    return { phase: 'night', label: 'Night', darkness: 0.72, starAlpha: 0.95, skyTop: '#0b0824', skyMid: '#1e1b4b' };
  }
  const f = (t - 0.86) / 0.14;
  return { phase: 'dawn', label: 'Dawn', darkness: 0.65 * (1 - f), starAlpha: (1 - f) * 0.6, skyTop: '#312e81', skyMid: '#fb7185' };
}

export interface ZoneDef {
  id: ZoneId;
  label: string;
  short: string;
  xStart: number;
  xEnd: number;
  focusX: number;
  color: string;
}

export const WORLD_ZONES: readonly ZoneDef[] = [
  { id: 'woods', label: 'Deep Woods', short: 'Woods', xStart: 0, xEnd: 560, focusX: 280, color: '#22c55e' },
  { id: 'mine', label: 'Crystal Quarry', short: 'Mine', xStart: 560, xEnd: 1080, focusX: 820, color: '#38bdf8' },
  { id: 'town', label: 'Vibe Town & Store', short: 'Store', xStart: 1080, xEnd: 1680, focusX: 1380, color: '#f472b6' },
  { id: 'camp', label: 'Camp & Pond', short: 'Camp', xStart: 1680, xEnd: 2220, focusX: 1950, color: '#f59e0b' },
  { id: 'turf', label: 'Open Turf Field', short: 'Turf', xStart: 2220, xEnd: 2800, focusX: 2510, color: '#34d399' },
];

export const STARSHIP_ZONES: readonly ZoneDef[] = [
  { id: 'woods', label: 'Observation Deck', short: 'Deck', xStart: 0, xEnd: 560, focusX: 280, color: '#a855f7' },
  { id: 'mine', label: 'Asteroid Mining Bay', short: 'Bay', xStart: 560, xEnd: 1080, focusX: 820, color: '#38bdf8' },
  { id: 'town', label: 'Neon Canteen', short: 'Canteen', xStart: 1080, xEnd: 1680, focusX: 1380, color: '#f472b6' },
  { id: 'camp', label: 'Hydroponics & Core', short: 'Core', xStart: 1680, xEnd: 2220, focusX: 1950, color: '#f59e0b' },
  { id: 'turf', label: 'Holodeck Arena', short: 'Holo', xStart: 2220, xEnd: 2800, focusX: 2510, color: '#34d399' },
];

export function getWorldZones(biome: WorldBiomeId): readonly ZoneDef[] {
  return biome === 'starship' ? STARSHIP_ZONES : WORLD_ZONES;
}

export type ActorState =
  | 'wander'
  | 'rest'
  | 'happy'
  | 'dazed'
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
  | 'mine_ore'
  | 'shop_store'
  | 'drink_pond'
  | 'forage_bush'
  | 'warm_campfire'
  | 'defend_threat'
  | 'help_friend'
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

export interface OreNode {
  id: string;
  x: number;
  y: number;
  color: string;
}

export interface BerryBush {
  id: string;
  x: number;
  y: number;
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
  horizonY: number;
  minY: number;
  maxY: number;
  trees: readonly ClimbTree[];
  oreNodes: readonly OreNode[];
  bushes: readonly BerryBush[];
  store: { x: number; y: number; awningXMin: number; awningXMax: number };
  pond: { x: number; y: number; rx: number; ry: number };
  campClearing: { x: number; y: number };
  turf: { xMin: number; xMax: number; yMin: number; yMax: number; cx: number; cy: number };
  pavement: { xMin: number; xMax: number; yMin: number; yMax: number; cy: number };
  walls: readonly WallSpot[];
  benches: readonly BenchSpot[];
}

export interface CampfireProp {
  id: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  byPlayer: boolean;
}

export interface WildAnimal {
  id: string;
  kind: 'boar' | 'raccoon' | 'bear_cub';
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  fleeing: boolean;
  hitFlash: number;
  attackCooldown: number;
}

export interface AlienScout {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

export interface UfoVisit {
  id: string;
  x: number;
  y: number;
  targetX: number;
  beamActive: boolean;
  scouts: AlienScout[];
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  fleeing: boolean;
  hitFlash: number;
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

export interface CampfireStoryEvent {
  kind: 'campfire_story';
  id: string;
  x: number;
  y: number;
  hostId: string;
  listenerIds: string[];
  elapsed: number;
  duration: number;
}

export interface SparringCircleEvent {
  kind: 'sparring_circle';
  id: string;
  x: number;
  y: number;
  fighterAId: string;
  fighterBId: string;
  elapsed: number;
  duration: number;
  clashTimer: number;
}

export type WorldEvent =
  | TVConsoleEvent
  | BoomboxJamEvent
  | TreePrankEvent
  | SnackShareEvent
  | RPSDuelEvent
  | PickupSportEvent
  | CampfireStoryEvent
  | SparringCircleEvent;

export type SkyEventKind = 'none' | 'aurora' | 'meteor_shower' | 'nebula_surge';
export type FloorToyKind = 'target_dummy' | 'bounce_pad' | 'neon_boombox' | 'supply_flare';

export interface OrbitalSupplyPod {
  id: string;
  x: number;
  y: number;
  dropY: number;
  landed: boolean;
  opened: boolean;
  life: number;
}

export interface ScrapMerchant {
  id: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  dealGearId: string;
  dealClaimed: boolean;
}

export interface WorldFloorToy {
  id: string;
  kind: FloorToyKind;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  hitFlash: number;
  hits: number;
}

export interface SpriteVitals {
  hunger: number; // 0-100
  thirst: number; // 0-100
  warmth: number; // 0-100
  health: number; // 0-100
}

export interface SpritePersonalBag {
  food: number;
  water: number;
  medkit: number;
  firewood: number;
  hasUmbrella: boolean;
  hasPickaxe: boolean;
}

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
  // Survival, Inventory & Autonomous Economy!
  vitals: SpriteVitals;
  coins: number;
  bag: SpritePersonalBag;
  dazedTimer: number;
  mineTickTimer: number;
  attackTimer: number;
  // Contextual state slots
  eventId: string | null;
  team: 'A' | 'B' | null;
  treeId: string | null;
  perchId: string | null;
  wallId: string | null;
  targetX: number;
  targetY: number;
  targetActorId: string | null;
  helpKind: 'food' | 'water' | 'medkit' | null;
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
  onMilestone?: (kind: 'mine' | 'share' | 'blizzard' | 'animal_repel' | 'ufo_repel' | 'synergy' | 'supply_pod') => void;
  getLoadout?: (spriteId: string) => SpriteGearLoadout | undefined;
}

export interface WorldSimState {
  events: WorldEvent[];
  hopscotch: HopscotchGrid | null;
  campfires: CampfireProp[];
  timeOfDay: number; // 0..1 gentle Day -> Sunset -> Night -> Dawn cycle
  weather: WeatherKind;
  weatherTimer: number;
  skyEvent: SkyEventKind;
  skyEventTimer: number;
  supplyPods: OrbitalSupplyPod[];
  merchant: ScrapMerchant | null;
  floorToys: WorldFloorToy[];
  wildAnimal: WildAnimal | null;
  ufo: UfoVisit | null;
  eventDirectorTimer: number;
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
    campfires: [
      { id: 'camp-starter', x: 1850, y: 0, life: 0, maxLife: 180, byPlayer: false },
    ],
    timeOfDay: 0.52,
    weather: 'clear',
    weatherTimer: 42,
    skyEvent: 'aurora',
    skyEventTimer: 52,
    supplyPods: [],
    merchant: null,
    floorToys: [],
    wildAnimal: null,
    ufo: null,
    eventDirectorTimer: 20,
    smokePuffs: [],
    fallingLeaves: [],
    treeShake: {},
    matcherTimer: 1.0,
    spectatorTimer: 2.2,
    banterTimer: 3.5,
  };
}

export function spawnOrbitalSupplyPod(
  sim: WorldSimState,
  layout: WorldLayout,
  x?: number,
  cb?: EngineCallbacks
): OrbitalSupplyPod {
  const px = Math.max(160, Math.min(WORLD_WIDTH - 160, x ?? 360 + Math.random() * (WORLD_WIDTH - 720)));
  const py = layout.minY + (layout.maxY - layout.minY) * (0.35 + Math.random() * 0.36);
  const pod: OrbitalSupplyPod = {
    id: `pod-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    x: px,
    y: py,
    dropY: 360,
    landed: false,
    opened: false,
    life: 52,
  };
  sim.supplyPods.push(pod);
  if (sim.supplyPods.length > 3) sim.supplyPods.shift();
  cb?.onTicker('🪂 Orbital Supply Pod inbound! Tap the glowing pod to crack it open for Vault Key Shards!', '🪂');
  cb?.onChirp(5, 'triangle', 0.16);
  return pod;
}

export function crackSupplyPod(
  sim: WorldSimState,
  worldX: number,
  worldY: number,
  cb: EngineCallbacks
): OrbitalSupplyPod | null {
  for (let i = sim.supplyPods.length - 1; i >= 0; i--) {
    const pod = sim.supplyPods[i];
    if (pod.opened) continue;
    const hitY = pod.y - pod.dropY - 22;
    if (Math.hypot(worldX - pod.x, worldY - hitY) <= 56 || (pod.landed && Math.hypot(worldX - pod.x, worldY - pod.y) <= 56)) {
      pod.opened = true;
      sim.supplyPods.splice(i, 1);
      cb.onBurst(pod.x, pod.y - 24, '#22d3ee', '+SHARDS +15T!', true);
      cb.onMilestone?.('supply_pod');
      cb.onTicker('💎 Cracked Orbital Supply Pod! +28 Std & +14 Rare Key Shards + 15T!', '💎');
      cb.onChirp(5, 'triangle', 0.2);
      return pod;
    }
  }
  return null;
}

export function dropFloorToyInWorld(
  sim: WorldSimState,
  layout: WorldLayout,
  kind: FloorToyKind,
  x: number,
  y: number,
  cb: EngineCallbacks
): WorldFloorToy {
  const tx = Math.max(90, Math.min(WORLD_WIDTH - 90, x));
  const ty = Math.max(layout.minY + 8, Math.min(layout.maxY - 8, y));
  const existingIdx = sim.floorToys.findIndex((t) => t.kind === kind);
  if (existingIdx >= 0) sim.floorToys.splice(existingIdx, 1);
  const toy: WorldFloorToy = {
    id: `toy-${kind}-${Date.now()}`,
    kind,
    x: tx,
    y: ty,
    life: 0,
    maxLife: kind === 'supply_flare' ? 14 : 48,
    hitFlash: 0,
    hits: 0,
  };
  sim.floorToys.push(toy);
  if (kind === 'supply_flare') {
    cb.onBurst(tx, ty - 28, '#f43f5e', 'FLARE UP!', true);
    spawnOrbitalSupplyPod(sim, layout, tx + (Math.random() - 0.5) * 44, cb);
  } else if (kind === 'target_dummy') {
    cb.onBurst(tx, ty - 22, '#22d3ee', 'HOLO DUMMY!');
    cb.onTicker('🎯 Dropped a Holo-Target Dummy — Heroes are lining up to test their gear!', '🎯');
  } else if (kind === 'bounce_pad') {
    cb.onBurst(tx, ty - 14, '#34d399', 'BOUNCE PAD!');
    cb.onTicker('🛸 Placed a Gravity Bounce Pad on the Sanctuary floor!', '🛸');
  } else {
    cb.onBurst(tx, ty - 20, '#fbbf24', 'NEON BEATS!');
    cb.onTicker('📻 Dropped a Neon Boombox — Heroes are gathering to groove!', '📻');
  }
  return toy;
}

export function computeWorldLayout(h: number, biome: WorldBiomeId): WorldLayout {
  const w = WORLD_WIDTH;
  // Ground-Plane Lock: Horizon sits cleanly around 56% of viewport height;
  // ALL walkable sprites & floor props stay strictly inside the lower ground band (64%–86%)!
  const horizonY = h * 0.56;
  const minY = h * 0.64;
  const maxY = h * 0.865;
  const band = maxY - minY;
  const gy = (frac: number) => minY + band * frac;

  const trees: ClimbTree[] = [
    // Deep Woods climbable trees / Observation Deck catwalk ladders
    {
      id: 'tree-woods-1',
      x: 135,
      baseY: gy(0.32),
      trunkTopY: gy(0.32) - 96,
      canopyR: 54,
      perches: [
        { id: 't-w1-p1', x: 111, y: gy(0.32) - 92 },
        { id: 't-w1-p2', x: 160, y: gy(0.32) - 82 },
      ],
      shadeSpot: { x: 168, y: gy(0.45) },
    },
    {
      id: 'tree-woods-2',
      x: 345,
      baseY: gy(0.22),
      trunkTopY: gy(0.22) - 102,
      canopyR: 58,
      perches: [
        { id: 't-w2-p1', x: 318, y: gy(0.22) - 96 },
        { id: 't-w2-p2', x: 372, y: gy(0.22) - 86 },
      ],
      shadeSpot: { x: 378, y: gy(0.36) },
    },
    {
      id: 'tree-woods-3',
      x: 500,
      baseY: gy(0.54),
      trunkTopY: gy(0.54) - 92,
      canopyR: 50,
      perches: [
        { id: 't-w3-p1', x: 478, y: gy(0.54) - 88 },
        { id: 't-w3-p2', x: 524, y: gy(0.54) - 80 },
      ],
      shadeSpot: { x: 468, y: gy(0.68) },
    },
    // Town / Canteen edge shade tree / catwalk
    {
      id: 'tree-town-1',
      x: 1145,
      baseY: gy(0.26),
      trunkTopY: gy(0.26) - 92,
      canopyR: 50,
      perches: [
        { id: 't-t1-p1', x: 1122, y: gy(0.26) - 88 },
        { id: 't-t1-p2', x: 1168, y: gy(0.26) - 80 },
      ],
      shadeSpot: { x: 1172, y: gy(0.40) },
    },
    // Turf / Holodeck edge scenic oak / gantry
    {
      id: 'tree-turf-1',
      x: 2710,
      baseY: gy(0.35),
      trunkTopY: gy(0.35) - 94,
      canopyR: 52,
      perches: [
        { id: 't-tf1-p1', x: 2685, y: gy(0.35) - 90 },
        { id: 't-tf1-p2', x: 2732, y: gy(0.35) - 82 },
      ],
      shadeSpot: { x: 2676, y: gy(0.48) },
    },
  ];

  const oreNodes: OreNode[] = [
    { id: 'ore-1', x: 675, y: gy(0.28), color: '#38bdf8' },
    { id: 'ore-2', x: 830, y: gy(0.56), color: '#a855f7' },
    { id: 'ore-3', x: 965, y: gy(0.32), color: '#fbbf24' },
  ];

  const bushes: BerryBush[] = [
    { id: 'bush-1', x: 235, y: gy(0.68) },
    { id: 'bush-2', x: 425, y: gy(0.74) },
  ];

  const store = {
    x: 1380,
    y: gy(0.14),
    awningXMin: 1295,
    awningXMax: 1465,
  };

  const pond = {
    x: 2060,
    y: gy(0.48),
    rx: 84,
    ry: 30,
  };

  const campClearing = {
    x: 1850,
    y: gy(0.46),
  };

  const turf = {
    xMin: 2250,
    xMax: 2665,
    yMin: gy(0.16),
    yMax: gy(0.84),
    cx: 2458,
    cy: gy(0.5),
  };

  const pavement = {
    xMin: 1090,
    xMax: 1690,
    yMin: gy(0.64),
    yMax: gy(0.98),
    cy: gy(0.81),
  };

  const walls: WallSpot[] = [
    { id: 'wall-town-l', x: 1235, y: gy(0.14), leanDir: 1 },
    { id: 'wall-town-r', x: 1615, y: gy(0.16), leanDir: -1 },
  ];

  const benches: BenchSpot[] = [
    { id: 'bench-town-1', x: 1255, y: gy(0.58) },
    { id: 'bench-town-2', x: 1565, y: gy(0.58) },
    { id: 'bench-camp-1', x: 1755, y: gy(0.24) },
  ];

  return {
    w,
    h,
    biome,
    horizonY,
    minY,
    maxY,
    trees,
    oreNodes,
    bushes,
    store,
    pond,
    campClearing,
    turf,
    pavement,
    walls,
    benches,
  };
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

export function getLowNeedIcon(actor: SimActor): string | null {
  if (actor.state === 'dazed' || actor.dazedTimer > 0) return '💫';
  if (actor.vitals.health < 35) return '🩹';
  if (actor.vitals.warmth < 28) return '🥶';
  if (actor.vitals.thirst < 28) return '💧';
  if (actor.vitals.hunger < 28) return '🍖';
  return null;
}

export function placeCampfireInWorld(
  sim: WorldSimState,
  x: number,
  y: number,
  byPlayer: boolean,
  cb: EngineCallbacks
): CampfireProp {
  const fire: CampfireProp = {
    id: `fire-${Date.now()}-${Math.random()}`,
    x: Math.max(80, Math.min(WORLD_WIDTH - 80, x)),
    y,
    life: 0,
    maxLife: 160,
    byPlayer,
  };
  sim.campfires.push(fire);
  if (sim.campfires.length > 5) sim.campfires.shift();
  cb.onBurst(fire.x, fire.y - 10, '#f97316', '🔥 WARMTH!', true);
  cb.onChirp(3, 'triangle');
  cb.onTicker(
    byPlayer ? '🔥 You lit a crackling Campfire in the park!' : '🔥 Sprites built a cozy Campfire!',
    '🔥'
  );
  return fire;
}

export function hitWorldThreat(
  sim: WorldSimState,
  worldX: number,
  worldY: number,
  damage: number,
  cb: EngineCallbacks
): boolean {
  if (sim.wildAnimal && !sim.wildAnimal.fleeing) {
    const a = sim.wildAnimal;
    if (Math.hypot(worldX - a.x, worldY - (a.y - 16)) < 46) {
      a.hp -= damage;
      a.hitFlash = 0.25;
      cb.onBurst(a.x, a.y - 20, '#fbbf24', 'SHOO!');
      cb.onChirp(4, 'triangle');
      if (a.hp <= 0) {
        a.fleeing = true;
        cb.onBurst(a.x, a.y - 24, '#34d399', 'REPELLED!', true);
        cb.onTicker(`🐾 You helped shoo away the ${a.label}! +Loot chance!`, '🐾');
        cb.onMilestone?.('animal_repel');
      }
      return true;
    }
  }
  if (sim.ufo && !sim.ufo.fleeing) {
    const u = sim.ufo;
    // Check scouts first
    for (let i = u.scouts.length - 1; i >= 0; i--) {
      const sc = u.scouts[i];
      if (Math.hypot(worldX - sc.x, worldY - (sc.y - 12)) < 36) {
        sc.hp -= damage;
        sc.hitFlash = 0.25;
        cb.onBurst(sc.x, sc.y - 14, '#4ade80', 'ZAP!');
        cb.onChirp(5, 'triangle');
        if (sc.hp <= 0) u.scouts.splice(i, 1);
        u.hp -= 1;
        if (u.hp <= 0) {
          u.fleeing = true;
          u.scouts = [];
          cb.onBurst(u.x, u.y, '#fbbf24', 'UFO REPELLED!', true);
          cb.onTicker('🛸 UFO & Alien Scouts repelled! Rare/Holo-Gold Box dropped!', '🛸');
          cb.onMilestone?.('ufo_repel');
        }
        return true;
      }
    }
    // Direct click on UFO saucer!
    if (Math.hypot(worldX - u.x, worldY - u.y) < 58) {
      u.hp -= damage;
      u.hitFlash = 0.28;
      cb.onBurst(u.x, u.y, '#38bdf8', 'ZAP!');
      cb.onChirp(5, 'triangle');
      if (u.hp <= 0) {
        u.fleeing = true;
        u.scouts = [];
        cb.onBurst(u.x, u.y, '#fbbf24', 'UFO REPELLED!', true);
        cb.onTicker('🛸 UFO chased out of VibeArcade skies! Loot Box earned!', '🛸');
        cb.onMilestone?.('ufo_repel');
      }
      return true;
    }
  }
  return false;
}

export function resetActorToWander(actor: SimActor, layout: WorldLayout, activity = 'Exploring the world') {
  actor.state = 'wander';
  actor.eventId = null;
  actor.team = null;
  actor.treeId = null;
  actor.perchId = null;
  actor.wallId = null;
  actor.targetActorId = null;
  actor.helpKind = null;
  actor.spectateTargetId = null;
  actor.skateOllieDone = false;
  actor.hopSquareIdx = 0;
  actor.activityText = activity;
  actor.faceMood = 'normal';
  const pMeta = PERSONALITY_META[actor.sprite.personality];
  const speed = (26 + Math.random() * 26) * pMeta.speedMult;
  const ang = Math.random() * Math.PI * 2;
  actor.vx = Math.cos(ang) * speed;
  actor.vy = Math.sin(ang) * speed * 0.44;
  actor.stateTimer = 2.0 + Math.random() * 2.8;
  actor.maxStateTimer = actor.stateTimer;
  actor.y = Math.max(layout.minY, Math.min(layout.maxY, actor.y));
}

function moveToward(actor: SimActor, tx: number, ty: number, speed: number, arriveDist = 14): boolean {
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
  const startX = Math.max(layout.pavement.xMin + 55, Math.min(layout.pavement.xMax - 185, 1310 + (Math.random() - 0.5) * 180));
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
// REUSABLE INTERACTION REGISTRY (ALL EXISTING EMERGENT COMBOS PRESERVED!)
// =========================================================================
interface InteractionRule {
  id: string;
  tryStart: (actors: SimActor[], layout: WorldLayout, sim: WorldSimState, cb: EngineCallbacks) => boolean;
}

const INTERACTION_REGISTRY: readonly InteractionRule[] = [
  // 1. TV + GAME CONSOLE
  {
    id: 'tv_console',
    tryStart(actors, layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'tv_console')) return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'tv_console') && a.vitals.health > 35);
      if (idle.length < 2) return false;
      const tvHolder = idle.find((a) => hasItem(a.sprite, 'tv')) ?? idle.find((a) => hasTrait(a.sprite, 'gamer'));
      if (!tvHolder) return false;
      const consoleHolder =
        idle.find((a) => a.sprite.id !== tvHolder.sprite.id && hasItem(a.sprite, 'game_console')) ??
        idle.find((a) => a.sprite.id !== tvHolder.sprite.id && hasTrait(a.sprite, 'gamer') && hasItem(tvHolder.sprite, 'tv'));
      if (!consoleHolder) return false;

      const spotX = 1280 + Math.random() * 260;
      const spotY = layout.h * 0.62;
      const outcomes: readonly ('win' | 'rage' | 'highfive')[] = ['win', 'rage', 'highfive'];
      const ev: TVConsoleEvent = {
        kind: 'tv_console',
        id: `tv-${Date.now()}`,
        x: spotX,
        y: spotY,
        tvActorId: tvHolder.sprite.id,
        consoleActorId: consoleHolder.sprite.id,
        phase: 'approach',
        elapsed: 0,
        duration: 16,
        outcome: outcomes[Math.floor(Math.random() * outcomes.length)],
        winnerId: Math.random() > 0.5 ? tvHolder.sprite.id : consoleHolder.sprite.id,
        screenHue: Math.floor(Math.random() * 360),
      };
      sim.events.push(ev);
      for (const [actor, partner, icon] of [
        [tvHolder, consoleHolder, '📺?'],
        [consoleHolder, tvHolder, '🎮!'],
      ] as const) {
        actor.state = 'event';
        actor.eventId = ev.id;
        actor.stateTimer = 18;
        actor.maxStateTimer = 18;
        actor.activityText = `Gaming on TV with ${partner.sprite.name}`;
        setThought(actor, icon, 3.0);
        setCooldown(actor, 'tv_console', 28);
      }
      cb.onTicker(`⚡ ${tvHolder.sprite.name} & ${consoleHolder.sprite.name} plugged a console into a TV in Vibe Town!`, '🎮');
      cb.onMilestone?.('synergy');
      cb.onChirp(3, 'triangle');
      return true;
    },
  },

  // 2. SPONTANEOUS PICKUP SOCCER / FOOTBALL ON OPEN TURF FIELD!
  {
    id: 'pickup_sport',
    tryStart(actors, layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'pickup_sport')) return false;
      if (sim.weather === 'blizzard') return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'pickup_sport') && a.vitals.health > 40);
      if (idle.length < 2) return false;
      const initiator = idle.find(
        (a) => hasItem(a.sprite, 'soccer_ball') || hasItem(a.sprite, 'football') || hasTrait(a.sprite, 'sports_fan')
      );
      if (!initiator) return false;
      const sport: 'soccer' | 'football' = hasItem(initiator.sprite, 'football')
        ? 'football'
        : hasItem(initiator.sprite, 'soccer_ball')
          ? 'soccer'
          : Math.random() > 0.45
            ? 'soccer'
            : 'football';

      const candidates = idle
        .filter((a) => a.sprite.id !== initiator.sprite.id)
        .sort((a, b) => Math.abs(a.x - layout.turf.cx) - Math.abs(b.x - layout.turf.cx));
      const recruited: SimActor[] = [initiator, ...candidates.slice(0, 5)];
      if (recruited.length % 2 !== 0 && recruited.length > 2) recruited.pop();
      if (recruited.length < 2) return false;

      const perSide = recruited.length / 2;
      const teamA = recruited.slice(0, perSide);
      const teamB = recruited.slice(perSide);
      const halfW = (layout.turf.xMax - layout.turf.xMin) * 0.44;
      const halfH = (layout.turf.yMax - layout.turf.yMin) * 0.44;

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
        duration: 22 + Math.random() * 5,
        passCooldown: 0.7,
        celebrateTimer: 0,
      };
      sim.events.push(ev);

      const icon = sport === 'soccer' ? '⚽!' : '🏈!';
      const label = sport === 'soccer' ? 'Soccer' : 'Football';
      for (const p of teamA) {
        p.state = 'event';
        p.eventId = ev.id;
        p.team = 'A';
        p.stateTimer = ev.duration + 3;
        p.maxStateTimer = ev.duration + 3;
        p.activityText = `Playing ${perSide}v${perSide} ${label} on Turf`;
        setThought(p, icon, 2.5);
        setCooldown(p, 'pickup_sport', 30);
      }
      for (const p of teamB) {
        p.state = 'event';
        p.eventId = ev.id;
        p.team = 'B';
        p.stateTimer = ev.duration + 3;
        p.maxStateTimer = ev.duration + 3;
        p.activityText = `Playing ${perSide}v${perSide} ${label} on Turf`;
        setThought(p, icon, 2.5);
        setCooldown(p, 'pickup_sport', 30);
      }
      speak(initiator, sport === 'soccer' ? 'Pickup soccer!!' : 'Touchdown time!!', 2.2, 'happy');
      cb.onTicker(`${sport === 'soccer' ? '⚽' : '🏈'} ${recruited.length} sprites started ${perSide}v${perSide} pickup ${sport} on Turf Field!`, icon);
      cb.onChirp(4, 'triangle');
      return true;
    },
  },

  // 3. TREE CLIMBER + PRANKSTER
  {
    id: 'tree_prank',
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'tree_prank')) return false;
      const perched = actors.find((a) => a.state === 'tree_perch' && a.treeId && !isOnCooldown(a, 'tree_prank'));
      if (!perched || !perched.treeId) return false;
      const prankster = actors.find(
        (a) =>
          a.sprite.id !== perched.sprite.id &&
          isActorIdle(a) &&
          !isOnCooldown(a, 'tree_prank') &&
          Math.abs(a.x - perched.x) < 420 &&
          (hasTrait(a.sprite, 'rebel') || hasTrait(a.sprite, 'playful'))
      );
      if (!prankster) return false;
      const mode: 'shake' | 'wave' = hasTrait(prankster.sprite, 'rebel') ? 'shake' : Math.random() > 0.4 ? 'shake' : 'wave';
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
      prankster.activityText = mode === 'shake' ? `Shaking ${perched.sprite.name}'s tree` : `Waving up at ${perched.sprite.name}`;
      setThought(prankster, mode === 'shake' ? '😈!' : '👋', 2.4);
      setCooldown(prankster, 'tree_prank', 22);
      setCooldown(perched, 'tree_prank', 22);
      perched.stateTimer = Math.max(perched.stateTimer, 5.2);
      cb.onTicker(
        mode === 'shake'
          ? `🌳 ${prankster.sprite.name} shook ${perched.sprite.name}'s tree branch!`
          : `🌳 ${prankster.sprite.name} waved up at ${perched.sprite.name}!`,
        '🌳'
      );
      return true;
    },
  },

  // 4. BOOMBOX STREET JAM
  {
    id: 'boombox_jam',
    tryStart(actors, layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'boombox_jam')) return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'boombox_jam'));
      if (idle.length < 2) return false;
      const host = idle.find((a) => hasItem(a.sprite, 'boombox') || hasTrait(a.sprite, 'musician'));
      if (!host) return false;
      const dancers = idle
        .filter((a) => a.sprite.id !== host.sprite.id && Math.abs(a.x - host.x) < 420)
        .slice(0, 3);
      if (dancers.length === 0) return false;

      const jx = Math.max(1160, Math.min(1620, host.x));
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
      cb.onTicker(`🎵 ${host.sprite.name} started a ${dancers.length + 1}-sprite Boombox Jam!`, '🎵');
      cb.onMilestone?.('synergy');
      cb.onChirp(5, 'triangle');
      return true;
    },
  },

  // 5. ROCK-PAPER-SCISSORS DUEL
  {
    id: 'rps_duel',
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'rps_duel')) return false;
      const idle = actors.filter(
        (a) =>
          isActorIdle(a) &&
          !isOnCooldown(a, 'rps_duel') &&
          (hasTrait(a.sprite, 'gamer') || hasTrait(a.sprite, 'rebel') || hasTrait(a.sprite, 'social'))
      );
      if (idle.length < 2) return false;
      let pair: [SimActor, SimActor] | null = null;
      for (let i = 0; i < idle.length && !pair; i++) {
        for (let j = i + 1; j < idle.length; j++) {
          if (Math.hypot(idle[i].x - idle[j].x, idle[i].y - idle[j].y) < 260) {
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
        duration: 7.2,
        moveA,
        moveB,
        winnerId,
        announced: false,
      };
      sim.events.push(ev);
      a.state = 'event';
      a.eventId = ev.id;
      a.stateTimer = 8.2;
      a.maxStateTimer = 8.2;
      a.activityText = `Rock-Paper-Scissors vs ${b.sprite.name}`;
      b.state = 'event';
      b.eventId = ev.id;
      b.stateTimer = 8.2;
      b.maxStateTimer = 8.2;
      b.activityText = `Rock-Paper-Scissors vs ${a.sprite.name}`;
      setThought(a, '✊!', 2.0);
      setThought(b, '✌️!', 2.0);
      setCooldown(a, 'rps_duel', 22);
      setCooldown(b, 'rps_duel', 22);
      return true;
    },
  },

  // 6. CAMPFIRE STORY CIRCLE
  {
    id: 'campfire_story',
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'campfire_story') || sim.campfires.length === 0) return false;
      const fire = sim.campfires[0];
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'campfire_story') && Math.abs(a.x - fire.x) < 520);
      if (idle.length < 2) return false;
      const host = idle[0];
      const listeners = idle.slice(1, 4);
      const ev: CampfireStoryEvent = {
        kind: 'campfire_story',
        id: `story-${Date.now()}`,
        x: fire.x,
        y: fire.y,
        hostId: host.sprite.id,
        listenerIds: listeners.map((l) => l.sprite.id),
        elapsed: 0,
        duration: 12,
      };
      sim.events.push(ev);
      host.state = 'event';
      host.eventId = ev.id;
      host.stateTimer = 13.5;
      host.maxStateTimer = 13.5;
      host.activityText = 'Telling Campfire Legends';
      setThought(host, '🔥📖', 2.6);
      setCooldown(host, 'campfire_story', 30);
      for (const l of listeners) {
        l.state = 'event';
        l.eventId = ev.id;
        l.stateTimer = 13.5;
        l.maxStateTimer = 13.5;
        l.activityText = `Listening to ${host.sprite.name}'s story`;
        setThought(l, '😮', 2.4);
        setCooldown(l, 'campfire_story', 28);
      }
      speak(host, 'Legend says the Apex Brute still lurks...', 2.6, 'happy');
      cb.onTicker(`🔥 ${host.sprite.name} started a Campfire Story Circle with ${listeners.length} Heroes!`, '📖');
      cb.onMilestone?.('synergy');
      return true;
    },
  },

  // 7. NEON SPARRING CIRCLE
  {
    id: 'sparring_circle',
    tryStart(actors, _layout, sim, cb) {
      if (sim.events.some((e) => e.kind === 'sparring_circle')) return false;
      const idle = actors.filter((a) => isActorIdle(a) && !isOnCooldown(a, 'sparring_circle') && a.vitals.health > 50);
      if (idle.length < 2) return false;
      let pair: [SimActor, SimActor] | null = null;
      for (let i = 0; i < idle.length && !pair; i++) {
        for (let j = i + 1; j < idle.length; j++) {
          if (Math.hypot(idle[i].x - idle[j].x, idle[i].y - idle[j].y) < 320) {
            pair = [idle[i], idle[j]];
            break;
          }
        }
      }
      if (!pair) return false;
      const [a, b] = pair;
      const ev: SparringCircleEvent = {
        kind: 'sparring_circle',
        id: `spar-${Date.now()}`,
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        fighterAId: a.sprite.id,
        fighterBId: b.sprite.id,
        elapsed: 0,
        duration: 9.5,
        clashTimer: 1.2,
      };
      sim.events.push(ev);
      for (const [f, opp] of [[a, b], [b, a]] as const) {
        f.state = 'event';
        f.eventId = ev.id;
        f.stateTimer = 10.5;
        f.maxStateTimer = 10.5;
        f.activityText = `Sparring with ${opp.sprite.name}`;
        setThought(f, '⚔️!', 2.4);
        setCooldown(f, 'sparring_circle', 28);
      }
      cb.onTicker(`⚔️ ${a.sprite.name} & ${b.sprite.name} kicked off a Neon Sparring Duel!`, '⚔️');
      cb.onMilestone?.('synergy');
      cb.onChirp(4, 'triangle');
      return true;
    },
  },
];

// =========================================================================
// PRIORITY UTILITY AI (DANGER > SURVIVAL > WORK/SHOP > AUTONOMOUS SHARING > PLAY!)
// =========================================================================
function pickNextUtilityBehavior(
  actor: SimActor,
  actors: SimActor[],
  layout: WorldLayout,
  sim: WorldSimState,
  cb: EngineCallbacks
): boolean {
  const sp = actor.sprite;
  const stats = computeSpriteGearStats(cb.getLoadout?.(sp.id));

  // ---------- PRIORITY 1: DANGER (Wild Animal or UFO Scout!) ----------
  const threatX =
    sim.wildAnimal && !sim.wildAnimal.fleeing
      ? sim.wildAnimal.x
      : sim.ufo && !sim.ufo.fleeing
        ? sim.ufo.scouts[0]?.x ?? sim.ufo.x
        : null;

  if (threatX !== null && Math.abs(actor.x - threatX) < 620) {
    const isBrave = stats.defense >= 16 || hasTrait(sp, 'rebel') || hasTrait(sp, 'sports_fan');
    if (isBrave && actor.vitals.health > 35) {
      actor.state = 'defend_threat';
      actor.stateTimer = 7.5;
      actor.maxStateTimer = 7.5;
      actor.attackTimer = 0.5;
      actor.activityText = sim.ufo ? 'Fending off UFO scouts!' : 'Shooing away wild animal!';
      setThought(actor, stats.defense >= 16 ? '🛡️!' : '💢!', 2.4);
      return true;
    } else {
      // Timid / climber scrambles up nearest tree!
      const nearestTree = [...layout.trees].sort((a, b) => Math.abs(a.x - actor.x) - Math.abs(b.x - actor.x))[0];
      if (nearestTree) {
        actor.state = 'climb_walk';
        actor.treeId = nearestTree.id;
        actor.perchId = nearestTree.perches[0].id;
        actor.targetX = nearestTree.x;
        actor.targetY = nearestTree.baseY + 2;
        actor.stateTimer = 8;
        actor.maxStateTimer = 8;
        actor.activityText = 'Scrambling up a tree for safety!';
        setThought(actor, '😱🌳', 2.2);
        return true;
      }
    }
  }

  // ---------- PRIORITY 2: SURVIVAL NEEDS (Warmth, Thirst, Hunger) ----------
  if (actor.vitals.warmth < 38 || (sim.weather === 'blizzard' && actor.vitals.warmth < 60)) {
    const activeFire = sim.campfires[0];
    if (activeFire) {
      actor.state = 'warm_campfire';
      actor.targetX = activeFire.x + (Math.random() - 0.5) * 68;
      actor.targetY = activeFire.y + 12 + (Math.random() - 0.5) * 24;
      actor.stateTimer = 8.5;
      actor.maxStateTimer = 8.5;
      actor.activityText = 'Warming up by the Campfire';
      setThought(actor, '🔥', 2.4);
      return true;
    } else if (actor.bag.firewood > 0) {
      actor.bag.firewood -= 1;
      placeCampfireInWorld(sim, layout.campClearing.x + (Math.random() - 0.5) * 60, layout.campClearing.y, false, cb);
      return true;
    }
  }

  if (actor.vitals.thirst < 36 || (sim.weather === 'heatwave' && actor.vitals.thirst < 55)) {
    if (actor.bag.water > 0) {
      actor.bag.water -= 1;
      actor.vitals.thirst = Math.min(100, actor.vitals.thirst + 48);
      speak(actor, 'Refreshing! 💧', 1.9, 'happy');
      cb.onBurst(actor.x, actor.y - 20, '#38bdf8', '+WATER');
      return false;
    }
    actor.state = 'drink_pond';
    actor.targetX = layout.pond.x + (Math.random() > 0.5 ? -layout.pond.rx - 8 : layout.pond.rx + 8);
    actor.targetY = layout.pond.y + (Math.random() - 0.5) * 24;
    actor.stateTimer = 9;
    actor.maxStateTimer = 9;
    actor.activityText = 'Walking to Spring Pond for water';
    setThought(actor, '💧', 2.4);
    return true;
  }

  if (actor.vitals.hunger < 36) {
    if (actor.bag.food > 0) {
      actor.bag.food -= 1;
      actor.vitals.hunger = Math.min(100, actor.vitals.hunger + 46);
      actor.vitals.health = Math.min(100, actor.vitals.health + 12);
      speak(actor, 'Tasty ration! 🍖', 1.9, 'happy');
      cb.onBurst(actor.x, actor.y - 20, '#fbbf24', '+FOOD');
      return false;
    }
    const bush = layout.bushes[Math.floor(Math.random() * layout.bushes.length)];
    actor.state = 'forage_bush';
    actor.targetX = bush.x + (Math.random() - 0.5) * 24;
    actor.targetY = bush.y + 8;
    actor.stateTimer = 9.5;
    actor.maxStateTimer = 9.5;
    actor.activityText = 'Foraging wild berries in Woods';
    setThought(actor, '🫐', 2.4);
    return true;
  }

  // ---------- PRIORITY 3: AUTONOMOUS SHARING WITH FRIENDS ----------
  if (!isOnCooldown(actor, 'help_friend')) {
    const needy = actors.find((other) => {
      if (other.sprite.id === sp.id || Math.abs(other.x - actor.x) > 380) return false;
      if ((other.state === 'dazed' || other.vitals.health < 45) && actor.bag.medkit > 0) return true;
      if (other.vitals.hunger < 45 && actor.bag.food > 1) return true;
      if (other.vitals.thirst < 45 && actor.bag.water > 1) return true;
      return false;
    });
    if (needy) {
      actor.state = 'help_friend';
      actor.targetActorId = needy.sprite.id;
      actor.helpKind =
        (needy.state === 'dazed' || needy.vitals.health < 45) && actor.bag.medkit > 0
          ? 'medkit'
          : needy.vitals.hunger < 45 && actor.bag.food > 1
            ? 'food'
            : 'water';
      actor.stateTimer = 7.5;
      actor.maxStateTimer = 7.5;
      actor.activityText = `Sharing ${actor.helpKind} with ${needy.sprite.name}`;
      setThought(actor, '🤝', 2.4);
      setCooldown(actor, 'help_friend', 20);
      return true;
    }
  }

  // ---------- PRIORITY 4: WORK (CRYSTAL QUARRY) & SHOP (CORNER STORE) ----------
  const roll = Math.random();
  if ((actor.coins < 14 || roll < 0.16) && !isOnCooldown(actor, 'mine_ore')) {
    const ore = layout.oreNodes[Math.floor(Math.random() * layout.oreNodes.length)];
    actor.state = 'mine_ore';
    actor.targetX = ore.x + (Math.random() > 0.5 ? -26 : 26);
    actor.targetY = ore.y + 8;
    actor.mineTickTimer = 1.4;
    actor.stateTimer = 10.5;
    actor.maxStateTimer = 10.5;
    actor.activityText = 'Mining Sprite Coins at Quarry';
    setThought(actor, '⛏️', 2.4);
    setCooldown(actor, 'mine_ore', 22);
    return true;
  }

  if (actor.coins >= 12 && (actor.bag.food < 2 || actor.bag.water < 2 || actor.bag.medkit < 1) && !isOnCooldown(actor, 'shop_store')) {
    actor.state = 'shop_store';
    actor.targetX = layout.store.x + (Math.random() - 0.5) * 52;
    actor.targetY = layout.store.y + 34;
    actor.stateTimer = 9.5;
    actor.maxStateTimer = 9.5;
    actor.activityText = 'Shopping at Vibe Corner Store';
    setThought(actor, '🏪', 2.4);
    setCooldown(actor, 'shop_store', 26);
    return true;
  }

  // ---------- PRIORITY 5: ALL EMERGENT SOLO PLAY & VIGNETTES! ----------
  if (
    sim.hopscotch &&
    (hasTrait(sp, 'playful') || hasItem(sp, 'chalk')) &&
    !isOnCooldown(actor, 'hopscotch') &&
    sim.hopscotch.queueIds.length < 3 &&
    sim.hopscotch.activeHopperId !== sp.id &&
    Math.abs(actor.x - sim.hopscotch.x) < 420
  ) {
    sim.hopscotch.queueIds.push(sp.id);
    actor.state = 'hopscotch_queue';
    actor.stateTimer = 14;
    actor.maxStateTimer = 14;
    actor.activityText = 'Lining up for hopscotch';
    setThought(actor, '🖍️', 2.0);
    setCooldown(actor, 'hopscotch', 18);
    return true;
  }

  if ((hasTrait(sp, 'climber') || hasTrait(sp, 'playful')) && !isOnCooldown(actor, 'tree_climb') && roll < 0.34) {
    const occupied = new Set(actors.map((x) => x.perchId).filter(Boolean));
    const sortedTrees = [...layout.trees].sort((a, b) => Math.abs(a.x - actor.x) - Math.abs(b.x - actor.x));
    for (const tree of sortedTrees) {
      const freePerch = tree.perches.find((p) => !occupied.has(p.id));
      if (freePerch) {
        actor.state = 'climb_walk';
        actor.treeId = tree.id;
        actor.perchId = freePerch.id;
        actor.targetX = tree.x;
        actor.targetY = tree.baseY + 4;
        actor.stateTimer = 10;
        actor.maxStateTimer = 10;
        actor.activityText = 'Heading to climb a tree';
        setThought(actor, '🌳', 2.4);
        setCooldown(actor, 'tree_climb', 22);
        return true;
      }
    }
  }

  if (!sim.hopscotch && (hasItem(sp, 'chalk') || hasTrait(sp, 'playful')) && !isOnCooldown(actor, 'hopscotch') && roll < 0.46) {
    const grid = createHopscotchGrid(layout, sp.id);
    sim.hopscotch = grid;
    actor.state = 'hopscotch_draw';
    actor.targetX = grid.squares[0].x - 16;
    actor.targetY = grid.squares[0].y;
    actor.stateTimer = 9;
    actor.maxStateTimer = 9;
    actor.activityText = 'Drawing hopscotch in Vibe Town';
    setThought(actor, '🖍️', 2.4);
    setCooldown(actor, 'hopscotch', 26);
    cb.onTicker(`🖍️ ${sp.name} drew a numbered hopscotch grid on the Vibe Town sidewalk!`, '🖍️');
    return true;
  }

  if (canSmoke(sp) && !isOnCooldown(actor, 'smoke_break') && roll < 0.56) {
    const wallCandidates = [
      ...layout.walls.map((w) => ({ id: w.id, x: w.x, y: w.y })),
      ...layout.trees.slice(0, 2).map((t) => ({ id: t.id, x: t.x + 20, y: t.baseY + 4 })),
    ];
    const occupied = new Set(actors.map((x) => x.wallId).filter(Boolean));
    const freeSpot = wallCandidates.find((s) => !occupied.has(s.id));
    if (freeSpot) {
      actor.state = 'smoke_walk';
      actor.wallId = freeSpot.id;
      actor.targetX = freeSpot.x;
      actor.targetY = freeSpot.y;
      actor.stateTimer = 9.5;
      actor.maxStateTimer = 9.5;
      actor.activityText = 'Heading for a smoke break';
      setThought(actor, '💨', 2.2);
      setCooldown(actor, 'smoke_break', 26);
      return true;
    }
  }

  if ((hasItem(sp, 'skateboard') || hasTrait(sp, 'rebel')) && !isOnCooldown(actor, 'skate_ollie') && roll < 0.68) {
    actor.state = 'skate_ollie';
    actor.skateDir = actor.x < 1380 ? 1 : -1;
    actor.facing = actor.skateDir;
    actor.skateOllieDone = false;
    actor.targetX = Math.max(layout.pavement.xMin + 40, Math.min(layout.pavement.xMax - 40, actor.x));
    actor.targetY = layout.pavement.cy;
    actor.stateTimer = 5.4;
    actor.maxStateTimer = 5.4;
    actor.activityText = 'Shredding a skateboard ollie';
    setThought(actor, '🛹', 2.2);
    setCooldown(actor, 'skate_ollie', 22);
    return true;
  }

  if ((hasItem(sp, 'soccer_ball') || hasTrait(sp, 'sports_fan')) && !isOnCooldown(actor, 'keepy_uppies') && roll < 0.78) {
    actor.state = 'keepy_uppies';
    actor.juggleCount = 0;
    actor.juggleBallY = 24;
    actor.juggleBallVy = 120;
    actor.vx = 0;
    actor.vy = 0;
    actor.stateTimer = 5.2;
    actor.maxStateTimer = 5.2;
    actor.activityText = 'Practicing soccer keepy-uppies';
    setThought(actor, '⚽', 2.0);
    setCooldown(actor, 'keepy_uppies', 20);
    return true;
  }

  if (hasTrait(sp, 'chill') && !isOnCooldown(actor, 'tree_nap') && roll < 0.88) {
    const tree = layout.trees[Math.floor(Math.random() * layout.trees.length)];
    actor.state = 'tree_nap';
    actor.treeId = tree.id;
    actor.targetX = tree.shadeSpot.x;
    actor.targetY = tree.shadeSpot.y;
    actor.stateTimer = 8;
    actor.maxStateTimer = 8;
    actor.activityText = 'Napping in the tree shade';
    setThought(actor, '💤', 2.4);
    setCooldown(actor, 'tree_nap', 24);
    return true;
  }

  if ((hasItem(sp, 'snack') || sp.personality === 'foodie') && !isOnCooldown(actor, 'snack_munch') && roll < 0.96) {
    const bench = layout.benches[Math.floor(Math.random() * layout.benches.length)];
    actor.state = 'snack_munch';
    actor.targetX = bench.x;
    actor.targetY = bench.y + 8;
    actor.stateTimer = 7;
    actor.maxStateTimer = 7;
    actor.activityText = 'Munching a snack on a bench';
    setThought(actor, '🍪', 2.2);
    setCooldown(actor, 'snack_munch', 22);
    return true;
  }

  return false;
}

// =========================================================================
// MAIN 60FPS WORLD ENGINE STEPPER (WEATHER + WILDLIFE + UFO + SURVIVAL + PLAY!)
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

  // Gentle ~160-second Day -> Sunset -> Night -> Dawn cycle
  sim.timeOfDay = (sim.timeOfDay + dt / 160) % 1;

  for (const key of Object.keys(sim.treeShake)) {
    sim.treeShake[key] = Math.max(0, sim.treeShake[key] - dt);
  }

  // Update Campfires & snap cleanly to floor plane on resize/init!
  for (let i = sim.campfires.length - 1; i >= 0; i--) {
    const f = sim.campfires[i];
    if (f.y <= 0) f.y = layout.campClearing.y;
    else f.y = Math.max(layout.minY + 10, Math.min(layout.maxY - 10, f.y));
    f.life += dt;
    if (f.life >= f.maxLife && sim.campfires.length > 1) {
      sim.campfires.splice(i, 1);
    }
  }

  // ---------- DYNAMIC WEATHER DIRECTOR (VIBE PARK & STARSHIP ODYSSEY!) ----------
  const isShip = layout.biome === 'starship';
  sim.weatherTimer -= dt;
  if (sim.weatherTimer <= 0) {
    const prevWeather = sim.weather;
    if (prevWeather === 'blizzard') {
      cb.onMilestone?.('blizzard');
      cb.onTicker(
        isShip
          ? '⚡ Cryo Leak sealed! Crew survived the Hull Chill!'
          : '☀️ Blizzard cleared! Sprites survived the Cold Snap!',
        '☀️'
      );
    }
    const order: WeatherKind[] = isShip ? ['clear', 'blizzard', 'heatwave'] : ['clear', 'rain', 'blizzard', 'heatwave'];
    const pool = prevWeather === 'clear' ? (isShip ? (['blizzard', 'heatwave'] as WeatherKind[]) : (['rain', 'blizzard', 'heatwave'] as WeatherKind[])) : (['clear', 'clear', ...order] as WeatherKind[]);
    sim.weather = pool[Math.floor(Math.random() * pool.length)];
    sim.weatherTimer = sim.weather === 'clear' ? 46 + Math.random() * 18 : 26 + Math.random() * 14;
    if (sim.weather === 'rain') cb.onTicker('⛈️ Rainstorm rolled in — umbrellas & tree shelter!', '⛈️');
    else if (sim.weather === 'blizzard')
      cb.onTicker(
        isShip
          ? '❄️ Cryo Leak detected! Hull Chill freezing decks — huddle by the Plasma Core!'
          : '❄️ Cold Snap Blizzard! Warm gear & Campfires protect sprites!',
        '❄️'
      );
    else if (sim.weather === 'heatwave')
      cb.onTicker(
        isShip
          ? '☀️ Solar Flare sweeping the viewport! Crew cooling off at Hydroponics!'
          : '☀️ Heatwave hit the park — sprites heading to Spring Pond!',
        '☀️'
      );
  }

  // ---------- ATMOSPHERIC SKY EVENTS (AURORA / METEOR SHOWER / NEBULA SURGE) ----------
  sim.skyEventTimer -= dt;
  if (sim.skyEventTimer <= 0) {
    const skyPool: SkyEventKind[] = isShip
      ? ['nebula_surge', 'meteor_shower', 'none', 'aurora']
      : ['aurora', 'meteor_shower', 'none', 'nebula_surge'];
    const nextSky = skyPool[Math.floor(Math.random() * skyPool.length)];
    sim.skyEvent = nextSky;
    sim.skyEventTimer = nextSky === 'none' ? 35 : 54;
    if (nextSky === 'aurora') cb.onTicker('🌌 Aurora Borealis curtains shimmer across the Sanctuary sky!', '🌌');
    else if (nextSky === 'meteor_shower') cb.onTicker('☄️ Meteor Shower streaking overhead — make a wish!', '☄️');
    else if (nextSky === 'nebula_surge') cb.onTicker('✨ Nebula Surge illuminating the horizon with neon light!', '✨');
  }

  // ---------- UPDATE ORBITAL SUPPLY PODS, SCRAP MERCHANT & 3D FLOOR TOYS ----------
  for (let i = sim.supplyPods.length - 1; i >= 0; i--) {
    const pod = sim.supplyPods[i];
    if (!pod.landed) {
      pod.dropY = Math.max(0, pod.dropY - 125 * dt);
      if (pod.dropY <= 0) {
        pod.landed = true;
        cb.onBurst(pod.x, pod.y - 10, '#22d3ee', 'POD LANDED!');
      }
    } else {
      pod.life -= dt;
      if (pod.life <= 0) sim.supplyPods.splice(i, 1);
    }
  }

  if (sim.merchant) {
    sim.merchant.life += dt;
    if (sim.merchant.life >= sim.merchant.maxLife) {
      sim.merchant = null;
      cb.onTicker('🛒 The Wandering Scrap Merchant packed up and drifted onward.', '🛒');
    }
  }

  for (let i = sim.floorToys.length - 1; i >= 0; i--) {
    const toy = sim.floorToys[i];
    toy.life += dt;
    if (toy.hitFlash > 0) toy.hitFlash = Math.max(0, toy.hitFlash - dt * 5);
    if (toy.life >= toy.maxLife) sim.floorToys.splice(i, 1);
  }

  // ---------- UNSCRIPTED EVENT DIRECTOR (WILDLIFE, UFO, ORBITAL PODS & SCRAP MERCHANT!) ----------
  sim.eventDirectorTimer -= dt;
  if (sim.eventDirectorTimer <= 0 && !sim.wildAnimal && !sim.ufo && actors.length >= 3) {
    sim.eventDirectorTimer = 32 + Math.random() * 18;
    const roll = Math.random();
    if (roll < 0.32 && sim.supplyPods.length < 2) {
      spawnOrbitalSupplyPod(sim, layout, undefined, cb);
    } else if (roll < 0.54 && !sim.merchant) {
      const shopPool = GEAR_CATALOG.filter((g) => !g.bossDrop && (g.rarity === 'rare' || g.rarity === 'epic'));
      const pick = shopPool[Math.floor(Math.random() * shopPool.length)] ?? GEAR_CATALOG[0];
      sim.merchant = {
        id: `merch-${Date.now()}`,
        x: 1180 + Math.random() * 440,
        y: layout.minY + (layout.maxY - layout.minY) * 0.42,
        life: 0,
        maxLife: 65,
        dealGearId: pick.id,
        dealClaimed: false,
      };
      cb.onTicker(`🛒 Wandering Scrap Merchant arrived with ${pick.name} (-35% OFF)! Click their cart!`, '🛒');
      cb.onChirp(5, 'triangle', 0.14);
    } else if (roll < 0.8) {
      const types: ReadonlyArray<{ kind: WildAnimal['kind']; label: string }> = isShip
        ? [
            { kind: 'boar', label: 'Rogue Malfunctioning Bot' },
            { kind: 'raccoon', label: 'Vent Space Critter' },
            { kind: 'bear_cub', label: 'Cargo Security Mech' },
          ]
        : [
            { kind: 'boar', label: 'Grumpy Wild Boar' },
            { kind: 'raccoon', label: 'Scrappy Raccoon' },
            { kind: 'bear_cub', label: 'Grizzly Cub' },
          ];
      const pick = types[Math.floor(Math.random() * types.length)];
      sim.wildAnimal = {
        id: `animal-${Date.now()}`,
        kind: pick.kind,
        label: pick.label,
        x: 65,
        y: layout.minY + (layout.maxY - layout.minY) * 0.48,
        vx: 72,
        vy: 0,
        facing: 1,
        hp: 4,
        maxHp: 4,
        life: 0,
        maxLife: 28,
        fleeing: false,
        hitFlash: 0,
        attackCooldown: 1.5,
      };
      cb.onTicker(
        isShip
          ? `🤖 Alert! A ${pick.label} broke loose on the Observation Deck! Click to repel!`
          : `🐾 A ${pick.label} wandered out of Deep Woods! Click or gear up to shoo it!`,
        isShip ? '🤖' : '🐾'
      );
      cb.onChirp(1, 'sawtooth', 0.16);
    } else {
      const targetX = layout.turf.cx + (Math.random() - 0.5) * 180;
      sim.ufo = {
        id: `ufo-${Date.now()}`,
        x: WORLD_WIDTH - 40,
        y: Math.max(76, layout.horizonY * 0.34),
        targetX,
        beamActive: false,
        scouts: [],
        hp: 5,
        maxHp: 5,
        life: 0,
        maxLife: 30,
        fleeing: false,
        hitFlash: 0,
      };
      cb.onTicker(
        isShip
          ? '🛸 Space Pirate Drone breached the Holodeck! Click it for a Rare/Holo-Gold Crate!'
          : '🛸 UFO spotted over Turf Field! Click it or send geared sprites for a Rare/Holo-Gold Box!',
        '🛸'
      );
      cb.onChirp(5, 'sine', 0.25);
    }
  }

  // Update Wild Animal
  if (sim.wildAnimal) {
    const a = sim.wildAnimal;
    a.life += dt;
    if (a.hitFlash > 0) a.hitFlash -= dt;
    if (a.attackCooldown > 0) a.attackCooldown -= dt;
    if (a.life >= a.maxLife) a.fleeing = true;

    if (a.fleeing) {
      a.vx = -165;
      a.facing = -1;
      // ---------- GEAR-REACTIVE BEHAVIORS & INTERACTIVE 3D FLOOR TOY REACTIONS ----------
    const gearLoadout = cb.getLoadout?.(a.sprite.id);
    if (gearLoadout && a.state === 'wander') {
      if (gearLoadout.back === 'pixel_jetpack' && a.hopHeight === 0 && !isOnCooldown(a, 'jetpack_boost') && Math.random() < dt * 0.25) {
        a.hopVel = 285;
        a.vx = a.facing * 140;
        setThought(a, '🚀✨', 2.0);
        setCooldown(a, 'jetpack_boost', 12);
        cb.onBurst(a.x, a.y - 12, '#38bdf8', 'BOOST!');
      } else if (gearLoadout.back === 'boombox_pack' && !isOnCooldown(a, 'gear_dance') && Math.random() < dt * 0.16) {
        a.hopVel = 155;
        setThought(a, '🎵💃', 2.4);
        setCooldown(a, 'gear_dance', 18);
        speak(a, 'Drop the neon beat!! 🎵', 2.2, 'happy');
        cb.onBurst(a.x, a.y - 24, '#f472b6', '♪ GROOVE ♪');
        const buddy = actors.find((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 160);
        if (buddy) {
          buddy.hopVel = 150;
          setThought(buddy, '🎶', 2.2);
          cb.onMilestone?.('synergy');
        }
      } else if (
        (gearLoadout.wrist === 'ray_wrist_blaster' || gearLoadout.wrist === 'siege_plasma_cannon' || gearLoadout.wrist === 'arcane_rune_gauntlet') &&
        !isOnCooldown(a, 'gear_drill') &&
        Math.random() < dt * 0.18
      ) {
        setThought(a, '⚡🎯', 2.0);
        setCooldown(a, 'gear_drill', 14);
        cb.onBurst(a.x + a.facing * 32, a.y - 28, '#22d3ee', 'ZAP! ⚡');
        cb.onChirp(5, 'triangle', 0.08);
      }
    }

    for (const toy of sim.floorToys) {
      const dToy = Math.hypot(a.x - toy.x, a.y - toy.y);
      if (toy.kind === 'bounce_pad' && dToy < 34 && a.hopHeight <= 2) {
        a.hopVel = 345;
        toy.hitFlash = 1;
        toy.hits += 1;
        speak(a, 'BOING!! 🚀', 1.6, 'happy');
        cb.onBurst(toy.x, toy.y - 10, '#34d399', 'BOING!');
        cb.onChirp(5, 'sine', 0.1);
      } else if (toy.kind === 'target_dummy' && dToy < 220 && a.state === 'wander') {
        if (dToy > 48) {
          moveToward(a, toy.x + (a.x < toy.x ? -40 : 40), toy.y, 110 * speedBoost, 12);
        } else if (!isOnCooldown(a, 'hit_dummy')) {
          setCooldown(a, 'hit_dummy', 1.35);
          a.facing = toy.x >= a.x ? 1 : -1;
          a.hopVel = 115;
          toy.hitFlash = 1;
          toy.hits += 1;
          const dmg = 18 + stats.defense;
          cb.onBurst(toy.x, toy.y - 28, '#22d3ee', `${dmg}!`);
          cb.onChirp(4, 'triangle', 0.06);
        }
      } else if (toy.kind === 'neon_boombox' && dToy < 190 && a.state === 'wander') {
        if (dToy > 55) moveToward(a, toy.x + (a.x < toy.x ? -46 : 46), toy.y + 6, 86, 14);
        else if (a.hopHeight <= 1 && Math.random() < dt * 2.6) {
          a.hopVel = 135;
          setThought(a, '🎶', 1.6);
        }
      }
    }

    a.x += a.vx * dt;
      if (a.x < -50) sim.wildAnimal = null;
    } else {
      const target = actors
        .filter((s) => s.state !== 'tree_perch' && s.state !== 'dazed')
        .sort((p1, p2) => Math.hypot(p1.x - a.x, p1.y - a.y) - Math.hypot(p2.x - a.x, p2.y - a.y))[0];
      if (target) {
        const dx = target.x - a.x;
        const dy = target.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        a.vx = (dx / d) * 68;
        a.vy = (dy / d) * 68;
        a.facing = a.vx >= 0 ? 1 : -1;
        // ---------- GEAR-REACTIVE BEHAVIORS & INTERACTIVE 3D FLOOR TOY REACTIONS ----------
    const gearLoadout = cb.getLoadout?.(a.sprite.id);
    if (gearLoadout && a.state === 'wander') {
      if (gearLoadout.back === 'pixel_jetpack' && a.hopHeight === 0 && !isOnCooldown(a, 'jetpack_boost') && Math.random() < dt * 0.25) {
        a.hopVel = 285;
        a.vx = a.facing * 140;
        setThought(a, '🚀✨', 2.0);
        setCooldown(a, 'jetpack_boost', 12);
        cb.onBurst(a.x, a.y - 12, '#38bdf8', 'BOOST!');
      } else if (gearLoadout.back === 'boombox_pack' && !isOnCooldown(a, 'gear_dance') && Math.random() < dt * 0.16) {
        a.hopVel = 155;
        setThought(a, '🎵💃', 2.4);
        setCooldown(a, 'gear_dance', 18);
        speak(a, 'Drop the neon beat!! 🎵', 2.2, 'happy');
        cb.onBurst(a.x, a.y - 24, '#f472b6', '♪ GROOVE ♪');
        const buddy = actors.find((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 160);
        if (buddy) {
          buddy.hopVel = 150;
          setThought(buddy, '🎶', 2.2);
          cb.onMilestone?.('synergy');
        }
      } else if (
        (gearLoadout.wrist === 'ray_wrist_blaster' || gearLoadout.wrist === 'siege_plasma_cannon' || gearLoadout.wrist === 'arcane_rune_gauntlet') &&
        !isOnCooldown(a, 'gear_drill') &&
        Math.random() < dt * 0.18
      ) {
        setThought(a, '⚡🎯', 2.0);
        setCooldown(a, 'gear_drill', 14);
        cb.onBurst(a.x + a.facing * 32, a.y - 28, '#22d3ee', 'ZAP! ⚡');
        cb.onChirp(5, 'triangle', 0.08);
      }
    }

    for (const toy of sim.floorToys) {
      const dToy = Math.hypot(a.x - toy.x, a.y - toy.y);
      if (toy.kind === 'bounce_pad' && dToy < 34 && a.hopHeight <= 2) {
        a.hopVel = 345;
        toy.hitFlash = 1;
        toy.hits += 1;
        speak(a, 'BOING!! 🚀', 1.6, 'happy');
        cb.onBurst(toy.x, toy.y - 10, '#34d399', 'BOING!');
        cb.onChirp(5, 'sine', 0.1);
      } else if (toy.kind === 'target_dummy' && dToy < 220 && a.state === 'wander') {
        if (dToy > 48) {
          moveToward(a, toy.x + (a.x < toy.x ? -40 : 40), toy.y, 110 * speedBoost, 12);
        } else if (!isOnCooldown(a, 'hit_dummy')) {
          setCooldown(a, 'hit_dummy', 1.35);
          a.facing = toy.x >= a.x ? 1 : -1;
          a.hopVel = 115;
          toy.hitFlash = 1;
          toy.hits += 1;
          const dmg = 18 + stats.defense;
          cb.onBurst(toy.x, toy.y - 28, '#22d3ee', `${dmg}!`);
          cb.onChirp(4, 'triangle', 0.06);
        }
      } else if (toy.kind === 'neon_boombox' && dToy < 190 && a.state === 'wander') {
        if (dToy > 55) moveToward(a, toy.x + (a.x < toy.x ? -46 : 46), toy.y + 6, 86, 14);
        else if (a.hopHeight <= 1 && Math.random() < dt * 2.6) {
          a.hopVel = 135;
          setThought(a, '🎶', 1.6);
        }
      }
    }

    a.x += a.vx * dt;
        a.y = Math.max(layout.minY, Math.min(layout.maxY, a.y + a.vy * dt));
        if (d < 30 && a.attackCooldown <= 0) {
          a.attackCooldown = 2.6;
          const stats = computeSpriteGearStats(cb.getLoadout?.(target.sprite.id));
          const dmg = Math.max(5, 22 - Math.floor(stats.defense * 0.4));
          target.vitals.health = Math.max(0, target.vitals.health - dmg);
          target.hopVel = 150;
          speak(target, stats.defense >= 18 ? 'Armor blocked it!' : 'Oof! Hey!', 1.5, 'surprised');
          cb.onBurst(target.x, target.y - 20, '#fb7185', `-${dmg}`);
          if (target.vitals.health <= 0) {
            target.state = 'dazed';
            target.dazedTimer = 6.5;
            target.activityText = 'Dazed — recovering soon!';
            setThought(target, '💫', 3.0);
          }
        }
      }
    }
  }

  // Update UFO & Alien Scouts
  if (sim.ufo) {
    const u = sim.ufo;
    u.life += dt;
    if (u.hitFlash > 0) u.hitFlash -= dt;
    if (u.life >= u.maxLife) u.fleeing = true;

    if (u.fleeing) {
      u.x += 220 * dt;
      u.y -= 65 * dt;
      u.beamActive = false;
      if (u.x > WORLD_WIDTH + 90 || u.y < -60) sim.ufo = null;
    } else {
      const dx = u.targetX - u.x;
      if (Math.abs(dx) > 12) {
        u.x += Math.sign(dx) * 140 * dt;
      } else {
        u.beamActive = true;
        if (u.scouts.length === 0 && u.life < 16) {
          u.scouts.push(
            { id: 'scout-1', x: u.x - 24, y: layout.turf.cy, vx: -40, vy: 0, hp: 2, maxHp: 2, hitFlash: 0 },
            { id: 'scout-2', x: u.x + 24, y: layout.turf.cy + 16, vx: 40, vy: 0, hp: 2, maxHp: 2, hitFlash: 0 }
          );
        }
      }
      for (const sc of u.scouts) {
        if (sc.hitFlash > 0) sc.hitFlash -= dt;
        sc.x += Math.sin(elapsed * 3 + sc.y) * 38 * dt;
      }
    }
  }

  // Smoke puffs & falling leaves
  for (let i = sim.smokePuffs.length - 1; i >= 0; i--) {
    const p = sim.smokePuffs[i];
    p.life += dt;
    if (p.life >= p.maxLife) { sim.smokePuffs.splice(i, 1); continue; }
    p.x += (p.vx + Math.sin(elapsed * 3 + i) * 7) * dt;
    p.y += p.vy * dt;
    p.r += dt * 2.8;
  }
  for (let i = sim.fallingLeaves.length - 1; i >= 0; i--) {
    const lf = sim.fallingLeaves[i];
    lf.life += dt;
    if (lf.life >= lf.maxLife) { sim.fallingLeaves.splice(i, 1); continue; }
    lf.x += (lf.vx + Math.sin(elapsed * 5 + i) * 24) * dt;
    lf.y += lf.vy * dt;
    lf.rot += dt * 3.4;
  }

  // Hopscotch Grid
  if (sim.hopscotch) {
    sim.hopscotch.life += dt;
    sim.hopscotch.queueIds = sim.hopscotch.queueIds.filter((id) => actorMap.get(id)?.state === 'hopscotch_queue');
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
        }
      }
    }
    if (sim.hopscotch.life >= sim.hopscotch.maxLife && !sim.hopscotch.activeHopperId) sim.hopscotch = null;
  }

  // ---------- UPDATE PAIR & GROUP EVENTS ----------
  for (let eIdx = sim.events.length - 1; eIdx >= 0; eIdx--) {
    const ev = sim.events[eIdx];
    ev.elapsed += dt;

    if (ev.kind === 'tv_console') {
      const a = actorMap.get(ev.tvActorId);
      const b = actorMap.get(ev.consoleActorId);
      if (!a || !b || a.eventId !== ev.id || b.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (a && a.eventId === ev.id) resetActorToWander(a, layout);
        if (b && b.eventId === ev.id) resetActorToWander(b, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      const seatAx = ev.x - 26, seatBx = ev.x + 26, seatY = ev.y + 18;
      if (ev.phase === 'approach') {
        const okA = moveToward(a, seatAx, seatY, 105, 10);
        const okB = moveToward(b, seatBx, seatY, 105, 10);
        if ((okA && okB) || ev.elapsed > 5.0) {
          ev.phase = 'playing';
          a.x = seatAx; a.y = seatY; b.x = seatBx; b.y = seatY;
          a.facing = 1; b.facing = -1; a.vx = 0; a.vy = 0; b.vx = 0; b.vy = 0;
          speak(a, 'Player 1 ready!', 2.0, 'happy');
          speak(b, 'Let’s play!!', 2.0, 'happy');
          cb.onBurst(ev.x, ev.y - 6, '#38bdf8', 'PLUGGED IN!');
        }
      } else if (ev.phase === 'playing') {
        a.vx = 0; a.vy = 0; b.vx = 0; b.vy = 0; a.facing = 1; b.facing = -1;
        ev.screenHue = (ev.screenHue + dt * 110) % 360;
        if (ev.elapsed >= ev.duration - 2.4) {
          ev.phase = 'finale';
          const winner = ev.winnerId === a.sprite.id ? a : b;
          const loser = winner === a ? b : a;
          if (ev.outcome === 'win') {
            winner.hopVel = 220;
            speak(winner, 'GG!! I WON!', 2.2, 'happy');
            speak(loser, 'Nice combo!', 2.2, 'happy');
            cb.onBurst(winner.x, winner.y - 30, '#fbbf24', 'GG!', true);
          } else if (ev.outcome === 'rage') {
            loser.hopVel = 230;
            speak(winner, 'EZ WIN lol', 2.2, 'happy');
            speak(loser, 'NO WAY!! REMATCH!', 2.2, 'surprised');
          } else {
            a.hopVel = 190; b.hopVel = 190;
            speak(a, 'Co-op cleared!', 2.2, 'happy');
            speak(b, 'High five!!', 2.2, 'happy');
            cb.onBurst(ev.x, ev.y - 20, '#34d399', 'HIGH FIVE!', true);
          }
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
      if (moveToward(host, ev.x - 32, ev.y + 4, 86, 10)) {
        host.facing = 1;
        if (host.hopHeight === 0 && Math.random() < dt * 2.5) host.hopVel = 115;
      }
      dancers.forEach((d, idx) => {
        const ang = (idx / Math.max(1, dancers.length)) * Math.PI - Math.PI * 0.25;
        if (moveToward(d, ev.x + 36 + Math.cos(ang) * 26, ev.y + Math.sin(ang) * 18, 90, 12)) {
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
      const arrived = moveToward(prankster, tree.x + 18, tree.baseY + 8, 96, 12);
      if (ev.phase === 'approach' && arrived) {
        ev.phase = 'action';
        prankster.facing = -1;
        if (ev.mode === 'shake') {
          sim.treeShake[tree.id] = 2.6;
          speak(prankster, 'Timberrr!!', 2.2, 'happy');
          speak(climber, 'WHOA!! Hey!!', 2.4, 'surprised');
          for (let k = 0; k < 12; k++) {
            sim.fallingLeaves.push({
              x: tree.x + (Math.random() - 0.5) * tree.canopyR * 1.5,
              y: tree.trunkTopY + (Math.random() - 0.5) * 34,
              vx: (Math.random() - 0.5) * 30,
              vy: 26 + Math.random() * 24,
              rot: Math.random() * Math.PI * 2,
              color: k % 2 === 0 ? '#4ade80' : '#fbbf24',
              life: 0,
              maxLife: 2.3,
            });
          }
        } else {
          speak(prankster, 'Nice view?', 2.2, 'happy');
          speak(climber, 'Best seat in town!', 2.2, 'happy');
        }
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
        if ((moveToward(a, ev.x - 30, ev.y, 88, 8) && moveToward(b, ev.x + 30, ev.y, 88, 8)) || ev.elapsed > 2.4) {
          ev.phase = 'countdown';
          a.facing = 1; b.facing = -1; a.vx = 0; a.vy = 0; b.vx = 0; b.vy = 0;
          speak(a, '1... 2... 3!', 1.8, 'happy');
          speak(b, 'Shoot!!', 1.8, 'happy');
        }
      } else if (ev.phase === 'countdown' && ev.elapsed >= 4.2) {
        ev.phase = 'reveal';
        const iconMap = { rock: '✊', paper: '✋', scissors: '✌️' };
        setThought(a, iconMap[ev.moveA], 3.0);
        setThought(b, iconMap[ev.moveB], 3.0);
        if (!ev.announced) {
          ev.announced = true;
          if (ev.winnerId === 'tie') {
            speak(a, 'TIE!!', 2.0, 'surprised');
            speak(b, 'Again!!', 2.0, 'surprised');
          } else {
            const win = ev.winnerId === a.sprite.id ? a : b;
            const lose = win === a ? b : a;
            win.hopVel = 210;
            speak(win, 'YES!! 🏆', 2.2, 'happy');
            speak(lose, 'Rematch!', 2.2, 'surprised');
          }
        }
      }
    } else if (ev.kind === 'pickup_sport') {
      const teamA = ev.teamAIds.map((id) => actorMap.get(id)).filter((x): x is SimActor => Boolean(x && x.eventId === ev.id));
      const teamB = ev.teamBIds.map((id) => actorMap.get(id)).filter((x): x is SimActor => Boolean(x && x.eventId === ev.id));
      const allPlayers = [...teamA, ...teamB];
      if (teamA.length === 0 || teamB.length === 0 || ev.elapsed >= ev.duration) {
        for (const p of allPlayers) resetActorToWander(p, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      if (ev.goalBannerTimer > 0) ev.goalBannerTimer -= dt;
      if (ev.passCooldown > 0) ev.passCooldown -= dt;
      if (ev.celebrateTimer > 0) {
        ev.celebrateTimer -= dt;
        for (const p of allPlayers) {
          p.vx *= 0.85; p.vy *= 0.85;
          if (p.hopHeight === 0 && Math.random() < dt * 3.5) p.hopVel = 170;
        }
        continue;
      }
      if (ev.holderId) {
        const holder = actorMap.get(ev.holderId);
        if (!holder || holder.eventId !== ev.id) ev.holderId = null;
        else { ev.ballX = holder.x + holder.facing * 14; ev.ballY = holder.y - 4; ev.ballZ = 8; }
      } else {
        ev.ballX += ev.ballVx * dt; ev.ballY += ev.ballVy * dt;
        ev.ballVx *= Math.pow(0.45, dt); ev.ballVy *= Math.pow(0.45, dt);
        ev.ballZ += ev.ballVz * dt; ev.ballVz -= 460 * dt;
        if (ev.ballZ < 0) { ev.ballZ = 0; ev.ballVz = Math.abs(ev.ballVz) > 35 ? -ev.ballVz * 0.55 : 0; }
        if (ev.ballY < ev.cy - ev.halfH) { ev.ballY = ev.cy - ev.halfH; ev.ballVy = Math.abs(ev.ballVy) * 0.7; }
        else if (ev.ballY > ev.cy + ev.halfH) { ev.ballY = ev.cy + ev.halfH; ev.ballVy = -Math.abs(ev.ballVy) * 0.7; }
      }
      const leftGoalX = ev.cx - ev.halfW, rightGoalX = ev.cx + ev.halfW;
      if (ev.ballX <= leftGoalX + 8 || ev.ballX >= rightGoalX - 8) {
        const scoredByA = ev.ballX >= rightGoalX - 8;
        if (scoredByA) ev.scoreA += 1; else ev.scoreB += 1;
        const label = ev.sport === 'soccer' ? 'GOAL!!' : 'TOUCHDOWN!!';
        ev.goalBanner = `${scoredByA ? 'CYAN' : 'PINK'} ${label}`;
        ev.goalBannerTimer = 2.6; ev.celebrateTimer = 1.9; ev.holderId = null;
        ev.ballX = ev.cx; ev.ballY = ev.cy; ev.ballVx = (scoredByA ? -1 : 1) * 40; ev.ballVy = 0; ev.ballZ = 34; ev.ballVz = 120;
        cb.onBurst(scoredByA ? rightGoalX : leftGoalX, ev.cy - 18, scoredByA ? '#22d3ee' : '#f472b6', label, true);
        cb.onChirp(5, 'triangle');
        continue;
      }
      const closestA = [...teamA].sort((p1, p2) => Math.hypot(p1.x - ev.ballX, p1.y - ev.ballY) - Math.hypot(p2.x - ev.ballX, p2.y - ev.ballY))[0];
      const closestB = [...teamB].sort((p1, p2) => Math.hypot(p1.x - ev.ballX, p1.y - ev.ballY) - Math.hypot(p2.x - ev.ballX, p2.y - ev.ballY))[0];
      for (const p of allPlayers) {
        const isTeamA = p.team === 'A';
        const attackX = isTeamA ? rightGoalX : leftGoalX;
        const teammates = isTeamA ? teamA : teamB;
        const isChaser = p === closestA || p === closestB;
        if (isChaser) {
          moveToward(p, ev.ballX, ev.ballY, 128, 8);
          if (Math.hypot(p.x - ev.ballX, p.y - ev.ballY) < 24 && ev.ballZ < 30 && ev.passCooldown <= 0) {
            const dx = attackX - ev.ballX;
            const dy = ev.cy + (Math.random() - 0.5) * 46 - ev.ballY;
            const d = Math.hypot(dx, dy) || 1;
            ev.ballVx = (dx / d) * 240; ev.ballVy = (dy / d) * 240; ev.ballVz = 105;
            ev.passCooldown = 0.65; p.hopVel = 110;
            cb.onChirp(5, 'triangle', 0.06);
          }
        } else {
          const idx = teammates.indexOf(p);
          moveToward(p, ev.cx + (isTeamA ? -1 : 1) * (ev.halfW * 0.42), ev.cy + (idx % 2 === 0 ? -1 : 1) * (ev.halfH * 0.54), 105, 12);
        }
      }
    } else if (ev.kind === 'campfire_story') {
      const host = actorMap.get(ev.hostId);
      const listeners = ev.listenerIds.map((id) => actorMap.get(id)).filter((x): x is SimActor => Boolean(x && x.eventId === ev.id));
      if (!host || host.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (host && host.eventId === ev.id) resetActorToWander(host, layout);
        for (const l of listeners) resetActorToWander(l, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      moveToward(host, ev.x - 42, ev.y + 8, 86, 12);
      host.facing = 1;
      listeners.forEach((l, idx) => {
        const ang = (idx / Math.max(1, listeners.length)) * Math.PI * 0.9 - 0.3;
        moveToward(l, ev.x + 34 + Math.cos(ang) * 26, ev.y + 8 + Math.sin(ang) * 14, 86, 12);
        l.facing = -1;
        l.vitals.warmth = Math.min(100, l.vitals.warmth + 10 * dt);
      });
    } else if (ev.kind === 'sparring_circle') {
      const a = actorMap.get(ev.fighterAId);
      const b = actorMap.get(ev.fighterBId);
      if (!a || !b || a.eventId !== ev.id || b.eventId !== ev.id || ev.elapsed >= ev.duration) {
        if (a && a.eventId === ev.id) resetActorToWander(a, layout);
        if (b && b.eventId === ev.id) resetActorToWander(b, layout);
        sim.events.splice(eIdx, 1);
        continue;
      }
      const okA = moveToward(a, ev.x - 30, ev.y, 108, 10);
      const okB = moveToward(b, ev.x + 30, ev.y, 108, 10);
      a.facing = 1;
      b.facing = -1;
      if (okA && okB) {
        ev.clashTimer -= dt;
        if (ev.clashTimer <= 0) {
          ev.clashTimer = 1.6;
          a.hopVel = 155;
          b.hopVel = 155;
          cb.onBurst(ev.x, ev.y - 26, '#22d3ee', 'CLASH! ⚡');
          cb.onChirp(4, 'triangle', 0.08);
        }
      }
    }
  }

  // Interaction Matcher
  if (!externalToyActive) {
    sim.matcherTimer -= dt;
    if (sim.matcherTimer <= 0) {
      sim.matcherTimer = 1.8 + Math.random() * 1.4;
      const offset = Math.floor(Math.random() * INTERACTION_REGISTRY.length);
      for (let i = 0; i < INTERACTION_REGISTRY.length; i++) {
        if (INTERACTION_REGISTRY[(offset + i) % INTERACTION_REGISTRY.length].tryStart(actors, layout, sim, cb)) break;
      }
    }
  }

  // ---------- UPDATE EVERY SPRITE (VITALS + GEAR PERKS + STATE MACHINE) ----------
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    const stats = computeSpriteGearStats(cb.getLoadout?.(a.sprite.id));
    const speedBoost = 1 + stats.speedPct / 100;

    for (const key of Object.keys(a.cooldowns)) {
      if (a.cooldowns[key] > 0) a.cooldowns[key] = Math.max(0, a.cooldowns[key] - dt);
    }

    // Gentle real-time Vitals drain & Campfire warmth aura!
    const nearFire = sim.campfires.some((f) => Math.hypot(f.x - a.x, f.y - a.y) < 135);
    const warmthResist = Math.max(0.22, 1 - stats.warmth / 115);
    const hungerDrain = 0.28 * dt;
    const thirstDrain = (sim.weather === 'heatwave' ? 0.85 : 0.34) * dt;
    const warmthDelta = nearFire
      ? 14 * dt
      : sim.weather === 'blizzard'
        ? -2.1 * warmthResist * dt
        : sim.weather === 'rain'
          ? -0.55 * warmthResist * dt
          : 0.45 * dt;

    a.vitals.hunger = Math.max(0, Math.min(100, a.vitals.hunger - hungerDrain));
    a.vitals.thirst = Math.max(0, Math.min(100, a.vitals.thirst - thirstDrain));
    a.vitals.warmth = Math.max(0, Math.min(100, a.vitals.warmth + warmthDelta));
    if (a.vitals.hunger > 40 && a.vitals.thirst > 40 && a.vitals.warmth > 35 && a.state !== 'dazed') {
      a.vitals.health = Math.min(100, a.vitals.health + 0.9 * dt);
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

    a.blinkTimer -= dt;
    if (a.blinkTimer <= 0) { a.blinkDuration = 0.14; a.blinkTimer = 2.4 + Math.random() * 3.4; }
    if (a.blinkDuration > 0) a.blinkDuration -= dt;

    if (a.pendingReply) {
      a.pendingReplyDelay -= dt;
      if (a.pendingReplyDelay <= 0) {
        const line = a.pendingReply;
        a.pendingReply = null;
        speak(a, line, 2.4, a.faceMood);
        a.hopVel = Math.max(a.hopVel, 105);
      }
    }

    if (dragActorId === a.sprite.id) continue;

    if (a.state !== 'climb_up' && a.state !== 'tree_perch' && (a.hopHeight > 0 || a.hopVel > 0)) {
      a.hopHeight += a.hopVel * dt;
      a.hopVel -= (layout.biome === 'space' ? 280 : 580) * dt;
      if (a.hopHeight <= 0) { a.hopHeight = 0; a.hopVel = 0; }
    }

    if (externalToyActive) continue;

    // Non-punishing Dazed recovery!
    if (a.state === 'dazed') {
      a.vx = 0; a.vy = 0;
      a.dazedTimer -= dt;
      a.faceMood = 'sleepy';
      if (a.dazedTimer <= 0) {
        a.vitals.health = 65;
        speak(a, 'Back on my feet!', 1.8, 'happy');
        resetActorToWander(a, layout);
      }
      continue;
    }

    if (a.state === 'event') {
      if (!a.eventId || !sim.events.some((e) => e.id === a.eventId) || a.stateTimer <= 0) {
        resetActorToWander(a, layout);
      } else {
        a.x = Math.max(38, Math.min(layout.w - 38, a.x + a.vx * dt));
        a.y = Math.max(layout.minY, Math.min(layout.maxY, a.y + a.vy * dt));
      }
      continue;
    }

    // --- SURVIVAL, WORK, SHOPPING & SOLO PLAY STATE HANDLERS ---
    if (a.state === 'mine_ore') {
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 92 * speedBoost, 12)) {
        a.mineTickTimer -= dt;
        if (a.mineTickTimer <= 0) {
          a.mineTickTimer = 1.65;
          const lo = cb.getLoadout?.(a.sprite.id);
          const hasLamp = lo?.head === 'miners_headlamp';
          const coinGain = Math.max(5, Math.round(5 * (1 + stats.miningPct / 100) * (hasLamp ? 1.5 : 1)));
          a.coins += coinGain;
          a.hopVel = 95;
          setThought(a, hasLamp ? `🔦💎 +${coinGain}🪙` : `⛏️ +${coinGain}🪙`, 1.4);
          cb.onBurst(a.x + a.facing * 18, a.y - 22, hasLamp ? '#fbbf24' : '#38bdf8', hasLamp ? `VEIN +${coinGain}🪙` : `+${coinGain}🪙`);
          cb.onChirp(4, 'triangle', 0.08);
          cb.onMilestone?.('mine');
          if (a.coins >= 22) {
            speak(a, `Mined ${a.coins}🪙!`, 1.8, 'happy');
            resetActorToWander(a, layout);
          }
        }
      }
    } else if (a.state === 'shop_store') {
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 94 * speedBoost, 14)) {
        let bought: string[] = [];
        if (a.coins >= 6 && a.bag.food < 3) { a.coins -= 6; a.bag.food += 2; bought.push('Snacks'); }
        if (a.coins >= 5 && a.bag.water < 3) { a.coins -= 5; a.bag.water += 2; bought.push('Water'); }
        if (a.coins >= 8 && a.bag.medkit < 2) { a.coins -= 8; a.bag.medkit += 1; bought.push('Medkit'); }
        if (a.coins >= 6 && a.bag.firewood < 2) { a.coins -= 6; a.bag.firewood += 1; bought.push('Firewood'); }
        if (bought.length > 0) {
          speak(a, isShip ? `Replicated ${bought[0]}! 🍱` : `Bought ${bought[0]}! 🏪`, 2.0, 'happy');
          cb.onBurst(a.x, a.y - 24, '#f472b6', isShip ? 'REPLICATED!' : '🏪 BOUGHT!');
          cb.onTicker(
            isShip
              ? `🍱 ${a.sprite.name} stocked ${bought.join(' & ')} at the Neon Canteen!`
              : `🏪 ${a.sprite.name} bought ${bought.join(' & ')} at the Corner Store!`,
            isShip ? '🍱' : '🏪'
          );
          cb.onChirp(5);
        }
        resetActorToWander(a, layout);
      }
    } else if (a.state === 'drink_pond') {
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 96 * speedBoost, 16)) {
        a.vitals.thirst = 100;
        speak(a, 'Ahh, cool water! 💧', 1.9, 'happy');
        cb.onBurst(a.x, a.y - 18, '#38bdf8', '+THIRST');
        cb.onChirp(4);
        resetActorToWander(a, layout);
      }
    } else if (a.state === 'forage_bush') {
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 92 * speedBoost, 16)) {
        a.vitals.hunger = Math.min(100, a.vitals.hunger + 48);
        a.bag.food += 1;
        speak(a, 'Wild berries! 🫐', 1.9, 'happy');
        cb.onBurst(a.x, a.y - 18, '#a855f7', '+BERRIES');
        cb.onChirp(3);
        resetActorToWander(a, layout);
      }
    } else if (a.state === 'warm_campfire') {
      if (a.stateTimer <= 0 || a.vitals.warmth > 92) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 96 * speedBoost, 18)) {
        a.vx = 0; a.vy = 0;
        if (a.emoteTimer <= 0 && Math.random() < dt * 0.4) speak(a, 'So toasty! 🔥', 2.0, 'happy');
      }
    } else if (a.state === 'defend_threat') {
      const targetPos =
        sim.wildAnimal && !sim.wildAnimal.fleeing
          ? { x: sim.wildAnimal.x, y: sim.wildAnimal.y }
          : sim.ufo && !sim.ufo.fleeing
            ? sim.ufo.scouts[0]
              ? { x: sim.ufo.scouts[0].x, y: sim.ufo.scouts[0].y }
              : { x: sim.ufo.x, y: layout.turf.cy }
            : null;
      if (!targetPos || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      const arrived = moveToward(a, targetPos.x, targetPos.y, 128 * speedBoost, 34);
      if (arrived) {
        a.attackTimer -= dt;
        if (a.attackTimer <= 0) {
          a.attackTimer = 1.25;
          a.hopVel = 140;
          const dmg = stats.defense >= 30 ? 2 : 1;
          speak(a, stats.defense >= 25 ? 'Take THAT! ⚡' : 'Shoo!!', 1.4, 'happy');
          hitWorldThreat(sim, targetPos.x, targetPos.y, dmg, cb);
        }
      }
    } else if (a.state === 'help_friend') {
      const friend = a.targetActorId ? actorMap.get(a.targetActorId) : null;
      if (!friend || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, friend.x - 28, friend.y, 108 * speedBoost, 18)) {
        if (a.helpKind === 'medkit' && a.bag.medkit > 0) {
          a.bag.medkit -= 1;
          friend.vitals.health = Math.min(100, friend.vitals.health + 65);
          if (friend.state === 'dazed') { friend.dazedTimer = 0; resetActorToWander(friend, layout); }
          speak(a, 'Got a medkit! 🩹', 2.2, 'happy');
          speak(friend, 'Lifesaver!! ❤️', 2.2, 'happy');
        } else if (a.helpKind === 'water' && a.bag.water > 0) {
          a.bag.water -= 1;
          friend.vitals.thirst = Math.min(100, friend.vitals.thirst + 50);
          speak(a, 'Have some water! 💧', 2.2, 'happy');
          speak(friend, 'Thanks bestie! ❤️', 2.2, 'happy');
        } else if (a.bag.food > 0) {
          a.bag.food -= 1;
          friend.vitals.hunger = Math.min(100, friend.vitals.hunger + 50);
          speak(a, 'Split my snack! 🤝', 2.2, 'happy');
          speak(friend, 'So kind!! ❤️', 2.2, 'happy');
        }
        cb.onBurst(friend.x, friend.y - 26, '#f472b6', '🤝 SHARED!');
        cb.onTicker(`🤝 ${a.sprite.name} shared supplies with ${friend.sprite.name}! ❤️`, '🤝');
        cb.onMilestone?.('share');
        resetActorToWander(a, layout);
      }
    } else if (a.state === 'climb_walk') {
      const tree = layout.trees.find((t) => t.id === a.treeId);
      if (!tree || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, tree.x, tree.baseY + 2, 92 * speedBoost, 10)) {
        a.state = 'climb_up'; a.stateTimer = 4.0; a.maxStateTimer = 4.0;
        a.activityText = 'Climbing up a tree';
      }
    } else if (a.state === 'climb_up') {
      const tree = layout.trees.find((t) => t.id === a.treeId);
      const perch = tree?.perches.find((p) => p.id === a.perchId);
      if (!tree || !perch || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      const ok = moveToward(a, perch.x, perch.y, 76, 6);
      // ---------- GEAR-REACTIVE BEHAVIORS & INTERACTIVE 3D FLOOR TOY REACTIONS ----------
    const gearLoadout = cb.getLoadout?.(a.sprite.id);
    if (gearLoadout && a.state === 'wander') {
      if (gearLoadout.back === 'pixel_jetpack' && a.hopHeight === 0 && !isOnCooldown(a, 'jetpack_boost') && Math.random() < dt * 0.25) {
        a.hopVel = 285;
        a.vx = a.facing * 140;
        setThought(a, '🚀✨', 2.0);
        setCooldown(a, 'jetpack_boost', 12);
        cb.onBurst(a.x, a.y - 12, '#38bdf8', 'BOOST!');
      } else if (gearLoadout.back === 'boombox_pack' && !isOnCooldown(a, 'gear_dance') && Math.random() < dt * 0.16) {
        a.hopVel = 155;
        setThought(a, '🎵💃', 2.4);
        setCooldown(a, 'gear_dance', 18);
        speak(a, 'Drop the neon beat!! 🎵', 2.2, 'happy');
        cb.onBurst(a.x, a.y - 24, '#f472b6', '♪ GROOVE ♪');
        const buddy = actors.find((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 160);
        if (buddy) {
          buddy.hopVel = 150;
          setThought(buddy, '🎶', 2.2);
          cb.onMilestone?.('synergy');
        }
      } else if (
        (gearLoadout.wrist === 'ray_wrist_blaster' || gearLoadout.wrist === 'siege_plasma_cannon' || gearLoadout.wrist === 'arcane_rune_gauntlet') &&
        !isOnCooldown(a, 'gear_drill') &&
        Math.random() < dt * 0.18
      ) {
        setThought(a, '⚡🎯', 2.0);
        setCooldown(a, 'gear_drill', 14);
        cb.onBurst(a.x + a.facing * 32, a.y - 28, '#22d3ee', 'ZAP! ⚡');
        cb.onChirp(5, 'triangle', 0.08);
      }
    }

    for (const toy of sim.floorToys) {
      const dToy = Math.hypot(a.x - toy.x, a.y - toy.y);
      if (toy.kind === 'bounce_pad' && dToy < 34 && a.hopHeight <= 2) {
        a.hopVel = 345;
        toy.hitFlash = 1;
        toy.hits += 1;
        speak(a, 'BOING!! 🚀', 1.6, 'happy');
        cb.onBurst(toy.x, toy.y - 10, '#34d399', 'BOING!');
        cb.onChirp(5, 'sine', 0.1);
      } else if (toy.kind === 'target_dummy' && dToy < 220 && a.state === 'wander') {
        if (dToy > 48) {
          moveToward(a, toy.x + (a.x < toy.x ? -40 : 40), toy.y, 110 * speedBoost, 12);
        } else if (!isOnCooldown(a, 'hit_dummy')) {
          setCooldown(a, 'hit_dummy', 1.35);
          a.facing = toy.x >= a.x ? 1 : -1;
          a.hopVel = 115;
          toy.hitFlash = 1;
          toy.hits += 1;
          const dmg = 18 + stats.defense;
          cb.onBurst(toy.x, toy.y - 28, '#22d3ee', `${dmg}!`);
          cb.onChirp(4, 'triangle', 0.06);
        }
      } else if (toy.kind === 'neon_boombox' && dToy < 190 && a.state === 'wander') {
        if (dToy > 55) moveToward(a, toy.x + (a.x < toy.x ? -46 : 46), toy.y + 6, 86, 14);
        else if (a.hopHeight <= 1 && Math.random() < dt * 2.6) {
          a.hopVel = 135;
          setThought(a, '🎶', 1.6);
        }
      }
    }

    a.x += a.vx * dt; a.y += a.vy * dt;
      if (ok) {
        a.x = perch.x; a.y = perch.y; a.vx = 0; a.vy = 0;
        a.state = 'tree_perch'; a.stateTimer = 6.5 + Math.random() * 3.0; a.maxStateTimer = a.stateTimer;
        a.activityText = 'Perched on a tree branch';
        speak(a, 'Awesome view!', 1.8, 'happy');
      }
      continue;
    } else if (a.state === 'tree_perch') {
      a.vx = 0; a.vy = 0;
      if (Math.random() < dt * 0.55) a.facing = a.facing === 1 ? -1 : 1;
      if (a.stateTimer <= 0) {
        const tree = layout.trees.find((t) => t.id === a.treeId);
        a.state = 'climb_down';
        a.targetX = (tree?.x ?? a.x) + 24;
        a.targetY = (tree?.baseY ?? layout.minY + 30) + 12;
        a.stateTimer = 2.6; a.maxStateTimer = 2.6;
        a.hopVel = 90;
      }
      continue;
    } else if (a.state === 'climb_down') {
      const ok = moveToward(a, a.targetX, a.targetY, 130, 10);
      // ---------- GEAR-REACTIVE BEHAVIORS & INTERACTIVE 3D FLOOR TOY REACTIONS ----------
    const gearLoadout = cb.getLoadout?.(a.sprite.id);
    if (gearLoadout && a.state === 'wander') {
      if (gearLoadout.back === 'pixel_jetpack' && a.hopHeight === 0 && !isOnCooldown(a, 'jetpack_boost') && Math.random() < dt * 0.25) {
        a.hopVel = 285;
        a.vx = a.facing * 140;
        setThought(a, '🚀✨', 2.0);
        setCooldown(a, 'jetpack_boost', 12);
        cb.onBurst(a.x, a.y - 12, '#38bdf8', 'BOOST!');
      } else if (gearLoadout.back === 'boombox_pack' && !isOnCooldown(a, 'gear_dance') && Math.random() < dt * 0.16) {
        a.hopVel = 155;
        setThought(a, '🎵💃', 2.4);
        setCooldown(a, 'gear_dance', 18);
        speak(a, 'Drop the neon beat!! 🎵', 2.2, 'happy');
        cb.onBurst(a.x, a.y - 24, '#f472b6', '♪ GROOVE ♪');
        const buddy = actors.find((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 160);
        if (buddy) {
          buddy.hopVel = 150;
          setThought(buddy, '🎶', 2.2);
          cb.onMilestone?.('synergy');
        }
      } else if (
        (gearLoadout.wrist === 'ray_wrist_blaster' || gearLoadout.wrist === 'siege_plasma_cannon' || gearLoadout.wrist === 'arcane_rune_gauntlet') &&
        !isOnCooldown(a, 'gear_drill') &&
        Math.random() < dt * 0.18
      ) {
        setThought(a, '⚡🎯', 2.0);
        setCooldown(a, 'gear_drill', 14);
        cb.onBurst(a.x + a.facing * 32, a.y - 28, '#22d3ee', 'ZAP! ⚡');
        cb.onChirp(5, 'triangle', 0.08);
      }
    }

    for (const toy of sim.floorToys) {
      const dToy = Math.hypot(a.x - toy.x, a.y - toy.y);
      if (toy.kind === 'bounce_pad' && dToy < 34 && a.hopHeight <= 2) {
        a.hopVel = 345;
        toy.hitFlash = 1;
        toy.hits += 1;
        speak(a, 'BOING!! 🚀', 1.6, 'happy');
        cb.onBurst(toy.x, toy.y - 10, '#34d399', 'BOING!');
        cb.onChirp(5, 'sine', 0.1);
      } else if (toy.kind === 'target_dummy' && dToy < 220 && a.state === 'wander') {
        if (dToy > 48) {
          moveToward(a, toy.x + (a.x < toy.x ? -40 : 40), toy.y, 110 * speedBoost, 12);
        } else if (!isOnCooldown(a, 'hit_dummy')) {
          setCooldown(a, 'hit_dummy', 1.35);
          a.facing = toy.x >= a.x ? 1 : -1;
          a.hopVel = 115;
          toy.hitFlash = 1;
          toy.hits += 1;
          const dmg = 18 + stats.defense;
          cb.onBurst(toy.x, toy.y - 28, '#22d3ee', `${dmg}!`);
          cb.onChirp(4, 'triangle', 0.06);
        }
      } else if (toy.kind === 'neon_boombox' && dToy < 190 && a.state === 'wander') {
        if (dToy > 55) moveToward(a, toy.x + (a.x < toy.x ? -46 : 46), toy.y + 6, 86, 14);
        else if (a.hopHeight <= 1 && Math.random() < dt * 2.6) {
          a.hopVel = 135;
          setThought(a, '🎶', 1.6);
        }
      }
    }

    a.x += a.vx * dt; a.y += a.vy * dt;
      if (ok || a.stateTimer <= 0) {
        a.y = Math.max(layout.minY, Math.min(layout.maxY, a.y));
        a.hopVel = 95;
        resetActorToWander(a, layout);
      }
      continue;
    } else if (a.state === 'hopscotch_draw') {
      if (!sim.hopscotch || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 96 * speedBoost, 10)) {
        a.state = 'hopscotch_hop'; a.hopSquareIdx = 0; a.hopStepTimer = 0.25; a.stateTimer = 8; a.maxStateTimer = 8;
        a.activityText = 'Playing hopscotch (1–8)';
      }
    } else if (a.state === 'hopscotch_hop') {
      const grid = sim.hopscotch;
      if (!grid || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      const sq = grid.squares[a.hopSquareIdx];
      if (!sq) {
        speak(a, 'Cleared 1–8!!', 1.8, 'happy'); a.hopVel = 185; grid.activeHopperId = null;
        resetActorToWander(a, layout); continue;
      }
      if (moveToward(a, sq.x, sq.y, 110, 8)) {
        a.hopStepTimer -= dt;
        if (a.hopStepTimer <= 0) { a.hopVel = 125; a.hopSquareIdx += 1; a.hopStepTimer = 0.42; setThought(a, String(sq.num), 0.55); }
      }
    } else if (a.state === 'hopscotch_queue') {
      const grid = sim.hopscotch;
      if (!grid || a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      const qIdx = Math.max(0, grid.queueIds.indexOf(a.sprite.id));
      moveToward(a, grid.squares[0].x - 30 - qIdx * 24, grid.squares[0].y, 78, 8);
      a.facing = 1;
    } else if (a.state === 'smoke_walk') {
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
      if (moveToward(a, a.targetX, a.targetY, 76 * speedBoost, 10)) {
        a.state = 'smoke_break'; a.vx = 0; a.vy = 0; a.stateTimer = 6; a.maxStateTimer = 6;
        a.smokePuffTimer = 0.35; a.activityText = 'Leaning on a smoke break'; setThought(a, '💨', 2.4);
      }
    } else if (a.state === 'smoke_break') {
      a.vx = 0; a.vy = 0; a.smokePuffTimer -= dt;
      if (a.smokePuffTimer <= 0) {
        a.smokePuffTimer = 0.65;
        sim.smokePuffs.push({ x: a.x + a.facing * 15, y: a.y - a.size * 0.42, vx: a.facing * 10, vy: -22, r: 2.6, life: 0, maxLife: 2.0 });
      }
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
    } else if (a.state === 'skate_ollie') {
      a.vy = Math.max(-55, Math.min(55, (a.targetY - a.y) * 3));
      a.vx = a.skateDir * 135 * speedBoost;
      a.facing = a.skateDir;
      if (!a.skateOllieDone && a.stateTimer < a.maxStateTimer * 0.55) {
        a.skateOllieDone = true; a.hopVel = 215; speak(a, 'Kickflip!!', 1.6, 'happy');
        cb.onBurst(a.x, a.y - 6, '#fb7185', 'OLLIE!');
      }
      if (a.x < layout.pavement.xMin + 12 || a.x > layout.pavement.xMax - 12 || a.stateTimer <= 0) {
        resetActorToWander(a, layout); continue;
      }
    } else if (a.state === 'keepy_uppies') {
      a.vx = 0; a.vy = 0; a.juggleBallY += a.juggleBallVy * dt; a.juggleBallVy -= 340 * dt;
      if (a.juggleBallY <= 8) {
        a.juggleBallY = 8; a.juggleBallVy = 160; a.juggleCount += 1; a.hopVel = 65;
        setThought(a, `⚽ ${a.juggleCount}`, 0.85);
      }
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
    } else if (a.state === 'tree_nap') {
      if (moveToward(a, a.targetX, a.targetY, 64, 10)) {
        a.vx = 0; a.vy = 0; a.faceMood = 'sleepy';
        if (a.thoughtTimer <= 0) setThought(a, '💤', 1.8);
      }
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
    } else if (a.state === 'snack_munch') {
      if (moveToward(a, a.targetX, a.targetY, 76, 10)) { a.vx = 0; a.vy = 0; a.talkTimer = 0.2; a.faceMood = 'happy'; }
      if (a.stateTimer <= 0) { resetActorToWander(a, layout); continue; }
    } else if (a.stateTimer <= 0) {
      if (!pickNextUtilityBehavior(a, actors, layout, sim, cb)) {
        resetActorToWander(a, layout);
      }
    }

    // ---------- GEAR-REACTIVE BEHAVIORS & INTERACTIVE 3D FLOOR TOY REACTIONS ----------
    const gearLoadout = cb.getLoadout?.(a.sprite.id);
    if (gearLoadout && a.state === 'wander') {
      if (gearLoadout.back === 'pixel_jetpack' && a.hopHeight === 0 && !isOnCooldown(a, 'jetpack_boost') && Math.random() < dt * 0.25) {
        a.hopVel = 285;
        a.vx = a.facing * 140;
        setThought(a, '🚀✨', 2.0);
        setCooldown(a, 'jetpack_boost', 12);
        cb.onBurst(a.x, a.y - 12, '#38bdf8', 'BOOST!');
      } else if (gearLoadout.back === 'boombox_pack' && !isOnCooldown(a, 'gear_dance') && Math.random() < dt * 0.16) {
        a.hopVel = 155;
        setThought(a, '🎵💃', 2.4);
        setCooldown(a, 'gear_dance', 18);
        speak(a, 'Drop the neon beat!! 🎵', 2.2, 'happy');
        cb.onBurst(a.x, a.y - 24, '#f472b6', '♪ GROOVE ♪');
        const buddy = actors.find((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 160);
        if (buddy) {
          buddy.hopVel = 150;
          setThought(buddy, '🎶', 2.2);
          cb.onMilestone?.('synergy');
        }
      } else if (
        (gearLoadout.wrist === 'ray_wrist_blaster' || gearLoadout.wrist === 'siege_plasma_cannon' || gearLoadout.wrist === 'arcane_rune_gauntlet') &&
        !isOnCooldown(a, 'gear_drill') &&
        Math.random() < dt * 0.18
      ) {
        setThought(a, '⚡🎯', 2.0);
        setCooldown(a, 'gear_drill', 14);
        cb.onBurst(a.x + a.facing * 32, a.y - 28, '#22d3ee', 'ZAP! ⚡');
        cb.onChirp(5, 'triangle', 0.08);
      }
    }

    for (const toy of sim.floorToys) {
      const dToy = Math.hypot(a.x - toy.x, a.y - toy.y);
      if (toy.kind === 'bounce_pad' && dToy < 34 && a.hopHeight <= 2) {
        a.hopVel = 345;
        toy.hitFlash = 1;
        toy.hits += 1;
        speak(a, 'BOING!! 🚀', 1.6, 'happy');
        cb.onBurst(toy.x, toy.y - 10, '#34d399', 'BOING!');
        cb.onChirp(5, 'sine', 0.1);
      } else if (toy.kind === 'target_dummy' && dToy < 220 && a.state === 'wander') {
        if (dToy > 48) {
          moveToward(a, toy.x + (a.x < toy.x ? -40 : 40), toy.y, 110 * speedBoost, 12);
        } else if (!isOnCooldown(a, 'hit_dummy')) {
          setCooldown(a, 'hit_dummy', 1.35);
          a.facing = toy.x >= a.x ? 1 : -1;
          a.hopVel = 115;
          toy.hitFlash = 1;
          toy.hits += 1;
          const dmg = 18 + stats.defense;
          cb.onBurst(toy.x, toy.y - 28, '#22d3ee', `${dmg}!`);
          cb.onChirp(4, 'triangle', 0.06);
        }
      } else if (toy.kind === 'neon_boombox' && dToy < 190 && a.state === 'wander') {
        if (dToy > 55) moveToward(a, toy.x + (a.x < toy.x ? -46 : 46), toy.y + 6, 86, 14);
        else if (a.hopHeight <= 1 && Math.random() < dt * 2.6) {
          a.hopVel = 135;
          setThought(a, '🎶', 1.6);
        }
      }
    }

    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.x < 40) { a.x = 40; a.vx = Math.abs(a.vx); }
    else if (a.x > layout.w - 40) { a.x = layout.w - 40; a.vx = -Math.abs(a.vx); }
    if (a.y < layout.minY) { a.y = layout.minY; a.vy = Math.abs(a.vy); }
    else if (a.y > layout.maxY) { a.y = layout.maxY; a.vy = -Math.abs(a.vy); }
    if (Math.abs(a.vx) > 2) a.facing = a.vx >= 0 ? 1 : -1;
  }

  // Casual 2-line banter between nearby idle sprites
  sim.banterTimer -= dt;
  if (!externalToyActive && sim.banterTimer <= 0) {
    sim.banterTimer = 5.5 + Math.random() * 3.5;
    const idleList = actors.filter((a) => isActorIdle(a) && a.emoteTimer <= 0 && !a.pendingReply);
    for (let i = 0; i < idleList.length; i++) {
      const a = idleList[i];
      const b = idleList.find((x, idx) => idx > i && Math.hypot(x.x - a.x, x.y - a.y) < 95);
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
  ['Loving the new drip!', 'Fresh from a Gear Crate!'],
  ['Got any snacks?', 'Just hit the Corner Store!'],
  ['Race to the Quarry?', 'My headlamp is ready!'],
  ['Vibe check?', '100% immaculate.'],
  ['Saw a UFO earlier!', 'Ray-Blaster on standby!'],
  ['1v1 on Turf later?', 'Bring your Track Pants!'],
];

function pickBanter(pa: SpritePersonalityId, pb: SpritePersonalityId): [string, string] {
  if (pa === 'mischievous' && (pb === 'chill' || pb === 'shy')) return ['BOO!!', 'AAH! Not cool lol'];
  if (pa === 'foodie' || pb === 'foodie') return ['Smells like campfire!', 'Save me a ration!'];
  return QUICK_BANTER[Math.floor(Math.random() * QUICK_BANTER.length)];
}
