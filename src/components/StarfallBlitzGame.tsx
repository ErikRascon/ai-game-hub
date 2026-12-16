import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Coins,
  Crown,
  Flame,
  Gift,
  Layers,
  Maximize2,
  Play,
  RotateCcw,
  Send,
  Share2,
  Shield,
  Shirt,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
} from '../lib/sprites';
import {
  GEAR_RARITY_META,
  computeSpriteGearStats,
  drawArticulatedSpriteWithGear,
  type SpriteGearLoadout,
} from '../lib/spriteGear';
import {
  BOUNTY_POOL,
  ECONOMY_EVENT,
  LOOT_BOX_META,
  createSeededRng,
  getActiveWingmen,
  getDailyOperationSpec,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  grantBossEncounterLoot,
  readEconomy,
  recordArcadeRun,
  setWingmanIds,
  type ArcadeEconomyState,
  type BossLootResult,
  type GameRunSummary,
  type LootBoxTier,
} from '../lib/arcadeEconomy';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  startAmbientScene,
  toggleSfxEnabled,
} from '../lib/audioEngine';
import {
  GFX_QUALITY_EVENT,
  detectWebGlSupport,
  readGfxQuality,
  saveGfxQuality,
  type GfxQuality,
} from '../lib/gfxPrefs';
import {
  beginVirtualJoystick,
  createVirtualJoystick,
  drawDiegeticHeroArcs,
  drawTacticalRadarFrame,
  drawVirtualJoystickOverlay,
  endVirtualJoystick,
  getTierRiskMultiplier,
  stepSmoothVelocity,
  submitFlagshipD1Score,
  syncResponsiveOverlayCanvas,
  updateVirtualJoystick,
} from '../lib/hd2dActionKit';
import { awardVibeTokens, readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import {
  ARENA_H,
  ARENA_W,
  type OverdriveOrbKind,
  type Starfall3DStateRef,
  type StarfallHazardKind,
} from './StarfallArena3D';
import HeroShareModal from './HeroShareModal';
import LootBoxModal from './LootBoxModal';
import SpriteAvatar from './SpriteAvatar';
import SpriteWardrobeModal from './SpriteWardrobeModal';

const StarfallArena3D = lazy(() => import('./StarfallArena3D'));

const PITCH_LEFT = 78;
const PITCH_RIGHT = ARENA_W - 78;
const PITCH_TOP = 70;
const PITCH_BOTTOM = ARENA_H - 70;
const GOAL_TOP = 265;
const GOAL_BOTTOM = 455;
const MATCH_SECONDS = 90;

interface TierSpec {
  tier: number;
  title: string;
  squadName: string;
  aiSpeedMult: number;
  aiAggression: number;
  rivalLoadout: SpriteGearLoadout;
  badgeColor: string;
}

const CHAMPIONSHIP_TIERS: readonly TierSpec[] = [
  {
    tier: 1,
    title: 'Tier 1 · Neon Qualifier',
    squadName: 'Sector Rookies',
    aiSpeedMult: 0.88,
    aiAggression: 0.72,
    rivalLoadout: { head: 'neon_visor', wrist: 'arcade_sweatband' },
    badgeColor: 'text-cyan-200',
  },
  {
    tier: 2,
    title: 'Tier 2 · Orbital Semi-Final',
    squadName: 'Chrome Vanguards',
    aiSpeedMult: 1.0,
    aiAggression: 0.9,
    rivalLoadout: { head: 'knight_visor', shoulders: 'cyber_pads', back: 'neon_cape', pants: 'cyber_joggers' },
    badgeColor: 'text-fuchsia-200',
  },
  {
    tier: 3,
    title: 'Tier 3 · Apex Starfall Final',
    squadName: 'Void Sovereign XI',
    aiSpeedMult: 1.12,
    aiAggression: 1.08,
    rivalLoadout: {
      head: 'holo_crown',
      shoulders: 'spike_pauldrons',
      back: 'dragon_wings',
      pants: 'starlight_slacks',
      wrist: 'ray_wrist_blaster',
    },
    badgeColor: 'text-amber-200',
  },
];

const OVERDRIVE_META: Record<OverdriveOrbKind, { label: string; icon: string; color: string }> = {
  hyper_magnet: { label: 'Hyper-Magnet', icon: '🧲', color: '#c084fc' },
  shockwave_tackle: { label: 'Shockwave Tackle', icon: '💥', color: '#f472b6' },
  mega_strike: { label: 'Mega-Strike Ready', icon: '🔥', color: '#fbbf24' },
  speed_surge: { label: 'Speed Surge', icon: '⚡', color: '#22d3ee' },
};

const HAZARD_META: Record<StarfallHazardKind, { label: string; icon: string }> = {
  boost_strips: { label: 'Flank Boost Strips Active', icon: '⏩' },
  laser_gates: { label: 'Mid-Field Laser Gates Active', icon: '🔴' },
  gravity_well: { label: 'Center Gravity Well Active', icon: '🌀' },
};

type UnitRole = 'lead' | 'striker' | 'enforcer' | 'interceptor';

interface ArenaUnit {
  id: string;
  team: 'player' | 'rival';
  role: UnitRole;
  isHuman: boolean;
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  loadout: SpriteGearLoadout;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  homeX: number;
  homeY: number;
  dashCd: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  stunTimer: number;
  recoil: number;
  speedBonus: number;
  defenseBonus: number;
}

interface PitchPickup {
  id: string;
  x: number;
  y: number;
  kind: 'shard' | 'token';
  life: number;
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  big?: boolean;
}

interface StarfallHud {
  phase: 'title' | 'playing' | 'tier_clear' | 'gameover';
  tier: number;
  matchesWon: number;
  playerGoals: number;
  rivalGoals: number;
  totalGoalsRun: number;
  score: number;
  timeLeft: number;
  overtime: boolean;
  hazardKind: StarfallHazardKind;
  activeOverdrive: OverdriveOrbKind | null;
  overdriveTimer: number;
  dashPct: number;
  chargePct: number;
  wingmanHasBall: boolean;
  shardsPicked: number;
  tokensPicked: number;
  riskMultiplier: number;
  unbankedCrates: LootBoxTier[];
  bannerText: string;
  dailyMode: boolean;
  extracted: boolean;
}

const DEFAULT_BUMPERS = [
  { x: 330, y: 175, r: 28, flash: 0 },
  { x: 330, y: 545, r: 28, flash: 0 },
  { x: 950, y: 175, r: 28, flash: 0 },
  { x: 950, y: 545, r: 28, flash: 0 },
];

export default function StarfallBlitzGame({ initialDailyOp = false }: { initialDailyOp?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [sfxOn, setSfxOn] = useState(true);
  const [gfxQuality, setGfxQuality] = useState<GfxQuality>('high');
  const [webglOk, setWebglOk] = useState(false);
  const [stage3dReady, setStage3dReady] = useState(false);
  const [navigatingAway, setNavigatingAway] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [lootOpen, setLootOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [dailyMode, setDailyMode] = useState(initialDailyOp);
  const [runSummary, setRunSummary] = useState<GameRunSummary | null>(null);
  const [tierLoot, setTierLoot] = useState<BossLootResult | null>(null);
  const [playerTag, setPlayerTag] = useState('ACE');
  const [rankMsg, setRankMsg] = useState<string | null>(null);
  const [submittingRank, setSubmittingRank] = useState(false);

  const dailySpec = useMemo(() => getDailyOperationSpec(), []);
  const bridgeRef = useRef<Starfall3DStateRef | null>(null);
  const spriteImgMap = useRef<Map<string, HTMLImageElement>>(new Map());
  const keysRef = useRef<Set<string>>(new Set());
  const pointerDownRef = useRef(false);
  const joystickRef = useRef(createVirtualJoystick());
  const actionsRef = useRef<{
    triggerDash: () => void;
    triggerPassOrCall: () => void;
    beginCharge: () => void;
    releaseCharge: () => void;
  }>({
    triggerDash: () => {},
    triggerPassOrCall: () => {},
    beginCharge: () => {},
    releaseCharge: () => {},
  });

  const [hud, setHud] = useState<StarfallHud>({
    phase: 'title',
    tier: 1,
    matchesWon: 0,
    playerGoals: 0,
    rivalGoals: 0,
    totalGoalsRun: 0,
    score: 0,
    timeLeft: MATCH_SECONDS,
    overtime: false,
    hazardKind: 'boost_strips',
    activeOverdrive: null,
    overdriveTimer: 0,
    dashPct: 1,
    chargePct: 0,
    wingmanHasBall: false,
    shardsPicked: 0,
    tokensPicked: 0,
    riskMultiplier: 1.0,
    unbankedCrates: [],
    bannerText: '',
    dailyMode: initialDailyOp,
    extracted: false,
  });

  const phaseRef = useRef<StarfallHud['phase']>('title');
  const gameRef = useRef<{
    tier: number;
    matchesWon: number;
    playerGoals: number;
    rivalGoals: number;
    totalGoalsRun: number;
    score: number;
    timeLeft: number;
    overtime: boolean;
    elapsed: number;
    hitStop: number;
    cameraShake: number;
    goalFreezeTimer: number;
    goalFlashTeam: 'none' | 'player' | 'rival';
    goalFlashTimer: number;
    hazardKind: StarfallHazardKind;
    hazardTimer: number;
    hazardIndex: number;
    activeOverdrive: OverdriveOrbKind | null;
    overdriveTimer: number;
    overdriveSpawnCd: number;
    overdriveOrb: { active: boolean; kind: OverdriveOrbKind; x: number; y: number };
    bumpers: Array<{ x: number; y: number; r: number; flash: number }>;
    pickups: PitchPickup[];
    pickupSpawnCd: number;
    shardsPicked: number;
    tokensPicked: number;
    unbankedCrates: LootBoxTier[];
    bannerText: string;
    bannerTimer: number;
    aimX: number;
    aimY: number;
    hasCursorAim: boolean;
    chargingShot: boolean;
    chargeLevel: number;
    walkPhase: number;
    hitFlash: number;
    ball: {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      spin: number;
      ownerId: string | null;
      stealCd: number;
      lastTouchTeam: 'none' | 'player' | 'rival';
      superCharged: boolean;
    };
    ballTrail: Array<{ x: number; y: number; z: number; life: number }>;
    units: ArenaUnit[];
    dashGhosts: Array<{ x: number; y: number; life: number }>;
    blasts: Array<{ x: number; y: number; radius: number; age: number; maxAge: number; color: string }>;
    floaters: Floater[];
    rng: () => number;
    dailyRun: boolean;
    finished: boolean;
    gearSpeed: number;
    gearDefense: number;
    gearWarmth: number;
    gearMining: number;
  } | null>(null);

  const activeSprite = useMemo(
    () => getSpriteById(wallet?.activeSpriteId || ARCADE_SPRITES[0].id),
    [wallet?.activeSpriteId]
  );

  const activeLoadout = useMemo(
    () => (economy ? getSpriteLoadout(economy, activeSprite.id) : {}),
    [economy, activeSprite.id]
  );

  const activeGearStats = useMemo(() => computeSpriteGearStats(activeLoadout), [activeLoadout]);

  const activeWingmen = useMemo(() => {
    if (!wallet || !economy) return [];
    return getActiveWingmen(economy, wallet.unlockedSpriteIds, activeSprite.id, 2).map((id) => {
      const sp = getSpriteById(id);
      const lo = getSpriteLoadout(economy, id);
      return { sprite: sp, loadout: lo, stats: computeSpriteGearStats(lo) };
    });
  }, [wallet, economy, activeSprite.id]);

  const unlockedAltSprites = useMemo(() => {
    if (!wallet) return [];
    return wallet.unlockedSpriteIds.filter((id) => id !== activeSprite.id).map((id) => getSpriteById(id));
  }, [wallet, activeSprite.id]);

  const ensureSpriteImg = (sp: ArcadeSprite): HTMLImageElement => {
    const cached = spriteImgMap.current.get(sp.id);
    if (cached) return cached;
    const img = new Image();
    img.src = getSpriteSvgDataUri(sp);
    spriteImgMap.current.set(sp.id, img);
    return img;
  };

  useEffect(() => {
    const sync = () => {
      setWallet(readWallet());
      setEconomy(readEconomy());
    };
    sync();
    setSfxOn(readAudioPrefs().sfxEnabled);
    setGfxQuality(readGfxQuality());
    setWebglOk(detectWebGlSupport());
    startAmbientScene('arena');

    try {
      const savedTag = window.localStorage.getItem('vibearcade_player_tag_v1');
      if (savedTag) setPlayerTag(savedTag);
    } catch {}

    const onAudio = () => setSfxOn(readAudioPrefs().sfxEnabled);
    const onGfx = () => setGfxQuality(readGfxQuality());
    const onBeforeNav = () => setNavigatingAway(true);

    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(AUDIO_EVENT, onAudio);
    window.addEventListener(GFX_QUALITY_EVENT, onGfx);
    document.addEventListener('astro:before-preparation', onBeforeNav);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(AUDIO_EVENT, onAudio);
      window.removeEventListener(GFX_QUALITY_EVENT, onGfx);
      document.removeEventListener('astro:before-preparation', onBeforeNav);
    };
  }, []);

  const cycleWingmanSlot = (slotIdx: number) => {
    if (!economy || unlockedAltSprites.length === 0) return;
    playSfx('ui_click');
    const currentIds = activeWingmen.map((w) => w.sprite.id);
    const otherId = currentIds[slotIdx === 0 ? 1 : 0];
    const candidates = unlockedAltSprites.map((s) => s.id).filter((id) => id !== otherId);
    if (candidates.length === 0) return;
    const currPos = candidates.indexOf(currentIds[slotIdx] ?? '');
    const nextId = candidates[(currPos + 1) % candidates.length];
    const nextList = [...currentIds];
    nextList[slotIdx] = nextId;
    setWingmanIds(nextList.filter(Boolean));
  };

  const resetPositionsForKickoff = (g: NonNullable<typeof gameRef.current>) => {
    g.ball.x = ARENA_W * 0.5;
    g.ball.y = ARENA_H * 0.5;
    g.ball.z = 12;
    g.ball.vx = 0;
    g.ball.vy = 0;
    g.ball.vz = 0;
    g.ball.spin = 0;
    g.ball.ownerId = null;
    g.ball.stealCd = 0.2;
    g.ball.superCharged = false;
    g.ballTrail = [];

    for (const u of g.units) {
      u.x = u.homeX;
      u.y = u.homeY;
      u.vx = 0;
      u.vy = 0;
      u.dashTimer = 0;
      u.stunTimer = 0;
      u.facing = u.team === 'player' ? 1 : -1;
    }
  };

  const setupMatchTier = (tier: number, carryRun: boolean) => {
    const spec = CHAMPIONSHIP_TIERS[Math.min(CHAMPIONSHIP_TIERS.length - 1, Math.max(0, tier - 1))];
    const prev = carryRun ? gameRef.current : null;
    const useDaily = carryRun && prev ? prev.dailyRun : dailyMode;
    const rng = useDaily
      ? createSeededRng(`starfall-${dailySpec.dateKey}-tier-${tier}`)
      : Math.random;

    const leadSp = activeSprite;
    const leadLoadout = activeLoadout;
    const leadStats = computeSpriteGearStats(leadLoadout);
    const wingmanPool =
      activeWingmen.length >= 2
        ? activeWingmen
        : [
            activeWingmen[0] ?? {
              sprite: ARCADE_SPRITES.find((s) => s.id !== leadSp.id) ?? ARCADE_SPRITES[1],
              loadout: {},
              stats: computeSpriteGearStats({}),
            },
            {
              sprite:
                ARCADE_SPRITES.find(
                  (s) => s.id !== leadSp.id && s.id !== activeWingmen[0]?.sprite.id
                ) ?? ARCADE_SPRITES[2],
              loadout: {},
              stats: computeSpriteGearStats({}),
            },
          ];

    // Pick 3 distinct rival sprites
    const takenIds = new Set([leadSp.id, wingmanPool[0].sprite.id, wingmanPool[1].sprite.id]);
    const rivalCandidates = ARCADE_SPRITES.filter((s) => !takenIds.has(s.id));
    const rivalOffset = Math.floor(rng() * Math.max(1, rivalCandidates.length - 3));
    const rivalSprites = [
      rivalCandidates[(rivalOffset + 0) % rivalCandidates.length],
      rivalCandidates[(rivalOffset + 4) % rivalCandidates.length],
      rivalCandidates[(rivalOffset + 9) % rivalCandidates.length],
    ];

    const units: ArenaUnit[] = [
      // Player Lead
      {
        id: 'player',
        team: 'player',
        role: 'lead',
        isHuman: true,
        sprite: leadSp,
        img: ensureSpriteImg(leadSp),
        loadout: leadLoadout,
        x: 430,
        y: ARENA_H * 0.5,
        vx: 0,
        vy: 0,
        facing: 1,
        homeX: 430,
        homeY: ARENA_H * 0.5,
        dashCd: 0,
        dashTimer: 0,
        dashDirX: 1,
        dashDirY: 0,
        stunTimer: 0,
        recoil: 0,
        speedBonus: leadStats.speed,
        defenseBonus: leadStats.defense,
      },
      // Wingman 1 (Top Striker)
      {
        id: 'wm-0',
        team: 'player',
        role: 'striker',
        isHuman: false,
        sprite: wingmanPool[0].sprite,
        img: ensureSpriteImg(wingmanPool[0].sprite),
        loadout: wingmanPool[0].loadout,
        x: 345,
        y: 220,
        vx: 0,
        vy: 0,
        facing: 1,
        homeX: 345,
        homeY: 220,
        dashCd: 0.4,
        dashTimer: 0,
        dashDirX: 1,
        dashDirY: 0,
        stunTimer: 0,
        recoil: 0,
        speedBonus: wingmanPool[0].stats.speed,
        defenseBonus: wingmanPool[0].stats.defense,
      },
      // Wingman 2 (Bottom Sweeper/Interceptor)
      {
        id: 'wm-1',
        team: 'player',
        role: 'interceptor',
        isHuman: false,
        sprite: wingmanPool[1].sprite,
        img: ensureSpriteImg(wingmanPool[1].sprite),
        loadout: wingmanPool[1].loadout,
        x: 270,
        y: 500,
        vx: 0,
        vy: 0,
        facing: 1,
        homeX: 270,
        homeY: 500,
        dashCd: 0.4,
        dashTimer: 0,
        dashDirX: 1,
        dashDirY: 0,
        stunTimer: 0,
        recoil: 0,
        speedBonus: wingmanPool[1].stats.speed,
        defenseBonus: wingmanPool[1].stats.defense,
      },
      // Rival 1 (Striker)
      {
        id: 'rv-0',
        team: 'rival',
        role: 'striker',
        isHuman: false,
        sprite: rivalSprites[0],
        img: ensureSpriteImg(rivalSprites[0]),
        loadout: spec.rivalLoadout,
        x: ARENA_W - 430,
        y: ARENA_H * 0.5,
        vx: 0,
        vy: 0,
        facing: -1,
        homeX: ARENA_W - 430,
        homeY: ARENA_H * 0.5,
        dashCd: 0.8,
        dashTimer: 0,
        dashDirX: -1,
        dashDirY: 0,
        stunTimer: 0,
        recoil: 0,
        speedBonus: tier * 3,
        defenseBonus: tier * 3,
      },
      // Rival 2 (Enforcer)
      {
        id: 'rv-1',
        team: 'rival',
        role: 'enforcer',
        isHuman: false,
        sprite: rivalSprites[1],
        img: ensureSpriteImg(rivalSprites[1]),
        loadout: spec.rivalLoadout,
        x: ARENA_W - 340,
        y: 225,
        vx: 0,
        vy: 0,
        facing: -1,
        homeX: ARENA_W - 340,
        homeY: 225,
        dashCd: 1.0,
        dashTimer: 0,
        dashDirX: -1,
        dashDirY: 0,
        stunTimer: 0,
        recoil: 0,
        speedBonus: tier * 2,
        defenseBonus: tier * 5,
      },
      // Rival 3 (Interceptor / Keeper)
      {
        id: 'rv-2',
        team: 'rival',
        role: 'interceptor',
        isHuman: false,
        sprite: rivalSprites[2],
        img: ensureSpriteImg(rivalSprites[2]),
        loadout: spec.rivalLoadout,
        x: ARENA_W - 230,
        y: 485,
        vx: 0,
        vy: 0,
        facing: -1,
        homeX: ARENA_W - 230,
        homeY: 485,
        dashCd: 1.0,
        dashTimer: 0,
        dashDirX: -1,
        dashDirY: 0,
        stunTimer: 0,
        recoil: 0,
        speedBonus: tier * 3,
        defenseBonus: tier * 4,
      },
    ];

    const startHazard: StarfallHazardKind =
      tier === 1 ? 'boost_strips' : tier === 2 ? 'laser_gates' : 'gravity_well';

    const g: NonNullable<typeof gameRef.current> = {
      tier,
      matchesWon: prev ? prev.matchesWon : 0,
      playerGoals: 0,
      rivalGoals: 0,
      totalGoalsRun: prev ? prev.totalGoalsRun : 0,
      score: prev ? prev.score : 0,
      timeLeft: MATCH_SECONDS,
      overtime: false,
      elapsed: prev ? prev.elapsed : 0,
      hitStop: 0,
      cameraShake: 0,
      goalFreezeTimer: 0.75,
      goalFlashTeam: 'none',
      goalFlashTimer: 0,
      hazardKind: startHazard,
      hazardTimer: 24,
      hazardIndex: tier - 1,
      activeOverdrive: null,
      overdriveTimer: 0,
      overdriveSpawnCd: Math.max(5.5, 10 - leadStats.warmth * 0.2),
      overdriveOrb: { active: false, kind: 'mega_strike', x: ARENA_W * 0.5, y: ARENA_H * 0.5 },
      bumpers: DEFAULT_BUMPERS.map((b) => ({ ...b, flash: 0 })),
      pickups: [],
      pickupSpawnCd: Math.max(4.5, 9 - leadStats.mining * 0.25),
      shardsPicked: prev ? prev.shardsPicked : 0,
      tokensPicked: prev ? prev.tokensPicked : 0,
      unbankedCrates: prev ? [...prev.unbankedCrates] : [],
      bannerText: `${spec.title} — KICKOFF!`,
      bannerTimer: 2.0,
      aimX: ARENA_W * 0.65,
      aimY: ARENA_H * 0.5,
      hasCursorAim: false,
      chargingShot: false,
      chargeLevel: 0,
      walkPhase: 0,
      hitFlash: 0,
      ball: {
        x: ARENA_W * 0.5,
        y: ARENA_H * 0.5,
        z: 10,
        vx: 0,
        vy: 0,
        vz: 0,
        spin: 0,
        ownerId: null,
        stealCd: 0.25,
        lastTouchTeam: 'none',
        superCharged: false,
      },
      ballTrail: [],
      units,
      dashGhosts: [],
      blasts: [],
      floaters: [],
      rng,
      dailyRun: useDaily,
      finished: false,
      gearSpeed: leadStats.speed,
      gearDefense: leadStats.defense,
      gearWarmth: leadStats.warmth,
      gearMining: leadStats.mining,
    };

    gameRef.current = g;
    bridgeRef.current = {
      elapsed: g.elapsed,
      cameraShake: 0,
      aimX: g.aimX,
      aimY: g.aimY,
      showAimReticle: false,
      player: {
        x: units[0].x,
        y: units[0].y,
        vx: 0,
        vy: 0,
        facing: 1,
        aimAngle: 0,
        walkPhase: 0,
        muzzleFlash: 0,
        dashing: false,
        hitFlash: 0,
        recoil: 0,
        speedNorm: 0,
        chargeLevel: 0,
      },
      sprite: leadSp,
      spriteImg: units[0].img,
      loadout: leadLoadout,
      blasts: [],
      dashGhosts: [],
      raycastToArena: bridgeRef.current?.raycastToArena ?? null,
      projectToNorm: bridgeRef.current?.projectToNorm ?? null,
      tier,
      hazardKind: startHazard,
      hazardPhase: 0,
      goalFlashTeam: 'none',
      goalFlashTimer: 0,
      ball: {
        x: g.ball.x,
        y: g.ball.y,
        z: g.ball.z,
        vx: 0,
        vy: 0,
        spin: 0,
        superCharged: false,
        ownerTeam: 'none',
      },
      ballTrail: [],
      bumpers: g.bumpers,
      overdriveOrb: g.overdriveOrb,
      pickups: [],
      wingmen: [],
      rivals: [],
    };

    setRunSummary(null);
    setTierLoot(null);
    setRankMsg(null);
    phaseRef.current = 'playing';
    setHud({
      phase: 'playing',
      tier,
      matchesWon: g.matchesWon,
      playerGoals: 0,
      rivalGoals: 0,
      totalGoalsRun: g.totalGoalsRun,
      score: g.score,
      timeLeft: MATCH_SECONDS,
      overtime: false,
      hazardKind: startHazard,
      activeOverdrive: null,
      overdriveTimer: 0,
      dashPct: 1,
      chargePct: 0,
      wingmanHasBall: false,
      shardsPicked: g.shardsPicked,
      tokensPicked: g.tokensPicked,
      riskMultiplier: getTierRiskMultiplier(tier),
      unbankedCrates: [...g.unbankedCrates],
      bannerText: g.bannerText,
      dailyMode: useDaily,
      extracted: false,
    });
    playSfx('whistle');
  };

  const finishGauntletRun = (extracted: boolean) => {
    const g = gameRef.current;
    if (!g || g.finished) return;
    g.finished = true;
    phaseRef.current = 'gameover';
    const finalScore = Math.round(
      (g.score + g.totalGoalsRun * 240 + g.matchesWon * 420) * (g.dailyRun ? dailySpec.scoreBonusMult : 1)
    );
    const summary = recordArcadeRun({
      gameId: 'starfall-blitz',
      score: Math.max(80, finalScore),
      goals: g.totalGoalsRun,
      matchesWon: g.matchesWon,
      championshipTier: g.tier,
      extracted,
      riskMultiplier: getTierRiskMultiplier(g.tier),
      unbankedCrates: g.unbankedCrates,
    });
    setRunSummary(summary);
    setHud((prev) => ({
      ...prev,
      phase: 'gameover',
      score: finalScore,
      extracted,
    }));
    playSfx(extracted ? 'crate_open' : 'gameover');
  };

  // Main 60fps simulation loop + 2D HUD/fallback canvas
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudTick = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      keysRef.current.add(k);
      if (k === ' ') actionsRef.current.triggerDash();
      if (k === 'q' || k === 'e') actionsRef.current.triggerPassOrCall();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);

    const kickBall = (
      g: NonNullable<typeof gameRef.current>,
      unit: ArenaUnit,
      angle: number,
      power: number,
      spin: number,
      superCharged = false
    ) => {
      g.ball.ownerId = null;
      g.ball.stealCd = 0.22;
      g.ball.vx = Math.cos(angle) * power;
      g.ball.vy = Math.sin(angle) * power;
      g.ball.vz = superCharged ? 135 : 65 + Math.min(60, power * 0.06);
      g.ball.spin = spin;
      g.ball.superCharged = superCharged;
      g.ball.lastTouchTeam = unit.team;
      unit.recoil = 1;
      if (superCharged) {
        g.hitStop = 0.048;
        g.cameraShake = Math.max(g.cameraShake, 0.72);
        g.blasts.push({ x: g.ball.x, y: g.ball.y, radius: 95, age: 0, maxAge: 0.34, color: '#fbbf24' });
        g.floaters.push({ x: unit.x, y: unit.y - 36, text: 'MEGA STRIKE!', color: '#fde047', life: 0.95, big: true });
      } else {
        g.cameraShake = Math.max(g.cameraShake, 0.24);
      }
      playSfx('kick_shot');
    };

    const doDash = () => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'playing' || g.goalFreezeTimer > 0) return;
      const p = g.units[0];
      if (p.dashCd > 0 || p.stunTimer > 0) return;
      const keys = keysRef.current;
      let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
      if (joystickRef.current.active) {
        dx = joystickRef.current.dx;
        dy = joystickRef.current.dy;
      }
      const len = Math.hypot(dx, dy);
      if (len > 0.1) {
        p.dashDirX = dx / len;
        p.dashDirY = dy / len;
      } else {
        const a = Math.atan2(g.aimY - p.y, g.aimX - p.x);
        p.dashDirX = Math.cos(a);
        p.dashDirY = Math.sin(a);
      }
      p.dashTimer = 0.22;
      const speedSurge = g.activeOverdrive === 'speed_surge' && g.overdriveTimer > 0;
      p.dashCd = speedSurge ? 0.55 : Math.max(0.85, 1.55 - g.gearSpeed * 0.032);
      playSfx('dash');

      // Shockwave Tackle overdrive burst!
      if (g.activeOverdrive === 'shockwave_tackle' && g.overdriveTimer > 0) {
        g.activeOverdrive = null;
        g.overdriveTimer = 0;
        g.cameraShake = Math.max(g.cameraShake, 0.75);
        g.hitStop = 0.045;
        g.blasts.push({ x: p.x, y: p.y, radius: 175, age: 0, maxAge: 0.42, color: '#f472b6' });
        g.floaters.push({ x: p.x, y: p.y - 34, text: 'SHOCKWAVE TACKLE!', color: '#f472b6', life: 1.0, big: true });
        for (const r of g.units) {
          if (r.team !== 'rival') continue;
          const dist = Math.hypot(r.x - p.x, r.y - p.y);
          if (dist < 185) {
            const a = Math.atan2(r.y - p.y, r.x - p.x);
            r.vx = Math.cos(a) * 520;
            r.vy = Math.sin(a) * 520;
            r.stunTimer = 1.25;
            if (g.ball.ownerId === r.id) {
              g.ball.ownerId = p.id;
              g.ball.stealCd = 0.35;
              g.score += 60;
            }
          }
        }
        playSfx('explosion');
      }
    };

    const doPassOrCall = () => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'playing' || g.goalFreezeTimer > 0) return;
      const p = g.units[0];
      const wingmen = g.units.filter((u) => u.team === 'player' && !u.isHuman);

      // Case 1: Player holds the ball -> crisp Snap-Pass to best open Wingman!
      if (g.ball.ownerId === p.id) {
        let bestW = wingmen[0];
        let bestScore = -9999;
        for (const w of wingmen) {
          const forwardBonus = w.x * 0.4;
          const distPenalty = Math.abs(Math.hypot(w.x - p.x, w.y - p.y) - 260) * 0.35;
          const s = forwardBonus - distPenalty;
          if (s > bestScore) {
            bestScore = s;
            bestW = w;
          }
        }
        if (bestW) {
          const leadX = bestW.x + bestW.vx * 0.25;
          const leadY = bestW.y + bestW.vy * 0.25;
          const angle = Math.atan2(leadY - g.ball.y, leadX - g.ball.x);
          kickBall(g, p, angle, 640, 0, false);
          g.floaters.push({ x: p.x, y: p.y - 26, text: `PASS → ${bestW.sprite.name.split(' ')[0]}`, color: '#67e8f9', life: 0.75 });
        }
        return;
      }

      // Case 2: Wingman holds the ball -> Pass back to Player OR if near Rival Goal, One-Timer Shoot!
      const wmCarrier = wingmen.find((w) => g.ball.ownerId === w.id);
      if (wmCarrier) {
        if (wmCarrier.x > ARENA_W * 0.63) {
          const aimGoalY = GOAL_TOP + 40 + g.rng() * (GOAL_BOTTOM - GOAL_TOP - 80);
          const angle = Math.atan2(aimGoalY - wmCarrier.y, PITCH_RIGHT + 20 - wmCarrier.x);
          kickBall(g, wmCarrier, angle, 790, (wmCarrier.vy / 240) * 1.4, false);
          g.floaters.push({ x: wmCarrier.x, y: wmCarrier.y - 28, text: 'ONE-TIMER!', color: '#fde047', life: 0.85 });
        } else {
          const angle = Math.atan2(p.y + p.vy * 0.2 - wmCarrier.y, p.x + p.vx * 0.2 - wmCarrier.x);
          kickBall(g, wmCarrier, angle, 620, 0, false);
          g.floaters.push({ x: wmCarrier.x, y: wmCarrier.y - 28, text: 'RETURN PASS!', color: '#67e8f9', life: 0.75 });
        }
        return;
      }

      // Case 3: Loose ball nearby -> Quick Snap-Kick toward aim!
      if (Math.hypot(g.ball.x - p.x, g.ball.y - p.y) < 62 && g.ball.stealCd <= 0) {
        const angle = Math.atan2(g.aimY - p.y, g.aimX - p.x);
        kickBall(g, p, angle, 610, 0, false);
      }
    };

    const beginCharge = () => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'playing') return;
      g.chargingShot = true;
    };

    const releaseCharge = () => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'playing') return;
      const charge = g.chargeLevel;
      g.chargingShot = false;
      g.chargeLevel = 0;

      const p = g.units[0];
      const wingmen = g.units.filter((u) => u.team === 'player' && !u.isHuman);
      const wmCarrier = wingmen.find((w) => g.ball.ownerId === w.id);

      if (g.ball.ownerId === p.id || (!g.ball.ownerId && Math.hypot(g.ball.x - p.x, g.ball.y - p.y) < 64)) {
        const angle = g.hasCursorAim
          ? Math.atan2(g.aimY - p.y, g.aimX - p.x)
          : Math.atan2(ARENA_H * 0.5 - p.y, PITCH_RIGHT - p.x);
        const mega = g.activeOverdrive === 'mega_strike' && g.overdriveTimer > 0;
        if (mega) {
          g.activeOverdrive = null;
          g.overdriveTimer = 0;
        }
        const power = (520 + charge * 440) * (mega ? 1.48 : 1);
        // Curve ball perpendicular to hero lateral motion!
        const lateral = -Math.sin(angle) * p.vx + Math.cos(angle) * p.vy;
        const spin = Math.max(-2.6, Math.min(2.6, (lateral / 220) * (0.85 + charge * 1.4)));
        kickBall(g, p, angle, power, spin, mega || charge > 0.82);
        return;
      }

      // If Wingman holds the ball and player taps Shoot -> Command Wingman Strike!
      if (wmCarrier) {
        const aimGoalY = GOAL_TOP + 35 + g.rng() * (GOAL_BOTTOM - GOAL_TOP - 70);
        const angle = Math.atan2(aimGoalY - wmCarrier.y, PITCH_RIGHT + 20 - wmCarrier.x);
        kickBall(g, wmCarrier, angle, 740 + charge * 180, (wmCarrier.vy / 250) * 1.2, charge > 0.7);
        g.floaters.push({ x: wmCarrier.x, y: wmCarrier.y - 30, text: 'SQUAD STRIKE!', color: '#fde047', life: 0.9 });
      }
    };

    actionsRef.current = {
      triggerDash: doDash,
      triggerPassOrCall: doPassOrCall,
      beginCharge,
      releaseCharge,
    };

    const scoreGoal = (g: NonNullable<typeof gameRef.current>, scoringTeam: 'player' | 'rival') => {
      if (scoringTeam === 'player') {
        g.playerGoals += 1;
        g.totalGoalsRun += 1;
        g.score += 280 * g.tier;
        g.bannerText = g.overtime ? '⚡ GOLDEN GOAL VICTORY!' : '⚽ STARFALL GOAL! +1';
        g.goalFlashTeam = 'player';
        playSfx('goal_horn');
      } else {
        g.rivalGoals += 1;
        g.bannerText = '🚨 RIVAL GOAL!';
        g.goalFlashTeam = 'rival';
        playSfx('hit');
      }
      g.bannerTimer = 2.0;
      g.goalFlashTimer = 1.6;
      g.goalFreezeTimer = 1.45;
      g.cameraShake = 0.85;
      g.blasts.push({
        x: scoringTeam === 'player' ? PITCH_RIGHT : PITCH_LEFT,
        y: g.ball.y,
        radius: 170,
        age: 0,
        maxAge: 0.55,
        color: scoringTeam === 'player' ? '#22d3ee' : '#fb7185',
      });

      // Sudden-death overtime finishes immediately on next goal!
      if (g.overtime) {
        if (scoringTeam === 'player') {
          handleMatchWin(g);
        } else {
          finishGauntletRun(false);
        }
        return;
      }

      resetPositionsForKickoff(g);
    };

    const handleMatchWin = (g: NonNullable<typeof gameRef.current>) => {
      g.matchesWon += 1;
      const spec = CHAMPIONSHIP_TIERS[Math.min(CHAMPIONSHIP_TIERS.length - 1, g.tier - 1)];
      g.score += 360 * g.tier + (g.playerGoals - g.rivalGoals) * 90;

      // Grant Boss Trophy Core + Champion gear roll on Tier 2 & Tier 3 victories!
      if (g.tier >= 2) {
        const loot = grantBossEncounterLoot('starfall-blitz', spec.squadName, g.tier, 0, false);
        setTierLoot(loot);
        g.unbankedCrates.push(g.tier >= 3 ? 'holo_gold' : 'rare');
      } else {
        g.unbankedCrates.push('common');
      }

      if (g.tier >= 3) {
        // Swept the full 3-Tier Championship Gauntlet! Auto-bank 100% safely!
        finishGauntletRun(true);
        return;
      }

      phaseRef.current = 'tier_clear';
      playSfx('levelup');
      setHud((prev) => ({
        ...prev,
        phase: 'tier_clear',
        matchesWon: g.matchesWon,
        playerGoals: g.playerGoals,
        rivalGoals: g.rivalGoals,
        totalGoalsRun: g.totalGoalsRun,
        score: g.score,
        riskMultiplier: getTierRiskMultiplier(g.tier + 1),
        unbankedCrates: [...g.unbankedCrates],
      }));
    };

    const step = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const g = gameRef.current;

      if (g && phaseRef.current === 'playing') {
        g.elapsed += rawDt;
        if (g.cameraShake > 0) g.cameraShake = Math.max(0, g.cameraShake - rawDt * 2.8);
        if (g.goalFlashTimer > 0) g.goalFlashTimer = Math.max(0, g.goalFlashTimer - rawDt);
        if (g.bannerTimer > 0) {
          g.bannerTimer = Math.max(0, g.bannerTimer - rawDt);
          if (g.bannerTimer === 0) g.bannerText = '';
        }

        if (g.hitStop > 0) {
          g.hitStop = Math.max(0, g.hitStop - rawDt);
        } else {
          const dt = rawDt;
          const spec = CHAMPIONSHIP_TIERS[Math.min(CHAMPIONSHIP_TIERS.length - 1, g.tier - 1)];

          // Match Clock & Overtime check
          if (g.goalFreezeTimer > 0) {
            g.goalFreezeTimer = Math.max(0, g.goalFreezeTimer - dt);
          } else {
            if (!g.overtime) {
              g.timeLeft = Math.max(0, g.timeLeft - dt);
              if (g.timeLeft <= 0) {
                if (g.playerGoals > g.rivalGoals) {
                  handleMatchWin(g);
                } else if (g.rivalGoals > g.playerGoals) {
                  finishGauntletRun(false);
                } else {
                  g.overtime = true;
                  g.bannerText = '⚡ SUDDEN DEATH OVERTIME — NEXT GOAL WINS!';
                  g.bannerTimer = 2.6;
                  resetPositionsForKickoff(g);
                  playSfx('whistle');
                }
              }
            }
          }

          if (phaseRef.current === 'playing' && g.goalFreezeTimer <= 0) {
            // Rotate arena hazards every 24s
            g.hazardTimer -= dt;
            if (g.hazardTimer <= 0) {
              g.hazardTimer = 24;
              g.hazardIndex = (g.hazardIndex + 1) % 3;
              const order: StarfallHazardKind[] = ['boost_strips', 'laser_gates', 'gravity_well'];
              g.hazardKind = order[g.hazardIndex];
              g.bannerText = `${HAZARD_META[g.hazardKind].icon} ${HAZARD_META[g.hazardKind].label}`;
              g.bannerTimer = 2.2;
            }

            // Overdrive center orb timer
            if (g.overdriveTimer > 0) {
              g.overdriveTimer = Math.max(0, g.overdriveTimer - dt);
              if (g.overdriveTimer === 0) g.activeOverdrive = null;
            }
            if (!g.overdriveOrb.active) {
              g.overdriveSpawnCd -= dt;
              if (g.overdriveSpawnCd <= 0) {
                const kinds: OverdriveOrbKind[] = [
                  'hyper_magnet',
                  'shockwave_tackle',
                  'mega_strike',
                  'speed_surge',
                ];
                g.overdriveOrb = {
                  active: true,
                  kind: kinds[Math.floor(g.rng() * kinds.length)],
                  x: ARENA_W * 0.5,
                  y: ARENA_H * 0.5,
                };
              }
            }

            // Bonus pitch Shard / Token pickups (Mining gear synergy!)
            g.pickupSpawnCd -= dt;
            if (g.pickupSpawnCd <= 0 && g.pickups.length < 3) {
              g.pickupSpawnCd = Math.max(4.5, 9.5 - g.gearMining * 0.25);
              g.pickups.push({
                id: `pk-${Math.floor(g.elapsed * 1000)}-${Math.floor(g.rng() * 99)}`,
                x: 240 + g.rng() * (ARENA_W - 480),
                y: 120 + g.rng() * (ARENA_H - 240),
                kind: g.rng() < 0.58 ? 'shard' : 'token',
                life: 16,
              });
            }
            for (let i = g.pickups.length - 1; i >= 0; i--) {
              g.pickups[i].life -= dt;
              if (g.pickups[i].life <= 0) g.pickups.splice(i, 1);
            }

            // Shot charge ramp
            if (g.chargingShot) {
              g.chargeLevel = Math.min(1, g.chargeLevel + dt * 1.45);
            } else {
              g.chargeLevel = Math.max(0, g.chargeLevel - dt * 4);
            }

            // Update all 6 units (Player + 2 Geared Wingmen + 3 Rival AI Archetypes)
            const p = g.units[0];
            for (const u of g.units) {
              if (u.dashCd > 0) u.dashCd = Math.max(0, u.dashCd - dt);
              if (u.stunTimer > 0) u.stunTimer = Math.max(0, u.stunTimer - dt);
              if (u.recoil > 0) u.recoil = Math.max(0, u.recoil - dt * 5);

              const baseSpd =
                u.team === 'player'
                  ? 258 + u.speedBonus * 4.5 + (u.isHuman && g.activeOverdrive === 'speed_surge' ? 92 : 0)
                  : (238 + u.speedBonus * 3.8) * spec.aiSpeedMult;
              const carryPenalty = g.ball.ownerId === u.id ? 0.91 : 1.0;

              if (u.stunTimer > 0) {
                u.vx *= Math.max(0, 1 - dt * 5.2);
                u.vy *= Math.max(0, 1 - dt * 5.2);
              } else if (u.dashTimer > 0) {
                u.dashTimer = Math.max(0, u.dashTimer - dt);
                u.vx = u.dashDirX * baseSpd * 2.25;
                u.vy = u.dashDirY * baseSpd * 2.25;
                if (u.isHuman && Math.floor(g.elapsed * 32) % 2 === 0) {
                  g.dashGhosts.push({ x: u.x, y: u.y, life: 0.25 });
                }
              } else if (u.isHuman) {
                const keys = keysRef.current;
                let ix =
                  (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
                  (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
                let iy =
                  (keys.has('s') || keys.has('arrowdown') ? 1 : 0) -
                  (keys.has('w') || keys.has('arrowup') ? 1 : 0);
                if (joystickRef.current.active) {
                  ix = joystickRef.current.dx;
                  iy = joystickRef.current.dy;
                }
                const nextV = stepSmoothVelocity(u.vx, u.vy, ix, iy, baseSpd * carryPenalty, dt, 14, 11);
                u.vx = nextV.vx;
                u.vy = nextV.vy;
                if (Math.hypot(u.vx, u.vy) > 15) {
                  g.walkPhase += dt * 11;
                }
              } else {
                // Smart AI for Wingmen & 3 Rival Archetypes!
                let tx = u.homeX;
                let ty = u.homeY;
                const ballOwner = g.units.find((o) => o.id === g.ball.ownerId) ?? null;

                if (u.team === 'player') {
                  // Geared Sanctuary Wingman AI
                  if (g.ball.ownerId === u.id) {
                    // Drive toward Rival Goal and shoot or cross!
                    tx = PITCH_RIGHT - 130;
                    ty = ARENA_H * 0.5 + (u.role === 'striker' ? -70 : 70);
                    if (u.x > ARENA_W * 0.72 && g.rng() < dt * 2.1) {
                      const aimY = GOAL_TOP + 36 + g.rng() * (GOAL_BOTTOM - GOAL_TOP - 72);
                      kickBall(g, u, Math.atan2(aimY - u.y, PITCH_RIGHT + 20 - u.x), 740, 0.5, false);
                    }
                  } else if (ballOwner?.team === 'player') {
                    // Make intelligent attacking runs into open wing lanes!
                    tx = Math.min(PITCH_RIGHT - 165, Math.max(360, g.ball.x + (u.role === 'striker' ? 210 : 85)));
                    ty = u.role === 'striker' ? 195 : 525;
                  } else {
                    // Press ball or hold defensive sweep!
                    const dBall = Math.hypot(g.ball.x - u.x, g.ball.y - u.y);
                    const pDist = Math.hypot(g.ball.x - p.x, g.ball.y - p.y);
                    if (u.role === 'striker' || dBall < pDist - 60) {
                      tx = g.ball.x;
                      ty = g.ball.y;
                    } else {
                      tx = Math.max(PITCH_LEFT + 115, Math.min(540, g.ball.x - 140));
                      ty = ARENA_H * 0.5 + (g.ball.y - ARENA_H * 0.5) * 0.58;
                    }
                  }
                } else {
                  // Rival Squad Archetypes: Striker, Enforcer, Interceptor
                  if (g.ball.ownerId === u.id) {
                    tx = PITCH_LEFT + 110;
                    ty = ARENA_H * 0.5 + Math.sin(g.elapsed * 2 + (u.role === 'striker' ? 0 : 2)) * 90;
                    if (u.x < ARENA_W * 0.34 && g.rng() < dt * (1.8 * spec.aiAggression)) {
                      const aimY = GOAL_TOP + 35 + g.rng() * (GOAL_BOTTOM - GOAL_TOP - 70);
                      kickBall(
                        g,
                        u,
                        Math.atan2(aimY - u.y, PITCH_LEFT - 20 - u.x),
                        650 + g.tier * 55,
                        (g.rng() - 0.5) * 1.4,
                        g.tier >= 3 && g.rng() < 0.35
                      );
                    }
                  } else if (u.role === 'striker') {
                    tx = g.ball.x;
                    ty = g.ball.y;
                    // Rival Striker occasionally dashes at ball carrier!
                    if (ballOwner?.team === 'player' && u.dashCd <= 0 && Math.hypot(ballOwner.x - u.x, ballOwner.y - u.y) < 165) {
                      const a = Math.atan2(ballOwner.y - u.y, ballOwner.x - u.x);
                      u.dashDirX = Math.cos(a);
                      u.dashDirY = Math.sin(a);
                      u.dashTimer = 0.18;
                      u.dashCd = Math.max(2.1, 3.2 - g.tier * 0.35);
                    }
                  } else if (u.role === 'enforcer') {
                    // Press human player or ball aggressively
                    if (ballOwner?.team === 'player') {
                      tx = ballOwner.x;
                      ty = ballOwner.y;
                    } else {
                      tx = Math.max(ARENA_W * 0.42, g.ball.x + 110);
                      ty = Math.max(150, Math.min(ARENA_H - 150, g.ball.y));
                    }
                  } else {
                    // Interceptor / Sweeper defends Rival Goal lane
                    tx = Math.min(PITCH_RIGHT - 85, Math.max(ARENA_W * 0.66, g.ball.x + 160));
                    ty = Math.max(GOAL_TOP - 25, Math.min(GOAL_BOTTOM + 25, g.ball.y));
                  }
                }

                const dtx = tx - u.x;
                const dty = ty - u.y;
                const dist = Math.hypot(dtx, dty);
                const ix = dist > 14 ? dtx / dist : 0;
                const iy = dist > 14 ? dty / dist : 0;
                const nextV = stepSmoothVelocity(u.vx, u.vy, ix, iy, baseSpd * carryPenalty, dt, 10, 9);
                u.vx = nextV.vx;
                u.vy = nextV.vy;
              }

              // Apply active Arena Hazards to units
              if (g.hazardKind === 'boost_strips') {
                if (u.x > 420 && u.x < 860 && (Math.abs(u.y - 148) < 36 || Math.abs(u.y - 572) < 36)) {
                  u.vx += (u.facing >= 0 ? 1 : -1) * 460 * dt;
                }
              } else if (g.hazardKind === 'gravity_well') {
                const gx = ARENA_W * 0.5 - u.x;
                const gy = ARENA_H * 0.5 - u.y;
                const gd = Math.hypot(gx, gy);
                if (gd > 24 && gd < 165) {
                  u.vx += (gx / gd) * 185 * dt;
                  u.vy += (gy / gd) * 185 * dt;
                }
              } else if (g.hazardKind === 'laser_gates') {
                if (
                  Math.abs(u.x - ARENA_W * 0.5) < 16 &&
                  ((u.y > 145 && u.y < 260) || (u.y > 460 && u.y < 575))
                ) {
                  u.vx = -Math.sign(u.vx || 1) * 260;
                  u.stunTimer = Math.max(u.stunTimer, 0.35);
                }
              }

              u.x += u.vx * dt;
              u.y += u.vy * dt;
              if (Math.abs(u.vx) > 12) u.facing = u.vx >= 0 ? 1 : -1;

              // Keep units inside pitch walls
              u.x = Math.max(PITCH_LEFT + 22, Math.min(PITCH_RIGHT - 22, u.x));
              u.y = Math.max(PITCH_TOP + 22, Math.min(PITCH_BOTTOM - 22, u.y));

              // Bounce bumpers solid collision for units
              for (const b of g.bumpers) {
                const dx = u.x - b.x;
                const dy = u.y - b.y;
                const d = Math.hypot(dx, dy);
                const minD = b.r + 22;
                if (d > 0.01 && d < minD) {
                  u.x = b.x + (dx / d) * minD;
                  u.y = b.y + (dy / d) * minD;
                }
              }

              // Unit-to-unit Dash Tackles!
              if (u.dashTimer > 0) {
                for (const other of g.units) {
                  if (other.team === u.team || other.stunTimer > 0) continue;
                  const dist = Math.hypot(other.x - u.x, other.y - u.y);
                  if (dist < 42) {
                    const a = Math.atan2(other.y - u.y, other.x - u.x);
                    const knock = 380 + u.defenseBonus * 14 - other.defenseBonus * 6;
                    other.vx = Math.cos(a) * Math.max(220, knock);
                    other.vy = Math.sin(a) * Math.max(220, knock);
                    other.stunTimer = Math.max(0.45, 0.88 - other.defenseBonus * 0.02);
                    if (g.ball.ownerId === other.id) {
                      g.ball.ownerId = u.id;
                      g.ball.stealCd = 0.35;
                      if (u.team === 'player') {
                        g.score += 55;
                        g.floaters.push({ x: u.x, y: u.y - 30, text: 'STEAL! +55', color: '#22d3ee', life: 0.85 });
                      }
                    }
                    g.cameraShake = Math.max(g.cameraShake, 0.32);
                    playSfx('hit');
                  }
                }
              }
            }

            // Overdrive Orb pickup (Player team collects!)
            if (g.overdriveOrb.active) {
              for (const u of g.units) {
                if (u.team !== 'player') continue;
                if (Math.hypot(u.x - g.overdriveOrb.x, u.y - g.overdriveOrb.y) < 42) {
                  const kind = g.overdriveOrb.kind;
                  g.overdriveOrb.active = false;
                  g.overdriveSpawnCd = Math.max(8, 13.5 - g.gearWarmth * 0.25);
                  g.activeOverdrive = kind;
                  g.overdriveTimer = 8.0 + g.gearWarmth * 0.2;
                  g.score += 75;
                  g.floaters.push({
                    x: u.x,
                    y: u.y - 38,
                    text: `${OVERDRIVE_META[kind].icon} ${OVERDRIVE_META[kind].label.toUpperCase()}!`,
                    color: OVERDRIVE_META[kind].color,
                    life: 1.25,
                    big: true,
                  });
                  playSfx('boon_pick');
                  break;
                }
              }
            }

            // Bonus Pitch Shard / Token Pickups (Mining gear!)
            for (let i = g.pickups.length - 1; i >= 0; i--) {
              const pk = g.pickups[i];
              let collected = false;
              for (const u of g.units) {
                if (u.team !== 'player') continue;
                if (Math.hypot(u.x - pk.x, u.y - pk.y) < 38) {
                  collected = true;
                  if (pk.kind === 'shard') {
                    g.shardsPicked += 8;
                    g.score += 65;
                    g.floaters.push({ x: pk.x, y: pk.y - 20, text: '+8 SHARDS', color: '#67e8f9', life: 0.9 });
                  } else {
                    g.tokensPicked += 4;
                    g.score += 50;
                    awardVibeTokens(4);
                    g.floaters.push({ x: pk.x, y: pk.y - 20, text: '+4 TOKENS', color: '#fde047', life: 0.9 });
                  }
                  playSfx('coin');
                  break;
                }
              }
              if (collected) g.pickups.splice(i, 1);
            }

            // Update Ball Physics + Magnus Curve Spin + Bumpers + Goals
            if (g.ball.stealCd > 0) g.ball.stealCd = Math.max(0, g.ball.stealCd - dt);
            const carrier = g.ball.ownerId ? g.units.find((u) => u.id === g.ball.ownerId) ?? null : null;

            if (carrier && carrier.stunTimer <= 0) {
              const aimA = carrier.isHuman && g.hasCursorAim
                ? Math.atan2(g.aimY - carrier.y, g.aimX - carrier.x)
                : Math.hypot(carrier.vx, carrier.vy) > 15
                  ? Math.atan2(carrier.vy, carrier.vx)
                  : carrier.team === 'player'
                    ? 0
                    : Math.PI;
              const targetBx = carrier.x + Math.cos(aimA) * 26;
              const targetBy = carrier.y + Math.sin(aimA) * 26;
              g.ball.x += (targetBx - g.ball.x) * Math.min(1, dt * 18);
              g.ball.y += (targetBy - g.ball.y) * Math.min(1, dt * 18);
              g.ball.z = Math.max(0, g.ball.z - dt * 120);
              g.ball.vx = carrier.vx;
              g.ball.vy = carrier.vy;
              g.ball.spin = 0;
              g.ball.superCharged = false;
              g.ball.lastTouchTeam = carrier.team;
            } else {
              if (carrier && carrier.stunTimer > 0) g.ball.ownerId = null;

              // Hyper-Magnet overdrive gently bends loose ball toward Player!
              if (g.activeOverdrive === 'hyper_magnet' && g.overdriveTimer > 0 && !g.ball.ownerId) {
                const dx = p.x - g.ball.x;
                const dy = p.y - g.ball.y;
                const d = Math.hypot(dx, dy);
                if (d > 10 && d < 260) {
                  g.ball.vx += (dx / d) * 620 * dt;
                  g.ball.vy += (dy / d) * 620 * dt;
                }
              }

              // Magnus curve spin acceleration
              if (Math.abs(g.ball.spin) > 0.04) {
                const curVx = g.ball.vx;
                const curVy = g.ball.vy;
                g.ball.vx += -curVy * g.ball.spin * dt * 1.15;
                g.ball.vy += curVx * g.ball.spin * dt * 1.15;
                g.ball.spin *= Math.max(0, 1 - dt * 1.3);
              }

              // Arena hazard effects on ball
              if (g.hazardKind === 'gravity_well') {
                const gx = ARENA_W * 0.5 - g.ball.x;
                const gy = ARENA_H * 0.5 - g.ball.y;
                const gd = Math.hypot(gx, gy);
                if (gd > 18 && gd < 190) {
                  g.ball.vx += (gx / gd) * 260 * dt;
                  g.ball.vy += (gy / gd) * 260 * dt;
                }
              } else if (g.hazardKind === 'laser_gates') {
                if (
                  Math.abs(g.ball.x - ARENA_W * 0.5) < 16 &&
                  ((g.ball.y > 145 && g.ball.y < 260) || (g.ball.y > 460 && g.ball.y < 575))
                ) {
                  g.ball.vx = -g.ball.vx * 1.08;
                  g.ball.x += Math.sign(g.ball.vx || 1) * 18;
                  playSfx('ui_click');
                }
              }

              g.ball.x += g.ball.vx * dt;
              g.ball.y += g.ball.vy * dt;
              g.ball.z += g.ball.vz * dt;
              g.ball.vz -= 420 * dt;
              if (g.ball.z <= 0) {
                g.ball.z = 0;
                if (Math.abs(g.ball.vz) > 45) g.ball.vz = -g.ball.vz * 0.55;
                else g.ball.vz = 0;
              }
              const friction = Math.max(0, 1 - dt * 1.15);
              g.ball.vx *= friction;
              g.ball.vy *= friction;

              // Plasma ball trail when fast
              if (Math.hypot(g.ball.vx, g.ball.vy) > 360) {
                g.ballTrail.push({ x: g.ball.x, y: g.ball.y, z: g.ball.z, life: 0.34 });
                if (g.ballTrail.length > 10) g.ballTrail.shift();
              }

              // Top/Bottom walls
              if (g.ball.y < PITCH_TOP + 16) {
                g.ball.y = PITCH_TOP + 16;
                g.ball.vy = Math.abs(g.ball.vy) * 0.86;
              } else if (g.ball.y > PITCH_BOTTOM - 16) {
                g.ball.y = PITCH_BOTTOM - 16;
                g.ball.vy = -Math.abs(g.ball.vy) * 0.86;
              }

              // Goal Checks vs Side Walls!
              const inGoalMouth = g.ball.y > GOAL_TOP + 10 && g.ball.y < GOAL_BOTTOM - 10;
              if (g.ball.x < PITCH_LEFT + 14) {
                if (inGoalMouth) {
                  scoreGoal(g, 'rival');
                } else {
                  g.ball.x = PITCH_LEFT + 14;
                  g.ball.vx = Math.abs(g.ball.vx) * 0.86;
                }
              } else if (g.ball.x > PITCH_RIGHT - 14) {
                if (inGoalMouth) {
                  scoreGoal(g, 'player');
                } else {
                  g.ball.x = PITCH_RIGHT - 14;
                  g.ball.vx = -Math.abs(g.ball.vx) * 0.86;
                }
              }

              // Neon Elastic Bounce Bumpers!
              for (const b of g.bumpers) {
                if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.2);
                const dx = g.ball.x - b.x;
                const dy = g.ball.y - b.y;
                const d = Math.hypot(dx, dy);
                const minD = b.r + 16;
                if (d > 0.01 && d < minD) {
                  const nx = dx / d;
                  const ny = dy / d;
                  g.ball.x = b.x + nx * minD;
                  g.ball.y = b.y + ny * minD;
                  const dot = g.ball.vx * nx + g.ball.vy * ny;
                  g.ball.vx = (g.ball.vx - 2 * dot * nx) * 1.18 + nx * 90;
                  g.ball.vy = (g.ball.vy - 2 * dot * ny) * 1.18 + ny * 90;
                  b.flash = 1.0;
                  g.cameraShake = Math.max(g.cameraShake, 0.25);
                  playSfx('coin');
                }
              }

              // Ball Pickup / Interception by units
              if (g.ball.stealCd <= 0 && phaseRef.current === 'playing') {
                for (const u of g.units) {
                  if (u.stunTimer > 0) continue;
                  const pickupR = u.isHuman && g.activeOverdrive === 'hyper_magnet' ? 46 : 33;
                  if (Math.hypot(u.x - g.ball.x, u.y - g.ball.y) < pickupR) {
                    g.ball.ownerId = u.id;
                    g.ball.stealCd = 0.2;
                    g.ball.superCharged = false;
                    g.ball.lastTouchTeam = u.team;
                    break;
                  }
                }
              }
            }

            // Decay bumper flashes even when ball is carried
            for (const b of g.bumpers) {
              if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.2);
            }

            // Decay FX
            for (let i = g.ballTrail.length - 1; i >= 0; i--) {
              g.ballTrail[i].life -= dt;
              if (g.ballTrail[i].life <= 0) g.ballTrail.splice(i, 1);
            }
            for (let i = g.dashGhosts.length - 1; i >= 0; i--) {
              g.dashGhosts[i].life -= dt;
              if (g.dashGhosts[i].life <= 0) g.dashGhosts.splice(i, 1);
            }
            for (let i = g.blasts.length - 1; i >= 0; i--) {
              g.blasts[i].age += dt;
              if (g.blasts[i].age >= g.blasts[i].maxAge) g.blasts.splice(i, 1);
            }
            for (let i = g.floaters.length - 1; i >= 0; i--) {
              g.floaters[i].life -= dt;
              g.floaters[i].y -= dt * 36;
              if (g.floaters[i].life <= 0) g.floaters.splice(i, 1);
            }
          }

          // Sync 3D Bridge Snapshot
          const p = g.units[0];
          const bRef = bridgeRef.current;
          if (bRef) {
            bRef.elapsed = g.elapsed;
            bRef.cameraShake = g.cameraShake;
            bRef.aimX = g.aimX;
            bRef.aimY = g.aimY;
            bRef.showAimReticle = g.hasCursorAim;
            bRef.tier = g.tier;
            bRef.hazardKind = g.hazardKind;
            bRef.goalFlashTeam = g.goalFlashTeam;
            bRef.goalFlashTimer = g.goalFlashTimer;
            bRef.player = {
              x: p.x,
              y: p.y,
              vx: p.vx,
              vy: p.vy,
              facing: p.facing,
              aimAngle: Math.atan2(g.aimY - p.y, g.aimX - p.x),
              walkPhase: g.walkPhase,
              muzzleFlash: 0,
              dashing: p.dashTimer > 0,
              hitFlash: p.stunTimer > 0 ? 0.6 : 0,
              recoil: p.recoil,
              speedNorm: Math.min(1.5, Math.hypot(p.vx, p.vy) / 260),
              chargeLevel: g.chargeLevel,
              victory: g.goalFlashTeam === 'player' && g.goalFlashTimer > 0.2,
            };
            bRef.ball = {
              x: g.ball.x,
              y: g.ball.y,
              z: g.ball.z,
              vx: g.ball.vx,
              vy: g.ball.vy,
              spin: g.ball.spin,
              superCharged: g.ball.superCharged,
              ownerTeam: g.ball.ownerId
                ? g.ball.ownerId === 'player' || g.ball.ownerId.startsWith('wm-')
                  ? 'player'
                  : 'rival'
                : 'none',
            };
            bRef.ballTrail = g.ballTrail;
            bRef.bumpers = g.bumpers;
            bRef.overdriveOrb = g.overdriveOrb;
            bRef.pickups = g.pickups;
            bRef.blasts = g.blasts;
            bRef.dashGhosts = g.dashGhosts;
            bRef.wingmen = g.units
              .filter((u) => u.team === 'player' && !u.isHuman)
              .map((u) => ({
                id: u.id,
                sprite: u.sprite,
                img: u.img,
                x: u.x,
                y: u.y,
                facing: u.facing,
                loadout: u.loadout,
                ringRgb: g.ball.ownerId === u.id ? [2.8, 2.25, 0.45] : [0.4, 2.35, 1.9],
                dazed: u.stunTimer > 0,
                recoil: u.recoil,
                speedNorm: Math.min(1.4, Math.hypot(u.vx, u.vy) / 250),
                dashing: u.dashTimer > 0,
              }));
            bRef.rivals = g.units
              .filter((u) => u.team === 'rival')
              .map((u) => ({
                id: u.id,
                sprite: u.sprite,
                img: u.img,
                x: u.x,
                y: u.y,
                facing: u.facing,
                loadout: u.loadout,
                ringRgb: g.ball.ownerId === u.id ? [3.1, 1.35, 0.35] : [2.85, 0.45, 0.95],
                dazed: u.stunTimer > 0,
                recoil: u.recoil,
                speedNorm: Math.min(1.4, Math.hypot(u.vx, u.vy) / 250),
                dashing: u.dashTimer > 0,
                battleBrows: true,
              }));
          }

          hudTick += rawDt;
          if (hudTick >= 0.08 && phaseRef.current === 'playing') {
            hudTick = 0;
            const wmCarrier = g.units.some(
              (u) => u.team === 'player' && !u.isHuman && g.ball.ownerId === u.id
            );
            setHud({
              phase: 'playing',
              tier: g.tier,
              matchesWon: g.matchesWon,
              playerGoals: g.playerGoals,
              rivalGoals: g.rivalGoals,
              totalGoalsRun: g.totalGoalsRun,
              score: g.score,
              timeLeft: g.timeLeft,
              overtime: g.overtime,
              hazardKind: g.hazardKind,
              activeOverdrive: g.activeOverdrive,
              overdriveTimer: g.overdriveTimer,
              dashPct: Math.max(0, Math.min(1, 1 - p.dashCd / 1.55)),
              chargePct: g.chargeLevel,
              wingmanHasBall: wmCarrier,
              shardsPicked: g.shardsPicked,
              tokensPicked: g.tokensPicked,
              riskMultiplier: getTierRiskMultiplier(g.tier),
              unbankedCrates: [...g.unbankedCrates],
              bannerText: g.bannerText,
              dailyMode: g.dailyRun,
              extracted: false,
            });
          }
        }
      }

      // Draw crisp 2D Overlay (Tactical Radar, Diegetic Foot Arcs, Floaters, Mobile Thumbstick — OR 2D fallback!)
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const { vw, vh } = syncResponsiveOverlayCanvas(canvas, ctx);
          ctx.clearRect(0, 0, vw, vh);
          const use3d = webglOk && gfxQuality !== '2d' && stage3dReady;

          if (g && phaseRef.current === 'playing') {
            if (!use3d) {
              // Complete crisp 2D Fallback Pitch
              ctx.fillStyle = '#070c1e';
              ctx.fillRect(0, 0, vw, vh);
              const sx = vw / ARENA_W;
              const sy = vh / ARENA_H;
              ctx.strokeStyle = 'rgba(56,189,248,0.55)';
              ctx.lineWidth = 2;
              ctx.strokeRect(PITCH_LEFT * sx, PITCH_TOP * sy, (PITCH_RIGHT - PITCH_LEFT) * sx, (PITCH_BOTTOM - PITCH_TOP) * sy);
              ctx.beginPath();
              ctx.moveTo(vw * 0.5, PITCH_TOP * sy);
              ctx.lineTo(vw * 0.5, PITCH_BOTTOM * sy);
              ctx.stroke();

              // Goals
              ctx.fillStyle = 'rgba(34,211,238,0.28)';
              ctx.fillRect(10, GOAL_TOP * sy, PITCH_LEFT * sx - 10, (GOAL_BOTTOM - GOAL_TOP) * sy);
              ctx.fillStyle = 'rgba(251,113,133,0.28)';
              ctx.fillRect(PITCH_RIGHT * sx, GOAL_TOP * sy, vw - PITCH_RIGHT * sx - 10, (GOAL_BOTTOM - GOAL_TOP) * sy);

              // Bumpers
              for (const b of g.bumpers) {
                ctx.fillStyle = b.flash > 0.1 ? '#fde047' : '#22d3ee';
                ctx.beginPath();
                ctx.arc(b.x * sx, b.y * sy, b.r * sx, 0, Math.PI * 2);
                ctx.fill();
              }

              // Units
              for (const u of g.units) {
                drawArticulatedSpriteWithGear(ctx, u.sprite, u.img, {
                  x: u.x * sx,
                  y: u.y * sy + 14,
                  size: 46,
                  facing: u.facing,
                  elapsed: g.elapsed,
                  walkPhase: g.walkPhase,
                  moving: Math.hypot(u.vx, u.vy) > 12,
                  loadout: u.loadout,
                });
              }

              // Ball
              ctx.fillStyle = g.ball.superCharged ? '#fbbf24' : '#ffffff';
              ctx.beginPath();
              ctx.arc(g.ball.x * sx, g.ball.y * sy, 10, 0, Math.PI * 2);
              ctx.fill();
            }

            // Diegetic Hero Arcs (Dash + Shot Charge + Overdrive)
            const p = g.units[0];
            const proj = use3d ? bridgeRef.current?.projectToNorm?.(p.x, p.y, 0.15) : null;
            const px = proj ? proj.nx * vw : (p.x / ARENA_W) * vw;
            const py = proj ? proj.ny * vh : (p.y / ARENA_H) * vh;
            drawDiegeticHeroArcs(
              ctx,
              px,
              py,
              g.overdriveTimer > 0 ? Math.min(1, g.overdriveTimer / 8) : 1,
              Math.max(0, Math.min(1, 1 - p.dashCd / 1.55)),
              g.overdriveTimer > 0 ? '#c084fc' : '#22d3ee',
              g.chargeLevel
            );

            // Floating goal / steal / overdrive popups
            ctx.textAlign = 'center';
            for (const fl of g.floaters) {
              const fp = use3d ? bridgeRef.current?.projectToNorm?.(fl.x, fl.y, 1.8) : null;
              const fx = fp ? fp.nx * vw : (fl.x / ARENA_W) * vw;
              const fy = fp ? fp.ny * vh : (fl.y / ARENA_H) * vh;
              ctx.save();
              ctx.globalAlpha = Math.max(0, Math.min(1, fl.life * 1.4));
              ctx.font = fl.big ? '900 15px system-ui, sans-serif' : '800 12px system-ui, sans-serif';
              ctx.fillStyle = '#020617';
              ctx.fillText(fl.text, fx + 1, fy + 1);
              ctx.fillStyle = fl.color;
              ctx.fillText(fl.text, fx, fy);
              ctx.restore();
            }

            // Corner Tactical Pitch Radar
            drawTacticalRadarFrame(ctx, vw, ARENA_W, ARENA_H, 'rgba(34, 211, 238, 0.48)', (rx, ry, rw, rh, sx, sy) => {
              // Pitch outline & centerline
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
              ctx.lineWidth = 1;
              ctx.strokeRect(rx + PITCH_LEFT * sx, ry + PITCH_TOP * sy, (PITCH_RIGHT - PITCH_LEFT) * sx, (PITCH_BOTTOM - PITCH_TOP) * sy);
              ctx.beginPath();
              ctx.moveTo(rx + rw * 0.5, ry + PITCH_TOP * sy);
              ctx.lineTo(rx + rw * 0.5, ry + PITCH_BOTTOM * sy);
              ctx.stroke();

              // Overdrive orb
              if (g.overdriveOrb.active) {
                ctx.fillStyle = '#c084fc';
                ctx.beginPath();
                ctx.arc(rx + g.overdriveOrb.x * sx, ry + g.overdriveOrb.y * sy, 3.2, 0, Math.PI * 2);
                ctx.fill();
              }

              // Units
              for (const u of g.units) {
                ctx.fillStyle = u.isHuman ? '#22d3ee' : u.team === 'player' ? '#34d399' : '#fb7185';
                ctx.beginPath();
                ctx.arc(rx + u.x * sx, ry + u.y * sy, u.isHuman ? 3.5 : 2.6, 0, Math.PI * 2);
                ctx.fill();
              }

              // Glowing Ball dot
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(rx + g.ball.x * sx, ry + g.ball.y * sy, 3.2, 0, Math.PI * 2);
              ctx.fill();
            });

            // Mobile floating virtual thumbstick overlay
            drawVirtualJoystickOverlay(ctx, joystickRef.current);
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gfxQuality, webglOk, stage3dReady, dailySpec.scoreBonusMult]);

  const updatePointerAim = (clientX: number, clientY: number) => {
    const el = canvasRef.current;
    const g = gameRef.current;
    if (!el || !g) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    const hit = bridgeRef.current?.raycastToArena?.(nx, ny);
    if (hit) {
      g.aimX = hit.x;
      g.aimY = hit.y;
      g.hasCursorAim = true;
    } else {
      g.aimX = ((clientX - rect.left) / Math.max(1, rect.width)) * ARENA_W;
      g.aimY = ((clientY - rect.top) / Math.max(1, rect.height)) * ARENA_H;
      g.hasCursorAim = true;
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing') return;
    if (e.pointerType === 'touch') {
      const rect = e.currentTarget.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (lx < rect.width * 0.56) {
        beginVirtualJoystick(joystickRef.current, e.pointerId, lx, ly);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      return;
    }
    updatePointerAim(e.clientX, e.clientY);
    if (e.button === 2) {
      actionsRef.current.triggerPassOrCall();
      return;
    }
    pointerDownRef.current = true;
    actionsRef.current.beginCharge();
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing') return;
    if (e.pointerType === 'touch') {
      if (joystickRef.current.active && joystickRef.current.pointerId === e.pointerId) {
        const rect = e.currentTarget.getBoundingClientRect();
        updateVirtualJoystick(joystickRef.current, e.clientX - rect.left, e.clientY - rect.top);
      }
      return;
    }
    updatePointerAim(e.clientX, e.clientY);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      if (joystickRef.current.pointerId === e.pointerId) {
        endVirtualJoystick(joystickRef.current);
      }
      return;
    }
    if (pointerDownRef.current) {
      pointerDownRef.current = false;
      actionsRef.current.releaseCharge();
    }
  };

  const handleSubmitRank = async () => {
    if (submittingRank || !runSummary) return;
    setSubmittingRank(true);
    const res = await submitFlagshipD1Score({
      gameId: 'starfall-blitz',
      rawTag: playerTag,
      score: hud.score,
      spriteId: activeSprite.id,
      preferDaily: hud.dailyMode,
    });
    setRankMsg(res.message);
    setSubmittingRank(false);
  };

  const totalCrates = economy ? getTotalUnopenedBoxes(economy) : 0;
  const starfallBounties = useMemo(() => {
    if (!economy) return [];
    return economy.activeBounties
      .map((ab) => ({ ab, def: BOUNTY_POOL.find((d) => d.id === ab.defId) }))
      .filter((x) => x.def?.targetGameId === 'starfall-blitz');
  }, [economy]);

  const use3dStage = webglOk && gfxQuality !== '2d' && !navigatingAway && !lootOpen;
  const mins = Math.floor(hud.timeLeft / 60);
  const secs = Math.floor(hud.timeLeft % 60);
  const clockStr = hud.overtime ? 'OT' : `${mins}:${secs.toString().padStart(2, '0')}`;
  const currentTierSpec = CHAMPIONSHIP_TIERS[Math.min(2, Math.max(0, hud.tier - 1))];

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-3 rounded-3xl border border-cyan-400/35 bg-[#0a0c1f] p-3 text-slate-100 shadow-[0_0_50px_rgba(34,211,238,0.12)] sm:p-4"
    >
      {/* Top Action Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/45 bg-cyan-500/15 text-lg">
            ⚽
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="font-display text-base font-extrabold tracking-tight text-white sm:text-lg">
                Starfall Blitz 3D
              </h1>
              <span className="rounded-full border border-cyan-400/45 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-cyan-200">
                3v3 Cyber-Arena
              </span>
              {hud.dailyMode && (
                <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                  Daily {dailySpec.dateKey}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold text-indigo-200/75">
              Geared Squad 3v3 · Curved Plasma Strikes · 3-Tier Championship Gauntlet
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSfx('ui_click');
              setWardrobeOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:border-cyan-300/60"
          >
            <Shirt className="h-3.5 w-3.5 text-cyan-300" />
            <span>Gear</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('ui_click');
              const next: GfxQuality = gfxQuality === 'high' ? 'low' : gfxQuality === 'low' ? '2d' : 'high';
              saveGfxQuality(next);
              setGfxQuality(next);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-100 transition hover:bg-white/15"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-300" />
            <span>{gfxQuality === 'high' ? '3D HIGH' : gfxQuality === 'low' ? '3D ECO' : '2D'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSfxOn(toggleSfxEnabled())}
            aria-label="Toggle Sound"
            className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-indigo-100 hover:bg-white/15"
          >
            {sfxOn ? <Volume2 className="h-4 w-4 text-cyan-300" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) containerRef.current?.requestFullscreen?.().catch(() => {});
              else document.exitFullscreen?.().catch(() => {});
            }}
            aria-label="Toggle Fullscreen"
            className="hidden rounded-xl border border-white/15 bg-white/8 p-1.5 text-indigo-100 hover:bg-white/15 sm:inline-flex"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main 16:9 Responsive 3D + 2D HUD Stage */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#050714] sm:aspect-video">
        {/* Lazy-loaded 3D Cyber-Stadium */}
        {use3dStage && (
          <div className="pointer-events-none absolute inset-0">
            <Suspense fallback={null}>
              <StarfallArena3D
                stateRef={bridgeRef}
                quality={gfxQuality}
                onReady={() => setStage3dReady(true)}
              />
            </Suspense>
          </div>
        )}

        {/* Interactive Overlay & Pointer Capture Canvas */}
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className="absolute inset-0 h-full w-full touch-none"
        />

        {/* LIVE MATCH SCOREBOARD HUD */}
        {hud.phase === 'playing' && (
          <>
            <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 flex items-start justify-between gap-2 pr-[124px] sm:pr-[164px]">
              {/* Scoreboard Pill */}
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#090d22]/86 px-3 py-1.5 shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase text-cyan-300">YOU</span>
                  <span className="font-display text-xl font-black text-white">{hud.playerGoals}</span>
                </div>
                <div
                  className={`rounded-lg px-2 py-0.5 font-mono text-xs font-black ${
                    hud.overtime
                      ? 'animate-pulse bg-amber-400 text-slate-950'
                      : hud.timeLeft <= 15
                        ? 'bg-rose-500/80 text-white'
                        : 'bg-white/10 text-indigo-100'
                  }`}
                >
                  {clockStr}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xl font-black text-rose-300">{hud.rivalGoals}</span>
                  <span className="text-[10px] font-extrabold uppercase text-rose-300">CPU</span>
                </div>
              </div>

              {/* Tier + Active Hazard / Overdrive badges */}
              <div className="hidden flex-col items-end gap-1 sm:flex">
                <span className="rounded-xl border border-white/15 bg-[#090d22]/85 px-2.5 py-1 text-[10px] font-extrabold text-cyan-200 backdrop-blur-md">
                  {currentTierSpec.title} · ×{hud.riskMultiplier.toFixed(1)} Shards
                </span>
                <span className="rounded-xl border border-violet-400/35 bg-violet-950/80 px-2.5 py-0.5 text-[10px] font-bold text-violet-200 backdrop-blur-md">
                  {HAZARD_META[hud.hazardKind].icon} {HAZARD_META[hud.hazardKind].label}
                </span>
              </div>
            </div>

            {/* Active Overdrive Indicator */}
            {hud.activeOverdrive && (
              <div className="pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 rounded-full border border-amber-300/60 bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold text-amber-100 shadow-lg backdrop-blur-md">
                {OVERDRIVE_META[hud.activeOverdrive].icon} {OVERDRIVE_META[hud.activeOverdrive].label} ({hud.overdriveTimer.toFixed(1)}s)
              </div>
            )}

            {/* Kickoff / Goal / Hazard Banner */}
            {hud.bannerText && (
              <div className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 rounded-2xl border border-cyan-300/60 bg-[#0b1029]/92 px-5 py-2 text-center font-display text-base font-black text-white shadow-[0_0_32px_rgba(34,211,238,0.4)] backdrop-blur-md sm:text-xl">
                {hud.bannerText}
              </div>
            )}

            {/* Bottom Controls Hint (Desktop) + Dedicated Right-Hand Touch Pads (Mobile & Clickable!) */}
            <div className="pointer-events-none absolute bottom-2.5 left-3 hidden items-center gap-2 rounded-xl border border-white/12 bg-[#090d22]/80 px-3 py-1.5 text-[11px] font-bold text-indigo-100/90 backdrop-blur-md md:flex">
              <span>WASD Move</span>
              <span className="text-white/30">·</span>
              <span>Hold L-Click Curved Strike</span>
              <span className="text-white/30">·</span>
              <span>Q / R-Click {hud.wingmanHasBall ? 'Squad Shoot!' : 'Snap-Pass'}</span>
              <span className="text-white/30">·</span>
              <span>Space Dash Tackle</span>
            </div>

            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  actionsRef.current.triggerPassOrCall();
                }}
                className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl border border-emerald-400/60 bg-emerald-500/25 text-emerald-100 shadow-lg backdrop-blur-md active:scale-95 sm:h-11 sm:w-auto sm:flex-row sm:gap-1.5 sm:px-3"
              >
                <span className="text-base leading-none">↗</span>
                <span className="text-[9px] font-extrabold uppercase sm:text-[11px]">
                  {hud.wingmanHasBall ? 'Call' : 'Pass'}
                </span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  actionsRef.current.beginCharge();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  actionsRef.current.releaseCharge();
                }}
                onPointerLeave={() => {
                  if (hud.chargePct > 0) actionsRef.current.releaseCharge();
                }}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border-2 border-amber-300/80 bg-amber-400/25 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.3)] backdrop-blur-md active:scale-95 sm:h-11 sm:w-auto sm:flex-row sm:gap-1.5 sm:px-3.5"
              >
                <span className="text-lg leading-none">⚽</span>
                <span className="text-[9px] font-extrabold uppercase sm:text-[11px]">Strike</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  actionsRef.current.triggerDash();
                }}
                className={`flex h-12 w-12 flex-col items-center justify-center rounded-2xl border shadow-lg backdrop-blur-md active:scale-95 sm:h-11 sm:w-auto sm:flex-row sm:gap-1.5 sm:px-3 ${
                  hud.dashPct >= 0.98
                    ? 'border-cyan-300/80 bg-cyan-500/30 text-cyan-50'
                    : 'border-white/15 bg-slate-900/65 text-slate-400'
                }`}
              >
                <Zap className="h-4 w-4" />
                <span className="text-[9px] font-extrabold uppercase sm:text-[11px]">Dash</span>
              </button>
            </div>
          </>
        )}

        {/* TITLE / PRE-MATCH DEPLOYMENT OVERLAY */}
        {hud.phase === 'title' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto bg-[#06091a]/86 p-4 backdrop-blur-md">
            <div className="w-full max-w-2xl rounded-3xl border border-cyan-400/40 bg-[#0d122e]/95 p-4 shadow-2xl sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
                    <Sparkles className="h-3 w-3" />
                    <span>3-Tier Championship Gauntlet</span>
                  </span>
                  <h2 className="mt-1 font-display text-xl font-black text-white sm:text-2xl">
                    Deploy Your 3v3 Squad
                  </h2>
                </div>

                {/* Standard vs Daily Seeded Match toggle */}
                <div className="flex rounded-xl border border-white/15 bg-black/35 p-0.5 text-[11px] font-extrabold">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ui_click');
                      setDailyMode(false);
                    }}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      !dailyMode ? 'bg-cyan-400 text-slate-950' : 'text-indigo-200 hover:text-white'
                    }`}
                  >
                    Gauntlet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ui_click');
                      setDailyMode(true);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                      dailyMode ? 'bg-amber-400 text-slate-950' : 'text-indigo-200 hover:text-white'
                    }`}
                  >
                    <Calendar className="h-3 w-3" />
                    <span>Daily Cup</span>
                  </button>
                </div>
              </div>

              {/* Active Squad Lineup + Gear Synergies */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-2.5">
                  <SpriteAvatar sprite={activeSprite} size={46} />
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase text-cyan-300">Captain (You)</div>
                    <div className="truncate text-xs font-extrabold text-white">{activeSprite.name}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1 text-[9.5px] font-bold text-indigo-200">
                      <span>⚡{activeGearStats.speed}</span>
                      <span>🛡️{activeGearStats.defense}</span>
                      <span>🔥{activeGearStats.warmth}</span>
                      <span>⛏️{activeGearStats.mining}</span>
                    </div>
                  </div>
                </div>

                {[0, 1].map((slotIdx) => {
                  const wm = activeWingmen[slotIdx];
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      onClick={() => cycleWingmanSlot(slotIdx)}
                      title="Click to swap Sanctuary Wingman"
                      className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 p-2.5 text-left transition hover:border-emerald-400/55 hover:bg-emerald-500/10"
                    >
                      {wm ? (
                        <>
                          <SpriteAvatar sprite={wm.sprite} size={44} />
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold uppercase text-emerald-300">
                              Wingman {slotIdx + 1} ↻
                            </div>
                            <div className="truncate text-xs font-extrabold text-white">{wm.sprite.name}</div>
                            <div className="text-[10px] font-semibold text-indigo-200/75">
                              {slotIdx === 0 ? 'Forward Striker' : 'Sweeper / Pass'}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="text-xs font-bold text-slate-300">Auto Wingman {slotIdx + 1}</div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Compact How-To + Gear Perk Chips */}
              <div className="mt-3 grid grid-cols-2 gap-1.5 text-[10.5px] font-bold text-indigo-100 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
                  <span className="text-cyan-300">⚡ Speed:</span> Sprint & Dash CD
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
                  <span className="text-amber-300">🛡️ Defense:</span> Tackle Power
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
                  <span className="text-fuchsia-300">🔥 Warmth:</span> Overdrive Regen
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
                  <span className="text-emerald-300">⛏️ Mining:</span> Pitch Shards
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-indigo-200/80">
                  90s Match · Sudden-Death OT · Bank Shards after any Win or Push to Tier 3!
                </div>
                <button
                  type="button"
                  onClick={() => setupMatchTier(1, false)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 px-6 py-2.5 font-display text-sm font-black text-slate-950 shadow-[0_0_25px_rgba(34,211,238,0.45)] transition hover:brightness-110 active:scale-95"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Kick Off Match 1</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CHAMPIONSHIP TIER CLEAR — PUSH YOUR LUCK OR EXTRACT OVERLAY */}
        {hud.phase === 'tier_clear' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#06091a]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-cyan-400/60 bg-[#0e1330]/96 p-5 shadow-[0_0_50px_rgba(34,211,238,0.28)]">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-300">
                  Tier {hud.tier} Victory · {hud.playerGoals}–{hud.rivalGoals}
                </span>
                <span className="font-mono text-xs font-extrabold text-amber-300">
                  Next Multiplier: ×{hud.riskMultiplier.toFixed(1)}
                </span>
              </div>
              <h3 className="mt-1.5 font-display text-2xl font-black text-white">
                Bank Loot or Push Deeper?
              </h3>
              <p className="mt-1 text-xs text-indigo-200/85">
                Unbanked Crates ({hud.unbankedCrates.length}) bank safely if you extract now. Pushing into{' '}
                <strong className="text-cyan-200">{CHAMPIONSHIP_TIERS[Math.min(2, hud.tier)].title}</strong> boosts
                Key Shards to <strong>×{hud.riskMultiplier.toFixed(1)}</strong> — losing forfeits unbanked crates!
              </p>

              {tierLoot && (
                <div className="mt-3 rounded-2xl border border-amber-400/45 bg-amber-500/12 p-3 text-xs">
                  <div className="font-extrabold text-amber-200">
                    👑 Championship Core Claimed: +1 Boss Trophy Core · +{tierLoot.rareShardsEarned} Rare Shards
                  </div>
                  {tierLoot.bossGear && (
                    <div className="mt-1 font-bold text-cyan-200">
                      ✨ Exclusive Champion Drop: {tierLoot.bossGear.name} ({GEAR_RARITY_META[tierLoot.bossGear.rarity].label})!
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => finishGauntletRun(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-3 text-xs font-extrabold text-emerald-100 transition hover:bg-emerald-500/30"
                >
                  <Shield className="h-4 w-4" />
                  <span>Bank & Extract Safely</span>
                </button>
                <button
                  type="button"
                  onClick={() => setupMatchTier(hud.tier + 1, true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-fuchsia-400 px-4 py-3 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-110"
                >
                  <Flame className="h-4 w-4" />
                  <span>Push to Tier {hud.tier + 1} (×{hud.riskMultiplier.toFixed(1)})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POST-RUN SUMMARY OVERLAY */}
        {hud.phase === 'gameover' && runSummary && (
          <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#06091a]/90 p-3 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border border-cyan-400/45 bg-[#0e1330]/96 p-4 shadow-2xl sm:p-5">
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    hud.extracted ? 'bg-emerald-400/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200'
                  }`}
                >
                  {hud.extracted
                    ? hud.matchesWon >= 3
                      ? '🏆 Apex Starfall Champion!'
                      : '✅ Gauntlet Banked'
                    : 'Match Complete'}
                </span>
                <span className="font-mono text-sm font-black text-cyan-300">Score {hud.score.toLocaleString()}</span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
                  <div className="text-[10px] font-bold text-indigo-200/75">Wins / Goals</div>
                  <div className="font-display text-base font-black text-white">
                    {hud.matchesWon}W · {hud.totalGoalsRun}G
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
                  <div className="text-[10px] font-bold text-indigo-200/75">Tokens</div>
                  <div className="font-display text-base font-black text-amber-300">
                    +{runSummary.tokensEarned + hud.tokensPicked}T
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
                  <div className="text-[10px] font-bold text-indigo-200/75">Key Shards</div>
                  <div className="font-display text-base font-black text-cyan-300">
                    +{runSummary.shardsEarned.standard + runSummary.shardsEarned.rare + runSummary.shardsEarned.holo}
                  </div>
                </div>
              </div>

              {runSummary.bankedBoxes.length > 0 && (
                <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-extrabold text-amber-100">
                  <span>
                    🎁 Banked {runSummary.bankedBoxes.map((b) => LOOT_BOX_META[b].label).join(' + ')}!
                  </span>
                  <button
                    type="button"
                    onClick={() => setLootOpen(true)}
                    className="rounded-xl bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950"
                  >
                    Open Vault
                  </button>
                </div>
              )}

              {/* D1 Rank Submit */}
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-white/12 bg-black/30 p-2.5">
                <Trophy className="h-4 w-4 text-amber-300" />
                <input
                  type="text"
                  maxLength={3}
                  value={playerTag}
                  onChange={(e) => setPlayerTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="TAG"
                  aria-label="3-letter arcade tag"
                  className="w-16 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-center font-mono text-xs font-extrabold uppercase text-white"
                />
                <button
                  type="button"
                  disabled={submittingRank}
                  onClick={handleSubmitRank}
                  className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Post D1 Rank</span>
                </button>
                {rankMsg && <span className="text-[11px] font-bold text-emerald-300">{rankMsg}</span>}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs font-extrabold text-white hover:bg-white/15"
                >
                  <Share2 className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Share Flex Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setupMatchTier(1, false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 px-4 py-2 text-xs font-black text-slate-950"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Play Again</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Compact Status & Contracts Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 font-bold text-indigo-100">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Coins className="h-3.5 w-3.5" />
            {wallet?.tokens ?? 0}T
          </span>
          <span className="inline-flex items-center gap-1 text-cyan-300">
            <Award className="h-3.5 w-3.5" />
            Best: {(economy?.bestScores['starfall-blitz'] ?? 0).toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <Crown className="h-3.5 w-3.5" />
            Career Goals: {economy?.stats.starfallGoals ?? 0}
          </span>
          {starfallBounties[0]?.def && (
            <span className="hidden text-indigo-200/80 sm:inline">
              🎯 {starfallBounties[0].def.title} ({starfallBounties[0].ab.progress}/{starfallBounties[0].def.target})
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            playSfx('ui_click');
            setLootOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 transition hover:bg-amber-500/25"
        >
          <Gift className="h-3.5 w-3.5" />
          <span>3D Vault ({totalCrates})</span>
        </button>
      </div>

      {/* Modals */}
      <SpriteWardrobeModal
        open={wardrobeOpen}
        spriteId={activeSprite.id}
        onClose={() => setWardrobeOpen(false)}
      />
      <LootBoxModal open={lootOpen} onClose={() => setLootOpen(false)} />
      <HeroShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        spriteId={activeSprite.id}
        bestNight={economy?.stats.deadblockMaxNight ?? 0}
        runScore={hud.score}
      />
    </div>
  );
}
