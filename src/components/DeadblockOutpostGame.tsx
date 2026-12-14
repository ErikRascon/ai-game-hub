import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Gift,
  Hammer,
  Heart,
  Layers,
  Maximize2,
  Moon,
  Play,
  RotateCcw,
  Send,
  Share2,
  Shield,
  Shirt,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  FEATURED_HERO_ROSTER,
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
  OUTPOST_UPGRADES,
  SUPPLY_META,
  buyOutpostUpgrade,
  createSeededRng,
  getActiveWingmen,
  getDailyOperationSpec,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  getUpgradeCost,
  grantBossEncounterLoot,
  readEconomy,
  recordArcadeRun,
  setWingmanIds,
  type ArcadeEconomyState,
  type BossLootResult,
  type GameRunSummary,
  type LootBoxTier,
  type OutpostUpgradeId,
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
  OUTPOST_BARREL_SPOTS,
  OUTPOST_BUILD_PAD_COORDS,
  OUTPOST_COVER,
  OUTPOST_CX,
  OUTPOST_CY,
  OUTPOST_EXTRACTION_BEACON,
  OUTPOST_H,
  OUTPOST_LOOT_SPOTS,
  OUTPOST_SOLAR_NODE_COORDS,
  OUTPOST_SUBWAY_VENTS,
  OUTPOST_W,
  getSectorNameAt,
  resolveCoverCollision,
} from '../lib/outpostMap';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import type {
  Outpost3DStateRef,
  OutpostBarrelSnap,
  OutpostBlastSnap,
  OutpostDashGhostSnap,
  OutpostSolarNodeSnap,
} from './OutpostWorld3D';
import HeroShareModal from './HeroShareModal';
import LootBoxModal from './LootBoxModal';
import SpriteAvatar from './SpriteAvatar';
import SpriteWardrobeModal from './SpriteWardrobeModal';

const OutpostWorld3D = lazy(() => import('./OutpostWorld3D'));

type StructureKind = 'barricade' | 'turret' | 'beacon' | 'generator';
type ZombieKind = 'shambler' | 'runner' | 'brute' | 'boss_juggernaut' | 'boss_spore';

interface BuildPad {
  id: number;
  x: number;
  y: number;
  kind: StructureKind | null;
  level: number;
  hp: number;
  maxHp: number;
  fireCd: number;
  aimAngle: number;
  muzzleFlash: number;
}

interface LootCrate {
  id: number;
  x: number;
  y: number;
  isCar: boolean;
  wood: number;
  scrap: number;
  hasMedkit: boolean;
}

interface StrandedSprite {
  id: string;
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  x: number;
  y: number;
}

interface SquadMember {
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  loadout?: SpriteGearLoadout;
  isWingman?: boolean;
  x: number;
  y: number;
  angle: number;
  fireCd: number;
  recoil: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  dazedTimer: number;
  speedMult: number;
  fireRateMult: number;
  dmgBonus: number;
  miningPct: number;
  warmth: number;
}

interface Zombie {
  id: number;
  kind: ZombieKind;
  bossName?: string;
  summonCd?: number;
  x: number;
  y: number;
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  speed: number;
  r: number;
  hitFlash: number;
}

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  dmg: number;
  crit?: boolean;
  life: number;
  fromPlayer?: boolean;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  big?: boolean;
}

export interface DeadblockOutpostGameProps {
  initialDailyOp?: boolean;
}

function getRiskMultiplier(nightCount: number): number {
  if (nightCount <= 1) return 1.0;
  if (nightCount === 2) return 1.5;
  if (nightCount === 3) return 2.2;
  return 3.0;
}

export default function DeadblockOutpostGame({ initialDailyOp = false }: DeadblockOutpostGameProps = {}) {
  const dailySpec = useMemo(() => getDailyOperationSpec(), []);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'dawn_break' | 'gameover'>('ready');
  const [dailyOp, setDailyOp] = useState(initialDailyOp);
  const [dayNum, setDayNum] = useState(1);
  const [isNight, setIsNight] = useState(false);
  const [phaseTimer, setPhaseTimer] = useState(45);
  const [hp, setHp] = useState(100);
  const [maxHp, setMaxHp] = useState(100);
  const [baseHp, setBaseHp] = useState(200);
  const [wood, setWood] = useState(25);
  const [scrap, setScrap] = useState(20);
  const [squadCount, setSquadCount] = useState(0);
  const [score, setScore] = useState(0);
  const [sectorLabel, setSectorLabel] = useState('Central Outpost Plaza');
  const [solarOverdrive, setSolarOverdrive] = useState(false);
  const [autoFire, setAutoFire] = useState(true);
  const [dashReadyPct, setDashReadyPct] = useState(100);
  const [pulseReadyPct, setPulseReadyPct] = useState(100);
  const [mobileBuildOpen, setMobileBuildOpen] = useState(false);
  const [unbankedCratesUi, setUnbankedCratesUi] = useState<LootBoxTier[]>([]);
  const [barrelsUi, setBarrelsUi] = useState(0);

  const [muted, setMuted] = useState(false);
  const [summary, setSummary] = useState<GameRunSummary | null>(null);
  const [nightsSurvivedRun, setNightsSurvivedRun] = useState(0);
  const [siegeLoot, setSiegeLoot] = useState<BossLootResult | null>(null);
  const [siegeBossName, setSiegeBossName] = useState('');
  const [techOpen, setTechOpen] = useState(false);
  const [techMsg, setTechMsg] = useState('');
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [lootOpen, setLootOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [runSeed, setRunSeed] = useState(0);

  // HD-2D 3D renderer state (strictly 1 active WebGL context max)
  const [hydrated, setHydrated] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [render3D, setRender3D] = useState(true);
  const [gfxQuality, setGfxQuality] = useState<GfxQuality>('high');
  const [outpost3dReady, setOutpost3dReady] = useState(false);
  const [navigatingAway, setNavigatingAway] = useState(false);

  // Quick D1 Daily / Global rank submit on Outpost Report
  const [playerTag, setPlayerTag] = useState('');
  const [rankStatus, setRankStatus] = useState<'idle' | 'posting' | 'posted' | 'error'>('idle');
  const [rankMsg, setRankMsg] = useState('');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const outpost3dRef = useRef<Outpost3DStateRef | null>(null);
  const outpost3dActiveRef = useRef(false);
  const dailyOpRef = useRef(dailyOp);
  const phaseRef = useRef(phase);
  const autoFireRef = useRef(autoFire);
  const actionsRef = useRef<{
    buildStructure: (kind: StructureKind) => void;
    startNextDay: () => void;
    extractNow: () => void;
    skipToNight: () => void;
    triggerDash: () => void;
    triggerPulse: () => void;
  }>({
    buildStructure: () => {},
    startNextDay: () => {},
    extractNow: () => {},
    skipToNight: () => {},
    triggerDash: () => {},
    triggerPulse: () => {},
  });

  dailyOpRef.current = dailyOp;
  phaseRef.current = phase;
  autoFireRef.current = autoFire;

  const mount3D = hydrated && webglOk && render3D && !lootOpen && !navigatingAway;
  outpost3dActiveRef.current = mount3D && outpost3dReady;

  useEffect(() => {
    if (!mount3D) setOutpost3dReady(false);
  }, [mount3D]);

  useEffect(() => {
    setHydrated(true);
    setWebglOk(detectWebGlSupport());
    setGfxQuality(readGfxQuality());
    setMuted(!readAudioPrefs().sfxEnabled);
    try {
      const savedTag = window.localStorage.getItem('vibearcade_player_tag_v1');
      if (savedTag) setPlayerTag(savedTag);
      if (initialDailyOp || new URLSearchParams(window.location.search).get('daily') === '1') {
        setDailyOp(true);
        dailyOpRef.current = true;
      }
    } catch {}

    const sync = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    const syncAudio = () => setMuted(!readAudioPrefs().sfxEnabled);
    const syncGfx = () => setGfxQuality(readGfxQuality());

    sync();
    const onBeforeNav = () => setNavigatingAway(true);
    document.addEventListener('astro:before-preparation', onBeforeNav);
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener(AUDIO_EVENT, syncAudio);
    window.addEventListener(GFX_QUALITY_EVENT, syncGfx);
    return () => {
      document.removeEventListener('astro:before-preparation', onBeforeNav);
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener(AUDIO_EVENT, syncAudio);
      window.removeEventListener(GFX_QUALITY_EVENT, syncGfx);
    };
  }, [initialDailyOp]);

  useEffect(() => {
    if (phase === 'playing') {
      startAmbientScene('outpost');
    }
  }, [phase]);

  function cycleRenderMode() {
    playSfx('ui_tab');
    if (!webglOk) return;
    if (render3D && gfxQuality === 'high') {
      saveGfxQuality('low');
      setGfxQuality('low');
    } else if (render3D && gfxQuality === 'low') {
      setRender3D(false);
    } else {
      saveGfxQuality('high');
      setGfxQuality('high');
      setRender3D(true);
    }
  }

  function handleToggleMute() {
    const next = toggleSfxEnabled();
    setMuted(!next.sfxEnabled);
  }

  async function handleSubmitRank() {
    if (!summary || rankStatus === 'posting') return;
    const cleanTag = (playerTag.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'OPS').slice(0, 10);
    setRankStatus('posting');
    setRankMsg('');
    try {
      window.localStorage.setItem('vibearcade_player_tag_v1', cleanTag);
    } catch {}
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: 'deadblock-outpost',
          tag: cleanTag,
          score: summary.score,
        }),
      });
      if (!res.ok) throw new Error('Rank server busy');
      setRankStatus('posted');
      setRankMsg(dailyOp ? `Posted to ${dailySpec.codename} Daily Ranks!` : 'Posted to Global Ranks!');
      playSfx('daily_claim');
      window.postMessage(
        {
          type: 'VIBEARCADE_SCORE',
          gameId: 'deadblock-outpost',
          score: summary.score,
          preferDaily: dailyOp,
        },
        window.location.origin
      );
    } catch {
      setRankStatus('error');
      setRankMsg('Offline — score saved locally.');
    }
  }

  function handleBuyTech(id: OutpostUpgradeId, useTokens = false) {
    const res = buyOutpostUpgrade(id, useTokens);
    setEconomy(res.economy);
    setWallet(res.wallet);
    if (res.ok) {
      setTechMsg('Base Tech upgraded!');
      playSfx('build');
    } else {
      setTechMsg(res.reason || 'Not enough resources');
      playSfx('hit');
    }
    window.setTimeout(() => setTechMsg(''), 2200);
  }

  const activeHero = useMemo(() => {
    if (!wallet) return ARCADE_SPRITES[0];
    return (
      getSpriteById(wallet.equippedSpriteId) ??
      getSpriteById(Object.keys(wallet.unlocked)[0]) ??
      ARCADE_SPRITES[0]
    );
  }, [wallet]);

  const unlockedWingmanCandidates = useMemo(() => {
    if (!wallet) return [];
    const seen = new Set<string>([activeHero.id]);
    const list: ArcadeSprite[] = [];
    for (const id of Object.keys(wallet.unlocked)) {
      const sp = getSpriteById(id);
      if (sp && !seen.has(sp.id)) {
        seen.add(sp.id);
        list.push(sp);
      }
    }
    return list;
  }, [wallet, activeHero.id]);

  const activeWingmen = useMemo(
    () => getActiveWingmen(activeHero.id, wallet, economy),
    [activeHero.id, wallet, economy]
  );

  function handleCycleWingman(slotIndex: 0 | 1) {
    if (unlockedWingmanCandidates.length === 0) return;
    const currentIds = activeWingmen.map((w) => w.id);
    const otherId = currentIds[slotIndex === 0 ? 1 : 0];
    const pool = unlockedWingmanCandidates.filter((sp) => sp.id !== otherId);
    if (pool.length === 0) return;
    const curId = currentIds[slotIndex];
    const curIdx = pool.findIndex((sp) => sp.id === curId);
    const nextHero = pool[(curIdx + 1) % pool.length];
    const nextIds = [...currentIds];
    nextIds[slotIndex] = nextHero.id;
    const updated = setWingmanIds(nextIds.filter(Boolean));
    setEconomy(updated);
    setRunSeed((n) => n + 1);
    playSfx('ui_equip');
  }

  function startRun(useDailyOp = dailyOp) {
    setDailyOp(useDailyOp);
    dailyOpRef.current = useDailyOp;
    const econ = readEconomy();
    const tech = econ.outpostUpgrades;
    setSummary(null);
    setNightsSurvivedRun(0);
    setRankStatus('idle');
    setRankMsg('');
    setSiegeLoot(null);
    setSiegeBossName('');
    setUnbankedCratesUi([]);
    setBarrelsUi(0);
    setMobileBuildOpen(false);
    setSolarOverdrive(false);
    setDashReadyPct(100);
    setPulseReadyPct(100);
    setSectorLabel('Central Outpost Plaza');
    setTechOpen(false);
    setDayNum(1);
    setIsNight(false);
    setPhaseTimer(45);
    setWood(30 + tech.supplies * 15);
    setScrap(25 + tech.supplies * 10);
    setBaseHp(Math.round(220 * (1 + tech.armor * 0.35)));
    setSquadCount(0);
    setScore(0);
    setPhase('playing');
    setRunSeed((n) => n + 1);
    playSfx('portal');
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const wallet = readWallet();
    const econ = readEconomy();
    const sprite =
      getSpriteById(wallet.equippedSpriteId) ??
      getSpriteById(Object.keys(wallet.unlocked)[0]) ??
      ARCADE_SPRITES[0];
    const loadout = getSpriteLoadout(sprite.id, econ);
    const gearStats = computeSpriteGearStats(loadout);
    const tech = econ.outpostUpgrades;
    const armorMult = 1 + tech.armor * 0.35;
    const isDaily = dailyOpRef.current;
    const rng = isDaily ? createSeededRng(`deadblock-daily-${dailySpec.dateKey}`) : Math.random;
    const turretRateMult = (1 + tech.turret * 0.2) * (isDaily ? dailySpec.turretMult : 1);
    const squadDmgMult = 1 + tech.squad * 0.22;
    const scavengeMult = (1 + tech.scavenge * 0.2) * (isDaily ? dailySpec.salvageMult : 1);
    const zombieHpMult = isDaily ? dailySpec.zombieHpMult : 1;
    const runnerBias = isDaily ? dailySpec.runnerBias : 0.52;
    const scoreBonusMult = isDaily ? dailySpec.scoreBonusMult : 1;
    const spriteImg = new Image();
    spriteImg.src = getSpriteSvgDataUri(sprite);

    let VW = canvas.clientWidth || 900;
    let VH = canvas.clientHeight || 506;
    const W = OUTPOST_W;
    const H = OUTPOST_H;
    const cx = OUTPOST_CX;
    const cy = OUTPOST_CY;

    const initMaxHp = 110 + gearStats.defense * 2;
    setMaxHp(initMaxHp);
    setHp(initMaxHp);

    const keys = new Set<string>();
    const mouseState = {
      inside: false,
      down: false,
      clientX: 0,
      clientY: 0,
      worldX: cx + 90,
      worldY: cy,
      isTouch: false,
    };
    const joy = {
      active: false,
      pointerId: -1,
      originX: 0,
      originY: 0,
      curX: 0,
      curY: 0,
      dx: 0,
      dy: 0,
    };

    const pads: BuildPad[] = OUTPOST_BUILD_PAD_COORDS.map(([px, py], idx) => ({
      id: idx,
      x: px,
      y: py,
      kind: null,
      level: 0,
      hp: 0,
      maxHp: 0,
      fireCd: 0,
      aimAngle: 0,
      muzzleFlash: 0,
    }));

    const crates: LootCrate[] = [];
    const barrels: OutpostBarrelSnap[] = [];
    const solarNodes: OutpostSolarNodeSnap[] = OUTPOST_SOLAR_NODE_COORDS.map(([sx, sy]) => ({
      x: sx,
      y: sy,
      charge: 0.25,
      overcharged: false,
    }));
    const blasts: OutpostBlastSnap[] = [];
    const dashGhosts: OutpostDashGhostSnap[] = [];
    const stranded: StrandedSprite[] = [];
    const squad: SquadMember[] = [];
    const zombies: Zombie[] = [];
    const shots: Shot[] = [];
    const popups: Popup[] = [];

    // Deploy up to 2 Decked-Out Sanctuary Wingmen wearing their actual 5-slot visual gear
    const deployedWingmen = getActiveWingmen(sprite.id, wallet, econ);
    let wingmanMiningPct = 0;
    let wingmanWarmthTotal = 0;
    deployedWingmen.forEach((wSprite, idx) => {
      const wLoadout = getSpriteLoadout(wSprite.id, econ);
      const wStats = computeSpriteGearStats(wLoadout);
      wingmanMiningPct += wStats.miningPct;
      wingmanWarmthTotal += wStats.warmth;
      const wImg = new Image();
      wImg.src = getSpriteSvgDataUri(wSprite);
      const wMaxHp = 110 + wStats.defense * 2.5;
      squad.push({
        sprite: wSprite,
        img: wImg,
        loadout: wLoadout,
        isWingman: true,
        x: cx + (idx === 0 ? -62 : 62),
        y: cy + 54,
        angle: idx * Math.PI,
        fireCd: 0.25,
        recoil: 0,
        facing: idx === 0 ? -1 : 1,
        hp: wMaxHp,
        maxHp: wMaxHp,
        dazedTimer: 0,
        speedMult: 1 + wStats.speedPct / 100,
        fireRateMult: 1 + wStats.speedPct / 140,
        dmgBonus: Math.round(wStats.defense * 0.35),
        miningPct: wStats.miningPct,
        warmth: wStats.warmth,
      });
    });
    const wingmanSalvageMult = 1 + wingmanMiningPct * 0.005;
    setSquadCount(squad.length);

    const player = {
      x: cx,
      y: cy + 58,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      aimAngle: 0,
      muzzleFlash: 0,
      recoil: 0,
      hitFlash: 0,
      hp: initMaxHp,
      maxHp: initMaxHp,
      speed: 255 * (1 + gearStats.speedPct / 100),
      armorPct: Math.min(0.45, gearStats.defense * 0.006),
      fireCd: 0,
      invuln: 0,
      walkPhase: 0,
      dashTimer: 0,
      dashCd: 0,
      dashMaxCd: Math.max(1.5, 2.25 - gearStats.speedPct * 0.008),
      dashDx: 1,
      dashDy: 0,
      dashGhostTick: 0,
      pulseCd: 0,
      pulseMaxCd: 7.5,
    };

    const prevRay = outpost3dRef.current?.raycastToArena ?? null;
    const prevProj = outpost3dRef.current?.projectToNorm ?? null;
    outpost3dRef.current = {
      elapsed: 0,
      nightMode: false,
      solarOverdrive: false,
      cameraShake: 0,
      aimX: cx + 90,
      aimY: cy,
      showAimReticle: false,
      player: {
        x: player.x,
        y: player.y,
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
      },
      sprite,
      spriteImg,
      loadout,
      pads,
      crates,
      barrels,
      solarNodes,
      blasts,
      dashGhosts,
      stranded,
      squad: [],
      zombies,
      shots,
      raycastToArena: prevRay,
      projectToNorm: prevProj,
    };

    let curDay = 1;
    let nightMode = false;
    let timer = 45;
    let curWood = 30 + tech.supplies * 15;
    let curScrap = 25 + tech.supplies * 10;
    let curBaseHp = Math.round(220 * armorMult);
    let curScore = 0;
    let nightsCleared = 0;
    let builtCount = 0;
    let barrelsDetonated = 0;
    let breachedThisNight = false;
    let zeroBreachNightAchieved = false;
    let bossesDefeatedRun = 0;
    const unbankedCrates: LootBoxTier[] = [];
    let siegeBossDefeatedThisNight = false;
    let activeSiegeBossName = '';
    const rescuedIds: string[] = [];
    const rescuedNames: string[] = [];
    let spawnCd = 1.1;
    let barricadeSfxCd = 0;
    let zombieIdSeq = 1;
    let hitStop = 0;
    let cameraShake = 0;
    let hudSyncAcc = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let raf = 0;

    function populateDayLootAndSurvivors(day: number) {
      crates.length = 0;
      stranded.length = 0;
      barrels.length = 0;

      // Spawn 9 rich multi-sector loot crates across Subway, Convoy, Solar & South!
      OUTPOST_LOOT_SPOTS.slice(0, 9).forEach((spot, idx) => {
        const subwayBonus = spot.sector === 'subway' ? 1.35 : 1;
        crates.push({
          id: day * 100 + idx,
          x: spot.x + (rng() - 0.5) * 34,
          y: spot.y + (rng() - 0.5) * 26,
          isCar: spot.isCar,
          wood: Math.round((11 + day * 3) * (1 + gearStats.miningPct / 100) * scavengeMult * wingmanSalvageMult),
          scrap: Math.round((9 + day * 3) * subwayBonus * (1 + gearStats.miningPct / 100) * scavengeMult * wingmanSalvageMult),
          hasMedkit: idx === 0 || idx === 3 || idx === 7,
        });
      });

      // Restock Explosive Fuel Barrels across Highway Convoy & Sector Chokepoints
      OUTPOST_BARREL_SPOTS.forEach(([bx, by], idx) => {
        barrels.push({ id: day * 50 + idx, x: bx, y: by, hp: 18, hitFlash: 0 });
      });

      // Spawn 1–2 Stranded Heroes calling 🆘 (often near West Convoy or North Subway!)
      const rescueCount = Math.min(2, 1 + (day % 2));
      const activeIds = new Set([sprite.id, ...squad.map((m) => m.sprite.id)]);
      const unownedPool = FEATURED_HERO_ROSTER.filter((h) => !wallet.unlocked[h.id] && !activeIds.has(h.id));
      const heroPool = !isDaily && unownedPool.length >= 2 ? unownedPool : FEATURED_HERO_ROSTER.filter((h) => !activeIds.has(h.id));
      const pickPool = heroPool.length > 0 ? heroPool : FEATURED_HERO_ROSTER;
      const rescueZones = [
        [240, 380],
        [780, 145],
        [1340, 440],
        [305, 675],
      ];
      for (let r = 0; r < rescueCount; r++) {
        const pick = pickPool[Math.floor(rng() * pickPool.length)] ?? ARCADE_SPRITES[0];
        const img = new Image();
        img.src = getSpriteSvgDataUri(pick);
        const [rx, ry] = rescueZones[(day + r) % rescueZones.length];
        stranded.push({
          id: `${pick.id}-${day}-${r}`,
          sprite: pick,
          img,
          x: Math.max(90, Math.min(W - 90, rx + (rng() - 0.5) * 80)),
          y: Math.max(90, Math.min(H - 90, ry + (rng() - 0.5) * 60)),
        });
      }
    }

    populateDayLootAndSurvivors(1);

    function detonateBarrel(b: OutpostBarrelSnap) {
      if (b.hp <= 0) return;
      b.hp = 0;
      barrelsDetonated += 1;
      setBarrelsUi(barrelsDetonated);
      blasts.push({ x: b.x, y: b.y, radius: 155, age: 0, maxAge: 0.45, color: '#fb923c' });
      cameraShake = Math.max(cameraShake, 1.0);
      hitStop = Math.max(hitStop, 0.038);
      playSfx('explosion', 1.05);
      popups.push({ x: b.x, y: b.y - 24, text: '💥 BOOM!', color: '#fb923c', life: 1.15, big: true });

      // Heavy AoE damage + radial knockback to nearby zombies & chain-detonate adjacent barrels!
      for (const z of zombies) {
        const d = Math.hypot(z.x - b.x, z.y - b.y);
        if (d < 158 + z.r) {
          const falloff = 1 - Math.min(0.55, d / 220);
          const dmg = Math.round(145 * falloff);
          z.hp -= dmg;
          z.hitFlash = 0.22;
          const ang = Math.atan2(z.y - b.y, z.x - b.x);
          const push = (z.kind === 'boss_juggernaut' || z.kind === 'boss_spore') ? 120 : 340;
          z.kx += Math.cos(ang) * push;
          z.ky += Math.sin(ang) * push;
          popups.push({ x: z.x, y: z.y - 20, text: `${dmg}!`, color: '#fde047', life: 0.85, big: true });
        }
      }
      for (const other of barrels) {
        if (other !== b && other.hp > 0 && Math.hypot(other.x - b.x, other.y - b.y) < 165) {
          other.hp = 0;
          window.setTimeout(() => detonateBarrel(other), 90);
        }
      }
    }

    function triggerDash() {
      if (phaseRef.current !== 'playing' || player.dashCd > 0) return;
      let dx = 0;
      let dy = 0;
      if (joy.active && Math.hypot(joy.dx, joy.dy) > 0.15) {
        dx = joy.dx;
        dy = joy.dy;
      } else {
        if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
        if (keys.has('arrowright') || keys.has('d')) dx += 1;
        if (keys.has('arrowup') || keys.has('w')) dy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) dy += 1;
      }
      if (dx === 0 && dy === 0) {
        dx = Math.cos(player.aimAngle);
        dy = Math.sin(player.aimAngle);
      } else {
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
      }
      player.dashDx = dx;
      player.dashDy = dy;
      player.dashTimer = 0.23;
      player.dashCd = player.dashMaxCd;
      player.invuln = Math.max(player.invuln, 0.34);
      dashGhosts.push({ x: player.x, y: player.y, life: 0.32 });
      playSfx('dash', 0.95);
    }

    function triggerPulse() {
      if (phaseRef.current !== 'playing' || player.pulseCd > 0) return;
      player.pulseCd = player.pulseMaxCd;
      const dist = 125;
      const gx = Math.max(44, Math.min(W - 44, player.x + Math.cos(player.aimAngle) * dist));
      const gy = Math.max(44, Math.min(H - 44, player.y + Math.sin(player.aimAngle) * dist));
      blasts.push({ x: gx, y: gy, radius: 150, age: 0, maxAge: 0.42, color: '#22d3ee' });
      cameraShake = Math.max(cameraShake, 0.72);
      hitStop = Math.max(hitStop, 0.025);
      playSfx('grenade', 0.95);
      playSfx('explosion', 0.72);
      popups.push({ x: gx, y: gy - 20, text: '⚡ PULSE BLAST!', color: '#22d3ee', life: 1.0, big: true });

      for (const z of zombies) {
        const d = Math.hypot(z.x - gx, z.y - gy);
        if (d < 152 + z.r) {
          const dmg = 78 + Math.round(gearStats.defense * 0.6);
          z.hp -= dmg;
          z.hitFlash = 0.2;
          const ang = Math.atan2(z.y - gy, z.x - gx);
          const push = (z.kind === 'boss_juggernaut' || z.kind === 'boss_spore') ? 95 : 290;
          z.kx += Math.cos(ang) * push;
          z.ky += Math.sin(ang) * push;
          popups.push({ x: z.x, y: z.y - 18, text: `${dmg}`, color: '#67e8f9', life: 0.75 });
        }
      }
      for (const b of barrels) {
        if (b.hp > 0 && Math.hypot(b.x - gx, b.y - gy) < 155) {
          detonateBarrel(b);
        }
      }
    }

    function finishRun(extracted = false) {
      if (phaseRef.current === 'gameover') return;
      phaseRef.current = 'gameover';
      const riskMult = getRiskMultiplier(Math.max(1, nightsCleared));
      const finalScore = Math.round(
        (curScore + nightsCleared * 280 + rescuedNames.length * 125 + barrelsDetonated * 65) * scoreBonusMult
      );
      const res = recordArcadeRun({
        gameId: 'deadblock-outpost',
        score: finalScore,
        extracted,
        nightsSurvived: nightsCleared,
        bossesDefeated: bossesDefeatedRun,
        spritesRescued: rescuedNames.length,
        rescuedIds,
        rescuedNames,
        structuresBuilt: builtCount,
        barrelsDetonated,
        zeroBreachNight: zeroBreachNightAchieved,
        riskMultiplier: riskMult,
        unbankedCrates: [...unbankedCrates],
      });
      setNightsSurvivedRun(nightsCleared);
      setSummary(res);
      setEconomy(res.economy);
      setWallet(readWallet());
      setPhase('gameover');
      window.postMessage(
        {
          type: 'VIBEARCADE_SCORE',
          gameId: 'deadblock-outpost',
          score: res.score,
          preferDaily: isDaily,
        },
        window.location.origin
      );
    }

    function buildStructure(kind: StructureKind) {
      if (phaseRef.current !== 'playing') return;
      const costWood = kind === 'barricade' ? 15 : kind === 'beacon' ? 15 : 0;
      const costScrap = kind === 'turret' ? 20 : kind === 'beacon' ? 10 : kind === 'generator' ? 25 : 0;
      if (curWood < costWood || curScrap < costScrap) {
        popups.push({ x: player.x, y: player.y - 28, text: 'NEED MORE LOOT!', color: '#fb7185', life: 0.9 });
        return;
      }

      const candidates = pads
        .filter((p) => p.kind === null || (kind === 'barricade' && p.kind === 'barricade' && p.level === 1))
        .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
      const pad = candidates[0];
      if (!pad) {
        popups.push({ x: player.x, y: player.y - 28, text: 'ALL PADS FULL!', color: '#fbbf24', life: 0.9 });
        return;
      }

      curWood -= costWood;
      curScrap -= costScrap;
      setWood(curWood);
      setScrap(curScrap);

      if (pad.kind === 'barricade' && kind === 'barricade') {
        pad.level = 2;
        pad.maxHp = Math.round(240 * armorMult);
        pad.hp = pad.maxHp;
        popups.push({ x: pad.x, y: pad.y - 22, text: 'STEEL BARRICADE!', color: '#38bdf8', life: 1.1 });
      } else {
        pad.kind = kind;
        pad.level = 1;
        pad.maxHp = Math.round((kind === 'barricade' ? 145 : 95) * armorMult);
        pad.hp = pad.maxHp;
        pad.fireCd = 0;
        popups.push({ x: pad.x, y: pad.y - 22, text: `BUILT ${kind.toUpperCase()}!`, color: '#34d399', life: 1.1 });
      }
      builtCount += 1;
      curScore += 80;
      setScore(Math.round(curScore));
      playSfx('build');
    }

    function startNextDay() {
      curDay += 1;
      nightMode = false;
      timer = 45;
      setDayNum(curDay);
      setIsNight(false);
      setPhaseTimer(45);
      const gens = pads.filter((p) => p.kind === 'generator').length;
      if (gens > 0) {
        curWood += gens * 14;
        curScrap += gens * 14;
        setWood(curWood);
        setScrap(curScrap);
      }
      player.hp = Math.min(player.maxHp, player.hp + 34 + Math.round(gearStats.warmth * 0.45));
      setHp(Math.round(player.hp));
      populateDayLootAndSurvivors(curDay);
      setPhase('playing');
      playSfx('dawn_fanfare');
    }

    actionsRef.current = {
      buildStructure,
      startNextDay,
      extractNow: () => finishRun(true),
      skipToNight: () => {
        if (!nightMode && phaseRef.current === 'playing') {
          timer = 0.1;
        }
      },
      triggerDash,
      triggerPulse,
    };

    function firePlayerWeapon(ang: number) {
      player.fireCd = 0.28;
      player.aimAngle = ang;
      player.facing = Math.cos(ang) >= 0 ? 1 : -1;
      player.muzzleFlash = 1;
      player.recoil = 1;
      const isCrit = Math.random() < 0.2;
      const baseDmg = 24 + Math.floor(gearStats.defense * 0.35);
      const dmg = isCrit ? Math.round(baseDmg * 1.75) : baseDmg;
      shots.push({
        x: player.x + Math.cos(ang) * 16,
        y: player.y - 10 + Math.sin(ang) * 12,
        vx: Math.cos(ang) * 560,
        vy: Math.sin(ang) * 560,
        color: isCrit ? '#fb7185' : '#fde047',
        dmg,
        crit: isCrit,
        life: 0.92,
        fromPlayer: true,
      });
      playSfx('shot', isCrit ? 0.92 : 0.72);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (phaseRef.current === 'playing') e.preventDefault();
      }
      if (e.key === '1') buildStructure('barricade');
      else if (e.key === '2') buildStructure('turret');
      else if (e.key === '3') buildStructure('beacon');
      else if (e.key === '4') buildStructure('generator');
      else if (e.key === ' ') triggerDash();
      else if (e.key.toLowerCase() === 'q' || e.key.toLowerCase() === 'e') triggerPulse();
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (outpost3dActiveRef.current && outpost3dRef.current?.raycastToArena && rect.width > 0 && rect.height > 0) {
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
        const hit = outpost3dRef.current.raycastToArena(ndcX, ndcY);
        if (hit) return hit;
      }
      // 2D fallback camera centered on player
      const camX = Math.max(0, Math.min(W - VW, player.x - VW / 2));
      const camY = Math.max(0, Math.min(H - VH, player.y - VH / 2));
      return {
        x: camX + ((clientX - rect.left) / Math.max(1, rect.width)) * VW,
        y: camY + ((clientY - rect.top) / Math.max(1, rect.height)) * VH,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      const localX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VW;
      const localY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VH;

      if (e.pointerType === 'touch') {
        mouseState.isTouch = true;
        // Left 58% of screen engages floating virtual thumbstick!
        if (localX < VW * 0.58 && !joy.active) {
          joy.active = true;
          joy.pointerId = e.pointerId;
          joy.originX = localX;
          joy.originY = localY;
          joy.curX = localX;
          joy.curY = localY;
          joy.dx = 0;
          joy.dy = 0;
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
        // Right side tap aims & shoots toward tap!
        const wp = screenToWorld(e.clientX, e.clientY);
        mouseState.worldX = wp.x;
        mouseState.worldY = wp.y;
        const ang = Math.atan2(wp.y - player.y, wp.x - player.x);
        if (player.fireCd <= 0) firePlayerWeapon(ang);
        return;
      }

      // Desktop mouse: aim & fire manually
      mouseState.isTouch = false;
      mouseState.inside = true;
      mouseState.down = true;
      mouseState.clientX = e.clientX;
      mouseState.clientY = e.clientY;
      const wp = screenToWorld(e.clientX, e.clientY);
      mouseState.worldX = wp.x;
      mouseState.worldY = wp.y;
      if (player.fireCd <= 0) {
        firePlayerWeapon(Math.atan2(wp.y - player.y, wp.x - player.x));
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (joy.active && e.pointerId === joy.pointerId) {
        const localX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VW;
        const localY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VH;
        const maxR = 54;
        const ddx = localX - joy.originX;
        const ddy = localY - joy.originY;
        const dist = Math.hypot(ddx, ddy);
        if (dist > maxR) {
          joy.curX = joy.originX + (ddx / dist) * maxR;
          joy.curY = joy.originY + (ddy / dist) * maxR;
          joy.dx = ddx / dist;
          joy.dy = ddy / dist;
        } else {
          joy.curX = localX;
          joy.curY = localY;
          joy.dx = dist > 6 ? ddx / maxR : 0;
          joy.dy = dist > 6 ? ddy / maxR : 0;
        }
        return;
      }
      if (e.pointerType !== 'touch') {
        mouseState.isTouch = false;
        mouseState.inside = true;
        mouseState.clientX = e.clientX;
        mouseState.clientY = e.clientY;
        const wp = screenToWorld(e.clientX, e.clientY);
        mouseState.worldX = wp.x;
        mouseState.worldY = wp.y;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (joy.active && e.pointerId === joy.pointerId) {
        joy.active = false;
        joy.pointerId = -1;
        joy.dx = 0;
        joy.dy = 0;
      }
      if (e.pointerType !== 'touch') {
        mouseState.down = false;
      }
    };

    const onPointerLeave = () => {
      mouseState.inside = false;
      mouseState.down = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    function loop(now: number) {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Sync crisp 1:1 DPR logical viewport so Tactical Radar, HP arcs & Thumbstick never stretch on portrait mobile!
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      VW = Math.max(240, canvas!.clientWidth || 900);
      VH = Math.max(240, canvas!.clientHeight || 506);
      const targetW = Math.round(VW * dpr);
      const targetH = Math.round(VH * dpr);
      if (canvas!.width !== targetW || canvas!.height !== targetH) {
        canvas!.width = targetW;
        canvas!.height = targetH;
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - rawDt);
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const dt = rawDt;

      if (phaseRef.current === 'playing') {
        elapsed += dt;
        timer -= dt;
        setPhaseTimer(Math.max(0, Math.ceil(timer)));
        cameraShake = Math.max(0, cameraShake - dt * 3.8);

        // Day -> Night / Night -> Dawn Transitions
        if (timer <= 0) {
          if (!nightMode) {
            nightMode = true;
            breachedThisNight = false;
            siegeBossDefeatedThisNight = false;
            activeSiegeBossName = '';
            timer = 26 + curDay * 4;
            setIsNight(true);
            setSiegeLoot(null);
            if (curDay % 3 === 0) {
              const isSpore = curDay >= 6 && (curDay / 3) % 2 === 0;
              const bName = isSpore ? 'Spore Titan' : 'Juggernaut Brute';
              activeSiegeBossName = bName;
              const bHp = Math.round((520 + curDay * 120) * zombieHpMult);
              zombies.push({
                id: zombieIdSeq++,
                kind: isSpore ? 'boss_spore' : 'boss_juggernaut',
                bossName: bName,
                summonCd: 4.5,
                x: W - 36,
                y: cy,
                kx: 0,
                ky: 0,
                hp: bHp,
                maxHp: bHp,
                speed: isSpore ? 44 : 50,
                r: 32,
                hitFlash: 0,
              });
              popups.push({ x: cx, y: cy - 110, text: `⚠️ APEX SIEGE: ${bName.toUpperCase()}!`, color: '#f43f5e', life: 2.6, big: true });
              playSfx('boss_roar');
            } else {
              popups.push({ x: cx, y: cy - 110, text: `🌙 NIGHT ${curDay} — HOLD THE LINE!`, color: '#f59e0b', life: 2.0, big: true });
              playSfx('night_siren');
            }
          } else {
            // Survived the Night -> Dawn Push-Your-Luck Break!
            zombies.length = 0;
            nightsCleared += 1;
            if (!breachedThisNight && nightsCleared >= 2) {
              zeroBreachNightAchieved = true;
            }
            curScore += 340 * curDay;
            setScore(Math.round(curScore));

            // Push-Your-Luck Unbanked Run Crate Milestone (must Extract to bank!)
            if (nightsCleared === 2) {
              unbankedCrates.push('common');
              setUnbankedCratesUi([...unbankedCrates]);
            } else if (nightsCleared >= 3 && curDay % 3 !== 0) {
              unbankedCrates.push('rare');
              setUnbankedCratesUi([...unbankedCrates]);
            }

            if (curDay % 3 === 0 && !siegeBossDefeatedThisNight) {
              const bName = activeSiegeBossName || 'Apex Siege Boss';
              setSiegeBossName(bName);
              bossesDefeatedRun += 1;
              const loot = grantBossEncounterLoot('deadblock-outpost', bName, Math.max(1, Math.floor(curDay / 3)), 0, false);
              unbankedCrates.push(loot.crateTier);
              setUnbankedCratesUi([...unbankedCrates]);
              setSiegeLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
            }
            setPhase('dawn_break');
            playSfx('dawn_fanfare');
          }
        }

        if (player.invuln > 0) player.invuln -= dt;
        if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt * 6);
        if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 7);
        if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 5);
        if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
        if (player.pulseCd > 0) player.pulseCd = Math.max(0, player.pulseCd - dt);
        if (barricadeSfxCd > 0) barricadeSfxCd -= dt;
        for (const p of pads) {
          if (p.muzzleFlash > 0) p.muzzleFlash = Math.max(0, p.muzzleFlash - dt * 8);
        }
        for (const b of barrels) {
          if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 6);
        }

        // Smooth 8-dir Acceleration/Deceleration Movement + Virtual Thumbstick + Tactical Dash!
        let mx = 0;
        let my = 0;
        if (joy.active && (Math.abs(joy.dx) > 0.05 || Math.abs(joy.dy) > 0.05)) {
          mx = joy.dx;
          my = joy.dy;
        } else {
          if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
          if (keys.has('arrowright') || keys.has('d')) mx += 1;
          if (keys.has('arrowup') || keys.has('w')) my -= 1;
          if (keys.has('arrowdown') || keys.has('s')) my += 1;
          const mLen = Math.hypot(mx, my);
          if (mLen > 1) {
            mx /= mLen;
            my /= mLen;
          }
        }

        if (player.dashTimer > 0) {
          player.dashTimer = Math.max(0, player.dashTimer - dt);
          const dashSpd = player.speed * 2.65;
          player.vx = player.dashDx * dashSpd;
          player.vy = player.dashDy * dashSpd;
          player.dashGhostTick -= dt;
          if (player.dashGhostTick <= 0) {
            player.dashGhostTick = 0.048;
            dashGhosts.push({ x: player.x, y: player.y, life: 0.3 });
          }
        } else if (mx !== 0 || my !== 0) {
          const targetVx = mx * player.speed;
          const targetVy = my * player.speed;
          const accel = Math.min(1, dt * 13);
          player.vx += (targetVx - player.vx) * accel;
          player.vy += (targetVy - player.vy) * accel;
        } else {
          const friction = Math.max(0, 1 - dt * 10);
          player.vx *= friction;
          player.vy *= friction;
          if (Math.hypot(player.vx, player.vy) < 4) {
            player.vx = 0;
            player.vy = 0;
          }
        }

        const nextX = Math.max(40, Math.min(W - 40, player.x + player.vx * dt));
        const nextY = Math.max(44, Math.min(H - 40, player.y + player.vy * dt));
        const resolved = resolveCoverCollision(nextX, nextY, 17);
        player.x = resolved.x;
        player.y = resolved.y;

        // Re-project desktop cursor into world as camera follows player
        if (mouseState.inside && !mouseState.isTouch) {
          const wp = screenToWorld(mouseState.clientX, mouseState.clientY);
          mouseState.worldX = wp.x;
          mouseState.worldY = wp.y;
          player.aimAngle = Math.atan2(wp.y - player.y, wp.x - player.x);
          player.facing = Math.cos(player.aimAngle) >= 0 ? 1 : -1;
        } else if (Math.hypot(player.vx, player.vy) > 16) {
          player.facing = player.vx >= 0 ? 1 : -1;
          player.aimAngle = Math.atan2(player.vy, player.vx);
        }

        const speedMag = Math.hypot(player.vx, player.vy);
        player.walkPhase += dt * (speedMag > 14 ? 15.5 : 3);

        // Update Blasts & Dash Ghosts
        for (let i = blasts.length - 1; i >= 0; i--) {
          blasts[i].age += dt;
          if (blasts[i].age >= blasts[i].maxAge) blasts.splice(i, 1);
        }
        for (let i = dashGhosts.length - 1; i >= 0; i--) {
          dashGhosts[i].life -= dt;
          if (dashGhosts[i].life <= 0) dashGhosts.splice(i, 1);
        }

        // East Solar Relay Nodes — standing near charges them to trigger +35% Turret Solar Overdrive!
        let anyOvercharged = false;
        for (const node of solarNodes) {
          const playerNear = Math.hypot(player.x - node.x, player.y - node.y) < 120;
          if (playerNear) {
            node.charge = Math.min(1, node.charge + dt * 0.55);
          } else {
            node.charge = Math.max(0, node.charge - dt * 0.045);
          }
          if (node.charge >= 0.96) node.overcharged = true;
          else if (node.charge <= 0.15) node.overcharged = false;
          if (node.overcharged) anyOvercharged = true;
        }

        // Throttled UI HUD sync (Sector name, Solar Overdrive, Dash/Pulse CD)
        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.14) {
          hudSyncAcc = 0;
          setSectorLabel(getSectorNameAt(player.x, player.y));
          setSolarOverdrive(anyOvercharged);
          setDashReadyPct(Math.round((1 - player.dashCd / player.dashMaxCd) * 100));
          setPulseReadyPct(Math.round((1 - player.pulseCd / player.pulseMaxCd) * 100));
        }

        // Warmth Beacon + Campfire gentle regen
        const beaconCount = pads.filter((p) => p.kind === 'beacon').length;
        if (Math.hypot(player.x - cx, player.y - cy) < 145 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + (3.5 + beaconCount * 4.5 + gearStats.warmth * 0.12 + wingmanWarmthTotal * 0.08) * dt);
          setHp(Math.round(player.hp));
        }

        // Scavenge Crates & Abandoned Rovers
        for (let i = crates.length - 1; i >= 0; i--) {
          const cr = crates[i];
          if (Math.hypot(player.x - cr.x, player.y - cr.y) < 42) {
            crates.splice(i, 1);
            curWood += cr.wood;
            curScrap += cr.scrap;
            curScore += 60;
            setWood(curWood);
            setScrap(curScrap);
            setScore(Math.round(curScore));
            if (cr.hasMedkit) {
              player.hp = Math.min(player.maxHp, player.hp + 26);
              setHp(Math.round(player.hp));
            }
            popups.push({ x: cr.x, y: cr.y - 18, text: `+${cr.wood}W +${cr.scrap}S`, color: '#fbbf24', life: 1.1 });
            playSfx('ui_equip', 0.85);
          }
        }

        // Rescue Stranded Heroes (`🆘`)
        for (let i = stranded.length - 1; i >= 0; i--) {
          const st = stranded[i];
          if (Math.hypot(player.x - st.x, player.y - st.y) < 46) {
            stranded.splice(i, 1);
            const rLoadout = getSpriteLoadout(st.sprite.id, econ);
            const rStats = computeSpriteGearStats(rLoadout);
            const rMaxHp = 95 + rStats.defense * 2;
            squad.push({
              sprite: st.sprite,
              img: st.img,
              loadout: rLoadout,
              isWingman: false,
              x: st.x,
              y: st.y,
              angle: (squad.length * Math.PI * 2) / 5,
              fireCd: 0.4,
              recoil: 0,
              facing: 1,
              hp: rMaxHp,
              maxHp: rMaxHp,
              dazedTimer: 0,
              speedMult: 1 + rStats.speedPct / 100,
              fireRateMult: 1 + rStats.speedPct / 150,
              dmgBonus: Math.round(rStats.defense * 0.25),
              miningPct: rStats.miningPct,
              warmth: rStats.warmth,
            });
            rescuedIds.push(st.sprite.id);
            rescuedNames.push(st.sprite.name);
            setSquadCount(squad.length);
            curScore += 150;
            setScore(Math.round(curScore));
            popups.push({ x: st.x, y: st.y - 26, text: `RESCUED ${st.sprite.name}!`, color: '#34d399', life: 1.5, big: true });
            playSfx('rescue');
          }
        }

        // Player Weapon: Manual Cursor Fire (Left-Click hold) OR Smart Auto-Fire!
        player.fireCd -= dt;
        if (player.fireCd <= 0) {
          if (mouseState.down && !mouseState.isTouch) {
            const ang = Math.atan2(mouseState.worldY - player.y, mouseState.worldX - player.x);
            firePlayerWeapon(ang);
          } else if (autoFireRef.current && zombies.length > 0) {
            const target = [...zombies].sort(
              (a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)
            )[0];
            if (Math.hypot(target.x - player.x, target.y - player.y) < 380) {
              const ang = Math.atan2(target.y - player.y, target.x - player.x);
              firePlayerWeapon(ang);
            }
          }
        }

        // Wingmen & Rescued Squad Follow, Shoot & Repair Barricades!
        squad.forEach((m, idx) => {
          if (m.recoil > 0) m.recoil = Math.max(0, m.recoil - dt * 6);
          if (m.dazedTimer > 0) {
            m.dazedTimer -= dt;
            if (m.dazedTimer <= 0) {
              m.hp = m.maxHp;
              popups.push({ x: m.x, y: m.y - 22, text: `${m.sprite.name} BACK UP!`, color: '#fde047', life: 1.0 });
            }
            return;
          }
          if (Math.hypot(m.x - cx, m.y - cy) < 150 && m.hp < m.maxHp) {
            m.hp = Math.min(m.maxHp, m.hp + (4.5 + m.warmth * 0.15) * dt);
          }

          m.angle += dt * (m.isWingman ? 0.9 : 0.72) * m.speedMult;
          const anchorX = m.isWingman ? player.x * 0.65 + cx * 0.35 : cx;
          const anchorY = m.isWingman ? player.y * 0.65 + cy * 0.35 : cy;
          const orbitR = m.isWingman ? 68 : 96;
          const tx = Math.max(48, Math.min(W - 48, anchorX + Math.cos(m.angle + idx * 2.1) * orbitR));
          const ty = Math.max(48, Math.min(H - 48, anchorY + Math.sin(m.angle + idx * 2.1) * (orbitR * 0.78)));
          const dx = tx - m.x;
          const dy = ty - m.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > 8) {
            const spd = 175 * m.speedMult;
            const resCol = resolveCoverCollision(m.x + (dx / d) * spd * dt, m.y + (dy / d) * spd * dt, 15);
            m.x = resCol.x;
            m.y = resCol.y;
            m.facing = dx >= 0 ? 1 : -1;
          }
          const dmgPad = pads.find((p) => p.kind && p.hp < p.maxHp);
          if (dmgPad) dmgPad.hp = Math.min(dmgPad.maxHp, dmgPad.hp + (m.isWingman ? 8 : 5) * dt);

          m.fireCd -= dt;
          if (m.fireCd <= 0 && zombies.length > 0) {
            const z = [...zombies].sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
            if (Math.hypot(z.x - m.x, z.y - m.y) < (m.isWingman ? 340 : 300)) {
              m.fireCd = Math.max(0.24, (m.isWingman ? 0.48 : 0.6) / m.fireRateMult);
              m.recoil = 0.9;
              const ang = Math.atan2(z.y - m.y, z.x - m.x);
              shots.push({
                x: m.x,
                y: m.y - 10,
                vx: Math.cos(ang) * 490,
                vy: Math.sin(ang) * 490,
                color: m.isWingman ? '#fbbf24' : '#38bdf8',
                dmg: Math.round(((m.isWingman ? 17 : 14) + m.dmgBonus) * squadDmgMult),
                life: 0.8,
              });
            }
          }
        });

        // Auto-Turrets Fire (Boosted +35% by East Solar Overdrive!)
        const solarBoost = anyOvercharged ? 1.35 : 1.0;
        for (const pad of pads) {
          if (pad.kind !== 'turret') continue;
          pad.fireCd -= dt;
          if (pad.fireCd <= 0 && zombies.length > 0) {
            const z = [...zombies].sort((a, b) => Math.hypot(a.x - pad.x, a.y - pad.y) - Math.hypot(b.x - pad.x, b.y - pad.y))[0];
            if (Math.hypot(z.x - pad.x, z.y - pad.y) < 380) {
              pad.fireCd = Math.max(0.14, 0.4 / (turretRateMult * solarBoost));
              const ang = Math.atan2(z.y - pad.y, z.x - pad.x);
              pad.aimAngle = ang;
              pad.muzzleFlash = 1;
              shots.push({
                x: pad.x,
                y: pad.y - 8,
                vx: Math.cos(ang) * 560,
                vy: Math.sin(ang) * 560,
                color: anyOvercharged ? '#22d3ee' : '#34d399',
                dmg: Math.round(19 * (1 + tech.turret * 0.12) * solarBoost),
                life: 0.78,
              });
              playSfx('turret_fire', 0.6);
            }
          }
        }

        // Night Zombie Spawner (Compound Perimeter + North Subway Ambush Vents!)
        if (nightMode) {
          spawnCd -= dt;
          if (spawnCd <= 0) {
            spawnCd = Math.max(0.38, (1.28 - curDay * 0.12) * (isDaily && dailySpec.modifierId === 'overclock_turrets' ? 0.88 : 1));
            let zx = 0;
            let zy = 0;
            if (rng() < 0.24) {
              // Emerge from North Subway Ambush Vent!
              const vent = OUTPOST_SUBWAY_VENTS[Math.floor(rng() * OUTPOST_SUBWAY_VENTS.length)];
              zx = vent[0] + (rng() - 0.5) * 20;
              zy = vent[1] + 18;
            } else {
              const edge = Math.floor(rng() * 4);
              zx = edge === 0 ? rng() * W : edge === 1 ? W + 16 : edge === 2 ? rng() * W : -16;
              zy = edge === 0 ? -16 : edge === 1 ? rng() * H : edge === 2 ? H + 16 : rng() * H;
            }
            const roll = rng();
            const kind: ZombieKind = curDay >= 2 && roll < 0.2 ? 'brute' : roll < runnerBias ? 'runner' : 'shambler';
            const zHp = Math.round((kind === 'brute' ? 115 + curDay * 26 : kind === 'runner' ? 34 + curDay * 8 : 50 + curDay * 12) * zombieHpMult);
            zombies.push({
              id: zombieIdSeq++,
              kind,
              x: zx,
              y: zy,
              kx: 0,
              ky: 0,
              hp: zHp,
              maxHp: zHp,
              speed: kind === 'runner' ? 124 : kind === 'brute' ? 58 : 78,
              r: kind === 'brute' ? 22 : kind === 'runner' ? 13 : 15,
              hitFlash: 0,
            });
          }
        }

        // Update Zombies with Knockback & Cover Slide
        for (let i = zombies.length - 1; i >= 0; i--) {
          const z = zombies[i];
          if (z.hitFlash > 0) z.hitFlash -= dt;
          const dx = cx - z.x;
          const dy = cy - z.y;
          const dBase = Math.hypot(dx, dy) || 1;
          const isSiegeBoss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';

          if (z.kind === 'boss_spore') {
            z.summonCd = (z.summonCd ?? 4.5) - dt;
            if (z.summonCd <= 0) {
              z.summonCd = 5.5;
              for (const oy of [-28, 28]) {
                zombies.push({
                  id: zombieIdSeq++,
                  kind: 'runner',
                  x: z.x - 12,
                  y: z.y + oy,
                  kx: 0,
                  ky: 0,
                  hp: 28 + curDay * 6,
                  maxHp: 28 + curDay * 6,
                  speed: 126,
                  r: 13,
                  hitFlash: 0,
                });
              }
              popups.push({ x: z.x, y: z.y - 36, text: 'SPORE SWARM!', color: '#4ade80', life: 1.1 });
            }
          }

          // Decay knockback velocity
          z.kx *= Math.max(0, 1 - dt * 9);
          z.ky *= Math.max(0, 1 - dt * 9);

          const blockingPad = pads.find((p) => p.kind && Math.hypot(p.x - z.x, p.y - z.y) < z.r + 22);
          if (blockingPad) {
            blockingPad.hp -= (isSiegeBoss ? 40 : z.kind === 'brute' ? 24 : 14) * dt;
            if (barricadeSfxCd <= 0) {
              barricadeSfxCd = 0.36;
              playSfx('barricade_hit', 0.65);
            }
            if (blockingPad.hp <= 0) {
              blockingPad.kind = null;
              blockingPad.level = 0;
              breachedThisNight = true;
              cameraShake = Math.max(cameraShake, 0.55);
              popups.push({ x: blockingPad.x, y: blockingPad.y, text: 'BREACHED!', color: '#fb7185', life: 1.0, big: true });
              playSfx('barricade_hit', 1.0);
            }
          } else {
            const stepX = z.x + ((dx / dBase) * z.speed + z.kx) * dt;
            const stepY = z.y + ((dy / dBase) * z.speed + z.ky) * dt;
            const col = resolveCoverCollision(stepX, stepY, z.r);
            z.x = col.x;
            z.y = col.y;
            if (col.collided) {
              // Tangential slide around obstacle so zombies never snag on convoy trucks
              z.x += (-dy / dBase) * z.speed * 0.45 * dt;
              z.y += (dx / dBase) * z.speed * 0.45 * dt;
            }
          }

          // Hit Squad
          for (const m of squad) {
            if (m.dazedTimer > 0) continue;
            if (Math.hypot(m.x - z.x, m.y - z.y) < z.r + 16) {
              m.hp -= (isSiegeBoss ? 18 : 10) * dt;
              if (m.hp <= 0) {
                m.hp = 0;
                m.dazedTimer = 5.5;
                popups.push({ x: m.x, y: m.y - 24, text: `💫 ${m.sprite.name} DAZED`, color: '#fb7185', life: 1.2 });
              }
            }
          }

          // Hit Player
          if (player.invuln <= 0 && Math.hypot(player.x - z.x, player.y - z.y) < z.r + 18) {
            const taken = Math.max(3, Math.round((isSiegeBoss ? 22 : 12) * (1 - player.armorPct)));
            player.hp -= taken;
            player.invuln = 0.6;
            player.hitFlash = 1.0;
            cameraShake = Math.max(cameraShake, 0.55);
            setHp(Math.max(0, Math.round(player.hp)));
            playSfx('hit', 0.95);
            if (player.hp <= 0) {
              finishRun(false);
              break;
            }
          }

          // Hit Base Campfire
          if (dBase < 36) {
            curBaseHp -= (isSiegeBoss ? 36 : z.kind === 'brute' ? 24 : 14) * dt;
            setBaseHp(Math.max(0, Math.round(curBaseHp)));
            if (curBaseHp <= 0) {
              finishRun(false);
              break;
            }
          }

          if (z.hp <= 0) {
            zombies.splice(i, 1);
            curScore += isSiegeBoss ? 460 : z.kind === 'brute' ? 70 : 28;
            setScore(Math.round(curScore));
            if (isSiegeBoss) {
              siegeBossDefeatedThisNight = true;
              bossesDefeatedRun += 1;
              hitStop = Math.max(hitStop, 0.045);
              cameraShake = Math.max(cameraShake, 1.0);
              const bName = z.bossName || 'Apex Siege Boss';
              setSiegeBossName(bName);
              const loot = grantBossEncounterLoot('deadblock-outpost', bName, Math.max(1, Math.floor(curDay / 3)), 0, false);
              unbankedCrates.push(loot.crateTier);
              setUnbankedCratesUi([...unbankedCrates]);
              setSiegeLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
              popups.push({ x: z.x, y: z.y - 34, text: `👑 ${bName.toUpperCase()} SLAIN! +1 BOSS CORE!`, color: '#fbbf24', life: 2.3, big: true });
              playSfx('dawn_fanfare');
            }
          }
        }

        // Update Shots (Hit Zombies OR Shootable Fuel Barrels!)
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.life -= dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.life <= 0) {
            shots.splice(i, 1);
            continue;
          }

          let consumed = false;
          // Check Explosive Fuel Barrels first!
          for (const b of barrels) {
            if (b.hp <= 0) continue;
            if (Math.hypot(b.x - s.x, b.y - s.y) < 22) {
              b.hp -= s.dmg;
              b.hitFlash = 1;
              shots.splice(i, 1);
              consumed = true;
              if (b.hp <= 0) detonateBarrel(b);
              else playSfx('hit', 0.6);
              break;
            }
          }
          if (consumed) continue;

          // Check Zombies
          for (const z of zombies) {
            if (Math.hypot(z.x - s.x, z.y - s.y) < z.r + 8) {
              z.hp -= s.dmg;
              z.hitFlash = 0.14;
              const sLen = Math.hypot(s.vx, s.vy) || 1;
              const kb = (z.kind === 'boss_juggernaut' || z.kind === 'boss_spore') ? 18 : 85;
              z.kx += (s.vx / sLen) * kb;
              z.ky += (s.vy / sLen) * kb;
              if (s.fromPlayer) {
                popups.push({
                  x: z.x + (Math.random() - 0.5) * 14,
                  y: z.y - 16,
                  text: s.crit ? `${s.dmg}!` : `${s.dmg}`,
                  color: s.crit ? '#fb7185' : '#fef08a',
                  life: 0.55,
                  big: s.crit,
                });
              }
              shots.splice(i, 1);
              break;
            }
          }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 32 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // Sync mutable snapshot to HD-2D OutpostWorld3D
      const snap = outpost3dRef.current;
      if (snap) {
        snap.elapsed = elapsed;
        snap.nightMode = nightMode;
        snap.solarOverdrive = solarNodes.some((n) => n.overcharged);
        snap.cameraShake = cameraShake;
        snap.aimX = mouseState.worldX;
        snap.aimY = mouseState.worldY;
        snap.showAimReticle = phaseRef.current === 'playing' && mouseState.inside && !mouseState.isTouch;
        snap.player.x = player.x;
        snap.player.y = player.y;
        snap.player.vx = player.vx;
        snap.player.vy = player.vy;
        snap.player.facing = player.facing;
        snap.player.aimAngle = player.aimAngle;
        snap.player.walkPhase = player.walkPhase;
        snap.player.muzzleFlash = player.muzzleFlash;
        snap.player.dashing = player.dashTimer > 0;
        snap.player.hitFlash = player.hitFlash;
        snap.player.recoil = player.recoil;
        snap.player.speedNorm = Math.min(1, Math.hypot(player.vx, player.vy) / Math.max(1, player.speed));
        snap.squad = squad.map((m, idx) => ({
          id: `${m.sprite.id}-${idx}`,
          sprite: m.sprite,
          img: m.img,
          x: m.x,
          y: m.y,
          facing: m.facing,
          loadout: m.loadout,
          isWingman: m.isWingman,
          dazed: m.dazedTimer > 0,
          recoil: m.recoil,
        }));
      }

      // ================= RENDER HUD OVERLAY / 2D FALLBACK + TACTICAL RADAR =================
      let activeBoss: Zombie | null = null;
      for (const z of zombies) {
        if (z.kind === 'boss_juggernaut' || z.kind === 'boss_spore') {
          activeBoss = z;
          break;
        }
      }

      if (outpost3dActiveRef.current && snap?.projectToNorm) {
        ctx!.clearRect(0, 0, VW, VH);
        const proj = snap.projectToNorm;

        // Diegetic Player HP & Dash Cooldown Arcs right beneath Hero's feet!
        const pFoot = proj(player.x, player.y, 0.15);
        if (pFoot && phaseRef.current === 'playing') {
          const px = pFoot.nx * VW;
          const py = pFoot.ny * VH + 10;
          const hpFrac = Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp)));
          const dashFrac = Math.max(0, Math.min(1, 1 - player.dashCd / player.dashMaxCd));
          ctx!.save();
          ctx!.lineCap = 'round';
          // HP outer arc (bottom-left half)
          ctx!.strokeStyle = 'rgba(10, 12, 26, 0.72)';
          ctx!.lineWidth = 5;
          ctx!.beginPath();
          ctx!.arc(px, py, 24, Math.PI * 0.14, Math.PI * 0.86);
          ctx!.stroke();
          ctx!.strokeStyle = hpFrac > 0.35 ? '#34d399' : '#fb7185';
          ctx!.lineWidth = 3.5;
          ctx!.beginPath();
          ctx!.arc(px, py, 24, Math.PI * 0.14, Math.PI * (0.14 + 0.72 * hpFrac));
          ctx!.stroke();
          // Dash recharge thin cyan inner arc
          ctx!.strokeStyle = dashFrac >= 0.99 ? '#22d3ee' : 'rgba(34, 211, 238, 0.45)';
          ctx!.lineWidth = 2.5;
          ctx!.beginPath();
          ctx!.arc(px, py, 18.5, Math.PI * 0.2, Math.PI * (0.2 + 0.6 * dashFrac));
          ctx!.stroke();
          ctx!.restore();
        }

        // Projected Structure HP Bars
        for (const pad of pads) {
          if (!pad.kind) continue;
          const pt = proj(pad.x, pad.y, 1.9);
          if (!pt) continue;
          const sx = pt.nx * VW;
          const sy = pt.ny * VH;
          ctx!.fillStyle = 'rgba(10, 12, 26, 0.85)';
          ctx!.fillRect(sx - 18, sy - 4, 36, 5);
          ctx!.fillStyle = pad.hp / pad.maxHp > 0.35 ? '#34d399' : '#fb7185';
          ctx!.fillRect(sx - 18, sy - 4, 36 * Math.max(0, pad.hp / pad.maxHp), 5);
        }

        // Projected Solar Node Charge Badges
        for (const node of solarNodes) {
          const pt = proj(node.x, node.y, 2.55);
          if (!pt) continue;
          const sx = pt.nx * VW;
          const sy = pt.ny * VH;
          ctx!.fillStyle = 'rgba(9, 14, 30, 0.85)';
          ctx!.beginPath();
          ctx!.roundRect(sx - 28, sy - 10, 56, 15, 7);
          ctx!.fill();
          ctx!.fillStyle = node.overcharged ? '#22d3ee' : '#94a3b8';
          ctx!.font = '900 9px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.fillText(node.overcharged ? '⚡ OVERDRIVE' : `SOLAR ${Math.round(node.charge * 100)}%`, sx, sy + 1);
        }

        // Projected 🆘 Rescue Beacons
        for (const st of stranded) {
          const pt = proj(st.x, st.y, 2.45);
          if (!pt) continue;
          const sx = pt.nx * VW;
          const sy = pt.ny * VH;
          ctx!.fillStyle = '#f43f5e';
          ctx!.beginPath();
          ctx!.roundRect(sx - 19, sy - 12, 38, 18, 9);
          ctx!.fill();
          ctx!.fillStyle = '#ffffff';
          ctx!.font = '900 10.5px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.fillText('🆘', sx, sy + 1);
        }

        // Projected Damage / Crit / Salvage Popups
        for (const p of popups) {
          const pt = proj(p.x, p.y, 2.15);
          if (!pt) continue;
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, p.life * 1.4);
          ctx!.font = p.big ? '900 15px "Plus Jakarta Sans", sans-serif' : '900 12.5px "Plus Jakarta Sans", sans-serif';
          ctx!.textAlign = 'center';
          ctx!.strokeStyle = 'rgba(7, 10, 22, 0.92)';
          ctx!.lineWidth = 3.5;
          ctx!.strokeText(p.text, pt.nx * VW, pt.ny * VH);
          ctx!.fillStyle = p.color;
          ctx!.fillText(p.text, pt.nx * VW, pt.ny * VH);
          ctx!.restore();
        }
      } else {
        // 2D Scrolling Camera Fallback Renderer (centered smoothly on player)
        const camX = Math.max(0, Math.min(W - VW, player.x - VW / 2));
        const camY = Math.max(0, Math.min(H - VH, player.y - VH / 2));
        ctx!.fillStyle = nightMode ? '#121625' : '#242d40';
        ctx!.fillRect(0, 0, VW, VH);

        ctx!.save();
        ctx!.translate(-camX, -camY);

        ctx!.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx!.lineWidth = 1.5;
        for (let x = 0; x <= W; x += 80) { ctx!.beginPath(); ctx!.moveTo(x, 0); ctx!.lineTo(x, H); ctx!.stroke(); }
        for (let y = 0; y <= H; y += 80) { ctx!.beginPath(); ctx!.moveTo(0, y); ctx!.lineTo(W, y); ctx!.stroke(); }

        // Sector Cover Obstacles
        for (const c of OUTPOST_COVER) {
          ctx!.fillStyle = c.kind === 'truck' ? '#475569' : c.kind === 'ridge_wall' ? '#1e3a52' : '#334155';
          ctx!.strokeStyle = c.kind === 'ridge_wall' ? '#22d3ee' : '#0f172a';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.roundRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 6);
          ctx!.fill();
          ctx!.stroke();
        }

        // Solar Nodes
        for (const node of solarNodes) {
          ctx!.fillStyle = node.overcharged ? '#22d3ee' : '#0e7490';
          ctx!.beginPath();
          ctx!.arc(node.x, node.y, 18, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Explosive Fuel Barrels
        for (const b of barrels) {
          if (b.hp <= 0) continue;
          ctx!.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#dc2626';
          ctx!.strokeStyle = '#fbbf24';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.arc(b.x, b.y, 13, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.stroke();
        }

        // Central Campfire
        ctx!.fillStyle = '#f97316';
        ctx!.beginPath();
        ctx!.arc(cx, cy, 16 + Math.sin(elapsed * 10) * 2, 0, Math.PI * 2);
        ctx!.fill();

        // Build Pads
        for (const pad of pads) {
          if (!pad.kind) {
            ctx!.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx!.strokeRect(pad.x - 18, pad.y - 14, 36, 28);
          } else {
            ctx!.fillStyle = pad.kind === 'turret' ? '#10b981' : pad.kind === 'beacon' ? '#f59e0b' : pad.kind === 'generator' ? '#38bdf8' : '#b45309';
            ctx!.fillRect(pad.x - 18, pad.y - 14, 36, 28);
          }
        }

        // Crates, Stranded, Squad, Zombies, Shots, Blasts & Player
        for (const cr of crates) {
          ctx!.fillStyle = cr.isCar ? '#475569' : '#d97706';
          ctx!.fillRect(cr.x - 16, cr.y - 12, 32, 24);
        }
        for (const st of stranded) {
          if (st.img.complete && st.img.naturalWidth > 0) ctx!.drawImage(st.img, st.x - 24, st.y - 38, 48, 48);
        }
        for (const m of squad) {
          drawArticulatedSpriteWithGear(ctx!, m.sprite, m.img, {
            x: m.x, y: m.y + 8, size: 48, facing: m.facing, elapsed, walkPhase: elapsed * 9, moving: m.dazedTimer <= 0, loadout: m.loadout,
          });
        }
        for (const z of zombies) {
          ctx!.fillStyle = z.hitFlash > 0 ? '#ffffff' : z.kind === 'boss_juggernaut' ? '#e11d48' : z.kind === 'brute' ? '#9333ea' : '#4ade80';
          ctx!.beginPath(); ctx!.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx!.fill();
        }
        for (const bl of blasts) {
          const pct = bl.age / bl.maxAge;
          ctx!.save();
          ctx!.globalAlpha = (1 - pct) * 0.55;
          ctx!.fillStyle = bl.color;
          ctx!.beginPath(); ctx!.arc(bl.x, bl.y, bl.radius * (0.3 + pct * 0.7), 0, Math.PI * 2); ctx!.fill();
          ctx!.restore();
        }
        for (const s of shots) {
          ctx!.fillStyle = s.color;
          ctx!.beginPath(); ctx!.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx!.fill();
        }
        drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
          x: player.x, y: player.y + 10, size: 58, facing: player.facing, elapsed, walkPhase: player.walkPhase,
          moving: Math.hypot(player.vx, player.vy) > 10, dashing: player.dashTimer > 0, hitFlash: player.hitFlash, recoil: player.recoil, loadout,
        });
        for (const p of popups) {
          ctx!.save(); ctx!.globalAlpha = Math.min(1, p.life); ctx!.fillStyle = p.color;
          ctx!.font = '900 13px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText(p.text, p.x, p.y); ctx!.restore();
        }
        ctx!.restore();
      }

      // ================= SCREEN-SPACE TACTICAL OVERLAYS (BOSS BAR, RADAR & MOBILE THUMBSTICK) =================
      if (activeBoss) {
        const bw = 320;
        const bx = VW / 2 - bw / 2;
        const by = 14;
        ctx!.fillStyle = 'rgba(20, 8, 18, 0.92)';
        ctx!.strokeStyle = '#f43f5e';
        ctx!.lineWidth = 2;
        ctx!.beginPath(); ctx!.roundRect(bx - 12, by - 2, bw + 24, 34, 10); ctx!.fill(); ctx!.stroke();
        ctx!.fillStyle = '#fef08a'; ctx!.font = '900 11.5px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
        ctx!.fillText(`⚠️ APEX SIEGE BOSS: ${(activeBoss.bossName || 'SIEGE BOSS').toUpperCase()}`, VW / 2, by + 11);
        ctx!.fillStyle = '#1e1b4b'; ctx!.fillRect(bx, by + 17, bw, 8);
        ctx!.fillStyle = '#f43f5e'; ctx!.fillRect(bx, by + 17, bw * Math.max(0, activeBoss.hp / activeBoss.maxHp), 8);
      }

      // Corner Tactical Radar (top-right during active combat — scales compactly on mobile!)
      if (phaseRef.current === 'playing') {
        const rw = VW < 520 ? 112 : 148;
        const rh = Math.round(rw * (H / W));
        const rx = VW - rw - 10;
        const ry = 10;
        const rSx = rw / W;
        const rSy = rh / H;
        ctx!.save();
        ctx!.fillStyle = 'rgba(8, 12, 26, 0.82)';
        ctx!.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath(); ctx!.roundRect(rx, ry, rw, rh, 10); ctx!.fill(); ctx!.stroke();

        // Cover rectangles on radar
        ctx!.fillStyle = 'rgba(148, 163, 184, 0.35)';
        for (const c of OUTPOST_COVER) {
          ctx!.fillRect(rx + (c.x - c.w / 2) * rSx, ry + (c.y - c.h / 2) * rSy, Math.max(2, c.w * rSx), Math.max(2, c.h * rSy));
        }
        // Central campfire & Extraction Beacon
        ctx!.fillStyle = '#fb923c';
        ctx!.beginPath(); ctx!.arc(rx + cx * rSx, ry + cy * rSy, 3.2, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = '#34d399';
        ctx!.fillRect(rx + OUTPOST_EXTRACTION_BEACON.x * rSx - 2, ry + OUTPOST_EXTRACTION_BEACON.y * rSy - 2, 4, 4);

        // Build Pads
        for (const pad of pads) {
          ctx!.fillStyle = pad.kind ? '#34d399' : 'rgba(251, 191, 36, 0.45)';
          ctx!.fillRect(rx + pad.x * rSx - 1.5, ry + pad.y * rSy - 1.5, 3, 3);
        }
        // Solar Nodes (cyan)
        for (const n of solarNodes) {
          ctx!.fillStyle = n.overcharged ? '#67e8f9' : '#0891b2';
          ctx!.beginPath(); ctx!.arc(rx + n.x * rSx, ry + n.y * rSy, 2.8, 0, Math.PI * 2); ctx!.fill();
        }
        // Explosive Barrels (orange-red)
        for (const b of barrels) {
          if (b.hp <= 0) continue;
          ctx!.fillStyle = '#f97316';
          ctx!.fillRect(rx + b.x * rSx - 1.5, ry + b.y * rSy - 1.5, 3, 3);
        }
        // Crates (gold)
        ctx!.fillStyle = '#fde047';
        for (const cr of crates) {
          ctx!.fillRect(rx + cr.x * rSx - 1.5, ry + cr.y * rSy - 1.5, 3, 3);
        }
        // Stranded Heroes (pulsing pink)
        ctx!.fillStyle = '#f43f5e';
        for (const st of stranded) {
          ctx!.beginPath(); ctx!.arc(rx + st.x * rSx, ry + st.y * rSy, 3.2, 0, Math.PI * 2); ctx!.fill();
        }
        // Incoming Zombies (crimson dots)
        for (const z of zombies) {
          const boss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';
          ctx!.fillStyle = boss ? '#fde047' : '#ef4444';
          ctx!.beginPath(); ctx!.arc(rx + z.x * rSx, ry + z.y * rSy, boss ? 3.8 : 2, 0, Math.PI * 2); ctx!.fill();
        }
        // Player dot (bright cyan)
        ctx!.fillStyle = '#22d3ee';
        ctx!.strokeStyle = '#ffffff';
        ctx!.lineWidth = 1.2;
        ctx!.beginPath(); ctx!.arc(rx + player.x * rSx, ry + player.y * rSy, 3.4, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
        ctx!.restore();
      }

      // Floating Mobile Virtual Thumbstick Ring (renders cleanly under left thumb while dragging)
      if (joy.active && phaseRef.current === 'playing') {
        ctx!.save();
        ctx!.strokeStyle = 'rgba(34, 211, 238, 0.55)';
        ctx!.fillStyle = 'rgba(12, 18, 36, 0.35)';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.arc(joy.originX, joy.originY, 54, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = 'rgba(34, 211, 238, 0.85)';
        ctx!.beginPath();
        ctx!.arc(joy.curX, joy.curY, 22, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.restore();
      }

      raf = window.requestAnimationFrame(loop);
    }

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [runSeed]);

  const dbBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && x.def.category === 'arcade');
  const totalBoxes = getTotalUnopenedBoxes(economy);
  const currentRiskMult = getRiskMultiplier(dayNum);
  const nextRiskMult = getRiskMultiplier(dayNum + 1);

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl border-2 border-amber-500/45">
      {/* Compact Survivor Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-[#1c172c] px-3 py-2 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
          <span className="font-display text-sm text-amber-400">DEADBLOCK</span>
          {dailyOp && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10.5px] text-cyan-200">
              <Calendar className="h-3 w-3" />
              <span>{dailySpec.codename}</span>
            </span>
          )}
          <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 ${isNight ? 'bg-indigo-600/40 text-indigo-100' : 'bg-amber-400/20 text-amber-200'}`}>
            {isNight ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            <span>{isNight ? `N${dayNum}` : `D${dayNum}`} · {phaseTimer}s</span>
          </span>
          <span className="rounded-lg bg-rose-500/20 px-2 py-0.5 tabular-nums text-rose-200"><Heart className="mr-0.5 inline h-3 w-3" />{hp}/{maxHp}</span>
          <span className="rounded-lg bg-orange-500/20 px-2 py-0.5 tabular-nums text-orange-200"><Flame className="mr-0.5 inline h-3 w-3" />{baseHp}</span>
          <span className="rounded-lg bg-amber-900/50 px-2 py-0.5 tabular-nums text-amber-200">🪵{wood}</span>
          <span className="rounded-lg bg-slate-700/70 px-2 py-0.5 tabular-nums text-cyan-200">⚙️{scrap}</span>
          <span className="rounded-lg bg-emerald-500/20 px-2 py-0.5 tabular-nums text-emerald-200"><Users className="mr-0.5 inline h-3 w-3" />{squadCount}</span>
          {phase === 'playing' && (
            <span className="hidden rounded-lg border border-white/12 bg-white/8 px-2 py-0.5 text-[10.5px] text-indigo-200 lg:inline">
              {sectorLabel}
            </span>
          )}
          {solarOverdrive && phase === 'playing' && (
            <span className="inline-flex items-center gap-0.5 rounded-lg border border-cyan-300/65 bg-cyan-500/25 px-2 py-0.5 text-[10.5px] text-cyan-100">
              <Zap className="h-3 w-3 text-cyan-300" />
              <span>SOLAR +35%</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {phase === 'playing' && (
            <button
              type="button"
              onClick={() => {
                setAutoFire((v) => !v);
                playSfx('ui_tab');
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10.5px] font-extrabold transition ${
                autoFire
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-white/8 text-slate-300'
              }`}
              title="Toggle Smart Auto-Fire (Left-Click always fires at cursor)"
            >
              <Crosshair className="h-3 w-3" />
              <span className="hidden sm:inline">Auto {autoFire ? 'ON' : 'OFF'}</span>
            </button>
          )}
          {!isNight && phase === 'playing' && (
            <button type="button" onClick={() => actionsRef.current.skipToNight()} className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1 text-[11px]">
              Night &rarr;
            </button>
          )}
          {webglOk && (
            <button
              type="button"
              onClick={cycleRenderMode}
              className="btn-arcade btn-arcade-indigo inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[10.5px] text-cyan-200"
              title="Toggle HD-2D 3D High / 3D Eco / 2D Classic"
            >
              <Layers className="h-3 w-3" />
              <span>{render3D ? (gfxQuality === 'high' ? '3D HIGH' : '3D ECO') : '2D'}</span>
            </button>
          )}
          <button type="button" onClick={() => setWardrobeOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl p-1.5" aria-label="Wardrobe">
            <Shirt className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => startRun(dailyOp)} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Restart">
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
          </button>
          <button type="button" onClick={handleToggleMute} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Mute">
            {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
              else stageRef.current?.requestFullscreen?.().catch(() => {});
            }}
            className="btn-arcade btn-arcade-indigo rounded-xl p-1.5"
            aria-label="Fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
          </button>
        </div>
      </div>

      {/* HD-2D 3D + HUD Overlay Survival Arena */}
      <div className="relative min-h-[390px] w-full overflow-hidden bg-[#131722] sm:min-h-0 sm:aspect-video">
        {mount3D && (
          <div className="pointer-events-none absolute inset-0 z-0">
            <Suspense fallback={null}>
              <OutpostWorld3D
                stateRef={outpost3dRef}
                quality={gfxQuality}
                onReady={() => setOutpost3dReady(true)}
              />
            </Suspense>
          </div>
        )}
        <canvas ref={canvasRef} width={900} height={506} className="relative z-[1] block h-full min-h-[390px] w-full cursor-crosshair touch-none sm:min-h-0" />

        {/* Mobile Left-Thumb Hint Pill (fades unobtrusively on small touch viewports) */}
        {phase === 'playing' && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full border border-cyan-400/30 bg-[#0b1024]/70 px-2.5 py-1 text-[10px] font-extrabold text-cyan-200/80 backdrop-blur-sm sm:hidden">
            Drag Left = Move
          </div>
        )}

        {/* Right-Hand Action Cluster (Dash + Pulse + Mobile Collapsible Build Wheel) */}
        {phase === 'playing' && (
          <div className="absolute bottom-3 right-3 z-10 flex flex-col items-end gap-2">
            {mobileBuildOpen && (
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-amber-400/50 bg-[#121028]/95 p-2 shadow-2xl backdrop-blur-md sm:hidden">
                <button type="button" onClick={() => { actionsRef.current.buildStructure('barricade'); setMobileBuildOpen(false); }} className="btn-arcade btn-arcade-gold rounded-xl px-2.5 py-1.5 text-[10.5px]">
                  Wall (15W)
                </button>
                <button type="button" onClick={() => { actionsRef.current.buildStructure('turret'); setMobileBuildOpen(false); }} className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-[10.5px]">
                  Turret (20S)
                </button>
                <button type="button" onClick={() => { actionsRef.current.buildStructure('beacon'); setMobileBuildOpen(false); }} className="btn-arcade btn-arcade-pink rounded-xl px-2.5 py-1.5 text-[10.5px]">
                  Beacon
                </button>
                <button type="button" onClick={() => { actionsRef.current.buildStructure('generator'); setMobileBuildOpen(false); }} className="btn-arcade btn-arcade-cyan rounded-xl px-2.5 py-1.5 text-[10.5px]">
                  Gen (25S)
                </button>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileBuildOpen((v) => !v)}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-amber-400/60 bg-amber-500/25 text-amber-100 shadow-xl backdrop-blur-md sm:hidden"
                aria-label="Toggle Quick Build Wheel"
              >
                <Hammer className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => actionsRef.current.triggerPulse()}
                disabled={pulseReadyPct < 100}
                className={`relative flex h-11 items-center gap-1 rounded-2xl border-2 px-3 text-[11px] font-extrabold shadow-xl backdrop-blur-md transition ${
                  pulseReadyPct >= 100
                    ? 'border-fuchsia-300/75 bg-fuchsia-500/30 text-white hover:bg-fuchsia-500/45'
                    : 'border-white/15 bg-[#0f1328]/80 text-slate-400'
                }`}
                title="Pulse Blast Grenade [Q / E]"
              >
                <span>💥</span>
                <span className="hidden sm:inline">[Q] Pulse</span>
                {pulseReadyPct < 100 && <span className="tabular-nums text-[10px]">{pulseReadyPct}%</span>}
              </button>
              <button
                type="button"
                onClick={() => actionsRef.current.triggerDash()}
                disabled={dashReadyPct < 100}
                className={`relative flex h-11 items-center gap-1 rounded-2xl border-2 px-3.5 text-[11px] font-extrabold shadow-xl backdrop-blur-md transition ${
                  dashReadyPct >= 100
                    ? 'border-cyan-300/80 bg-cyan-500/35 text-white hover:bg-cyan-500/50'
                    : 'border-white/15 bg-[#0f1328]/80 text-slate-400'
                }`}
                title="Tactical Dash [Spacebar]"
              >
                <Zap className="h-4 w-4 text-cyan-200" />
                <span className="hidden sm:inline">[Space] Dash</span>
                {dashReadyPct < 100 && <span className="tabular-nums text-[10px]">{dashReadyPct}%</span>}
              </button>
            </div>
          </div>
        )}

        {/* Desktop Quick-Build Bar (Hotkeys 1–4, hidden on tiny mobile since Mobile has Build Wheel) */}
        {phase === 'playing' && (
          <div className="absolute bottom-3 left-3 z-10 hidden items-center gap-1.5 rounded-2xl border border-amber-400/45 bg-[#121028]/90 px-2.5 py-1.5 text-[10.5px] shadow-2xl backdrop-blur-md sm:flex">
            <span className="inline-flex items-center gap-1 whitespace-nowrap font-extrabold text-amber-300">
              <Hammer className="h-3.5 w-3.5" />
            </span>
            <button type="button" onClick={() => actionsRef.current.buildStructure('barricade')} className="btn-arcade btn-arcade-gold whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px]">
              [1] Wall (15W)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('turret')} className="btn-arcade btn-arcade-mint whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px]">
              [2] Turret (20S)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('beacon')} className="btn-arcade btn-arcade-pink whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px]">
              [3] Beacon
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('generator')} className="btn-arcade btn-arcade-cyan whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px]">
              [4] Gen (25S)
            </button>
          </div>
        )}

        {/* Ready Overlay with Daily Operation Mode, Wingman Loadout & Base Tech */}
        {phase === 'ready' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-start overflow-y-auto bg-[#0d101b]/82 p-3 text-center backdrop-blur-sm sm:justify-center sm:p-4">
            <div className="mb-2 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#151234] p-1 sm:mb-2.5">
              <button
                type="button"
                onClick={() => setTechOpen(false)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:px-4 ${!techOpen ? 'bg-amber-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Shield className="mr-1 inline h-3.5 w-3.5" />Mission
              </button>
              <button
                type="button"
                onClick={() => setTechOpen(true)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:px-4 ${techOpen ? 'bg-cyan-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Wrench className="mr-1 inline h-3.5 w-3.5" />Base Tech ({economy?.outpostScrap ?? 0}⚙️)
              </button>
            </div>

            {!techOpen ? (
              <>
                <span className="rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200 sm:px-3 sm:py-1 sm:text-[11px]">
                  4-Sector HD-2D Survival · Push-Your-Luck Extraction
                </span>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-3xl">DEADBLOCK OUTPOST</h2>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => { setDailyOp(false); playSfx('ui_tab'); }}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition sm:px-3.5 sm:text-xs ${
                      !dailyOp ? 'border-amber-300 bg-amber-400/25 text-amber-100 shadow-lg' : 'border-white/15 bg-white/5 text-indigo-200 hover:bg-white/10'
                    }`}
                  >
                    Standard Survival
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDailyOp(true); playSfx('ui_tab'); }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition sm:px-3.5 sm:text-xs ${
                      dailyOp ? 'border-cyan-300 bg-cyan-400/25 text-cyan-100 shadow-lg' : 'border-white/15 bg-white/5 text-indigo-200 hover:bg-white/10'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Daily Op · {dailySpec.codename}</span>
                  </button>
                </div>

                {dailyOp ? (
                  <div className="mt-2 max-w-md rounded-xl border border-cyan-400/40 bg-cyan-950/55 px-3 py-1.5 text-[11px] sm:text-xs">
                    <div className="font-extrabold text-cyan-200">{dailySpec.dateKey} UTC · {dailySpec.modifierTitle}</div>
                    <div className="mt-0.5 text-[10.5px] text-cyan-100/85">{dailySpec.modifierDesc}</div>
                  </div>
                ) : (
                  <p className="mt-1.5 max-w-lg text-[11px] text-indigo-100/85 sm:text-xs">
                    WASD + Mouse Aim · <strong className="text-cyan-200">Space Dash</strong> · <strong className="text-fuchsia-200">Q Pulse</strong> · Shoot <strong className="text-orange-300">Fuel Barrels</strong>, charge <strong className="text-cyan-300">Solar Relays</strong>, and Extract at Dawn to bank Vault Key Shards &amp; Crates!
                  </p>
                )}

                {/* Pre-Deploy Multi-Sprite Squad & Geared Wingmen Strip */}
                <div className="mt-2.5 flex w-full max-w-lg flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#120e30]/90 px-2.5 py-2">
                  <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-2 py-1 text-left">
                    <SpriteAvatar sprite={activeHero} className="h-7 w-7 shrink-0" animate={false} />
                    <div className="leading-tight">
                      <div className="text-[9px] font-extrabold uppercase text-cyan-300">Lead Hero</div>
                      <div className="max-w-[82px] truncate text-[11px] font-extrabold text-white">{activeHero.name}</div>
                    </div>
                  </div>

                  {unlockedWingmanCandidates.length > 0 ? (
                    ([0, 1] as const).map((slotIdx) => {
                      const w = activeWingmen[slotIdx];
                      if (!w) return null;
                      const wStats = computeSpriteGearStats(getSpriteLoadout(w.id, economy ?? undefined));
                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          onClick={() => handleCycleWingman(slotIdx)}
                          title="Click to cycle Wingman from your unlocked Hero Roster"
                          className="flex items-center gap-1.5 rounded-xl border border-amber-300/45 bg-amber-400/12 px-2 py-1 text-left transition hover:border-amber-200 hover:bg-amber-400/20"
                        >
                          <SpriteAvatar sprite={w} className="h-7 w-7 shrink-0" animate={false} />
                          <div className="leading-tight">
                            <div className="text-[9px] font-extrabold uppercase text-amber-300">
                              Wing {slotIdx + 1} · {wStats.equippedCount}/5 Gear
                            </div>
                            <div className="max-w-[82px] truncate text-[11px] font-extrabold text-white">{w.name}</div>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-2 text-[10.5px] font-bold text-indigo-200/80">
                      🆘 Rescue Heroes in-run to unlock geared Wingmen!
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startRun(dailyOp)}
                  className={`btn-arcade mt-3 rounded-2xl px-6 py-2.5 text-sm sm:px-7 sm:py-3 ${dailyOp ? 'btn-arcade-cyan' : 'btn-arcade-gold'}`}
                >
                  <Play className="h-4 w-4" />
                  <span>{dailyOp ? `Deploy ${dailySpec.codename}` : 'Deploy to Outpost'}</span>
                </button>
              </>
            ) : (
              <div className="w-full max-w-2xl rounded-2xl border border-amber-400/35 bg-[#151234]/95 p-3.5 text-left">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="text-cyan-200">⚙️ {economy?.outpostScrap ?? 0} Outpost Scrap</span>
                  <span className="text-amber-200"><Coins className="mr-0.5 inline h-3.5 w-3.5" />{wallet?.tokens ?? 0}T</span>
                </div>
                {techMsg && <div className="mb-2 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-center text-[11px] font-bold text-emerald-200">{techMsg}</div>}
                <div className="grid gap-2 sm:grid-cols-2">
                  {OUTPOST_UPGRADES.map((u) => {
                    const rank = economy?.outpostUpgrades[u.id] ?? 0;
                    const maxed = rank >= u.maxRank;
                    const sCost = getUpgradeCost(u.baseCurrencyCost, rank);
                    const tCost = getUpgradeCost(u.tokenCostStep, rank);
                    return (
                      <div key={u.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0d0a24] px-3 py-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">{u.name} <span className="text-amber-300">Lv.{rank}/{u.maxRank}</span></div>
                          <div className="text-[10px] text-indigo-200/80">{u.effectLabel}</div>
                        </div>
                        {maxed ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-extrabold text-emerald-300">MAX</span>
                        ) : (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => handleBuyTech(u.id, false)} className="btn-arcade btn-arcade-cyan rounded-lg px-2 py-1 text-[10px]">{sCost}⚙️</button>
                            <button type="button" onClick={() => handleBuyTech(u.id, true)} className="btn-arcade btn-arcade-gold rounded-lg px-2 py-1 text-[10px]">{tCost}T</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 text-center">
                  <button type="button" onClick={() => startRun(dailyOp)} className="btn-arcade btn-arcade-gold rounded-xl px-6 py-2 text-xs">
                    <Play className="h-3.5 w-3.5" /><span>Deploy With Base Tech</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Push-Your-Luck Dawn Extraction Overlay */}
        {phase === 'dawn_break' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#0b0f1c]/90 p-3 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/65 bg-[#171336] p-4 text-center shadow-2xl sm:p-5">
              {siegeLoot ? <Crown className="mx-auto h-7 w-7 text-amber-300" /> : <Sun className="mx-auto h-7 w-7 text-amber-300" />}
              <h3 className="mt-1 font-display text-xl font-extrabold text-white sm:text-2xl">
                {siegeLoot ? `${siegeBossName} Defeated!` : `Night ${dayNum} Survived!`}
              </h3>

              {/* Unbanked Push-Your-Luck Haul Box */}
              <div className="mt-2.5 rounded-2xl border border-cyan-400/35 bg-[#0e0b26] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
                  <span className="text-cyan-200">UNBANKED RUN HAUL</span>
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-200">
                    Shard Multiplier: {currentRiskMult.toFixed(1)}×
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 font-extrabold">
                  <span className="rounded-xl border border-cyan-300/40 bg-cyan-500/15 px-2.5 py-1 text-cyan-100">
                    💎 ~{Math.round((24 + dayNum * 34 + barrelsUi * 8) * currentRiskMult)} Key Shards
                  </span>
                  {unbankedCratesUi.length > 0 && (
                    <span className="rounded-xl border border-amber-300/55 bg-amber-500/20 px-2.5 py-1 text-amber-100">
                      🎁 {unbankedCratesUi.length} Unbanked Crate{unbankedCratesUi.length > 1 ? 's' : ''}
                    </span>
                  )}
                  {siegeLoot && (
                    <span className="rounded-xl border border-rose-400/55 bg-rose-500/20 px-2.5 py-1 text-rose-100">
                      👑 +1 Boss Core
                    </span>
                  )}
                </div>
                {siegeLoot?.bossGear && (
                  <div className={`mx-auto mt-2 max-w-sm rounded-xl border ${GEAR_RARITY_META[siegeLoot.bossGear.rarity].borderClass} bg-[#151138] px-3 py-1.5`}>
                    <span className="text-[10px] font-extrabold text-rose-200">👑 BOSS DROP: </span>
                    <span className="font-display text-xs font-extrabold text-white">{siegeLoot.bossGear.name}</span>
                  </div>
                )}
                <p className="mt-2 text-[10.5px] text-indigo-200/80">
                  Extract safely to lock in 100% Shards &amp; Crates — or push into Night {dayNum + 1} for <strong className="text-amber-300">{nextRiskMult.toFixed(1)}× Shards</strong> (wiping forfeits unbanked crates!).
                </p>
              </div>

              <div className="mt-3.5 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => actionsRef.current.extractNow()} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Extract &amp; Bank Safely</span>
                </button>
                <button type="button" onClick={() => actionsRef.current.startNextDay()} className="btn-arcade btn-arcade-pink rounded-xl px-4 py-2 text-xs">
                  <Flame className="h-3.5 w-3.5" />
                  <span>Push Night {dayNum + 1} ({nextRiskMult.toFixed(1)}×)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Post-Run Summary Report */}
        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#080a16]/90 p-3 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/55 bg-[#151234] p-4 text-center shadow-2xl sm:p-5">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                  {summary.extracted ? 'Extraction Successful!' : 'Outpost Overrun'}
                </h3>
              </div>
              {dailyOp && (
                <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-cyan-200">
                  <Calendar className="h-3 w-3" />
                  <span>{dailySpec.codename} · {dailySpec.dateKey}</span>
                </div>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[#0d0a24] p-2">
                  <div className="text-[10px] font-bold text-indigo-300">Score</div>
                  <div className="font-display text-lg font-extrabold text-white">{summary.score}</div>
                </div>
                <div className="rounded-xl bg-[#0d0a24] p-2">
                  <div className="text-[10px] font-bold text-cyan-300">Key Shards</div>
                  <div className="font-display text-lg font-extrabold text-cyan-200">
                    +{(summary.shardsEarned?.standard ?? 0) + (summary.shardsEarned?.rare ?? 0) + (summary.shardsEarned?.holo ?? 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0d0a24] p-2">
                  <div className="text-[10px] font-bold text-amber-300">Tokens</div>
                  <div className="font-display text-lg font-extrabold text-amber-200">+{summary.tokensEarned}T</div>
                </div>
              </div>

              {/* Shard Breakdown + Banked/Forfeited Crates */}
              {summary.shardsEarned && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[10.5px] font-extrabold">
                  {summary.shardsEarned.standard > 0 && (
                    <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-emerald-200">+{summary.shardsEarned.standard} Std Shards</span>
                  )}
                  {summary.shardsEarned.rare > 0 && (
                    <span className="rounded-lg bg-cyan-500/15 px-2 py-0.5 text-cyan-200">+{summary.shardsEarned.rare} Rare Shards</span>
                  )}
                  {summary.shardsEarned.holo > 0 && (
                    <span className="rounded-lg bg-amber-500/18 px-2 py-0.5 text-amber-200">+{summary.shardsEarned.holo} Holo Shards</span>
                  )}
                </div>
              )}

              {summary.bankedBoxes && summary.bankedBoxes.length > 0 && (
                <div className="mt-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-extrabold text-emerald-200">
                  🎁 Banked {summary.bankedBoxes.map((b) => LOOT_BOX_META[b].label).join(' + ')}!
                </div>
              )}

              {summary.forfeitedBoxesCount && summary.forfeitedBoxesCount > 0 && (
                <div className="mt-2 rounded-xl border border-rose-400/45 bg-rose-500/15 px-3 py-1.5 text-[11px] font-extrabold text-rose-200">
                  💀 {summary.forfeitedBoxesCount} unbanked crate{summary.forfeitedBoxesCount > 1 ? 's' : ''} lost — extract at Dawn to lock in crates!
                </div>
              )}

              {summary.newlyUnlockedHeroes && summary.newlyUnlockedHeroes.length > 0 && (
                <div className="mt-2 rounded-xl border border-amber-300/65 bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-cyan-500/20 px-3 py-1.5 text-xs font-extrabold text-amber-100">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
                  Joined Living Sanctuary: {summary.newlyUnlockedHeroes.slice(0, 3).join(', ')}!
                </div>
              )}

              {summary.unlockedAwards.length > 0 && (
                <div className="mt-2 rounded-xl border border-amber-300/45 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-100">
                  <Award className="mr-1 inline h-3.5 w-3.5" />
                  Unlocked: {summary.unlockedAwards.map((a) => a.title).join(', ')}
                </div>
              )}

              {dbBounties.length > 0 && (
                <div className="mt-2 space-y-1 text-left text-[11px]">
                  {dbBounties.slice(0, 2).map(({ active, def }) => def && (
                    <div key={def.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-indigo-100">
                      <span>Contract: {def.title}</span>
                      <span className="font-extrabold text-emerald-300">{active.progress}/{def.target}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick D1 Daily / Global Leaderboard Submit */}
              <div className="mt-2.5 rounded-xl border border-white/12 bg-[#0d0a24] p-2">
                {rankStatus === 'posted' ? (
                  <div className="text-xs font-extrabold text-emerald-300">{rankMsg}</div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={10}
                      value={playerTag}
                      onChange={(e) => setPlayerTag(e.target.value.toUpperCase())}
                      placeholder="TAG (e.g. NEO)"
                      className="w-28 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      disabled={rankStatus === 'posting'}
                      onClick={handleSubmitRank}
                      className="btn-arcade btn-arcade-indigo flex-1 justify-center rounded-lg px-3 py-1.5 text-[11px]"
                    >
                      <Send className="h-3 w-3" />
                      <span>{rankStatus === 'posting' ? 'Posting...' : dailyOp ? 'Post Daily Score' : 'Post D1 Score'}</span>
                    </button>
                  </div>
                )}
                {rankStatus === 'error' && <div className="mt-1 text-[10.5px] text-amber-300">{rankMsg}</div>}
              </div>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => startRun(dailyOp)} className="btn-arcade btn-arcade-mint rounded-xl px-4 py-2 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /><span>Deploy Again</span>
                </button>
                <button type="button" onClick={() => setShareOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl px-4 py-2 text-xs">
                  <Share2 className="h-3.5 w-3.5" /><span>Share Flex</span>
                </button>
                <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                  <Gift className="h-3.5 w-3.5" /><span>3D Vault ({totalBoxes})</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <LootBoxModal open={lootOpen} onClose={() => setLootOpen(false)} />
      <SpriteWardrobeModal open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} onOpenLootBoxes={() => setLootOpen(true)} />
      <HeroShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        runContext={
          summary
            ? {
                score: summary.score,
                nightsSurvived: nightsSurvivedRun,
                rescuedNames: summary.rescuedNames,
                dailyOpCode: dailyOp ? dailySpec.codename : undefined,
              }
            : null
        }
      />
    </div>
  );
}
