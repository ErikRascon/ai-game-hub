import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDot,
  CloudRain,
  Coins,
  Compass,
  Cookie,
  Crosshair,
  Eye,
  Film,
  Flame,
  Gamepad2,
  Gift,
  Heart,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  Menu,
  Minus,
  Moon,
  Music,
  PartyPopper,
  Plus,
  Radio,
  Rocket,
  Shirt,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Target,
  Trees,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  CARRIED_ITEM_META,
  TRAIT_META,
  getShowcaseNeighbors,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
  type SpriteSeriesId,
} from '../lib/sprites';
import {
  computeSpriteGearStats,
  drawArticulatedSpriteWithGear,
  getGearById,
} from '../lib/spriteGear';
import {
  BOUNTY_POOL,
  ECONOMY_EVENT,
  WORLD_TICKER_EVENT,
  buyMerchantDeal,
  consumeSupply,
  getDailyCheckInStatus,
  getPlayerLevel,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  readEconomy,
  recordWorldMilestone,
  type ArcadeEconomyState,
  type SupplyItemId,
} from '../lib/arcadeEconomy';
import {
  WORLD_PORTALS,
  WORLD_WIDTH,
  WORLD_ZONES,
  computeWorldLayout,
  crackSupplyPod,
  createWorldSimState,
  dropFloorToyInWorld,
  getLowNeedIcon,
  getTimeOfDayInfo,
  getWorldPortals,
  getWorldZones,
  hitWorldThreat,
  placeCampfireInWorld,
  resetActorToWander,
  speak,
  stepWorldSimulation,
  type FloorToyKind,
  type SimActor,
  type TimeOfDayPhase,
  type WeatherKind,
  type WorldBiomeId,
  type WorldLayout,
  type WorldPortalId,
  type WorldSimState,
  type ZoneId,
} from '../lib/spriteWorldEngine';
import {
  NEW_SPRITE_ARRIVAL_KEY,
  WALLET_EVENT,
  awardVibeTokens,
  canClaimFreeStarter,
  equipSprite,
  readWallet,
  spinCapsule,
  type VibeWallet,
} from '../lib/vibeTokens';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  setAmbientWeather,
  startAmbientScene,
  stopAmbientAudio,
  toggleMusicEnabled,
  toggleSfxEnabled,
  type AudioPrefs,
} from '../lib/audioEngine';
import {
  GFX_QUALITY_EVENT,
  detectWebGlSupport,
  readGfxQuality,
  saveGfxQuality,
  type GfxQuality,
} from '../lib/gfxPrefs';
import type { World3DClickRing, World3DControl } from './three/World3D';
import SpriteAvatar from './SpriteAvatar';
import SpriteWardrobeModal from './SpriteWardrobeModal';
import LootBoxModal from './LootBoxModal';
import GameTheaterModal from './GameTheaterModal';
import HuntBountyPanel from './HuntBountyPanel';
import DailyDropModal from './DailyDropModal';
import DailyOpModal from './DailyOpModal';
import OnboardingBanner, { resetOnboardingGuide } from './OnboardingBanner';

// Lazy-loaded HD-2D 3D Diorama so Three.js + R3F + Postprocessing never block initial paint!
const World3D = lazy(() => import('./three/World3D'));

interface SpriteWorldHabitatProps {
  heroMode?: boolean;
  fullViewport?: boolean;
}

const BIOMES: readonly { id: WorldBiomeId; name: string; accent: string }[] = [
  { id: 'meadow', name: 'Vibe Park', accent: '#34d399' },
  { id: 'starship', name: 'Starship Odyssey', accent: '#a855f7' },
  { id: 'arcade', name: 'Neon Park', accent: '#38bdf8' },
  { id: 'reef', name: 'Lagoon Park', accent: '#22d3ee' },
];

interface Treat { id: number; x: number; y: number; color: string; age: number; }
interface BeachBall { x: number; y: number; vx: number; vy: number; z: number; vz: number; rot: number; active: boolean; }
interface SoapBubble { id: number; x: number; y: number; vx: number; vy: number; r: number; age: number; }
interface Boombox { x: number; y: number; active: boolean; pulse: number; }
interface GiftCoin { id: number; x: number; y: number; age: number; bobPhase: number; }
interface Particle { x: number; y: number; vx: number; vy: number; color: string; life: number; maxLife: number; size: number; text?: string; confetti?: boolean; rot?: number; }

const FEED_BONUS_KEY = 'vibearcade_world_feed_day';
const COIN_BONUS_KEY = 'vibearcade_world_coin_day_v1';
const MAX_DAILY_WORLD_COINS = 10;
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

const STARTER_EGGS: ReadonlyArray<{
  seriesId: SpriteSeriesId;
  title: string;
  biome: WorldBiomeId;
  ring: string;
}> = [
  { seriesId: 'ocean', title: 'Ocean Egg', biome: 'reef', ring: 'border-cyan-400/50 hover:border-cyan-300' },
  { seriesId: 'pets', title: 'Pets Egg', biome: 'meadow', ring: 'border-amber-400/50 hover:border-amber-300' },
  { seriesId: 'snacks', title: 'Snacks Egg', biome: 'arcade', ring: 'border-pink-400/50 hover:border-pink-300' },
];

function readDailyWorldCoins(): number {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = localStorage.getItem(COIN_BONUS_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { day?: string; count?: number };
    return parsed.day === today && typeof parsed.count === 'number' ? parsed.count : 0;
  } catch { return 0; }
}

function recordDailyWorldCoin(): boolean {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const current = readDailyWorldCoins();
    if (current >= MAX_DAILY_WORLD_COINS) return false;
    localStorage.setItem(COIN_BONUS_KEY, JSON.stringify({ day: today, count: current + 1 }));
    return true;
  } catch { return true; }
}

interface InspectSnapshot {
  activity: string;
  hunger: number;
  thirst: number;
  warmth: number;
  health: number;
  coins: number;
  bagFood: number;
  bagWater: number;
  bagMedkit: number;
}

export default function SpriteWorldHabitat({ heroMode = false, fullViewport = false }: SpriteWorldHabitatProps) {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [biome, setBiome] = useState<WorldBiomeId>('meadow');
  const [showStarterModal, setShowStarterModal] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [wardrobeSpriteId, setWardrobeSpriteId] = useState<string | null>(null);
  const [lootBoxOpen, setLootBoxOpen] = useState(false);
  const [theaterGame, setTheaterGame] = useState<WorldPortalId | null>(null);
  const [theaterDailyOp, setTheaterDailyOp] = useState(false);
  const [bountiesOpen, setBountiesOpen] = useState(false);
  const [dailyDropOpen, setDailyDropOpen] = useState(false);
  const [dailyOpModalOpen, setDailyOpModalOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<0 | 1 | 2 | 3>(0);
  const [onboardingReplayTick, setOnboardingReplayTick] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toysOpen, setToysOpen] = useState(false);
  const [expeditionsOpen, setExpeditionsOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(true);
  const [cineCam, setCineCam] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>({ sfxEnabled: true, musicEnabled: true, masterVolume: 0.72 });
  const [gfxQuality, setGfxQuality] = useState<GfxQuality>('high');
  const [webglOk, setWebglOk] = useState(false);
  const [world3dReady, setWorld3dReady] = useState(false);
  const muted = !audioPrefs.sfxEnabled;

  const [selectedSprite, setSelectedSprite] = useState<ArcadeSprite | null>(null);
  const [selectedIsNeighbor, setSelectedIsNeighbor] = useState(false);
  const [inspectSnap, setInspectSnap] = useState<InspectSnapshot>({
    activity: 'Exploring Vibe Park',
    hunger: 85,
    thirst: 85,
    warmth: 90,
    health: 100,
    coins: 12,
    bagFood: 1,
    bagWater: 1,
    bagMedkit: 0,
  });
  const [followSelected, setFollowSelected] = useState(false);
  const [activeZone, setActiveZone] = useState<ZoneId>('town');
  const [weatherState, setWeatherState] = useState<WeatherKind>('clear');
  const [timePhase, setTimePhase] = useState<TimeOfDayPhase>('sunset');
  const [hoveredPortal, setHoveredPortal] = useState<WorldPortalId | null>(null);
  const [partyTimer, setPartyTimer] = useState(0);
  const [feedClaimed, setFeedClaimed] = useState(false);
  const [ballActive, setBallActive] = useState(false);
  const [laserMode, setLaserMode] = useState(false);
  const [boomboxOn, setBoomboxOn] = useState(false);
  const [liveTicker, setLiveTicker] = useState('✨ Drag to pan · Click glowing World Portals to play inside Vibe Park!');
  const [tickerCollapsed, setTickerCollapsed] = useState(false);
  const [merchantOpen, setMerchantOpen] = useState(false);
  const [merchantMsg, setMerchantMsg] = useState('');
  const [navigatingAway, setNavigatingAway] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const actorsRef = useRef<SimActor[]>([]);
  const simRef = useRef<WorldSimState>(createWorldSimState());
  const economyRef = useRef<ArcadeEconomyState | null>(null);
  const treatsRef = useRef<Treat[]>([]);
  const bubblesRef = useRef<SoapBubble[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const coinsRef = useRef<GiftCoin[]>([]);
  const ballRef = useRef<BeachBall>({ x: 1400, y: 310, vx: 0, vy: 0, z: 0, vz: 0, rot: 0, active: false });
  const boomboxRef = useRef<Boombox>({ x: 1400, y: 360, active: false, pulse: 0 });
  const laserPosRef = useRef<{ x: number; y: number; visible: boolean }>({ x: 1400, y: 300, visible: false });
  const laserModeRef = useRef<boolean>(false);

  const cameraXRef = useRef<number>(920);
  const targetCameraXRef = useRef<number>(920);
  const zoomRef = useRef<number>(1);
  const targetZoomRef = useRef<number>(1);
  const cineCamRef = useRef<boolean>(false);
  const cineTimerRef = useRef<number>(0);
  const clickRingRef = useRef<World3DClickRing | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const hoveredPortalRef = useRef<WorldPortalId | null>(null);
  const panRef = useRef<{ active: boolean; startClientX: number; startCamX: number; moved: boolean }>({
    active: false,
    startClientX: 0,
    startCamX: 920,
    moved: false,
  });
  const dragRef = useRef<{ actorId: string | null; startX: number; startY: number; curX: number; curY: number; moved: boolean }>({
    actorId: null,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
    moved: false,
  });

  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const biomeRef = useRef<WorldBiomeId>(biome);
  const partyRef = useRef<number>(0);
  const mutedRef = useRef<boolean>(muted);
  const feedClaimedRef = useRef<boolean>(feedClaimed);
  const selectedIdRef = useRef<string | null>(null);
  const followRef = useRef<boolean>(false);
  const pendingWelcomeIdRef = useRef<string | null>(null);
  const coinSpawnTimerRef = useRef<number>(13.0);

  // HD-2D 3D Diorama shared refs (strictly client-only; 0 Three.js bundled in entry!)
  const backdropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const floorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const floorDirtyRef = useRef<boolean>(true);
  const floorSyncTickRef = useRef<number>(0);
  const lastFloorSigRef = useRef<string>('');
  const viewSizeRef = useRef<{ w: number; h: number }>({ w: 1200, h: 680 });
  const layoutRef = useRef<WorldLayout>(computeWorldLayout(680, 'meadow'));
  const elapsedRef = useRef<number>(0);
  const world3dActiveRef = useRef<boolean>(false);

  // Suspend World3D whenever LootBoxModal, Theater, or route navigation opens -> strictly <= 1 active WebGL context!
  const mount3D = hydrated && webglOk && !lootBoxOpen && !theaterGame && !navigatingAway;
  const world3dActive = mount3D && world3dReady;
  world3dActiveRef.current = world3dActive;

  useEffect(() => {
    if (!mount3D) setWorld3dReady(false);
  }, [mount3D]);

  const handleWorld3dReady = useCallback(() => {
    setWorld3dReady(true);
  }, []);

  const world3dCtl = useMemo<World3DControl | null>(() => {
    if (typeof document === 'undefined') return null;
    if (!backdropCanvasRef.current) {
      // Fixed 1024x512 backing canvas so WebGL CanvasTexture NEVER breaks on viewport resize!
      const bc = document.createElement('canvas');
      bc.width = 1024;
      bc.height = 512;
      backdropCanvasRef.current = bc;
    }
    if (!floorCanvasRef.current) {
      const fc = document.createElement('canvas');
      fc.width = 2048;
      fc.height = 256;
      floorCanvasRef.current = fc;
    }
    return {
      backdrop: backdropCanvasRef.current,
      floorCanvas: floorCanvasRef.current,
      isFloorDirty: () => floorDirtyRef.current,
      clearFloorDirty: () => { floorDirtyRef.current = false; },
      getView: () => ({ w: viewSizeRef.current.w, h: viewSizeRef.current.h, camX: cameraXRef.current, zoom: zoomRef.current }),
      getLayout: () => layoutRef.current,
      getSim: () => simRef.current,
      getActors: () => actorsRef.current,
      getImg: (id) => imgCacheRef.current.get(id),
      getLoadout: (id) => (economyRef.current ? getSpriteLoadout(id, economyRef.current) : undefined),
      getFlags: () => ({
        elapsed: elapsedRef.current,
        dancing: partyRef.current > 0 || boomboxRef.current.active,
        dragId: dragRef.current.moved ? dragRef.current.actorId : null,
        selectedId: selectedIdRef.current,
        hoveredPortal: hoveredPortalRef.current,
        clickRing: clickRingRef.current,
      }),
    };
  }, []);

  biomeRef.current = biome;
  mutedRef.current = muted;
  feedClaimedRef.current = feedClaimed;
  laserModeRef.current = laserMode;
  selectedIdRef.current = selectedSprite?.id ?? null;
  followRef.current = followSelected;
  cineCamRef.current = cineCam;
  economyRef.current = economy;
  hoveredPortalRef.current = hoveredPortal;

  useEffect(() => {
    setHydrated(true);
    setWebglOk(detectWebGlSupport());
    setGfxQuality(readGfxQuality());
    setAudioPrefs(readAudioPrefs());
    startAmbientScene('park');
    if (window.innerWidth < 640) setMinimapOpen(false);
    const initialWallet = readWallet();
    const initialEcon = readEconomy();
    setWallet(initialWallet);
    setEconomy(initialEcon);
    economyRef.current = initialEcon;
    if (!heroMode && canClaimFreeStarter(initialWallet)) setShowStarterModal(true);

    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      setFeedClaimed(localStorage.getItem(FEED_BONUS_KEY) === todayKey);
      const arrival = localStorage.getItem(NEW_SPRITE_ARRIVAL_KEY);
      if (arrival && initialWallet.unlocked[arrival]) {
        pendingWelcomeIdRef.current = arrival;
        localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY);
      }
    } catch {}

    const syncAll = () => {
      const nextW = readWallet();
      const nextE = readEconomy();
      setWallet(nextW);
      setEconomy(nextE);
      economyRef.current = nextE;
      try {
        const arrival = localStorage.getItem(NEW_SPRITE_ARRIVAL_KEY);
        if (arrival && nextW.unlocked[arrival]) {
          pendingWelcomeIdRef.current = arrival;
          localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY);
        }
      } catch {}
    };
    const syncAudio = () => setAudioPrefs(readAudioPrefs());
    const syncGfx = () => setGfxQuality(readGfxQuality());
    const onWorldTicker = (e: Event) => {
      const msg = (e as CustomEvent<{ message?: string }>).detail?.message;
      if (msg) setLiveTicker(msg);
    };

    const onBeforeNav = () => setNavigatingAway(true);
    document.addEventListener('astro:before-preparation', onBeforeNav);
    window.addEventListener(WALLET_EVENT, syncAll);
    window.addEventListener(ECONOMY_EVENT, syncAll);
    window.addEventListener(AUDIO_EVENT, syncAudio);
    window.addEventListener(GFX_QUALITY_EVENT, syncGfx);
    window.addEventListener('storage', syncAll);
    window.addEventListener(WORLD_TICKER_EVENT, onWorldTicker);
    return () => {
      document.removeEventListener('astro:before-preparation', onBeforeNav);
      window.removeEventListener(WALLET_EVENT, syncAll);
      window.removeEventListener(ECONOMY_EVENT, syncAll);
      window.removeEventListener(AUDIO_EVENT, syncAudio);
      window.removeEventListener(GFX_QUALITY_EVENT, syncGfx);
      window.removeEventListener('storage', syncAll);
      window.removeEventListener(WORLD_TICKER_EVENT, onWorldTicker);
    };
  }, [heroMode]);

  useEffect(() => {
    if (!hydrated || theaterGame) return;
    startAmbientScene(biome === 'starship' ? 'starship' : 'park');
  }, [biome, hydrated, theaterGame]);

  useEffect(() => {
    if (!hydrated) return;
    setAmbientWeather(weatherState === 'rain' || weatherState === 'blizzard');
  }, [weatherState, hydrated]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWeatherState((prev) => (prev === simRef.current.weather ? prev : simRef.current.weather));
      const tod = getTimeOfDayInfo(simRef.current.timeOfDay).phase;
      setTimePhase((prev) => (prev === tod ? prev : tod));
      const viewW = canvasRef.current?.clientWidth || 1040;
      const centerX = cameraXRef.current + viewW * 0.5;
      const z = WORLD_ZONES.find((zn) => centerX >= zn.xStart && centerX <= zn.xEnd) ?? WORLD_ZONES[2];
      setActiveZone((prev) => (prev === z.id ? prev : z.id));

      if (selectedIdRef.current) {
        const found = actorsRef.current.find((a) => a.sprite.id === selectedIdRef.current);
        if (found) {
          setInspectSnap({
            activity: found.activityText,
            hunger: Math.round(found.vitals.hunger),
            thirst: Math.round(found.vitals.thirst),
            warmth: Math.round(found.vitals.warmth),
            health: Math.round(found.vitals.health),
            coins: found.coins,
            bagFood: found.bag.food,
            bagWater: found.bag.water,
            bagMedkit: found.bag.medkit,
          });
        }
      }
    }, 380);
    return () => window.clearInterval(timer);
  }, []);

  const roster = useMemo<Array<{ sprite: ArcadeSprite; isNeighbor: boolean }>>(() => {
    if (!hydrated || !wallet) return [];
    const ownedIds = Object.keys(wallet.unlocked);
    const list: Array<{ sprite: ArcadeSprite; isNeighbor: boolean }> = [];
    const seen = new Set<string>();
    for (const id of ownedIds) {
      const sp = getSpriteById(id);
      if (sp && !seen.has(sp.id)) { seen.add(sp.id); list.push({ sprite: sp, isNeighbor: false }); }
    }
    if (list.length < 16) {
      for (const n of getShowcaseNeighbors(seen, 16 - list.length)) {
        list.push({ sprite: n, isNeighbor: true });
      }
    }
    return list.slice(0, 60);
  }, [wallet, hydrated]);

  const equippedSprite = useMemo(() => {
    if (!hydrated || !wallet) return ARCADE_SPRITES[0];
    return getSpriteById(wallet.equippedSpriteId) ?? getSpriteById(Object.keys(wallet.unlocked)[0]) ?? ARCADE_SPRITES[0];
  }, [wallet, hydrated]);

  const isFreeStarterEligible = hydrated && canClaimFreeStarter(wallet);
  const dailyStatus = useMemo(
    () => (hydrated ? getDailyCheckInStatus(economy) : null),
    [economy, hydrated]
  );

  const MIN_ZOOM = 0.88;
  const MAX_ZOOM = 1.8;

  function clampCamX(camX: number, w: number, z: number): number {
    const halfSpan = (w * 0.5) / Math.max(0.5, z);
    const minCenter = Math.min(WORLD_WIDTH * 0.5, halfSpan);
    const maxCenter = Math.max(WORLD_WIDTH * 0.5, WORLD_WIDTH - halfSpan);
    return Math.max(minCenter - w * 0.5, Math.min(maxCenter - w * 0.5, camX));
  }

  function screenToWorld(screenX: number, screenY: number, w: number, h: number): { worldX: number; worldY: number } {
    const z = zoomRef.current || 1;
    const pivotX = w * 0.5;
    const pivotY = h * 0.72;
    return {
      worldX: (screenX - pivotX) / z + pivotX + cameraXRef.current,
      worldY: (screenY - pivotY) / z + pivotY,
    };
  }

  function setZoomTarget(nextZoom: number) {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
    targetZoomRef.current = clamped;
    setZoomDisplay(Math.round(clamped * 100));
    const viewW = canvasRef.current?.clientWidth || viewSizeRef.current.w || 1040;
    targetCameraXRef.current = clampCamX(targetCameraXRef.current, viewW, clamped);
  }

  function triggerClickRing(x: number, z: number, color: string, focusCam = true) {
    clickRingRef.current = { x, z, color, born: elapsedRef.current };
    if (focusCam) {
      const viewW = canvasRef.current?.clientWidth || viewSizeRef.current.w || 1040;
      targetCameraXRef.current = clampCamX(x - viewW * 0.5, viewW, targetZoomRef.current);
    }
  }

  function toggleCineCam() {
    setCineCam((prev) => {
      const next = !prev;
      cineCamRef.current = next;
      if (next) {
        setFollowSelected(false);
        cineTimerRef.current = 0.1;
        setLiveTicker('🎬 Cine Cam ON — gliding between live Sanctuary events!');
      } else {
        setLiveTicker('🎬 Cine Cam OFF — manual camera control active.');
      }
      playSfx('ui_tab');
      return next;
    });
  }
  const totalUnopenedBoxes = getTotalUnopenedBoxes(economy);
  const hasClaimableBounty = Boolean(
    economy?.activeBounties.some((b) => {
      const def = BOUNTY_POOL.find((d) => d.id === b.defId);
      return def && !b.claimed && b.progress >= def.target;
    })
  );
  const playerLevel = getPlayerLevel(economy?.points ?? 0);

  function playChirp(_pitchIndex?: number, type: OscillatorType = 'sine') {
    if (mutedRef.current || typeof window === 'undefined') return;
    playSfx(type === 'triangle' ? 'ui_equip' : 'chirp', 0.85);
  }

  function spawnBurst(x: number, y: number, color: string, symbol?: string, confetti = false) {
    const count = confetti ? 26 : 10;
    const palette = ['#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#a855f7', color];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = (confetti ? 75 : 36) + Math.random() * (confetti ? 130 : 76);
      particlesRef.current.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (confetti ? 88 : 28),
        color: confetti ? palette[i % palette.length] : i % 2 === 0 ? color : '#fde047',
        life: 0,
        maxLife: (confetti ? 1.15 : 0.55) + Math.random() * 0.4,
        size: confetti ? 5 + Math.random() * 3.5 : 3 + Math.random() * 2.8,
        confetti,
        rot: Math.random() * Math.PI * 2,
      });
    }
    if (symbol) {
      particlesRef.current.push({ x, y: y - 24, vx: 0, vy: -42, color, life: 0, maxLife: 1.15, size: 13, text: symbol });
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const height = canvas ? canvas.clientHeight || 680 : 680;
    const spawnLayout = computeWorldLayout(height, biomeRef.current);
    const activeZones = getWorldZones(biomeRef.current);

    for (const item of roster) {
      if (!imgCacheRef.current.has(item.sprite.id)) {
        const img = new Image();
        img.src = getSpriteSvgDataUri(item.sprite);
        imgCacheRef.current.set(item.sprite.id, img);
      }
    }

    const existing = new Map(actorsRef.current.map((a) => [a.sprite.id, a]));
    const nextActors: SimActor[] = roster.map(({ sprite: sp, isNeighbor }, idx) => {
      const prev = existing.get(sp.id);
      if (prev) {
        prev.isNeighbor = isNeighbor;
        if (prev.state !== 'climb_up' && prev.state !== 'tree_perch' && prev.state !== 'climb_down') {
          prev.y = Math.max(spawnLayout.minY, Math.min(spawnLayout.maxY, prev.y));
        }
        return prev;
      }
      const zone = activeZones[idx % activeZones.length];
      const x = zone.xStart + 90 + Math.random() * (zone.xEnd - zone.xStart - 180);
      const y = spawnLayout.minY + Math.random() * (spawnLayout.maxY - spawnLayout.minY);
      const speed = 24 + Math.random() * 24;
      const angle = Math.random() * Math.PI * 2;
      return {
        sprite: sp,
        isNeighbor,
        x: Math.max(60, Math.min(WORLD_WIDTH - 60, x)),
        y: Math.max(spawnLayout.minY, Math.min(spawnLayout.maxY, y)),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.45,
        facing: Math.cos(angle) >= 0 ? 1 : -1,
        phase: Math.random() * Math.PI * 2,
        walkPhase: Math.random() * Math.PI * 2,
        blinkTimer: 1.4 + Math.random() * 3.4,
        blinkDuration: 0,
        talkTimer: 0,
        faceMood: 'normal',
        hopHeight: 0,
        hopVel: 0,
        state: 'wander',
        stateTimer: 0.7 + (idx % 6) * 0.35,
        maxStateTimer: 2.8,
        cooldowns: {},
        activityText: `Exploring ${zone.label}`,
        thoughtIcon: '',
        thoughtTimer: 0,
        emote: '',
        emoteTimer: 0,
        pendingReply: null,
        pendingReplyDelay: 0,
        welcomeTimer: 0,
        size: sp.rarity === 'mythic' ? 68 : sp.rarity === 'legendary' ? 64 : 60,
        vitals: { hunger: 70 + Math.random() * 26, thirst: 70 + Math.random() * 26, warmth: 78 + Math.random() * 20, health: 100 },
        coins: 10 + Math.floor(Math.random() * 14),
        bag: { food: 1 + (idx % 2), water: 1 + ((idx + 1) % 2), medkit: idx % 3 === 0 ? 1 : 0, firewood: idx % 4 === 0 ? 1 : 0, hasUmbrella: idx % 2 === 0, hasPickaxe: true },
        dazedTimer: 0,
        mineTickTimer: 0,
        attackTimer: 0,
        eventId: null, team: null, treeId: null, perchId: null, wallId: null,
        targetX: x, targetY: y, targetActorId: null, helpKind: null,
        hopSquareIdx: 0, hopStepTimer: 0, skateDir: 1, skateOllieDone: false,
        juggleCount: 0, juggleBallY: 0, juggleBallVy: 0, smokePuffTimer: 0,
        spectateTargetId: null, spectateCheerTimer: 0,
      };
    });

    actorsRef.current = nextActors;

    const arrivalId = pendingWelcomeIdRef.current;
    if (arrivalId) {
      const newcomer = nextActors.find((a) => a.sprite.id === arrivalId);
      if (newcomer) {
        pendingWelcomeIdRef.current = null;
        const viewW = canvas?.clientWidth || 1040;
        newcomer.x = cameraXRef.current + viewW * 0.5;
        newcomer.y = spawnLayout.minY + (spawnLayout.maxY - spawnLayout.minY) * 0.45;
        newcomer.hopVel = 240;
        newcomer.welcomeTimer = 8.0;
        speak(newcomer, 'Hey everyone!!', 3.4, 'happy');
        setSelectedSprite(newcomer.sprite);
        setSelectedIsNeighbor(false);
        setLiveTicker(`✨ Welcome ${newcomer.sprite.name} to Sprite World!`);
        spawnBurst(newcomer.x, newcomer.y - 36, newcomer.sprite.color, 'WELCOME!', true);
      }
    }
  }, [roster]);

  function jumpToZone(zone: ZoneId) {
    const z = getWorldZones(biomeRef.current).find((item) => item.id === zone);
    if (!z) return;
    setFollowSelected(false);
    setCineCam(false);
    const viewW = canvasRef.current?.clientWidth || 1040;
    targetCameraXRef.current = clampCamX(z.focusX - viewW * 0.5, viewW, targetZoomRef.current);
    setActiveZone(zone);
  }

  function switchWorldMap(targetBiome: WorldBiomeId) {
    if (biome === targetBiome) return;
    setBiome(targetBiome);
    biomeRef.current = targetBiome;
    playChirp(targetBiome === 'starship' ? 5 : 3, 'triangle');
    setLiveTicker(
      targetBiome === 'starship'
        ? '🚀 Warped to Starship Odyssey — Observation Deck, Asteroid Bay & Holodeck online!'
        : '🌳 Landed in Vibe Park — Deep Woods, Crystal Quarry & Turf Stadium ready!'
    );
  }

  function hitTestPortal(worldX: number, py: number, canvasH: number): WorldPortalId | null {
    const portals = getWorldPortals(biomeRef.current);
    for (const p of portals) {
      const px = p.x;
      const portY = p.ny * canvasH;
      if (Math.abs(worldX - px) <= 60 && Math.abs(py - (portY - 36)) <= 60) {
        return p.id;
      }
    }
    return null;
  }

  function handlePlaceCampfire() {
    const res = consumeSupply('campfire_kit');
    setEconomy(res.economy);
    if (!res.ok) {
      setLiveTicker('🔥 Out of Campfire Kits — grab more in the 3D Vault (/vault)!');
      return;
    }
    const viewW = canvasRef.current?.clientWidth || 1040;
    const viewH = canvasRef.current?.clientHeight || 680;
    const layout = computeWorldLayout(viewH, biomeRef.current);
    placeCampfireInWorld(
      simRef.current,
      cameraXRef.current + viewW * 0.5,
      layout.minY + (layout.maxY - layout.minY) * 0.48,
      true,
      {
        onTicker: (m) => setLiveTicker(m),
        onBurst: spawnBurst,
        onChirp: playChirp,
      }
    );
  }

  function handleGiftSupply(supplyId: SupplyItemId) {
    if (!selectedSprite) return;
    const target = actorsRef.current.find((a) => a.sprite.id === selectedSprite.id);
    if (!target) return;
    const res = consumeSupply(supplyId);
    setEconomy(res.economy);
    if (!res.ok) { setLiveTicker('Out of that supply — open a Crate or play Deadblock Outpost!'); return; }
    if (supplyId === 'snack_ration') {
      target.vitals.hunger = Math.min(100, target.vitals.hunger + 48);
      target.vitals.health = Math.min(100, target.vitals.health + 12);
      speak(target, 'Yum!! Thanks! 🍖', 2.2, 'happy');
      spawnBurst(target.x, target.y - 26, '#fbbf24', '+FOOD', true);
    } else if (supplyId === 'water_canteen') {
      target.vitals.thirst = Math.min(100, target.vitals.thirst + 55);
      speak(target, 'Refreshing! 💧', 2.2, 'happy');
      spawnBurst(target.x, target.y - 26, '#38bdf8', '+WATER', true);
    } else if (supplyId === 'medkit') {
      target.vitals.health = Math.min(100, target.vitals.health + 65);
      if (target.state === 'dazed') {
        target.dazedTimer = 0;
        resetActorToWander(target, computeWorldLayout(canvasRef.current?.clientHeight || 600, biomeRef.current));
      }
      speak(target, 'Feeling 100%! 🩹', 2.2, 'happy');
      spawnBurst(target.x, target.y - 26, '#34d399', '+HEALED!', true);
    }
    playChirp(5, 'triangle');
  }

  function handleHatchStarter(seriesId: SpriteSeriesId, homeBiome: WorldBiomeId) {
    const result = spinCapsule(seriesId, { freeStarter: true });
    if (!result.ok || !result.sprite) return;
    pendingWelcomeIdRef.current = result.sprite.id;
    try { localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY); } catch {}
    setShowStarterModal(false);
    setBiome(homeBiome);
    setWallet(result.wallet);
    setSelectedSprite(result.sprite);
    setSelectedIsNeighbor(false);
  }

  function dropTreatAt(worldX: number, y: number) {
    const h = canvasRef.current?.clientHeight || 680;
    const layout = computeWorldLayout(h, biomeRef.current);
    const clampedY = Math.max(layout.minY + 8, Math.min(layout.maxY - 8, y));
    const colors = ['#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#a855f7'];
    treatsRef.current.push({ id: Date.now() + Math.random(), x: worldX, y: clampedY, color: colors[Math.floor(Math.random() * colors.length)], age: 0 });
    if (treatsRef.current.length > 18) treatsRef.current.shift();
    spawnBurst(worldX, clampedY, '#fbbf24');
    playChirp(2);
    if (!feedClaimedRef.current && actorsRef.current.length > 0) {
      setWallet(awardVibeTokens(15));
      setFeedClaimed(true);
      feedClaimedRef.current = true;
      try { localStorage.setItem(FEED_BONUS_KEY, new Date().toISOString().slice(0, 10)); } catch {}
      setLiveTicker('🍪 +15 Vibe Tokens · Treats dropped!');
    }
  }

  function handleDropTreatsButton() {
    const w = canvasRef.current?.clientWidth || 960;
    const h = canvasRef.current?.clientHeight || 680;
    const layout = computeWorldLayout(h, biomeRef.current);
    for (let i = 0; i < 4; i++) {
      dropTreatAt(
        cameraXRef.current + 120 + Math.random() * Math.max(120, w - 240),
        layout.minY + 12 + Math.random() * Math.max(20, layout.maxY - layout.minY - 24)
      );
    }
  }

  function handleTossBeachBall() {
    const w = canvasRef.current?.clientWidth || 960;
    const h = canvasRef.current?.clientHeight || 680;
    const layout = computeWorldLayout(h, biomeRef.current);
    ballRef.current = { x: cameraXRef.current + w * 0.5, y: layout.minY + (layout.maxY - layout.minY) * 0.5, vx: (Math.random() > 0.5 ? 1 : -1) * 200, vy: (Math.random() - 0.5) * 90, z: 95, vz: 120, rot: 0, active: true };
    setBallActive(true); playChirp(4, 'triangle'); setLiveTicker('🏖️ Beach ball in play!');
  }

  function handleToggleLaser() {
    setLaserMode((prev) => {
      const next = !prev;
      if (!next) laserPosRef.current.visible = false;
      setLiveTicker(next ? '🔴 Laser pointer on!' : 'Laser pointer off');
      return next;
    });
  }

  function handleToggleBoombox() {
    const w = canvasRef.current?.clientWidth || 960;
    const h = canvasRef.current?.clientHeight || 600;
    setBoomboxOn((prev) => {
      const next = !prev;
      boomboxRef.current = { x: cameraXRef.current + w * 0.5, y: h * 0.72, active: next, pulse: 0 };
      if (next) { playChirp(4, 'triangle'); setLiveTicker('📻 Boombox dropped — jam time!'); }
      return next;
    });
  }

  function handleBlowBubbles() {
    const w = canvasRef.current?.clientWidth || 960;
    const h = canvasRef.current?.clientHeight || 600;
    for (let i = 0; i < 9; i++) {
      bubblesRef.current.push({ id: Date.now() + Math.random() + i, x: cameraXRef.current + 80 + Math.random() * (w - 160), y: h * 0.45 + Math.random() * (h * 0.36), vx: (Math.random() - 0.5) * 48, vy: -24 - Math.random() * 28, r: 13 + Math.random() * 9, age: 0 });
    }
    playChirp(5, 'sine');
  }

  function handleWhistleGather() {
    const w = canvasRef.current?.clientWidth || 960;
    const h = canvasRef.current?.clientHeight || 600;
    const layout = computeWorldLayout(h, biomeRef.current);
    const center = cameraXRef.current + w * 0.5;
    simRef.current.events = [];
    playChirp(5, 'sine', 0.16);
    for (const a of actorsRef.current) {
      resetActorToWander(a, layout, 'Running to roll call!');
      const dx = center + (Math.random() - 0.5) * 220 - a.x, dy = h * 0.62 + (Math.random() - 0.5) * 80 - a.y, d = Math.hypot(dx, dy) || 1;
      a.vx = (dx / d) * 185; a.vy = (dy / d) * 155; a.hopVel = 155; speak(a, 'Coming!!', 1.8, 'happy');
    }
    setLiveTicker('📣 Called sprites to your view!');
  }

  function handleDanceParty() {
    partyRef.current = 6.5; setPartyTimer(6.5); setLiveTicker('🎉 Dance Party across the whole world!');
    playChirp(0); window.setTimeout(() => playChirp(4), 140);
    for (const a of actorsRef.current) { a.hopVel = 165; speak(a, 'Groove time!', 2.2, 'happy'); }
  }

  function handleDropFloorToy(kind: FloorToyKind) {
    const viewW = canvasRef.current?.clientWidth || 1040;
    const viewH = canvasRef.current?.clientHeight || 680;
    const layout = computeWorldLayout(viewH, biomeRef.current);
    const dropX = cameraXRef.current + viewW * 0.5 + (Math.random() - 0.5) * 80;
    const dropY = layout.minY + (layout.maxY - layout.minY) * 0.55;
    dropFloorToyInWorld(simRef.current, layout, kind, dropX, dropY, {
      onTicker: (m) => setLiveTicker(m),
      onBurst: spawnBurst,
      onChirp: playChirp,
    });
    triggerClickRing(dropX, dropY, kind === 'supply_flare' ? '#f43f5e' : kind === 'bounce_pad' ? '#34d399' : '#22d3ee', false);
    playSfx(kind === 'bounce_pad' ? 'bounce' : kind === 'supply_flare' ? 'portal' : 'build');
    setToysOpen(false);
  }

  function handleClaimMerchantDeal(kind: 'gear' | 'shards' | 'supplies') {
    const merch = simRef.current.merchant;
    const res = buyMerchantDeal(kind, kind === 'gear' ? merch?.dealGearId : undefined);
    setWallet(res.wallet);
    setEconomy(res.economy);
    economyRef.current = res.economy;
    if (res.ok) {
      if (kind === 'gear' && merch) merch.dealClaimed = true;
      setMerchantMsg(res.summary || 'Deal claimed!');
      setLiveTicker(`🛒 ${res.summary || 'Scrap Merchant deal claimed!'}`);
      playSfx('daily_claim');
    } else {
      setMerchantMsg(res.reason || 'Need more Tokens');
      playSfx('hit');
    }
    window.setTimeout(() => setMerchantMsg(''), 2500);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger touch pinch-to-zoom!
    if (activePointersRef.current.size === 2) {
      panRef.current.active = false;
      dragRef.current.actorId = null;
      setCineCam(false);
      setFollowSelected(false);
      const pts = Array.from(activePointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const { worldX, worldY: py } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);

    setMenuOpen(false);
    setToysOpen(false);
    setExpeditionsOpen(false);

    if (laserModeRef.current) {
      laserPosRef.current = { x: worldX, y: py, visible: true };
      return;
    }

    // 1. Click Interactive 3D Landmark -> Outpost Drop Gate / 3D Vault Beacon / Daily Op Holoboard!
    const portalHit = hitTestPortal(worldX, py, rect.height);
    if (portalHit) {
      const portalObj = getWorldPortals(biomeRef.current).find((p) => p.id === portalHit);
      if (portalObj) {
        triggerClickRing(portalObj.x, portalObj.ny * rect.height, portalObj.accent, true);
      }
      if (portalHit === 'vault-beacon') {
        playSfx('ui_equip');
        setLootBoxOpen(true);
      } else if (portalHit === 'daily-holoboard') {
        playSfx('select_ring');
        setDailyOpModalOpen(true);
      } else {
        playSfx('portal');
        setTheaterDailyOp(false);
        setTheaterGame('deadblock-outpost');
      }
      return;
    }

    // 2A. Click Parachuting / Landed Orbital Supply Pod -> Crack open for Key Shards + Tokens!
    const crackedPod = crackSupplyPod(simRef.current, worldX, py, {
      onTicker: (m) => setLiveTicker(m),
      onBurst: spawnBurst,
      onChirp: playChirp,
      onMilestone: (kind) => {
        const res = recordWorldMilestone(kind);
        setEconomy(res.economy);
        economyRef.current = res.economy;
        setWallet(readWallet());
      },
    });
    if (crackedPod) {
      triggerClickRing(crackedPod.x, crackedPod.y, '#22d3ee', true);
      playSfx('pod_crack');
      return;
    }

    // 2B. Click Wandering Scrap Merchant Cart -> Open Discount Deal Popover!
    if (simRef.current.merchant) {
      const m = simRef.current.merchant;
      if (Math.abs(worldX - m.x) <= 58 && Math.abs(py - (m.y - 26)) <= 54) {
        triggerClickRing(m.x, m.y, '#fbbf24', true);
        playSfx('select_ring');
        setMerchantOpen(true);
        return;
      }
    }

    // 2C. Click Wild Animal or UFO/Alien Scout directly to repel!
    if (
      hitWorldThreat(simRef.current, worldX, py, 2, {
        onTicker: (m) => setLiveTicker(m),
        onBurst: spawnBurst,
        onChirp: playChirp,
        onMilestone: (kind) => {
          const res = recordWorldMilestone(kind);
          setEconomy(res.economy);
          if (res.grantedBox) setLiveTicker('🎁 World Event dropped a Gear Loot Box!');
        },
      })
    ) {
      triggerClickRing(worldX, Math.max(layoutRef.current.minY, Math.min(layoutRef.current.maxY, py)), '#f43f5e', false);
      return;
    }

    // 3. Pop Bubbles & Collect Gift Coins
    for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
      const b = bubblesRef.current[i];
      if (Math.hypot(worldX - b.x, py - b.y) <= b.r + 12) { bubblesRef.current.splice(i, 1); spawnBurst(b.x, b.y, '#67e8f9', 'POP!'); playChirp(5, 'sine', 0.08); return; }
    }
    for (let i = coinsRef.current.length - 1; i >= 0; i--) {
      const c = coinsRef.current[i];
      if (Math.hypot(worldX - c.x, py - c.y) <= 24) {
        coinsRef.current.splice(i, 1);
        if (recordDailyWorldCoin()) { setWallet(awardVibeTokens(5)); spawnBurst(c.x, c.y, '#fbbf24', '+5T!', true); setLiveTicker('🪙 +5 Vibe Tokens collected!'); }
        else spawnBurst(c.x, c.y, '#fbbf24', '★');
        playChirp(5, 'triangle', 0.14);
        return;
      }
    }

    // 4. Click Campfire / Plasma Hearth -> Stoke flames + 3D pulse ring + smooth focus!
    for (const cf of simRef.current.campfires) {
      if (Math.hypot(worldX - cf.x, py - cf.y) <= 44) {
        cf.life = Math.max(cf.life, 42);
        setCineCam(false);
        triggerClickRing(cf.x, cf.y, biomeRef.current === 'starship' ? '#38bdf8' : '#fb923c', true);
        spawnBurst(cf.x, cf.y - 18, biomeRef.current === 'starship' ? '#38bdf8' : '#fb923c', '🔥 STOKED!');
        playSfx('campfire');
        setLiveTicker(
          biomeRef.current === 'starship'
            ? '⚡ Boosted the Plasma Hearth — thermal aura refreshed!'
            : '🔥 Stoked the Sanctuary campfire — extra warmth radiating!'
        );
        return;
      }
    }

    // 5. Hit-test Sprites (inspect / drag)
    const sorted = [...actorsRef.current].sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      if (Math.hypot(worldX - actor.x, py - (actor.y - actor.hopHeight - actor.size * 0.36)) <= actor.size * 0.58) {
        canvas.setPointerCapture?.(e.pointerId);
        dragRef.current = { actorId: actor.sprite.id, startX: worldX, startY: py, curX: worldX, curY: py, moved: false };
        return;
      }
    }

    // 6. Start Click-and-Drag Camera Pan
    canvas.setPointerCapture?.(e.pointerId);
    panRef.current = { active: true, startClientX: e.clientX, startCamX: cameraXRef.current, moved: false };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch zoom gesture
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDistRef.current && pinchDistRef.current > 10 && dist > 10) {
        const ratio = dist / pinchDistRef.current;
        setZoomTarget(targetZoomRef.current * ratio);
      }
      pinchDistRef.current = dist;
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const { worldX, worldY: py } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);

    if (laserModeRef.current) {
      laserPosRef.current = { x: worldX, y: py, visible: true };
      return;
    }

    if (panRef.current.active) {
      const delta = (panRef.current.startClientX - e.clientX) / Math.max(0.5, zoomRef.current);
      if (Math.abs(delta) > 5) {
        panRef.current.moved = true;
        setFollowSelected(false);
        setCineCam(false);
        const nextCam = clampCamX(panRef.current.startCamX + delta, canvas.clientWidth, zoomRef.current);
        cameraXRef.current = nextCam;
        targetCameraXRef.current = nextCam;
      }
      return;
    }

    const drag = dragRef.current;
    if (drag.actorId) {
      drag.curX = worldX; drag.curY = py;
      if (!drag.moved && Math.hypot(worldX - drag.startX, py - drag.startY) > 7) {
        drag.moved = true;
        const actor = actorsRef.current.find((a) => a.sprite.id === drag.actorId);
        if (actor) { actor.eventId = null; actor.perchId = null; actor.treeId = null; actor.team = null; actor.activityText = 'Being carried!'; speak(actor, 'Whoa!', 1.4, 'surprised'); }
      }
      return;
    }

    // Hover portal glow detection
    const pHit = hitTestPortal(worldX, py, rect.height);
    if (pHit !== hoveredPortalRef.current) setHoveredPortal(pHit);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }
    const canvas = canvasRef.current;
    if (canvas) { try { canvas.releasePointerCapture?.(e.pointerId); } catch {} }

    if (panRef.current.active) {
      const wasPan = panRef.current.moved;
      panRef.current.active = false; panRef.current.moved = false;
      if (!wasPan && canvas) {
        const rect = canvas.getBoundingClientRect();
        const { worldX, worldY } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
        dropTreatAt(worldX, Math.max(rect.height * 0.38, Math.min(rect.height - 28, worldY)));
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag.actorId || !canvas) return;
    const actor = actorsRef.current.find((a) => a.sprite.id === drag.actorId);
    const wasMoved = drag.moved;
    const dropX = drag.curX, dropY = drag.curY;
    dragRef.current.actorId = null; dragRef.current.moved = false;
    if (!actor) return;

    const layout = computeWorldLayout(canvas.clientHeight || 600, biomeRef.current);
    if (!wasMoved) {
      if (actor.state !== 'tree_perch') actor.hopVel = Math.max(actor.hopVel, 140);
      setCineCam(false);
      triggerClickRing(actor.x, actor.y, actor.sprite.color || '#22d3ee', true);
      spawnBurst(actor.x, actor.y - actor.size * 0.45, actor.sprite.color, '♥');
      playSfx('select_ring');
      setSelectedSprite(actor.sprite);
      setSelectedIsNeighbor(actor.isNeighbor);
      setInspectSnap({
        activity: actor.activityText,
        hunger: Math.round(actor.vitals.hunger),
        thirst: Math.round(actor.vitals.thirst),
        warmth: Math.round(actor.vitals.warmth),
        health: Math.round(actor.vitals.health),
        coins: actor.coins,
        bagFood: actor.bag.food,
        bagWater: actor.bag.water,
        bagMedkit: actor.bag.medkit,
      });
      return;
    }

    setSelectedSprite(actor.sprite);
    setSelectedIsNeighbor(actor.isNeighbor);
    for (const tree of layout.trees) {
      if (Math.hypot(dropX - tree.x, dropY - (tree.trunkTopY + 12)) < tree.canopyR + 24) {
        const perch = tree.perches[0];
        actor.x = perch.x; actor.y = perch.y; actor.vx = 0; actor.vy = 0;
        actor.state = 'tree_perch'; actor.treeId = tree.id; actor.perchId = perch.id;
        actor.stateTimer = 7.5; actor.activityText = 'Perched on a tree branch';
        speak(actor, 'Best seat up here!', 1.8, 'happy');
        return;
      }
    }
    actor.x = Math.max(46, Math.min(WORLD_WIDTH - 46, dropX));
    actor.y = Math.max(layout.minY, Math.min(layout.maxY, dropY));
    actor.hopHeight = 16; actor.hopVel = 120;
    resetActorToWander(actor, layout, 'Stuck the landing!');
    speak(actor, 'Stuck the landing!', 1.8, 'happy');
  }

  function handleCanvasWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    e.preventDefault();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      setFollowSelected(false);
      setCineCam(false);
      const viewW = canvasRef.current?.clientWidth || 1040;
      const delta = (Math.abs(e.deltaX) > 0 ? e.deltaX : e.deltaY) / Math.max(0.5, zoomRef.current);
      targetCameraXRef.current = clampCamX(targetCameraXRef.current + delta, viewW, targetZoomRef.current);
      return;
    }
    // Smooth tactile mouse-wheel zoom!
    setCineCam(false);
    const factor = e.deltaY < 0 ? 1.09 : 0.91;
    setZoomTarget(targetZoomRef.current * factor);
  }

  function handleMinimapClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const mm = minimapRef.current;
    const canvas = canvasRef.current;
    if (!mm || !canvas) return;
    const rect = mm.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setFollowSelected(false);
    setCineCam(false);
    const viewW = canvas.clientWidth || 1040;
    targetCameraXRef.current = clampCamX(frac * WORLD_WIDTH - viewW * 0.5, viewW, targetZoomRef.current);
  }

  // =========================================================================
  // MAIN 60FPS PARALLAX + DAY/NIGHT LIGHTING + 4 PORTALS + LIVING WORLD LOOP
  // =========================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const baseCtx = canvas.getContext('2d');
    if (!baseCtx) return;
    let ctx: CanvasRenderingContext2D | null = baseCtx;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const skyStars = Array.from({ length: 60 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.36,
      r: 0.9 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));
    const clouds = Array.from({ length: 9 }, (_, i) => ({
      x: i * 360 + Math.random() * 140,
      y: 0.08 + (i % 3) * 0.07,
      w: 74 + (i % 3) * 28,
      spd: 7 + (i % 4) * 3,
    }));
    const weatherDrops = Array.from({ length: 70 }, () => ({
      x: Math.random() * 1500,
      y: Math.random() * 820,
      spd: 220 + Math.random() * 160,
      size: 1.5 + Math.random() * 2.2,
    }));

    function drawParallaxSkyAndHorizon(w: number, h: number, layout: WorldLayout, camX: number, t: number, sim: WorldSimState) {
      const horizonY = layout.horizonY;
      const isShip = layout.biome === 'starship';

      if (isShip) {
        // ========== STARSHIP ODYSSEY: PANORAMIC DEEP-SPACE VIEWPORTS ==========
        const spaceBg = ctx!.createLinearGradient(0, -150, 0, horizonY);
        spaceBg.addColorStop(0, '#050414');
        spaceBg.addColorStop(0.55, '#120a33');
        spaceBg.addColorStop(1, '#1c1147');
        ctx!.fillStyle = spaceBg;
        ctx!.fillRect(0, -150, w, horizonY + 158);

        // Slow-Drifting Colorful Nebulae (0.08x parallax)
        const nebX1 = (((360 - camX * 0.08 + t * 4) % (w + 420)) + (w + 420)) % (w + 420) - 210;
        const neb1 = ctx!.createRadialGradient(nebX1, horizonY * 0.36, 12, nebX1, horizonY * 0.36, 190);
        neb1.addColorStop(0, 'rgba(168, 85, 247, 0.36)');
        neb1.addColorStop(0.5, 'rgba(34, 211, 238, 0.16)');
        neb1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = neb1;
        ctx!.fillRect(0, 0, w, horizonY);

        const nebX2 = (((880 - camX * 0.11 - t * 3) % (w + 440)) + (w + 440)) % (w + 440) - 220;
        const neb2 = ctx!.createRadialGradient(nebX2, horizonY * 0.52, 10, nebX2, horizonY * 0.52, 165);
        neb2.addColorStop(0, 'rgba(236, 72, 153, 0.32)');
        neb2.addColorStop(0.55, 'rgba(99, 102, 241, 0.14)');
        neb2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = neb2;
        ctx!.fillRect(0, 0, w, horizonY);

        // Twinkling Starfield
        for (const s of skyStars) {
          const tw = 0.4 + 0.6 * Math.sin(t * 2.8 + s.phase);
          ctx!.fillStyle = `rgba(224, 242, 254, ${(0.95 * tw).toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc((((s.x * 1800 - camX * 0.06) % w) + w) % w, s.y * (horizonY * 2.4), s.r, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Giant Ringed Planet in Observation Viewport (0.14x parallax)
        const planetX = (((310 - camX * 0.14) % (w + 500)) + (w + 500)) % (w + 500) - 120;
        const planetY = horizonY * 0.44;
        const pg = ctx!.createRadialGradient(planetX - 18, planetY - 16, 8, planetX, planetY, 56);
        pg.addColorStop(0, '#67e8f9');
        pg.addColorStop(0.55, '#6366f1');
        pg.addColorStop(1, '#1e1b4b');
        ctx!.fillStyle = pg;
        ctx!.beginPath();
        ctx!.arc(planetX, planetY, 50, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(253, 224, 71, 0.62)';
        ctx!.lineWidth = 6;
        ctx!.beginPath();
        ctx!.ellipse(planetX, planetY + 3, 94, 18, -0.22, 0.15, Math.PI - 0.15);
        ctx!.stroke();

        // Passing Shooting Comet
        const cometPhase = (t * 0.22) % 1;
        if (cometPhase < 0.35) {
          const cf = cometPhase / 0.35;
          const cx = w * 0.1 + cf * w * 0.85;
          const cy = horizonY * (0.18 + cf * 0.24);
          ctx!.strokeStyle = 'rgba(103, 232, 249, 0.72)';
          ctx!.lineWidth = 2.4;
          ctx!.beginPath();
          ctx!.moveTo(cx, cy);
          ctx!.lineTo(cx - 56, cy - 16);
          ctx!.stroke();
          ctx!.fillStyle = '#ffffff';
          ctx!.beginPath();
          ctx!.arc(cx, cy, 3, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Brushed Gunmetal Spaceship Viewport Frame & Curved Ribs (0.45x parallax)
        const ribOff = -((camX * 0.45) % 280);
        ctx!.fillStyle = '#181e36';
        ctx!.fillRect(0, 0, w, 24);
        ctx!.fillStyle = '#242e4f';
        ctx!.fillRect(0, horizonY - 22, w, 26);
        ctx!.fillStyle = '#22d3ee';
        ctx!.globalAlpha = 0.55;
        ctx!.fillRect(0, horizonY - 22, w, 2.5);
        ctx!.globalAlpha = 1;
        for (let rx = ribOff - 40; rx < w + 280; rx += 280) {
          ctx!.fillStyle = '#1b223d';
          ctx!.beginPath();
          ctx!.moveTo(rx - 14, -150);
          ctx!.lineTo(rx + 14, -150);
          ctx!.lineTo(rx + 26, horizonY - 20);
          ctx!.lineTo(rx - 26, horizonY - 20);
          ctx!.closePath();
          ctx!.fill();
          ctx!.strokeStyle = 'rgba(56, 189, 248, 0.25)';
          ctx!.lineWidth = 1.5;
          ctx!.stroke();
        }
        return;
      }

      // ========== VIBE PARK: DAY -> SUNSET -> NIGHT -> DAWN SKY & PARALLAX MOUNTAINS ==========
      const tod = getTimeOfDayInfo(sim.timeOfDay);
      const sky = ctx!.createLinearGradient(0, -150, 0, horizonY + 12);
      sky.addColorStop(0, tod.skyTop);
      sky.addColorStop(0.28, tod.skyTop);
      sky.addColorStop(1, tod.skyMid);
      ctx!.fillStyle = sky;
      ctx!.fillRect(0, -150, w, horizonY + 162);

      // Twinkling Stars at Sunset / Night / Dawn
      if (tod.starAlpha > 0.02) {
        for (const s of skyStars) {
          const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + s.phase);
          ctx!.fillStyle = `rgba(255, 255, 255, ${(tod.starAlpha * tw).toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(((s.x * 1600 - camX * 0.08) % w + w) % w, s.y * (horizonY * 2.2), s.r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // Celestial Sun / Moon Orb
      const orbX = w * (0.15 + ((sim.timeOfDay * 1.1) % 0.72));
      const orbY = horizonY * (0.28 + Math.sin(sim.timeOfDay * Math.PI * 2) * 0.08);
      ctx!.fillStyle = tod.phase === 'night' ? '#fef9c3' : '#fde047';
      ctx!.beginPath();
      ctx!.arc(orbX, orbY, tod.phase === 'night' ? 18 : 22, 0, Math.PI * 2);
      ctx!.fill();

      // Phase 5 Atmospheric Sky Spectacle (Aurora Borealis, Meteor Shower, Nebula Surge!)
      if (sim.skyEvent === 'aurora') {
        ctx!.save();
        for (let band = 0; band < 3; band++) {
          const ag = ctx!.createLinearGradient(0, 12 + band * 26, w, horizonY * 0.65);
          ag.addColorStop(0, 'rgba(52, 211, 153, 0)');
          ag.addColorStop(0.32, band % 2 === 0 ? 'rgba(52, 211, 153, 0.28)' : 'rgba(168, 85, 247, 0.24)');
          ag.addColorStop(0.68, 'rgba(34, 211, 238, 0.26)');
          ag.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx!.fillStyle = ag;
          ctx!.beginPath();
          ctx!.moveTo(0, horizonY * 0.52);
          for (let sx = 0; sx <= w; sx += 44) {
            const wave = Math.sin(sx * 0.012 + t * (0.9 + band * 0.35) + band) * 26;
            ctx!.lineTo(sx, horizonY * (0.2 + band * 0.08) + wave);
          }
          ctx!.lineTo(w, horizonY * 0.68);
          ctx!.lineTo(0, horizonY * 0.68);
          ctx!.closePath();
          ctx!.fill();
        }
        ctx!.restore();
      } else if (sim.skyEvent === 'meteor_shower') {
        ctx!.save();
        for (let m = 0; m < 4; m++) {
          const ph = ((t * (0.45 + m * 0.11) + m * 0.29) % 1);
          if (ph < 0.45) {
            const f = ph / 0.45;
            const mx = ((w * (0.2 + m * 0.22) + f * w * 0.42) % (w + 80)) - 40;
            const my = horizonY * (0.06 + f * 0.58);
            ctx!.strokeStyle = m % 2 === 0 ? 'rgba(253, 224, 71, 0.82)' : 'rgba(103, 232, 249, 0.8)';
            ctx!.lineWidth = 2.2;
            ctx!.beginPath();
            ctx!.moveTo(mx, my);
            ctx!.lineTo(mx - 52, my - 24);
            ctx!.stroke();
            ctx!.fillStyle = '#ffffff';
            ctx!.beginPath();
            ctx!.arc(mx, my, 2.8, 0, Math.PI * 2);
            ctx!.fill();
          }
        }
        ctx!.restore();
      } else if (sim.skyEvent === 'nebula_surge') {
        ctx!.save();
        const nx = w * (0.5 + Math.sin(t * 0.22) * 0.28);
        const ng = ctx!.createRadialGradient(nx, horizonY * 0.38, 12, nx, horizonY * 0.38, w * 0.38);
        ng.addColorStop(0, 'rgba(232, 121, 249, 0.32)');
        ng.addColorStop(0.5, 'rgba(34, 211, 238, 0.16)');
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = ng;
        ctx!.fillRect(0, -140, w, horizonY + 148);
        ctx!.restore();
      }

      // Drifting Layered Clouds (0.15x parallax)
      ctx!.fillStyle = tod.phase === 'night' ? 'rgba(148, 163, 184, 0.12)' : 'rgba(255, 255, 255, 0.22)';
      for (const cl of clouds) {
        const cx = (((cl.x + t * cl.spd - camX * 0.15) % (w + 260)) + (w + 260)) % (w + 260) - 130;
        const cy = cl.y * (horizonY * 1.65);
        ctx!.beginPath();
        ctx!.ellipse(cx, cy, cl.w * 0.5, 14, 0, 0, Math.PI * 2);
        ctx!.ellipse(cx - cl.w * 0.24, cy + 4, cl.w * 0.34, 11, 0, 0, Math.PI * 2);
        ctx!.ellipse(cx + cl.w * 0.24, cy + 4, cl.w * 0.32, 11, 0, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Far Parallax Mountain Ridge anchored cleanly to horizonY (0.28x parallax)
      const paraX = -(camX * 0.28);
      ctx!.fillStyle = tod.phase === 'night' ? '#131036' : tod.phase === 'sunset' ? '#2c184c' : '#1e3a5f';
      ctx!.beginPath();
      ctx!.moveTo(0, horizonY);
      for (let i = -1; i <= 14; i++) {
        const px = paraX + i * 210;
        const peakY = horizonY - h * (0.14 + ((i * 37) % 10) * 0.011);
        ctx!.lineTo(px, horizonY - 4);
        ctx!.lineTo(px + 105, peakY);
      }
      ctx!.lineTo(w + 200, horizonY + 8);
      ctx!.lineTo(0, horizonY + 8);
      ctx!.closePath();
      ctx!.fill();
    }

    function drawSinglePortal(p: (typeof WORLD_PORTALS)[number], h: number, t: number, isShip: boolean) {
      const x = p.x;
      const y = p.ny * h;
      const isHov = hoveredPortalRef.current === p.id;
      const pulse = Math.sin(t * 4) * 3;

      ctx!.save();
      // Floor Contact Shadow + Glowing Ground Pad
      ctx!.fillStyle = 'rgba(6, 4, 24, 0.45)';
      ctx!.beginPath();
      ctx!.ellipse(x, y + 6, 46, 13, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.fillStyle = p.glow;
      ctx!.globalAlpha = isHov ? 0.58 : 0.3;
      ctx!.beginPath();
      ctx!.ellipse(x, y + 5, isHov ? 54 : 44, 13, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.globalAlpha = 1;

      if (p.id === 'vault-beacon') {
        // 3D Vault Beacon Obelisk (2D Fallback)
        ctx!.fillStyle = '#161d34';
        ctx!.strokeStyle = isHov ? '#67e8f9' : '#22d3ee';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.roundRect(x - 24, y - 24, 48, 26, 6);
        ctx!.fill();
        ctx!.stroke();
        const bobY = y - 54 + Math.sin(t * 3.5) * 4;
        ctx!.fillStyle = '#22d3ee';
        ctx!.beginPath();
        ctx!.moveTo(x, bobY - 16);
        ctx!.lineTo(x + 14, bobY);
        ctx!.lineTo(x, bobY + 16);
        ctx!.lineTo(x - 14, bobY);
        ctx!.closePath();
        ctx!.fill();
      } else if (p.id === 'daily-holoboard') {
        // Daily Op Holoboard (2D Fallback)
        ctx!.fillStyle = '#1e293b';
        ctx!.fillRect(x - 28, y - 62, 6, 64);
        ctx!.fillRect(x + 22, y - 62, 6, 64);
        ctx!.fillStyle = '#11162b';
        ctx!.strokeStyle = isHov ? '#e9d5ff' : '#a855f7';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.roundRect(x - 34, y - 68, 68, 38, 6);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = 'rgba(168, 85, 247, 0.55)';
        ctx!.fillRect(x - 28, y - 62, 56, 26);
      } else if (isShip) {
        // Drop Pod Airlock Bay (Deadblock Outpost Flagship Portal)
        ctx!.fillStyle = '#1e293b';
        ctx!.strokeStyle = isHov ? '#fef08a' : '#f59e0b';
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.roundRect(x - 34, y - 70, 68, 74, 10);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#0f172a';
        ctx!.beginPath();
        ctx!.roundRect(x - 20, y - 52, 40, 48, 8);
        ctx!.fill();
        ctx!.fillStyle = Math.sin(t * 8) > 0 ? '#f59e0b' : '#ef4444';
        ctx!.beginPath();
        ctx!.arc(x, y - 62, 5.5, 0, Math.PI * 2);
        ctx!.fill();
      } else {
        // Outpost Drop Gate Watchtower (Deadblock Outpost Flagship Portal)
        ctx!.strokeStyle = '#78350f';
        ctx!.lineWidth = 4.5;
        ctx!.beginPath();
        ctx!.moveTo(x - 20, y + 4); ctx!.lineTo(x - 14, y - 54);
        ctx!.moveTo(x + 20, y + 4); ctx!.lineTo(x + 14, y - 54);
        ctx!.moveTo(x - 18, y - 16); ctx!.lineTo(x + 18, y - 38);
        ctx!.moveTo(x + 18, y - 16); ctx!.lineTo(x - 18, y - 38);
        ctx!.stroke();
        ctx!.fillStyle = '#1e293b';
        ctx!.strokeStyle = isHov ? '#fef08a' : '#f59e0b';
        ctx!.lineWidth = isHov ? 3 : 2;
        ctx!.beginPath();
        ctx!.roundRect(x - 28, y - 78, 56, 28, 5);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#f59e0b';
        ctx!.fillRect(x - 24, y - 58, 48, 5);
        const sweep = Math.sin(t * 1.8) * 44;
        ctx!.fillStyle = 'rgba(251, 191, 36, 0.24)';
        ctx!.beginPath();
        ctx!.moveTo(x, y - 66);
        ctx!.lineTo(x + sweep - 26, y + 12);
        ctx!.lineTo(x + sweep + 26, y + 12);
        ctx!.closePath();
        ctx!.fill();
      }

      // Crisp Floating Nameplate Pill!
      const plateY = y - 86 + (isHov ? -4 : pulse * 0.35);
      ctx!.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      const label = isHov
        ? p.id === 'vault-beacon'
          ? '▶ Open 3D Vault'
          : p.id === 'daily-holoboard'
            ? '▶ Daily Op & Ranks'
            : '▶ Play Deadblock Outpost'
        : `${p.minimapIcon} ${p.name}`;
      const pw = Math.max(88, ctx!.measureText(label).width + 20);
      ctx!.fillStyle = isHov ? p.accent : 'rgba(13, 10, 34, 0.92)';
      ctx!.strokeStyle = p.accent;
      ctx!.lineWidth = 1.6;
      ctx!.beginPath();
      ctx!.roundRect(x - pw / 2, plateY - 12, pw, 22, 11);
      ctx!.fill();
      ctx!.stroke();
      ctx!.fillStyle = isHov ? '#09071a' : '#ffffff';
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';
      ctx!.fillText(label, x, plateY - 1);
      ctx!.restore();
    }

    function drawFloorSurface(layout: WorldLayout, t: number, sim: WorldSimState, viewW: number, camX: number) {
      const { h, horizonY, pond, turf, pavement } = layout;
      const floorEnd = h + 160;
      const isShip = layout.biome === 'starship';

      if (isShip) {
        // ========== STARSHIP ODYSSEY DECK FLOORING ==========
        const deckGrad = ctx!.createLinearGradient(0, horizonY, 0, floorEnd);
        deckGrad.addColorStop(0, '#1e2640');
        deckGrad.addColorStop(0.5, '#151b31');
        deckGrad.addColorStop(1, '#0e1324');
        ctx!.fillStyle = deckGrad;
        ctx!.fillRect(camX, horizonY, viewW, floorEnd - horizonY);

        // Glowing Perspective Deck Seam Lines
        ctx!.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx!.lineWidth = 1.2;
        for (let gx = Math.floor(camX / 96) * 96; gx < camX + viewW + 96; gx += 96) {
          ctx!.beginPath();
          ctx!.moveTo(gx, horizonY);
          ctx!.lineTo(gx, floorEnd);
          ctx!.stroke();
        }
        ctx!.beginPath();
        ctx!.moveTo(camX, layout.minY);
        ctx!.lineTo(camX + viewW, layout.minY);
        ctx!.moveTo(camX, (layout.minY + layout.maxY) * 0.5);
        ctx!.lineTo(camX + viewW, (layout.minY + layout.maxY) * 0.5);
        ctx!.stroke();

        // Zone Deck Accents (Observation Pads, Airlock Hazard Bay, Neon Canteen LED Strip, Holodeck Cyber Grid)
        ctx!.fillStyle = 'rgba(168, 85, 247, 0.12)';
        ctx!.fillRect(0, horizonY, 560, floorEnd - horizonY);
        ctx!.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx!.fillRect(560, horizonY, 520, floorEnd - horizonY);

        // Zero-G Hover Pads on Observation Deck
        for (const hx of [210, 415]) {
          ctx!.strokeStyle = '#38bdf8';
          ctx!.fillStyle = 'rgba(56, 189, 248, 0.18)';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.ellipse(hx, layout.minY + 34, 34, 11, 0, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.stroke();
        }

        // Neon LED Canteen Walkway Strip
        ctx!.fillStyle = '#1f2847';
        ctx!.fillRect(pavement.xMin - 15, pavement.yMin, pavement.xMax - pavement.xMin + 30, floorEnd - pavement.yMin);
        ctx!.fillStyle = '#f472b6';
        ctx!.fillRect(pavement.xMin - 15, pavement.yMin, pavement.xMax - pavement.xMin + 30, 3);

        // Holodeck Cyber-Turf Arena
        ctx!.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx!.strokeStyle = '#34d399';
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.roundRect(turf.xMin, turf.yMin, turf.xMax - turf.xMin, turf.yMax - turf.yMin, 16);
        ctx!.fill();
        ctx!.stroke();

        // Hydroponics Bio-Basin Water Station
        ctx!.fillStyle = 'rgba(34, 211, 238, 0.42)';
        ctx!.strokeStyle = '#67e8f9';
        ctx!.lineWidth = 2.4;
        ctx!.beginPath();
        ctx!.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
      } else {
        // ========== VIBE PARK GROUND SURFACE ==========
        const gGrad = ctx!.createLinearGradient(0, horizonY, 0, floorEnd);
        gGrad.addColorStop(0, '#1f6e4f');
        gGrad.addColorStop(1, '#123e2e');
        ctx!.fillStyle = gGrad;
        ctx!.fillRect(camX, horizonY, viewW, floorEnd - horizonY);

        ctx!.fillStyle = 'rgba(6, 46, 32, 0.45)'; ctx!.fillRect(0, horizonY, 560, floorEnd - horizonY);
        ctx!.fillStyle = 'rgba(30, 41, 59, 0.56)'; ctx!.fillRect(560, horizonY, 520, floorEnd - horizonY);
        ctx!.fillStyle = 'rgba(51, 65, 85, 0.35)'; ctx!.fillRect(1080, horizonY, 600, floorEnd - horizonY);
        ctx!.fillStyle = '#475569'; ctx!.fillRect(pavement.xMin - 15, pavement.yMin, pavement.xMax - pavement.xMin + 30, floorEnd - pavement.yMin);
        ctx!.fillStyle = 'rgba(226, 232, 240, 0.35)'; ctx!.fillRect(pavement.xMin - 15, pavement.yMin, pavement.xMax - pavement.xMin + 30, 3.5);

        ctx!.fillStyle = 'rgba(34, 197, 94, 0.26)';
        ctx!.strokeStyle = 'rgba(134, 239, 172, 0.32)';
        ctx!.lineWidth = 1.6;
        ctx!.beginPath(); ctx!.roundRect(turf.xMin, turf.yMin, turf.xMax - turf.xMin, turf.yMax - turf.yMin, 20); ctx!.fill(); ctx!.stroke();

        // Spring Pond
        ctx!.fillStyle = 'rgba(14, 165, 233, 0.48)'; ctx!.strokeStyle = 'rgba(125, 211, 252, 0.72)'; ctx!.lineWidth = 2;
        ctx!.beginPath(); ctx!.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
      }

      // Pond / Hydroponics Ripple
      const rip = (t * 22) % 28;
      ctx!.strokeStyle = 'rgba(224, 242, 254, 0.45)'; ctx!.lineWidth = 1.3;
      ctx!.beginPath(); ctx!.ellipse(pond.x - 10, pond.y, 12 + rip, 5 + rip * 0.36, 0, 0, Math.PI * 2); ctx!.stroke();

      // Hopscotch Grid & Pickup Sport Pitch Markings (flat on floor!)
      if (sim.hopscotch) {
        for (const sq of sim.hopscotch.squares) {
          ctx!.strokeStyle = isShip ? '#38bdf8' : '#fef08a';
          ctx!.lineWidth = 2;
          ctx!.strokeRect(sq.x - 10, sq.y - 10, 20, 20);
          ctx!.fillStyle = '#fff';
          ctx!.font = '800 10px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(String(sq.num), sq.x, sq.y);
        }
      }
      for (const ev of sim.events) {
        if (ev.kind === 'pickup_sport') {
          const lx = ev.cx - ev.halfW, ty = ev.cy - ev.halfH;
          ctx!.strokeStyle = 'rgba(255,255,255,0.48)'; ctx!.lineWidth = 1.6; ctx!.setLineDash([6, 4]); ctx!.strokeRect(lx, ty, ev.halfW * 2, ev.halfH * 2); ctx!.setLineDash([]);
          ctx!.fillStyle = 'rgba(15, 12, 41, 0.92)'; ctx!.beginPath(); ctx!.roundRect(ev.cx - 74, ty - 34, 148, 24, 12); ctx!.fill();
          ctx!.font = '900 11px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillStyle = '#22d3ee'; ctx!.fillText(`CYAN ${ev.scoreA}`, ev.cx - 34, ty - 18);
          ctx!.fillStyle = '#fde047'; ctx!.fillText(ev.sport === 'soccer' ? '⚽' : '🏈', ev.cx, ty - 18);
          ctx!.fillStyle = '#f472b6'; ctx!.fillText(`${ev.scoreB} PINK`, ev.cx + 34, ty - 18);
          ctx!.fillStyle = ev.sport === 'soccer' ? '#fff' : '#9a3412'; ctx!.beginPath(); ctx!.arc(ev.ballX, ev.ballY - ev.ballZ - 4, 7, 0, Math.PI * 2); ctx!.fill();
        }
      }
    }

    function drawNightAdditiveLighting(layout: WorldLayout, sim: WorldSimState, actors: SimActor[], camX: number, viewW: number, t: number) {
      const isShip = layout.biome === 'starship';
      const tod = getTimeOfDayInfo(sim.timeOfDay);
      if (!isShip && tod.darkness <= 0.14) return;

      ctx!.save();
      if (!isShip) {
        ctx!.fillStyle = `rgba(9, 7, 28, ${(tod.darkness * 0.45).toFixed(2)})`;
        ctx!.fillRect(camX, 0, viewW, layout.h);
      }

      ctx!.globalCompositeOperation = 'lighter';
      const addHalo = (x: number, y: number, r: number, color: string) => {
        if (x < camX - r || x > camX + viewW + r) return;
        const g = ctx!.createRadialGradient(x, y, 4, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(x, y, r, 0, Math.PI * 2);
        ctx!.fill();
      };

      for (const f of sim.campfires) addHalo(f.x, f.y - 4, 145 + Math.sin(t * 7) * 8, isShip ? 'rgba(56, 189, 248, 0.36)' : 'rgba(251, 146, 60, 0.44)');
      addHalo(layout.store.x, layout.store.y - 16, 150, isShip ? 'rgba(244, 114, 182, 0.28)' : 'rgba(253, 224, 71, 0.28)');
      for (const p of getWorldPortals(layout.biome)) addHalo(p.x, p.ny * layout.h - 24, 115, p.glow.replace('0.55', '0.32').replace('0.52', '0.32').replace('0.58', '0.32'));
      for (const ev of sim.events) {
        if (ev.kind === 'tv_console' && ev.phase !== 'approach') addHalo(ev.x, ev.y - 10, 105, 'rgba(56, 189, 248, 0.36)');
      }
      if (sim.ufo) addHalo(sim.ufo.x, sim.ufo.y + 50, 140, 'rgba(74, 222, 128, 0.34)');

      for (const a of actors) {
        const lo = economyRef.current ? getSpriteLoadout(a.sprite.id, economyRef.current) : undefined;
        if (!lo) continue;
        const hasLight =
          lo.head === 'miners_headlamp' ||
          lo.head === 'cinder_crown' ||
          lo.back === 'dungeon_torch_cape' ||
          Object.values(lo).some((id) => getGearById(id)?.rarity === 'holo_gold');
        if (hasLight) {
          addHalo(a.x, a.y - 26, 86, lo.head === 'miners_headlamp' ? 'rgba(254, 249, 195, 0.32)' : 'rgba(251, 191, 36, 0.32)');
        }
      }
      ctx!.restore();
    }

    function drawMinimap(sim: WorldSimState, actors: SimActor[], viewW: number, camX: number) {
      const mm = minimapRef.current;
      if (!mm) return;
      const mctx = mm.getContext('2d');
      if (!mctx) return;
      const mw = 260, mh = 38;
      if (mm.width !== mw || mm.height !== mh) { mm.width = mw; mm.height = mh; }
      mctx.clearRect(0, 0, mw, mh);

      const curZones = getWorldZones(biomeRef.current);
      const curPortals = getWorldPortals(biomeRef.current);

      for (const zn of curZones) {
        const x0 = (zn.xStart / WORLD_WIDTH) * mw;
        const w0 = ((zn.xEnd - zn.xStart) / WORLD_WIDTH) * mw;
        mctx.fillStyle = `${zn.color}28`;
        mctx.fillRect(x0, 0, w0, mh);
        mctx.strokeStyle = 'rgba(255,255,255,0.12)';
        mctx.strokeRect(x0, 0, w0, mh);
      }

      for (const p of curPortals) {
        mctx.fillStyle = p.accent;
        mctx.beginPath();
        mctx.arc((p.x / WORLD_WIDTH) * mw, mh * 0.28, 3.6, 0, Math.PI * 2);
        mctx.fill();
      }
      for (const f of sim.campfires) {
        mctx.fillStyle = biomeRef.current === 'starship' ? '#38bdf8' : '#f97316';
        mctx.beginPath();
        mctx.arc((f.x / WORLD_WIDTH) * mw, mh * 0.68, 3.2, 0, Math.PI * 2);
        mctx.fill();
      }
      if (sim.wildAnimal) { mctx.fillStyle = '#fb7185'; mctx.beginPath(); mctx.arc((sim.wildAnimal.x / WORLD_WIDTH) * mw, mh * 0.65, 4.2, 0, Math.PI * 2); mctx.fill(); }
      if (sim.ufo) { mctx.fillStyle = '#4ade80'; mctx.beginPath(); mctx.arc((sim.ufo.x / WORLD_WIDTH) * mw, mh * 0.26, 4.5, 0, Math.PI * 2); mctx.fill(); }
      for (const a of actors) {
        mctx.fillStyle = selectedIdRef.current === a.sprite.id ? '#fef08a' : '#ffffff';
        mctx.beginPath();
        mctx.arc((a.x / WORLD_WIDTH) * mw, mh * 0.62, 1.9, 0, Math.PI * 2);
        mctx.fill();
      }

      const zCur = zoomRef.current || 1;
      const visibleW = viewW / zCur;
      const leftWorldX = camX + viewW * 0.5 - visibleW * 0.5;
      const vx = Math.max(0, (leftWorldX / WORLD_WIDTH) * mw);
      const vw = Math.min(mw - vx, (visibleW / WORLD_WIDTH) * mw);
      mctx.strokeStyle = '#38bdf8';
      mctx.lineWidth = 2;
      mctx.strokeRect(vx + 1, 1, Math.max(12, vw - 2), mh - 2);
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (partyRef.current > 0) {
        partyRef.current = Math.max(0, partyRef.current - dt);
        if (partyRef.current === 0) setPartyTimer(0);
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas!.clientWidth || 1200;
      const h = canvas!.clientHeight || 680;
      if (canvas!.width !== Math.round(w * dpr) || canvas!.height !== Math.round(h * dpr)) {
        canvas!.width = Math.round(w * dpr);
        canvas!.height = Math.round(h * dpr);
      }

      const layout = computeWorldLayout(h, biomeRef.current);
      viewSizeRef.current = { w, h };
      layoutRef.current = layout;
      elapsedRef.current = elapsed;
      const isShip = layout.biome === 'starship';
      const sim = simRef.current;
      const actors = actorsRef.current;
      const dragId = dragRef.current.moved ? dragRef.current.actorId : null;

      // Smooth Zoom & Cine Cam (Auto-Director) camera rig
      zoomRef.current += (targetZoomRef.current - zoomRef.current) * Math.min(1, dt * 8.5);
      const zoom = zoomRef.current;

      if (followRef.current && selectedIdRef.current) {
        const target = actors.find((a) => a.sprite.id === selectedIdRef.current);
        if (target) targetCameraXRef.current = clampCamX(target.x - w * 0.5, w, zoom);
      } else if (cineCamRef.current && !panRef.current.active && !dragId) {
        cineTimerRef.current -= dt;
        if (cineTimerRef.current <= 0) {
          let focusX = WORLD_WIDTH * 0.5;
          let focusZoom = 1.18;
          const sportEv = sim.events.find((e) => e.kind === 'pickup_sport');
          const hangoutEv = sim.events.find((e) => e.kind === 'tv_console' || e.kind === 'boombox_jam');
          const busyActor = actors.find(
            (a) => a.state === 'mine_coins' || a.state === 'tree_perch' || a.state === 'hopscotch'
          );
          if (sim.ufo) {
            focusX = sim.ufo.x;
            focusZoom = 1.04;
          } else if (sim.wildAnimal) {
            focusX = sim.wildAnimal.x;
            focusZoom = 1.24;
          } else if (sportEv && sportEv.kind === 'pickup_sport') {
            focusX = sportEv.cx;
            focusZoom = 1.2;
          } else if (hangoutEv && (hangoutEv.kind === 'tv_console' || hangoutEv.kind === 'boombox_jam')) {
            focusX = hangoutEv.x;
            focusZoom = 1.32;
          } else if (busyActor) {
            focusX = busyActor.x;
            focusZoom = 1.26;
          } else if (sim.campfires.length > 0) {
            focusX = sim.campfires[0].x;
            focusZoom = 1.2;
          } else if (actors.length > 0) {
            const pick = actors[Math.floor(elapsed * 0.2) % actors.length];
            focusX = pick.x;
            focusZoom = 1.22;
          }
          targetZoomRef.current = focusZoom;
          setZoomDisplay(Math.round(focusZoom * 100));
          targetCameraXRef.current = clampCamX(focusX - w * 0.5, w, focusZoom);
          cineTimerRef.current = 7.2;
        }
      }
      targetCameraXRef.current = clampCamX(targetCameraXRef.current, w, zoom);
      cameraXRef.current += (targetCameraXRef.current - cameraXRef.current) * Math.min(1, dt * (cineCamRef.current ? 3.2 : 8.5));
      cameraXRef.current = clampCamX(cameraXRef.current, w, zoom);
      const camX = cameraXRef.current;

      const externalToyActive =
        (laserModeRef.current && laserPosRef.current.visible) || partyRef.current > 0 || boomboxRef.current.active;

      stepWorldSimulation(
        dt,
        elapsed,
        actors,
        layout,
        sim,
        {
          onTicker: (msg) => setLiveTicker(msg),
          onBurst: spawnBurst,
          onChirp: playChirp,
          onMilestone: (kind) => {
            const res = recordWorldMilestone(kind);
            setEconomy(res.economy);
            economyRef.current = res.economy;
            if (res.grantedBox) setLiveTicker('🎁 World Event dropped a Gear Loot Crate!');
          },
          getLoadout: (id) => (economyRef.current ? getSpriteLoadout(id, economyRef.current) : undefined),
        },
        dragId,
        externalToyActive
      );

      // STRICT FLOOR-PLANE CLAMP: Zero sprites ever float in the sky on desktop or mobile resize!
      for (const a of actors) {
        if (dragId === a.sprite.id) { a.x = dragRef.current.curX; a.y = dragRef.current.curY + a.size * 0.24; a.hopHeight = 14; a.vx = 0; a.vy = 0; continue; }
        if (a.state !== 'climb_up' && a.state !== 'tree_perch' && a.state !== 'climb_down') {
          if (a.y < layout.minY) a.y = layout.minY;
          else if (a.y > layout.maxY) a.y = layout.maxY;
        }
        if (treatsRef.current.length > 0 && a.state !== 'tree_perch' && a.state !== 'event') {
          const tr = treatsRef.current.find((tItem) => Math.hypot(tItem.x - a.x, tItem.y - a.y) < 260);
          if (tr) {
            const dx = tr.x - a.x, dy = tr.y - a.y, d = Math.hypot(dx, dy) || 1;
            a.x += (dx / d) * 105 * dt; a.y = Math.max(layout.minY, Math.min(layout.maxY, a.y + (dy / d) * 105 * dt)); a.facing = dx >= 0 ? 1 : -1;
            if (d < 22) {
              const idx = treatsRef.current.indexOf(tr);
              if (idx >= 0) treatsRef.current.splice(idx, 1);
              a.vitals.hunger = Math.min(100, a.vitals.hunger + 30);
              a.hopVel = 200; speak(a, 'Yummy!!', 1.6, 'happy'); spawnBurst(tr.x, tr.y, tr.color, '♥');
            }
          }
        }
      }

      if (actors.length > 0 && coinsRef.current.length < 2) {
        coinSpawnTimerRef.current -= dt;
        if (coinSpawnTimerRef.current <= 0) {
          coinSpawnTimerRef.current = 18 + Math.random() * 10;
          const donor = actors[Math.floor(Math.random() * actors.length)];
          coinsRef.current.push({ id: Date.now() + Math.random(), x: donor.x + 20, y: Math.max(layout.minY + 10, Math.min(layout.maxY - 12, donor.y + 8)), age: 0, bobPhase: 0 });
        }
      }

      const use3DPass = world3dActiveRef.current;

      if (use3DPass) {
        // 1A. Paint Parallax Sky & Horizon into fixed 1024x512 Backdrop Canvas (with topPad for zoom-out!)
        const bc = backdropCanvasRef.current;
        if (bc) {
          const bctx = bc.getContext('2d');
          if (bctx) {
            const topPad = 140;
            const skyH = Math.max(120, layout.horizonY + 14) + topPad;
            ctx = bctx;
            ctx.setTransform(bc.width / Math.max(1, w), 0, 0, bc.height / skyH, 0, topPad * (bc.height / skyH));
            ctx.clearRect(0, -topPad, w, skyH);
            drawParallaxSkyAndHorizon(w, h, layout, camX, elapsed, sim);
          }
        }

        // 1B. Paint Lit PBR Ground Texture into fixed 2048x256 Floor Canvas
        const fc = floorCanvasRef.current;
        floorSyncTickRef.current += 1;
        const floorSig = `${layout.biome}:${Math.round(h)}:${Boolean(sim.hopscotch)}:${sim.events.length}`;
        if (fc && (floorSyncTickRef.current % 3 === 0 || floorSig !== lastFloorSigRef.current)) {
          lastFloorSigRef.current = floorSig;
          const fctx = fc.getContext('2d');
          if (fctx) {
            const bandH = Math.max(80, h - layout.horizonY + 160);
            ctx = fctx;
            ctx.setTransform(fc.width / WORLD_WIDTH, 0, 0, fc.height / bandH, 0, -layout.horizonY * (fc.height / bandH));
            drawFloorSurface(layout, elapsed, sim, WORLD_WIDTH, 0);
            floorDirtyRef.current = true;
          }
        }

        // 2. Restore transparent Foreground Overlay Canvas (aligned 1:1 with ObliqueRig zoom & pivot!)
        ctx = baseCtx;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w * 0.5, h * 0.72);
        ctx.scale(zoom, zoom);
        ctx.translate(-w * 0.5 - camX, -h * 0.72);

        // Floating Portal Nameplates aligned over the 3D Watchtower / Drop Pod Airlock
        for (const p of getWorldPortals(layout.biome)) {
          const isHov = hoveredPortalRef.current === p.id;
          const y = p.ny * h;
          const pulse = Math.sin(elapsed * 4) * 3;
          const plateY = y - 92 + (isHov ? -4 : pulse * 0.35);
          ctx.save();
          ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
          const label = isHov
            ? p.id === 'vault-beacon'
              ? '▶ Open 3D Vault'
              : p.id === 'daily-holoboard'
                ? '▶ Daily Op & Ranks'
                : '▶ Play Deadblock Outpost'
            : `${p.minimapIcon} ${p.name}`;
          const pw = Math.max(92, ctx.measureText(label).width + 22);
          ctx.fillStyle = isHov ? p.accent : 'rgba(10, 9, 28, 0.9)';
          ctx.strokeStyle = p.accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(p.x - pw / 2, plateY - 12, pw, 22, 11);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isHov ? '#09071a' : '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, p.x, plateY - 1);
          ctx.restore();
        }

        // Floating Tap Plates for Parachuting Orbital Supply Pods & Wandering Scrap Merchant
        for (const pod of sim.supplyPods) {
          const py = pod.y - pod.dropY - 46;
          ctx.save();
          ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
          const lbl = pod.landed ? '🪂 TAP POD · SHARDS!' : '🪂 ORBITAL DROP';
          const pw = Math.max(98, ctx.measureText(lbl).width + 20);
          ctx.fillStyle = 'rgba(8, 22, 42, 0.92)';
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(pod.x - pw / 2, py - 11, pw, 22, 11); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#67e8f9'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(lbl, pod.x, py);
          ctx.restore();
        }
        if (sim.merchant) {
          const m = sim.merchant;
          const my = m.y - 82;
          ctx.save();
          ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
          const lbl = '🛒 SCRAP DEAL -35%';
          const pw = Math.max(114, ctx.measureText(lbl).width + 20);
          ctx.fillStyle = 'rgba(28, 16, 10, 0.92)';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(m.x - pw / 2, my - 11, pw, 22, 11); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(lbl, m.x, my);
          ctx.restore();
        }

        // Wild Animal HP Bar above 3D beast
        if (sim.wildAnimal) {
          const wa = sim.wildAnimal;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(wa.x - 20, wa.y - 44, 40, 6);
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(wa.x - 19, wa.y - 43, 38 * Math.max(0, wa.hp / wa.maxHp), 4);
        }

        // Pickup Sport Scoreboard Pill & Bouncing Ball above 3D pitch
        for (const ev of sim.events) {
          if (ev.kind === 'pickup_sport') {
            const ty = ev.cy - ev.halfH;
            ctx.fillStyle = 'rgba(12, 10, 34, 0.92)';
            ctx.beginPath();
            ctx.roundRect(ev.cx - 74, ty - 34, 148, 24, 12);
            ctx.fill();
            ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#22d3ee'; ctx.fillText(`CYAN ${ev.scoreA}`, ev.cx - 34, ty - 18);
            ctx.fillStyle = '#fde047'; ctx.fillText(ev.sport === 'soccer' ? '⚽' : '🏈', ev.cx, ty - 18);
            ctx.fillStyle = '#f472b6'; ctx.fillText(`${ev.scoreB} PINK`, ev.cx + 34, ty - 18);
            ctx.fillStyle = ev.sport === 'soccer' ? '#fff' : '#9a3412';
            ctx.beginPath(); ctx.arc(ev.ballX, ev.ballY - ev.ballZ - 4, 7, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Crisp Sprite Thought Badges, Low-Need Alerts & Emote Bubbles above 3D Hero Cutouts
        const visHalf = (w * 0.5) / Math.max(0.5, zoom) + 140;
        const visCenter = camX + w * 0.5;
        for (const a of actors) {
          if (a.x < visCenter - visHalf || a.x > visCenter + visHalf) continue;
          const isPerched = a.state === 'tree_perch';
          const drawX = a.x + (isPerched && a.treeId && sim.treeShake[a.treeId] ? Math.sin(elapsed * 36) * 4.5 : 0);
          const drawY = a.y - a.hopHeight - (isPerched ? 0 : Math.abs(Math.sin(a.phase)) * 3.0);
          const lowIcon = getLowNeedIcon(a);
          const badgeIcon = lowIcon || (a.thoughtTimer > 0 ? a.thoughtIcon : '');
          if (badgeIcon && a.emoteTimer <= 0) {
            ctx.save(); ctx.font = '800 12px Inter, sans-serif';
            const pw = Math.max(28, ctx.measureText(badgeIcon).width + 14);
            const bx = drawX + a.facing * 10, by = drawY - a.size - 4;
            ctx.fillStyle = lowIcon ? 'rgba(244, 63, 94, 0.92)' : 'rgba(255, 255, 255, 0.94)';
            ctx.beginPath(); ctx.roundRect(bx - pw / 2, by - 14, pw, 20, 10); ctx.fill();
            ctx.fillStyle = lowIcon ? '#ffffff' : '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(badgeIcon, bx, by - 3.5); ctx.restore();
          }
          if (a.emoteTimer > 0 && a.emote) {
            ctx.save(); ctx.font = '800 11px Inter, sans-serif';
            const pillW = Math.max(36, ctx.measureText(a.emote).width + 18);
            const by = drawY - a.size - 4;
            ctx.fillStyle = 'rgba(15, 13, 42, 0.94)'; ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(drawX - pillW / 2, by - 16, pillW, 22, 11); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(a.emote, drawX, by - 5); ctx.restore();
          }
        }

        // Interactive Treats, Gift Coins, Bubbles, Beach Ball, Laser Dot & Particles
        for (const tr of treatsRef.current) { tr.age += dt; ctx.fillStyle = tr.color; ctx.beginPath(); ctx.arc(tr.x, tr.y + Math.sin(elapsed * 5 + tr.id) * 2.5, 6.5, 0, Math.PI * 2); ctx.fill(); }
        for (let i = coinsRef.current.length - 1; i >= 0; i--) {
          const c = coinsRef.current[i]; c.age += dt;
          if (c.age > 18) { coinsRef.current.splice(i, 1); continue; }
          const bob = Math.sin(elapsed * 5 + c.bobPhase) * 4;
          ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(c.x, c.y + bob, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#78350f'; ctx.font = 'bold 9.5px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('+5', c.x, c.y + bob + 0.5);
        }
        for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
          const b = bubblesRef.current[i]; b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.age > 9 || b.y < 16) { bubblesRef.current.splice(i, 1); continue; }
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
        }
        if (ballRef.current.active) {
          const b = ballRef.current;
          b.x = Math.max(30, Math.min(WORLD_WIDTH - 30, b.x + b.vx * dt)); b.y = Math.max(layout.minY, Math.min(layout.maxY, b.y + b.vy * dt));
          b.vx *= Math.pow(0.6, dt); b.vy *= Math.pow(0.6, dt); b.z += b.vz * dt; b.vz -= 520 * dt;
          if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 40 ? -b.vz * 0.6 : 0; }
          ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(b.x, b.y - b.z - 8, 12, 0, Math.PI * 2); ctx.fill();
        }
        if (laserModeRef.current && laserPosRef.current.visible) {
          ctx.fillStyle = '#fb7185';
          ctx.beginPath(); ctx.arc(laserPosRef.current.x, laserPosRef.current.y, 5.5, 0, Math.PI * 2); ctx.fill();
        }
        for (const p of sim.smokePuffs) { ctx.fillStyle = `rgba(226, 232, 240, ${((1 - p.life / p.maxLife) * 0.5).toFixed(2)})`; ctx.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r); }
        for (const lf of sim.fallingLeaves) { ctx.fillStyle = lf.color; ctx.fillRect(lf.x - 3, lf.y - 2, 6, 4); }
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i]; p.life += dt;
          if (p.life >= p.maxLife) { particlesRef.current.splice(i, 1); continue; }
          p.x += p.vx * dt; p.y += p.vy * dt; if (!p.text) p.vy += 140 * dt;
          ctx.save(); ctx.globalAlpha = 1 - p.life / p.maxLife;
          if (p.text) { ctx.fillStyle = p.color; ctx.font = `900 ${p.size}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(p.text, p.x, p.y); }
          else { ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size); }
          ctx.restore();
        }
        ctx.restore();
      } else {
      ctx = baseCtx;
      // 1. PARALLAX SKY / SPACE VIEWPORTS & HORIZON (SCREEN-SPACE)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawParallaxSkyAndHorizon(w, h, layout, camX, elapsed, sim);

      // 2. WORLD-SPACE FLOOR + UNIFIED 2.5D Y-DEPTH SORTED ENTITIES!
      ctx!.save();
      ctx!.translate(w * 0.5, h * 0.72);
      ctx!.scale(zoom, zoom);
      ctx!.translate(-w * 0.5 - camX, -h * 0.72);
      drawFloorSurface(layout, elapsed, sim, WORLD_WIDTH, 0);

      // 2D fallback interactive click ring
      if (clickRingRef.current) {
        const cr = clickRingRef.current;
        const age = elapsed - cr.born;
        if (age >= 0 && age <= 0.78) {
          const p = age / 0.78;
          const rad = 16 + (1 - Math.pow(1 - p, 3)) * 58;
          ctx!.save();
          ctx!.strokeStyle = cr.color;
          ctx!.globalAlpha = (1 - p) * 0.9;
          ctx!.lineWidth = 3;
          ctx!.beginPath();
          ctx!.ellipse(cr.x, cr.z, rad, rad * 0.34, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        }
      }

      // Collect ALL floor-anchored props, buildings, trees/catwalks, portals, threats & sprites for true 2.5D Y-sorting!
      const renderables: Array<{ sortY: number; draw: () => void }> = [];

      // Corner Store / Neon Canteen & Replicator
      renderables.push({
        sortY: layout.store.y,
        draw: () => {
          const sx = layout.store.x, sy = layout.store.y;
          ctx!.fillStyle = 'rgba(6, 4, 24, 0.42)';
          ctx!.beginPath(); ctx!.ellipse(sx, sy + 6, 86, 16, 0, 0, Math.PI * 2); ctx!.fill();
          if (isShip) {
            ctx!.fillStyle = '#141a35'; ctx!.strokeStyle = '#38bdf8'; ctx!.lineWidth = 2.4;
            ctx!.beginPath(); ctx!.roundRect(sx - 82, sy - 76, 164, 82, 10); ctx!.fill(); ctx!.stroke();
            ctx!.fillStyle = '#090d20'; ctx!.fillRect(sx - 66, sy - 68, 132, 22);
            ctx!.fillStyle = '#f472b6'; ctx!.font = '900 10.5px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
            ctx!.fillText('🍱 NEON CANTEEN', sx, sy - 53);
            ctx!.fillStyle = 'rgba(56, 189, 248, 0.45)';
            ctx!.fillRect(sx - 58, sy - 32, 46, 30); ctx!.fillRect(sx + 12, sy - 32, 46, 30);
          } else {
            ctx!.fillStyle = '#1e1b4b'; ctx!.strokeStyle = '#f472b6'; ctx!.lineWidth = 2;
            ctx!.beginPath(); ctx!.roundRect(sx - 78, sy - 76, 156, 82, 8); ctx!.fill(); ctx!.stroke();
            for (let i = 0; i < 8; i++) { ctx!.fillStyle = i % 2 === 0 ? '#ec4899' : '#f8fafc'; ctx!.fillRect(sx - 82 + i * 20.5, sy - 34, 20.5, 14); }
            ctx!.fillStyle = '#0f172a'; ctx!.fillRect(sx - 60, sy - 68, 120, 22);
            ctx!.fillStyle = '#fef08a'; ctx!.font = '900 11px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
            ctx!.fillText('🏪 CORNER STORE', sx, sy - 53);
            ctx!.fillStyle = '#fde68a'; ctx!.globalAlpha = 0.72;
            ctx!.fillRect(sx - 56, sy - 16, 44, 20); ctx!.fillRect(sx + 12, sy - 16, 44, 20);
            ctx!.globalAlpha = 1;
          }
        },
      });

      // Walls / Hull Consoles
      for (const wall of layout.walls) {
        renderables.push({
          sortY: wall.y,
          draw: () => {
            ctx!.fillStyle = 'rgba(6, 4, 24, 0.36)'; ctx!.beginPath(); ctx!.ellipse(wall.x, wall.y + 4, 30, 8, 0, 0, Math.PI * 2); ctx!.fill();
            ctx!.fillStyle = isShip ? '#1e293b' : '#4c344a'; ctx!.strokeStyle = isShip ? '#38bdf8' : 'rgba(255,255,255,0.22)'; ctx!.lineWidth = 1.6;
            ctx!.beginPath(); ctx!.roundRect(wall.x - 26, wall.y - 42, 52, 44, 6); ctx!.fill(); ctx!.stroke();
          },
        });
      }

      // Benches / Sci-Fi Lounge Pods
      for (const bench of layout.benches) {
        renderables.push({
          sortY: bench.y,
          draw: () => {
            ctx!.fillStyle = 'rgba(6, 4, 24, 0.38)'; ctx!.beginPath(); ctx!.ellipse(bench.x, bench.y + 4, 34, 8, 0, 0, Math.PI * 2); ctx!.fill();
            ctx!.fillStyle = isShip ? '#1e293b' : '#b45309'; ctx!.strokeStyle = isShip ? '#22d3ee' : '#fbbf24'; ctx!.lineWidth = 1.4;
            ctx!.beginPath(); ctx!.roundRect(bench.x - 32, bench.y - 16, 64, 9, 4); ctx!.roundRect(bench.x - 34, bench.y - 5, 68, 8, 4); ctx!.fill(); ctx!.stroke();
          },
        });
      }

      // Bushes / Bio-Pods
      for (const bush of layout.bushes) {
        renderables.push({
          sortY: bush.y,
          draw: () => {
            ctx!.fillStyle = 'rgba(6, 4, 24, 0.38)'; ctx!.beginPath(); ctx!.ellipse(bush.x, bush.y + 8, 26, 9, 0, 0, Math.PI * 2); ctx!.fill();
            if (isShip) {
              ctx!.fillStyle = '#0f172a'; ctx!.strokeStyle = '#34d399'; ctx!.lineWidth = 2;
              ctx!.beginPath(); ctx!.roundRect(bush.x - 20, bush.y - 22, 40, 26, 12); ctx!.fill(); ctx!.stroke();
              ctx!.fillStyle = '#4ade80'; ctx!.beginPath(); ctx!.arc(bush.x, bush.y - 10, 9, 0, Math.PI * 2); ctx!.fill();
            } else {
              ctx!.fillStyle = '#15803d';
              ctx!.beginPath(); ctx!.arc(bush.x, bush.y - 6, 18, 0, Math.PI * 2); ctx!.arc(bush.x - 12, bush.y - 2, 13, 0, Math.PI * 2); ctx!.arc(bush.x + 12, bush.y - 2, 13, 0, Math.PI * 2); ctx!.fill();
              ctx!.fillStyle = '#c084fc';
              for (const [ox, oy] of [[-7, -9], [4, -11], [9, -3], [-2, -1]]) { ctx!.beginPath(); ctx!.arc(bush.x + ox, bush.y + oy, 2.8, 0, Math.PI * 2); ctx!.fill(); }
            }
          },
        });
      }

      // Crystal Ore Nodes / Space-Crystal Asteroids
      for (const ore of layout.oreNodes) {
        renderables.push({
          sortY: ore.y,
          draw: () => {
            ctx!.fillStyle = 'rgba(6, 4, 24, 0.42)'; ctx!.beginPath(); ctx!.ellipse(ore.x, ore.y + 6, 30, 11, 0, 0, Math.PI * 2); ctx!.fill();
            ctx!.fillStyle = isShip ? '#1e293b' : '#334155'; ctx!.beginPath(); ctx!.ellipse(ore.x, ore.y + 4, 28, 11, 0, 0, Math.PI * 2); ctx!.fill();
            ctx!.fillStyle = ore.color; ctx!.strokeStyle = '#ffffff'; ctx!.lineWidth = 1.4;
            ctx!.beginPath(); ctx!.moveTo(ore.x - 14, ore.y + 4); ctx!.lineTo(ore.x - 8, ore.y - 22); ctx!.lineTo(ore.x, ore.y + 2); ctx!.lineTo(ore.x + 7, ore.y - 26); ctx!.lineTo(ore.x + 15, ore.y + 4); ctx!.closePath(); ctx!.fill(); ctx!.stroke();
          },
        });
      }

      // Campfires / Thermal Plasma Hearths
      for (const fire of sim.campfires) {
        renderables.push({
          sortY: fire.y,
          draw: () => {
            ctx!.fillStyle = 'rgba(6, 4, 24, 0.4)'; ctx!.beginPath(); ctx!.ellipse(fire.x, fire.y + 6, 22, 8, 0, 0, Math.PI * 2); ctx!.fill();
            if (isShip) {
              ctx!.fillStyle = '#1e293b'; ctx!.strokeStyle = '#38bdf8'; ctx!.lineWidth = 2;
              ctx!.beginPath(); ctx!.ellipse(fire.x, fire.y + 2, 19, 8, 0, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
              ctx!.fillStyle = '#38bdf8'; ctx!.beginPath(); ctx!.arc(fire.x, fire.y - 10, 11 + Math.sin(elapsed * 12) * 2, 0, Math.PI * 2); ctx!.fill();
              ctx!.fillStyle = '#fef08a'; ctx!.beginPath(); ctx!.arc(fire.x, fire.y - 10, 5.5, 0, Math.PI * 2); ctx!.fill();
            } else {
              ctx!.fillStyle = '#78350f'; ctx!.fillRect(fire.x - 16, fire.y + 1, 32, 7);
              ctx!.fillStyle = '#f97316'; ctx!.beginPath(); ctx!.arc(fire.x, fire.y - 5, 11 + Math.sin(elapsed * 11) * 2, 0, Math.PI * 2); ctx!.fill();
              ctx!.fillStyle = '#fef08a'; ctx!.beginPath(); ctx!.arc(fire.x, fire.y - 3, 5.5, 0, Math.PI * 2); ctx!.fill();
            }
          },
        });
      }

      // 4 Interactive Diegetic World / Starship Portals!
      for (const p of getWorldPortals(layout.biome)) {
        renderables.push({
          sortY: p.ny * h,
          draw: () => drawSinglePortal(p, h, elapsed, isShip),
        });
      }

      // Climbable Trees (Vibe Park) OR Metal Catwalk Ladders (Starship Odyssey!)
      for (const tree of layout.trees) {
        renderables.push({
          sortY: tree.baseY,
          draw: () => {
            const shakeAmt = sim.treeShake[tree.id] ? Math.sin(elapsed * 36) * 4.5 : 0;
            ctx!.fillStyle = 'rgba(6, 12, 24, 0.4)'; ctx!.beginPath(); ctx!.ellipse(tree.x + 4, tree.baseY + 5, 44, 13, 0, 0, Math.PI * 2); ctx!.fill();
            if (isShip) {
              // Climbable Metal Sci-Fi Catwalk Ladder & Upper Deck Platform!
              ctx!.strokeStyle = '#94a3b8'; ctx!.lineWidth = 4;
              ctx!.beginPath();
              ctx!.moveTo(tree.x - 9, tree.baseY + 4); ctx!.lineTo(tree.x - 9, tree.trunkTopY + 4);
              ctx!.moveTo(tree.x + 9, tree.baseY + 4); ctx!.lineTo(tree.x + 9, tree.trunkTopY + 4);
              for (let ry = tree.baseY - 12; ry >= tree.trunkTopY + 12; ry -= 16) {
                ctx!.moveTo(tree.x - 9, ry); ctx!.lineTo(tree.x + 9, ry);
              }
              ctx!.stroke();
              ctx!.fillStyle = '#1e293b'; ctx!.strokeStyle = '#38bdf8'; ctx!.lineWidth = 2.2;
              ctx!.beginPath(); ctx!.roundRect(tree.x - 46 + shakeAmt, tree.trunkTopY - 2, 92, 13, 4); ctx!.fill(); ctx!.stroke();
              ctx!.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx!.lineWidth = 1.6;
              ctx!.beginPath(); ctx!.moveTo(tree.x - 44 + shakeAmt, tree.trunkTopY - 14); ctx!.lineTo(tree.x + 44 + shakeAmt, tree.trunkTopY - 14); ctx!.stroke();
            } else {
              ctx!.fillStyle = '#78350f';
              ctx!.beginPath(); ctx!.moveTo(tree.x - 13, tree.baseY + 4); ctx!.lineTo(tree.x - 9 + shakeAmt * 0.4, tree.trunkTopY + 14); ctx!.lineTo(tree.x + 9 + shakeAmt * 0.4, tree.trunkTopY + 14); ctx!.lineTo(tree.x + 13, tree.baseY + 4); ctx!.closePath(); ctx!.fill();
              ctx!.strokeStyle = '#92400e'; ctx!.lineWidth = 7; ctx!.lineCap = 'round';
              for (const p of tree.perches) { ctx!.beginPath(); ctx!.moveTo(tree.x + shakeAmt * 0.5, tree.trunkTopY + 26); ctx!.lineTo(p.x + shakeAmt, p.y + 8); ctx!.stroke(); }
              const cx = tree.x + shakeAmt, cy = tree.trunkTopY - 8;
              ctx!.fillStyle = '#16a34a'; ctx!.beginPath(); ctx!.arc(cx - 26, cy + 12, 30, 0, Math.PI * 2); ctx!.arc(cx + 26, cy + 12, 30, 0, Math.PI * 2); ctx!.arc(cx, cy - 10, 34, 0, Math.PI * 2); ctx!.fill();
              ctx!.fillStyle = '#22c55e'; ctx!.beginPath(); ctx!.arc(cx - 18, cy + 2, 24, 0, Math.PI * 2); ctx!.arc(cx + 18, cy + 4, 24, 0, Math.PI * 2); ctx!.arc(cx, cy - 14, 26, 0, Math.PI * 2); ctx!.fill();
            }
          },
        });
      }

      // Active Event Props (TV Console / Boombox)
      for (const ev of sim.events) {
        if (ev.kind === 'tv_console' && ev.phase !== 'approach') {
          renderables.push({
            sortY: ev.y,
            draw: () => {
              ctx!.fillStyle = '#1e293b'; ctx!.strokeStyle = '#94a3b8'; ctx!.lineWidth = 1.8;
              ctx!.beginPath(); ctx!.roundRect(ev.x - 20, ev.y - 26, 40, 28, 5); ctx!.fill(); ctx!.stroke();
              ctx!.fillStyle = `hsl(${ev.screenHue}, 90%, 62%)`; ctx!.fillRect(ev.x - 16, ev.y - 22, 28, 19);
            },
          });
        } else if (ev.kind === 'boombox_jam') {
          renderables.push({
            sortY: ev.y,
            draw: () => {
              ctx!.fillStyle = '#1e1b4b'; ctx!.strokeStyle = '#f472b6'; ctx!.lineWidth = 2;
              ctx!.beginPath(); ctx!.roundRect(ev.x - 22, ev.y - 14, 44, 22, 6); ctx!.fill(); ctx!.stroke();
            },
          });
        }
      }

      // Wild Animal / Rogue Malfunctioning Bot
      if (sim.wildAnimal) {
        const wa = sim.wildAnimal;
        renderables.push({
          sortY: wa.y,
          draw: () => {
            ctx!.fillStyle = 'rgba(6, 4, 24, 0.45)'; ctx!.beginPath(); ctx!.ellipse(wa.x, wa.y + 2, 24, 8, 0, 0, Math.PI * 2); ctx!.fill();
            if (isShip) {
              ctx!.fillStyle = wa.hitFlash > 0 ? '#fff' : '#475569'; ctx!.strokeStyle = '#ef4444'; ctx!.lineWidth = 2.2;
              ctx!.beginPath(); ctx!.roundRect(wa.x - 20, wa.y - 32, 40, 30, 6); ctx!.fill(); ctx!.stroke();
              ctx!.fillStyle = '#ef4444'; ctx!.beginPath(); ctx!.arc(wa.x + wa.facing * 6, wa.y - 18, 5, 0, Math.PI * 2); ctx!.fill();
            } else {
              ctx!.fillStyle = wa.hitFlash > 0 ? '#fff' : '#7c2d12'; ctx!.strokeStyle = '#09071a'; ctx!.lineWidth = 2;
              ctx!.beginPath(); ctx!.ellipse(wa.x, wa.y - 16, 24, 15, 0, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
            }
            ctx!.fillStyle = '#fb7185'; ctx!.fillRect(wa.x - 19, wa.y - 43, 38 * Math.max(0, wa.hp / wa.maxHp), 4);
          },
        });
      }

      // ALL LIVING SPRITES (UNIFIED IN 2.5D Y-DEPTH SORT!)
      for (const a of actors) {
        if (a.x < camX - 110 || a.x > camX + w + 110) continue;
        const perched = a.state === 'tree_perch' || a.state === 'climb_up';
        const perchedTree = perched && a.treeId ? layout.trees.find((tr) => tr.id === a.treeId) : null;
        const sortY = perchedTree ? perchedTree.baseY + 4 : a.y;

        renderables.push({
          sortY,
          draw: () => {
            const img = imgCacheRef.current.get(a.sprite.id);
            const isPerched = a.state === 'tree_perch';
            const drawX = a.x + (isPerched && a.treeId && sim.treeShake[a.treeId] ? Math.sin(elapsed * 36) * 4.5 : 0);
            const drawY = a.y - a.hopHeight - (isPerched ? 0 : Math.abs(Math.sin(a.phase)) * 3.0);
            const loadout = economyRef.current ? getSpriteLoadout(a.sprite.id, economyRef.current) : undefined;

            // Soft dark elliptical contact shadow grounded beneath feet!
            if (!isPerched) {
              ctx!.fillStyle = 'rgba(6, 4, 24, 0.46)';
              ctx!.beginPath();
              ctx!.ellipse(drawX, a.y - 1, a.size * 0.31, a.size * 0.095, 0, 0, Math.PI * 2);
              ctx!.fill();
            }
            if (selectedIdRef.current === a.sprite.id) {
              ctx!.strokeStyle = '#fef08a';
              ctx!.lineWidth = 2.4;
              ctx!.beginPath();
              ctx!.ellipse(drawX, a.y - 1, a.size * 0.4, a.size * 0.13, 0, 0, Math.PI * 2);
              ctx!.stroke();
            }

            drawArticulatedSpriteWithGear(ctx!, a.sprite, img, {
              x: drawX,
              y: drawY,
              size: a.size,
              facing: a.facing,
              elapsed,
              phase: a.phase,
              walkPhase: a.walkPhase,
              moving: Math.hypot(a.vx, a.vy) > 6,
              dancing: partyRef.current > 0 || boomboxRef.current.active,
              grabbed: dragId === a.sprite.id,
              perched: isPerched,
              smoking: a.state === 'smoke_break',
              napping: a.state === 'tree_nap' || a.state === 'rest' || a.state === 'dazed',
              gaming: Boolean(a.eventId && sim.events.some((e) => e.id === a.eventId && e.kind === 'tv_console' && e.phase === 'playing')),
              mining: a.state === 'mine_ore',
              hopHeight: a.hopHeight,
              blinkClosed: a.blinkDuration > 0 || a.faceMood === 'sleepy',
              happyEyes: a.faceMood === 'happy',
              battleBrows: a.state === 'defend_threat' || a.state === 'mine_ore',
              talkOpen: a.talkTimer > 0,
              surprised: a.faceMood === 'surprised',
              teamColor: a.team ? (a.team === 'A' ? '#22d3ee' : '#f472b6') : null,
              umbrellaOpen: sim.weather === 'rain' && a.bag.hasUmbrella && !isPerched && !isShip,
              loadout,
            });

            const lowIcon = getLowNeedIcon(a);
            const badgeIcon = lowIcon || (a.thoughtTimer > 0 ? a.thoughtIcon : '');
            if (badgeIcon && a.emoteTimer <= 0) {
              ctx!.save(); ctx!.font = '800 12px Inter, sans-serif';
              const pw = Math.max(28, ctx!.measureText(badgeIcon).width + 14);
              const bx = drawX + a.facing * 10, by = drawY - a.size - 4;
              ctx!.fillStyle = lowIcon ? 'rgba(244, 63, 94, 0.92)' : 'rgba(255, 255, 255, 0.94)';
              ctx!.beginPath(); ctx!.roundRect(bx - pw / 2, by - 14, pw, 20, 10); ctx!.fill();
              ctx!.fillStyle = lowIcon ? '#ffffff' : '#0f172a'; ctx!.textAlign = 'center'; ctx!.textBaseline = 'middle';
              ctx!.fillText(badgeIcon, bx, by - 3.5); ctx!.restore();
            }
            if (a.emoteTimer > 0 && a.emote) {
              ctx!.save(); ctx!.font = '800 11px Inter, sans-serif';
              const pillW = Math.max(36, ctx!.measureText(a.emote).width + 18);
              const by = drawY - a.size - 4;
              ctx!.fillStyle = 'rgba(20, 17, 52, 0.94)'; ctx!.strokeStyle = '#67e8f9'; ctx!.lineWidth = 1.5;
              ctx!.beginPath(); ctx!.roundRect(drawX - pillW / 2, by - 16, pillW, 22, 11); ctx!.fill(); ctx!.stroke();
              ctx!.fillStyle = '#fef9c3'; ctx!.textAlign = 'center'; ctx!.textBaseline = 'middle';
              ctx!.fillText(a.emote, drawX, by - 5); ctx!.restore();
            }
          },
        });
      }

      // Draw Treats, Coins, Bubbles & Beach Ball
      for (const tr of treatsRef.current) { tr.age += dt; ctx!.fillStyle = tr.color; ctx!.beginPath(); ctx!.arc(tr.x, tr.y + Math.sin(elapsed * 5 + tr.id) * 2.5, 6.5, 0, Math.PI * 2); ctx!.fill(); }
      for (let i = coinsRef.current.length - 1; i >= 0; i--) {
        const c = coinsRef.current[i]; c.age += dt;
        if (c.age > 18) { coinsRef.current.splice(i, 1); continue; }
        const bob = Math.sin(elapsed * 5 + c.bobPhase) * 4;
        ctx!.fillStyle = '#fbbf24'; ctx!.strokeStyle = '#fef3c7'; ctx!.lineWidth = 2;
        ctx!.beginPath(); ctx!.arc(c.x, c.y + bob, 11, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
        ctx!.fillStyle = '#78350f'; ctx!.font = 'bold 9.5px Inter, sans-serif'; ctx!.textAlign = 'center'; ctx!.textBaseline = 'middle';
        ctx!.fillText('+5', c.x, c.y + bob + 0.5);
      }

      // EXECUTE 2.5D Y-DEPTH SORTED PASS!
      renderables.sort((a, b) => a.sortY - b.sortY);
      for (const r of renderables) r.draw();

      // Overhead UFO / Space Pirate Drone + Scouts
      if (sim.ufo) {
        const u = sim.ufo;
        ctx!.fillStyle = isShip ? '#ef4444' : '#38bdf8';
        ctx!.beginPath(); ctx!.ellipse(u.x, u.y - 8, 20, 13, 0, Math.PI, 0); ctx!.fill();
        ctx!.fillStyle = isShip ? '#1e293b' : '#64748b'; ctx!.strokeStyle = isShip ? '#f43f5e' : '#4ade80'; ctx!.lineWidth = 2.2;
        ctx!.beginPath(); ctx!.ellipse(u.x, u.y, 44, 13, 0, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
        for (const sc of u.scouts) {
          ctx!.fillStyle = isShip ? '#f43f5e' : '#4ade80';
          ctx!.beginPath(); ctx!.arc(sc.x, sc.y - 16, 12, 0, Math.PI * 2); ctx!.fill();
        }
      }

      for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
        const b = bubblesRef.current[i]; b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.age > 9 || b.y < 16) { bubblesRef.current.splice(i, 1); continue; }
        ctx!.strokeStyle = 'rgba(255,255,255,0.75)'; ctx!.lineWidth = 1.4;
        ctx!.beginPath(); ctx!.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx!.stroke();
      }
      if (ballRef.current.active) {
        const b = ballRef.current;
        b.x = Math.max(30, Math.min(WORLD_WIDTH - 30, b.x + b.vx * dt)); b.y = Math.max(layout.minY, Math.min(layout.maxY, b.y + b.vy * dt));
        b.vx *= Math.pow(0.6, dt); b.vy *= Math.pow(0.6, dt); b.z += b.vz * dt; b.vz -= 520 * dt;
        if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 40 ? -b.vz * 0.6 : 0; }
        ctx!.fillStyle = '#38bdf8'; ctx!.beginPath(); ctx!.arc(b.x, b.y - b.z - 8, 12, 0, Math.PI * 2); ctx!.fill();
      }

      // Particles & Smoke
      for (const p of sim.smokePuffs) { ctx!.fillStyle = `rgba(226, 232, 240, ${((1 - p.life / p.maxLife) * 0.5).toFixed(2)})`; ctx!.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r); }
      for (const lf of sim.fallingLeaves) { ctx!.fillStyle = lf.color; ctx!.fillRect(lf.x - 3, lf.y - 2, 6, 4); }
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i]; p.life += dt;
        if (p.life >= p.maxLife) { particlesRef.current.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; if (!p.text) p.vy += 140 * dt;
        ctx!.save(); ctx!.globalAlpha = 1 - p.life / p.maxLife;
        if (p.text) { ctx!.fillStyle = p.color; ctx!.font = `900 ${p.size}px Inter, sans-serif`; ctx!.textAlign = 'center'; ctx!.fillText(p.text, p.x, p.y); }
        else { ctx!.fillStyle = p.color; ctx!.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size); }
        ctx!.restore();
      }

      // 3. SOFT ADDITIVE DUSK/NIGHT LIGHT HALOS!
      drawNightAdditiveLighting(layout, sim, actors, camX, w, elapsed);
      ctx!.restore();
      }

      // 4. SCREEN-SPACE WEATHER / STARSHIP ANOMALY OVERLAYS
      if (sim.weather === 'rain' && !isShip) {
        ctx!.fillStyle = 'rgba(15, 23, 42, 0.2)'; ctx!.fillRect(0, 0, w, h);
        ctx!.strokeStyle = 'rgba(125, 211, 252, 0.55)'; ctx!.lineWidth = 1.4;
        for (const d of weatherDrops) { d.y = (d.y + d.spd * dt) % h; d.x = (d.x - 40 * dt + w) % w; ctx!.beginPath(); ctx!.moveTo(d.x, d.y); ctx!.lineTo(d.x - 4, d.y + 12); ctx!.stroke(); }
      } else if (sim.weather === 'blizzard') {
        ctx!.fillStyle = isShip ? 'rgba(125, 211, 252, 0.14)' : 'rgba(186, 230, 253, 0.16)';
        ctx!.fillRect(0, 0, w, isShip ? layout.horizonY : h);
        ctx!.fillStyle = 'rgba(224, 242, 254, 0.78)';
        for (const d of weatherDrops) { d.y = (d.y + d.spd * 0.35 * dt) % h; d.x = (d.x - 65 * dt + w) % w; ctx!.beginPath(); ctx!.arc(d.x, d.y, d.size, 0, Math.PI * 2); ctx!.fill(); }
      } else if (sim.weather === 'heatwave') {
        ctx!.fillStyle = isShip ? 'rgba(251, 146, 60, 0.16)' : 'rgba(251, 146, 60, 0.11)';
        ctx!.fillRect(0, 0, w, isShip ? layout.horizonY : h);
      }

      drawMinimap(sim, actors, w, camX);
      rafId = window.requestAnimationFrame(loop);
    }

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const selectedStats = selectedSprite && economy ? computeSpriteGearStats(getSpriteLoadout(selectedSprite.id, economy)) : null;

  return (
    <div
      ref={stageRef}
      className={
        fullViewport
          ? 'relative h-full w-full overflow-hidden bg-[#0b0824] select-none'
          : 'cabinet-frame relative h-[560px] w-full overflow-hidden rounded-3xl select-none sm:h-[620px]'
      }
    >
      {/* LAZY-LOADED HD-2D 3D LIT DIORAMA LAYER (UNMOUNTS CLEANLY WHEN 3D VAULT MODAL OPENS -> 1 WEBGL CTX MAX!) */}
      {mount3D && world3dCtl && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <Suspense fallback={null}>
            <World3D ctl={world3dCtl} quality={gfxQuality} onReady={handleWorld3dReady} />
          </Suspense>
        </div>
      )}

      {/* FULL-BLEED 60FPS INTERACTION & FOREGROUND OVERLAY CANVAS */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleCanvasWheel}
        onPointerLeave={() => { laserPosRef.current.visible = false; setHoveredPortal(null); }}
        className={`relative z-10 block h-full w-full touch-none ${
          hoveredPortal ? 'cursor-pointer' : laserMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label="Full-Viewport Living Sprite World"
      />

      {/* ========== TOP-LEFT TRANSLUCENT GLASS HUD (AVATAR + LEVEL + TOKENS + MENU) ========== */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setWardrobeSpriteId(equippedSprite.id); setWardrobeOpen(true); }}
          title="Open Sprite Wardrobe"
          className="group flex items-center gap-2 rounded-2xl border border-white/20 bg-[#120e32]/75 py-1.5 pl-1.5 pr-3 shadow-xl backdrop-blur-xl transition hover:border-cyan-300/60"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/35 bg-[#1b164c] transition group-hover:scale-105">
            <SpriteAvatar sprite={equippedSprite} className="h-8 w-8" animate={false} />
          </span>
          <div className="text-left leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xs font-extrabold text-white">Lv.{playerLevel.level}</span>
              <span className="hidden text-[10.5px] font-bold tabular-nums text-cyan-300 sm:inline">
                {(economy?.points ?? 0).toLocaleString()} Pts
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[11px] font-extrabold tabular-nums text-amber-300">
              <Coins className="h-3 w-3" aria-hidden="true" />
              <span>{(wallet?.tokens ?? 60).toLocaleString()}T</span>
            </div>
          </div>
        </button>

        {/* Compact Menu Drawer Trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Open Navigation Menu"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-[#120e32]/75 px-3 py-2.5 text-xs font-extrabold text-white shadow-xl backdrop-blur-xl transition hover:border-emerald-300/60"
          >
            <Menu className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span className="hidden sm:inline">Menu</span>
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="absolute left-0 top-12 z-30 w-60 rounded-2xl border border-cyan-400/30 bg-[#0d0a26]/95 p-2.5 shadow-[0_0_32px_rgba(34,211,238,0.18)] backdrop-blur-xl"
              >
                <div className="flex items-center justify-between px-2.5 py-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300/85">
                    VibeArcade.gg
                  </span>
                  <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-200">
                    {world3dActive ? (gfxQuality === 'high' ? 'HD-2D 3D' : '3D ECO') : '2D'}
                  </span>
                </div>
                {[
                  { href: '/vault', label: '3D Vault & Armory', accent: 'text-amber-200' },
                  { href: '/play', label: 'Play Deadblock Outpost', accent: 'text-emerald-200' },
                  { href: '/privacy', label: 'Privacy & Saves', accent: 'text-slate-300' },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => playSfx('ui_tab')}
                    className={`block rounded-xl px-2.5 py-2 text-xs font-bold transition hover:bg-white/10 ${link.accent}`}
                  >
                    {link.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDailyDropOpen(true);
                    playSfx('ui_click');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold text-amber-200 transition hover:bg-white/10"
                >
                  <span>Daily Supply Drop</span>
                  <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-200">
                    {dailyStatus?.canClaim ? `Day ${dailyStatus.nextDayNum}!` : `${dailyStatus?.currentStreak ?? 0}d`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDailyOpModalOpen(true);
                    playSfx('select_ring');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold text-violet-200 transition hover:bg-white/10"
                >
                  <span>Daily Op Holoboard</span>
                  <span className="rounded-full bg-violet-400/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-violet-200">
                    D1 LIVE
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetOnboardingGuide();
                    setOnboardingReplayTick((n) => n + 1);
                    setMenuOpen(false);
                    playSfx('ui_click');
                  }}
                  className="block w-full rounded-xl px-2.5 py-2 text-left text-xs font-bold text-cyan-200 transition hover:bg-white/10"
                >
                  Replay Quick Start Guide
                </button>
                <div className="mt-1.5 border-t border-white/10 pt-2">
                  <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-300/75">
                    Camera Rig
                  </div>
                  <div className="flex items-center gap-1 px-1">
                    <button
                      type="button"
                      onClick={toggleCineCam}
                      className={`flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-extrabold transition ${
                        cineCam
                          ? 'border-amber-300/60 bg-amber-400/25 text-amber-100'
                          : 'border-white/15 bg-white/8 text-slate-300'
                      }`}
                    >
                      🎬 Cine {cineCam ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomTarget(targetZoomRef.current - 0.18)}
                      aria-label="Zoom out"
                      className="rounded-lg border border-white/15 bg-white/8 px-2 py-1.5 text-[10px] font-extrabold text-white hover:bg-white/15"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomTarget(1)}
                      className="rounded-lg border border-white/15 bg-white/8 px-1.5 py-1.5 text-[10px] font-extrabold tabular-nums text-cyan-200 hover:bg-white/15"
                    >
                      {zoomDisplay}%
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomTarget(targetZoomRef.current + 0.18)}
                      aria-label="Zoom in"
                      className="rounded-lg border border-white/15 bg-white/8 px-2 py-1.5 text-[10px] font-extrabold text-white hover:bg-white/15"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-2">
                  <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-300/75">
                    Display &amp; Audio
                  </div>
                  <div className="grid grid-cols-3 gap-1 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        const next: GfxQuality = gfxQuality === 'high' ? 'low' : 'high';
                        setGfxQuality(saveGfxQuality(next));
                        playSfx('ui_click');
                      }}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-extrabold transition ${
                        gfxQuality === 'high'
                          ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                          : 'border-white/15 bg-white/8 text-slate-300'
                      }`}
                    >
                      {gfxQuality === 'high' ? '3D HIGH' : '3D ECO'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleSfxEnabled();
                        setAudioPrefs(next);
                        if (next.sfxEnabled) playSfx('ui_click');
                      }}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-extrabold transition ${
                        audioPrefs.sfxEnabled
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                          : 'border-white/15 bg-white/8 text-slate-400'
                      }`}
                    >
                      SFX {audioPrefs.sfxEnabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleMusicEnabled();
                        setAudioPrefs(next);
                        playSfx('ui_click');
                      }}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-extrabold transition ${
                        audioPrefs.musicEnabled
                          ? 'border-violet-400/50 bg-violet-500/20 text-violet-100'
                          : 'border-white/15 bg-white/8 text-slate-400'
                      }`}
                    >
                      AMB {audioPrefs.musicEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-2">
                  <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-300/75">
                    Biome Theme
                  </div>
                  <div className="grid grid-cols-2 gap-1 px-1">
                    {BIOMES.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => { switchWorldMap(b.id); setMenuOpen(false); }}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold ${biome === b.id ? 'bg-white/20 text-white' : 'text-indigo-200/80 hover:bg-white/10'}`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ========== PROMINENT TOP-CENTER WORLD SWITCHER PILL (VIBE PARK / STARSHIP ODYSSEY) ========== */}
      <div
        role="group"
        aria-label="World Map Switcher"
        className="absolute left-1/2 top-[64px] z-20 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-white/20 bg-[#120e32]/80 p-1 shadow-xl backdrop-blur-xl md:top-3"
      >
        <button
          type="button"
          onClick={() => switchWorldMap('meadow')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
            biome !== 'starship'
              ? 'bg-emerald-400 text-slate-950 shadow'
              : 'text-indigo-200 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Trees className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Vibe Park</span>
        </button>
        <button
          type="button"
          onClick={() => switchWorldMap('starship')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
            biome === 'starship'
              ? 'bg-gradient-to-r from-violet-400 to-cyan-300 text-slate-950 shadow'
              : 'text-indigo-200 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Starship Odyssey</span>
        </button>
      </div>

      {/* 3-STEP FIRST-VISIT QUICK START ONBOARDING BANNER */}
      <OnboardingBanner
        economy={economy}
        hydrated={hydrated}
        hidden={Boolean(showStarterModal || lootBoxOpen || wardrobeOpen || theaterGame || dailyDropOpen || dailyOpModalOpen)}
        replayTick={onboardingReplayTick}
        onOpenVault={() => setLootBoxOpen(true)}
        onOpenWardrobe={() => {
          setWardrobeSpriteId(equippedSprite.id);
          setWardrobeOpen(true);
        }}
        onDeployOutpost={() => {
          setTheaterDailyOp(false);
          setTheaterGame('deadblock-outpost');
        }}
        onStepChange={setOnboardingStep}
      />

      {isFreeStarterEligible && onboardingStep === 0 && (
        <button
          type="button"
          onClick={() => setShowStarterModal(true)}
          className="btn-arcade btn-arcade-mint absolute left-3 top-[112px] z-20 rounded-2xl px-3 py-1.5 text-xs shadow-xl md:top-[66px]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Hatch Starter</span>
        </button>
      )}

      {/* ========== TOP-RIGHT TRANSLUCENT GLASS HUD (TIME/WEATHER · MINIMAP · 3D VAULT · HUNTS) ========== */}
      <div className="absolute right-3 top-3 z-20 flex items-center justify-end gap-1.5">
        <div className="hidden items-center gap-1.5 rounded-2xl border border-white/20 bg-[#120e32]/75 px-2.5 py-2 text-[11px] font-extrabold text-white shadow-xl backdrop-blur-xl sm:inline-flex sm:px-3">
          {biome === 'starship' ? (
            <Rocket className="h-3.5 w-3.5 text-violet-300" />
          ) : timePhase === 'night' ? (
            <Moon className="h-3.5 w-3.5 text-indigo-300" />
          ) : timePhase === 'sunset' ? (
            <Sunset className="h-3.5 w-3.5 text-orange-300" />
          ) : timePhase === 'dawn' ? (
            <Sunrise className="h-3.5 w-3.5 text-pink-300" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-amber-300" />
          )}
          <span className="hidden capitalize sm:inline">{biome === 'starship' ? 'Orbit' : timePhase}</span>
          <span className="text-white/30">·</span>
          {weatherState === 'rain' ? <CloudRain className="h-3.5 w-3.5 text-sky-300" /> : weatherState === 'blizzard' ? <Snowflake className="h-3.5 w-3.5 text-cyan-200" /> : weatherState === 'heatwave' ? <Sun className="h-3.5 w-3.5 text-orange-300" /> : <Sparkles className="h-3 w-3 text-emerald-300" />}
          <span className="hidden capitalize lg:inline">
            {biome === 'starship'
              ? weatherState === 'blizzard'
                ? 'Cryo Leak'
                : weatherState === 'heatwave'
                  ? 'Solar Flare'
                  : 'Nominal'
              : weatherState}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMinimapOpen((v) => !v)}
          aria-label="Toggle Minimap"
          className={`hidden items-center gap-1 rounded-2xl border px-2.5 py-2 text-xs font-extrabold shadow-xl backdrop-blur-xl transition sm:inline-flex ${
            minimapOpen ? 'border-cyan-300/60 bg-cyan-500/25 text-white' : 'border-white/20 bg-[#120e32]/75 text-indigo-100'
          }`}
        >
          <MapIcon className="h-3.5 w-3.5" />
        </button>

        {/* Daily Supply Drop Streak Badge (pulses whenever today's drop is ready!) */}
        {dailyStatus && (
          <button
            type="button"
            onClick={() => {
              playSfx('ui_click');
              setDailyDropOpen(true);
            }}
            aria-label="Daily Supply Drop"
            title="Daily Supply Drop Streak"
            className={`relative inline-flex items-center gap-1.5 rounded-2xl border px-2.5 py-2 text-xs font-extrabold shadow-xl backdrop-blur-xl transition ${
              dailyStatus.canClaim
                ? 'border-cyan-300/70 bg-gradient-to-r from-cyan-500/25 to-amber-500/25 text-white hover:border-cyan-200'
                : 'border-white/20 bg-[#120e32]/75 text-indigo-100 hover:border-white/35'
            }`}
          >
            {dailyStatus.canClaim && (
              <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-80" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
              </span>
            )}
            <Calendar className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden md:inline">
              {dailyStatus.canClaim ? `Day ${dailyStatus.nextDayNum}` : `${dailyStatus.currentStreak}d`}
            </span>
          </button>
        )}

        {/* Direct 3D Loot Vault Trigger! */}
        <button
          type="button"
          onClick={() => setLootBoxOpen(true)}
          aria-label="Open 3D Loot Vault"
          className={`relative inline-flex items-center gap-1.5 rounded-2xl border bg-[#1a133e]/85 px-3 py-2 text-xs font-extrabold text-amber-100 shadow-xl backdrop-blur-xl transition hover:border-amber-200 ${
            onboardingStep === 1
              ? 'border-amber-300 ring-2 ring-amber-300/80 ring-offset-2 ring-offset-[#0a0720]'
              : 'border-amber-300/55'
          }`}
        >
          {totalUnopenedBoxes > 0 && (
            <span className="absolute -right-1 -top-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-80" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-400" />
            </span>
          )}
          <Gift className="h-3.5 w-3.5 text-amber-300" />
          <span className="hidden sm:inline">Vault</span>
          <span className="rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[10px] tabular-nums text-amber-200">
            {totalUnopenedBoxes}
          </span>
        </button>

        {/* Compact Hunt Bounties Trigger */}
        <button
          type="button"
          onClick={() => setBountiesOpen(true)}
          aria-label="Hunt Bounties"
          title="Hunt Bounties & Awards"
          className="relative inline-flex items-center rounded-2xl border border-emerald-400/45 bg-[#120e32]/82 p-2 text-emerald-300 shadow-xl backdrop-blur-xl transition hover:border-emerald-300"
        >
          {hasClaimableBounty && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-emerald-400" />
          )}
          <Target className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* TOGGLEABLE INTERACTIVE MINIMAP (BELOW TOP-RIGHT ON SM+!) */}
      {minimapOpen && (
        <div className="absolute right-3 top-16 z-20 hidden overflow-hidden rounded-2xl border border-white/20 bg-[#0e0b28]/82 p-1.5 shadow-2xl backdrop-blur-xl sm:block">
          <canvas
            ref={minimapRef}
            onClick={handleMinimapClick}
            className="block h-[38px] w-[210px] cursor-pointer rounded-xl sm:w-[260px]"
            title="Click anywhere on the minimap to pan camera"
            aria-label="Interactive World Minimap"
          />
        </div>
      )}

      {/* CLICK INSPECT CARD (BELOW MINIMAP / TOP-RIGHT!) */}
      <AnimatePresence>
        {selectedSprite && (
          <motion.div
            key={selectedSprite.id}
            initial={{ opacity: 0, x: 18, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="absolute right-3 top-32 z-20 w-[282px] max-w-[calc(100%-1.5rem)] rounded-2xl border border-cyan-400/35 bg-[#0e0b29]/92 p-3 shadow-[0_0_32px_rgba(34,211,238,0.16)] backdrop-blur-xl"
          >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-[#1c184c]">
                <SpriteAvatar sprite={selectedSprite} className="h-8 w-8" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-display text-sm font-extrabold text-white">{selectedSprite.name}</span>
                  <span className="shrink-0 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-200">{inspectSnap.coins}🪙</span>
                </div>
                <div className="truncate text-[11px] font-bold text-emerald-300">{inspectSnap.activity}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setFollowSelected((v) => !v)}
                title="Follow camera"
                className={`rounded-lg p-1 text-xs ${followSelected ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-cyan-200'}`}
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => { setSelectedSprite(null); setFollowSelected(false); }} aria-label="Close" className="rounded-lg p-1 text-indigo-200/75 hover:bg-white/10 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-1 text-[10px] font-bold">
            {[
              { label: '🍖 Food', val: inspectSnap.hunger, col: 'bg-amber-400' },
              { label: '💧 Water', val: inspectSnap.thirst, col: 'bg-sky-400' },
              { label: '🔥 Warm', val: inspectSnap.warmth, col: 'bg-orange-400' },
              { label: '❤️ HP', val: inspectSnap.health, col: 'bg-emerald-400' },
            ].map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between text-indigo-100/85"><span>{bar.label}</span><span className="tabular-nums">{bar.val}%</span></div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${bar.col}`} style={{ width: `${bar.val}%` }} /></div>
              </div>
            ))}
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {selectedSprite.traits.map((t) => (
              <span key={t} className={`rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold ${TRAIT_META[t].badgeClass}`}>{TRAIT_META[t].label}</span>
            ))}
            {selectedStats && selectedStats.equippedCount > 0 && (
              <span className="rounded-full border border-amber-300/45 bg-amber-400/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-200">{selectedStats.equippedCount}/5 Gear</span>
            )}
          </div>

          <div className="mt-2 flex items-center gap-1">
            <button type="button" onClick={() => handleGiftSupply('snack_ration')} className="flex-1 rounded-lg bg-amber-400/15 py-1 text-[10px] font-bold text-amber-100 hover:bg-amber-400/25">🍖 ({economy?.supplies.snack_ration ?? 0})</button>
            <button type="button" onClick={() => handleGiftSupply('water_canteen')} className="flex-1 rounded-lg bg-sky-400/15 py-1 text-[10px] font-bold text-sky-100 hover:bg-sky-400/25">💧 ({economy?.supplies.water_canteen ?? 0})</button>
            <button type="button" onClick={() => handleGiftSupply('medkit')} className="flex-1 rounded-lg bg-emerald-400/15 py-1 text-[10px] font-bold text-emerald-100 hover:bg-emerald-400/25">🩹 ({economy?.supplies.medkit ?? 0})</button>
          </div>

          <div className="mt-2 flex items-center gap-1.5 border-t border-white/10 pt-2">
            <button type="button" onClick={() => { setWardrobeSpriteId(selectedSprite.id); setWardrobeOpen(true); }} className="btn-arcade btn-arcade-cyan flex-1 justify-center rounded-xl py-1.5 text-[11px]">
              <Shirt className="h-3.5 w-3.5" /><span>Deck Out</span>
            </button>
            {!selectedIsNeighbor && (
              <button type="button" onClick={() => { playSfx('ui_equip'); setWallet(equipSprite(selectedSprite.id)); }} disabled={wallet?.equippedSpriteId === selectedSprite.id} className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-[11px] disabled:opacity-55">
                <Check className="h-3 w-3" /><span>{wallet?.equippedSpriteId === selectedSprite.id ? 'Active' : 'Co-Pilot'}</span>
              </button>
            )}
          </div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* TACTILE CAMERA CONTROLS PILL (CINE CAM + ZOOM) — BOTTOM-RIGHT ABOVE DOCK ON DESKTOP */}
      <div className="absolute bottom-20 right-3 z-20 hidden items-center gap-1 rounded-2xl border border-white/20 bg-[#120e32]/82 p-1 shadow-xl backdrop-blur-xl sm:flex">
        <button
          type="button"
          onClick={toggleCineCam}
          title="Auto-glide camera between live Sanctuary events"
          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
            cineCam
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-indigo-100 hover:bg-white/10'
          }`}
        >
          <Film className="h-3.5 w-3.5" />
          <span>Cine</span>
        </button>
        <span className="h-4 w-px bg-white/15" aria-hidden="true" />
        <button
          type="button"
          onClick={() => { setCineCam(false); setZoomTarget(targetZoomRef.current - 0.16); }}
          aria-label="Zoom out"
          className="rounded-xl p-1.5 text-indigo-100 transition hover:bg-white/10 hover:text-white"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => { setCineCam(false); setZoomTarget(1); }}
          title="Reset camera zoom to 100%"
          className="min-w-[42px] rounded-xl px-1.5 py-1 text-center text-[11px] font-extrabold tabular-nums text-cyan-200 transition hover:bg-white/10"
        >
          {zoomDisplay}%
        </button>
        <button
          type="button"
          onClick={() => { setCineCam(false); setZoomTarget(targetZoomRef.current + 0.16); }}
          aria-label="Zoom in"
          className="rounded-xl p-1.5 text-indigo-100 transition hover:bg-white/10 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* SLIM COLLAPSIBLE 1-LINE LIVE TICKER (ABOVE BOTTOM DOCK!) */}
      <div className="absolute bottom-[74px] left-3 z-20 max-w-[calc(100%-1.5rem)] sm:bottom-20">
        {tickerCollapsed ? (
          <button type="button" onClick={() => setTickerCollapsed(false)} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#120e32]/82 px-3 py-1 text-[11px] font-extrabold text-cyan-200 backdrop-blur-xl">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span>Live</span>
            <ChevronUp className="h-3 w-3" />
          </button>
        ) : (
          <div role="status" aria-live="polite" className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-[#120e32]/82 py-1 pl-3 pr-2 text-[11.5px] font-bold text-white shadow-lg backdrop-blur-xl">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" />
            <span className="truncate">{liveTicker}</span>
            <button type="button" onClick={() => setTickerCollapsed(true)} aria-label="Collapse ticker" className="rounded-full p-0.5 text-indigo-200/75 hover:bg-white/10 hover:text-white">
              <ChevronDown className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {/* ========== BOTTOM FLOATING GLASS DOCK (TOYS · CAMPFIRE · WARDROBE · EXPEDITIONS · ZONES) ========== */}
      <div className="absolute inset-x-2 bottom-3 z-20 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-2xl border border-white/20 bg-[#110d2e]/84 p-1.5 shadow-2xl backdrop-blur-xl">
        {/* Expeditions Launcher Popover */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => { setExpeditionsOpen((v) => !v); setToysOpen(false); }}
            aria-label="Play Deadblock Outpost"
            title="Play Deadblock Outpost"
            className={`btn-arcade btn-arcade-gold shrink-0 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs sm:px-3 ${
              onboardingStep === 3 ? 'ring-2 ring-emerald-300 ring-offset-2 ring-offset-[#110d2e]' : ''
            }`}
          >
            <Swords className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Play Outpost</span>
          </button>
          <AnimatePresence>
            {expeditionsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="absolute bottom-12 left-0 z-30 w-64 rounded-2xl border border-amber-400/35 bg-[#0e0b28]/96 p-2 shadow-[0_0_30px_rgba(245,158,11,0.18)] backdrop-blur-xl"
              >
                <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  Flagship Survival Mode
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('portal');
                    setExpeditionsOpen(false);
                    setTheaterDailyOp(false);
                    setTheaterGame('deadblock-outpost');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold text-white transition hover:bg-white/12"
                >
                  <span>{biome === 'starship' ? '🚀' : '🗼'} Quick Theater</span>
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[9.5px] font-extrabold text-amber-200">FLAGSHIP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('select_ring');
                    setExpeditionsOpen(false);
                    setDailyOpModalOpen(true);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold text-violet-100 transition hover:bg-white/12"
                >
                  <span>📡 Daily Op Holoboard</span>
                  <span className="rounded-full bg-violet-400/20 px-2 py-0.5 text-[9.5px] font-extrabold text-violet-200">D1 RANKS</span>
                </button>
                <a href="/play" onClick={() => playSfx('portal')} className="mt-1 block rounded-xl border-t border-white/10 px-2.5 py-2 text-center text-[11px] font-extrabold text-emerald-300 hover:bg-white/10">
                  Full Client &amp; Leaderboard &rarr;
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Deck Out Wardrobe */}
        <button
          type="button"
          onClick={() => { setWardrobeSpriteId(selectedSprite?.id ?? equippedSprite.id); setWardrobeOpen(true); }}
          aria-label="Deck Out Sprite Wardrobe"
          title="Deck Out"
          className={`btn-arcade btn-arcade-cyan shrink-0 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs sm:px-3 ${
            onboardingStep === 2 ? 'ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#110d2e]' : ''
          }`}
        >
          <Shirt className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Deck Out</span>
        </button>

        {/* Place Campfire */}
        <button
          type="button"
          onClick={handlePlaceCampfire}
          aria-label="Place Campfire"
          title="Place Campfire"
          className="btn-arcade btn-arcade-pink shrink-0 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs"
        >
          <Flame className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">Fire ({economy?.supplies.campfire_kit ?? 0})</span>
        </button>

        {/* World Toys Popover */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => { setToysOpen((v) => !v); setExpeditionsOpen(false); }}
            aria-label="World Toys"
            title="World Toys"
            className="btn-arcade btn-arcade-mint shrink-0 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs"
          >
            <Cookie className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Toys</span>
          </button>
          <AnimatePresence>
            {toysOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="absolute bottom-12 left-1/2 z-30 flex w-[274px] -translate-x-1/2 flex-wrap justify-center gap-1.5 rounded-2xl border border-cyan-400/30 bg-[#0e0b28]/96 p-2.5 shadow-[0_0_30px_rgba(34,211,238,0.16)] backdrop-blur-xl"
              >
                <div className="w-full pb-0.5 text-center text-[9.5px] font-extrabold uppercase tracking-wider text-cyan-300/85">
                  3D Floor Toys
                </div>
                <button type="button" onClick={() => handleDropFloorToy('target_dummy')} className="btn-arcade btn-arcade-cyan rounded-xl px-2.5 py-1.5 text-[11px]"><Target className="h-3 w-3" /><span>Holo Dummy</span></button>
                <button type="button" onClick={() => handleDropFloorToy('bounce_pad')} className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-[11px]"><Rocket className="h-3 w-3" /><span>Bounce Pad</span></button>
                <button type="button" onClick={() => handleDropFloorToy('neon_boombox')} className="btn-arcade btn-arcade-gold rounded-xl px-2.5 py-1.5 text-[11px]"><Radio className="h-3 w-3" /><span>Boombox</span></button>
                <button type="button" onClick={() => handleDropFloorToy('supply_flare')} className="btn-arcade btn-arcade-pink rounded-xl px-2.5 py-1.5 text-[11px]"><Sparkles className="h-3 w-3" /><span>Supply Flare</span></button>
                <div className="my-0.5 h-px w-full bg-white/10" />
                <button type="button" onClick={handleDropTreatsButton} className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-[11px]"><Cookie className="h-3 w-3" /><span>{feedClaimed ? 'Treats' : 'Feed +15'}</span></button>
                <button type="button" onClick={handleTossBeachBall} className={`btn-arcade rounded-xl px-2.5 py-1.5 text-[11px] ${ballActive ? 'btn-arcade-cyan' : 'btn-arcade-indigo'}`}><CircleDot className="h-3 w-3" /><span>Ball</span></button>
                <button type="button" onClick={handleToggleLaser} className={`btn-arcade rounded-xl px-2.5 py-1.5 text-[11px] ${laserMode ? 'btn-arcade-pink' : 'btn-arcade-indigo'}`}><Crosshair className="h-3 w-3" /><span>Laser</span></button>
                <button type="button" onClick={handleBlowBubbles} className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-[11px]"><Wind className="h-3 w-3 text-cyan-300" /><span>Bubbles</span></button>
                <button type="button" onClick={handleWhistleGather} className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-[11px]"><Megaphone className="h-3 w-3 text-amber-300" /><span>Call</span></button>
                <button type="button" onClick={handleDanceParty} className={`btn-arcade rounded-xl px-2.5 py-1.5 text-[11px] ${partyTimer > 0 ? 'btn-arcade-pink' : 'btn-arcade-indigo'}`}><PartyPopper className="h-3 w-3" /><span>Party</span></button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Divider */}
        <span className="mx-0.5 h-6 w-px shrink-0 bg-white/15" aria-hidden="true" />

        {/* Zone Quick-Jump Strip */}
        <div className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1">
          {getWorldZones(biome).map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => jumpToZone(z.id)}
              className={`shrink-0 whitespace-nowrap rounded-xl px-2 py-1.5 text-[10.5px] font-extrabold transition sm:px-2.5 sm:text-[11px] ${
                activeZone === z.id ? 'bg-white/22 text-white shadow' : 'text-indigo-200/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {z.short}
            </button>
          ))}
        </div>
      </div>

      {/* FREE STARTER EGG MODAL */}
      {showStarterModal && isFreeStarterEligible && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0a0820]/78 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl border-2 border-amber-300/55 bg-[#181442]/96 p-5 text-center shadow-2xl">
            <button type="button" onClick={() => setShowStarterModal(false)} aria-label="Close" className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-indigo-200/75 hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>
            <span className="inline-flex rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-extrabold uppercase text-emerald-300">Free Welcome Starter</span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">Pick Your First Sprite!</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {STARTER_EGGS.map((egg) => (
                <button key={egg.seriesId} type="button" onClick={() => handleHatchStarter(egg.seriesId, egg.biome)} className={`flex flex-col items-center rounded-2xl border-2 bg-[#100d2a] p-4 transition hover:-translate-y-1 ${egg.ring}`}>
                  <span className="font-display text-sm font-extrabold text-white">{egg.title}</span>
                  <span className="btn-arcade-mint mt-3 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase">Hatch</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* HUNT BOUNTIES & AWARDS FROSTED OVERLAY */}
      <AnimatePresence>
        {bountiesOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#070516]/82 p-3 backdrop-blur-md sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Hunt Bounties and Awards"
          >
            <motion.div
              initial={{ scale: 0.94, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 10, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="relative max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-3xl"
            >
              <button type="button" onClick={() => { playSfx('ui_click'); setBountiesOpen(false); }} aria-label="Close Hunts" className="absolute right-4 top-4 z-10 rounded-xl border border-white/15 bg-[#120e32] p-1.5 text-white hover:bg-white/15">
                <X className="h-4 w-4" />
              </button>
              <HuntBountyPanel
                compact
                onOpenLootBoxes={() => {
                  setBountiesOpen(false);
                  setLootBoxOpen(true);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WANDERING SCRAP MERCHANT DISCOUNT DEAL MODAL */}
      <AnimatePresence>
        {merchantOpen && simRef.current.merchant && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/82 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Wandering Scrap Merchant"
          >
            <motion.div
              initial={{ scale: 0.94, y: 14, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 10, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border-2 border-amber-400/55 bg-[#151138] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-amber-300" />
                  <h3 className="font-display text-lg font-extrabold text-white">Wandering Scrap Merchant</h3>
                </div>
                <button type="button" onClick={() => setMerchantOpen(false)} aria-label="Close" className="rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-indigo-200/80">Limited-time pop-up stall in the Sanctuary · Balance: <strong className="text-amber-300">{wallet?.tokens ?? 0}T</strong></p>

              {merchantMsg && (
                <div className="mt-2.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-1.5 text-center text-xs font-extrabold text-emerald-200">
                  {merchantMsg}
                </div>
              )}

              <div className="mt-3 space-y-2">
                {(() => {
                  const gear = getGearById(simRef.current.merchant?.dealGearId);
                  if (!gear) return null;
                  const salePrice = Math.max(18, Math.round(gear.shopCost * 0.65));
                  const claimed = Boolean(simRef.current.merchant?.dealClaimed);
                  return (
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300/40 bg-[#0f0c29] p-3">
                      <div>
                        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[9.5px] font-extrabold text-amber-200">-35% FLASH GEAR</span>
                        <div className="mt-0.5 font-display text-sm font-extrabold text-white">{gear.name}</div>
                        <div className="text-[10.5px] uppercase text-cyan-300">{gear.slot} · {gear.rarity}</div>
                      </div>
                      <button
                        type="button"
                        disabled={claimed}
                        onClick={() => handleClaimMerchantDeal('gear')}
                        className="btn-arcade btn-arcade-gold shrink-0 rounded-xl px-3.5 py-2 text-xs disabled:opacity-50"
                      >
                        {claimed ? 'Claimed' : `${salePrice}T`}
                      </button>
                    </div>
                  );
                })()}

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-cyan-400/35 bg-[#0f0c29] p-3">
                  <div>
                    <div className="font-display text-sm font-extrabold text-white">Smuggler&apos;s Shard Cache</div>
                    <div className="text-[11px] text-cyan-200">+65 Rare &amp; +30 Standard Key Shards</div>
                  </div>
                  <button type="button" onClick={() => handleClaimMerchantDeal('shards')} className="btn-arcade btn-arcade-cyan shrink-0 rounded-xl px-3.5 py-2 text-xs">
                    40T
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-[#0f0c29] p-3">
                  <div>
                    <div className="font-display text-sm font-extrabold text-white">Expedition Supply Kit</div>
                    <div className="text-[11px] text-emerald-200">+2 Campfires · +2 Medkits · +3 Rations</div>
                  </div>
                  <button type="button" onClick={() => handleClaimMerchantDeal('supplies')} className="btn-arcade btn-arcade-mint shrink-0 rounded-xl px-3.5 py-2 text-xs">
                    22T
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WARDROBE, LOOT BOX, DAILY DROP & GAME THEATER OVERLAYS */}
      <SpriteWardrobeModal open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} initialSpriteId={wardrobeSpriteId} onOpenLootBoxes={() => setLootBoxOpen(true)} />
      <LootBoxModal open={lootBoxOpen} onClose={() => setLootBoxOpen(false)} />
      <DailyDropModal
        open={dailyDropOpen}
        onClose={() => setDailyDropOpen(false)}
        onOpenVault={() => setLootBoxOpen(true)}
      />
      <DailyOpModal
        open={dailyOpModalOpen}
        onClose={() => setDailyOpModalOpen(false)}
        onPlayDailyOp={() => {
          setTheaterDailyOp(true);
          setTheaterGame('deadblock-outpost');
        }}
      />
      <GameTheaterModal
        gameId={theaterGame}
        initialDailyOp={theaterDailyOp}
        onClose={() => {
          setTheaterGame(null);
          setTheaterDailyOp(false);
        }}
      />
    </div>
  );
}
