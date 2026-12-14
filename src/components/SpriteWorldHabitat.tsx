import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Coins,
  Compass,
  Cookie,
  Crosshair,
  Gift,
  Heart,
  Maximize2,
  Megaphone,
  Music,
  PartyPopper,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  CARRIED_ITEM_META,
  PERSONALITY_META,
  RARITY_CONFIG,
  SPRITE_SERIES,
  TRAIT_META,
  getSeriesMeta,
  getShowcaseNeighbors,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
  type SpriteSeriesId,
} from '../lib/sprites';
import {
  computeWorldLayout,
  createWorldSimState,
  resetActorToWander,
  speak,
  stepWorldSimulation,
  type SimActor,
  type WorldBiomeId,
  type WorldLayout,
  type WorldSimState,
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
import SpriteAvatar from './SpriteAvatar';

interface SpriteWorldHabitatProps {
  heroMode?: boolean;
}

interface BiomeMeta {
  id: WorldBiomeId;
  name: string;
  accent: string;
}

const BIOMES: readonly BiomeMeta[] = [
  { id: 'meadow', name: 'Vibe Park', accent: '#34d399' },
  { id: 'arcade', name: 'Arcade', accent: '#38bdf8' },
  { id: 'reef', name: 'Lagoon', accent: '#22d3ee' },
  { id: 'space', name: 'Starlight', accent: '#a855f7' },
];

interface Treat {
  id: number;
  x: number;
  y: number;
  color: string;
  age: number;
}

interface BeachBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  rot: number;
  active: boolean;
}

interface SoapBubble {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
}

interface Boombox {
  x: number;
  y: number;
  active: boolean;
  pulse: number;
}

interface GiftCoin {
  id: number;
  x: number;
  y: number;
  age: number;
  bobPhase: number;
}

interface ShootingStar {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  text?: string;
  confetti?: boolean;
  rot?: number;
}

const FEED_BONUS_KEY = 'vibearcade_world_feed_day';
const COIN_BONUS_KEY = 'vibearcade_world_coin_day_v1';
const MAX_DAILY_WORLD_COINS = 10;
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

const STARTER_EGGS: ReadonlyArray<{
  seriesId: SpriteSeriesId;
  title: string;
  biome: WorldBiomeId;
  colorA: string;
  colorB: string;
  ring: string;
}> = [
  { seriesId: 'ocean', title: 'Ocean Egg', biome: 'reef', colorA: '#22d3ee', colorB: '#0ea5e9', ring: 'border-cyan-400/50 hover:border-cyan-300' },
  { seriesId: 'pets', title: 'Pets Egg', biome: 'meadow', colorA: '#f59e0b', colorB: '#fb7185', ring: 'border-amber-400/50 hover:border-amber-300' },
  { seriesId: 'snacks', title: 'Snacks Egg', biome: 'arcade', colorA: '#ec4899', colorB: '#a855f7', ring: 'border-pink-400/50 hover:border-pink-300' },
];

function readDailyWorldCoins(): number {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = localStorage.getItem(COIN_BONUS_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { day?: string; count?: number };
    return parsed.day === today && typeof parsed.count === 'number' ? parsed.count : 0;
  } catch {
    return 0;
  }
}

function recordDailyWorldCoin(): boolean {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const current = readDailyWorldCoins();
    if (current >= MAX_DAILY_WORLD_COINS) return false;
    localStorage.setItem(COIN_BONUS_KEY, JSON.stringify({ day: today, count: current + 1 }));
    return true;
  } catch {
    return true;
  }
}

export default function SpriteWorldHabitat({ heroMode = false }: SpriteWorldHabitatProps) {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [biome, setBiome] = useState<WorldBiomeId>('meadow');
  const [seriesFilter, setSeriesFilter] = useState<SpriteSeriesId | 'all'>('all');
  const [showNeighbors, setShowNeighbors] = useState(true);
  const [showStarterModal, setShowStarterModal] = useState(false);
  const [muted, setMuted] = useState(false);
  const [selectedSprite, setSelectedSprite] = useState<ArcadeSprite | null>(null);
  const [selectedIsNeighbor, setSelectedIsNeighbor] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState('Strolling around');
  const [partyTimer, setPartyTimer] = useState(0);
  const [feedClaimed, setFeedClaimed] = useState(false);
  const [ballActive, setBallActive] = useState(false);
  const [laserMode, setLaserMode] = useState(false);
  const [boomboxOn, setBoomboxOn] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [coinsFound, setCoinsFound] = useState(0);
  const [liveTicker, setLiveTicker] = useState('✨ Sprites are waking up in Vibe Park...');
  const [tickerCollapsed, setTickerCollapsed] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorsRef = useRef<SimActor[]>([]);
  const simRef = useRef<WorldSimState>(createWorldSimState());
  const treatsRef = useRef<Treat[]>([]);
  const bubblesRef = useRef<SoapBubble[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const coinsRef = useRef<GiftCoin[]>([]);
  const starsRef = useRef<ShootingStar[]>([]);
  const ballRef = useRef<BeachBall>({ x: 200, y: 260, vx: 0, vy: 0, z: 0, vz: 0, rot: 0, active: false });
  const boomboxRef = useRef<Boombox>({ x: 460, y: 310, active: false, pulse: 0 });
  const laserPosRef = useRef<{ x: number; y: number; visible: boolean }>({ x: 460, y: 300, visible: false });
  const laserModeRef = useRef<boolean>(false);

  const dragRef = useRef<{
    actorId: string | null;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    moved: boolean;
  }>({ actorId: null, startX: 0, startY: 0, curX: 0, curY: 0, moved: false });

  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const biomeRef = useRef<WorldBiomeId>(biome);
  const partyRef = useRef<number>(0);
  const mutedRef = useRef<boolean>(muted);
  const feedClaimedRef = useRef<boolean>(feedClaimed);
  const selectedIdRef = useRef<string | null>(null);
  const pendingWelcomeIdRef = useRef<string | null>(null);
  const coinSpawnTimerRef = useRef<number>(11.0);
  const starSpawnTimerRef = useRef<number>(4.5);

  biomeRef.current = biome;
  mutedRef.current = muted;
  feedClaimedRef.current = feedClaimed;
  laserModeRef.current = laserMode;
  selectedIdRef.current = selectedSprite?.id ?? null;

  useEffect(() => {
    setHydrated(true);
    const initialWallet = readWallet();
    setWallet(initialWallet);
    setCoinsFound(readDailyWorldCoins());
    if (!heroMode && canClaimFreeStarter(initialWallet)) {
      setShowStarterModal(true);
    }
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      setFeedClaimed(localStorage.getItem(FEED_BONUS_KEY) === todayKey);
      const arrival = localStorage.getItem(NEW_SPRITE_ARRIVAL_KEY);
      if (arrival && initialWallet.unlocked[arrival]) {
        pendingWelcomeIdRef.current = arrival;
        localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY);
      }
    } catch {}

    const sync = () => {
      const next = readWallet();
      setWallet(next);
      try {
        const arrival = localStorage.getItem(NEW_SPRITE_ARRIVAL_KEY);
        if (arrival && next.unlocked[arrival]) {
          pendingWelcomeIdRef.current = arrival;
          localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY);
        }
      } catch {}
    };
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [heroMode]);

  // Periodically sync selected sprite's live activity text into UI card without unnecessary re-renders
  useEffect(() => {
    if (!selectedSprite) return;
    const timer = window.setInterval(() => {
      const found = actorsRef.current.find((a) => a.sprite.id === selectedSprite.id);
      if (found) {
        setSelectedActivity((prev) => (prev === found.activityText ? prev : found.activityText));
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, [selectedSprite]);

  const roster = useMemo<Array<{ sprite: ArcadeSprite; isNeighbor: boolean }>>(() => {
    if (!hydrated || !wallet) return [];
    const ownedIds = Object.keys(wallet.unlocked);
    const list: Array<{ sprite: ArcadeSprite; isNeighbor: boolean }> = [];
    const seen = new Set<string>();

    for (const id of ownedIds) {
      const sp = getSpriteById(id);
      if (sp && (seriesFilter === 'all' || sp.series === seriesFilter) && !seen.has(sp.id)) {
        seen.add(sp.id);
        list.push({ sprite: sp, isNeighbor: false });
      }
    }

    // Ensure rich emergent group life (pickup soccer, TV+console, hopscotch, tree pranks) when user has < 12 sprites
    if ((heroMode || showNeighbors) && seriesFilter === 'all' && list.length < 12) {
      const neighbors = getShowcaseNeighbors(seen, 12 - list.length);
      for (const n of neighbors) {
        list.push({ sprite: n, isNeighbor: true });
      }
    }
    return list.slice(0, 60);
  }, [wallet, hydrated, seriesFilter, heroMode, showNeighbors]);

  const totalUnlocked = hydrated && wallet ? Object.keys(wallet.unlocked).length : 0;
  const isFreeStarterEligible = hydrated && canClaimFreeStarter(wallet);

  function playChirp(pitchIndex?: number, type: OscillatorType = 'sine', duration = 0.13) {
    if (mutedRef.current || typeof window === 'undefined') return;
    try {
      let ctx = audioCtxRef.current;
      if (!ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        ctx = new AudioCtor();
        audioCtxRef.current = ctx;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const freq =
        PENTATONIC[
          typeof pitchIndex === 'number'
            ? ((pitchIndex % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length
            : Math.floor(Math.random() * PENTATONIC.length)
        ];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.22, now + duration * 0.65);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {}
  }

  function playCoinChime() {
    playChirp(3, 'triangle', 0.1);
    window.setTimeout(() => playChirp(5, 'triangle', 0.18), 85);
  }

  function spawnBurst(x: number, y: number, color: string, symbol?: string, confetti = false) {
    const count = confetti ? 30 : 10;
    const palette = ['#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#a855f7', color];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = (confetti ? 75 : 38) + Math.random() * (confetti ? 135 : 80);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (confetti ? 90 : 28),
        color: confetti ? palette[i % palette.length] : i % 2 === 0 ? color : '#fde047',
        life: 0,
        maxLife: (confetti ? 1.15 : 0.55) + Math.random() * 0.4,
        size: confetti ? 5 + Math.random() * 4 : 3 + Math.random() * 3,
        confetti,
        rot: Math.random() * Math.PI * 2,
      });
    }
    if (symbol) {
      particlesRef.current.push({
        x,
        y: y - 24,
        vx: (Math.random() - 0.5) * 14,
        vy: -42,
        color,
        life: 0,
        maxLife: 1.15,
        size: 13.5,
        text: symbol,
      });
    }
  }

  // Sync actors with active roster
  useEffect(() => {
    const canvas = canvasRef.current;
    const width = canvas ? canvas.clientWidth || 1040 : 1040;
    const height = canvas ? canvas.clientHeight || 540 : 540;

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
        return prev;
      }
      const cols = Math.max(4, Math.ceil(Math.sqrt(Math.max(1, roster.length))));
      const x = 90 + ((idx % cols) + 0.2 + Math.random() * 0.6) * ((width - 180) / cols);
      const y = height * 0.45 + Math.random() * (height * 0.4);
      const speed = 22 + Math.random() * 22;
      const angle = Math.random() * Math.PI * 2;
      return {
        sprite: sp,
        isNeighbor,
        x: Math.max(60, Math.min(width - 60, x)),
        y: Math.max(height * 0.38, Math.min(height - 34, y)),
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
        stateTimer: 0.6 + idx * 0.32,
        maxStateTimer: 2.5,
        cooldowns: {},
        activityText: 'Exploring Vibe Park',
        thoughtIcon: '',
        thoughtTimer: 0,
        emote: '',
        emoteTimer: 0,
        pendingReply: null,
        pendingReplyDelay: 0,
        welcomeTimer: 0,
        size: sp.rarity === 'mythic' ? 68 : sp.rarity === 'legendary' ? 64 : 60,
        eventId: null,
        team: null,
        treeId: null,
        perchId: null,
        wallId: null,
        targetX: x,
        targetY: y,
        targetActorId: null,
        hopSquareIdx: 0,
        hopStepTimer: 0,
        skateDir: 1,
        skateOllieDone: false,
        juggleCount: 0,
        juggleBallY: 0,
        juggleBallVy: 0,
        smokePuffTimer: 0,
        spectateTargetId: null,
        spectateCheerTimer: 0,
      };
    });

    actorsRef.current = nextActors;

    const arrivalId = pendingWelcomeIdRef.current;
    if (arrivalId) {
      const newcomer = nextActors.find((a) => a.sprite.id === arrivalId);
      if (newcomer) {
        pendingWelcomeIdRef.current = null;
        newcomer.x = width * 0.5;
        newcomer.y = height * 0.58;
        newcomer.hopVel = 240;
        newcomer.welcomeTimer = 8.0;
        speak(newcomer, 'Hey everyone!!', 3.4, 'happy');
        setSelectedSprite(newcomer.sprite);
        setSelectedIsNeighbor(false);
        setSelectedActivity('Just arrived in the world!');
        setLiveTicker(`✨ Welcome ${newcomer.sprite.name} to Sprite World!`);
        spawnBurst(newcomer.x, newcomer.y - 36, newcomer.sprite.color, 'WELCOME!', true);
        playChirp(0);
        window.setTimeout(() => playChirp(2), 95);
        window.setTimeout(() => playChirp(4), 190);
      }
    }
  }, [roster]);

  function handleHatchStarter(seriesId: SpriteSeriesId, homeBiome: WorldBiomeId) {
    const result = spinCapsule(seriesId, { freeStarter: true });
    if (!result.ok || !result.sprite) return;
    pendingWelcomeIdRef.current = result.sprite.id;
    try {
      localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY);
    } catch {}
    setShowStarterModal(false);
    setBiome(homeBiome);
    setSeriesFilter('all');
    setWallet(result.wallet);
    setSelectedSprite(result.sprite);
    setSelectedIsNeighbor(false);
  }

  function dropTreatAt(x: number, y: number) {
    const colors = ['#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#a855f7'];
    treatsRef.current.push({
      id: Date.now() + Math.random(),
      x,
      y,
      color: colors[Math.floor(Math.random() * colors.length)],
      age: 0,
    });
    if (treatsRef.current.length > 18) treatsRef.current.shift();
    spawnBurst(x, y, '#fbbf24');
    playChirp(2);

    if (!feedClaimedRef.current && actorsRef.current.length > 0) {
      const updated = awardVibeTokens(15);
      setWallet(updated);
      setFeedClaimed(true);
      feedClaimedRef.current = true;
      try {
        localStorage.setItem(FEED_BONUS_KEY, new Date().toISOString().slice(0, 10));
      } catch {}
      setLiveTicker('🍪 +15 Vibe Tokens · Treats dropped!');
    }
  }

  function handleDropTreatsButton() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 960 : 960;
    const h = canvas ? canvas.clientHeight || 520 : 520;
    for (let i = 0; i < 4; i++) {
      dropTreatAt(120 + Math.random() * (w - 240), h * 0.46 + Math.random() * (h * 0.36));
    }
  }

  function handleTossBeachBall() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 960 : 960;
    const h = canvas ? canvas.clientHeight || 520 : 520;
    ballRef.current = {
      x: w * 0.5 + (Math.random() - 0.5) * 140,
      y: h * 0.58,
      vx: (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 110),
      vy: (Math.random() - 0.5) * 90,
      z: 95,
      vz: 120,
      rot: 0,
      active: true,
    };
    setBallActive(true);
    playChirp(4, 'triangle');
    setLiveTicker('🏖️ Beach ball tossed into the park!');
  }

  function handleToggleLaser() {
    setLaserMode((prev) => {
      const next = !prev;
      if (next) {
        setLiveTicker('🔴 Laser pointer on — sweep cursor!');
        playChirp(5, 'sine', 0.08);
      } else {
        laserPosRef.current.visible = false;
        setLiveTicker('Laser pointer off');
      }
      return next;
    });
  }

  function handleToggleBoombox() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 960 : 960;
    const h = canvas ? canvas.clientHeight || 520 : 520;
    setBoomboxOn((prev) => {
      const next = !prev;
      boomboxRef.current = { x: w * 0.5, y: h * 0.72, active: next, pulse: 0 };
      if (next) {
        playChirp(0, 'triangle');
        window.setTimeout(() => playChirp(2, 'triangle'), 90);
        window.setTimeout(() => playChirp(4, 'triangle'), 180);
        setLiveTicker('📻 Boombox cranked — instant jam!');
        for (const a of actorsRef.current) {
          if (a.state !== 'tree_perch') {
            speak(a, Math.random() > 0.5 ? 'Turn it up!' : 'My jam!!', 2.0, 'happy');
            a.hopVel = 140;
          }
        }
      } else {
        setLiveTicker('Boombox packed away');
      }
      return next;
    });
  }

  function handleBlowBubbles() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 960 : 960;
    const h = canvas ? canvas.clientHeight || 520 : 520;
    for (let i = 0; i < 9; i++) {
      bubblesRef.current.push({
        id: Date.now() + Math.random() + i,
        x: 90 + Math.random() * (w - 180),
        y: h * 0.45 + Math.random() * (h * 0.38),
        vx: (Math.random() - 0.5) * 48,
        vy: -24 - Math.random() * 28,
        r: 13 + Math.random() * 9,
        age: 0,
      });
    }
    if (bubblesRef.current.length > 20) bubblesRef.current.splice(0, bubblesRef.current.length - 20);
    playChirp(5, 'sine');
    setLiveTicker('🫧 Bubbles floating across the park!');
  }

  function handleWhistleGather() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 960 : 960;
    const h = canvas ? canvas.clientHeight || 520 : 520;
    const layout = computeWorldLayout(w, h, biomeRef.current);
    simRef.current.events = [];
    playChirp(3, 'sine', 0.12);
    window.setTimeout(() => playChirp(5, 'sine', 0.16), 110);
    for (const a of actorsRef.current) {
      resetActorToWander(a, layout, 'Running to roll call!');
      a.state = 'happy';
      a.stateTimer = 2.0;
      const dx = w * 0.5 + (Math.random() - 0.5) * 150 - a.x;
      const dy = h * 0.62 + (Math.random() - 0.5) * 80 - a.y;
      const d = Math.hypot(dx, dy) || 1;
      a.vx = (dx / d) * 135;
      a.vy = (dy / d) * 135;
      a.hopVel = 155 + Math.random() * 50;
      speak(a, Math.random() > 0.5 ? 'Coming!!' : 'Roll call!', 1.8, 'happy');
    }
    setLiveTicker('📣 Squad gathered in the center!');
  }

  function handleDanceParty() {
    partyRef.current = 6.5;
    setPartyTimer(6.5);
    setLiveTicker('🎉 Dance Party across the whole world!');
    playChirp(0);
    window.setTimeout(() => playChirp(2), 110);
    window.setTimeout(() => playChirp(4), 220);
    for (const actor of actorsRef.current) {
      actor.hopVel = 165 + Math.random() * 80;
      speak(actor, Math.random() > 0.5 ? 'Groove time!' : 'Let’s dance!', 2.4, 'happy');
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (laserModeRef.current) {
      laserPosRef.current = { x: px, y: py, visible: true };
      return;
    }

    // 1. Pop Bubbles
    for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
      const b = bubblesRef.current[i];
      if (Math.hypot(px - b.x, py - b.y) <= b.r + 12) {
        bubblesRef.current.splice(i, 1);
        spawnBurst(b.x, b.y, '#67e8f9', 'POP!');
        playChirp(5, 'sine', 0.08);
        return;
      }
    }

    // 2. Collect Gift Coins
    for (let i = coinsRef.current.length - 1; i >= 0; i--) {
      const c = coinsRef.current[i];
      if (Math.hypot(px - c.x, py - c.y) <= 24) {
        coinsRef.current.splice(i, 1);
        const eligible = recordDailyWorldCoin();
        if (eligible) {
          const updated = awardVibeTokens(5);
          setWallet(updated);
          setCoinsFound(readDailyWorldCoins());
          spawnBurst(c.x, c.y, '#fbbf24', '+5T!', true);
          setLiveTicker('🪙 +5 Vibe Tokens collected!');
        } else {
          spawnBurst(c.x, c.y, '#fbbf24', '★');
          setLiveTicker('✨ Sparkle gift claimed!');
        }
        playCoinChime();
        return;
      }
    }

    // 3. Shooting Stars in Starlight
    if (biomeRef.current === 'space') {
      for (let i = starsRef.current.length - 1; i >= 0; i--) {
        const st = starsRef.current[i];
        if (Math.hypot(px - st.x, py - st.y) <= 34) {
          starsRef.current.splice(i, 1);
          const eligible = recordDailyWorldCoin();
          if (eligible) {
            const updated = awardVibeTokens(5);
            setWallet(updated);
            setCoinsFound(readDailyWorldCoins());
            spawnBurst(st.x, st.y, '#fde047', '+5T WISH!', true);
            setLiveTicker('🌠 Shooting star caught! +5 Tokens');
          } else {
            spawnBurst(st.x, st.y, '#fde047', 'WISH ★', true);
          }
          playCoinChime();
          return;
        }
      }
    }

    // 4. Beach Ball boop
    if (ballRef.current.active) {
      const b = ballRef.current;
      if (Math.hypot(px - b.x, py - (b.y - b.z)) <= 28) {
        b.vx = (Math.random() - 0.5) * 320;
        b.vy = (Math.random() - 0.5) * 180;
        b.vz = 210;
        spawnBurst(b.x, b.y - b.z, '#38bdf8', 'BOOP!');
        playChirp(5, 'triangle');
        return;
      }
    }

    // 5. Hit-test Sprites (for click-inspect, pet, or drag!)
    const sorted = [...actorsRef.current].sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      const dx = px - actor.x;
      const dy = py - (actor.y - actor.hopHeight - actor.size * 0.36);
      if (Math.hypot(dx, dy) <= actor.size * 0.58) {
        canvas.setPointerCapture?.(e.pointerId);
        dragRef.current = {
          actorId: actor.sprite.id,
          startX: px,
          startY: py,
          curX: px,
          curY: py,
          moved: false,
        };
        return;
      }
    }

    // Drop a treat where clicked on empty ground
    if (actorsRef.current.length > 0) {
      dropTreatAt(px, Math.max(rect.height * 0.36, Math.min(rect.height - 26, py)));
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (laserModeRef.current) {
      laserPosRef.current = { x: px, y: py, visible: true };
      return;
    }

    const drag = dragRef.current;
    if (!drag.actorId) return;
    drag.curX = px;
    drag.curY = py;
    if (!drag.moved && Math.hypot(px - drag.startX, py - drag.startY) > 7) {
      drag.moved = true;
      const actor = actorsRef.current.find((a) => a.sprite.id === drag.actorId);
      if (actor) {
        actor.eventId = null;
        actor.perchId = null;
        actor.treeId = null;
        actor.wallId = null;
        actor.team = null;
        actor.activityText = 'Being carried!';
        speak(actor, 'Whoa! Put me down!', 1.5, 'surprised');
        playChirp(3);
      }
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag.actorId) return;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture?.(e.pointerId);
      } catch {}
    }
    const actor = actorsRef.current.find((a) => a.sprite.id === drag.actorId);
    const wasMoved = drag.moved;
    const dropX = drag.curX;
    const dropY = drag.curY;
    dragRef.current.actorId = null;
    dragRef.current.moved = false;

    if (!actor || !canvas) return;
    const w = canvas.clientWidth || 960;
    const h = canvas.clientHeight || 520;
    const layout = computeWorldLayout(w, h, biomeRef.current);

    // Click (not dragged) -> Inspect sprite + gentle pet without breaking their cool ongoing match/climb!
    if (!wasMoved) {
      if (actor.state !== 'tree_perch') actor.hopVel = Math.max(actor.hopVel, 145);
      spawnBurst(actor.x, actor.y - actor.size * 0.45, actor.sprite.color, '♥');
      playChirp();
      setPetCount((c) => c + 1);
      setSelectedSprite(actor.sprite);
      setSelectedIsNeighbor(actor.isNeighbor);
      setSelectedActivity(actor.activityText);
      return;
    }

    // Dropped onto a climbable tree canopy -> Perch right on a branch!
    setSelectedSprite(actor.sprite);
    setSelectedIsNeighbor(actor.isNeighbor);
    for (const tree of layout.trees) {
      if (Math.hypot(dropX - tree.x, dropY - (tree.trunkTopY + 12)) < tree.canopyR + 24) {
        const perch = tree.perches[0];
        actor.x = perch.x;
        actor.y = perch.y;
        actor.vx = 0;
        actor.vy = 0;
        actor.state = 'tree_perch';
        actor.treeId = tree.id;
        actor.perchId = perch.id;
        actor.stateTimer = 7.5;
        actor.maxStateTimer = 7.5;
        actor.activityText = 'Perched on a tree branch';
        setSelectedActivity(actor.activityText);
        speak(actor, 'Best seat up here!', 2.0, 'happy');
        spawnBurst(perch.x, perch.y, '#34d399', '🌳');
        playChirp(4);
        return;
      }
    }

    actor.x = Math.max(46, Math.min(w - 46, dropX));
    actor.y = Math.max(layout.minY, Math.min(layout.maxY, dropY));
    actor.hopHeight = 16;
    actor.hopVel = 120;
    resetActorToWander(actor, layout, 'Stuck the landing!');
    setSelectedActivity(actor.activityText);
    speak(actor, 'Stuck the landing!', 1.8, 'happy');
    spawnBurst(actor.x, actor.y - 16, actor.sprite.color);
    playChirp(4);
  }

  function handleFullscreen() {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
  }

  function handleEquipSelected() {
    if (!selectedSprite) return;
    const updated = equipSprite(selectedSprite.id);
    setWallet(updated);
    setLiveTicker(`⭐ Equipped ${selectedSprite.name} as game sidekick!`);
  }

  function handleGiftFavoriteItem() {
    if (!selectedSprite) return;
    const target = actorsRef.current.find((a) => a.sprite.id === selectedSprite.id);
    if (!target) return;
    target.hopVel = 240;
    speak(
      target,
      `MY FAVE ${selectedSprite.favoriteItem.split(' ').slice(-1)[0].toUpperCase()}!!`,
      2.6,
      'happy'
    );
    spawnBurst(target.x, target.y - target.size * 0.5, '#fbbf24', '♥ FAVE!', true);
    playChirp(0);
    window.setTimeout(() => playChirp(2), 90);
    window.setTimeout(() => playChirp(4), 180);
    setPetCount((c) => c + 1);
    setLiveTicker(`🎁 Gifted ${selectedSprite.favoriteItem} to ${selectedSprite.name}!`);
  }

  // =========================================================================
  // MAIN 60FPS EMERGENT SPRITE WORLD CANVAS ENGINE
  // =========================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const ambients = Array.from({ length: 38 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + (i % 4) * 0.8,
      speed: 0.015 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
    }));

    function drawWorldBackdropAndZones(layout: WorldLayout, t: number, party: number, sim: WorldSimState) {
      const { w, h, biome: b, turf, pavement, walls, benches, trees } = layout;

      // 1. SKY & BASE GROUND BY BIOME
      if (b === 'meadow') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#171344');
        bg.addColorStop(0.36, '#233268');
        bg.addColorStop(0.42, '#1c6348');
        bg.addColorStop(1, '#144938');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Twilight crescent moon
        const mx = w * 0.84, my = h * 0.14;
        const mHalo = ctx!.createRadialGradient(mx, my, 8, mx, my, 68);
        mHalo.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
        mHalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx!.fillStyle = mHalo;
        ctx!.beginPath();
        ctx!.arc(mx, my, 68, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#fef08a';
        ctx!.beginPath();
        ctx!.arc(mx, my, 18, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#1b1d52';
        ctx!.beginPath();
        ctx!.arc(mx + 7, my - 3, 16, 0, Math.PI * 2);
        ctx!.fill();

        // Cozy string lights strung across top
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1.4;
        ctx!.beginPath();
        ctx!.moveTo(0, 22);
        ctx!.quadraticCurveTo(w * 0.5, 56, w, 22);
        ctx!.stroke();
        const lCols = ['#fbbf24', '#fb7185', '#34d399', '#38bdf8', '#f472b6'];
        for (let l = 1; l <= 11; l++) {
          const u = l / 12;
          const lx = u * w;
          const ly = (1 - u) * (1 - u) * 22 + 2 * (1 - u) * u * 56 + u * u * 22 + 5;
          ctx!.fillStyle = lCols[l % lCols.length];
          ctx!.beginPath();
          ctx!.arc(lx, ly, 4.2, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Distant silhouette hills
        ctx!.fillStyle = '#17483d';
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.4);
        ctx!.quadraticCurveTo(w * 0.25, h * 0.29, w * 0.52, h * 0.38);
        ctx!.quadraticCurveTo(w * 0.78, h * 0.31, w, h * 0.38);
        ctx!.lineTo(w, h * 0.46);
        ctx!.lineTo(0, h * 0.46);
        ctx!.closePath();
        ctx!.fill();
      } else if (b === 'arcade') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#160f38');
        bg.addColorStop(0.4, '#24195a');
        bg.addColorStop(1, '#121238');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Neon perspective floor grid
        ctx!.strokeStyle = party > 0 ? 'rgba(244, 114, 182, 0.32)' : 'rgba(56, 189, 248, 0.18)';
        ctx!.lineWidth = 1.1;
        const horizon = h * 0.37;
        for (let row = 0; row <= 7; row++) {
          const y = horizon + Math.pow(row / 7, 1.45) * (h - horizon);
          ctx!.beginPath();
          ctx!.moveTo(0, y);
          ctx!.lineTo(w, y);
          ctx!.stroke();
        }
        for (let c = -12; c <= 12; c++) {
          ctx!.beginPath();
          ctx!.moveTo(w / 2 + c * 36, horizon);
          ctx!.lineTo(w / 2 + c * 155, h);
          ctx!.stroke();
        }
      } else if (b === 'reef') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#086788');
        bg.addColorStop(0.48, '#0a3d6b');
        bg.addColorStop(1, '#0c274d');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);
        for (let i = 0; i < 5; i++) {
          const bx = w * (0.1 + i * 0.2) + Math.sin(t * 0.5 + i) * 18;
          const beam = ctx!.createLinearGradient(bx, 0, bx + 42, h * 0.8);
          beam.addColorStop(0, 'rgba(103, 232, 249, 0.22)');
          beam.addColorStop(1, 'rgba(103, 232, 249, 0)');
          ctx!.fillStyle = beam;
          ctx!.beginPath();
          ctx!.moveTo(bx - 16, 0);
          ctx!.lineTo(bx + 26, 0);
          ctx!.lineTo(bx + 88, h * 0.82);
          ctx!.lineTo(bx - 28, h * 0.82);
          ctx!.closePath();
          ctx!.fill();
        }
      } else {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f0a2a');
        bg.addColorStop(0.5, '#201352');
        bg.addColorStop(1, '#121036');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);
        for (const st of ambients) {
          const alpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.2 + st.phase));
          ctx!.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(st.x * w, st.y * h * 0.42, st.r * 0.85, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // 2. OPEN TURF / PICKUP SPORTS FIELD ZONE (Clearly readable center meadow/arena!)
      ctx!.save();
      ctx!.fillStyle =
        b === 'meadow'
          ? 'rgba(34, 197, 94, 0.24)'
          : b === 'arcade'
            ? 'rgba(52, 211, 153, 0.12)'
            : b === 'reef'
              ? 'rgba(56, 189, 248, 0.14)'
              : 'rgba(168, 85, 247, 0.14)';
      ctx!.strokeStyle =
        b === 'meadow' ? 'rgba(134, 239, 172, 0.22)' : 'rgba(255, 255, 255, 0.14)';
      ctx!.lineWidth = 1.5;
      ctx!.beginPath();
      ctx!.roundRect(turf.xMin, turf.yMin, turf.xMax - turf.xMin, turf.yMax - turf.yMin, 24);
      ctx!.fill();
      ctx!.stroke();
      // Subtle mowed turf stripes in Vibe Park
      if (b === 'meadow') {
        ctx!.fillStyle = 'rgba(255, 255, 255, 0.035)';
        const stripeW = (turf.xMax - turf.xMin) / 6;
        for (let s = 0; s < 6; s += 2) {
          ctx!.fillRect(turf.xMin + s * stripeW + 8, turf.yMin + 4, stripeW - 4, turf.yMax - turf.yMin - 8);
        }
      }
      ctx!.restore();

      // 3. FLAT PAVEMENT / SIDEWALK STRIP (For Chalk Hopscotch & Skateboard Ollies!)
      ctx!.save();
      const pavGrad = ctx!.createLinearGradient(0, pavement.yMin, 0, pavement.yMax + 14);
      if (b === 'meadow') {
        pavGrad.addColorStop(0, '#475569');
        pavGrad.addColorStop(1, '#334155');
      } else if (b === 'arcade') {
        pavGrad.addColorStop(0, '#2e2560');
        pavGrad.addColorStop(1, '#1e1846');
      } else if (b === 'reef') {
        pavGrad.addColorStop(0, '#255c7a');
        pavGrad.addColorStop(1, '#1a425b');
      } else {
        pavGrad.addColorStop(0, '#312b5a');
        pavGrad.addColorStop(1, '#1f1b3f');
      }
      ctx!.fillStyle = pavGrad;
      ctx!.fillRect(0, pavement.yMin, w, h - pavement.yMin);
      // Bright top curb line
      ctx!.fillStyle = 'rgba(226, 232, 240, 0.34)';
      ctx!.fillRect(0, pavement.yMin, w, 3.5);
      // Concrete sidewalk expansion seams
      ctx!.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx!.lineWidth = 1.5;
      for (let sx = 72; sx < w; sx += 96) {
        ctx!.beginPath();
        ctx!.moveTo(sx, pavement.yMin + 3);
        ctx!.lineTo(sx - 12, h);
        ctx!.stroke();
      }
      ctx!.restore();

      // 4. CHILL LOUNGE WALLS & PARK BENCHES (Back edge!)
      for (const wall of walls) {
        ctx!.save();
        const wx = wall.x - 28;
        const wy = wall.y - 44;
        ctx!.fillStyle = b === 'meadow' ? '#4c344a' : '#262052';
        ctx!.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx!.lineWidth = 1.6;
        ctx!.beginPath();
        ctx!.roundRect(wx, wy, 56, 46, 6);
        ctx!.fill();
        ctx!.stroke();
        // Brick lines / subtle neon strip
        ctx!.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx!.lineWidth = 1;
        for (let r = 1; r <= 3; r++) {
          ctx!.beginPath();
          ctx!.moveTo(wx + 3, wy + r * 11);
          ctx!.lineTo(wx + 53, wy + r * 11);
          ctx!.stroke();
        }
        ctx!.fillStyle = b === 'meadow' ? 'rgba(251, 191, 36, 0.5)' : 'rgba(56, 189, 248, 0.6)';
        ctx!.fillRect(wx + 6, wy + 4, 44, 3);
        ctx!.restore();
      }

      for (const bench of benches) {
        ctx!.save();
        const bx = bench.x;
        const by = bench.y;
        // Shadow
        ctx!.fillStyle = 'rgba(0,0,0,0.32)';
        ctx!.beginPath();
        ctx!.ellipse(bx, by + 10, 38, 6, 0, 0, Math.PI * 2);
        ctx!.fill();
        // Legs
        ctx!.fillStyle = '#1e293b';
        ctx!.fillRect(bx - 28, by - 4, 5, 14);
        ctx!.fillRect(bx + 23, by - 4, 5, 14);
        // Backrest & seat planks
        ctx!.fillStyle = b === 'meadow' ? '#b45309' : '#3b2d7a';
        ctx!.strokeStyle = b === 'meadow' ? '#fbbf24' : '#38bdf8';
        ctx!.lineWidth = 1.2;
        ctx!.beginPath();
        ctx!.roundRect(bx - 34, by - 19, 68, 10, 3);
        ctx!.roundRect(bx - 36, by - 6, 72, 9, 3);
        ctx!.fill();
        ctx!.stroke();
        ctx!.restore();
      }

      // 5. CLIMBABLE TREES WITH BRANCH PERCHES & SHADE SPOTS!
      for (const tree of trees) {
        const shakeAmt = sim.treeShake[tree.id] ? Math.sin(t * 36) * 4.5 : 0;
        ctx!.save();
        // Dappled shade underneath
        ctx!.fillStyle = 'rgba(6, 12, 24, 0.34)';
        ctx!.beginPath();
        ctx!.ellipse(tree.x + 4, tree.baseY + 10, 48, 15, 0, 0, Math.PI * 2);
        ctx!.fill();

        // Trunk + Outstretched Perch Branches
        ctx!.fillStyle = b === 'arcade' ? '#312e81' : b === 'reef' ? '#0e7490' : b === 'space' ? '#3b0764' : '#78350f';
        ctx!.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.moveTo(tree.x - 13, tree.baseY + 8);
        ctx!.lineTo(tree.x - 9 + shakeAmt * 0.4, tree.trunkTopY + 14);
        ctx!.lineTo(tree.x + 9 + shakeAmt * 0.4, tree.trunkTopY + 14);
        ctx!.lineTo(tree.x + 13, tree.baseY + 8);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();

        // Visible branch arms under perches
        ctx!.strokeStyle = b === 'meadow' ? '#92400e' : '#4f46e5';
        ctx!.lineWidth = 7;
        ctx!.lineCap = 'round';
        for (const perch of tree.perches) {
          ctx!.beginPath();
          ctx!.moveTo(tree.x + shakeAmt * 0.5, tree.trunkTopY + 26);
          ctx!.lineTo(perch.x + shakeAmt, perch.y + 8);
          ctx!.stroke();
        }

        // Lush Multi-Blob Leaf Canopy
        const c1 = b === 'meadow' ? '#16a34a' : b === 'arcade' ? '#0ea5e9' : b === 'reef' ? '#14b8a6' : '#7c3aed';
        const c2 = b === 'meadow' ? '#22c55e' : b === 'arcade' ? '#34d399' : b === 'reef' ? '#22d3ee' : '#a855f7';
        const c3 = b === 'meadow' ? '#4ade80' : b === 'arcade' ? '#67e8f9' : b === 'reef' ? '#67e8f9' : '#e879f9';

        const cx = tree.x + shakeAmt;
        const cy = tree.trunkTopY - 8;
        ctx!.fillStyle = c1;
        ctx!.beginPath();
        ctx!.arc(cx - 26, cy + 12, 30, 0, Math.PI * 2);
        ctx!.arc(cx + 26, cy + 12, 30, 0, Math.PI * 2);
        ctx!.arc(cx, cy - 10, 34, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.fillStyle = c2;
        ctx!.beginPath();
        ctx!.arc(cx - 18, cy + 2, 24, 0, Math.PI * 2);
        ctx!.arc(cx + 18, cy + 4, 24, 0, Math.PI * 2);
        ctx!.arc(cx, cy - 14, 26, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.fillStyle = c3;
        ctx!.globalAlpha = 0.45;
        ctx!.beginPath();
        ctx!.arc(cx - 10, cy - 16, 15, 0, Math.PI * 2);
        ctx!.arc(cx + 14, cy - 6, 12, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.restore();
      }

      // Ambient fireflies in Vibe Park
      if (b === 'meadow') {
        for (const ff of ambients.slice(0, 16)) {
          const fx2 = ((ff.x + Math.sin(t * 0.45 + ff.phase) * 0.05 + 1) % 1) * w;
          const fy2 = ((ff.y * 0.65 + Math.cos(t * 0.5 + ff.phase) * 0.03 + 1) % 0.72) * h;
          ctx!.fillStyle = `rgba(253, 224, 71, ${(0.22 + 0.72 * (0.5 + 0.5 * Math.sin(t * 3 + ff.phase))).toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(fx2, fy2, ff.r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // 6. NUMBERED CHALK HOPSCOTCH GRID (ON FLAT SIDEWALK!)
      if (sim.hopscotch) {
        const g = sim.hopscotch;
        const fade = g.life > g.maxLife - 3 ? Math.max(0, (g.maxLife - g.life) / 3) : 1;
        ctx!.save();
        ctx!.globalAlpha = 0.88 * fade;
        const chalkCols = ['#fef08a', '#bae6fd', '#fbcfe8', '#bbf7d0'];
        for (const sq of g.squares) {
          ctx!.strokeStyle = chalkCols[sq.num % chalkCols.length];
          ctx!.lineWidth = 2;
          ctx!.fillStyle = 'rgba(255, 255, 255, 0.09)';
          ctx!.beginPath();
          ctx!.roundRect(sq.x - 10, sq.y - 10, 20, 20, 3);
          ctx!.fill();
          ctx!.stroke();
          ctx!.fillStyle = '#ffffff';
          ctx!.font = '800 10px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(String(sq.num), sq.x, sq.y + 0.5);
        }
        ctx!.restore();
      }

      // 7. ACTIVE WORLD EVENT PROPS (PICKUP PITCH CONES/GOALS, TV+CONSOLE, BOOMBOX JAM)
      for (const ev of sim.events) {
        if (ev.kind === 'pickup_sport') {
          const lx = ev.cx - ev.halfW;
          const rx = ev.cx + ev.halfW;
          const ty = ev.cy - ev.halfH;
          const by = ev.cy + ev.halfH;

          ctx!.save();
          // White chalk pitch markings
          ctx!.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx!.lineWidth = 1.8;
          ctx!.setLineDash([6, 4]);
          ctx!.strokeRect(lx, ty, ev.halfW * 2, ev.halfH * 2);
          ctx!.setLineDash([]);
          ctx!.beginPath();
          ctx!.moveTo(ev.cx, ty);
          ctx!.lineTo(ev.cx, by);
          ctx!.stroke();
          ctx!.beginPath();
          ctx!.arc(ev.cx, ev.cy, 22, 0, Math.PI * 2);
          ctx!.stroke();

          // Makeshift bright orange cones at 4 corners + mini goalposts!
          const conePts = [
            [lx, ty],
            [rx, ty],
            [lx, by],
            [rx, by],
          ];
          for (const [cxp, cyp] of conePts) {
            ctx!.fillStyle = '#f97316';
            ctx!.beginPath();
            ctx!.moveTo(cxp, cyp - 10);
            ctx!.lineTo(cxp - 6, cyp + 3);
            ctx!.lineTo(cxp + 6, cyp + 3);
            ctx!.closePath();
            ctx!.fill();
            ctx!.fillStyle = '#fff';
            ctx!.fillRect(cxp - 3, cyp - 4, 6, 2);
          }

          // Mini goals / Endzone pylons
          for (const [gx, col] of [
            [lx, '#22d3ee'],
            [rx, '#f472b6'],
          ] as const) {
            ctx!.strokeStyle = col;
            ctx!.lineWidth = 3;
            ctx!.beginPath();
            ctx!.moveTo(gx, ev.cy - 24);
            ctx!.lineTo(gx + (gx === lx ? -10 : 10), ev.cy - 24);
            ctx!.lineTo(gx + (gx === lx ? -10 : 10), ev.cy + 24);
            ctx!.lineTo(gx, ev.cy + 24);
            ctx!.stroke();
          }

          // Temporary Floating Mini Scoreboard!
          const sbW = 148;
          const sbX = ev.cx - sbW / 2;
          const sbY = ty - 34;
          ctx!.fillStyle = 'rgba(15, 12, 41, 0.92)';
          ctx!.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx!.lineWidth = 1.5;
          ctx!.beginPath();
          ctx!.roundRect(sbX, sbY, sbW, 24, 12);
          ctx!.fill();
          ctx!.stroke();
          ctx!.font = '900 11px "Plus Jakarta Sans", sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillStyle = '#22d3ee';
          ctx!.fillText(`CYAN ${ev.scoreA}`, ev.cx - 34, sbY + 12.5);
          ctx!.fillStyle = '#fde047';
          ctx!.fillText(ev.sport === 'soccer' ? '⚽' : '🏈', ev.cx, sbY + 12.5);
          ctx!.fillStyle = '#f472b6';
          ctx!.fillText(`${ev.scoreB} PINK`, ev.cx + 34, sbY + 12.5);

          if (ev.goalBannerTimer > 0) {
            ctx!.fillStyle = '#fef08a';
            ctx!.font = '900 15px "Plus Jakarta Sans", sans-serif';
            ctx!.fillText(ev.goalBanner, ev.cx, sbY - 12);
          }

          // Match Ball!
          ctx!.fillStyle = 'rgba(0,0,0,0.35)';
          ctx!.beginPath();
          ctx!.ellipse(ev.ballX, ev.ballY + 5, 8, 3, 0, 0, Math.PI * 2);
          ctx!.fill();
          const bDrawY = ev.ballY - ev.ballZ - 4;
          if (ev.sport === 'soccer') {
            ctx!.fillStyle = '#ffffff';
            ctx!.strokeStyle = '#0f172a';
            ctx!.lineWidth = 1.6;
            ctx!.beginPath();
            ctx!.arc(ev.ballX, bDrawY, 7.5, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
            ctx!.fillStyle = '#0f172a';
            ctx!.beginPath();
            ctx!.arc(ev.ballX, bDrawY, 2.5, 0, Math.PI * 2);
            ctx!.fill();
          } else {
            ctx!.fillStyle = '#9a3412';
            ctx!.strokeStyle = '#fde68a';
            ctx!.lineWidth = 1.4;
            ctx!.beginPath();
            ctx!.ellipse(ev.ballX, bDrawY, 9, 5.5, -0.25, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
            ctx!.strokeStyle = '#fff';
            ctx!.lineWidth = 1.2;
            ctx!.beginPath();
            ctx!.moveTo(ev.ballX - 3, bDrawY - 1);
            ctx!.lineTo(ev.ballX + 3, bDrawY + 1);
            ctx!.stroke();
          }
          ctx!.restore();
        } else if (ev.kind === 'tv_console' && ev.phase !== 'approach') {
          // Drawn Retro CRT TV + Game Console with Flickering Screen Glow & Controller Cords!
          ctx!.save();
          const glow = ctx!.createRadialGradient(ev.x, ev.y, 4, ev.x, ev.y, 68);
          glow.addColorStop(0, `hsla(${ev.screenHue}, 95%, 65%, 0.45)`);
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx!.fillStyle = glow;
          ctx!.beginPath();
          ctx!.arc(ev.x, ev.y, 68, 0, Math.PI * 2);
          ctx!.fill();

          // Rabbit-ear antennas
          ctx!.strokeStyle = '#cbd5e1';
          ctx!.lineWidth = 1.6;
          ctx!.beginPath();
          ctx!.moveTo(ev.x - 4, ev.y - 26);
          ctx!.lineTo(ev.x - 14, ev.y - 38);
          ctx!.moveTo(ev.x + 4, ev.y - 26);
          ctx!.lineTo(ev.x + 14, ev.y - 38);
          ctx!.stroke();

          // Retro CRT Body
          ctx!.fillStyle = '#1e293b';
          ctx!.strokeStyle = '#94a3b8';
          ctx!.lineWidth = 1.8;
          ctx!.beginPath();
          ctx!.roundRect(ev.x - 20, ev.y - 26, 40, 28, 5);
          ctx!.fill();
          ctx!.stroke();

          // Flickering Game Screen
          ctx!.fillStyle = `hsl(${ev.screenHue}, 90%, 62%)`;
          ctx!.fillRect(ev.x - 16, ev.y - 22, 28, 19);
          // Moving pixel game sprites inside CRT!
          ctx!.fillStyle = '#ffffff';
          ctx!.fillRect(ev.x - 12 + Math.sin(t * 14) * 6, ev.y - 16, 4, 4);
          ctx!.fillStyle = '#fef08a';
          ctx!.fillRect(ev.x + 2 + Math.cos(t * 12) * 5, ev.y - 12, 4, 4);

          // Console Deck & Controller Cords
          ctx!.fillStyle = '#312e81';
          ctx!.strokeStyle = '#a855f7';
          ctx!.lineWidth = 1.4;
          ctx!.beginPath();
          ctx!.roundRect(ev.x - 12, ev.y + 4, 24, 9, 3);
          ctx!.fill();
          ctx!.stroke();
          ctx!.strokeStyle = '#94a3b8';
          ctx!.lineWidth = 1.2;
          ctx!.beginPath();
          ctx!.moveTo(ev.x - 8, ev.y + 9);
          ctx!.quadraticCurveTo(ev.x - 18, ev.y + 18, ev.x - 24, ev.y + 12);
          ctx!.moveTo(ev.x + 8, ev.y + 9);
          ctx!.quadraticCurveTo(ev.x + 18, ev.y + 18, ev.x + 24, ev.y + 12);
          ctx!.stroke();
          ctx!.restore();
        } else if (ev.kind === 'boombox_jam') {
          const pulse = Math.abs(Math.sin(t * 9));
          ctx!.save();
          ctx!.translate(ev.x, ev.y);
          const rr = 22 + ((t * 50) % 42);
          ctx!.strokeStyle = `rgba(244, 114, 182, ${Math.max(0, 0.55 - ((t * 50) % 42) / 76)})`;
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.ellipse(0, 10, rr, rr * 0.34, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.scale(1 + pulse * 0.08, 1 - pulse * 0.05);
          ctx!.fillStyle = '#1e1b4b';
          ctx!.strokeStyle = '#f472b6';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.roundRect(-22, -14, 44, 22, 6);
          ctx!.fill();
          ctx!.stroke();
          [-11, 11].forEach((ox) => {
            ctx!.fillStyle = '#0f0c29';
            ctx!.beginPath();
            ctx!.arc(ox, -2, 7 + pulse, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.strokeStyle = '#22d3ee';
            ctx!.lineWidth = 1.4;
            ctx!.stroke();
          });
          ctx!.restore();
        }
      }

      if (party > 0) {
        const spotColors = ['rgba(52,211,153,0.16)', 'rgba(236,72,153,0.16)', 'rgba(56,189,248,0.16)'];
        for (let i = 0; i < 3; i++) {
          const sx = w * (0.2 + i * 0.3) + Math.sin(t * 4 + i * 2) * 80;
          ctx!.fillStyle = spotColors[i];
          ctx!.beginPath();
          ctx!.moveTo(w * (0.2 + i * 0.3), 0);
          ctx!.lineTo(sx - 70, h);
          ctx!.lineTo(sx + 70, h);
          ctx!.closePath();
          ctx!.fill();
        }
      }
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
      const w = canvas!.clientWidth || 1040;
      const h = canvas!.clientHeight || 540;
      if (canvas!.width !== Math.round(w * dpr) || canvas!.height !== Math.round(h * dpr)) {
        canvas!.width = Math.round(w * dpr);
        canvas!.height = Math.round(h * dpr);
      }

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const activeBiome = biomeRef.current;
      const layout = computeWorldLayout(w, h, activeBiome);
      const sim = simRef.current;
      const actors = actorsRef.current;
      const treats = treatsRef.current;
      const bb = boomboxRef.current;
      const ball = ballRef.current;
      const dragId = dragRef.current.moved ? dragRef.current.actorId : null;

      // Check if an explicit user-triggered toy overrides emergent wandering briefly
      const externalToyActive =
        (laserModeRef.current && laserPosRef.current.visible) ||
        partyRef.current > 0 ||
        bb.active;

      // 1. STEP EMERGENT SIMULATION ENGINE!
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
        },
        dragId,
        externalToyActive
      );

      // Handle User Toys (Laser, Treats, Bubbles, Beach Ball, User Boombox, Party, Dragging)
      for (const a of actors) {
        if (dragId === a.sprite.id) {
          a.x = dragRef.current.curX;
          a.y = dragRef.current.curY + a.size * 0.24;
          a.hopHeight = 14;
          a.vx = 0;
          a.vy = 0;
          continue;
        }

        const pMeta = PERSONALITY_META[a.sprite.personality];
        if (laserModeRef.current && laserPosRef.current.visible) {
          const lx = laserPosRef.current.x;
          const ly = Math.max(layout.minY, Math.min(layout.maxY, laserPosRef.current.y));
          const dx = lx - a.x, dy = ly - a.y, dist = Math.hypot(dx, dy) || 1;
          a.faceMood = 'surprised';
          a.activityText = 'Chasing the laser dot!';
          if (dist > 20) {
            const s = 128 * pMeta.speedMult;
            a.vx = (dx / dist) * s;
            a.vy = (dy / dist) * s;
            a.facing = a.vx >= 0 ? 1 : -1;
            a.x += a.vx * dt;
            a.y += a.vy * dt;
          }
        } else if (treats.length > 0 && a.state !== 'tree_perch' && a.state !== 'event') {
          let bestIdx = -1, bestDist = 270;
          for (let ti = 0; ti < treats.length; ti++) {
            const d = Math.hypot(treats[ti].x - a.x, treats[ti].y - a.y);
            if (d < bestDist) { bestDist = d; bestIdx = ti; }
          }
          if (bestIdx !== -1) {
            const tr = treats[bestIdx];
            const dx = tr.x - a.x, dy = tr.y - a.y, dist = Math.hypot(dx, dy) || 1;
            a.vx = (dx / dist) * 105;
            a.vy = (dy / dist) * 105;
            a.facing = a.vx >= 0 ? 1 : -1;
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            if (dist < 22) {
              treats.splice(bestIdx, 1);
              a.hopVel = 210;
              speak(a, 'Yummy!!', 1.7, 'happy');
              spawnBurst(tr.x, tr.y, tr.color, '♥');
              playChirp(4);
            }
          }
        } else if (ball.active && a.state !== 'tree_perch' && a.state !== 'event' && Math.hypot(ball.x - a.x, ball.y - a.y) < 175) {
          const dx = ball.x - a.x, dy = ball.y - a.y, dist = Math.hypot(dx, dy) || 1;
          a.vx = (dx / dist) * 86;
          a.vy = (dy / dist) * 86;
          a.facing = a.vx >= 0 ? 1 : -1;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          if (dist < 26 && ball.z < 28) {
            ball.vx = (dx / dist) * 230 + (Math.random() - 0.5) * 80;
            ball.vy = (dy / dist) * 130 + (Math.random() - 0.5) * 60;
            ball.vz = 170;
            a.hopVel = 155;
            speak(a, 'BOOP!!', 1.3, 'happy');
            spawnBurst(ball.x, ball.y - 10, '#38bdf8');
            playChirp(5, 'triangle');
          }
        } else if (bb.active && a.state !== 'tree_perch') {
          const dx = bb.x - a.x, dy = bb.y - a.y, dist = Math.hypot(dx, dy) || 1;
          if (dist > 82) {
            a.x += (dx / dist) * 65 * dt;
            a.y += (dy / dist) * 65 * dt;
          } else if (a.hopHeight === 0 && Math.random() < dt * 2.8) {
            a.hopVel = 135;
          }
          a.facing = bb.x >= a.x ? 1 : -1;
        } else if (partyRef.current > 0 && a.state !== 'tree_perch') {
          if (a.hopHeight === 0 && Math.random() < dt * 2.6) a.hopVel = 160 + Math.random() * 80;
        }
      }

      // 2. DRAW BACKDROP, INTERACTIVE ZONES & ACTIVE EVENT PROPS
      drawWorldBackdropAndZones(layout, elapsed, partyRef.current, sim);

      // User Boombox Toy
      if (bb.active) {
        bb.pulse = Math.abs(Math.sin(elapsed * 8));
        const sc = 1 + bb.pulse * 0.08;
        ctx!.save();
        ctx!.translate(bb.x, bb.y);
        const rr = 28 + ((elapsed * 55) % 45);
        ctx!.strokeStyle = `rgba(244, 63, 151, ${Math.max(0, 0.55 - ((elapsed * 55) % 45) / 80)})`;
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.ellipse(0, 12, rr, rr * 0.36, 0, 0, Math.PI * 2);
        ctx!.stroke();
        ctx!.scale(sc, 2 - sc);
        ctx!.fillStyle = '#1e1b4b';
        ctx!.strokeStyle = '#f472b6';
        ctx!.lineWidth = 2.2;
        ctx!.beginPath();
        ctx!.roundRect(-28, -18, 56, 30, 7);
        ctx!.fill();
        ctx!.stroke();
        ctx!.restore();
      }

      // Bubbles
      for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
        const b = bubblesRef.current[i];
        b.age += dt;
        b.x += (b.vx + Math.sin(elapsed * 3 + b.id) * 14) * dt;
        b.y += b.vy * dt;
        if (b.age > 9 || b.y < 16) {
          bubblesRef.current.splice(i, 1);
          continue;
        }
        const bgB = ctx!.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 2, b.x, b.y, b.r);
        bgB.addColorStop(0, 'rgba(255,255,255,0.65)');
        bgB.addColorStop(0.55, 'rgba(103, 232, 249, 0.25)');
        bgB.addColorStop(1, 'rgba(244, 114, 182, 0.45)');
        ctx!.fillStyle = bgB;
        ctx!.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx!.lineWidth = 1.4;
        ctx!.beginPath();
        ctx!.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
      }

      // Shooting stars in Starlight
      if (activeBiome === 'space') {
        starSpawnTimerRef.current -= dt;
        if (starSpawnTimerRef.current <= 0 && starsRef.current.length < 2) {
          starSpawnTimerRef.current = 5.5 + Math.random() * 5;
          starsRef.current.push({
            id: Date.now() + Math.random(),
            x: Math.random() * w * 0.55 + 30,
            y: 26 + Math.random() * (h * 0.22),
            vx: 165 + Math.random() * 75,
            vy: 42 + Math.random() * 30,
            life: 0,
            maxLife: 3.4,
          });
        }
        for (let i = starsRef.current.length - 1; i >= 0; i--) {
          const st = starsRef.current[i];
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          if (st.life >= st.maxLife || st.x > w + 40) {
            starsRef.current.splice(i, 1);
            continue;
          }
          const grad = ctx!.createLinearGradient(st.x, st.y, st.x - st.vx * 0.28, st.y - st.vy * 0.28);
          grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 3;
          ctx!.beginPath();
          ctx!.moveTo(st.x, st.y);
          ctx!.lineTo(st.x - st.vx * 0.28, st.y - st.vy * 0.28);
          ctx!.stroke();
        }
      }

      // Thank-You Gift Coins
      if (actors.length > 0 && coinsRef.current.length < 2) {
        coinSpawnTimerRef.current -= dt;
        if (coinSpawnTimerRef.current <= 0) {
          coinSpawnTimerRef.current = 18 + Math.random() * 10;
          const donor = actors[Math.floor(Math.random() * actors.length)];
          if (donor.state !== 'tree_perch') {
            coinsRef.current.push({
              id: Date.now() + Math.random(),
              x: Math.max(56, Math.min(w - 56, donor.x + (Math.random() - 0.5) * 44)),
              y: Math.max(layout.minY + 14, Math.min(layout.maxY - 12, donor.y + 8)),
              age: 0,
              bobPhase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      for (let i = coinsRef.current.length - 1; i >= 0; i--) {
        const c = coinsRef.current[i];
        c.age += dt;
        if (c.age > 18) { coinsRef.current.splice(i, 1); continue; }
        const bob = Math.sin(elapsed * 5 + c.bobPhase) * 4;
        ctx!.fillStyle = '#fbbf24';
        ctx!.strokeStyle = '#fef3c7';
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.arc(c.x, c.y + bob, 11, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#78350f';
        ctx!.font = 'bold 9.5px Inter, sans-serif';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText('+5', c.x, c.y + bob + 0.5);
      }

      // Beach Ball Physics
      if (ball.active) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.vx *= Math.pow(0.58, dt);
        ball.vy *= Math.pow(0.58, dt);
        ball.rot += (ball.vx * dt) / 14;
        ball.z += ball.vz * dt;
        ball.vz -= 520 * dt;
        if (ball.z < 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 40 ? -ball.vz * 0.62 : 0; }
        if (ball.x < 28) { ball.x = 28; ball.vx = Math.abs(ball.vx) * 0.85; }
        else if (ball.x > w - 28) { ball.x = w - 28; ball.vx = -Math.abs(ball.vx) * 0.85; }
        if (ball.y < layout.minY) { ball.y = layout.minY; ball.vy = Math.abs(ball.vy) * 0.85; }
        else if (ball.y > layout.maxY) { ball.y = layout.maxY; ball.vy = -Math.abs(ball.vy) * 0.85; }
        const by = ball.y - ball.z - 8;
        ctx!.save();
        ctx!.translate(ball.x, by);
        ctx!.rotate(ball.rot);
        const segColors = ['#34d399', '#f8fafc', '#f472b6', '#f8fafc', '#38bdf8', '#fbbf24'];
        for (let s = 0; s < 6; s++) {
          ctx!.fillStyle = segColors[s];
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.arc(0, 0, 13, (s * Math.PI) / 3, ((s + 1) * Math.PI) / 3);
          ctx!.closePath();
          ctx!.fill();
        }
        ctx!.restore();
      }

      // Treats
      for (const tr of treats) {
        tr.age += dt;
        const bob = Math.sin(elapsed * 5 + tr.id) * 2.5;
        ctx!.fillStyle = tr.color;
        ctx!.beginPath();
        ctx!.arc(tr.x, tr.y + bob, 6.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = '#fff';
        ctx!.lineWidth = 1.4;
        ctx!.stroke();
      }

      // 3. DRAW DEPTH-SORTED ARTICULATED LIVING SPRITES
      const drawOrder = [...actors].sort((a, b) => {
        // Perched sprites always render cleanly above tree trunks
        const ay = a.state === 'tree_perch' || a.state === 'climb_up' ? a.y + 120 : a.y;
        const by = b.state === 'tree_perch' || b.state === 'climb_up' ? b.y + 120 : b.y;
        return ay - by;
      });

      for (const a of drawOrder) {
        const img = imgCacheRef.current.get(a.sprite.id);
        const grabbed = dragId === a.sprite.id;
        const moving = Math.hypot(a.vx, a.vy) > 6;
        const perched = a.state === 'tree_perch';
        const smoking = a.state === 'smoke_break';
        const skating = a.state === 'skate_ollie';
        const napping = a.state === 'tree_nap' || a.state === 'rest';
        const isGaming = Boolean(a.eventId && sim.events.some((e) => e.id === a.eventId && e.kind === 'tv_console' && e.phase === 'playing'));
        const isDancing = partyRef.current > 0 || bb.active || Boolean(a.eventId && sim.events.some((e) => e.id === a.eventId && e.kind === 'boombox_jam'));

        const treeShakeOffset =
          perched && a.treeId && sim.treeShake[a.treeId] ? Math.sin(elapsed * 36) * 4.5 : 0;
        const drawX = a.x + treeShakeOffset;
        const bobOffset = grabbed || perched || smoking
          ? 0
          : napping
            ? Math.sin(a.phase * 0.6) * 1.1
            : Math.abs(Math.sin(a.phase)) * (a.sprite.motion === 'hop' ? 5.5 : 2.8);
        const drawY = a.y - a.hopHeight - bobOffset;
        const squash = grabbed ? 0.92 : a.hopHeight > 6 ? 0.93 : napping ? 1.05 : 1 + Math.sin(a.phase * 2) * 0.025;

        // Ground shadow (skip when high in tree)
        if (!perched && a.state !== 'climb_up') {
          ctx!.fillStyle = 'rgba(6, 4, 24, 0.42)';
          ctx!.beginPath();
          ctx!.ellipse(drawX, a.y - 1, Math.max(10, a.size * 0.3 - a.hopHeight * 0.08), Math.max(4, a.size * 0.095), 0, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Selected highlight ring OR Pickup Sport Team ring!
        if (selectedIdRef.current === a.sprite.id) {
          ctx!.save();
          ctx!.strokeStyle = '#fef08a';
          ctx!.lineWidth = 2.4;
          ctx!.beginPath();
          ctx!.ellipse(drawX, a.y - 1, a.size * 0.4, a.size * 0.13, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        } else if (a.team) {
          ctx!.save();
          ctx!.strokeStyle = a.team === 'A' ? '#22d3ee' : '#f472b6';
          ctx!.lineWidth = 2.4;
          ctx!.beginPath();
          ctx!.ellipse(drawX, a.y - 1, a.size * 0.36, a.size * 0.12, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        } else if (a.sprite.rarity !== 'common' && !perched) {
          ctx!.save();
          ctx!.strokeStyle = RARITY_CONFIG[a.sprite.rarity].glow;
          ctx!.lineWidth = 1.5;
          ctx!.beginPath();
          ctx!.ellipse(drawX, a.y - 1, a.size * 0.32, a.size * 0.1, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        }

        // Skateboard Deck Underneath During Ollie Vignette!
        if (skating) {
          ctx!.save();
          ctx!.translate(drawX, drawY + 2);
          if (a.hopHeight > 6) ctx!.rotate((a.hopHeight / 28) * Math.PI * 0.45 * a.skateDir);
          ctx!.fillStyle = '#fb7185';
          ctx!.strokeStyle = '#fef08a';
          ctx!.lineWidth = 1.4;
          ctx!.beginPath();
          ctx!.roundRect(-18, -4, 36, 6, 3);
          ctx!.fill();
          ctx!.stroke();
          ctx!.fillStyle = '#38bdf8';
          ctx!.beginPath();
          ctx!.arc(-10, 3, 2.5, 0, Math.PI * 2);
          ctx!.arc(10, 3, 2.5, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.restore();
        }

        // Keepy-Uppies Soccer Ball!
        if (a.state === 'keepy_uppies') {
          const jbX = drawX + a.facing * 15;
          const jbY = a.y - a.juggleBallY - 6;
          ctx!.fillStyle = '#ffffff';
          ctx!.strokeStyle = '#0f172a';
          ctx!.lineWidth = 1.4;
          ctx!.beginPath();
          ctx!.arc(jbX, jbY, 6.5, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.stroke();
        }

        // ARTICULATED SPRITE BODY + LEGS + ARMS + BLINKS + MOUTH!
        if (img && img.complete && img.naturalWidth > 0) {
          ctx!.save();
          ctx!.translate(drawX, drawY);
          if (grabbed) ctx!.rotate(Math.sin(elapsed * 18) * 0.16);
          else if (smoking) ctx!.rotate(-a.facing * 0.12);
          ctx!.scale(a.facing * squash, 2 - squash);

          // 1. Articulated Legs (Dangling swinging feet when perched in tree!)
          const legSwing = perched
            ? Math.sin(elapsed * 5.2 + a.phase) * 7.5
            : grabbed
              ? Math.sin(elapsed * 26) * 7
              : moving || isDancing
                ? Math.sin(a.walkPhase) * 6.5
                : 0;
          const legLiftL = perched ? -5 : moving ? Math.max(0, Math.sin(a.walkPhase)) * 5 : 0;
          const legLiftR = perched ? -5 : moving ? Math.max(0, -Math.sin(a.walkPhase)) * 5 : 0;

          if (!napping) {
            ctx!.strokeStyle = '#09071a';
            ctx!.lineWidth = 5.4;
            ctx!.lineCap = 'round';
            ctx!.beginPath();
            ctx!.moveTo(-8, -10);
            ctx!.lineTo(-8 + legSwing * 0.7, -1 - legLiftL);
            ctx!.moveTo(8, -10);
            ctx!.lineTo(8 - legSwing * 0.7, -1 - legLiftR);
            ctx!.stroke();
            ctx!.strokeStyle = a.sprite.color;
            ctx!.lineWidth = 2.9;
            ctx!.beginPath();
            ctx!.moveTo(-8, -10);
            ctx!.lineTo(-8 + legSwing * 0.7, -1 - legLiftL);
            ctx!.moveTo(8, -10);
            ctx!.lineTo(8 - legSwing * 0.7, -1 - legLiftR);
            ctx!.stroke();
          }

          // 2. Expressive Arms (Button mashing during TV+Console, raised cheering, walking!)
          const waveUp = isDancing || grabbed || a.talkTimer > 0 || a.hopHeight > 10;
          const armSwing = isGaming
            ? Math.sin(elapsed * 32 + a.phase) * 5
            : waveUp
              ? -13 - Math.sin(elapsed * 14 + a.phase) * 7
              : Math.sin(a.walkPhase) * 5.5;
          ctx!.strokeStyle = '#09071a';
          ctx!.lineWidth = 5;
          ctx!.lineCap = 'round';
          ctx!.beginPath();
          ctx!.moveTo(-16, -24);
          ctx!.lineTo(-23, -21 + armSwing * 0.6);
          ctx!.moveTo(16, -24);
          ctx!.lineTo(23, -21 + (isGaming ? -armSwing * 0.6 : waveUp ? -13 + Math.sin(elapsed * 14 + a.phase) * 7 : -armSwing * 0.6));
          ctx!.stroke();
          ctx!.strokeStyle = a.sprite.accent || a.sprite.color;
          ctx!.lineWidth = 2.7;
          ctx!.beginPath();
          ctx!.moveTo(-16, -24);
          ctx!.lineTo(-23, -21 + armSwing * 0.6);
          ctx!.moveTo(16, -24);
          ctx!.lineTo(23, -21 + (isGaming ? -armSwing * 0.6 : waveUp ? -13 + Math.sin(elapsed * 14 + a.phase) * 7 : -armSwing * 0.6));
          ctx!.stroke();

          // 3. Base High-Res Vector Sprite
          ctx!.drawImage(img, -a.size / 2, -a.size + 4, a.size, a.size);

          // Team Headband for Pickup Soccer / Football!
          if (a.team) {
            ctx!.fillStyle = a.team === 'A' ? '#22d3ee' : '#f472b6';
            ctx!.fillRect(-14, -a.size * 0.64, 28, 4.5);
          }

          // Tiny ember cigarette during Smoke Break (only rebel/chill!)
          if (smoking) {
            ctx!.fillStyle = '#f8fafc';
            ctx!.fillRect(10, -a.size * 0.36, 9, 2.6);
            ctx!.fillStyle = '#f97316';
            ctx!.beginPath();
            ctx!.arc(19.5, -a.size * 0.36 + 1.3, 1.9 + Math.sin(elapsed * 12) * 0.4, 0, Math.PI * 2);
            ctx!.fill();
          }

          // 4. Natural Blinking / Sleepy Eyelids
          const eyeY = -a.size * 0.48;
          const isClosed = a.blinkDuration > 0 || a.faceMood === 'sleepy' || napping;
          if (isClosed) {
            ctx!.fillStyle = a.sprite.color;
            ctx!.fillRect(-12, eyeY - 4, 24, 7.5);
            ctx!.strokeStyle = '#09071a';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.moveTo(-9, eyeY);
            ctx!.lineTo(-3.5, eyeY);
            ctx!.moveTo(3.5, eyeY);
            ctx!.lineTo(9, eyeY);
            ctx!.stroke();
          }

          // 5. Talking / Chewing / Surprised Mouth
          if (a.talkTimer > 0 || a.faceMood === 'surprised') {
            const mouthY = -a.size * 0.34;
            const openAmt = a.faceMood === 'surprised' ? 4.0 : 1.7 + Math.abs(Math.sin(elapsed * 22)) * 3.2;
            ctx!.fillStyle = '#2b0918';
            ctx!.beginPath();
            ctx!.ellipse(0, mouthY, 4, openAmt, 0, 0, Math.PI * 2);
            ctx!.fill();
          }

          ctx!.restore();
        }

        // EXPRESSIVE FLOATING THOUGHT ICON BUBBLE (Shows WHY an interaction is happening!)
        if (a.thoughtTimer > 0 && a.thoughtIcon && a.emoteTimer <= 0) {
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, a.thoughtTimer * 1.6);
          ctx!.font = '800 12px "Inter", sans-serif';
          const tw = ctx!.measureText(a.thoughtIcon).width;
          const pw = Math.max(28, tw + 14);
          const bx = Math.max(pw / 2 + 6, Math.min(w - pw / 2 - 6, drawX + a.facing * 12));
          const by = drawY - a.size - 2;

          // Little thought cloud dots
          ctx!.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx!.beginPath();
          ctx!.arc(bx - a.facing * 6, by + 11, 2.2, 0, Math.PI * 2);
          ctx!.arc(bx - a.facing * 3, by + 7, 3, 0, Math.PI * 2);
          ctx!.fill();

          ctx!.fillStyle = 'rgba(255, 255, 255, 0.94)';
          ctx!.strokeStyle = 'rgba(30, 27, 75, 0.7)';
          ctx!.lineWidth = 1.6;
          ctx!.beginPath();
          ctx!.roundRect(bx - pw / 2, by - 14, pw, 20, 10);
          ctx!.fill();
          ctx!.stroke();

          ctx!.fillStyle = '#0f172a';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(a.thoughtIcon, bx, by - 3.5);
          ctx!.restore();
        }

        // Crisp Comic Dialogue Bubble!
        if (a.emoteTimer > 0 && a.emote) {
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, a.emoteTimer * 1.4);
          ctx!.font = '800 11px "Inter", sans-serif';
          const textW = ctx!.measureText(a.emote).width;
          const pillW = Math.max(36, textW + 18);
          const bx = Math.max(pillW / 2 + 8, Math.min(w - pillW / 2 - 8, drawX));
          const by = drawY - a.size - 4;

          ctx!.fillStyle = 'rgba(20, 17, 52, 0.94)';
          ctx!.strokeStyle = a.talkTimer > 0 ? '#67e8f9' : 'rgba(253, 224, 71, 0.55)';
          ctx!.lineWidth = 1.6;
          ctx!.beginPath();
          ctx!.roundRect(bx - pillW / 2, by - 16, pillW, 22, 11);
          ctx!.fill();
          ctx!.stroke();

          ctx!.fillStyle = a.emote.includes('♥') ? '#f9a8d4' : '#fef9c3';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(a.emote, bx, by - 5);
          ctx!.restore();
        }
      }

      // 4. SUBTLE PIXEL SMOKE PUFFS & FALLING LEAVES
      for (const p of sim.smokePuffs) {
        const alpha = (1 - p.life / p.maxLife) * 0.52;
        ctx!.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
        ctx!.fillRect(Math.round(p.x - p.r * 0.5), Math.round(p.y - p.r * 0.5), Math.round(p.r), Math.round(p.r));
      }
      for (const lf of sim.fallingLeaves) {
        ctx!.save();
        ctx!.globalAlpha = Math.max(0, 1 - lf.life / lf.maxLife);
        ctx!.translate(lf.x, lf.y);
        ctx!.rotate(lf.rot);
        ctx!.fillStyle = lf.color;
        ctx!.fillRect(-3.5, -2, 7, 4);
        ctx!.restore();
      }

      // 5. NEON LASER POINTER DOT
      if (laserModeRef.current && laserPosRef.current.visible) {
        const lx = laserPosRef.current.x, ly = laserPosRef.current.y;
        const lg = ctx!.createRadialGradient(lx, ly, 2, lx, ly, 22);
        lg.addColorStop(0, 'rgba(255, 45, 115, 0.95)');
        lg.addColorStop(1, 'rgba(255, 45, 115, 0)');
        ctx!.fillStyle = lg;
        ctx!.beginPath();
        ctx!.arc(lx, ly, 22, 0, Math.PI * 2);
        ctx!.fill();
      }

      // 6. BURST PARTICLES & CONFETTI
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particlesRef.current.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.text) p.vy += (p.confetti ? 180 : 120) * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx!.save();
        ctx!.globalAlpha = alpha;
        if (p.text) {
          ctx!.fillStyle = p.color;
          ctx!.font = `900 ${p.size}px Inter, sans-serif`;
          ctx!.textAlign = 'center';
          ctx!.fillText(p.text, p.x, p.y);
        } else if (p.confetti) {
          ctx!.translate(p.x, p.y);
          ctx!.rotate((p.rot || 0) + p.life * 8);
          ctx!.fillStyle = p.color;
          ctx!.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
        } else {
          ctx!.fillStyle = p.color;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    }

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-3">
      <section ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl">
        {/* Top Compact Biome & Toy Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-300/20 bg-[#191642]/95 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {BIOMES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBiome(b.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  biome === b.id
                    ? 'border-white/50 bg-white/18 text-white shadow-md'
                    : 'border-indigo-300/20 bg-[#110e2c] text-indigo-200/80 hover:border-cyan-300/45 hover:text-white'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.accent }} aria-hidden="true" />
                <span>{b.name}</span>
              </button>
            ))}

            {isFreeStarterEligible && (
              <button
                type="button"
                onClick={() => setShowStarterModal(true)}
                className="btn-arcade btn-arcade-mint rounded-xl px-3 py-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hatch Free Starter</span>
              </button>
            )}
          </div>

          {/* Interactive Toys & Audio/Fullscreen */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleDropTreatsButton}
              disabled={roster.length === 0}
              className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{feedClaimed ? 'Treats' : 'Feed +15'}</span>
            </button>
            <button
              type="button"
              onClick={handleTossBeachBall}
              disabled={roster.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${ballActive ? 'btn-arcade-cyan' : 'btn-arcade-indigo'}`}
            >
              <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ball</span>
            </button>
            <button
              type="button"
              onClick={handleToggleLaser}
              disabled={roster.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${laserMode ? 'btn-arcade-pink' : 'btn-arcade-indigo'}`}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Laser</span>
            </button>
            <button
              type="button"
              onClick={handleToggleBoombox}
              disabled={roster.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${boomboxOn ? 'btn-arcade-gold' : 'btn-arcade-indigo'}`}
            >
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jam</span>
            </button>
            <button
              type="button"
              onClick={handleBlowBubbles}
              disabled={roster.length === 0}
              className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Wind className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span>Bubbles</span>
            </button>
            <button
              type="button"
              onClick={handleWhistleGather}
              disabled={roster.length === 0}
              className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Megaphone className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>Call</span>
            </button>
            <button
              type="button"
              onClick={handleDanceParty}
              disabled={roster.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${partyTimer > 0 ? 'btn-arcade-pink' : 'btn-arcade-indigo'}`}
            >
              <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Party</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="btn-arcade btn-arcade-indigo rounded-xl p-1.5"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen"
              className="btn-arcade btn-arcade-indigo rounded-xl p-1.5"
            >
              <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
            </button>
          </div>
        </div>

        {/* Full-Width 60fps Emergent Sprite World Canvas */}
        <div className={`relative w-full select-none ${heroMode ? 'h-[490px] sm:h-[560px] lg:h-[600px]' : 'h-[470px] sm:h-[540px]'}`}>
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => { laserPosRef.current.visible = false; }}
            className={`block h-full w-full touch-none ${laserMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
            aria-label="Interactive Emergent Sprite World"
          />

          {/* Top-Left Minimal Counter Badges */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-[#110e2d]/85 px-3 py-1 text-[11px] font-extrabold tabular-nums text-emerald-200 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{totalUnlocked.toLocaleString()} / {ARCADE_SPRITES.length.toLocaleString()}</span>
            </span>
            {petCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-extrabold text-rose-100 backdrop-blur-md">
                <Heart className="h-3 w-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                <span>{petCount}</span>
              </span>
            )}
            {coinsFound > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-amber-100 backdrop-blur-md">
                <Coins className="h-3 w-3 text-amber-300" aria-hidden="true" />
                <span>{coinsFound}/{MAX_DAILY_WORLD_COINS}</span>
              </span>
            )}
          </div>

          {/* NON-INTRUSIVE CLICK INSPECT CARD (TOP-RIGHT OVERLAY!) */}
          {selectedSprite && (
            <div className="absolute right-3.5 top-3.5 z-10 w-[272px] max-w-[calc(100%-1.75rem)] rounded-2xl border border-indigo-300/35 bg-[#120f31]/94 p-3 shadow-2xl shadow-black/60 backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-300/30 bg-[#1c184c]">
                    <SpriteAvatar sprite={selectedSprite} className="h-9 w-9" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-extrabold text-white">
                        {selectedSprite.name}
                      </span>
                      {selectedIsNeighbor && (
                        <span className="shrink-0 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200">
                          Neighbor
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-bold text-emerald-300">
                      {selectedActivity}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSprite(null)}
                  aria-label="Close inspect card"
                  className="rounded-lg p-1 text-indigo-200/70 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Traits Chips */}
              <div className="mt-2.5 flex flex-wrap gap-1">
                {selectedSprite.traits.map((trait) => (
                  <span
                    key={trait}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${TRAIT_META[trait].badgeClass}`}
                  >
                    {TRAIT_META[trait].label}
                  </span>
                ))}
              </div>

              {/* Carried Items Chips */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="font-bold text-indigo-200/65">Carrying:</span>
                {selectedSprite.carriedItems.length === 0 ? (
                  <span className="text-indigo-200/70">Hands free</span>
                ) : (
                  selectedSprite.carriedItems.map((itemId) => {
                    const meta = CARRIED_ITEM_META[itemId];
                    return (
                      <span
                        key={itemId}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-0.5 font-bold text-white"
                      >
                        <span>{meta.icon}</span>
                        <span>{meta.label}</span>
                      </span>
                    );
                  })
                )}
              </div>

              {/* Quick Actions */}
              <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/10 pt-2">
                <button
                  type="button"
                  onClick={handleGiftFavoriteItem}
                  className="btn-arcade btn-arcade-gold flex-1 justify-center rounded-xl px-2.5 py-1.5 text-[11px]"
                >
                  <Gift className="h-3 w-3" aria-hidden="true" />
                  <span className="truncate">Gift {selectedSprite.favoriteItem.split(' ').slice(-1)[0]}</span>
                </button>
                {selectedIsNeighbor ? (
                  <a
                    href="/prizes"
                    className="btn-arcade btn-arcade-cyan rounded-xl px-2.5 py-1.5 text-[11px]"
                  >
                    Hunt &rarr;
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleEquipSelected}
                    disabled={wallet?.equippedSpriteId === selectedSprite.id}
                    className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-[11px] disabled:opacity-55"
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>{wallet?.equippedSpriteId === selectedSprite.id ? 'Active' : 'Equip'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SLIM, COLLAPSIBLE 1-LINE LIVE ACTIVITY TICKER (BOTTOM-LEFT!) */}
          <div className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-1.5rem)]">
            {tickerCollapsed ? (
              <button
                type="button"
                onClick={() => setTickerCollapsed(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/45 bg-[#120f31]/90 px-3 py-1.5 text-[11px] font-extrabold text-cyan-200 shadow-lg backdrop-blur-md transition hover:border-cyan-300 hover:text-white"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                <span>Live Feed</span>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div
                role="status"
                aria-live="polite"
                className="inline-flex max-w-full items-center gap-2 rounded-full border border-cyan-300/50 bg-[#120f31]/92 py-1.5 pl-3 pr-2 text-xs font-bold text-white shadow-xl shadow-black/50 backdrop-blur-md"
              >
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="truncate">{liveTicker}</span>
                <button
                  type="button"
                  onClick={() => setTickerCollapsed(true)}
                  aria-label="Collapse live ticker"
                  className="ml-1 shrink-0 rounded-full p-0.5 text-indigo-200/75 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* FREE STARTER EGG MODAL */}
          {showStarterModal && isFreeStarterEligible && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0a0820]/78 p-4 backdrop-blur-sm">
              <div className="relative w-full max-w-lg rounded-3xl border-2 border-amber-300/55 bg-[#181442]/96 p-5 text-center shadow-2xl">
                {heroMode && (
                  <button
                    type="button"
                    onClick={() => setShowStarterModal(false)}
                    aria-label="Close starter picker"
                    className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-indigo-200/75 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Free Welcome Starter
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                  Pick Your First Sprite!
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {STARTER_EGGS.map((egg) => (
                    <button
                      key={egg.seriesId}
                      type="button"
                      onClick={() => handleHatchStarter(egg.seriesId, egg.biome)}
                      className={`group flex flex-col items-center rounded-2xl border-2 bg-[#100d2a] p-4 transition hover:-translate-y-1 ${egg.ring}`}
                    >
                      <svg viewBox="0 0 64 76" className="h-14 w-12 transition group-hover:scale-110" aria-hidden="true">
                        <defs>
                          <linearGradient id={`egg-${egg.seriesId}`} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor={egg.colorA} />
                            <stop offset="100%" stopColor={egg.colorB} />
                          </linearGradient>
                        </defs>
                        <path d="M32 4 C16 4 8 28 8 46 C8 63 18 72 32 72 C46 72 56 63 56 46 C56 28 48 4 32 4 Z" fill={`url(#egg-${egg.seriesId})`} stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" />
                        <path d="M14 40 L23 32 L32 41 L41 32 L50 40" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                      <span className="mt-2 font-display text-sm font-extrabold text-white">{egg.title}</span>
                      <span className="btn-arcade-mint mt-2 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase">Hatch</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Ultra-Clean Slim Footer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-300/20 bg-[#17143c]/95 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={seriesFilter}
              onChange={(e) => {
                const val = e.target.value as SpriteSeriesId | 'all';
                setSeriesFilter(val);
                if (val !== 'all') setBiome(getSeriesMeta(val).biome);
              }}
              aria-label="Filter by series"
              className="rounded-xl border border-indigo-300/25 bg-[#100d2a] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-400"
            >
              <option value="all">All Sprites ({roster.length})</option>
              {SPRITE_SERIES.map((s) => (
                <option key={s.id} value={s.id}>{s.shortName}</option>
              ))}
            </select>

            {!heroMode && (
              <button
                type="button"
                onClick={() => setShowNeighbors((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  showNeighbors
                    ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                    : 'border-indigo-300/25 bg-[#100d2a] text-indigo-200/75 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Neighbors: {showNeighbors ? 'On' : 'Off'}</span>
              </button>
            )}

            <span className="hidden text-[11px] font-semibold text-indigo-200/65 md:inline">
              Click any sprite to inspect traits, carried items &amp; live activity &middot; Drag onto trees!
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a href="/prizes" className="btn-arcade btn-arcade-gold rounded-xl px-3.5 py-1.5 text-xs">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hunt 3,600 Sprites &rarr;</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
