import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Gift,
  Heart,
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
  Wrench,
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
  CRYPT_UPGRADES,
  ECONOMY_EVENT,
  LOOT_BOX_META,
  buyCryptUpgrade,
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
  type CryptUpgradeId,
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
  CRYPT_CX,
  CRYPT_CY,
  CRYPT_H,
  CRYPT_W,
  DOOR_POSITIONS,
  generateCryptFloor,
  getCryptBossForFloor,
  type CryptRoomDef,
  type DoorDir,
} from '../lib/cryptMap';
import {
  beginVirtualJoystick,
  createVirtualJoystick,
  drawDiegeticHeroArcs,
  drawTacticalRadarFrame,
  drawVirtualJoystickOverlay,
  endVirtualJoystick,
  getTierRiskMultiplier,
  resolveRectObstacles,
  stepSmoothVelocity,
  submitFlagshipD1Score,
  syncResponsiveOverlayCanvas,
  updateVirtualJoystick,
} from '../lib/hd2dActionKit';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import type { Crypt3DStateRef, CryptEnemyKind, CryptTelegraphSnap } from './CryptWorld3D';
import HeroShareModal from './HeroShareModal';
import LootBoxModal from './LootBoxModal';
import SpriteAvatar from './SpriteAvatar';
import SpriteWardrobeModal from './SpriteWardrobeModal';

const CryptWorld3D = lazy(() => import('./CryptWorld3D'));

type BoonId = 'chain_arc' | 'shield_drones' | 'vamp_siphon' | 'dash_nova' | 'twin_barrel' | 'wingman_overclock';

interface BoonDef {
  id: BoonId;
  name: string;
  desc: string;
  icon: string;
  accent: string;
}

const BOON_CATALOG: readonly BoonDef[] = [
  { id: 'chain_arc', name: 'Chain Arc Bolts', desc: 'Shots arc lightning to 2 nearby enemies for 55% DMG', icon: '⚡', accent: 'border-cyan-400/60 bg-cyan-500/15' },
  { id: 'shield_drones', name: 'Orbiting Shield Drones', desc: '+1 Plasma Drone orbiting you & slicing foes on contact', icon: '🛸', accent: 'border-violet-400/60 bg-violet-500/15' },
  { id: 'vamp_siphon', name: 'Vampiric Siphon', desc: 'Eliminating enemies restores +8 HP instantly', icon: '🩸', accent: 'border-rose-400/60 bg-rose-500/15' },
  { id: 'dash_nova', name: 'Dash Shockwave', desc: 'Tactical Dash unleashes a 130px plasma shockwave', icon: '💨', accent: 'border-emerald-400/60 bg-emerald-500/15' },
  { id: 'twin_barrel', name: 'Twin Barrel Split', desc: 'Fire an extra angled plasma bolt on every attack', icon: '🔫', accent: 'border-amber-400/60 bg-amber-500/15' },
  { id: 'wingman_overclock', name: 'Wingman Overclock', desc: '+45% Sanctuary Wingman attack speed & damage', icon: '🤖', accent: 'border-fuchsia-400/60 bg-fuchsia-500/15' },
];

interface CryptEnemy {
  id: number;
  kind: CryptEnemyKind;
  bossName?: string;
  x: number;
  y: number;
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  speed: number;
  r: number;
  hitFlash: number;
  fireCd: number;
  specialCd: number;
}

interface CryptShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  dmg: number;
  crit?: boolean;
  life: number;
  isEnemy?: boolean;
  fromPlayer?: boolean;
}

interface CryptWingman {
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  loadout: SpriteGearLoadout;
  x: number;
  y: number;
  angle: number;
  facing: 1 | -1;
  fireCd: number;
  recoil: number;
  dmgBonus: number;
  fireRateMult: number;
}

interface CryptGem {
  x: number;
  y: number;
  xp: number;
  color: string;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  big?: boolean;
}

export interface CryptOfSparksGameProps {
  initialDailyOp?: boolean;
}

export default function CryptOfSparksGame({ initialDailyOp = false }: CryptOfSparksGameProps = {}) {
  const dailySpec = useMemo(() => getDailyOperationSpec(), []);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'boon_draft' | 'floor_clear' | 'gameover'>('ready');
  const [dailyOp, setDailyOp] = useState(initialDailyOp);
  const [floorNum, setFloorNum] = useState(1);
  const [roomLabel, setRoomLabel] = useState('Floor 1 Airlock');
  const [hp, setHp] = useState(120);
  const [maxHp, setMaxHp] = useState(120);
  const [runLevel, setRunLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [autoFire, setAutoFire] = useState(true);
  const [dashReadyPct, setDashReadyPct] = useState(100);
  const [overloadReadyPct, setOverloadReadyPct] = useState(100);
  const [boonChoices, setBoonChoices] = useState<BoonDef[]>([]);
  const [activeBoons, setActiveBoons] = useState<BoonId[]>([]);
  const [unbankedCratesUi, setUnbankedCratesUi] = useState<LootBoxTier[]>([]);
  const [bossLoot, setBossLoot] = useState<BossLootResult | null>(null);
  const [bossDefeatedName, setBossDefeatedName] = useState('');
  const [floorsClearedRun, setFloorsClearedRun] = useState(0);

  const [forgeOpen, setForgeOpen] = useState(false);
  const [forgeMsg, setForgeMsg] = useState('');
  const [muted, setMuted] = useState(false);
  const [summary, setSummary] = useState<GameRunSummary | null>(null);
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [lootOpen, setLootOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [runSeed, setRunSeed] = useState(0);

  const [hydrated, setHydrated] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [render3D, setRender3D] = useState(true);
  const [gfxQuality, setGfxQuality] = useState<GfxQuality>('high');
  const [world3dReady, setWorld3dReady] = useState(false);
  const [navigatingAway, setNavigatingAway] = useState(false);

  const [playerTag, setPlayerTag] = useState('');
  const [rankStatus, setRankStatus] = useState<'idle' | 'posting' | 'posted' | 'error'>('idle');
  const [rankMsg, setRankMsg] = useState('');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const crypt3dRef = useRef<Crypt3DStateRef | null>(null);
  const world3dActiveRef = useRef(false);
  const dailyOpRef = useRef(dailyOp);
  const phaseRef = useRef(phase);
  const autoFireRef = useRef(autoFire);
  const actionsRef = useRef<{
    triggerDash: () => void;
    triggerOverload: () => void;
    pickBoon: (id: BoonId) => void;
    descendNextFloor: () => void;
    extractNow: () => void;
  }>({
    triggerDash: () => {},
    triggerOverload: () => {},
    pickBoon: () => {},
    descendNextFloor: () => {},
    extractNow: () => {},
  });

  dailyOpRef.current = dailyOp;
  phaseRef.current = phase;
  autoFireRef.current = autoFire;

  const mount3D = hydrated && webglOk && render3D && !lootOpen && !navigatingAway;
  world3dActiveRef.current = mount3D && world3dReady;

  useEffect(() => {
    if (!mount3D) setWorld3dReady(false);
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
    const onBeforeNav = () => setNavigatingAway(true);

    sync();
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
      startAmbientScene('crypt');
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

  function handleBuyForge(id: CryptUpgradeId, useTokens = false) {
    const res = buyCryptUpgrade(id, useTokens);
    setEconomy(res.economy);
    setWallet(res.wallet);
    if (res.ok) {
      setForgeMsg('Arcane Forge upgraded!');
      playSfx('build');
    } else {
      setForgeMsg(res.reason || 'Need more Sparks');
      playSfx('hit');
    }
    window.setTimeout(() => setForgeMsg(''), 2200);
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
    setEconomy(setWingmanIds(nextIds.filter(Boolean)));
    setRunSeed((n) => n + 1);
    playSfx('ui_equip');
  }

  async function handleSubmitRank() {
    if (!summary || rankStatus === 'posting') return;
    setRankStatus('posting');
    setRankMsg('');
    const res = await submitFlagshipD1Score({
      gameId: 'crypt-of-sparks',
      rawTag: playerTag,
      score: summary.score,
      spriteId: activeHero.id,
      preferDaily: dailyOp,
    });
    if (res.ok) {
      setRankStatus('posted');
      setRankMsg(dailyOp ? `CRYPT-${dailySpec.codename.slice(3)}: ${res.message}` : res.message);
      playSfx('daily_claim');
    } else {
      setRankStatus('error');
      setRankMsg(res.message);
    }
  }

  function startRun(useDailyOp = dailyOp) {
    setDailyOp(useDailyOp);
    dailyOpRef.current = useDailyOp;
    setSummary(null);
    setRankStatus('idle');
    setRankMsg('');
    setBossLoot(null);
    setBossDefeatedName('');
    setFloorsClearedRun(0);
    setFloorNum(1);
    setRunLevel(1);
    setScore(0);
    setActiveBoons([]);
    setBoonChoices([]);
    setUnbankedCratesUi([]);
    setDashReadyPct(100);
    setOverloadReadyPct(100);
    setForgeOpen(false);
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
    const forge = econ.cryptUpgrades;
    const isDaily = dailyOpRef.current;
    const rng = isDaily ? createSeededRng(`crypt-3d-daily-${dailySpec.dateKey}`) : Math.random;

    const spriteImg = new Image();
    spriteImg.src = getSpriteSvgDataUri(sprite);

    const initMaxHp = 115 + gearStats.defense * 2 + forge.vitality * 20;
    setMaxHp(initMaxHp);
    setHp(initMaxHp);

    const powerMultBase = 1 + forge.power * 0.16;
    const novaMult = 1 + forge.nova * 0.18;
    const critChance = Math.min(0.48, 0.18 + forge.nova * 0.04);
    const dashCdMult = Math.max(0.45, 1 - forge.haste * 0.14);
    const cryoResist = Math.max(0.15, 1 - gearStats.warmth / 95);

    // Wrist/Back gear scales Overload skill power!
    const hasHeavyWrist = Boolean(loadout.wrist);
    const hasJetOrWings = Boolean(loadout.back);
    const overloadBonus = (hasHeavyWrist ? 24 : 0) + (hasJetOrWings ? 18 : 0);

    const wingmen: CryptWingman[] = getActiveWingmen(sprite.id, wallet, econ).map((wSp, idx) => {
      const wLo = getSpriteLoadout(wSp.id, econ);
      const wSt = computeSpriteGearStats(wLo);
      const wImg = new Image();
      wImg.src = getSpriteSvgDataUri(wSp);
      return {
        sprite: wSp,
        img: wImg,
        loadout: wLo,
        x: CRYPT_CX + (idx === 0 ? -56 : 56),
        y: CRYPT_CY + 34,
        angle: idx * Math.PI,
        facing: idx === 0 ? -1 : 1,
        fireCd: 0.35,
        recoil: 0,
        dmgBonus: Math.round(wSt.defense * 0.35),
        fireRateMult: 1 + wSt.speedPct / 130,
      };
    });

    const keys = new Set<string>();
    const joy = createVirtualJoystick();
    const mouseState = { inside: false, down: false, clientX: 0, clientY: 0, worldX: CRYPT_CX + 80, worldY: CRYPT_CY, isTouch: false };

    let curFloor = 1;
    let rooms: CryptRoomDef[] = generateCryptFloor(curFloor, rng);
    let curRoomIdx = 0;
    let doorLockout = 0;
    const enemies: CryptEnemy[] = [];
    const shots: CryptShot[] = [];
    const gems: CryptGem[] = [];
    const telegraphs: (CryptTelegraphSnap & { dmg: number; fired?: boolean })[] = [];
    const blasts: Array<{ x: number; y: number; radius: number; age: number; maxAge: number; color: string }> = [];
    const dashGhosts: Array<{ x: number; y: number; life: number }> = [];
    const popups: Popup[] = [];

    const boonCounts: Record<BoonId, number> = {
      chain_arc: 0,
      shield_drones: 0,
      vamp_siphon: 0,
      dash_nova: 0,
      twin_barrel: 0,
      wingman_overclock: 0,
    };
    let cursedDmgBonus = 0;
    let curXp = 0;
    let xpToNext = 55;
    let curLevel = 1;
    let curScore = 0;
    let floorsCleared = 0;
    let bossesDefeated = 0;
    const unbankedCrates: LootBoxTier[] = [];
    let enemyIdSeq = 1;
    let hitStop = 0;
    let cameraShake = 0;
    let hudSyncAcc = 0;
    let droneHitCd = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let raf = 0;

    const player = {
      x: CRYPT_CX,
      y: CRYPT_CY,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      aimAngle: 0,
      walkPhase: 0,
      muzzleFlash: 0,
      recoil: 0,
      hitFlash: 0,
      hp: initMaxHp,
      maxHp: initMaxHp,
      speed: 255 * (1 + gearStats.speedPct / 100 + forge.haste * 0.06),
      armorPct: Math.min(0.45, gearStats.defense * 0.006),
      fireCd: 0,
      invuln: 0,
      dashTimer: 0,
      dashCd: 0,
      dashMaxCd: Math.max(1.1, 2.0 * dashCdMult),
      dashDx: 1,
      dashDy: 0,
      dashGhostTick: 0,
      overloadCd: 0,
      overloadMaxCd: 6.8,
    };

    const prevRay = crypt3dRef.current?.raycastToArena ?? null;
    const prevProj = crypt3dRef.current?.projectToNorm ?? null;
    crypt3dRef.current = {
      elapsed: 0,
      cameraShake: 0,
      aimX: CRYPT_CX + 80,
      aimY: CRYPT_CY,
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
      blasts,
      dashGhosts,
      roomId: 0,
      roomKind: 'entry',
      roomCleared: true,
      doors: rooms[0].doors,
      obstacles: rooms[0].obstacles,
      cryoVents: rooms[0].cryoVents,
      crystals: rooms[0].crystals,
      pods: rooms[0].pods,
      interactables: rooms[0].interactables,
      wingmen: [],
      enemies,
      shots,
      gems,
      telegraphs,
      shieldDrones: 0,
      raycastToArena: prevRay,
      projectToNorm: prevProj,
    };

    setRoomLabel(rooms[0].label);

    function spawnEnemiesForRoom(room: CryptRoomDef) {
      enemies.length = 0;
      shots.length = 0;
      telegraphs.length = 0;
      if (room.cleared) return;

      if (room.kind === 'boss') {
        const bSpec = getCryptBossForFloor(curFloor);
        const bHp = Math.round(bSpec.hpBase * (isDaily ? 1.12 : 1));
        enemies.push({
          id: enemyIdSeq++,
          kind: bSpec.kind,
          bossName: bSpec.name,
          x: CRYPT_W - 220,
          y: CRYPT_CY,
          kx: 0,
          ky: 0,
          hp: bHp,
          maxHp: bHp,
          speed: 74 + curFloor * 6,
          r: 32,
          hitFlash: 0,
          fireCd: 1.4,
          specialCd: 3.4,
        });
        popups.push({ x: CRYPT_CX, y: CRYPT_CY - 80, text: `⚠️ FLOOR ${curFloor} BOSS: ${bSpec.name.toUpperCase()}!`, color: bSpec.accent, life: 2.5, big: true });
        playSfx('boss_roar');
        return;
      }

      const count = room.kind === 'treasure' ? 4 + curFloor : 5 + curFloor * 2;
      const pool: CryptEnemyKind[] =
        room.kind === 'cryo'
          ? ['cryo_wisp', 'void_archer', 'reactor_golem']
          : ['spark_drone', 'void_archer', 'reactor_golem'];

      for (let i = 0; i < count; i++) {
        const kind = pool[Math.floor(rng() * pool.length)];
        let ex = 150 + rng() * (CRYPT_W - 300);
        let ey = 120 + rng() * (CRYPT_H - 240);
        if (Math.hypot(ex - player.x, ey - player.y) < 190) {
          ex = player.x < CRYPT_CX ? CRYPT_W - 190 : 190;
        }
        const eHp =
          kind === 'reactor_golem'
            ? 110 + curFloor * 34
            : kind === 'void_archer'
              ? 48 + curFloor * 14
              : 54 + curFloor * 16;
        enemies.push({
          id: enemyIdSeq++,
          kind,
          x: ex,
          y: ey,
          kx: 0,
          ky: 0,
          hp: eHp,
          maxHp: eHp,
          speed: kind === 'reactor_golem' ? 66 : kind === 'spark_drone' ? 116 : 86,
          r: kind === 'reactor_golem' ? 22 : 16,
          hitFlash: 0,
          fireCd: 1.2 + rng() * 1.4,
          specialCd: 3,
        });
      }
    }

    function enterRoom(nextRoomId: number, fromDir: DoorDir) {
      const next = rooms.find((r) => r.id === nextRoomId);
      if (!next) return;
      curRoomIdx = rooms.indexOf(next);
      next.visited = true;
      const dp = DOOR_POSITIONS[fromDir];
      player.x = dp.spawnX;
      player.y = dp.spawnY;
      doorLockout = 0.65;
      gems.length = 0;
      wingmen.forEach((w, idx) => {
        w.x = player.x + (idx === 0 ? -42 : 42);
        w.y = player.y + (idx === 0 ? -24 : 24);
      });
      setRoomLabel(next.label);
      spawnEnemiesForRoom(next);
      playSfx('portal', 0.72);
    }

    function detonateCrystal(cr: CryptRoomDef['crystals'][number]) {
      if (cr.hp <= 0) return;
      cr.hp = 0;
      blasts.push({ x: cr.x, y: cr.y, radius: 155, age: 0, maxAge: 0.45, color: '#e879f9' });
      cameraShake = Math.max(cameraShake, 0.95);
      hitStop = Math.max(hitStop, 0.036);
      playSfx('explosion', 0.95);
      popups.push({ x: cr.x, y: cr.y - 24, text: '⚡ PLASMA BLAST!', color: '#f0abfc', life: 1.1, big: true });

      for (const e of enemies) {
        const d = Math.hypot(e.x - cr.x, e.y - cr.y);
        if (d < 160 + e.r) {
          const dmg = Math.round(135 * powerMultBase);
          e.hp -= dmg;
          e.hitFlash = 0.22;
          const ang = Math.atan2(e.y - cr.y, e.x - cr.x);
          const push = e.kind.startsWith('boss_') ? 95 : 290;
          e.kx += Math.cos(ang) * push;
          e.ky += Math.sin(ang) * push;
          popups.push({ x: e.x, y: e.y - 18, text: `${dmg}!`, color: '#f0abfc', life: 0.8, big: true });
        }
      }
    }

    function triggerBoonDraft() {
      const shuffled = [...BOON_CATALOG].sort(() => Math.random() - 0.5).slice(0, 3);
      setBoonChoices(shuffled);
      phaseRef.current = 'boon_draft';
      setPhase('boon_draft');
      playSfx('boon_pick');
    }

    function pickBoon(id: BoonId) {
      boonCounts[id] += 1;
      setActiveBoons((prev) => [...prev, id]);
      setBoonChoices([]);
      phaseRef.current = 'playing';
      setPhase('playing');
      playSfx('ui_equip');
      const def = BOON_CATALOG.find((b) => b.id === id);
      if (def) {
        popups.push({ x: player.x, y: player.y - 32, text: `${def.icon} ${def.name.toUpperCase()}!`, color: '#fde047', life: 1.4, big: true });
      }
    }

    function firePlayerAttack(ang: number) {
      player.fireCd = 0.27;
      player.aimAngle = ang;
      player.facing = Math.cos(ang) >= 0 ? 1 : -1;
      player.muzzleFlash = 1;
      player.recoil = 1;
      const isCrit = Math.random() < critChance;
      const rawDmg = (25 + gearStats.defense * 0.35) * (powerMultBase + cursedDmgBonus);
      const dmg = Math.round(isCrit ? rawDmg * 1.75 : rawDmg);
      const offsets = boonCounts.twin_barrel > 0 ? [-0.11, 0.11] : [0];
      for (const off of offsets) {
        const a = ang + off;
        shots.push({
          x: player.x + Math.cos(a) * 16,
          y: player.y - 8 + Math.sin(a) * 12,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          color: isCrit ? '#fb7185' : '#c084fc',
          dmg,
          crit: isCrit,
          life: 0.88,
          fromPlayer: true,
        });
      }
      playSfx('crypt_slash', isCrit ? 0.92 : 0.72);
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
      player.dashTimer = 0.22;
      player.dashCd = player.dashMaxCd;
      player.invuln = Math.max(player.invuln, 0.34);
      dashGhosts.push({ x: player.x, y: player.y, life: 0.32 });
      playSfx('dash', 0.95);

      if (boonCounts.dash_nova > 0) {
        const rad = 135 * novaMult;
        blasts.push({ x: player.x, y: player.y, radius: rad, age: 0, maxAge: 0.36, color: '#34d399' });
        for (const e of enemies) {
          if (Math.hypot(e.x - player.x, e.y - player.y) < rad + e.r) {
            const dmg = Math.round((48 + boonCounts.dash_nova * 22) * powerMultBase);
            e.hp -= dmg;
            e.hitFlash = 0.18;
            popups.push({ x: e.x, y: e.y - 18, text: `${dmg}`, color: '#34d399', life: 0.7 });
          }
        }
      }
    }

    function triggerOverload() {
      if (phaseRef.current !== 'playing' || player.overloadCd > 0) return;
      player.overloadCd = player.overloadMaxCd;
      const rad = 165 * novaMult;
      blasts.push({ x: player.x, y: player.y, radius: rad, age: 0, maxAge: 0.44, color: '#a855f7' });
      cameraShake = Math.max(cameraShake, 0.8);
      hitStop = Math.max(hitStop, 0.028);
      playSfx('explosion', 0.85);
      popups.push({ x: player.x, y: player.y - 28, text: '⚡ PLASMA OVERLOAD!', color: '#e879f9', life: 1.05, big: true });

      const room = rooms[curRoomIdx];
      for (const cr of room.crystals) {
        if (cr.hp > 0 && Math.hypot(cr.x - player.x, cr.y - player.y) < rad) detonateCrystal(cr);
      }
      for (const e of enemies) {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d < rad + e.r) {
          const dmg = Math.round((78 + overloadBonus + gearStats.defense * 0.65) * (powerMultBase + cursedDmgBonus));
          e.hp -= dmg;
          e.hitFlash = 0.22;
          const ang = Math.atan2(e.y - player.y, e.x - player.x);
          const push = e.kind.startsWith('boss_') ? 110 : 300;
          e.kx += Math.cos(ang) * push;
          e.ky += Math.sin(ang) * push;
          popups.push({ x: e.x, y: e.y - 18, text: `${dmg}!`, color: '#e879f9', life: 0.85, big: true });
        }
      }
    }

    function descendNextFloor() {
      curFloor += 1;
      setFloorNum(curFloor);
      rooms = generateCryptFloor(curFloor, rng);
      curRoomIdx = 0;
      enemies.length = 0;
      shots.length = 0;
      gems.length = 0;
      telegraphs.length = 0;
      player.x = CRYPT_CX;
      player.y = CRYPT_CY;
      player.hp = Math.min(player.maxHp, player.hp + 38 + Math.round(gearStats.warmth * 0.4));
      setHp(Math.round(player.hp));
      setBossLoot(null);
      setRoomLabel(rooms[0].label);
      phaseRef.current = 'playing';
      setPhase('playing');
      playSfx('portal');
    }

    function finishRun(extracted = false) {
      if (phaseRef.current === 'gameover') return;
      phaseRef.current = 'gameover';
      const riskMult = getTierRiskMultiplier(Math.max(1, floorsCleared));
      const finalScore = Math.round((curScore + floorsCleared * 340 + bossesDefeated * 260) * (isDaily ? 1.2 : 1));
      const res = recordArcadeRun({
        gameId: 'crypt-of-sparks',
        score: finalScore,
        extracted,
        floorsCleared,
        bossesDefeated,
        riskMultiplier: riskMult,
        unbankedCrates: [...unbankedCrates],
      });
      setFloorsClearedRun(floorsCleared);
      setSummary(res);
      setEconomy(res.economy);
      setWallet(readWallet());
      setPhase('gameover');
    }

    actionsRef.current = {
      triggerDash,
      triggerOverload,
      pickBoon,
      descendNextFloor,
      extractNow: () => finishRun(true),
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (phaseRef.current === 'playing') e.preventDefault();
      }
      if (e.key === ' ') triggerDash();
      else if (e.key.toLowerCase() === 'q' || e.key.toLowerCase() === 'e') triggerOverload();
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (world3dActiveRef.current && crypt3dRef.current?.raycastToArena && rect.width > 0 && rect.height > 0) {
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
        const hit = crypt3dRef.current.raycastToArena(ndcX, ndcY);
        if (hit) return hit;
      }
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * CRYPT_W,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * CRYPT_H,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;

      if (e.pointerType === 'touch') {
        mouseState.isTouch = true;
        if (localX < rect.width * 0.58 && !joy.active) {
          beginVirtualJoystick(joy, e.pointerId, localX, localY);
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
        const wp = screenToWorld(e.clientX, e.clientY);
        mouseState.worldX = wp.x;
        mouseState.worldY = wp.y;
        if (player.fireCd <= 0) firePlayerAttack(Math.atan2(wp.y - player.y, wp.x - player.x));
        return;
      }

      mouseState.isTouch = false;
      mouseState.inside = true;
      mouseState.down = true;
      mouseState.clientX = e.clientX;
      mouseState.clientY = e.clientY;
      const wp = screenToWorld(e.clientX, e.clientY);
      mouseState.worldX = wp.x;
      mouseState.worldY = wp.y;
      if (player.fireCd <= 0) firePlayerAttack(Math.atan2(wp.y - player.y, wp.x - player.x));
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (joy.active && e.pointerId === joy.pointerId) {
        updateVirtualJoystick(joy, e.clientX - rect.left, e.clientY - rect.top);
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
      if (joy.active && e.pointerId === joy.pointerId) endVirtualJoystick(joy);
      if (e.pointerType !== 'touch') mouseState.down = false;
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
      const { vw, vh } = syncResponsiveOverlayCanvas(canvas!, ctx!);

      if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - rawDt);
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const dt = rawDt;
      const room = rooms[curRoomIdx];

      if (phaseRef.current === 'playing') {
        elapsed += dt;
        cameraShake = Math.max(0, cameraShake - dt * 3.8);
        if (doorLockout > 0) doorLockout = Math.max(0, doorLockout - dt);
        if (player.invuln > 0) player.invuln -= dt;
        if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt * 6);
        if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 7);
        if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 5);
        if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
        if (player.overloadCd > 0) player.overloadCd = Math.max(0, player.overloadCd - dt);
        if (droneHitCd > 0) droneHitCd -= dt;

        for (const cr of room.crystals) if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - dt * 6);
        for (const p of room.pods) if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 6);

        // Cryo Vent slow factor (mitigated by equipped Warmth gear!)
        const inCryo = room.cryoVents.some((v) => Math.hypot(player.x - v.x, player.y - v.y) < v.r);
        const effSpeed = player.speed * (inCryo ? 1 - 0.36 * cryoResist : 1);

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
        }

        if (player.dashTimer > 0) {
          player.dashTimer = Math.max(0, player.dashTimer - dt);
          player.vx = player.dashDx * player.speed * 2.7;
          player.vy = player.dashDy * player.speed * 2.7;
          player.dashGhostTick -= dt;
          if (player.dashGhostTick <= 0) {
            player.dashGhostTick = 0.048;
            dashGhosts.push({ x: player.x, y: player.y, life: 0.3 });
          }
        } else {
          const vel = stepSmoothVelocity(player.vx, player.vy, mx, my, effSpeed, dt);
          player.vx = vel.vx;
          player.vy = vel.vy;
        }

        const nx = Math.max(46, Math.min(CRYPT_W - 46, player.x + player.vx * dt));
        const ny = Math.max(46, Math.min(CRYPT_H - 46, player.y + player.vy * dt));
        const col = resolveRectObstacles(nx, ny, 17, room.obstacles);
        player.x = col.x;
        player.y = col.y;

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
        player.walkPhase += dt * (Math.hypot(player.vx, player.vy) > 14 ? 15.5 : 3);

        // Energy Bulkhead Door Traversal (only when room is cleared!)
        if (room.cleared && doorLockout <= 0) {
          for (const dir of ['N', 'S', 'E', 'W'] as const) {
            const targetId = room.doors[dir];
            if (targetId === undefined) continue;
            const dp = DOOR_POSITIONS[dir];
            if (Math.hypot(player.x - dp.x, player.y - dp.y) < 42) {
              enterRoom(targetId, dir);
              break;
            }
          }
        }

        // Room Interactables: Treasure Chest, Cursed Shrine, Med-Bay Station
        for (const it of room.interactables) {
          if (it.used) continue;
          if (Math.hypot(player.x - it.x, player.y - it.y) < 48) {
            if (it.kind === 'chest' && room.cleared) {
              it.used = true;
              curScore += 180;
              setScore(Math.round(curScore));
              for (let k = 0; k < 5; k++) {
                gems.push({ x: it.x + (Math.random() - 0.5) * 44, y: it.y + (Math.random() - 0.5) * 34, xp: 14, color: '#fbbf24' });
              }
              popups.push({ x: it.x, y: it.y - 24, text: '🎁 RELIC CACHE +180!', color: '#fbbf24', life: 1.5, big: true });
              playSfx('daily_claim');
            } else if (it.kind === 'med_station') {
              it.used = true;
              player.hp = player.maxHp;
              setHp(player.maxHp);
              popups.push({ x: it.x, y: it.y - 24, text: '💚 FULL NANO-HEAL!', color: '#34d399', life: 1.5, big: true });
              playSfx('rescue');
            } else if (it.kind === 'cursed_shrine' && room.cleared && player.hp > 28) {
              it.used = true;
              player.hp = Math.max(10, player.hp - 22);
              setHp(Math.round(player.hp));
              cursedDmgBonus += 0.35;
              curScore += 220;
              setScore(Math.round(curScore));
              popups.push({ x: it.x, y: it.y - 26, text: '😈 CURSED POWER +35% DMG!', color: '#e879f9', life: 1.7, big: true });
              playSfx('boon_pick');
            }
          }
        }

        // Player Weapon Fire
        player.fireCd -= dt;
        if (player.fireCd <= 0) {
          if (mouseState.down && !mouseState.isTouch) {
            firePlayerAttack(Math.atan2(mouseState.worldY - player.y, mouseState.worldX - player.x));
          } else if (autoFireRef.current && enemies.length > 0) {
            const nearest = [...enemies].sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
            if (Math.hypot(nearest.x - player.x, nearest.y - player.y) < 420) {
              firePlayerAttack(Math.atan2(nearest.y - player.y, nearest.x - player.x));
            }
          }
        }

        // Wingmen AI
        const wingMult = 1 + boonCounts.wingman_overclock * 0.45;
        wingmen.forEach((w, idx) => {
          if (w.recoil > 0) w.recoil = Math.max(0, w.recoil - dt * 6);
          w.angle += dt * 1.15;
          const tx = Math.max(54, Math.min(CRYPT_W - 54, player.x + Math.cos(w.angle + idx * Math.PI) * 62));
          const ty = Math.max(54, Math.min(CRYPT_H - 54, player.y + Math.sin(w.angle + idx * Math.PI) * 52));
          const dx = tx - w.x;
          const dy = ty - w.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > 6) {
            w.x += (dx / d) * 210 * dt;
            w.y += (dy / d) * 210 * dt;
            w.facing = dx >= 0 ? 1 : -1;
          }
          w.fireCd -= dt;
          if (w.fireCd <= 0 && enemies.length > 0) {
            const target = [...enemies].sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0];
            if (Math.hypot(target.x - w.x, target.y - w.y) < 380) {
              w.fireCd = Math.max(0.22, 0.5 / (w.fireRateMult * wingMult));
              w.recoil = 0.9;
              const ang = Math.atan2(target.y - w.y, target.x - w.x);
              shots.push({
                x: w.x,
                y: w.y - 8,
                vx: Math.cos(ang) * 520,
                vy: Math.sin(ang) * 520,
                color: '#fbbf24',
                dmg: Math.round((16 + w.dmgBonus) * wingMult),
                life: 0.8,
              });
            }
          }
        });

        // Orbiting Shield Drones Damage
        const droneCount = Math.min(3, boonCounts.shield_drones);
        if (droneCount > 0 && droneHitCd <= 0) {
          for (let dIdx = 0; dIdx < droneCount; dIdx++) {
            const ang = elapsed * 3.8 + (dIdx * Math.PI * 2) / droneCount;
            const dx = player.x + Math.cos(ang) * 58;
            const dy = player.y + Math.sin(ang) * 58;
            for (const e of enemies) {
              if (Math.hypot(e.x - dx, e.y - dy) < e.r + 22) {
                const dmg = Math.round(28 * powerMultBase);
                e.hp -= dmg;
                e.hitFlash = 0.14;
                droneHitCd = 0.25;
                popups.push({ x: e.x, y: e.y - 16, text: `${dmg}`, color: '#22d3ee', life: 0.55 });
              }
            }
          }
        }

        // Update Telegraphed Boss Ground AoE Danger Rings
        for (let i = telegraphs.length - 1; i >= 0; i--) {
          const tg = telegraphs[i];
          tg.progress += dt * 0.95;
          if (tg.progress >= 1) {
            blasts.push({ x: tg.x, y: tg.y, radius: tg.r, age: 0, maxAge: 0.38, color: tg.color });
            cameraShake = Math.max(cameraShake, 0.65);
            playSfx('explosion', 0.72);
            if (player.invuln <= 0 && Math.hypot(player.x - tg.x, player.y - tg.y) < tg.r) {
              const taken = Math.max(6, Math.round(tg.dmg * (1 - player.armorPct)));
              player.hp -= taken;
              player.invuln = 0.55;
              player.hitFlash = 1;
              setHp(Math.max(0, Math.round(player.hp)));
              playSfx('hit');
              if (player.hp <= 0) { finishRun(false); break; }
            }
            telegraphs.splice(i, 1);
          }
        }

        // Update Enemies & Multi-Phase Boss AI
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e.hitFlash > 0) e.hitFlash -= dt;
          e.kx *= Math.max(0, 1 - dt * 9);
          e.ky *= Math.max(0, 1 - dt * 9);

          const dx = player.x - e.x;
          const dy = player.y - e.y;
          const dist = Math.hypot(dx, dy) || 1;
          const isBoss = e.kind.startsWith('boss_');
          const eInCryo = room.cryoVents.some((v) => Math.hypot(e.x - v.x, e.y - v.y) < v.r);
          const eSpd = e.speed * (eInCryo && e.kind !== 'cryo_wisp' && e.kind !== 'boss_cryo' ? 0.68 : 1);

          // Archer keeps range; others close in
          const moveSign = e.kind === 'void_archer' && dist < 190 ? -0.45 : 1;
          const sx = Math.max(48, Math.min(CRYPT_W - 48, e.x + ((dx / dist) * eSpd * moveSign + e.kx) * dt));
          const sy = Math.max(48, Math.min(CRYPT_H - 48, e.y + ((dy / dist) * eSpd * moveSign + e.ky) * dt));
          const ecol = resolveRectObstacles(sx, sy, e.r, room.obstacles);
          e.x = ecol.x;
          e.y = ecol.y;

          // Ranged / Boss Patterns
          e.fireCd -= dt;
          if (e.fireCd <= 0 && (e.kind === 'void_archer' || e.kind === 'cryo_wisp' || isBoss)) {
            if (isBoss) {
              const enraged = e.hp < e.maxHp * 0.5;
              e.fireCd = enraged ? 1.05 : 1.5;
              const bolts = e.kind === 'boss_void' ? 8 : 6;
              const baseAng = Math.atan2(dy, dx);
              for (let k = 0; k < bolts; k++) {
                const a = baseAng + (k / bolts) * Math.PI * 2;
                shots.push({
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * 265,
                  vy: Math.sin(a) * 265,
                  color: e.kind === 'boss_cryo' ? '#67e8f9' : e.kind === 'boss_void' ? '#e879f9' : '#fb923c',
                  dmg: 14 + curFloor * 3,
                  life: 2.2,
                  isEnemy: true,
                });
              }
            } else {
              e.fireCd = 2.1;
              const a = Math.atan2(dy, dx);
              shots.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(a) * 285,
                vy: Math.sin(a) * 285,
                color: e.kind === 'cryo_wisp' ? '#67e8f9' : '#f43f5e',
                dmg: 12 + curFloor * 2,
                life: 1.9,
                isEnemy: true,
              });
            }
          }

          if (isBoss) {
            e.specialCd -= dt;
            if (e.specialCd <= 0) {
              e.specialCd = e.hp < e.maxHp * 0.5 ? 2.6 : 3.6;
              telegraphs.push({
                x: player.x + (Math.random() - 0.5) * 40,
                y: player.y + (Math.random() - 0.5) * 40,
                r: 82,
                progress: 0,
                color: e.kind === 'boss_cryo' ? '#22d3ee' : e.kind === 'boss_void' ? '#c084fc' : '#f97316',
                dmg: 24 + curFloor * 4,
              });
            }
          }

          // Contact Damage
          if (player.invuln <= 0 && dist < e.r + 17) {
            const taken = Math.max(4, Math.round((isBoss ? 22 : 13) * (1 - player.armorPct)));
            player.hp -= taken;
            player.invuln = 0.6;
            player.hitFlash = 1;
            cameraShake = Math.max(cameraShake, 0.5);
            setHp(Math.max(0, Math.round(player.hp)));
            playSfx('hit');
            if (player.hp <= 0) { finishRun(false); break; }
          }

          if (e.hp <= 0) {
            enemies.splice(i, 1);
            curScore += isBoss ? 520 : e.kind === 'reactor_golem' ? 95 : 42;
            setScore(Math.round(curScore));
            if (boonCounts.vamp_siphon > 0) {
              player.hp = Math.min(player.maxHp, player.hp + 8 * boonCounts.vamp_siphon);
              setHp(Math.round(player.hp));
            }
            const gemDrops = isBoss ? 6 : 2;
            for (let g = 0; g < gemDrops; g++) {
              gems.push({ x: e.x + (Math.random() - 0.5) * 28, y: e.y + (Math.random() - 0.5) * 24, xp: isBoss ? 24 : 13, color: '#22d3ee' });
            }

            if (isBoss) {
              room.cleared = true;
              floorsCleared += 1;
              bossesDefeated += 1;
              hitStop = Math.max(hitStop, 0.045);
              cameraShake = Math.max(cameraShake, 1.0);
              const bName = e.bossName || getCryptBossForFloor(curFloor).name;
              setBossDefeatedName(bName);
              const loot = grantBossEncounterLoot('crypt-of-sparks', bName, curFloor, forge.luck, false);
              unbankedCrates.push(loot.crateTier);
              setUnbankedCratesUi([...unbankedCrates]);
              setBossLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
              phaseRef.current = 'floor_clear';
              setPhase('floor_clear');
              playSfx('dawn_fanfare');
              break;
            }
          }
        }

        // Check standard room clear!
        if (!room.cleared && room.kind !== 'boss' && enemies.length === 0) {
          room.cleared = true;
          curScore += 120;
          setScore(Math.round(curScore));
          popups.push({ x: CRYPT_CX, y: CRYPT_CY - 40, text: '🔓 DOORS UNLOCKED!', color: '#34d399', life: 1.5, big: true });
          playSfx('rescue');
        }

        // Update Shots (Player shots hit Crystals, Pods & Enemies; Enemy shots hit Player!)
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.life -= dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.life <= 0 || s.x < 34 || s.x > CRYPT_W - 34 || s.y < 34 || s.y > CRYPT_H - 34) {
            shots.splice(i, 1);
            continue;
          }
          if (s.isEnemy) {
            if (player.invuln <= 0 && Math.hypot(player.x - s.x, player.y - s.y) < 18) {
              const taken = Math.max(4, Math.round(s.dmg * (1 - player.armorPct)));
              player.hp -= taken;
              player.invuln = 0.45;
              player.hitFlash = 0.9;
              setHp(Math.max(0, Math.round(player.hp)));
              shots.splice(i, 1);
              playSfx('hit', 0.85);
              if (player.hp <= 0) { finishRun(false); break; }
            }
            continue;
          }

          let hit = false;
          for (const cr of room.crystals) {
            if (cr.hp > 0 && Math.hypot(cr.x - s.x, cr.y - s.y) < 24) {
              cr.hp -= s.dmg;
              cr.hitFlash = 1;
              shots.splice(i, 1);
              hit = true;
              if (cr.hp <= 0) detonateCrystal(cr);
              break;
            }
          }
          if (hit) continue;

          for (const p of room.pods) {
            if (p.hp > 0 && Math.hypot(p.x - s.x, p.y - s.y) < 22) {
              p.hp -= s.dmg;
              p.hitFlash = 1;
              shots.splice(i, 1);
              hit = true;
              if (p.hp <= 0) {
                gems.push({ x: p.x, y: p.y, xp: 18, color: '#34d399' });
                player.hp = Math.min(player.maxHp, player.hp + 10);
                setHp(Math.round(player.hp));
                popups.push({ x: p.x, y: p.y - 16, text: '+10 HP · XP!', color: '#34d399', life: 0.9 });
                playSfx('pod_crack', 0.75);
              }
              break;
            }
          }
          if (hit) continue;

          for (const e of enemies) {
            if (Math.hypot(e.x - s.x, e.y - s.y) < e.r + 8) {
              e.hp -= s.dmg;
              e.hitFlash = 0.14;
              const sLen = Math.hypot(s.vx, s.vy) || 1;
              const kb = e.kind.startsWith('boss_') ? 18 : 88;
              e.kx += (s.vx / sLen) * kb;
              e.ky += (s.vy / sLen) * kb;
              if (s.fromPlayer) {
                popups.push({ x: e.x, y: e.y - 16, text: s.crit ? `${s.dmg}!` : `${s.dmg}`, color: s.crit ? '#fb7185' : '#fef08a', life: 0.55, big: s.crit });
                // Chain Arc Bolts Boon!
                if (boonCounts.chain_arc > 0) {
                  const chainTargets = enemies.filter((o) => o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 155).slice(0, 2);
                  for (const ct of chainTargets) {
                    const cDmg = Math.round(s.dmg * 0.55);
                    ct.hp -= cDmg;
                    ct.hitFlash = 0.14;
                    popups.push({ x: ct.x, y: ct.y - 14, text: `⚡${cDmg}`, color: '#67e8f9', life: 0.55 });
                  }
                }
              }
              shots.splice(i, 1);
              break;
            }
          }
        }

        // Magnet-pull Spark XP Gems -> Trigger Mid-Run Boon Draft on Level Up!
        for (let i = gems.length - 1; i >= 0; i--) {
          const g = gems[i];
          const dx = player.x - g.x;
          const dy = player.y - g.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 175) {
            g.x += (dx / d) * 320 * dt;
            g.y += (dy / d) * 320 * dt;
          }
          if (d < 24) {
            gems.splice(i, 1);
            curXp += g.xp;
            if (curXp >= xpToNext) {
              curXp -= xpToNext;
              xpToNext = Math.round(xpToNext * 1.45);
              curLevel += 1;
              setRunLevel(curLevel);
              triggerBoonDraft();
              break;
            }
          }
        }

        for (let i = blasts.length - 1; i >= 0; i--) {
          blasts[i].age += dt;
          if (blasts[i].age >= blasts[i].maxAge) blasts.splice(i, 1);
        }
        for (let i = dashGhosts.length - 1; i >= 0; i--) {
          dashGhosts[i].life -= dt;
          if (dashGhosts[i].life <= 0) dashGhosts.splice(i, 1);
        }

        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.14) {
          hudSyncAcc = 0;
          setDashReadyPct(Math.round((1 - player.dashCd / player.dashMaxCd) * 100));
          setOverloadReadyPct(Math.round((1 - player.overloadCd / player.overloadMaxCd) * 100));
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 30 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // Sync mutable state into CryptWorld3D
      const snap = crypt3dRef.current;
      if (snap) {
        snap.elapsed = elapsed;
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
        snap.roomId = room.id;
        snap.roomKind = room.kind;
        snap.roomCleared = room.cleared;
        snap.doors = room.doors;
        snap.obstacles = room.obstacles;
        snap.cryoVents = room.cryoVents;
        snap.crystals = room.crystals;
        snap.pods = room.pods;
        snap.interactables = room.interactables;
        snap.shieldDrones = Math.min(3, boonCounts.shield_drones);
        snap.wingmen = wingmen.map((w, idx) => ({
          id: `${w.sprite.id}-${idx}`,
          sprite: w.sprite,
          img: w.img,
          x: w.x,
          y: w.y,
          facing: w.facing,
          loadout: w.loadout,
          recoil: w.recoil,
          battleBrows: true,
        }));
      }

      // ================= RENDER HUD OVERLAY / 2D FALLBACK + 6-ROOM MINIMAP =================
      const activeBoss = enemies.find((e) => e.kind.startsWith('boss_')) ?? null;

      if (world3dActiveRef.current && snap?.projectToNorm) {
        ctx!.clearRect(0, 0, vw, vh);
        const proj = snap.projectToNorm;

        // Diegetic HP & Dash arcs beneath Hero
        const pFoot = proj(player.x, player.y, 0.15);
        if (pFoot && phaseRef.current === 'playing') {
          drawDiegeticHeroArcs(
            ctx!,
            pFoot.nx * vw,
            pFoot.ny * vh + 10,
            player.hp / Math.max(1, player.maxHp),
            1 - player.dashCd / player.dashMaxCd
          );
        }

        // Projected labels for Chest / Cursed Shrine / Med-Bay & Open Doors
        for (const it of room.interactables) {
          if (it.used) continue;
          const pt = proj(it.x, it.y, 2.0);
          if (!pt) continue;
          const lbl = it.kind === 'chest' ? '🎁 RELIC CHEST' : it.kind === 'med_station' ? '💚 MED-BAY' : '😈 CURSED SHRINE (-22HP)';
          ctx!.save();
          ctx!.font = '900 10px Inter, sans-serif';
          const tw = ctx!.measureText(lbl).width + 14;
          ctx!.fillStyle = 'rgba(11, 8, 28, 0.88)';
          ctx!.beginPath(); ctx!.roundRect(pt.nx * vw - tw / 2, pt.ny * vh - 10, tw, 18, 8); ctx!.fill();
          ctx!.fillStyle = it.kind === 'chest' ? '#fde047' : it.kind === 'med_station' ? '#34d399' : '#e879f9';
          ctx!.textAlign = 'center';
          ctx!.fillText(lbl, pt.nx * vw, pt.ny * vh + 2);
          ctx!.restore();
        }

        // Projected Popups
        for (const p of popups) {
          const pt = proj(p.x, p.y, 2.1);
          if (!pt) continue;
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, p.life * 1.4);
          ctx!.font = p.big ? '900 15px "Plus Jakarta Sans", sans-serif' : '900 12px "Plus Jakarta Sans", sans-serif';
          ctx!.textAlign = 'center';
          ctx!.strokeStyle = 'rgba(7, 10, 22, 0.9)';
          ctx!.lineWidth = 3.5;
          ctx!.strokeText(p.text, pt.nx * vw, pt.ny * vh);
          ctx!.fillStyle = p.color;
          ctx!.fillText(p.text, pt.nx * vw, pt.ny * vh);
          ctx!.restore();
        }
      } else {
        // Clean 2D Fallback Renderer
        const sx = vw / CRYPT_W;
        const sy = vh / CRYPT_H;
        ctx!.fillStyle = '#120e28';
        ctx!.fillRect(0, 0, vw, vh);
        ctx!.save();
        ctx!.scale(sx, sy);
        for (const v of room.cryoVents) {
          ctx!.fillStyle = 'rgba(34, 211, 238, 0.16)';
          ctx!.beginPath(); ctx!.arc(v.x, v.y, v.r, 0, Math.PI * 2); ctx!.fill();
        }
        for (const o of room.obstacles) {
          ctx!.fillStyle = '#2e2954';
          ctx!.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
        }
        for (const cr of room.crystals) {
          if (cr.hp <= 0) continue;
          ctx!.fillStyle = '#e879f9';
          ctx!.beginPath(); ctx!.arc(cr.x, cr.y, 14, 0, Math.PI * 2); ctx!.fill();
        }
        for (const e of enemies) {
          ctx!.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.kind.startsWith('boss_') ? '#f97316' : '#a855f7';
          ctx!.beginPath(); ctx!.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx!.fill();
        }
        for (const s of shots) {
          ctx!.fillStyle = s.color;
          ctx!.beginPath(); ctx!.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx!.fill();
        }
        drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
          x: player.x, y: player.y + 10, size: 58, facing: player.facing, elapsed, walkPhase: player.walkPhase,
          moving: Math.hypot(player.vx, player.vy) > 10, dashing: player.dashTimer > 0, loadout,
        });
        ctx!.restore();
      }

      // Top Boss HP Bar
      if (activeBoss) {
        const bw = Math.min(320, vw - 40);
        const bx = vw / 2 - bw / 2;
        const by = 12;
        ctx!.fillStyle = 'rgba(20, 8, 28, 0.92)';
        ctx!.strokeStyle = '#c084fc';
        ctx!.lineWidth = 2;
        ctx!.beginPath(); ctx!.roundRect(bx - 10, by - 2, bw + 20, 34, 10); ctx!.fill(); ctx!.stroke();
        ctx!.fillStyle = '#fef08a'; ctx!.font = '900 11px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
        ctx!.fillText(`⚡ FLOOR ${curFloor} BOSS: ${(activeBoss.bossName || 'WARDEN').toUpperCase()}`, vw / 2, by + 11);
        ctx!.fillStyle = '#1e1b4b'; ctx!.fillRect(bx, by + 17, bw, 8);
        ctx!.fillStyle = '#e879f9'; ctx!.fillRect(bx, by + 17, bw * Math.max(0, activeBoss.hp / activeBoss.maxHp), 8);
      }

      // Corner 6-Room Tactical Minimap
      if (phaseRef.current === 'playing') {
        drawTacticalRadarFrame(ctx!, vw, 4, 3, 'rgba(192, 132, 252, 0.5)', (rx, ry, rw, rh) => {
          const cellW = (rw - 16) / 4;
          const cellH = (rh - 14) / 3;
          for (const r of rooms) {
            const x0 = rx + 8 + r.gx * cellW;
            const y0 = ry + 7 + r.gy * cellH;
            const isCur = r.id === room.id;
            ctx!.fillStyle = isCur
              ? '#c084fc'
              : r.kind === 'boss'
                ? 'rgba(244, 63, 94, 0.55)'
                : r.kind === 'medbay'
                  ? 'rgba(52, 211, 153, 0.5)'
                  : r.kind === 'treasure'
                    ? 'rgba(251, 191, 36, 0.55)'
                    : r.visited
                      ? 'rgba(129, 140, 248, 0.45)'
                      : 'rgba(148, 163, 184, 0.2)';
            ctx!.strokeStyle = isCur ? '#ffffff' : 'rgba(255,255,255,0.22)';
            ctx!.lineWidth = isCur ? 1.8 : 1;
            ctx!.beginPath();
            ctx!.roundRect(x0 + 2, y0 + 2, cellW - 4, cellH - 4, 4);
            ctx!.fill();
            ctx!.stroke();
          }
        });
      }

      drawVirtualJoystickOverlay(ctx!, joy);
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

  const totalBoxes = getTotalUnopenedBoxes(economy);
  const currentRiskMult = getTierRiskMultiplier(floorNum);
  const nextRiskMult = getTierRiskMultiplier(floorNum + 1);
  const cryptBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && (x.def.metric === 'crypt_floor' || x.def.metric === 'crypt_boss'));

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl border-2 border-fuchsia-500/45">
      {/* Compact Crypt Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fuchsia-500/25 bg-[#1b1230] px-3 py-2 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
          <span className="font-display text-sm text-fuchsia-300">CRYPT OF SPARKS</span>
          {dailyOp && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10.5px] text-cyan-200">
              <Calendar className="h-3 w-3" />
              <span>DAILY</span>
            </span>
          )}
          <span className="rounded-lg bg-fuchsia-500/20 px-2 py-0.5 text-fuchsia-200">Floor {floorNum}</span>
          <span className="rounded-lg bg-rose-500/20 px-2 py-0.5 tabular-nums text-rose-200"><Heart className="mr-0.5 inline h-3 w-3" />{hp}/{maxHp}</span>
          <span className="rounded-lg bg-cyan-500/20 px-2 py-0.5 tabular-nums text-cyan-200">Lv.{runLevel}</span>
          <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 tabular-nums text-amber-200">{score} Pts</span>
          {phase === 'playing' && (
            <span className="hidden rounded-lg border border-white/12 bg-white/8 px-2 py-0.5 text-[10.5px] text-indigo-200 md:inline">
              {roomLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {phase === 'playing' && (
            <button
              type="button"
              onClick={() => { setAutoFire((v) => !v); playSfx('ui_tab'); }}
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10.5px] font-extrabold transition ${
                autoFire ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200' : 'border-white/15 bg-white/8 text-slate-300'
              }`}
            >
              <Crosshair className="h-3 w-3" />
              <span className="hidden sm:inline">Auto {autoFire ? 'ON' : 'OFF'}</span>
            </button>
          )}
          {webglOk && (
            <button type="button" onClick={cycleRenderMode} className="btn-arcade btn-arcade-indigo inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[10.5px] text-cyan-200">
              <Layers className="h-3 w-3" />
              <span>{render3D ? (gfxQuality === 'high' ? '3D HIGH' : '3D ECO') : '2D'}</span>
            </button>
          )}
          <button type="button" onClick={() => setWardrobeOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl p-1.5" aria-label="Wardrobe">
            <Shirt className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => startRun(dailyOp)} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Restart">
            <RotateCcw className="h-3.5 w-3.5 text-fuchsia-300" />
          </button>
          <button type="button" onClick={() => setMuted(!toggleSfxEnabled().sfxEnabled)} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Mute">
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

      {/* HD-2D 3D + Responsive Overlay Stage */}
      <div className="relative min-h-[390px] w-full overflow-hidden bg-[#09061a] sm:min-h-0 sm:aspect-video">
        {mount3D && (
          <div className="pointer-events-none absolute inset-0 z-0">
            <Suspense fallback={null}>
              <CryptWorld3D stateRef={crypt3dRef} quality={gfxQuality} onReady={() => setWorld3dReady(true)} />
            </Suspense>
          </div>
        )}
        <canvas ref={canvasRef} className="relative z-[1] block h-full min-h-[390px] w-full cursor-crosshair touch-none sm:min-h-0" />

        {phase === 'playing' && (
          <>
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-cyan-400/30 bg-[#0b1024]/75 px-2.5 py-1 text-[10px] font-extrabold text-cyan-200/85 backdrop-blur-sm sm:hidden">
                Drag Left = Move
              </span>
              {activeBoons.length > 0 && (
                <div className="hidden items-center gap-1 rounded-xl border border-fuchsia-400/35 bg-[#120b28]/85 px-2 py-1 text-[10.5px] font-extrabold text-fuchsia-200 backdrop-blur-md sm:flex">
                  {activeBoons.slice(-4).map((bid, idx) => (
                    <span key={`${bid}-${idx}`} title={BOON_CATALOG.find((b) => b.id === bid)?.name}>
                      {BOON_CATALOG.find((b) => b.id === bid)?.icon}
                    </span>
                  ))}
                  <span>{activeBoons.length} Boons</span>
                </div>
              )}
            </div>

            <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => actionsRef.current.triggerOverload()}
                disabled={overloadReadyPct < 100}
                className={`flex h-11 items-center gap-1 rounded-2xl border-2 px-3 text-[11px] font-extrabold shadow-xl backdrop-blur-md transition ${
                  overloadReadyPct >= 100
                    ? 'border-fuchsia-300/80 bg-fuchsia-500/35 text-white hover:bg-fuchsia-500/50'
                    : 'border-white/15 bg-[#0f1328]/80 text-slate-400'
                }`}
              >
                <span>⚡</span>
                <span className="hidden sm:inline">[Q] Overload</span>
                {overloadReadyPct < 100 && <span className="tabular-nums text-[10px]">{overloadReadyPct}%</span>}
              </button>
              <button
                type="button"
                onClick={() => actionsRef.current.triggerDash()}
                disabled={dashReadyPct < 100}
                className={`flex h-11 items-center gap-1 rounded-2xl border-2 px-3.5 text-[11px] font-extrabold shadow-xl backdrop-blur-md transition ${
                  dashReadyPct >= 100
                    ? 'border-cyan-300/80 bg-cyan-500/35 text-white hover:bg-cyan-500/50'
                    : 'border-white/15 bg-[#0f1328]/80 text-slate-400'
                }`}
              >
                <Zap className="h-4 w-4 text-cyan-200" />
                <span className="hidden sm:inline">[Space] Dash</span>
                {dashReadyPct < 100 && <span className="tabular-nums text-[10px]">{dashReadyPct}%</span>}
              </button>
            </div>
          </>
        )}

        {/* Pre-Deploy Ready Screen + Arcane Forge Persistent Upgrades */}
        {phase === 'ready' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-start overflow-y-auto bg-[#0b071b]/84 p-3 text-center backdrop-blur-sm sm:justify-center sm:p-4">
            <div className="mb-2 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#171134] p-1">
              <button
                type="button"
                onClick={() => setForgeOpen(false)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${!forgeOpen ? 'bg-fuchsia-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Shield className="mr-1 inline h-3.5 w-3.5" />Crypt Run
              </button>
              <button
                type="button"
                onClick={() => setForgeOpen(true)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${forgeOpen ? 'bg-cyan-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Wrench className="mr-1 inline h-3.5 w-3.5" />Arcane Forge ({economy?.dungeonSparks ?? 0}⚡)
              </button>
            </div>

            {!forgeOpen ? (
              <>
                <span className="rounded-full border border-fuchsia-400/55 bg-fuchsia-500/18 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-200">
                  6-Room Procedural HD-2D Reactor Crypt · Multi-Phase Bosses
                </span>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-3xl">CRYPT OF SPARKS 3D</h2>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setDailyOp(false); playSfx('ui_tab'); }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      !dailyOp ? 'border-fuchsia-300 bg-fuchsia-500/25 text-fuchsia-100 shadow-lg' : 'border-white/15 bg-white/5 text-indigo-200'
                    }`}
                  >
                    Standard Delve
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDailyOp(true); playSfx('ui_tab'); }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      dailyOp ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100 shadow-lg' : 'border-white/15 bg-white/5 text-indigo-200'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Daily Crypt · {dailySpec.dateKey}</span>
                  </button>
                </div>

                <p className="mt-1.5 max-w-lg text-[11px] text-indigo-100/85 sm:text-xs">
                  Breach 6 connected reactor chambers, shoot <strong className="text-fuchsia-300">Volatile Plasma Crystals</strong>, draft mid-run <strong className="text-amber-300">Roguelite Boons</strong>, and slay multi-phase Floor Bosses for Boss Cores &amp; Key Shards!
                </p>

                {/* Geared Lead Hero + Wingmen Strip */}
                <div className="mt-2.5 flex w-full max-w-lg flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#120e30]/90 px-2.5 py-2">
                  <div className="flex items-center gap-1.5 rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/12 px-2 py-1 text-left">
                    <SpriteAvatar sprite={activeHero} className="h-7 w-7 shrink-0" animate={false} />
                    <div className="leading-tight">
                      <div className="text-[9px] font-extrabold uppercase text-fuchsia-300">Delver</div>
                      <div className="max-w-[82px] truncate text-[11px] font-extrabold text-white">{activeHero.name}</div>
                    </div>
                  </div>
                  {([0, 1] as const).map((slotIdx) => {
                    const w = activeWingmen[slotIdx];
                    if (!w) return null;
                    const wSt = computeSpriteGearStats(getSpriteLoadout(w.id, economy ?? undefined));
                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        onClick={() => handleCycleWingman(slotIdx)}
                        className="flex items-center gap-1.5 rounded-xl border border-amber-300/45 bg-amber-400/12 px-2 py-1 text-left transition hover:border-amber-200"
                      >
                        <SpriteAvatar sprite={w} className="h-7 w-7 shrink-0" animate={false} />
                        <div className="leading-tight">
                          <div className="text-[9px] font-extrabold uppercase text-amber-300">Wing {slotIdx + 1} · {wSt.equippedCount}/5</div>
                          <div className="max-w-[82px] truncate text-[11px] font-extrabold text-white">{w.name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => startRun(dailyOp)}
                  className="btn-arcade btn-arcade-pink mt-3 rounded-2xl px-7 py-2.5 text-sm shadow-[0_0_28px_rgba(217,70,239,0.4)]"
                >
                  <Play className="h-4 w-4" />
                  <span>{dailyOp ? 'Enter Daily Crypt' : 'Enter Reactor Crypt'}</span>
                </button>
              </>
            ) : (
              <div className="w-full max-w-2xl rounded-2xl border border-fuchsia-400/35 bg-[#151034]/95 p-3.5 text-left">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
                  <span className="text-fuchsia-200">⚡ {economy?.dungeonSparks ?? 0} Dungeon Sparks</span>
                  <span className="text-amber-200"><Coins className="mr-0.5 inline h-3.5 w-3.5" />{wallet?.tokens ?? 0}T</span>
                </div>
                {forgeMsg && <div className="mb-2 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-center text-[11px] font-bold text-emerald-200">{forgeMsg}</div>}
                <div className="grid gap-2 sm:grid-cols-2">
                  {CRYPT_UPGRADES.map((u) => {
                    const rank = economy?.cryptUpgrades[u.id] ?? 0;
                    const maxed = rank >= u.maxRank;
                    const sCost = getUpgradeCost(u.baseCurrencyCost, rank);
                    const tCost = getUpgradeCost(u.tokenCostStep, rank);
                    return (
                      <div key={u.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0d0a24] px-3 py-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">{u.name} <span className="text-fuchsia-300">Lv.{rank}/{u.maxRank}</span></div>
                          <div className="text-[10px] text-indigo-200/80">{u.effectLabel}</div>
                        </div>
                        {maxed ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-extrabold text-emerald-300">MAX</span>
                        ) : (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => handleBuyForge(u.id, false)} className="btn-arcade btn-arcade-pink rounded-lg px-2 py-1 text-[10px]">{sCost}⚡</button>
                            <button type="button" onClick={() => handleBuyForge(u.id, true)} className="btn-arcade btn-arcade-gold rounded-lg px-2 py-1 text-[10px]">{tCost}T</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 text-center">
                  <button type="button" onClick={() => startRun(dailyOp)} className="btn-arcade btn-arcade-pink rounded-xl px-6 py-2 text-xs">
                    <Play className="h-3.5 w-3.5" /><span>Enter With Arcane Forge</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mid-Run Roguelite Boon Draft Overlay */}
        {phase === 'boon_draft' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#09061a]/88 p-3 backdrop-blur-md">
            <div className="w-full max-w-xl rounded-3xl border-2 border-fuchsia-400/60 bg-[#171136] p-4 text-center shadow-2xl sm:p-5">
              <span className="rounded-full bg-fuchsia-400/20 px-3 py-0.5 text-[10.5px] font-extrabold uppercase text-fuchsia-200">
                Spark Level {runLevel} · Tactical Boon Draft
              </span>
              <h3 className="mt-1 font-display text-xl font-extrabold text-white">Choose 1 Reactor Boon</h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {boonChoices.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => actionsRef.current.pickBoon(b.id)}
                    className={`flex flex-col items-center justify-between rounded-2xl border-2 p-3 text-center transition hover:-translate-y-1 hover:border-white ${b.accent}`}
                  >
                    <span className="text-2xl">{b.icon}</span>
                    <div className="mt-1.5 font-display text-sm font-extrabold text-white">{b.name}</div>
                    <p className="mt-1 text-[11px] leading-snug text-indigo-100/85">{b.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Floor Boss Slain: Warp Extract vs Descend Deeper */}
        {phase === 'floor_clear' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#09061a]/90 p-3 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/65 bg-[#171138] p-5 text-center shadow-2xl">
              <Crown className="mx-auto h-7 w-7 text-amber-300" />
              <h3 className="mt-1 font-display text-2xl font-extrabold text-white">{bossDefeatedName} Defeated!</h3>
              <div className="mt-2.5 rounded-2xl border border-fuchsia-400/35 bg-[#0e0a26] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
                  <span className="text-fuchsia-200">FLOOR {floorNum} CLEARED</span>
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-200">
                    Multiplier: {currentRiskMult.toFixed(1)}×
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-2 font-extrabold">
                  <span className="rounded-xl border border-rose-400/55 bg-rose-500/20 px-2.5 py-1 text-rose-100">👑 +1 Boss Core</span>
                  {unbankedCratesUi.length > 0 && (
                    <span className="rounded-xl border border-amber-300/55 bg-amber-500/20 px-2.5 py-1 text-amber-100">
                      🎁 {unbankedCratesUi.length} Unbanked Crate{unbankedCratesUi.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                {bossLoot?.bossGear && (
                  <div className={`mx-auto mt-2 max-w-sm rounded-xl border ${GEAR_RARITY_META[bossLoot.bossGear.rarity].borderClass} bg-[#151138] px-3 py-1.5`}>
                    <span className="text-[10px] font-extrabold text-amber-300">👑 BOSS DROP: </span>
                    <span className="font-display text-xs font-extrabold text-white">{bossLoot.bossGear.name}</span>
                  </div>
                )}
                <p className="mt-2 text-[10.5px] text-indigo-200/80">
                  Warp Extract to bank 100% Shards &amp; Crates safely — or descend to Floor {floorNum + 1} for <strong className="text-amber-300">{nextRiskMult.toFixed(1)}× Shards</strong>!
                </p>
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => actionsRef.current.extractNow()} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                  <Shield className="h-3.5 w-3.5" /><span>Warp Extract &amp; Bank</span>
                </button>
                <button type="button" onClick={() => actionsRef.current.descendNextFloor()} className="btn-arcade btn-arcade-pink rounded-xl px-4 py-2 text-xs">
                  <Flame className="h-3.5 w-3.5" /><span>Descend Floor {floorNum + 1} ({nextRiskMult.toFixed(1)}×)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Post-Run Summary */}
        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#080616]/90 p-3 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-fuchsia-400/55 bg-[#151134] p-4 text-center shadow-2xl sm:p-5">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-xl font-extrabold text-white">
                  {summary.extracted ? 'Warp Extraction Complete!' : 'Crypt Signal Lost'}
                </h3>
              </div>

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

              {summary.bankedBoxes && summary.bankedBoxes.length > 0 && (
                <div className="mt-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-extrabold text-emerald-200">
                  🎁 Banked {summary.bankedBoxes.map((b) => LOOT_BOX_META[b].label).join(' + ')}!
                </div>
              )}

              {summary.unlockedAwards.length > 0 && (
                <div className="mt-2 rounded-xl border border-amber-300/45 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-100">
                  <Award className="mr-1 inline h-3.5 w-3.5" />
                  Unlocked: {summary.unlockedAwards.map((a) => a.title).join(', ')}
                </div>
              )}

              {cryptBounties.length > 0 && (
                <div className="mt-2 space-y-1 text-left text-[11px]">
                  {cryptBounties.slice(0, 2).map(({ active, def }) => def && (
                    <div key={def.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-indigo-100">
                      <span>Contract: {def.title}</span>
                      <span className="font-extrabold text-emerald-300">{active.progress}/{def.target}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-2.5 rounded-xl border border-white/12 bg-[#0d0a24] p-2">
                {rankStatus === 'posted' ? (
                  <div className="text-xs font-extrabold text-emerald-300">{rankMsg}</div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={3}
                      value={playerTag}
                      onChange={(e) => setPlayerTag(e.target.value.toUpperCase())}
                      placeholder="TAG"
                      className="w-24 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white outline-none focus:border-fuchsia-400"
                    />
                    <button
                      type="button"
                      disabled={rankStatus === 'posting'}
                      onClick={handleSubmitRank}
                      className="btn-arcade btn-arcade-indigo flex-1 justify-center rounded-lg px-3 py-1.5 text-[11px]"
                    >
                      <Send className="h-3 w-3" />
                      <span>{rankStatus === 'posting' ? 'Posting...' : 'Post D1 Score'}</span>
                    </button>
                  </div>
                )}
                {rankStatus === 'error' && <div className="mt-1 text-[10.5px] text-amber-300">{rankMsg}</div>}
              </div>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => startRun(dailyOp)} className="btn-arcade btn-arcade-pink rounded-xl px-4 py-2 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /><span>Delve Again</span>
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
                nightsSurvived: floorsClearedRun,
                dailyOpCode: dailyOp ? `CRYPT-${dailySpec.dateKey}` : undefined,
              }
            : null
        }
      />
    </div>
  );
}
