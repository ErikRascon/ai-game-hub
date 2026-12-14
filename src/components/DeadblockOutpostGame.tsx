import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Coins,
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
} from 'lucide-react';
import { ARCADE_SPRITES, FEATURED_HERO_ROSTER, getSpriteById, getSpriteSvgDataUri, type ArcadeSprite } from '../lib/sprites';
import { GEAR_RARITY_META, computeSpriteGearStats, drawArticulatedSpriteWithGear, type SpriteGearLoadout } from '../lib/spriteGear';
import {
  BOUNTY_POOL,
  ECONOMY_EVENT,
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
  type OutpostUpgradeId,
} from '../lib/arcadeEconomy';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  startAmbientScene,
  stopAmbientAudio,
  toggleSfxEnabled,
} from '../lib/audioEngine';
import {
  GFX_QUALITY_EVENT,
  detectWebGlSupport,
  readGfxQuality,
  saveGfxQuality,
  type GfxQuality,
} from '../lib/gfxPrefs';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import type { Outpost3DStateRef } from './OutpostWorld3D';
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
  life: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface DeadblockOutpostGameProps {
  initialDailyOp?: boolean;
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
  const actionsRef = useRef<{
    buildStructure: (kind: StructureKind) => void;
    startNextDay: () => void;
    extractNow: () => void;
    skipToNight: () => void;
  }>({
    buildStructure: () => {},
    startNextDay: () => {},
    extractNow: () => {},
    skipToNight: () => {},
  });

  dailyOpRef.current = dailyOp;
  phaseRef.current = phase;

  const mount3D = hydrated && webglOk && render3D && !lootOpen;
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
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener(AUDIO_EVENT, syncAudio);
    window.addEventListener(GFX_QUALITY_EVENT, syncGfx);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener(AUDIO_EVENT, syncAudio);
      window.removeEventListener(GFX_QUALITY_EVENT, syncGfx);
      stopAmbientAudio();
    };
  }, []);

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
    setTechOpen(false);
    setDayNum(1);
    setIsNight(false);
    setPhaseTimer(45);
    setWood(25 + tech.supplies * 15);
    setScrap(20 + tech.supplies * 10);
    setBaseHp(Math.round(200 * (1 + tech.armor * 0.35)));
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

    const W = 900;
    const H = 506;
    const cx = W / 2;
    const cy = H / 2;

    const initMaxHp = 100 + gearStats.defense * 2;
    setMaxHp(initMaxHp);
    setHp(initMaxHp);

    const keys = new Set<string>();
    const pointer = { active: false, x: cx, y: cy };

    // 6 Glowing Build Pads forming a defensive ring around the central Base Campfire!
    const pads: BuildPad[] = [
      { id: 0, x: cx - 105, y: cy - 68, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0, aimAngle: 0, muzzleFlash: 0 },
      { id: 1, x: cx + 105, y: cy - 68, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0, aimAngle: 0, muzzleFlash: 0 },
      { id: 2, x: cx - 125, y: cy + 6, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0, aimAngle: 0, muzzleFlash: 0 },
      { id: 3, x: cx + 125, y: cy + 6, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0, aimAngle: 0, muzzleFlash: 0 },
      { id: 4, x: cx - 95, y: cy + 82, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0, aimAngle: 0, muzzleFlash: 0 },
      { id: 5, x: cx + 95, y: cy + 82, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0, aimAngle: 0, muzzleFlash: 0 },
    ];

    const crates: LootCrate[] = [];
    const stranded: StrandedSprite[] = [];
    const squad: SquadMember[] = [];
    const zombies: Zombie[] = [];
    const shots: Shot[] = [];
    const popups: Popup[] = [];

    // Deploy up to 2 Decked-Out Sanctuary Wingmen wearing their actual 5-slot visual gear!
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
      const wMaxHp = 100 + wStats.defense * 2.5;
      squad.push({
        sprite: wSprite,
        img: wImg,
        loadout: wLoadout,
        isWingman: true,
        x: cx + (idx === 0 ? -56 : 56),
        y: cy + 42,
        angle: idx * Math.PI,
        fireCd: 0.25,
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
      y: cy + 44,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      aimAngle: 0,
      muzzleFlash: 0,
      hp: initMaxHp,
      maxHp: initMaxHp,
      speed: 230 * (1 + gearStats.speedPct / 100),
      armorPct: Math.min(0.45, gearStats.defense * 0.006),
      fireCd: 0,
      invuln: 0,
      walkPhase: 0,
    };

    // Preserve raycast/project hooks if OutpostWorld3D is already mounted!
    const prevRay = outpost3dRef.current?.raycastToArena ?? null;
    const prevProj = outpost3dRef.current?.projectToNorm ?? null;
    outpost3dRef.current = {
      elapsed: 0,
      nightMode: false,
      player: {
        x: player.x,
        y: player.y,
        vx: 0,
        vy: 0,
        facing: 1,
        aimAngle: 0,
        walkPhase: 0,
        muzzleFlash: 0,
      },
      sprite,
      spriteImg,
      loadout,
      pads,
      crates,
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
    let curWood = 25 + tech.supplies * 15;
    let curScrap = 20 + tech.supplies * 10;
    let curBaseHp = Math.round(200 * armorMult);
    let curScore = 0;
    let nightsCleared = 0;
    let builtCount = 0;
    let siegeBossDefeatedThisNight = false;
    let activeSiegeBossName = '';
    let rescuedIds: string[] = [];
    let rescuedNames: string[] = [];
    let spawnCd = 1.2;
    let barricadeSfxCd = 0;
    let zombieIdSeq = 1;
    let elapsed = 0;
    let lastTime = performance.now();
    let raf = 0;

    function populateDayLootAndSurvivors(day: number) {
      crates.length = 0;
      stranded.length = 0;
      // Spawn 6 outer ruined-block supply crates & abandoned rovers
      const spots = [
        [95, 95], [795, 92], [115, 420], [785, 418],
        [450, 68], [450, 444], [190, 250], [715, 250],
      ];
      spots.slice(0, 6).forEach(([sx, sy], idx) => {
        crates.push({
          id: day * 100 + idx,
          x: sx + (rng() - 0.5) * 36,
          y: sy + (rng() - 0.5) * 26,
          isCar: idx % 2 === 1,
          wood: Math.round((10 + day * 3) * (1 + gearStats.miningPct / 100) * scavengeMult * wingmanSalvageMult),
          scrap: Math.round((8 + day * 3) * (1 + gearStats.miningPct / 100) * scavengeMult * wingmanSalvageMult),
          hasMedkit: idx === 0 || idx === 4,
        });
      });

      // Spawn 1–2 Stranded Hero Sprites calling 🆘 (preferring unowned Sanctuary Heroes in Standard runs!)
      const rescueCount = Math.min(2, 1 + (day % 2));
      const activeIds = new Set([sprite.id, ...squad.map((m) => m.sprite.id)]);
      const unownedPool = FEATURED_HERO_ROSTER.filter((h) => !wallet.unlocked[h.id] && !activeIds.has(h.id));
      const heroPool = !isDaily && unownedPool.length >= 2 ? unownedPool : FEATURED_HERO_ROSTER.filter((h) => !activeIds.has(h.id));
      const pickPool = heroPool.length > 0 ? heroPool : FEATURED_HERO_ROSTER;
      for (let r = 0; r < rescueCount; r++) {
        const pick = pickPool[Math.floor(rng() * pickPool.length)] ?? ARCADE_SPRITES[0];
        const img = new Image();
        img.src = getSpriteSvgDataUri(pick);
        const angle = rng() * Math.PI * 2;
        stranded.push({
          id: `${pick.id}-${day}-${r}`,
          sprite: pick,
          img,
          x: Math.max(70, Math.min(W - 70, cx + Math.cos(angle) * 320)),
          y: Math.max(70, Math.min(H - 70, cy + Math.sin(angle) * 185)),
        });
      }
    }

    populateDayLootAndSurvivors(1);

    function finishRun(extracted = false) {
      if (phaseRef.current === 'gameover') return;
      phaseRef.current = 'gameover';
      const finalScore = Math.round((curScore + nightsCleared * 260 + rescuedNames.length * 120) * scoreBonusMult);
      const res = recordArcadeRun({
        gameId: 'deadblock-outpost',
        score: finalScore,
        extracted,
        nightsSurvived: nightsCleared,
        spritesRescued: rescuedNames.length,
        rescuedIds,
        rescuedNames,
        structuresBuilt: builtCount,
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

      // Find nearest empty pad (or nearest upgradeable barricade)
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
        pad.maxHp = Math.round(220 * armorMult);
        pad.hp = pad.maxHp;
        popups.push({ x: pad.x, y: pad.y - 22, text: 'STEEL BARRICADE!', color: '#38bdf8', life: 1.1 });
      } else {
        pad.kind = kind;
        pad.level = 1;
        pad.maxHp = Math.round((kind === 'barricade' ? 130 : 90) * armorMult);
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
      // Supply Generators produce dawn bonus resources!
      const gens = pads.filter((p) => p.kind === 'generator').length;
      if (gens > 0) {
        curWood += gens * 12;
        curScrap += gens * 12;
        setWood(curWood);
        setScrap(curScrap);
      }
      // Heal squad & player slightly at dawn
      player.hp = Math.min(player.maxHp, player.hp + 30 + Math.round(gearStats.warmth * 0.4));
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
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (phaseRef.current === 'playing') e.preventDefault();
      }
      if (e.key === '1') buildStructure('barricade');
      else if (e.key === '2') buildStructure('turret');
      else if (e.key === '3') buildStructure('beacon');
      else if (e.key === '4') buildStructure('generator');
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const getPos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (outpost3dActiveRef.current && outpost3dRef.current?.raycastToArena && rect.width > 0 && rect.height > 0) {
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
        const hit = outpost3dRef.current.raycastToArena(ndcX, ndcY);
        if (hit) return hit;
      }
      return { x: ((clientX - rect.left) / rect.width) * W, y: ((clientY - rect.top) / rect.height) * H };
    };
    const onPointerDown = (e: PointerEvent) => {
      pointer.active = true;
      const p = getPos(e.clientX, e.clientY);
      pointer.x = p.x; pointer.y = p.y;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointer.active) return;
      const p = getPos(e.clientX, e.clientY);
      pointer.x = p.x; pointer.y = p.y;
    };
    const onPointerUp = () => { pointer.active = false; };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    function loop(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (phaseRef.current === 'playing') {
        elapsed += dt;
        timer -= dt;
        setPhaseTimer(Math.max(0, Math.ceil(timer)));

        // Day -> Night / Night -> Dawn Transitions!
        if (timer <= 0) {
          if (!nightMode) {
            nightMode = true;
            siegeBossDefeatedThisNight = false;
            activeSiegeBossName = '';
            timer = 26 + curDay * 4;
            setIsNight(true);
            setSiegeLoot(null);
            // Every 3rd Night spawns an APEX SIEGE BOSS!
            if (curDay % 3 === 0) {
              const isSpore = curDay >= 6 && (curDay / 3) % 2 === 0;
              const bName = isSpore ? 'Spore Titan' : 'Juggernaut Brute';
              activeSiegeBossName = bName;
              const bHp = Math.round((480 + curDay * 110) * zombieHpMult);
              zombies.push({
                id: zombieIdSeq++,
                kind: isSpore ? 'boss_spore' : 'boss_juggernaut',
                bossName: bName,
                summonCd: 4.5,
                x: W + 24,
                y: cy,
                hp: bHp,
                maxHp: bHp,
                speed: isSpore ? 40 : 46,
                r: 32,
                hitFlash: 0,
              });
              popups.push({ x: cx, y: 112, text: `⚠️ APEX SIEGE: ${bName.toUpperCase()}!`, color: '#f43f5e', life: 2.6 });
              playSfx('boss_roar');
            } else {
              popups.push({ x: cx, y: 120, text: `🌙 NIGHT ${curDay} — HOLD THE LINE!`, color: '#f59e0b', life: 2.0 });
              playSfx('night_siren');
            }
          } else {
            // Survived the Night!!
            zombies.length = 0;
            nightsCleared += 1;
            curScore += 320 * curDay;
            setScore(Math.round(curScore));
            if (curDay % 3 === 0 && !siegeBossDefeatedThisNight) {
              const bName = activeSiegeBossName || 'Apex Siege Boss';
              setSiegeBossName(bName);
              const loot = grantBossEncounterLoot('deadblock-outpost', bName, Math.max(1, Math.floor(curDay / 3)));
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
        if (barricadeSfxCd > 0) barricadeSfxCd -= dt;
        for (const p of pads) {
          if (p.muzzleFlash > 0) p.muzzleFlash = Math.max(0, p.muzzleFlash - dt * 8);
        }

        // Movement
        let mx = 0, my = 0;
        if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
        if (keys.has('arrowright') || keys.has('d')) mx += 1;
        if (keys.has('arrowup') || keys.has('w')) my -= 1;
        if (keys.has('arrowdown') || keys.has('s')) my += 1;

        if (mx !== 0 || my !== 0) {
          const d = Math.hypot(mx, my) || 1;
          player.vx = (mx / d) * player.speed;
          player.vy = (my / d) * player.speed;
        } else if (pointer.active) {
          const dx = pointer.x - player.x, dy = pointer.y - player.y, d = Math.hypot(dx, dy);
          if (d > 14) { player.vx = (dx / d) * player.speed; player.vy = (dy / d) * player.speed; }
          else { player.vx *= 0.6; player.vy *= 0.6; }
        } else {
          player.vx *= 0.78; player.vy *= 0.78;
        }
        player.x = Math.max(36, Math.min(W - 36, player.x + player.vx * dt));
        player.y = Math.max(40, Math.min(H - 36, player.y + player.vy * dt));
        if (Math.abs(player.vx) > 8) player.facing = player.vx >= 0 ? 1 : -1;
        if (Math.hypot(player.vx, player.vy) > 12) {
          player.aimAngle = Math.atan2(player.vy, player.vx);
        }
        player.walkPhase += dt * (Math.hypot(player.vx, player.vy) > 12 ? 15 : 3);

        // Warmth Beacon + Base Campfire + Wingman Warmth Gear gentle regen
        const beaconCount = pads.filter((p) => p.kind === 'beacon').length;
        if (Math.hypot(player.x - cx, player.y - cy) < 120 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + (3 + beaconCount * 4 + gearStats.warmth * 0.12 + wingmanWarmthTotal * 0.08) * dt);
          setHp(Math.round(player.hp));
        }

        // Scavenge Crates & Abandoned Cars!
        for (let i = crates.length - 1; i >= 0; i--) {
          const cr = crates[i];
          if (Math.hypot(player.x - cr.x, player.y - cr.y) < 38) {
            crates.splice(i, 1);
            curWood += cr.wood;
            curScrap += cr.scrap;
            curScore += 55;
            setWood(curWood);
            setScrap(curScrap);
            setScore(Math.round(curScore));
            if (cr.hasMedkit) {
              player.hp = Math.min(player.maxHp, player.hp + 25);
              setHp(Math.round(player.hp));
            }
            popups.push({ x: cr.x, y: cr.y - 16, text: `+${cr.wood}W +${cr.scrap}S`, color: '#fbbf24', life: 1.1 });
            playSfx('ui_equip', 0.85);
          }
        }

        // Rescue Stranded Sprites (`🆘`) -> Immediately join Survivor Squad & unlock on extraction/dawn!
        for (let i = stranded.length - 1; i >= 0; i--) {
          const st = stranded[i];
          if (Math.hypot(player.x - st.x, player.y - st.y) < 42) {
            stranded.splice(i, 1);
            const rLoadout = getSpriteLoadout(st.sprite.id, econ);
            const rStats = computeSpriteGearStats(rLoadout);
            const rMaxHp = 90 + rStats.defense * 2;
            squad.push({
              sprite: st.sprite,
              img: st.img,
              loadout: rLoadout,
              isWingman: false,
              x: st.x,
              y: st.y,
              angle: (squad.length * Math.PI * 2) / 5,
              fireCd: 0.4,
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
            curScore += 140;
            setScore(Math.round(curScore));
            popups.push({ x: st.x, y: st.y - 26, text: `RESCUED ${st.sprite.name}!`, color: '#34d399', life: 1.5 });
            playSfx('rescue');
          }
        }

        // Player Auto-Shoot Nearest Zombie!
        player.fireCd -= dt;
        if (player.fireCd <= 0 && zombies.length > 0) {
          const target = [...zombies].sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
          if (Math.hypot(target.x - player.x, target.y - player.y) < 340) {
            player.fireCd = 0.34;
            const ang = Math.atan2(target.y - player.y, target.x - player.x);
            player.aimAngle = ang;
            player.muzzleFlash = 1;
            shots.push({
              x: player.x, y: player.y - 10,
              vx: Math.cos(ang) * 480, vy: Math.sin(ang) * 480,
              color: '#fde047', dmg: 22 + Math.floor(gearStats.defense * 0.3), life: 0.85,
            });
            playSfx('shot', 0.72);
          }
        }

        // Deployed Wingmen & Rescued Squad Patrol, Shoot Zombies & Repair Barricades!
        squad.forEach((m, idx) => {
          if (m.dazedTimer > 0) {
            m.dazedTimer -= dt;
            if (m.dazedTimer <= 0) {
              m.hp = m.maxHp;
              popups.push({ x: m.x, y: m.y - 22, text: `${m.sprite.name} BACK UP!`, color: '#fde047', life: 1.0 });
            }
            return;
          }
          // Gentle regen near campfire
          if (Math.hypot(m.x - cx, m.y - cy) < 130 && m.hp < m.maxHp) {
            m.hp = Math.min(m.maxHp, m.hp + (4 + m.warmth * 0.15) * dt);
          }

          m.angle += dt * (m.isWingman ? 0.85 : 0.7) * m.speedMult;
          const anchorX = m.isWingman ? (player.x * 0.45 + cx * 0.55) : cx;
          const anchorY = m.isWingman ? (player.y * 0.45 + cy * 0.55) : cy;
          const orbitR = m.isWingman ? 64 : 80;
          const tx = Math.max(44, Math.min(W - 44, anchorX + Math.cos(m.angle + idx * 2.1) * orbitR));
          const ty = Math.max(44, Math.min(H - 44, anchorY + Math.sin(m.angle + idx * 2.1) * (orbitR * 0.78)));
          const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1;
          if (d > 8) {
            const spd = 155 * m.speedMult;
            m.x += (dx / d) * spd * dt;
            m.y += (dy / d) * spd * dt;
            m.facing = dx >= 0 ? 1 : -1;
          }
          // Repair damaged barricades passively!
          const dmgPad = pads.find((p) => p.kind && p.hp < p.maxHp);
          if (dmgPad) dmgPad.hp = Math.min(dmgPad.maxHp, dmgPad.hp + (m.isWingman ? 7 : 5) * dt);

          m.fireCd -= dt;
          if (m.fireCd <= 0 && zombies.length > 0) {
            const z = [...zombies].sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
            if (Math.hypot(z.x - m.x, z.y - m.y) < (m.isWingman ? 310 : 280)) {
              m.fireCd = Math.max(0.24, (m.isWingman ? 0.52 : 0.62) / m.fireRateMult);
              const ang = Math.atan2(z.y - m.y, z.x - m.x);
              shots.push({
                x: m.x,
                y: m.y - 10,
                vx: Math.cos(ang) * 460,
                vy: Math.sin(ang) * 460,
                color: m.isWingman ? '#fbbf24' : '#38bdf8',
                dmg: Math.round(((m.isWingman ? 16 : 14) + m.dmgBonus) * squadDmgMult),
                life: 0.78,
              });
            }
          }
        });

        // Auto-Turrets Fire at Incoming Zombies!
        for (const pad of pads) {
          if (pad.kind !== 'turret') continue;
          pad.fireCd -= dt;
          if (pad.fireCd <= 0 && zombies.length > 0) {
            const z = [...zombies].sort((a, b) => Math.hypot(a.x - pad.x, a.y - pad.y) - Math.hypot(b.x - pad.x, b.y - pad.y))[0];
            if (Math.hypot(z.x - pad.x, z.y - pad.y) < 310) {
              pad.fireCd = Math.max(0.18, 0.42 / turretRateMult);
              const ang = Math.atan2(z.y - pad.y, z.x - pad.x);
              pad.aimAngle = ang;
              pad.muzzleFlash = 1;
              shots.push({ x: pad.x, y: pad.y - 8, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, color: '#34d399', dmg: Math.round(18 * (1 + tech.turret * 0.12)), life: 0.7 });
              playSfx('turret_fire', 0.65);
            }
          }
        }

        // Night Zombie Spawner (Shamblers, Fast Runners, Heavy Brutes!)
        if (nightMode) {
          spawnCd -= dt;
          if (spawnCd <= 0) {
            spawnCd = Math.max(0.42, (1.35 - curDay * 0.14) * (isDaily && dailySpec.modifierId === 'overclock_turrets' ? 0.88 : 1));
            const edge = Math.floor(rng() * 4);
            const zx = edge === 0 ? rng() * W : edge === 1 ? W + 16 : edge === 2 ? rng() * W : -16;
            const zy = edge === 0 ? -16 : edge === 1 ? rng() * H : edge === 2 ? H + 16 : rng() * H;
            const roll = rng();
            const kind: ZombieKind = curDay >= 2 && roll < 0.2 ? 'brute' : roll < runnerBias ? 'runner' : 'shambler';
            const zHp = Math.round((kind === 'brute' ? 110 + curDay * 25 : kind === 'runner' ? 32 + curDay * 8 : 48 + curDay * 12) * zombieHpMult);
            zombies.push({
              id: zombieIdSeq++,
              kind,
              x: zx, y: zy,
              hp: zHp,
              maxHp: zHp,
              speed: kind === 'runner' ? 118 : kind === 'brute' ? 54 : 74,
              r: kind === 'brute' ? 22 : kind === 'runner' ? 13 : 15,
              hitFlash: 0,
            });
          }
        }

        // Update Zombies
        for (let i = zombies.length - 1; i >= 0; i--) {
          const z = zombies[i];
          if (z.hitFlash > 0) z.hitFlash -= dt;
          const dx = cx - z.x, dy = cy - z.y, dBase = Math.hypot(dx, dy) || 1;

          const isSiegeBoss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';
          if (z.kind === 'boss_spore') {
            z.summonCd = (z.summonCd ?? 4.5) - dt;
            if (z.summonCd <= 0) {
              z.summonCd = 5.5;
              for (const oy of [-28, 28]) {
                zombies.push({
                  id: zombieIdSeq++, kind: 'runner', x: z.x - 12, y: z.y + oy,
                  hp: 28 + curDay * 6, maxHp: 28 + curDay * 6, speed: 122, r: 13, hitFlash: 0,
                });
              }
              popups.push({ x: z.x, y: z.y - 36, text: 'SPORE SWARM!', color: '#4ade80', life: 1.1 });
            }
          }

          // Blocked by Barricade / Structure!
          const blockingPad = pads.find((p) => p.kind && Math.hypot(p.x - z.x, p.y - z.y) < z.r + 22);
          if (blockingPad) {
            blockingPad.hp -= (isSiegeBoss ? 40 : z.kind === 'brute' ? 24 : 14) * dt;
            if (barricadeSfxCd <= 0) {
              barricadeSfxCd = 0.36;
              playSfx('barricade_hit', 0.65);
            }
            if (blockingPad.hp <= 0) {
              blockingPad.kind = null; blockingPad.level = 0;
              popups.push({ x: blockingPad.x, y: blockingPad.y, text: 'BREACHED!', color: '#fb7185', life: 1.0 });
              playSfx('barricade_hit', 1.0);
            }
          } else {
            z.x += (dx / dBase) * z.speed * dt;
            z.y += (dy / dBase) * z.speed * dt;
          }

          // Hit Wingman / Squad (non-permadeath brief daze recovery!)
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
            player.hp -= taken; player.invuln = 0.6;
            setHp(Math.max(0, Math.round(player.hp)));
            playSfx('hit', 0.9);
            if (player.hp <= 0) { finishRun(); break; }
          }

          // Hit Base Campfire
          if (dBase < 34) {
            curBaseHp -= (isSiegeBoss ? 36 : z.kind === 'brute' ? 24 : 14) * dt;
            setBaseHp(Math.max(0, Math.round(curBaseHp)));
            if (curBaseHp <= 0) { finishRun(); break; }
          }

          if (z.hp <= 0) {
            zombies.splice(i, 1);
            curScore += isSiegeBoss ? 420 : z.kind === 'brute' ? 65 : 25;
            setScore(Math.round(curScore));
            if (isSiegeBoss) {
              siegeBossDefeatedThisNight = true;
              const bName = z.bossName || 'Apex Siege Boss';
              setSiegeBossName(bName);
              const loot = grantBossEncounterLoot('deadblock-outpost', bName, Math.max(1, Math.floor(curDay / 3)));
              setSiegeLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
              popups.push({ x: z.x, y: z.y - 34, text: `👑 ${bName.toUpperCase()} SLAIN! AIR-DROP!`, color: '#fbbf24', life: 2.2 });
              playSfx('dawn_fanfare');
            }
          }
        }

        // Update Shots
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.life <= 0) { shots.splice(i, 1); continue; }
          for (const z of zombies) {
            if (Math.hypot(z.x - s.x, z.y - s.y) < z.r + 7) {
              z.hp -= s.dmg; z.hitFlash = 0.14;
              shots.splice(i, 1);
              break;
            }
          }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 28 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // Sync mutable snapshot to HD-2D OutpostWorld3D (zero allocations)
      const snap = outpost3dRef.current;
      if (snap) {
        snap.elapsed = elapsed;
        snap.nightMode = nightMode;
        snap.player.x = player.x;
        snap.player.y = player.y;
        snap.player.vx = player.vx;
        snap.player.vy = player.vy;
        snap.player.facing = player.facing;
        snap.player.aimAngle = player.aimAngle;
        snap.player.walkPhase = player.walkPhase;
        snap.player.muzzleFlash = player.muzzleFlash;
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
        }));
      }

      // ================= RENDER DEADBLOCK OUTPOST =================
      let activeBoss: Zombie | null = null;
      for (const z of zombies) {
        if (z.kind === 'boss_juggernaut' || z.kind === 'boss_spore') {
          activeBoss = z;
          break;
        }
      }

      if (outpost3dActiveRef.current && snap?.projectToNorm) {
        // Transparent HUD overlay projected cleanly onto the live 3D diorama!
        ctx!.clearRect(0, 0, W, H);
        const proj = snap.projectToNorm;

        // Projected Structure HP Bars
        for (const pad of pads) {
          if (!pad.kind) continue;
          const pt = proj(pad.x, pad.y, 1.85);
          if (!pt) continue;
          const sx = pt.nx * W;
          const sy = pt.ny * H;
          ctx!.fillStyle = 'rgba(10, 12, 26, 0.85)';
          ctx!.fillRect(sx - 18, sy - 4, 36, 5);
          ctx!.fillStyle = pad.hp / pad.maxHp > 0.35 ? '#34d399' : '#fb7185';
          ctx!.fillRect(sx - 18, sy - 4, 36 * Math.max(0, pad.hp / pad.maxHp), 5);
        }

        // Projected 🆘 Rescue Beacons above Stranded Sprites
        for (const st of stranded) {
          const pt = proj(st.x, st.y, 2.35);
          if (!pt) continue;
          const sx = pt.nx * W;
          const sy = pt.ny * H;
          ctx!.fillStyle = '#f43f5e';
          ctx!.beginPath();
          ctx!.roundRect(sx - 19, sy - 12, 38, 18, 9);
          ctx!.fill();
          ctx!.fillStyle = '#ffffff';
          ctx!.font = '900 10.5px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.fillText('🆘', sx, sy + 1);
        }

        // Projected Floating Combat & Salvage Popups
        for (const p of popups) {
          const pt = proj(p.x, p.y, 2.1);
          if (!pt) continue;
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, p.life);
          ctx!.font = '900 14px "Plus Jakarta Sans", sans-serif';
          ctx!.textAlign = 'center';
          ctx!.strokeStyle = 'rgba(7, 10, 22, 0.9)';
          ctx!.lineWidth = 3.5;
          ctx!.strokeText(p.text, pt.nx * W, pt.ny * H);
          ctx!.fillStyle = p.color;
          ctx!.fillText(p.text, pt.nx * W, pt.ny * H);
          ctx!.restore();
        }

        // Top Apex Siege Boss HP Bar
        if (activeBoss) {
          const bw = 340, bx = W / 2 - bw / 2, by = 14;
          ctx!.fillStyle = 'rgba(20, 8, 18, 0.92)';
          ctx!.strokeStyle = '#f43f5e';
          ctx!.lineWidth = 2;
          ctx!.beginPath(); ctx!.roundRect(bx - 12, by - 2, bw + 24, 34, 10); ctx!.fill(); ctx!.stroke();
          ctx!.fillStyle = '#fef08a'; ctx!.font = '900 11.5px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText(`⚠️ APEX SIEGE BOSS: ${(activeBoss.bossName || 'SIEGE BOSS').toUpperCase()}`, W / 2, by + 11);
          ctx!.fillStyle = '#1e1b4b'; ctx!.fillRect(bx, by + 17, bw, 8);
          ctx!.fillStyle = '#f43f5e'; ctx!.fillRect(bx, by + 17, bw * Math.max(0, activeBoss.hp / activeBoss.maxHp), 8);
        }
      } else {
        // Full 2D Canvas Fallback Renderer
        ctx!.fillStyle = nightMode ? '#141724' : '#283142';
        ctx!.fillRect(0, 0, W, H);
        ctx!.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx!.lineWidth = 1.5;
        for (let x = 0; x < W; x += 75) { ctx!.beginPath(); ctx!.moveTo(x, 0); ctx!.lineTo(x, H); ctx!.stroke(); }
        for (let y = 0; y < H; y += 75) { ctx!.beginPath(); ctx!.moveTo(0, y); ctx!.lineTo(W, y); ctx!.stroke(); }

        ctx!.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        ctx!.lineWidth = 2;
        ctx!.setLineDash([8, 6]);
        ctx!.beginPath(); ctx!.arc(cx, cy, 138, 0, Math.PI * 2); ctx!.stroke();
        ctx!.setLineDash([]);

        const cg = ctx!.createRadialGradient(cx, cy, 6, cx, cy, nightMode ? 175 : 95);
        cg.addColorStop(0, 'rgba(251, 146, 60, 0.5)');
        cg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx!.fillStyle = cg;
        ctx!.beginPath(); ctx!.arc(cx, cy, nightMode ? 175 : 95, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = '#f97316';
        ctx!.beginPath(); ctx!.arc(cx, cy, 15 + Math.sin(elapsed * 10) * 2, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = '#fef08a';
        ctx!.beginPath(); ctx!.arc(cx, cy, 7, 0, Math.PI * 2); ctx!.fill();

        for (const pad of pads) {
          if (!pad.kind) {
            ctx!.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx!.lineWidth = 1.8;
            ctx!.setLineDash([4, 4]);
            ctx!.beginPath(); ctx!.roundRect(pad.x - 18, pad.y - 14, 36, 28, 6); ctx!.stroke();
            ctx!.setLineDash([]);
          } else {
            ctx!.fillStyle =
              pad.kind === 'barricade' ? (pad.level >= 2 ? '#94a3b8' : '#b45309')
                : pad.kind === 'turret' ? '#10b981'
                  : pad.kind === 'beacon' ? '#f59e0b'
                    : '#38bdf8';
            ctx!.strokeStyle = '#09071a'; ctx!.lineWidth = 2;
            ctx!.beginPath(); ctx!.roundRect(pad.x - 19, pad.y - 15, 38, 30, 6); ctx!.fill(); ctx!.stroke();
            ctx!.fillStyle = '#0f172a'; ctx!.font = '900 9px Inter, sans-serif'; ctx!.textAlign = 'center';
            ctx!.fillText(pad.kind === 'barricade' ? (pad.level >= 2 ? 'STL' : 'BAR') : pad.kind === 'turret' ? 'TUR' : pad.kind === 'beacon' ? 'BCN' : 'GEN', pad.x, pad.y + 3);
            ctx!.fillStyle = '#0f172a'; ctx!.fillRect(pad.x - 16, pad.y - 22, 32, 4);
            ctx!.fillStyle = '#34d399'; ctx!.fillRect(pad.x - 16, pad.y - 22, 32 * Math.max(0, pad.hp / pad.maxHp), 4);
          }
        }

        for (const cr of crates) {
          ctx!.fillStyle = cr.isCar ? '#475569' : '#d97706';
          ctx!.strokeStyle = '#fef08a'; ctx!.lineWidth = 1.8;
          ctx!.beginPath(); ctx!.roundRect(cr.x - (cr.isCar ? 22 : 14), cr.y - 12, cr.isCar ? 44 : 28, 24, 5); ctx!.fill(); ctx!.stroke();
        }

        for (const st of stranded) {
          if (st.img.complete && st.img.naturalWidth > 0) {
            ctx!.drawImage(st.img, st.x - 24, st.y - 38, 48, 48);
          }
          ctx!.fillStyle = '#f43f5e';
          ctx!.beginPath(); ctx!.roundRect(st.x - 18, st.y - 54, 36, 17, 8); ctx!.fill();
          ctx!.fillStyle = '#fff'; ctx!.font = '900 10px Inter, sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText('🆘', st.x, st.y - 42);
        }

        for (const m of squad) {
          drawArticulatedSpriteWithGear(ctx!, m.sprite, m.img, {
            x: m.x,
            y: m.y + 8,
            size: m.isWingman ? 48 : 44,
            facing: m.facing,
            elapsed,
            walkPhase: elapsed * 9,
            moving: m.dazedTimer <= 0,
            surprised: m.dazedTimer > 0,
            loadout: m.loadout,
          });
          ctx!.strokeStyle = m.dazedTimer > 0 ? '#fb7185' : m.isWingman ? '#fbbf24' : '#34d399';
          ctx!.lineWidth = 2;
          ctx!.beginPath(); ctx!.ellipse(m.x, m.y + 8, 15, 5, 0, 0, Math.PI * 2); ctx!.stroke();
        }

        for (const z of zombies) {
          const isBoss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';
          ctx!.fillStyle =
            z.hitFlash > 0
              ? '#ffffff'
              : z.kind === 'boss_juggernaut'
                ? '#e11d48'
                : z.kind === 'boss_spore'
                  ? '#22c55e'
                  : z.kind === 'brute'
                    ? '#9333ea'
                    : z.kind === 'runner'
                      ? '#f59e0b'
                      : '#4ade80';
          ctx!.strokeStyle = isBoss ? '#fef08a' : '#09071a';
          ctx!.lineWidth = isBoss ? 3.5 : 2;
          ctx!.beginPath(); ctx!.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
        }
        if (activeBoss) {
          const bw = 340, bx = W / 2 - bw / 2, by = 14;
          ctx!.fillStyle = 'rgba(20, 8, 18, 0.9)';
          ctx!.strokeStyle = '#f43f5e';
          ctx!.lineWidth = 2;
          ctx!.beginPath(); ctx!.roundRect(bx - 12, by - 2, bw + 24, 34, 10); ctx!.fill(); ctx!.stroke();
          ctx!.fillStyle = '#fef08a'; ctx!.font = '900 11.5px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText(`⚠️ APEX SIEGE BOSS: ${(activeBoss.bossName || 'SIEGE BOSS').toUpperCase()}`, W / 2, by + 11);
          ctx!.fillStyle = '#1e1b4b'; ctx!.fillRect(bx, by + 17, bw, 8);
          ctx!.fillStyle = '#f43f5e'; ctx!.fillRect(bx, by + 17, bw * Math.max(0, activeBoss.hp / activeBoss.maxHp), 8);
        }

        for (const s of shots) {
          ctx!.fillStyle = s.color;
          ctx!.beginPath(); ctx!.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx!.fill();
        }

        drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
          x: player.x,
          y: player.y + 10,
          size: 56,
          facing: player.facing,
          elapsed,
          walkPhase: player.walkPhase,
          moving: Math.hypot(player.vx, player.vy) > 10,
          loadout,
        });

        if (nightMode) {
          ctx!.save();
          ctx!.fillStyle = 'rgba(7, 9, 24, 0.42)';
          ctx!.fillRect(0, 0, W, H);
          ctx!.globalCompositeOperation = 'lighter';
          const fl = ctx!.createRadialGradient(player.x, player.y - 10, 12, player.x, player.y - 10, 145);
          fl.addColorStop(0, 'rgba(254, 249, 195, 0.28)');
          fl.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx!.fillStyle = fl;
          ctx!.beginPath(); ctx!.arc(player.x, player.y - 10, 145, 0, Math.PI * 2); ctx!.fill();
          for (const pad of pads) {
            if (pad.kind !== 'beacon') continue;
            const bg = ctx!.createRadialGradient(pad.x, pad.y, 8, pad.x, pad.y, 130);
            bg.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
            bg.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx!.fillStyle = bg;
            ctx!.beginPath(); ctx!.arc(pad.x, pad.y, 130, 0, Math.PI * 2); ctx!.fill();
          }
          ctx!.restore();
        }

        for (const p of popups) {
          ctx!.save(); ctx!.globalAlpha = Math.min(1, p.life); ctx!.fillStyle = p.color;
          ctx!.font = '900 14px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText(p.text, p.x, p.y); ctx!.restore();
        }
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
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [runSeed]);

  const dbBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && (x.def.metric === 'deadblock_night' || x.def.metric === 'deadblock_rescue'));
  const totalBoxes = getTotalUnopenedBoxes(economy);

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl border-2 border-amber-500/45">
      {/* Amber & Hazard Survivor Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-[#1c172c] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <span className="font-display text-sm text-amber-400">DEADBLOCK OUTPOST</span>
          {dailyOp && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2 py-1 text-[10.5px] text-cyan-200">
              <Calendar className="h-3 w-3" />
              <span>{dailySpec.codename}</span>
            </span>
          )}
          <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${isNight ? 'bg-indigo-600/40 text-indigo-100' : 'bg-amber-400/20 text-amber-200'}`}>
            {isNight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>{isNight ? `Night ${dayNum}` : `Day ${dayNum}`} · {phaseTimer}s</span>
          </span>
          <span className="rounded-lg bg-rose-500/20 px-2 py-1 tabular-nums text-rose-200"><Heart className="mr-0.5 inline h-3 w-3" />{hp}/{maxHp}</span>
          <span className="rounded-lg bg-orange-500/20 px-2 py-1 tabular-nums text-orange-200"><Flame className="mr-0.5 inline h-3 w-3" />Base {baseHp}</span>
          <span className="rounded-lg bg-amber-900/50 px-2 py-1 tabular-nums text-amber-200">🪵{wood}</span>
          <span className="rounded-lg bg-slate-700/70 px-2 py-1 tabular-nums text-cyan-200">⚙️{scrap}</span>
          <span className="rounded-lg bg-emerald-500/20 px-2 py-1 tabular-nums text-emerald-200"><Users className="mr-0.5 inline h-3 w-3" />{squadCount}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isNight && phase === 'playing' && (
            <button type="button" onClick={() => actionsRef.current.skipToNight()} className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-[11px]">
              Start Night &rarr;
            </button>
          )}
          {webglOk && (
            <button
              type="button"
              onClick={cycleRenderMode}
              className="btn-arcade btn-arcade-indigo inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[10.5px] text-cyan-200"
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

      {/* HD-2D 3D + HUD Overlay Survival Arena (taller min-height on mobile so Deploy & combat fit cleanly!) */}
      <div className="relative min-h-[360px] w-full overflow-hidden bg-[#131722] sm:min-h-0 sm:aspect-video">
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
        <canvas ref={canvasRef} width={900} height={506} className="relative z-[1] block h-full min-h-[360px] w-full touch-none sm:min-h-0" />

        {/* Quick-Build Bar (Hotkeys 1–4 or Tap!) */}
        {phase === 'playing' && (
          <div className="absolute bottom-2.5 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-2xl border border-amber-400/45 bg-[#121028]/92 px-2.5 py-1.5 text-[10.5px] shadow-2xl backdrop-blur-md sm:flex-nowrap sm:gap-1.5 sm:px-3">
            <span className="hidden items-center gap-1 whitespace-nowrap font-extrabold text-amber-300 sm:inline-flex">
              <Hammer className="h-3.5 w-3.5" /> Build:
            </span>
            <button type="button" onClick={() => actionsRef.current.buildStructure('barricade')} className="btn-arcade btn-arcade-gold whitespace-nowrap rounded-lg px-2 py-1 text-[10px] sm:text-[10.5px]">
              [1] Barricade (15W)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('turret')} className="btn-arcade btn-arcade-mint whitespace-nowrap rounded-lg px-2 py-1 text-[10px] sm:text-[10.5px]">
              [2] Turret (20S)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('beacon')} className="btn-arcade btn-arcade-pink whitespace-nowrap rounded-lg px-2 py-1 text-[10px] sm:text-[10.5px]">
              [3] Beacon (15W 10S)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('generator')} className="btn-arcade btn-arcade-cyan whitespace-nowrap rounded-lg px-2 py-1 text-[10px] sm:text-[10.5px]">
              [4] Gen (25S)
            </button>
          </div>
        )}

        {/* Ready Overlay with Daily Operation Mode + Persistent Base Tech Upgrades Tab! */}
        {phase === 'ready' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-start overflow-y-auto bg-[#0d101b]/82 p-3 text-center backdrop-blur-sm sm:justify-center sm:p-4">
            <div className="mb-2.5 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#151234] p-1 sm:mb-3">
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
                  HD-2D Survival · Night 3 &amp; 6 Siege Boss Drops
                </span>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:mt-2 sm:text-3xl">DEADBLOCK OUTPOST</h2>

                {/* Standard vs Shared UTC Daily Operation Selector */}
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:mt-2.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDailyOp(false);
                      playSfx('ui_tab');
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition sm:px-3.5 sm:text-xs ${
                      !dailyOp
                        ? 'border-amber-300 bg-amber-400/25 text-amber-100 shadow-lg'
                        : 'border-white/15 bg-white/5 text-indigo-200 hover:bg-white/10'
                    }`}
                  >
                    Standard Survival
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDailyOp(true);
                      playSfx('ui_tab');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition sm:px-3.5 sm:text-xs ${
                      dailyOp
                        ? 'border-cyan-300 bg-cyan-400/25 text-cyan-100 shadow-lg'
                        : 'border-white/15 bg-white/5 text-indigo-200 hover:bg-white/10'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Daily Op · {dailySpec.codename}</span>
                  </button>
                </div>

                {dailyOp ? (
                  <div className="mt-2 max-w-md rounded-xl border border-cyan-400/40 bg-cyan-950/55 px-3 py-1.5 text-[11px] sm:px-3.5 sm:py-2 sm:text-xs">
                    <div className="font-extrabold text-cyan-200">
                      {dailySpec.dateKey} UTC · {dailySpec.modifierTitle}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-cyan-100/85 sm:text-[11px]">
                      Seeded crates, squad &amp; waves identical for everyone today · {dailySpec.modifierDesc}
                    </div>
                  </div>
                ) : (
                  <p className="mt-1.5 max-w-md text-[11px] text-indigo-100/85 sm:text-xs">
                    Scavenge Wood &amp; Scrap by Day, rescue 🆘 Hero Sprites, press 1–4 to fortify, and hold the perimeter under night flashlights &amp; auto-turrets.
                  </p>
                )}

                {/* Pre-Deploy Multi-Sprite Squad & Geared Wingmen Strip */}
                <div className="mt-2.5 flex w-full max-w-lg flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#120e30]/90 px-2.5 py-2">
                  {/* Lead Hero */}
                  <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-2 py-1 text-left">
                    <SpriteAvatar sprite={activeHero} className="h-7 w-7 shrink-0" animate={false} />
                    <div className="leading-tight">
                      <div className="text-[9px] font-extrabold uppercase text-cyan-300">Lead Hero</div>
                      <div className="max-w-[82px] truncate text-[11px] font-extrabold text-white">{activeHero.name}</div>
                    </div>
                  </div>

                  {/* Up to 2 Geared Wingman Slots */}
                  {unlockedWingmanCandidates.length > 0 ? (
                    ([0, 1] as const).map((slotIdx) => {
                      const w = activeWingmen[slotIdx];
                      if (!w && slotIdx === 1 && unlockedWingmanCandidates.length < 2) return null;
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
                  className={`btn-arcade mt-3 rounded-2xl px-6 py-2.5 text-sm sm:mt-3.5 sm:px-7 sm:py-3 ${dailyOp ? 'btn-arcade-cyan' : 'btn-arcade-gold'}`}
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

        {/* Dawn Survived -> Siege Boss Air-Drop Celebration + Continue OR Extract! */}
        {phase === 'dawn_break' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0b0f1c]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/65 bg-[#171336] p-5 text-center shadow-2xl">
              {siegeLoot ? <Crown className="mx-auto h-8 w-8 text-amber-300" /> : <Sun className="mx-auto h-8 w-8 text-amber-300" />}
              <h3 className="mt-1.5 font-display text-2xl font-extrabold text-white">
                {siegeLoot ? `${siegeBossName} Repelled!` : `Night ${dayNum} Survived!`}
              </h3>
              {siegeLoot ? (
                <div className="mt-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
                    <span className="rounded-xl bg-amber-400/20 px-2.5 py-1 text-amber-200">+{siegeLoot.tokensEarned}T</span>
                    <span className="rounded-xl bg-cyan-500/20 px-2.5 py-1 text-cyan-200">+{siegeLoot.currencyEarned}⚙️ Scrap</span>
                    <span className="rounded-xl border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-amber-100">
                      🪂 +1 Air-Drop Crate
                    </span>
                  </div>
                  {siegeLoot.bossGear && (
                    <div className={`mx-auto max-w-sm rounded-2xl border-2 ${GEAR_RARITY_META[siegeLoot.bossGear.rarity].borderClass} bg-[#110d2e] p-2.5`}>
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/70 bg-rose-500/25 px-2 py-0.5 text-[10px] font-extrabold text-rose-100">
                        <Crown className="h-3 w-3 text-amber-300" /> BOSS DROP
                      </span>
                      <div className="mt-1 font-display text-base font-extrabold text-white">{siegeLoot.bossGear.name}</div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-xs text-indigo-100/85">
                  Your {squadCount}-sprite squad held the outpost! Keep rebuilding for Night 3/6 Siege Boss air-drops, or extract now.
                </p>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => actionsRef.current.startNextDay()} className="btn-arcade btn-arcade-mint rounded-xl px-4 py-2 text-xs">
                  <Sun className="h-3.5 w-3.5" />
                  <span>Day {dayNum + 1}</span>
                </button>
                <button type="button" onClick={() => actionsRef.current.extractNow()} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Extract &amp; Bank</span>
                </button>
                <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl px-4 py-2 text-xs">
                  <Gift className="h-3.5 w-3.5" />
                  <span>3D Vault ({totalBoxes})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Post-Run Summary with D1 Rank Submit + Hero & Squad Flex Card Share! */}
        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#080a16]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/55 bg-[#151234] p-5 text-center shadow-2xl">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-2xl font-extrabold text-white">Outpost Report</h3>
              </div>
              {dailyOp && (
                <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-cyan-200">
                  <Calendar className="h-3 w-3" />
                  <span>{dailySpec.codename} · {dailySpec.dateKey}</span>
                </div>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[#0d0a24] p-2.5">
                  <div className="text-[10px] font-bold text-indigo-300">Score</div>
                  <div className="font-display text-lg font-extrabold text-white">{summary.score}</div>
                </div>
                <div className="rounded-xl bg-[#0d0a24] p-2.5">
                  <div className="text-[10px] font-bold text-cyan-300">Points</div>
                  <div className="font-display text-lg font-extrabold text-cyan-200">+{summary.pointsEarned}</div>
                </div>
                <div className="rounded-xl bg-[#0d0a24] p-2.5">
                  <div className="text-[10px] font-bold text-amber-300">Tokens</div>
                  <div className="font-display text-lg font-extrabold text-amber-200">+{summary.tokensEarned}T</div>
                </div>
              </div>

              {summary.newlyUnlockedHeroes && summary.newlyUnlockedHeroes.length > 0 && (
                <div className="mt-2.5 rounded-xl border border-amber-300/65 bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-cyan-500/20 px-3 py-2 text-xs font-extrabold text-amber-100">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
                  Joined Living Sanctuary: {summary.newlyUnlockedHeroes.slice(0, 3).join(', ')}!
                </div>
              )}

              {summary.rescueBonusTokens && summary.rescueBonusTokens > 0 && (
                <div className="mt-2 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200">
                  ✨ Hero Shard Bonus: +{summary.rescueBonusTokens}T from veteran rescues!
                </div>
              )}

              {summary.rescuedNames && summary.rescuedNames.length > 0 && (
                <div className="mt-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  🆘 Rescued Squad: {summary.rescuedNames.slice(0, 4).join(', ')}
                </div>
              )}

              {summary.suppliesEarned.length > 0 && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[11px] font-bold">
                  {summary.suppliesEarned.map((s) => (
                    <span key={s.id} className="rounded-lg bg-white/10 px-2 py-0.5 text-amber-100">
                      {SUPPLY_META[s.id].icon} +{s.qty} {SUPPLY_META[s.id].label}
                    </span>
                  ))}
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
                  {dbBounties.map(({ active, def }) => def && (
                    <div key={def.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-indigo-100">
                      <span>Hunt: {def.title}</span>
                      <span className="font-extrabold text-emerald-300">{active.progress}/{def.target}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick D1 Daily / Global Leaderboard Submit */}
              <div className="mt-3 rounded-xl border border-white/12 bg-[#0d0a24] p-2">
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

              <div className="mt-3.5 flex flex-wrap justify-center gap-2">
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
