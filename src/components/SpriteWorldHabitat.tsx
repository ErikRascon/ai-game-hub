import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CircleDot,
  Coins,
  Cookie,
  Compass,
  Gift,
  Heart,
  Maximize2,
  PartyPopper,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  PERSONALITY_META,
  RARITY_CONFIG,
  SPRITE_SERIES,
  getSeriesMeta,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
  type SpriteSeriesId,
} from '../lib/sprites';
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

type BiomeId = 'arcade' | 'reef' | 'space' | 'meadow';

interface BiomeMeta {
  id: BiomeId;
  name: string;
  tagline: string;
  accent: string;
}

const BIOMES: readonly BiomeMeta[] = [
  { id: 'arcade', name: 'Arcade Lounge', tagline: 'Mini cabinets, DJ booth & plush beanbags', accent: '#34d399' },
  { id: 'reef', name: 'Coral Lagoon', tagline: 'Clam trampoline, bubble geyser & sunken chest', accent: '#22d3ee' },
  { id: 'space', name: 'Starlight Station', tagline: 'Zero-G pads, observatory & shooting stars', accent: '#a855f7' },
  { id: 'meadow', name: 'Cozy Meadow', tagline: 'Campfire marshmallows, giant shrooms & koi pond', accent: '#fbbf24' },
];

type StationKind =
  | 'arcade-cab'
  | 'dj-booth'
  | 'beanbag'
  | 'clam-tramp'
  | 'bubble-geyser'
  | 'sunken-chest'
  | 'jump-pad'
  | 'telescope'
  | 'campfire'
  | 'shroom'
  | 'pond';

interface BiomeStation {
  id: string;
  kind: StationKind;
  label: string;
  nx: number;
  ny: number;
  radius: number;
}

const BIOME_STATIONS: Record<BiomeId, readonly BiomeStation[]> = {
  arcade: [
    { id: 'cab-1', kind: 'arcade-cab', label: 'Arcade Cab', nx: 0.2, ny: 0.42, radius: 40 },
    { id: 'cab-2', kind: 'arcade-cab', label: 'Arcade Cab', nx: 0.5, ny: 0.42, radius: 40 },
    { id: 'cab-3', kind: 'arcade-cab', label: 'Arcade Cab', nx: 0.8, ny: 0.42, radius: 40 },
    { id: 'dj-1', kind: 'dj-booth', label: 'DJ Decks', nx: 0.5, ny: 0.64, radius: 52 },
    { id: 'bag-1', kind: 'beanbag', label: 'Beanbag', nx: 0.16, ny: 0.8, radius: 38 },
    { id: 'bag-2', kind: 'beanbag', label: 'Beanbag', nx: 0.84, ny: 0.8, radius: 38 },
  ],
  reef: [
    { id: 'clam-1', kind: 'clam-tramp', label: 'Clam Trampoline', nx: 0.24, ny: 0.8, radius: 46 },
    { id: 'geyser-1', kind: 'bubble-geyser', label: 'Bubble Geyser', nx: 0.53, ny: 0.84, radius: 44 },
    { id: 'chest-1', kind: 'sunken-chest', label: 'Treasure Chest', nx: 0.81, ny: 0.78, radius: 42 },
  ],
  space: [
    { id: 'pad-1', kind: 'jump-pad', label: 'Zero-G Pad', nx: 0.22, ny: 0.8, radius: 44 },
    { id: 'scope-1', kind: 'telescope', label: 'Telescope', nx: 0.5, ny: 0.72, radius: 44 },
    { id: 'pad-2', kind: 'jump-pad', label: 'Zero-G Pad', nx: 0.78, ny: 0.8, radius: 44 },
  ],
  meadow: [
    { id: 'shroom-1', kind: 'shroom', label: 'Bouncy Shroom', nx: 0.2, ny: 0.76, radius: 42 },
    { id: 'fire-1', kind: 'campfire', label: 'Campfire', nx: 0.5, ny: 0.66, radius: 56 },
    { id: 'shroom-2', kind: 'shroom', label: 'Bouncy Shroom', nx: 0.78, ny: 0.79, radius: 42 },
    { id: 'pond-1', kind: 'pond', label: 'Koi Pond', nx: 0.84, ny: 0.56, radius: 46 },
  ],
};

type ActorState = 'wander' | 'rest' | 'happy' | 'station' | 'tag-chase' | 'stacked';

interface WorldActor {
  sprite: ArcadeSprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  phase: number;
  hopHeight: number;
  hopVel: number;
  state: ActorState;
  stateTimer: number;
  stationId: string | null;
  targetActorId: string | null;
  stackedOnId: string | null;
  welcomeTimer: number;
  emote: string;
  emoteTimer: number;
  size: number;
}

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
  subtitle: string;
  biome: BiomeId;
  colorA: string;
  colorB: string;
  ring: string;
}> = [
  {
    seriesId: 'ocean',
    title: 'Ocean Reef Egg',
    subtitle: 'Sea critters & reef explorers',
    biome: 'reef',
    colorA: '#22d3ee',
    colorB: '#0ea5e9',
    ring: 'border-cyan-400/45 hover:border-cyan-300',
  },
  {
    seriesId: 'pets',
    title: 'Cozy Pets Egg',
    subtitle: 'Playful pups, cats & pals',
    biome: 'meadow',
    colorA: '#f59e0b',
    colorB: '#fb7185',
    ring: 'border-amber-400/45 hover:border-amber-300',
  },
  {
    seriesId: 'snacks',
    title: 'Snack Squad Egg',
    subtitle: 'Arcade treats & sweet mascots',
    biome: 'arcade',
    colorA: '#ec4899',
    colorB: '#a855f7',
    ring: 'border-pink-400/45 hover:border-pink-300',
  },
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

export default function SpriteWorldHabitat() {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [biome, setBiome] = useState<BiomeId>('arcade');
  const [seriesFilter, setSeriesFilter] = useState<SpriteSeriesId | 'all'>('all');
  const [muted, setMuted] = useState(false);
  const [selectedSprite, setSelectedSprite] = useState<ArcadeSprite | null>(null);
  const [partyTimer, setPartyTimer] = useState(0);
  const [feedClaimed, setFeedClaimed] = useState(false);
  const [ballActive, setBallActive] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [coinsFound, setCoinsFound] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    'Drag sprites onto play stations, toss a beach ball, or click empty space to drop treats!'
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorsRef = useRef<WorldActor[]>([]);
  const treatsRef = useRef<Treat[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const coinsRef = useRef<GiftCoin[]>([]);
  const starsRef = useRef<ShootingStar[]>([]);
  const ballRef = useRef<BeachBall>({
    x: 200,
    y: 260,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    rot: 0,
    active: false,
  });

  // Pointer drag state
  const dragRef = useRef<{
    actorId: string | null;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    moved: boolean;
  }>({
    actorId: null,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
    moved: false,
  });

  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const biomeRef = useRef<BiomeId>(biome);
  const partyRef = useRef<number>(0);
  const mutedRef = useRef<boolean>(muted);
  const feedClaimedRef = useRef<boolean>(feedClaimed);
  const pendingWelcomeIdRef = useRef<string | null>(null);
  const coinSpawnTimerRef = useRef<number>(9.5);
  const starSpawnTimerRef = useRef<number>(4.5);

  biomeRef.current = biome;
  mutedRef.current = muted;
  feedClaimedRef.current = feedClaimed;

  useEffect(() => {
    setHydrated(true);
    const initialWallet = readWallet();
    setWallet(initialWallet);
    setCoinsFound(readDailyWorldCoins());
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
  }, []);

  // Strictly EARNED-ONLY population: ONLY unlocked sprites appear in Sprite World!
  const activeSprites = useMemo<ArcadeSprite[]>(() => {
    if (!hydrated || !wallet) return [];
    const ownedIds = Object.keys(wallet.unlocked);
    const owned: ArcadeSprite[] = [];
    for (const id of ownedIds) {
      const sp = getSpriteById(id);
      if (sp && (seriesFilter === 'all' || sp.series === seriesFilter)) {
        if (!owned.some((x) => x.id === sp.id)) owned.push(sp);
      }
    }
    return owned.slice(0, 60);
  }, [wallet, hydrated, seriesFilter]);

  const totalUnlocked = hydrated && wallet ? Object.keys(wallet.unlocked).length : 0;
  const isFreeStarterEligible = hydrated && canClaimFreeStarter(wallet);

  function playChirp(pitchIndex?: number, type: OscillatorType = 'sine', duration = 0.14) {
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
      osc.frequency.exponentialRampToValueAtTime(freq * 1.24, now + duration * 0.65);
      gain.gain.setValueAtTime(0.055, now);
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
    const count = confetti ? 32 : 10;
    const palette = ['#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#a855f7', color];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = (confetti ? 80 : 40) + Math.random() * (confetti ? 140 : 85);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (confetti ? 95 : 30),
        color: confetti ? palette[i % palette.length] : i % 2 === 0 ? color : '#fde047',
        life: 0,
        maxLife: (confetti ? 1.15 : 0.55) + Math.random() * 0.45,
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
        size: 15,
        text: symbol,
      });
    }
  }

  // Synchronize canvas actors with strictly unlocked activeSprites
  useEffect(() => {
    const canvas = canvasRef.current;
    const width = canvas ? canvas.clientWidth || 960 : 960;
    const height = canvas ? canvas.clientHeight || 520 : 520;

    for (const sp of activeSprites) {
      if (!imgCacheRef.current.has(sp.id)) {
        const img = new Image();
        img.src = getSpriteSvgDataUri(sp);
        imgCacheRef.current.set(sp.id, img);
      }
    }

    const existing = new Map(actorsRef.current.map((a) => [a.sprite.id, a]));
    const nextActors: WorldActor[] = activeSprites.map((sp, idx) => {
      const prev = existing.get(sp.id);
      if (prev) return prev;
      const cols = Math.max(3, Math.ceil(Math.sqrt(Math.max(1, activeSprites.length))));
      const x =
        activeSprites.length === 1
          ? width * 0.5
          : 76 + ((idx % cols) + 0.3 + Math.random() * 0.4) * ((width - 152) / cols);
      const y = height * 0.48 + Math.random() * (height * 0.36);
      const speed = 22 + Math.random() * 24;
      const angle = Math.random() * Math.PI * 2;
      return {
        sprite: sp,
        x: Math.max(54, Math.min(width - 54, x)),
        y: Math.max(height * 0.36, Math.min(height - 42, y)),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.48,
        facing: Math.cos(angle) >= 0 ? 1 : -1,
        phase: Math.random() * Math.PI * 2,
        hopHeight: 0,
        hopVel: 0,
        state: 'wander',
        stateTimer: 1.4 + Math.random() * 2.6,
        stationId: null,
        targetActorId: null,
        stackedOnId: null,
        welcomeTimer: 0,
        emote: '',
        emoteTimer: 0,
        size: sp.rarity === 'mythic' ? 72 : sp.rarity === 'legendary' ? 67 : 62,
      };
    });

    actorsRef.current = nextActors;

    // Trigger Welcome Party if a brand-new sprite just arrived from Vending or Hatch!
    const arrivalId = pendingWelcomeIdRef.current;
    if (arrivalId) {
      const newcomer = nextActors.find((a) => a.sprite.id === arrivalId);
      if (newcomer) {
        pendingWelcomeIdRef.current = null;
        newcomer.x = width * 0.5;
        newcomer.y = height * 0.6;
        newcomer.hopVel = 240;
        newcomer.welcomeTimer = 8.0;
        newcomer.emote = 'NEW!';
        newcomer.emoteTimer = 4.5;
        setSelectedSprite(newcomer.sprite);
        setStatusMsg(
          `Welcome Party! ${newcomer.sprite.name} (#${String(newcomer.sprite.number).padStart(4, '0')}) just moved into your Sprite World!`
        );
        spawnBurst(newcomer.x, newcomer.y - 36, newcomer.sprite.color, 'WELCOME!', true);
        playChirp(0);
        window.setTimeout(() => playChirp(2), 95);
        window.setTimeout(() => playChirp(4), 190);
        window.setTimeout(() => playChirp(5), 290);
        for (const other of nextActors) {
          if (other.sprite.id !== newcomer.sprite.id) {
            other.hopVel = 150 + Math.random() * 70;
            other.emote = '★';
            other.emoteTimer = 2.6;
          }
        }
      }
    }

    if (activeSprites.length === 0) {
      setSelectedSprite(null);
    } else if (!selectedSprite || !activeSprites.some((s) => s.id === selectedSprite.id)) {
      setSelectedSprite(activeSprites[0]);
    }
  }, [activeSprites]);

  function handleHatchStarter(seriesId: SpriteSeriesId, homeBiome: BiomeId) {
    const result = spinCapsule(seriesId, { freeStarter: true });
    if (!result.ok || !result.sprite) return;
    pendingWelcomeIdRef.current = result.sprite.id;
    try {
      localStorage.removeItem(NEW_SPRITE_ARRIVAL_KEY);
    } catch {}
    setBiome(homeBiome);
    setSeriesFilter('all');
    setWallet(result.wallet);
    setSelectedSprite(result.sprite);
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
      setStatusMsg('+15 Vibe Tokens earned for feeding your sprites today!');
    }
  }

  function handleDropTreatsButton() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 900 : 900;
    const h = canvas ? canvas.clientHeight || 500 : 500;
    for (let i = 0; i < 4; i++) {
      dropTreatAt(110 + Math.random() * (w - 220), h * 0.45 + Math.random() * (h * 0.4));
    }
  }

  function handleTossBeachBall() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 900 : 900;
    const h = canvas ? canvas.clientHeight || 500 : 500;
    ballRef.current = {
      x: w * 0.5 + (Math.random() - 0.5) * 140,
      y: h * 0.56,
      vx: (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 110),
      vy: (Math.random() - 0.5) * 90,
      z: 95,
      vz: 120,
      rot: 0,
      active: true,
    };
    setBallActive(true);
    playChirp(4, 'triangle');
    setStatusMsg('Beach ball tossed! Watch your sprites chase and kick it around!');
  }

  function handleDanceParty() {
    partyRef.current = 6.5;
    setPartyTimer(6.5);
    setStatusMsg('Dance Party! Every unlocked sprite is grooving to the beat!');
    playChirp(0);
    window.setTimeout(() => playChirp(2), 110);
    window.setTimeout(() => playChirp(4), 220);
    for (const actor of actorsRef.current) {
      actor.hopVel = 175 + Math.random() * 85;
      actor.emote = Math.random() > 0.5 ? '♪' : '★';
      actor.emoteTimer = 3.0;
    }
  }

  function assignActorToStation(actor: WorldActor, station: BiomeStation, w: number, h: number) {
    actor.state = 'station';
    actor.stationId = station.id;
    actor.stackedOnId = null;
    actor.targetActorId = null;
    actor.vx = 0;
    actor.vy = 0;
    actor.x = station.nx * w + (Math.random() - 0.5) * 16;
    actor.y = station.ny * h + (station.kind === 'arcade-cab' ? 28 : 8);
    actor.stateTimer = 4.5 + Math.random() * 3.5;

    if (station.kind === 'clam-tramp' || station.kind === 'shroom' || station.kind === 'jump-pad') {
      actor.hopVel = station.kind === 'jump-pad' ? 290 : 255;
      actor.emote = station.kind === 'jump-pad' ? '0G!' : 'WHEE!';
      actor.emoteTimer = 2.0;
      actor.state = 'happy';
      actor.stateTimer = 1.8;
      actor.stationId = null;
      spawnBurst(actor.x, actor.y - 16, '#38bdf8', '★');
      playChirp(5, 'triangle');
    } else if (station.kind === 'dj-booth') {
      actor.emote = 'DJ ♪';
      actor.emoteTimer = 4.0;
      playChirp(4);
      setStatusMsg(`${actor.sprite.name} hopped on the DJ decks!`);
    } else if (station.kind === 'arcade-cab') {
      actor.emote = 'GG!';
      actor.emoteTimer = 3.2;
      playChirp(3);
      setStatusMsg(`${actor.sprite.name} is chasing a high score on the mini cabinet!`);
    } else if (station.kind === 'campfire') {
      actor.emote = 'YUM';
      actor.emoteTimer = 3.6;
      playChirp(2);
      setStatusMsg(`${actor.sprite.name} is toasting marshmallows by the campfire!`);
    } else if (station.kind === 'sunken-chest') {
      actor.emote = 'LOOT!';
      actor.emoteTimer = 2.8;
      spawnBurst(actor.x, actor.y - 24, '#fbbf24', '★');
      playCoinChime();
    } else if (station.kind === 'beanbag') {
      actor.emote = 'Zzz';
      actor.emoteTimer = 4.0;
    } else if (station.kind === 'telescope') {
      actor.emote = '★';
      actor.emoteTimer = 3.4;
    } else if (station.kind === 'pond') {
      actor.emote = 'FISH!';
      actor.emoteTimer = 3.5;
    } else if (station.kind === 'bubble-geyser') {
      actor.hopVel = 210;
      actor.emote = 'oOo';
      actor.emoteTimer = 2.2;
      playChirp(4);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // 1. Check clickable Thank-You Gift Coins first!
    for (let i = coinsRef.current.length - 1; i >= 0; i--) {
      const c = coinsRef.current[i];
      if (Math.hypot(px - c.x, py - c.y) <= 24) {
        coinsRef.current.splice(i, 1);
        const eligible = recordDailyWorldCoin();
        if (eligible) {
          const updated = awardVibeTokens(5);
          setWallet(updated);
          setCoinsFound(readDailyWorldCoins());
          spawnBurst(c.x, c.y, '#fbbf24', '+5 TOKENS!', true);
          setStatusMsg('+5 Vibe Tokens collected from a happy sprite gift coin!');
        } else {
          spawnBurst(c.x, c.y, '#fbbf24', 'SPARKLE!');
          setStatusMsg('Sparkly gift collected! (Daily +50 world coin bonus maxed for today!)');
        }
        playCoinChime();
        return;
      }
    }

    // 2. Check clickable Shooting Stars in Starlight Station!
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
            spawnBurst(st.x, st.y, '#fde047', '+5 WISH!', true);
            setStatusMsg('You caught a Shooting Star! +5 Vibe Tokens!');
          } else {
            spawnBurst(st.x, st.y, '#fde047', 'WISH ★', true);
            setStatusMsg('Wish made on a shooting star!');
          }
          playCoinChime();
          return;
        }
      }
    }

    // 3. Check clickable Beach Ball boop!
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

    // 4. Hit-test sprites from front to back for grab / pet
    const sorted = [...actorsRef.current].sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      const dx = px - actor.x;
      const dy = py - (actor.y - actor.hopHeight - actor.size * 0.36);
      if (Math.hypot(dx, dy) <= actor.size * 0.56) {
        canvas.setPointerCapture?.(e.pointerId);
        dragRef.current = {
          actorId: actor.sprite.id,
          startX: px,
          startY: py,
          curX: px,
          curY: py,
          moved: false,
        };
        actor.stackedOnId = null;
        actor.stationId = null;
        return;
      }
    }

    // 5. Empty space click drops a Vibe Treat!
    if (actorsRef.current.length > 0) {
      dropTreatAt(px, Math.max(rect.height * 0.34, Math.min(rect.height - 28, py)));
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag.actorId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    drag.curX = px;
    drag.curY = py;
    if (!drag.moved && Math.hypot(px - drag.startX, py - drag.startY) > 7) {
      drag.moved = true;
      const actor = actorsRef.current.find((a) => a.sprite.id === drag.actorId);
      if (actor) {
        actor.emote = '?!';
        actor.emoteTimer = 1.2;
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

    if (!wasMoved) {
      // Short click = Pet sprite!
      actor.hopVel = 220;
      actor.state = 'happy';
      actor.stateTimer = 1.6;
      actor.emote = '♥';
      actor.emoteTimer = 2.0;
      spawnBurst(actor.x, actor.y - actor.size * 0.45, actor.sprite.color, '♥');
      playChirp();
      setPetCount((c) => c + 1);
      setSelectedSprite(actor.sprite);
      setStatusMsg(`Petted ${actor.sprite.name} (#${String(actor.sprite.number).padStart(4, '0')})!`);
      return;
    }

    // Drag-and-drop release: check if dropped onto a Biome Play-Station!
    setSelectedSprite(actor.sprite);
    const stations = BIOME_STATIONS[biomeRef.current];
    for (const st of stations) {
      const sx = st.nx * w;
      const sy = st.ny * h;
      if (Math.hypot(dropX - sx, dropY - sy) <= st.radius + 26) {
        assignActorToStation(actor, st, w, h);
        return;
      }
    }

    // Otherwise drop gently in the habitat with a joyful bounce
    actor.x = Math.max(46, Math.min(w - 46, dropX));
    actor.y = Math.max(h * 0.34, Math.min(h - 28, dropY));
    actor.hopHeight = 16;
    actor.hopVel = 120;
    actor.state = 'wander';
    actor.stateTimer = 1.8;
    actor.emote = '★';
    actor.emoteTimer = 1.4;
    spawnBurst(actor.x, actor.y - 16, actor.sprite.color);
    playChirp(4);
  }

  function handleFullscreen() {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  }

  function handleEquipSelected() {
    if (!selectedSprite) return;
    const updated = equipSprite(selectedSprite.id);
    setWallet(updated);
    setStatusMsg(`Equipped ${selectedSprite.name} as your header avatar!`);
  }

  function handleGiftFavoriteItem() {
    if (!selectedSprite) return;
    const target = actorsRef.current.find((a) => a.sprite.id === selectedSprite.id);
    if (!target) return;
    target.hopVel = 260;
    target.state = 'happy';
    target.stateTimer = 2.6;
    target.emote = 'MY FAVE ♥';
    target.emoteTimer = 2.8;
    spawnBurst(target.x, target.y - target.size * 0.5, '#fbbf24', '♥ FAVE!', true);
    playChirp(0);
    window.setTimeout(() => playChirp(2), 90);
    window.setTimeout(() => playChirp(4), 180);
    window.setTimeout(() => playChirp(5), 270);
    setPetCount((c) => c + 1);
    setStatusMsg(
      `Gave ${selectedSprite.name} its favorite ${selectedSprite.favoriteItem}! It's overjoyed!`
    );
  }

  // Trigger a joyful biome-home cheer when switching into a sprite's favorite biome!
  useEffect(() => {
    if (!hydrated || actorsRef.current.length === 0) return;
    let homeCount = 0;
    for (const a of actorsRef.current) {
      if (getSeriesMeta(a.sprite.series).biome === biome) {
        a.hopVel = 185 + Math.random() * 55;
        a.emote = 'HOME ♥';
        a.emoteTimer = 2.4;
        homeCount++;
      }
    }
    if (homeCount > 0) {
      setStatusMsg(
        `${homeCount} ${homeCount === 1 ? 'sprite feels' : 'sprites feel'} right at home in ${BIOMES.find((b) => b.id === biome)?.name}!`
      );
    }
  }, [biome, hydrated]);

  // Main 60fps Canvas World Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const ambients = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + (i % 4) * 0.9,
      speed: 0.015 + Math.random() * 0.035,
      phase: Math.random() * Math.PI * 2,
    }));

    function drawBiomeAndStations(
      w: number,
      h: number,
      t: number,
      activeBiome: BiomeId,
      party: number,
      isDragging: boolean
    ) {
      const stations = BIOME_STATIONS[activeBiome];

      if (activeBiome === 'arcade') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#160f38');
        bg.addColorStop(0.5, '#211854');
        bg.addColorStop(1, '#121238');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        const horizon = h * 0.37;
        // Vibrant neon horizon aurora glow
        const glow = ctx!.createLinearGradient(0, horizon - 55, 0, horizon + 65);
        glow.addColorStop(0, 'rgba(244, 63, 151, 0)');
        glow.addColorStop(0.5, party > 0 ? 'rgba(244, 63, 151, 0.42)' : 'rgba(56, 189, 248, 0.28)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx!.fillStyle = glow;
        ctx!.fillRect(0, horizon - 55, w, 120);

        // Glowing overhead Arcade Lounge Neon Marquee
        const signW = Math.min(280, w * 0.44);
        const signX = (w - signW) / 2;
        const signGrad = ctx!.createLinearGradient(signX, 16, signX + signW, 16);
        signGrad.addColorStop(0, '#ec4899');
        signGrad.addColorStop(0.5, '#a855f7');
        signGrad.addColorStop(1, '#22d3ee');
        ctx!.fillStyle = 'rgba(17, 13, 46, 0.85)';
        ctx!.strokeStyle = signGrad;
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.roundRect(signX, 18, signW, 34, 10);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#fef08a';
        ctx!.font = '900 13px "Plus Jakarta Sans", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText('VIBE ARCADE LOUNGE', w / 2, 35);

        // Perspective synth floor grid with warm neon reflection
        ctx!.strokeStyle = party > 0 ? 'rgba(244, 114, 182, 0.34)' : 'rgba(56, 189, 248, 0.22)';
        ctx!.lineWidth = 1.2;
        for (let row = 0; row <= 8; row++) {
          const frac = row / 8;
          const y = horizon + Math.pow(frac, 1.45) * (h - horizon);
          ctx!.beginPath();
          ctx!.moveTo(0, y);
          ctx!.lineTo(w, y);
          ctx!.stroke();
        }
        const cols = 14;
        for (let c = -cols; c <= cols; c++) {
          ctx!.beginPath();
          ctx!.moveTo(w / 2 + c * 32, horizon);
          ctx!.lineTo(w / 2 + c * 155, h);
          ctx!.stroke();
        }

        // Interactive Stations: 3 Mini Arcade Cabinets, DJ Turntable Booth, 2 Plush Beanbags
        const screenColors = ['#34d399', '#38bdf8', '#f472b6'];
        stations.forEach((st, idx) => {
          const sx = st.nx * w;
          const sy = st.ny * h;
          if (st.kind === 'arcade-cab') {
            const cw = 54;
            const ch = 84;
            const topY = sy - ch + 18;
            ctx!.fillStyle = '#111a30';
            ctx!.strokeStyle = 'rgba(255,255,255,0.14)';
            ctx!.lineWidth = 1.5;
            ctx!.beginPath();
            ctx!.roundRect(sx - cw / 2, topY, cw, ch, 7);
            ctx!.fill();
            ctx!.stroke();
            const sc = screenColors[(idx + (party > 0 ? Math.floor(t * 5) : 0)) % screenColors.length];
            // Marquee header
            ctx!.fillStyle = sc;
            ctx!.fillRect(sx - 21, topY + 6, 42, 8);
            // Animated gameplay CRT screen
            ctx!.fillStyle = '#060c18';
            ctx!.fillRect(sx - 20, topY + 18, 40, 28);
            ctx!.fillStyle = sc;
            ctx!.globalAlpha = 0.7;
            const barY = topY + 24 + Math.sin(t * 5 + idx) * 6;
            ctx!.fillRect(sx - 14, barY, 10, 4);
            ctx!.fillRect(sx + 4, topY + 34 - Math.cos(t * 4 + idx) * 5, 10, 4);
            ctx!.globalAlpha = 1;
            // Control deck joystick
            ctx!.fillStyle = '#1e293b';
            ctx!.fillRect(sx - 22, topY + 49, 44, 10);
            ctx!.fillStyle = '#f43f5e';
            ctx!.beginPath();
            ctx!.arc(sx - 11, topY + 52, 3, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.fillStyle = '#34d399';
            ctx!.beginPath();
            ctx!.arc(sx + 8, topY + 54, 2.3, 0, Math.PI * 2);
            ctx!.arc(sx + 15, topY + 54, 2.3, 0, Math.PI * 2);
            ctx!.fill();
          } else if (st.kind === 'dj-booth') {
            const hasDj = actorsRef.current.some((a) => a.stationId === st.id);
            // Neon pulse ring when DJing
            if (hasDj || party > 0) {
              const pulseR = 44 + ((t * 48) % 34);
              ctx!.strokeStyle = `rgba(236, 72, 153, ${Math.max(0, 0.55 - ((t * 48) % 34) / 62)})`;
              ctx!.lineWidth = 2;
              ctx!.beginPath();
              ctx!.ellipse(sx, sy + 14, pulseR, pulseR * 0.36, 0, 0, Math.PI * 2);
              ctx!.stroke();
            }
            // Booth table
            ctx!.fillStyle = '#10182b';
            ctx!.strokeStyle = hasDj ? '#ec4899' : 'rgba(56, 189, 248, 0.4)';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.roundRect(sx - 44, sy - 10, 88, 28, 7);
            ctx!.fill();
            ctx!.stroke();
            // Twin spinning vinyl decks
            [-22, 22].forEach((ox, dIdx) => {
              ctx!.fillStyle = '#050810';
              ctx!.beginPath();
              ctx!.arc(sx + ox, sy + 1, 10, 0, Math.PI * 2);
              ctx!.fill();
              ctx!.strokeStyle = dIdx === 0 ? '#38bdf8' : '#f472b6';
              ctx!.lineWidth = 1.5;
              ctx!.beginPath();
              ctx!.arc(sx + ox, sy + 1, 6, t * (hasDj ? 8 : 2), t * (hasDj ? 8 : 2) + 2.2);
              ctx!.stroke();
            });
            // Mini EQ bars
            for (let b = 0; b < 5; b++) {
              const bh = 4 + Math.abs(Math.sin(t * (hasDj ? 10 : 3) + b * 1.1)) * (hasDj ? 12 : 5);
              ctx!.fillStyle = b % 2 === 0 ? '#34d399' : '#fbbf24';
              ctx!.fillRect(sx - 9 + b * 4, sy + 13 - bh, 2.8, bh);
            }
          } else if (st.kind === 'beanbag') {
            ctx!.fillStyle = '#1e1b4b';
            ctx!.strokeStyle = 'rgba(168, 85, 247, 0.5)';
            ctx!.lineWidth = 1.8;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 4, 28, 15, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
            ctx!.fillStyle = 'rgba(192, 132, 252, 0.25)';
            ctx!.beginPath();
            ctx!.ellipse(sx - 6, sy, 12, 6, -0.2, 0, Math.PI * 2);
            ctx!.fill();
          }
        });
      } else if (activeBiome === 'reef') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#086788');
        bg.addColorStop(0.52, '#0a3d6b');
        bg.addColorStop(1, '#0c234b');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        for (let i = 0; i < 6; i++) {
          const bx = w * (0.08 + i * 0.17) + Math.sin(t * 0.6 + i) * 20;
          const beam = ctx!.createLinearGradient(bx, 0, bx + 45, h * 0.82);
          beam.addColorStop(0, 'rgba(103, 232, 249, 0.26)');
          beam.addColorStop(1, 'rgba(103, 232, 249, 0)');
          ctx!.fillStyle = beam;
          ctx!.beginPath();
          ctx!.moveTo(bx - 18, 0);
          ctx!.lineTo(bx + 28, 0);
          ctx!.lineTo(bx + 98, h * 0.86);
          ctx!.lineTo(bx - 32, h * 0.86);
          ctx!.closePath();
          ctx!.fill();
        }

        // Bright golden-turquoise coral lagoon sandy seabed
        const sandG = ctx!.createLinearGradient(0, h * 0.74, 0, h);
        sandG.addColorStop(0, '#1e587a');
        sandG.addColorStop(1, '#123756');
        ctx!.fillStyle = sandG;
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.79);
        ctx!.quadraticCurveTo(w * 0.35, h * 0.72, w * 0.7, h * 0.81);
        ctx!.quadraticCurveTo(w * 0.88, h * 0.85, w, h * 0.77);
        ctx!.lineTo(w, h);
        ctx!.lineTo(0, h);
        ctx!.closePath();
        ctx!.fill();

        // Colorful coral reef fans along the edges
        const corals = [
          { x: w * 0.08, y: h * 0.84, c: '#fb7185' },
          { x: w * 0.14, y: h * 0.87, c: '#fb923c' },
          { x: w * 0.89, y: h * 0.85, c: '#f472b6' },
          { x: w * 0.94, y: h * 0.88, c: '#34d399' },
        ];
        for (const cr of corals) {
          ctx!.fillStyle = cr.c;
          ctx!.beginPath();
          ctx!.arc(cr.x, cr.y, 16, Math.PI, 0);
          ctx!.arc(cr.x - 12, cr.y + 4, 12, Math.PI, 0);
          ctx!.arc(cr.x + 12, cr.y + 4, 12, Math.PI, 0);
          ctx!.fill();
        }

        for (let i = 0; i < 9; i++) {
          const kx = w * (0.05 + i * 0.115);
          const sway = Math.sin(t * 1.6 + i * 0.9) * 12;
          ctx!.strokeStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.32)' : 'rgba(34, 211, 238, 0.25)';
          ctx!.lineWidth = 6;
          ctx!.lineCap = 'round';
          ctx!.beginPath();
          ctx!.moveTo(kx, h);
          ctx!.quadraticCurveTo(kx + sway, h - 55, kx - sway * 0.6, h - 105 - (i % 3) * 22);
          ctx!.stroke();
        }

        for (const b of ambients) {
          const by = (1 - ((b.y + t * b.speed) % 1)) * h;
          const bx = b.x * w + Math.sin(t * 2 + b.phase) * 8;
          ctx!.strokeStyle = 'rgba(186, 230, 253, 0.34)';
          ctx!.lineWidth = 1.2;
          ctx!.beginPath();
          ctx!.arc(bx, by, b.r * 1.7, 0, Math.PI * 2);
          ctx!.stroke();
        }

        // Interactive Coral Lagoon Stations
        stations.forEach((st) => {
          const sx = st.nx * w;
          const sy = st.ny * h;
          if (st.kind === 'clam-tramp') {
            // Giant Clam Trampoline
            ctx!.fillStyle = '#db2777';
            ctx!.strokeStyle = '#f9a8d4';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 6, 36, 14, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
            ctx!.fillStyle = '#fbcfe8';
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 2, 24, 8, 0, 0, Math.PI * 2);
            ctx!.fill();
            // Glowing pearl
            ctx!.fillStyle = '#fff';
            ctx!.beginPath();
            ctx!.arc(sx, sy - 2 + Math.sin(t * 3) * 1.5, 7, 0, Math.PI * 2);
            ctx!.fill();
          } else if (st.kind === 'bubble-geyser') {
            ctx!.fillStyle = '#1e3a5f';
            ctx!.beginPath();
            ctx!.moveTo(sx - 24, sy + 16);
            ctx!.lineTo(sx - 12, sy - 6);
            ctx!.lineTo(sx + 12, sy - 6);
            ctx!.lineTo(sx + 24, sy + 16);
            ctx!.closePath();
            ctx!.fill();
            // Rising geyser bubble stream
            for (let b = 0; b < 7; b++) {
              const frac = (t * 0.9 + b / 7) % 1;
              const by = sy - 8 - frac * 170;
              const bx = sx + Math.sin(t * 4 + b * 2) * (6 + frac * 12);
              ctx!.strokeStyle = `rgba(125, 211, 252, ${(1 - frac) * 0.7})`;
              ctx!.lineWidth = 1.6;
              ctx!.beginPath();
              ctx!.arc(bx, by, 4 + frac * 6, 0, Math.PI * 2);
              ctx!.stroke();
            }
          } else if (st.kind === 'sunken-chest') {
            const inspected = actorsRef.current.some((a) => a.stationId === st.id);
            ctx!.fillStyle = '#92400e';
            ctx!.strokeStyle = '#fbbf24';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.roundRect(sx - 24, sy - 8, 48, 26, 4);
            ctx!.fill();
            ctx!.stroke();
            // Lid
            ctx!.fillStyle = '#b45309';
            ctx!.beginPath();
            ctx!.roundRect(sx - 25, sy - (inspected ? 22 : 16), 50, 11, 4);
            ctx!.fill();
            ctx!.stroke();
            if (inspected) {
              const g = ctx!.createRadialGradient(sx, sy - 10, 2, sx, sy - 10, 34);
              g.addColorStop(0, 'rgba(253, 224, 71, 0.7)');
              g.addColorStop(1, 'rgba(253, 224, 71, 0)');
              ctx!.fillStyle = g;
              ctx!.beginPath();
              ctx!.arc(sx, sy - 10, 34, 0, Math.PI * 2);
              ctx!.fill();
            }
          }
        });
      } else if (activeBiome === 'space') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#100a2c');
        bg.addColorStop(0.55, '#211352');
        bg.addColorStop(1, '#121036');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        const neb = ctx!.createRadialGradient(w * 0.72, h * 0.26, 12, w * 0.72, h * 0.26, 260);
        neb.addColorStop(0, 'rgba(236, 72, 153, 0.34)');
        neb.addColorStop(0.45, 'rgba(139, 92, 246, 0.2)');
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = neb;
        ctx!.fillRect(0, 0, w, h);

        const neb2 = ctx!.createRadialGradient(w * 0.24, h * 0.32, 10, w * 0.24, h * 0.32, 220);
        neb2.addColorStop(0, 'rgba(34, 211, 238, 0.26)');
        neb2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = neb2;
        ctx!.fillRect(0, 0, w, h);

        for (const st of ambients) {
          const alpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.4 + st.phase));
          ctx!.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(st.x * w, st.y * h * 0.74, st.r * 0.85, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Ringed planet
        const px = w * 0.78;
        const py = h * 0.23;
        ctx!.fillStyle = '#4f46e5';
        ctx!.beginPath();
        ctx!.arc(px, py, 28, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.ellipse(px, py, 50, 12, -0.25, 0, Math.PI * 2);
        ctx!.stroke();

        // Lunar station glass deck
        ctx!.fillStyle = 'rgba(30, 41, 59, 0.45)';
        ctx!.fillRect(0, h * 0.72, w, h * 0.28);
        ctx!.strokeStyle = 'rgba(168, 85, 247, 0.35)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.72);
        ctx!.lineTo(w, h * 0.72);
        ctx!.stroke();

        // Interactive Space Stations
        stations.forEach((st) => {
          const sx = st.nx * w;
          const sy = st.ny * h;
          if (st.kind === 'jump-pad') {
            ctx!.fillStyle = '#1e1b4b';
            ctx!.strokeStyle = '#38bdf8';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 6, 30, 10, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
            const lift = (t * 28) % 24;
            ctx!.strokeStyle = `rgba(56, 189, 248, ${1 - lift / 24})`;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 4 - lift, 22 - lift * 0.3, 7, 0, 0, Math.PI * 2);
            ctx!.stroke();
          } else if (st.kind === 'telescope') {
            ctx!.strokeStyle = '#94a3b8';
            ctx!.lineWidth = 3;
            ctx!.beginPath();
            ctx!.moveTo(sx, sy - 6);
            ctx!.lineTo(sx - 12, sy + 14);
            ctx!.moveTo(sx, sy - 6);
            ctx!.lineTo(sx + 12, sy + 14);
            ctx!.stroke();
            ctx!.save();
            ctx!.translate(sx, sy - 10);
            ctx!.rotate(-0.48 + Math.sin(t * 0.8) * 0.08);
            ctx!.fillStyle = '#e2e8f0';
            ctx!.fillRect(-16, -6, 36, 11);
            ctx!.fillStyle = '#38bdf8';
            ctx!.fillRect(18, -7, 6, 13);
            ctx!.restore();
          }
        });
      } else {
        // Cozy Twilight Meadow with Fairy Lantern String & Lush Painted Hills
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#181446');
        bg.addColorStop(0.45, '#1b355c');
        bg.addColorStop(1, '#10352d');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Soft glowing harvest moon halo
        const moonHalo = ctx!.createRadialGradient(w * 0.82, h * 0.17, 10, w * 0.82, h * 0.17, 78);
        moonHalo.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
        moonHalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx!.fillStyle = moonHalo;
        ctx!.beginPath();
        ctx!.arc(w * 0.82, h * 0.17, 78, 0, Math.PI * 2);
        ctx!.fill();

        // Crescent moon
        ctx!.fillStyle = '#fef08a';
        ctx!.beginPath();
        ctx!.arc(w * 0.82, h * 0.17, 22, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#191d4d';
        ctx!.beginPath();
        ctx!.arc(w * 0.82 + 8, h * 0.17 - 4, 20, 0, Math.PI * 2);
        ctx!.fill();

        // Overhead Festive Warm Paper Fairy Lantern String!
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.moveTo(0, 26);
        ctx!.quadraticCurveTo(w * 0.5, 62, w, 26);
        ctx!.stroke();
        const lanternColors = ['#fbbf24', '#fb7185', '#34d399', '#38bdf8', '#f472b6'];
        for (let l = 1; l <= 9; l++) {
          const u = l / 10;
          const lx = u * w;
          const ly = (1 - u) * (1 - u) * 26 + 2 * (1 - u) * u * 62 + u * u * 26 + 6;
          const lc = lanternColors[l % lanternColors.length];
          const lg = ctx!.createRadialGradient(lx, ly, 1, lx, ly, 18);
          lg.addColorStop(0, lc + '88');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx!.fillStyle = lg;
          ctx!.beginPath();
          ctx!.arc(lx, ly, 18, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.fillStyle = lc;
          ctx!.beginPath();
          ctx!.arc(lx, ly, 5, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Lush Multi-Layer Emerald Rolling Hills
        const hill1 = ctx!.createLinearGradient(0, h * 0.38, 0, h);
        hill1.addColorStop(0, '#185443');
        hill1.addColorStop(1, '#0e362c');
        ctx!.fillStyle = hill1;
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.52);
        ctx!.quadraticCurveTo(w * 0.28, h * 0.36, w * 0.62, h * 0.48);
        ctx!.quadraticCurveTo(w * 0.85, h * 0.55, w, h * 0.42);
        ctx!.lineTo(w, h);
        ctx!.lineTo(0, h);
        ctx!.closePath();
        ctx!.fill();

        const hill2 = ctx!.createLinearGradient(0, h * 0.54, 0, h);
        hill2.addColorStop(0, '#1b674c');
        hill2.addColorStop(1, '#0e3f32');
        ctx!.fillStyle = hill2;
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.66);
        ctx!.quadraticCurveTo(w * 0.4, h * 0.54, w * 0.78, h * 0.64);
        ctx!.quadraticCurveTo(w * 0.92, h * 0.68, w, h * 0.6);
        ctx!.lineTo(w, h);
        ctx!.lineTo(0, h);
        ctx!.closePath();
        ctx!.fill();

        // Floating golden fireflies
        for (const ff of ambients.slice(0, 22)) {
          const fx2 = ((ff.x + Math.sin(t * 0.4 + ff.phase) * 0.06 + 1) % 1) * w;
          const fy2 = ((ff.y * 0.75 + Math.cos(t * 0.5 + ff.phase) * 0.04 + 1) % 0.85) * h;
          const alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 3 + ff.phase));
          ctx!.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(fx2, fy2, ff.r, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Interactive Meadow Stations: Campfire, Giant Mushrooms, Pixel Pond
        stations.forEach((st) => {
          const sx = st.nx * w;
          const sy = st.ny * h;
          if (st.kind === 'campfire') {
            const fireGlow = ctx!.createRadialGradient(sx, sy, 4, sx, sy, 74 + Math.sin(t * 7) * 7);
            fireGlow.addColorStop(0, 'rgba(251, 146, 60, 0.44)');
            fireGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx!.fillStyle = fireGlow;
            ctx!.beginPath();
            ctx!.arc(sx, sy, 80, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.fillStyle = '#78350f';
            ctx!.fillRect(sx - 14, sy + 4, 28, 6);
            ctx!.fillStyle = '#f97316';
            ctx!.beginPath();
            ctx!.arc(sx, sy, 8 + Math.sin(t * 10) * 1.8, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.fillStyle = '#fde047';
            ctx!.beginPath();
            ctx!.arc(sx, sy + 1, 4.5, 0, Math.PI * 2);
            ctx!.fill();
          } else if (st.kind === 'shroom') {
            ctx!.fillStyle = '#fde68a';
            ctx!.fillRect(sx - 7, sy - 2, 14, 18);
            ctx!.fillStyle = '#ef4444';
            ctx!.beginPath();
            ctx!.ellipse(sx, sy - 4, 26, 13, 0, Math.PI, 0);
            ctx!.closePath();
            ctx!.fill();
            ctx!.fillStyle = '#fff';
            ctx!.beginPath();
            ctx!.arc(sx - 10, sy - 9, 3.2, 0, Math.PI * 2);
            ctx!.arc(sx + 6, sy - 11, 3.6, 0, Math.PI * 2);
            ctx!.arc(sx + 15, sy - 6, 2.4, 0, Math.PI * 2);
            ctx!.fill();
          } else if (st.kind === 'pond') {
            ctx!.fillStyle = '#0ea5e9';
            ctx!.globalAlpha = 0.35;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 4, 42, 18, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.globalAlpha = 1;
            ctx!.strokeStyle = 'rgba(186, 230, 253, 0.5)';
            ctx!.lineWidth = 1.2;
            const rip = (t * 18) % 20;
            ctx!.beginPath();
            ctx!.ellipse(sx - 6, sy + 4, 8 + rip, 3 + rip * 0.4, 0, 0, Math.PI * 2);
            ctx!.stroke();
          }
        });
      }

      // Highlight interactive Play-Station drop targets when dragging a sprite!
      if (isDragging) {
        for (const st of stations) {
          const sx = st.nx * w;
          const sy = st.ny * h;
          ctx!.save();
          ctx!.setLineDash([5, 4]);
          ctx!.strokeStyle = 'rgba(52, 211, 153, 0.72)';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.arc(sx, sy, st.radius, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.setLineDash([]);
          ctx!.fillStyle = 'rgba(8, 12, 20, 0.85)';
          ctx!.beginPath();
          ctx!.roundRect(sx - 44, sy - st.radius - 20, 88, 18, 6);
          ctx!.fill();
          ctx!.fillStyle = '#34d399';
          ctx!.font = 'bold 10px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(st.label, sx, sy - st.radius - 11);
          ctx!.restore();
        }
      }

      if (party > 0) {
        const spotColors = ['rgba(52,211,153,0.14)', 'rgba(236,72,153,0.14)', 'rgba(56,189,248,0.14)'];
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
      const w = canvas!.clientWidth || 960;
      const h = canvas!.clientHeight || 520;
      if (canvas!.width !== Math.round(w * dpr) || canvas!.height !== Math.round(h * dpr)) {
        canvas!.width = Math.round(w * dpr);
        canvas!.height = Math.round(h * dpr);
      }

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const activeBiome = biomeRef.current;
      const isFloatBiome = activeBiome === 'reef' || activeBiome === 'space';
      const isDragging = Boolean(dragRef.current.actorId && dragRef.current.moved);
      drawBiomeAndStations(w, h, elapsed, activeBiome, partyRef.current, isDragging);

      const minY = isFloatBiome ? h * 0.2 : h * 0.38;
      const maxY = h - 24;
      const actors = actorsRef.current;
      const treats = treatsRef.current;
      const stations = BIOME_STATIONS[activeBiome];

      // Shooting stars in Starlight Station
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
          ctx!.fillStyle = '#fef08a';
          ctx!.beginPath();
          ctx!.arc(st.x, st.y, 4.5, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // Periodic Thank-You Gift Coin dropped by a happy unlocked sprite!
      if (actors.length > 0 && coinsRef.current.length < 2) {
        coinSpawnTimerRef.current -= dt;
        if (coinSpawnTimerRef.current <= 0) {
          coinSpawnTimerRef.current = 15 + Math.random() * 9;
          const donor = actors[Math.floor(Math.random() * actors.length)];
          coinsRef.current.push({
            id: Date.now() + Math.random(),
            x: Math.max(56, Math.min(w - 56, donor.x + (Math.random() - 0.5) * 44)),
            y: Math.max(minY + 14, Math.min(maxY - 12, donor.y + 8)),
            age: 0,
            bobPhase: Math.random() * Math.PI * 2,
          });
          donor.hopVel = 150;
          donor.emote = '+5';
          donor.emoteTimer = 2.0;
        }
      }

      // Draw & expire Thank-You Gift Coins
      for (let i = coinsRef.current.length - 1; i >= 0; i--) {
        const c = coinsRef.current[i];
        c.age += dt;
        if (c.age > 18) {
          coinsRef.current.splice(i, 1);
          continue;
        }
        const bob = Math.sin(elapsed * 5 + c.bobPhase) * 4;
        const glow = ctx!.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, 22);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx!.fillStyle = glow;
        ctx!.beginPath();
        ctx!.arc(c.x, c.y + bob, 22, 0, Math.PI * 2);
        ctx!.fill();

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

      // Update & Draw Physics Beach Ball
      const ball = ballRef.current;
      if (ball.active) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.vx *= Math.pow(0.58, dt);
        ball.vy *= Math.pow(0.58, dt);
        ball.rot += (ball.vx * dt) / 14;
        ball.z += ball.vz * dt;
        ball.vz -= (activeBiome === 'space' ? 210 : 520) * dt;
        if (ball.z < 0) {
          ball.z = 0;
          ball.vz = Math.abs(ball.vz) > 40 ? -ball.vz * 0.62 : 0;
        }
        if (ball.x < 28) {
          ball.x = 28;
          ball.vx = Math.abs(ball.vx) * 0.85;
        } else if (ball.x > w - 28) {
          ball.x = w - 28;
          ball.vx = -Math.abs(ball.vx) * 0.85;
        }
        if (ball.y < minY) {
          ball.y = minY;
          ball.vy = Math.abs(ball.vy) * 0.85;
        } else if (ball.y > maxY) {
          ball.y = maxY;
          ball.vy = -Math.abs(ball.vy) * 0.85;
        }
        // Shadow
        ctx!.fillStyle = 'rgba(0,0,0,0.38)';
        ctx!.beginPath();
        ctx!.ellipse(ball.x, ball.y + 8, 13, 4.5, 0, 0, Math.PI * 2);
        ctx!.fill();
        // Multi-panel beach ball
        const by = ball.y - ball.z - 8;
        ctx!.save();
        ctx!.translate(ball.x, by);
        ctx!.rotate(ball.rot);
        const segColors = ['#34d399', '#f8fafc', '#f472b6', '#f8fafc', '#38bdf8', '#fbbf24'];
        for (let s = 0; s < 6; s++) {
          ctx!.fillStyle = segColors[s];
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.arc(0, 0, 14, (s * Math.PI) / 3, ((s + 1) * Math.PI) / 3);
          ctx!.closePath();
          ctx!.fill();
        }
        ctx!.fillStyle = '#fff';
        ctx!.beginPath();
        ctx!.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.arc(0, 0, 14, 0, Math.PI * 2);
        ctx!.stroke();
        ctx!.restore();
      }

      // Draw & animate treats
      for (const tr of treats) {
        tr.age += dt;
        const bob = Math.sin(elapsed * 5 + tr.id) * 2.5;
        ctx!.fillStyle = 'rgba(0,0,0,0.35)';
        ctx!.beginPath();
        ctx!.ellipse(tr.x, tr.y + 8, 9, 3.2, 0, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.fillStyle = tr.color;
        ctx!.beginPath();
        ctx!.arc(tr.x, tr.y + bob, 7, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = '#fff';
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
        ctx!.fillStyle = '#fff';
        ctx!.beginPath();
        ctx!.arc(tr.x - 2, tr.y + bob - 2, 2, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Update actors
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        a.phase += dt * (partyRef.current > 0 ? 7.8 : 3.6);
        a.stateTimer -= dt;
        if (a.emoteTimer > 0) a.emoteTimer -= dt;
        if (a.welcomeTimer > 0) a.welcomeTimer -= dt;

        // If currently dragged by player, stick smoothly to pointer!
        if (dragRef.current.actorId === a.sprite.id && dragRef.current.moved) {
          a.x = dragRef.current.curX;
          a.y = dragRef.current.curY + a.size * 0.25;
          a.hopHeight = 14;
          a.vx = 0;
          a.vy = 0;
          continue;
        }

        // Stacked totem buddy rides on friend's head!
        if (a.state === 'stacked' && a.stackedOnId) {
          const base = actors.find((other) => other.sprite.id === a.stackedOnId);
          if (!base || a.stateTimer <= 0) {
            a.state = 'wander';
            a.stackedOnId = null;
            a.hopVel = 150;
            a.stateTimer = 2.0;
          } else {
            a.x = base.x + Math.sin(elapsed * 4) * 2;
            a.y = base.y + 0.5;
            a.hopHeight = base.hopHeight + base.size * 0.66;
            a.facing = base.facing;
            continue;
          }
        }

        // Gravity for celebratory/hop jumps
        if (a.hopHeight > 0 || a.hopVel > 0) {
          a.hopHeight += a.hopVel * dt;
          a.hopVel -= (activeBiome === 'space' ? 280 : 580) * dt;
          if (a.hopHeight <= 0) {
            a.hopHeight = 0;
            a.hopVel = 0;
          }
        }

        // Priority 1: Chase nearest Treat! (Foodies smell treats from nearly across the entire world!)
        const pMeta = PERSONALITY_META[a.sprite.personality];
        const isFoodie = a.sprite.personality === 'foodie';
        let targetTreatIdx = -1;
        let bestDist = isFoodie ? 480 : 270;
        for (let tIdx = 0; tIdx < treats.length; tIdx++) {
          const d = Math.hypot(treats[tIdx].x - a.x, treats[tIdx].y - a.y);
          if (d < bestDist) {
            bestDist = d;
            targetTreatIdx = tIdx;
          }
        }

        if (targetTreatIdx !== -1) {
          a.stationId = null;
          const tr = treats[targetTreatIdx];
          const dx = tr.x - a.x;
          const dy = tr.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const chaseSpd = isFoodie ? 142 : 95 * pMeta.speedMult;
          a.vx = (dx / dist) * chaseSpd;
          a.vy = (dy / dist) * chaseSpd;
          a.facing = a.vx >= 0 ? 1 : -1;
          if (a.emoteTimer <= 0) {
            a.emote = isFoodie ? 'YUM!!' : '!';
            a.emoteTimer = 0.9;
          }
          if (dist < 22) {
            treats.splice(targetTreatIdx, 1);
            a.hopVel = isFoodie ? 240 : 205;
            a.emote = isFoodie ? 'DELISH!' : '♥';
            a.emoteTimer = 1.9;
            spawnBurst(tr.x, tr.y, tr.color, '♥');
            playChirp(4);
          }
        } else if (ball.active && Math.hypot(ball.x - a.x, ball.y - a.y) < 190) {
          // Priority 2: Chase & Kick the Beach Ball!
          a.stationId = null;
          const dx = ball.x - a.x;
          const dy = ball.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          a.vx = (dx / dist) * 86;
          a.vy = (dy / dist) * 86;
          a.facing = a.vx >= 0 ? 1 : -1;
          if (dist < 26 && ball.z < 28) {
            ball.vx = (dx / dist) * (190 + Math.random() * 130) + (Math.random() - 0.5) * 90;
            ball.vy = (dy / dist) * (110 + Math.random() * 70) + (Math.random() - 0.5) * 60;
            ball.vz = 155 + Math.random() * 75;
            a.hopVel = 155;
            a.emote = 'KICK!';
            a.emoteTimer = 1.2;
            spawnBurst(ball.x, ball.y - 10, '#38bdf8');
            playChirp(5, 'triangle');
          }
        } else if (partyRef.current > 0) {
          if (a.hopHeight === 0 && Math.random() < dt * 2.5) {
            a.hopVel = 155 + Math.random() * 85;
          }
          a.vx += Math.sin(elapsed * 4.5 + a.phase) * 18 * dt;
        } else if (a.state === 'tag-chase' && a.targetActorId) {
          const target = actors.find((other) => other.sprite.id === a.targetActorId);
          if (!target || a.stateTimer <= 0) {
            a.state = 'wander';
            a.targetActorId = null;
            a.stateTimer = 2.0;
          } else {
            const dx = target.x - a.x;
            const dy = target.y - a.y;
            const dist = Math.hypot(dx, dy) || 1;
            a.vx = (dx / dist) * 76;
            a.vy = (dy / dist) * 76;
            a.facing = a.vx >= 0 ? 1 : -1;
            if (dist < 30) {
              // Tagged! Swap roles joyfully
              spawnBurst(target.x, target.y - 24, '#f472b6', 'TAG!');
              a.state = 'happy';
              a.targetActorId = null;
              a.stateTimer = 1.8;
              a.hopVel = 175;
              a.emote = 'HAHA';
              a.emoteTimer = 1.6;
              target.hopVel = 195;
              target.emote = 'TAG!';
              target.emoteTimer = 1.8;
              playChirp(3);
            }
          }
        } else if (a.state === 'station' && a.stationId) {
          const st = stations.find((s) => s.id === a.stationId);
          if (!st || a.stateTimer <= 0) {
            a.stationId = null;
            a.state = 'wander';
            a.stateTimer = 1.6;
          } else {
            const tx = st.nx * w;
            const ty = st.ny * h + (st.kind === 'arcade-cab' ? 28 : 8);
            const dx = tx - a.x;
            const dy = ty - a.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 16) {
              a.vx = (dx / dist) * 58;
              a.vy = (dy / dist) * 58;
            } else {
              a.vx = 0;
              a.vy = 0;
              if (
                (st.kind === 'clam-tramp' || st.kind === 'shroom' || st.kind === 'jump-pad') &&
                a.hopHeight === 0
              ) {
                a.hopVel = st.kind === 'jump-pad' ? 285 : 245;
                a.emote = st.kind === 'jump-pad' ? '0G!' : 'BOING!';
                a.emoteTimer = 1.5;
                spawnBurst(a.x, a.y - 10, '#38bdf8');
              } else if (st.kind === 'arcade-cab' && a.hopHeight === 0 && Math.random() < dt * 2.2) {
                a.hopVel = 75;
                if (a.emoteTimer <= 0) {
                  a.emote = Math.random() > 0.5 ? 'GG!' : '+100';
                  a.emoteTimer = 1.4;
                }
              } else if (st.kind === 'dj-booth' && a.hopHeight === 0 && Math.random() < dt * 2.4) {
                a.hopVel = 95;
                if (a.emoteTimer <= 0) {
                  a.emote = '♪';
                  a.emoteTimer = 1.5;
                }
              } else if (st.kind === 'campfire' && a.emoteTimer <= 0 && Math.random() < dt * 0.6) {
                a.emote = 'YUM';
                a.emoteTimer = 1.8;
              }
            }
          }
        } else if (a.stateTimer <= 0) {
          a.stationId = null;
          const pers = a.sprite.personality;
          const roll = Math.random();
          const stationChance = pers === 'showoff' || pers === 'dreamer' || pers === 'foodie' ? 0.44 : 0.34;
          const tagChance = pers === 'mischievous' || pers === 'hyper' ? 0.2 : 0.09;
          const stackChance = pers === 'showoff' || pers === 'loyal' ? 0.14 : 0.07;
          const restChance = pers === 'chill' || pers === 'shy' ? 0.22 : 0.09;

          if (roll < stationChance && stations.length > 0) {
            // Personality-weighted Play-Station preference!
            const preferredKinds: Record<string, StationKind[]> = {
              showoff: ['dj-booth', 'clam-tramp', 'jump-pad', 'shroom'],
              foodie: ['campfire', 'sunken-chest'],
              chill: ['beanbag', 'pond', 'bubble-geyser'],
              dreamer: ['telescope', 'bubble-geyser', 'pond'],
              hyper: ['arcade-cab', 'clam-tramp', 'jump-pad', 'shroom'],
              shy: ['beanbag', 'telescope', 'shroom'],
              mischievous: ['dj-booth', 'sunken-chest', 'arcade-cab'],
              loyal: ['campfire', 'arcade-cab', 'dj-booth'],
            };
            const prefs = preferredKinds[pers] || [];
            const matching = stations.filter((s) => prefs.includes(s.kind));
            const pickPool = matching.length > 0 && Math.random() < 0.72 ? matching : stations;
            const pick = pickPool[Math.floor(Math.random() * pickPool.length)];
            a.state = 'station';
            a.stationId = pick.id;
            a.stateTimer = 5.5 + Math.random() * 4.0;
          } else if (roll < stationChance + tagChance && actors.length >= 2) {
            // Playful Tag Chase!
            const others = actors.filter((o) => o.sprite.id !== a.sprite.id && o.state !== 'stacked');
            if (others.length > 0) {
              const target = others[Math.floor(Math.random() * others.length)];
              a.state = 'tag-chase';
              a.targetActorId = target.sprite.id;
              a.stateTimer = 4.2;
              a.emote = pers === 'mischievous' ? 'HEHE!' : 'TAG!';
              a.emoteTimer = 2.0;
            }
          } else if (roll < stationChance + tagChance + stackChance && actors.length >= 2) {
            // 2-Sprite Totem Stack!
            const near = actors.find(
              (o) =>
                o.sprite.id !== a.sprite.id &&
                o.state !== 'stacked' &&
                !actors.some((x) => x.stackedOnId === o.sprite.id) &&
                Math.hypot(o.x - a.x, o.y - a.y) < 130
            );
            if (near) {
              a.state = 'stacked';
              a.stackedOnId = near.sprite.id;
              a.stateTimer = 3.8;
              a.emote = pers === 'showoff' ? 'TA-DA!' : 'STACK!';
              a.emoteTimer = 1.9;
              near.emote = '♥';
              near.emoteTimer = 1.6;
              playChirp(4);
            }
          } else if (roll < stationChance + tagChance + stackChance + restChance) {
            a.state = 'rest';
            a.vx = 0;
            a.vy = 0;
            a.stateTimer = 2.2 + Math.random() * 2.4;
            a.emote = pers === 'dreamer' ? '✦' : 'Zzz';
            a.emoteTimer = 2.2;
          } else {
            a.state = 'wander';
            const speed = ((a.sprite.motion === 'glide' ? 30 : 24) + Math.random() * 24) * pMeta.speedMult;
            const ang = Math.random() * Math.PI * 2;
            a.vx = Math.cos(ang) * speed;
            a.vy = Math.sin(ang) * speed * (isFloatBiome ? 0.65 : 0.44);
            a.stateTimer = 2.0 + Math.random() * 2.8;
            if ((a.sprite.motion === 'hop' || pers === 'hyper') && a.hopHeight === 0 && Math.random() < 0.62) {
              a.hopVel = (118 + Math.random() * 48) * (pers === 'hyper' ? 1.18 : 1);
            }
          }
        }

        a.x += a.vx * dt;
        a.y += a.vy * dt;

        // Soft arena boundaries
        if (a.x < 42) {
          a.x = 42;
          a.vx = Math.abs(a.vx);
        } else if (a.x > w - 42) {
          a.x = w - 42;
          a.vx = -Math.abs(a.vx);
        }
        if (a.y < minY) {
          a.y = minY;
          a.vy = Math.abs(a.vy);
        } else if (a.y > maxY) {
          a.y = maxY;
          a.vy = -Math.abs(a.vy);
        }
        if (Math.abs(a.vx) > 2) a.facing = a.vx >= 0 ? 1 : -1;

        // Dynamic Personality-Driven Pairwise Sprite-to-Sprite Scenarios!
        if (a.emoteTimer <= 0 && Math.random() < dt * 0.28) {
          for (let j = i + 1; j < actors.length; j++) {
            const b = actors[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < 68 && b.emoteTimer <= 0) {
              const pa = a.sprite.personality;
              const pb = b.sprite.personality;
              const midX = (a.x + b.x) / 2;
              const midY = (a.y + b.y) / 2 - 22;

              if (pa === 'mischievous' && (pb === 'shy' || pb === 'chill')) {
                // Cheeky confetti prank!
                a.emote = 'BOO!';
                b.emote = 'EEK!';
                b.hopVel = 220;
                a.hopVel = 140;
                spawnBurst(midX, midY, '#e879f9', 'HAHA!', true);
                setStatusMsg(
                  `${a.sprite.name} (Mischievous) startled ${b.sprite.name} with a cheeky prank — both started laughing!`
                );
              } else if (pa === 'foodie' || pb === 'foodie') {
                // Snack Share Picnic over Favorite Item!
                const host = pa === 'foodie' ? a : b;
                const guest = pa === 'foodie' ? b : a;
                host.emote = 'SNACK!';
                guest.emote = 'YUM ♥';
                host.hopVel = 135;
                guest.hopVel = 145;
                spawnBurst(midX, midY, '#fb923c', '♥');
                setStatusMsg(
                  `${host.sprite.name} shared its favorite ${host.sprite.favoriteItem} with ${guest.sprite.name}!`
                );
              } else if ((pa === 'hyper' || pa === 'showoff') && (pb === 'hyper' || pb === 'showoff')) {
                // Rival Arcade Showdown!
                a.emote = 'VS!';
                b.emote = '1UP!';
                a.hopVel = 195;
                b.hopVel = 195;
                spawnBurst(midX, midY, '#22d3ee', 'GG!');
                setStatusMsg(
                  `${a.sprite.name} & ${b.sprite.name} sparked a playful rival showdown in ${BIOMES.find((x) => x.id === activeBiome)?.name}!`
                );
              } else if ((pa === 'loyal' || pb === 'loyal') && (pa === 'shy' || pb === 'shy')) {
                // Gentle comfort for Shy friend
                const pal = pa === 'loyal' ? a : b;
                const shyOne = pa === 'loyal' ? b : a;
                pal.emote = '♥';
                shyOne.emote = '>///<';
                shyOne.hopVel = 120;
                spawnBurst(midX, midY, '#f9a8d4', '♥♥');
                setStatusMsg(`${pal.sprite.name} cheered up shy ${shyOne.sprite.name} with warm sparkles!`);
              } else if (pa === 'dreamer' || pb === 'dreamer') {
                // Cosmic Daydream together
                a.emote = '✦';
                b.emote = '~';
                a.state = 'rest';
                a.vx = 0;
                a.vy = 0;
                a.stateTimer = 2.0;
                setStatusMsg(
                  `${a.sprite.name} & ${b.sprite.name} paused to daydream about ${a.sprite.favoriteItem} together.`
                );
              } else if (a.sprite.series === b.sprite.series) {
                // Same-series Besties High-Five!
                a.emote = 'HIGH-5!';
                b.emote = '★';
                a.hopVel = 185;
                b.hopVel = 185;
                spawnBurst(midX, midY, '#fde047', '★');
                setStatusMsg(
                  `${getSeriesMeta(a.sprite.series).shortName} besties ${a.sprite.name} & ${b.sprite.name} traded a synchronized high-five!`
                );
              } else {
                const icons = ['♥', '★', '♪', 'HI!'];
                const pick = icons[Math.floor(Math.random() * icons.length)];
                a.emote = pick;
                b.emote = pick;
              }
              a.emoteTimer = 2.1;
              b.emoteTimer = 2.1;
              break;
            }
          }
        }
      }

      // Draw depth-sorted unlocked sprites
      const drawOrder = [...actors].sort((a, b) => a.y - b.y);
      for (const a of drawOrder) {
        const img = imgCacheRef.current.get(a.sprite.id);
        const grabbed = dragRef.current.actorId === a.sprite.id && dragRef.current.moved;
        const bobOffset = grabbed
          ? 0
          : isFloatBiome
            ? Math.sin(a.phase) * 7
            : a.state === 'rest'
              ? Math.sin(a.phase * 0.6) * 1.2
              : Math.abs(Math.sin(a.phase)) * (a.sprite.motion === 'hop' ? 6 : 3);

        const drawY = a.y - a.hopHeight - bobOffset;
        const squash = grabbed
          ? 0.92
          : a.hopHeight > 6
            ? 0.93
            : a.state === 'rest'
              ? 1.04 + Math.sin(a.phase * 0.6) * 0.02
              : 1 + Math.sin(a.phase * 2) * 0.03;

        // Soft realistic contact shadow grounding every sprite in the world
        if (a.state !== 'stacked') {
          ctx!.fillStyle = 'rgba(6, 4, 24, 0.42)';
          ctx!.beginPath();
          ctx!.ellipse(
            a.x,
            a.y - 1,
            Math.max(10, a.size * 0.32 - a.hopHeight * 0.08),
            Math.max(4, a.size * 0.1 - a.hopHeight * 0.025),
            0,
            0,
            Math.PI * 2
          );
          ctx!.fill();
        }

        // Welcome gold aura or rarity halo on floor
        if (a.welcomeTimer > 0) {
          ctx!.save();
          ctx!.strokeStyle = '#fbbf24';
          ctx!.lineWidth = 2.8;
          ctx!.beginPath();
          ctx!.ellipse(
            a.x,
            a.y - 2,
            a.size * 0.44 + Math.sin(elapsed * 8) * 3,
            a.size * 0.14,
            0,
            0,
            Math.PI * 2
          );
          ctx!.stroke();
          ctx!.restore();
        } else if (a.sprite.rarity !== 'common' && a.state !== 'stacked') {
          ctx!.save();
          ctx!.strokeStyle = RARITY_CONFIG[a.sprite.rarity].glow;
          ctx!.lineWidth = a.sprite.rarity === 'mythic' ? 2.4 : 1.5;
          ctx!.beginPath();
          ctx!.ellipse(a.x, a.y - 2, a.size * 0.34, a.size * 0.11, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        }

        // Draw crisp vector sprite (with cute pendulum wiggle when grabbed!)
        if (img && img.complete && img.naturalWidth > 0) {
          ctx!.save();
          ctx!.translate(a.x, drawY);
          if (grabbed) {
            ctx!.rotate(Math.sin(elapsed * 18) * 0.16);
          }
          ctx!.scale(a.facing * squash, 2 - squash);
          ctx!.drawImage(img, -a.size / 2, -a.size + 6, a.size, a.size);
          ctx!.restore();
        }

        // Campfire marshmallow stick visual when sprite is at the campfire!
        if (activeBiome === 'meadow' && a.state === 'station' && a.stationId === 'fire-1') {
          const fireX = w * 0.5;
          const dir = fireX >= a.x ? 1 : -1;
          ctx!.strokeStyle = '#a16207';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.moveTo(a.x + dir * 10, drawY - 18);
          ctx!.lineTo(a.x + dir * 32, drawY - 26 + Math.sin(elapsed * 4) * 2);
          ctx!.stroke();
          ctx!.fillStyle = '#fff';
          ctx!.beginPath();
          ctx!.arc(a.x + dir * 33, drawY - 26 + Math.sin(elapsed * 4) * 2, 4, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Floating emote bubble
        if (a.emoteTimer > 0 && a.emote) {
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, a.emoteTimer);
          const bx = a.x;
          const by = drawY - a.size + 2;
          const pillW = Math.max(28, a.emote.length * 7 + 14);
          ctx!.fillStyle = 'rgba(8, 12, 20, 0.9)';
          ctx!.strokeStyle =
            a.emote === 'NEW!' ? 'rgba(251, 191, 36, 0.7)' : 'rgba(255,255,255,0.2)';
          ctx!.lineWidth = 1.2;
          ctx!.beginPath();
          ctx!.roundRect(bx - pillW / 2, by - 15, pillW, 19, 9);
          ctx!.fill();
          ctx!.stroke();
          ctx!.fillStyle =
            a.emote === '♥'
              ? '#fb7185'
              : a.emote === 'NEW!' || a.emote === '★' || a.emote === '+5'
                ? '#fde047'
                : '#34d399';
          ctx!.font = 'bold 10.5px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(a.emote, bx, by - 5.5);
          ctx!.restore();
        }
      }

      // Draw & update particles & celebration confetti
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.text) p.vy += (p.confetti ? 180 : 120) * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx!.save();
        ctx!.globalAlpha = alpha;
        if (p.text) {
          ctx!.fillStyle = p.color;
          ctx!.font = `bold ${p.size}px Inter, sans-serif`;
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
    <div className="space-y-4">
      {/* Main Interactive Sanctuary Stage */}
      <section
        ref={stageRef}
        className="cabinet-frame overflow-hidden rounded-3xl"
      >
        {/* Top Biome Switcher & Interactive Toy Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-indigo-300/20 bg-[#191642]/95 px-4 py-3">
          {/* 4 Interactive Biomes */}
          <div className="flex flex-wrap items-center gap-1.5">
            {BIOMES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBiome(b.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  biome === b.id
                    ? 'border-white/45 bg-white/18 text-white shadow-md'
                    : 'border-indigo-300/20 bg-[#110e2c] text-indigo-200/80 hover:border-cyan-300/45 hover:text-white'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shadow-sm"
                  style={{ backgroundColor: b.accent }}
                  aria-hidden="true"
                />
                <span>{b.name}</span>
              </button>
            ))}
          </div>

          {/* Sanctuary Toys */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDropTreatsButton}
              disabled={activeSprites.length === 0}
              className="btn-arcade btn-arcade-mint rounded-xl px-3.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{feedClaimed ? 'Drop Treats' : 'Feed (+15)'}</span>
            </button>
            <button
              type="button"
              onClick={handleTossBeachBall}
              disabled={activeSprites.length === 0}
              className={`btn-arcade rounded-xl px-3.5 py-1.5 text-xs disabled:opacity-45 ${
                ballActive ? 'btn-arcade-cyan' : 'btn-arcade-indigo'
              }`}
            >
              <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Beach Ball</span>
            </button>
            <button
              type="button"
              onClick={handleDanceParty}
              disabled={activeSprites.length === 0}
              className={`btn-arcade rounded-xl px-3.5 py-1.5 text-xs disabled:opacity-45 ${
                partyTimer > 0 ? 'btn-arcade-pink' : 'btn-arcade-indigo'
              }`}
            >
              <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Party</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute habitat audio' : 'Mute habitat audio'}
              className="btn-arcade btn-arcade-indigo rounded-xl p-1.5"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
              )}
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen Sprite World"
              className="btn-arcade btn-arcade-indigo rounded-xl p-1.5"
            >
              <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
            </button>
          </div>
        </div>

        {/* Live 60fps Canvas World */}
        <div className="relative h-[460px] w-full select-none sm:h-[520px]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
            aria-label="Interactive Earned-Only Sprite World — drag sprites onto play stations, pet them, collect gift coins, or drop treats"
          />

          {/* Top-Left Hunt Radar & Stats Overlay */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-[#080c14]/88 px-3 py-1 text-[11px] font-bold tabular-nums text-emerald-200 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>
                {totalUnlocked.toLocaleString()} / {ARCADE_SPRITES.length.toLocaleString()} Discovered
              </span>
            </span>
            {petCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/18 px-2.5 py-1 text-[11px] font-bold text-rose-200 backdrop-blur-md">
                <Heart className="h-3 w-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                <span>{petCount}</span>
              </span>
            )}
            {coinsFound > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/18 px-2.5 py-1 text-[11px] font-bold tabular-nums text-amber-200 backdrop-blur-md">
                <Coins className="h-3 w-3 text-amber-300" aria-hidden="true" />
                <span>
                  {coinsFound}/{MAX_DAILY_WORLD_COINS} Gifts
                </span>
              </span>
            )}
          </div>

          {/* DAY-1 FREE STARTER COMPANION HATCH OVERLAY (when 0 unlocked!) */}
          {isFreeStarterEligible && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#060912]/72 p-4 backdrop-blur-sm">
              <div className="w-full max-w-xl rounded-2xl border border-amber-400/35 bg-[#0e1422]/96 p-5 text-center shadow-2xl shadow-black/70 sm:p-6">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Free Welcome Starter &middot; Keep Your 60 Tokens</span>
                </div>
                <h2 className="mt-2.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Hatch Your First Living Sprite!
                </h2>
                <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
                  Only sprites you discover live in your Sprite World. Pick a free starter egg to hatch right now &mdash; then hunt the other 3,599 at the Carnival &amp; Vibe Vending Machine!
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {STARTER_EGGS.map((egg) => (
                    <button
                      key={egg.seriesId}
                      type="button"
                      onClick={() => handleHatchStarter(egg.seriesId, egg.biome)}
                      className={`group flex flex-col items-center rounded-2xl border bg-[#080c14] p-4 text-center transition hover:-translate-y-1 hover:bg-[#0c1322] ${egg.ring}`}
                    >
                      <svg
                        viewBox="0 0 64 76"
                        className="h-16 w-14 drop-shadow-lg transition group-hover:scale-110"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id={`egg-${egg.seriesId}`} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor={egg.colorA} />
                            <stop offset="100%" stopColor={egg.colorB} />
                          </linearGradient>
                        </defs>
                        <path
                          d="M32 4 C16 4 8 28 8 46 C8 63 18 72 32 72 C46 72 56 63 56 46 C56 28 48 4 32 4 Z"
                          fill={`url(#egg-${egg.seriesId})`}
                          stroke="rgba(255,255,255,0.45)"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M14 40 L23 32 L32 41 L41 32 L50 40"
                          fill="none"
                          stroke="rgba(255,255,255,0.65)"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <ellipse cx="23" cy="22" rx="4.5" ry="7.5" fill="rgba(255,255,255,0.35)" transform="rotate(-18 23 22)" />
                      </svg>
                      <span className="mt-2 font-display text-sm font-bold text-white">
                        {egg.title}
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-400">{egg.subtitle}</span>
                      <span className="mt-2.5 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-950 transition group-hover:bg-emerald-400">
                        Hatch Free
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 text-xs text-slate-400">
                  Prefer picking your own coil?{' '}
                  <a href="/prizes" className="font-semibold text-amber-300 underline hover:text-amber-200">
                    Use your Free Starter at the Vibe Vending Machine &rarr;
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* EMPTY SERIES FILTER OVERLAY (unlocked >= 1 overall, but 0 in selected series) */}
          {hydrated && totalUnlocked > 0 && activeSprites.length === 0 && seriesFilter !== 'all' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#060912]/60 p-4 backdrop-blur-[2px]">
              <div className="max-w-md rounded-2xl border border-white/[0.12] bg-[#0e1422]/95 p-5 text-center shadow-2xl">
                <p className="font-display text-lg font-bold text-white">
                  0 {getSeriesMeta(seriesFilter).name} Discovered Yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Every sprite in your world is earned through play! Hunt this series at the Vending Machine.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <a
                    href={`/prizes?series=${seriesFilter}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vend {getSeriesMeta(seriesFilter).shortName} Slot</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSeriesFilter('all')}
                    className="rounded-xl border border-white/[0.12] bg-[#080c14] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:text-white"
                  >
                    Show All {totalUnlocked} Unlocked
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Filter, Hunt Bar & Selected Sprite Inspector */}
        <div className="border-t border-indigo-300/20 bg-[#17143c]/95 px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={seriesFilter}
                onChange={(e) => {
                  const val = e.target.value as SpriteSeriesId | 'all';
                  setSeriesFilter(val);
                  if (val !== 'all') {
                    setBiome(getSeriesMeta(val).biome);
                  }
                }}
                aria-label="Filter your unlocked sprites by series"
                className="rounded-xl border border-indigo-300/25 bg-[#100d2a] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-400"
              >
                <option value="all">All My Unlocked Sprites ({totalUnlocked})</option>
                {SPRITE_SERIES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <a
                href="/prizes"
                className="btn-arcade btn-arcade-gold rounded-xl px-3.5 py-1.5 text-xs"
              >
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Hunt {(ARCADE_SPRITES.length - totalUnlocked).toLocaleString()} More at Vending &rarr;
                </span>
              </a>
            </div>

            <p role="status" className="text-xs font-bold text-cyan-200">
              {statusMsg}
            </p>
          </div>

          {/* Selected Unlocked Sprite Character Sheet Inspector */}
          {selectedSprite && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-300/25 bg-[#110e2d] px-4 py-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-indigo-300/25 bg-[#1b1749]">
                  <SpriteAvatar sprite={selectedSprite} className="h-12 w-12" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-display text-sm font-extrabold text-white sm:text-base">
                      {selectedSprite.name}
                    </span>
                    <span className="text-[11px] font-bold tabular-nums text-indigo-300/80">
                      #{String(selectedSprite.number).padStart(4, '0')}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide ${
                        RARITY_CONFIG[selectedSprite.rarity].badgeClass
                      }`}
                    >
                      {RARITY_CONFIG[selectedSprite.rarity].label}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold ${
                        PERSONALITY_META[selectedSprite.personality].badgeClass
                      }`}
                    >
                      {PERSONALITY_META[selectedSprite.personality].label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/12 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      <Heart className="h-2.5 w-2.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                      <span>Fave: {selectedSprite.favoriteItem}</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-indigo-100/85">
                    {selectedSprite.backstory}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGiftFavoriteItem}
                  className="btn-arcade btn-arcade-gold rounded-xl px-3.5 py-2 text-xs"
                >
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Give {selectedSprite.favoriteItem}</span>
                </button>
                <button
                  type="button"
                  onClick={handleEquipSelected}
                  disabled={wallet?.equippedSpriteId === selectedSprite.id}
                  className="btn-arcade btn-arcade-mint rounded-xl px-3.5 py-2 text-xs disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {wallet?.equippedSpriteId === selectedSprite.id ? 'Active Avatar' : 'Equip Avatar'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
