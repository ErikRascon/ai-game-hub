import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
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
  Volume2,
  VolumeX,
  Wind,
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
  type SpritePersonalityId,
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
  accent: string;
}

const BIOMES: readonly BiomeMeta[] = [
  { id: 'arcade', name: 'Arcade', accent: '#34d399' },
  { id: 'reef', name: 'Lagoon', accent: '#22d3ee' },
  { id: 'space', name: 'Starlight', accent: '#a855f7' },
  { id: 'meadow', name: 'Meadow', accent: '#fbbf24' },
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
    { id: 'cab-1', kind: 'arcade-cab', label: 'Arcade', nx: 0.2, ny: 0.42, radius: 40 },
    { id: 'cab-2', kind: 'arcade-cab', label: 'Arcade', nx: 0.5, ny: 0.42, radius: 40 },
    { id: 'cab-3', kind: 'arcade-cab', label: 'Arcade', nx: 0.8, ny: 0.42, radius: 40 },
    { id: 'dj-1', kind: 'dj-booth', label: 'DJ', nx: 0.5, ny: 0.64, radius: 52 },
    { id: 'bag-1', kind: 'beanbag', label: 'Nap', nx: 0.16, ny: 0.8, radius: 38 },
    { id: 'bag-2', kind: 'beanbag', label: 'Nap', nx: 0.84, ny: 0.8, radius: 38 },
  ],
  reef: [
    { id: 'clam-1', kind: 'clam-tramp', label: 'Bounce', nx: 0.24, ny: 0.8, radius: 46 },
    { id: 'geyser-1', kind: 'bubble-geyser', label: 'Geyser', nx: 0.53, ny: 0.84, radius: 44 },
    { id: 'chest-1', kind: 'sunken-chest', label: 'Loot', nx: 0.81, ny: 0.78, radius: 42 },
  ],
  space: [
    { id: 'pad-1', kind: 'jump-pad', label: 'Zero-G', nx: 0.22, ny: 0.8, radius: 44 },
    { id: 'scope-1', kind: 'telescope', label: 'Scope', nx: 0.5, ny: 0.72, radius: 44 },
    { id: 'pad-2', kind: 'jump-pad', label: 'Zero-G', nx: 0.78, ny: 0.8, radius: 44 },
  ],
  meadow: [
    { id: 'shroom-1', kind: 'shroom', label: 'Boing', nx: 0.2, ny: 0.76, radius: 42 },
    { id: 'fire-1', kind: 'campfire', label: 'S’mores', nx: 0.5, ny: 0.66, radius: 56 },
    { id: 'shroom-2', kind: 'shroom', label: 'Boing', nx: 0.78, ny: 0.79, radius: 42 },
    { id: 'pond-1', kind: 'pond', label: 'Pond', nx: 0.84, ny: 0.56, radius: 46 },
  ],
};

// Creative, funny, wholesome two-line sprite-to-sprite banter!
const BANTER_PAIRS: ReadonlyArray<{
  match: (pa: SpritePersonalityId, pb: SpritePersonalityId) => boolean;
  lines: ReadonlyArray<[string, string]>;
  moodA: FaceMood;
  moodB: FaceMood;
  ticker: (a: ArcadeSprite, b: ArcadeSprite) => string;
}> = [
  {
    match: (pa, pb) => pa === 'mischievous' && (pb === 'shy' || pb === 'chill'),
    lines: [
      ['BOO!!', 'AAH! Not cool lol'],
      ['Your shoe’s untied!', 'I don’t wear shoes!'],
      ['Tag! No takebacks!', 'Hey! Slow down!'],
    ],
    moodA: 'happy',
    moodB: 'surprised',
    ticker: (a, b) => `${a.name} pranked ${b.name}!`,
  },
  {
    match: (pa, pb) => pa === 'foodie' || pb === 'foodie',
    lines: [
      ['Got any snacks?', 'Hands off my boba!'],
      ['Smells like s’mores!', 'Save me two!'],
      ['Is that edible?', 'No, that’s a pixel.'],
    ],
    moodA: 'happy',
    moodB: 'happy',
    ticker: (a, b) => `${a.name} & ${b.name} snack chat`,
  },
  {
    match: (pa, pb) => (pa === 'hyper' || pa === 'showoff') && (pb === 'chill' || pb === 'dreamer'),
    lines: [
      ['RACE YA!', 'Nah I’m horizontal.'],
      ['Watch this flip!', '10/10, very dizzy.'],
      ['LET’S GOOO!!', 'Going... slowly.'],
    ],
    moodA: 'happy',
    moodB: 'sleepy',
    ticker: (a, b) => `${a.name} tried racing ${b.name}`,
  },
  {
    match: (pa, pb) => (pa === 'hyper' || pa === 'showoff') && (pb === 'hyper' || pb === 'showoff'),
    lines: [
      ['1v1 Stacker?', 'Bring your tokens!'],
      ['I’m the main character!', 'Nice try, runner-up!'],
      ['Beat my high score!', 'Already did, check D1!'],
    ],
    moodA: 'happy',
    moodB: 'happy',
    ticker: (a, b) => `${a.name} vs ${b.name} duel!`,
  },
  {
    match: (pa, pb) => pa === 'dreamer' || pb === 'dreamer',
    lines: [
      ['Are clouds just wifi?', 'Whoa... maybe.'],
      ['Do fish get thirsty?', 'Stop. My brain hurts.'],
      ['I saw a UFO!', 'That’s just Saucer Pilot.'],
    ],
    moodA: 'normal',
    moodB: 'surprised',
    ticker: (a, b) => `${a.name} & ${b.name} deep thought`,
  },
  {
    match: (pa, pb) => pa === 'loyal' || pb === 'loyal',
    lines: [
      ['You’re crushing it!', 'Aw thanks bestie!'],
      ['Need a high-five?', 'Always!!'],
      ['Looking legendary!', 'Right back at ya!'],
    ],
    moodA: 'happy',
    moodB: 'happy',
    ticker: (a, b) => `${a.name} hyped up ${b.name}`,
  },
];

const GENERAL_BANTER: ReadonlyArray<[string, string]> = [
  ['Nice pixels!', 'Fresh out the Holo-Glass!'],
  ['Vibe check?', '100% immaculate.'],
  ['Where’s the DJ?', 'On break, I’m up!'],
  ['Wanna kick the ball?', 'Pass it over!'],
  ['Who dropped tokens?', 'Finders keepers!'],
];

type FaceMood = 'normal' | 'happy' | 'sleepy' | 'surprised';
type ActorState = 'wander' | 'rest' | 'happy' | 'station' | 'tag-chase' | 'stacked';

interface WorldActor {
  sprite: ArcadeSprite;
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
  stationId: string | null;
  targetActorId: string | null;
  stackedOnId: string | null;
  welcomeTimer: number;
  emote: string;
  emoteTimer: number;
  pendingReply: string | null;
  pendingReplyDelay: number;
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
  biome: BiomeId;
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
  const [laserMode, setLaserMode] = useState(false);
  const [boomboxOn, setBoomboxOn] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [coinsFound, setCoinsFound] = useState(0);
  const [liveTicker, setLiveTicker] = useState('Click sprites, drag, or drop toys!');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorsRef = useRef<WorldActor[]>([]);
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
  laserModeRef.current = laserMode;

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
        size: 14,
        text: symbol,
      });
    }
  }

  function makeActorSpeak(a: WorldActor, line: string, duration = 2.6, mood: FaceMood = 'happy') {
    a.emote = line;
    a.emoteTimer = duration;
    a.talkTimer = Math.min(duration, 1.35);
    a.faceMood = mood;
  }

  // Sync actors with strictly unlocked sprites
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
        walkPhase: Math.random() * Math.PI * 2,
        blinkTimer: 1.5 + Math.random() * 3.5,
        blinkDuration: 0,
        talkTimer: 0,
        faceMood: 'normal',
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
        pendingReply: null,
        pendingReplyDelay: 0,
        size: sp.rarity === 'mythic' ? 70 : sp.rarity === 'legendary' ? 66 : 62,
      };
    });

    actorsRef.current = nextActors;

    const arrivalId = pendingWelcomeIdRef.current;
    if (arrivalId) {
      const newcomer = nextActors.find((a) => a.sprite.id === arrivalId);
      if (newcomer) {
        pendingWelcomeIdRef.current = null;
        newcomer.x = width * 0.5;
        newcomer.y = height * 0.6;
        newcomer.hopVel = 240;
        newcomer.welcomeTimer = 8.0;
        makeActorSpeak(newcomer, 'Hey everyone!!', 3.4, 'happy');
        setSelectedSprite(newcomer.sprite);
        setLiveTicker(`Welcome ${newcomer.sprite.name}!`);
        spawnBurst(newcomer.x, newcomer.y - 36, newcomer.sprite.color, 'WELCOME!', true);
        playChirp(0);
        window.setTimeout(() => playChirp(2), 95);
        window.setTimeout(() => playChirp(4), 190);
        for (const other of nextActors) {
          if (other.sprite.id !== newcomer.sprite.id) {
            other.hopVel = 150 + Math.random() * 70;
            makeActorSpeak(other, 'Welcome!!', 2.4, 'happy');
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
      setLiveTicker('+15 Tokens · Treats dropped!');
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
    setLiveTicker('Beach ball in play!');
  }

  function handleToggleLaser() {
    setLaserMode((prev) => {
      const next = !prev;
      if (next) {
        setLiveTicker('Laser on — move cursor!');
        playChirp(5, 'sine', 0.08);
      } else {
        laserPosRef.current.visible = false;
        setLiveTicker('Laser off');
      }
      return next;
    });
  }

  function handleToggleBoombox() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 900 : 900;
    const h = canvas ? canvas.clientHeight || 500 : 500;
    setBoomboxOn((prev) => {
      const next = !prev;
      boomboxRef.current = { x: w * 0.5, y: h * 0.72, active: next, pulse: 0 };
      if (next) {
        playChirp(0, 'triangle');
        window.setTimeout(() => playChirp(2, 'triangle'), 90);
        window.setTimeout(() => playChirp(4, 'triangle'), 180);
        setLiveTicker('Boombox dropped — jam time!');
        for (const a of actorsRef.current) {
          makeActorSpeak(a, Math.random() > 0.5 ? 'Turn it up!' : 'My jam!!', 2.2, 'happy');
          a.hopVel = 150;
        }
      } else {
        setLiveTicker('Boombox packed away');
      }
      return next;
    });
  }

  function handleBlowBubbles() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 900 : 900;
    const h = canvas ? canvas.clientHeight || 500 : 500;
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
    setLiveTicker('Bubbles floating — pop em!');
  }

  function handleWhistleGather() {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 900 : 900;
    const h = canvas ? canvas.clientHeight || 500 : 500;
    playChirp(3, 'sine', 0.12);
    window.setTimeout(() => playChirp(5, 'sine', 0.16), 110);
    for (const a of actorsRef.current) {
      a.stationId = null;
      a.state = 'happy';
      a.stateTimer = 2.2;
      const dx = w * 0.5 + (Math.random() - 0.5) * 140 - a.x;
      const dy = h * 0.62 + (Math.random() - 0.5) * 80 - a.y;
      const d = Math.hypot(dx, dy) || 1;
      a.vx = (dx / d) * 135;
      a.vy = (dy / d) * 135;
      a.hopVel = 165 + Math.random() * 50;
      makeActorSpeak(a, Math.random() > 0.5 ? 'Coming!!' : 'Roll call!', 2.0, 'happy');
    }
    setLiveTicker('Squad gathered!');
  }

  function handleDanceParty() {
    partyRef.current = 6.5;
    setPartyTimer(6.5);
    setLiveTicker('Dance Party!');
    playChirp(0);
    window.setTimeout(() => playChirp(2), 110);
    window.setTimeout(() => playChirp(4), 220);
    for (const actor of actorsRef.current) {
      actor.hopVel = 175 + Math.random() * 85;
      makeActorSpeak(actor, Math.random() > 0.5 ? 'Groove time!' : 'Let’s dance!', 2.6, 'happy');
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
      makeActorSpeak(actor, station.kind === 'jump-pad' ? 'Zero-G whee!' : 'BOING!!', 2.0, 'happy');
      actor.state = 'happy';
      actor.stateTimer = 1.8;
      actor.stationId = null;
      spawnBurst(actor.x, actor.y - 16, '#38bdf8', '★');
      playChirp(5, 'triangle');
    } else if (station.kind === 'dj-booth') {
      makeActorSpeak(actor, 'Dropping beats!', 3.2, 'happy');
      playChirp(4);
      setLiveTicker(`${actor.sprite.name} on DJ decks`);
    } else if (station.kind === 'arcade-cab') {
      makeActorSpeak(actor, 'One more try!', 2.8, 'happy');
      playChirp(3);
      setLiveTicker(`${actor.sprite.name} gaming!`);
    } else if (station.kind === 'campfire') {
      makeActorSpeak(actor, 'Extra crispy!', 3.0, 'happy');
      playChirp(2);
      setLiveTicker(`${actor.sprite.name} toasting s’mores`);
    } else if (station.kind === 'sunken-chest') {
      makeActorSpeak(actor, 'Shiny loot!!', 2.6, 'surprised');
      spawnBurst(actor.x, actor.y - 24, '#fbbf24', '★');
      playCoinChime();
    } else if (station.kind === 'beanbag') {
      makeActorSpeak(actor, 'Zzz...', 3.8, 'sleepy');
    } else if (station.kind === 'telescope') {
      makeActorSpeak(actor, 'Found a nebula!', 3.0, 'surprised');
    } else if (station.kind === 'pond') {
      makeActorSpeak(actor, 'Got a nibble!', 3.0, 'happy');
    } else if (station.kind === 'bubble-geyser') {
      actor.hopVel = 210;
      makeActorSpeak(actor, 'Floatin’ up!', 2.2, 'happy');
      playChirp(4);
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

    // 1. Pop clickable Soap Bubbles!
    for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
      const b = bubblesRef.current[i];
      if (Math.hypot(px - b.x, py - b.y) <= b.r + 12) {
        bubblesRef.current.splice(i, 1);
        spawnBurst(b.x, b.y, '#67e8f9', 'POP!');
        playChirp(5, 'sine', 0.08);
        return;
      }
    }

    // 2. Clickable Thank-You Gift Coins!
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
          setLiveTicker('+5 Tokens collected!');
        } else {
          spawnBurst(c.x, c.y, '#fbbf24', '★');
          setLiveTicker('Sparkle gift claimed!');
        }
        playCoinChime();
        return;
      }
    }

    // 3. Clickable Shooting Stars in Starlight!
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
            setLiveTicker('Shooting star! +5 Tokens');
          } else {
            spawnBurst(st.x, st.y, '#fde047', 'WISH ★', true);
          }
          playCoinChime();
          return;
        }
      }
    }

    // 4. Beach Ball boop!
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

    // 5. Hit-test sprites for grab or pet
    const sorted = [...actorsRef.current].sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      const dx = px - actor.x;
      const dy = py - (actor.y - actor.hopHeight - actor.size * 0.36);
      if (Math.hypot(dx, dy) <= actor.size * 0.56) {
        canvas.setPointerCapture?.(e.pointerId);
        dragRef.current = { actorId: actor.sprite.id, startX: px, startY: py, curX: px, curY: py, moved: false };
        actor.stackedOnId = null;
        actor.stationId = null;
        return;
      }
    }

    if (actorsRef.current.length > 0) {
      dropTreatAt(px, Math.max(rect.height * 0.34, Math.min(rect.height - 28, py)));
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
        makeActorSpeak(actor, 'Whoa! Put me down!', 1.5, 'surprised');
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
      actor.hopVel = 220;
      actor.state = 'happy';
      actor.stateTimer = 1.6;
      const petLines = ['Hehe thanks!', 'Best pats!', 'Yay ♥', 'More pats!'];
      makeActorSpeak(actor, petLines[Math.floor(Math.random() * petLines.length)], 2.2, 'happy');
      spawnBurst(actor.x, actor.y - actor.size * 0.45, actor.sprite.color, '♥');
      playChirp();
      setPetCount((c) => c + 1);
      setSelectedSprite(actor.sprite);
      setLiveTicker(`Petted ${actor.sprite.name} ♥`);
      return;
    }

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

    actor.x = Math.max(46, Math.min(w - 46, dropX));
    actor.y = Math.max(h * 0.34, Math.min(h - 28, dropY));
    actor.hopHeight = 16;
    actor.hopVel = 120;
    actor.state = 'wander';
    actor.stateTimer = 1.8;
    makeActorSpeak(actor, 'Stuck the landing!', 1.8, 'happy');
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
    setLiveTicker(`Equipped ${selectedSprite.name}`);
  }

  function handleGiftFavoriteItem() {
    if (!selectedSprite) return;
    const target = actorsRef.current.find((a) => a.sprite.id === selectedSprite.id);
    if (!target) return;
    target.hopVel = 260;
    target.state = 'happy';
    target.stateTimer = 2.6;
    makeActorSpeak(target, `MY FAVE ${selectedSprite.favoriteItem.split(' ').slice(-1)[0].toUpperCase()}!!`, 2.8, 'happy');
    spawnBurst(target.x, target.y - target.size * 0.5, '#fbbf24', '♥ FAVE!', true);
    playChirp(0);
    window.setTimeout(() => playChirp(2), 90);
    window.setTimeout(() => playChirp(4), 180);
    window.setTimeout(() => playChirp(5), 270);
    setPetCount((c) => c + 1);
    setLiveTicker(`Gifted ${selectedSprite.favoriteItem} ♥`);
  }

  useEffect(() => {
    if (!hydrated || actorsRef.current.length === 0) return;
    let homeCount = 0;
    for (const a of actorsRef.current) {
      if (getSeriesMeta(a.sprite.series).biome === biome) {
        a.hopVel = 185 + Math.random() * 55;
        makeActorSpeak(a, 'Home sweet home!', 2.4, 'happy');
        homeCount++;
      }
    }
    if (homeCount > 0) {
      setLiveTicker(`${homeCount} right at home!`);
    }
  }, [biome, hydrated]);

  // =========================================================================
  // MAIN 60FPS ARTICULATED SPRITE WORLD ENGINE (LEGS, ARMS, BLINKS, MOUTHS!)
  // =========================================================================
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

    function drawBiomeAndStations(w: number, h: number, t: number, activeBiome: BiomeId, party: number, isDragging: boolean) {
      const stations = BIOME_STATIONS[activeBiome];

      if (activeBiome === 'arcade') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#160f38');
        bg.addColorStop(0.5, '#211854');
        bg.addColorStop(1, '#121238');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        const horizon = h * 0.37;
        const glow = ctx!.createLinearGradient(0, horizon - 55, 0, horizon + 65);
        glow.addColorStop(0, 'rgba(244, 63, 151, 0)');
        glow.addColorStop(0.5, party > 0 ? 'rgba(244, 63, 151, 0.42)' : 'rgba(56, 189, 248, 0.28)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx!.fillStyle = glow;
        ctx!.fillRect(0, horizon - 55, w, 120);

        const signW = Math.min(260, w * 0.4);
        const signX = (w - signW) / 2;
        const signGrad = ctx!.createLinearGradient(signX, 16, signX + signW, 16);
        signGrad.addColorStop(0, '#ec4899');
        signGrad.addColorStop(0.5, '#a855f7');
        signGrad.addColorStop(1, '#22d3ee');
        ctx!.fillStyle = 'rgba(17, 13, 46, 0.85)';
        ctx!.strokeStyle = signGrad;
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.roundRect(signX, 18, signW, 32, 10);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#fef08a';
        ctx!.font = '900 12.5px "Plus Jakarta Sans", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText('VIBE ARCADE LOUNGE', w / 2, 34);

        ctx!.strokeStyle = party > 0 ? 'rgba(244, 114, 182, 0.34)' : 'rgba(56, 189, 248, 0.22)';
        ctx!.lineWidth = 1.2;
        for (let row = 0; row <= 8; row++) {
          const y = horizon + Math.pow(row / 8, 1.45) * (h - horizon);
          ctx!.beginPath();
          ctx!.moveTo(0, y);
          ctx!.lineTo(w, y);
          ctx!.stroke();
        }
        for (let c = -14; c <= 14; c++) {
          ctx!.beginPath();
          ctx!.moveTo(w / 2 + c * 32, horizon);
          ctx!.lineTo(w / 2 + c * 155, h);
          ctx!.stroke();
        }

        const screenColors = ['#34d399', '#38bdf8', '#f472b6'];
        stations.forEach((st, idx) => {
          const sx = st.nx * w;
          const sy = st.ny * h;
          if (st.kind === 'arcade-cab') {
            const cw = 54, ch = 84, topY = sy - ch + 18;
            ctx!.fillStyle = '#111a30';
            ctx!.strokeStyle = 'rgba(255,255,255,0.14)';
            ctx!.lineWidth = 1.5;
            ctx!.beginPath();
            ctx!.roundRect(sx - cw / 2, topY, cw, ch, 7);
            ctx!.fill();
            ctx!.stroke();
            const sc = screenColors[(idx + (party > 0 ? Math.floor(t * 5) : 0)) % screenColors.length];
            ctx!.fillStyle = sc;
            ctx!.fillRect(sx - 21, topY + 6, 42, 8);
            ctx!.fillStyle = '#060c18';
            ctx!.fillRect(sx - 20, topY + 18, 40, 28);
            ctx!.fillStyle = sc;
            ctx!.globalAlpha = 0.7;
            ctx!.fillRect(sx - 14, topY + 24 + Math.sin(t * 5 + idx) * 6, 10, 4);
            ctx!.fillRect(sx + 4, topY + 34 - Math.cos(t * 4 + idx) * 5, 10, 4);
            ctx!.globalAlpha = 1;
            ctx!.fillStyle = '#1e293b';
            ctx!.fillRect(sx - 22, topY + 49, 44, 10);
            ctx!.fillStyle = '#f43f5e';
            ctx!.beginPath();
            ctx!.arc(sx - 11, topY + 52, 3, 0, Math.PI * 2);
            ctx!.fill();
          } else if (st.kind === 'dj-booth') {
            const hasDj = actorsRef.current.some((a) => a.stationId === st.id);
            if (hasDj || party > 0) {
              const pulseR = 44 + ((t * 48) % 34);
              ctx!.strokeStyle = `rgba(236, 72, 153, ${Math.max(0, 0.55 - ((t * 48) % 34) / 62)})`;
              ctx!.lineWidth = 2;
              ctx!.beginPath();
              ctx!.ellipse(sx, sy + 14, pulseR, pulseR * 0.36, 0, 0, Math.PI * 2);
              ctx!.stroke();
            }
            ctx!.fillStyle = '#10182b';
            ctx!.strokeStyle = hasDj ? '#ec4899' : 'rgba(56, 189, 248, 0.4)';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.roundRect(sx - 44, sy - 10, 88, 28, 7);
            ctx!.fill();
            ctx!.stroke();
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

        for (const cr of [
          { x: w * 0.08, y: h * 0.84, c: '#fb7185' },
          { x: w * 0.14, y: h * 0.87, c: '#fb923c' },
          { x: w * 0.89, y: h * 0.85, c: '#f472b6' },
          { x: w * 0.94, y: h * 0.88, c: '#34d399' },
        ]) {
          ctx!.fillStyle = cr.c;
          ctx!.beginPath();
          ctx!.arc(cr.x, cr.y, 16, Math.PI, 0);
          ctx!.arc(cr.x - 12, cr.y + 4, 12, Math.PI, 0);
          ctx!.arc(cr.x + 12, cr.y + 4, 12, Math.PI, 0);
          ctx!.fill();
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

        stations.forEach((st) => {
          const sx = st.nx * w, sy = st.ny * h;
          if (st.kind === 'clam-tramp') {
            ctx!.fillStyle = '#db2777';
            ctx!.strokeStyle = '#f9a8d4';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 6, 36, 14, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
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
            for (let b = 0; b < 7; b++) {
              const frac = (t * 0.9 + b / 7) % 1;
              ctx!.strokeStyle = `rgba(125, 211, 252, ${(1 - frac) * 0.7})`;
              ctx!.lineWidth = 1.6;
              ctx!.beginPath();
              ctx!.arc(sx + Math.sin(t * 4 + b * 2) * (6 + frac * 12), sy - 8 - frac * 170, 4 + frac * 6, 0, Math.PI * 2);
              ctx!.stroke();
            }
          } else if (st.kind === 'sunken-chest') {
            ctx!.fillStyle = '#92400e';
            ctx!.strokeStyle = '#fbbf24';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.roundRect(sx - 24, sy - 8, 48, 26, 4);
            ctx!.fill();
            ctx!.stroke();
            ctx!.fillStyle = '#b45309';
            ctx!.beginPath();
            ctx!.roundRect(sx - 25, sy - 16, 50, 11, 4);
            ctx!.fill();
            ctx!.stroke();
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

        for (const st of ambients) {
          const alpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.4 + st.phase));
          ctx!.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(st.x * w, st.y * h * 0.74, st.r * 0.85, 0, Math.PI * 2);
          ctx!.fill();
        }

        const px = w * 0.78, py = h * 0.23;
        ctx!.fillStyle = '#4f46e5';
        ctx!.beginPath();
        ctx!.arc(px, py, 28, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.ellipse(px, py, 50, 12, -0.25, 0, Math.PI * 2);
        ctx!.stroke();

        ctx!.fillStyle = 'rgba(30, 41, 59, 0.45)';
        ctx!.fillRect(0, h * 0.72, w, h * 0.28);
        ctx!.strokeStyle = 'rgba(168, 85, 247, 0.35)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.72);
        ctx!.lineTo(w, h * 0.72);
        ctx!.stroke();

        stations.forEach((st) => {
          const sx = st.nx * w, sy = st.ny * h;
          if (st.kind === 'jump-pad') {
            ctx!.fillStyle = '#1e1b4b';
            ctx!.strokeStyle = '#38bdf8';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 6, 30, 10, 0, 0, Math.PI * 2);
            ctx!.fill();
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
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#181446');
        bg.addColorStop(0.45, '#1b355c');
        bg.addColorStop(1, '#10352d');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        const moonHalo = ctx!.createRadialGradient(w * 0.82, h * 0.17, 10, w * 0.82, h * 0.17, 78);
        moonHalo.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
        moonHalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx!.fillStyle = moonHalo;
        ctx!.beginPath();
        ctx!.arc(w * 0.82, h * 0.17, 78, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#fef08a';
        ctx!.beginPath();
        ctx!.arc(w * 0.82, h * 0.17, 22, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#191d4d';
        ctx!.beginPath();
        ctx!.arc(w * 0.82 + 8, h * 0.17 - 4, 20, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.moveTo(0, 26);
        ctx!.quadraticCurveTo(w * 0.5, 62, w, 26);
        ctx!.stroke();
        const lCols = ['#fbbf24', '#fb7185', '#34d399', '#38bdf8', '#f472b6'];
        for (let l = 1; l <= 9; l++) {
          const u = l / 10;
          const lx = u * w;
          const ly = (1 - u) * (1 - u) * 26 + 2 * (1 - u) * u * 62 + u * u * 26 + 6;
          ctx!.fillStyle = lCols[l % lCols.length];
          ctx!.beginPath();
          ctx!.arc(lx, ly, 5, 0, Math.PI * 2);
          ctx!.fill();
        }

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

        for (const ff of ambients.slice(0, 20)) {
          const fx2 = ((ff.x + Math.sin(t * 0.4 + ff.phase) * 0.06 + 1) % 1) * w;
          const fy2 = ((ff.y * 0.75 + Math.cos(t * 0.5 + ff.phase) * 0.04 + 1) % 0.85) * h;
          ctx!.fillStyle = `rgba(253, 224, 71, ${(0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 3 + ff.phase))).toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(fx2, fy2, ff.r, 0, Math.PI * 2);
          ctx!.fill();
        }

        stations.forEach((st) => {
          const sx = st.nx * w, sy = st.ny * h;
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
            ctx!.fill();
          } else if (st.kind === 'pond') {
            ctx!.fillStyle = 'rgba(14,165,233,0.35)';
            ctx!.beginPath();
            ctx!.ellipse(sx, sy + 4, 42, 18, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.strokeStyle = 'rgba(186, 230, 253, 0.5)';
            ctx!.lineWidth = 1.2;
            const rip = (t * 18) % 20;
            ctx!.beginPath();
            ctx!.ellipse(sx - 6, sy + 4, 8 + rip, 3 + rip * 0.4, 0, 0, Math.PI * 2);
            ctx!.stroke();
          }
        });
      }

      if (isDragging) {
        for (const st of stations) {
          const sx = st.nx * w, sy = st.ny * h;
          ctx!.save();
          ctx!.setLineDash([5, 4]);
          ctx!.strokeStyle = 'rgba(52, 211, 153, 0.78)';
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.arc(sx, sy, st.radius, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.setLineDash([]);
          ctx!.fillStyle = 'rgba(8, 12, 20, 0.88)';
          ctx!.beginPath();
          ctx!.roundRect(sx - 34, sy - st.radius - 19, 68, 17, 6);
          ctx!.fill();
          ctx!.fillStyle = '#34d399';
          ctx!.font = 'bold 10px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(st.label, sx, sy - st.radius - 10.5);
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

      // Draw interactive Boombox toy if active!
      const bb = boomboxRef.current;
      if (bb.active) {
        bb.pulse = Math.abs(Math.sin(elapsed * 8));
        const sc = 1 + bb.pulse * 0.08;
        ctx!.save();
        ctx!.translate(bb.x, bb.y);
        // Music shockwave ring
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
        // Handle
        ctx!.strokeStyle = '#67e8f9';
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.moveTo(-16, -18);
        ctx!.lineTo(-16, -26);
        ctx!.lineTo(16, -26);
        ctx!.lineTo(16, -18);
        ctx!.stroke();
        // Thumping twin speakers
        [-15, 15].forEach((ox) => {
          ctx!.fillStyle = '#0f0c29';
          ctx!.beginPath();
          ctx!.arc(ox, -2, 9 + bb.pulse * 1.4, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.strokeStyle = '#22d3ee';
          ctx!.lineWidth = 1.6;
          ctx!.stroke();
        });
        ctx!.restore();
      }

      // Update & Draw Iridescent Soap Bubbles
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
          ctx!.fillStyle = '#fef08a';
          ctx!.beginPath();
          ctx!.arc(st.x, st.y, 4.5, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // Periodic Thank-You Gift Coin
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
          makeActorSpeak(donor, 'Found +5T!', 2.0, 'happy');
        }
      }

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

      // Beach Ball Physics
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
        if (ball.x < 28) { ball.x = 28; ball.vx = Math.abs(ball.vx) * 0.85; }
        else if (ball.x > w - 28) { ball.x = w - 28; ball.vx = -Math.abs(ball.vx) * 0.85; }
        if (ball.y < minY) { ball.y = minY; ball.vy = Math.abs(ball.vy) * 0.85; }
        else if (ball.y > maxY) { ball.y = maxY; ball.vy = -Math.abs(ball.vy) * 0.85; }

        ctx!.fillStyle = 'rgba(0,0,0,0.38)';
        ctx!.beginPath();
        ctx!.ellipse(ball.x, ball.y + 8, 13, 4.5, 0, 0, Math.PI * 2);
        ctx!.fill();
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
        ctx!.restore();
      }

      // Draw Treats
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
      }

      // Update Actors (Articulated motion, blinks, mouths, laser chase, bubbles, boombox & funny banter!)
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const spdNow = Math.hypot(a.vx, a.vy);
        a.phase += dt * (partyRef.current > 0 || bb.active ? 8.0 : 3.6);
        a.walkPhase += dt * (spdNow > 6 ? 12 + spdNow * 0.08 : 2.5);
        a.stateTimer -= dt;
        if (a.emoteTimer > 0) a.emoteTimer -= dt;
        if (a.talkTimer > 0) a.talkTimer -= dt;
        if (a.welcomeTimer > 0) a.welcomeTimer -= dt;
        if (a.emoteTimer <= 0 && a.state !== 'rest') a.faceMood = 'normal';

        // Natural periodic eye blinking!
        a.blinkTimer -= dt;
        if (a.blinkTimer <= 0) {
          a.blinkDuration = 0.14;
          a.blinkTimer = 2.4 + Math.random() * 3.4;
        }
        if (a.blinkDuration > 0) a.blinkDuration -= dt;

        // Trigger delayed conversational reply cleanly!
        if (a.pendingReply) {
          a.pendingReplyDelay -= dt;
          if (a.pendingReplyDelay <= 0) {
            const replyText = a.pendingReply;
            a.pendingReply = null;
            makeActorSpeak(a, replyText, 2.7, a.faceMood);
            a.hopVel = Math.max(a.hopVel, 110);
            playChirp(undefined, 'sine', 0.09);
          }
        }

        if (dragRef.current.actorId === a.sprite.id && dragRef.current.moved) {
          a.x = dragRef.current.curX;
          a.y = dragRef.current.curY + a.size * 0.25;
          a.hopHeight = 14;
          a.vx = 0;
          a.vy = 0;
          continue;
        }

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

        if (a.hopHeight > 0 || a.hopVel > 0) {
          a.hopHeight += a.hopVel * dt;
          a.hopVel -= (activeBiome === 'space' ? 280 : 580) * dt;
          if (a.hopHeight <= 0) { a.hopHeight = 0; a.hopVel = 0; }
        }

        const pMeta = PERSONALITY_META[a.sprite.personality];
        const isFoodie = a.sprite.personality === 'foodie';

        // Priority 0: Chase Red Neon Laser Dot!
        if (laserModeRef.current && laserPosRef.current.visible) {
          a.stationId = null;
          const lx = laserPosRef.current.x;
          const ly = Math.max(minY, Math.min(maxY, laserPosRef.current.y));
          const dx = lx - a.x;
          const dy = ly - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          a.faceMood = 'surprised';
          if (dist > 20) {
            const s = 128 * pMeta.speedMult;
            a.vx = (dx / dist) * s;
            a.vy = (dy / dist) * s;
            a.facing = a.vx >= 0 ? 1 : -1;
            if (dist < 42 && a.hopHeight === 0 && Math.random() < dt * 4) {
              a.hopVel = 165;
              if (a.emoteTimer <= 0) makeActorSpeak(a, 'GOT IT!', 1.1, 'surprised');
            }
          } else {
            a.vx *= 0.6;
            a.vy *= 0.6;
          }
        } else {
          // Priority 1: Chase Treats!
          let targetTreatIdx = -1;
          let bestDist = isFoodie ? 480 : 270;
          for (let tIdx = 0; tIdx < treats.length; tIdx++) {
            const d = Math.hypot(treats[tIdx].x - a.x, treats[tIdx].y - a.y);
            if (d < bestDist) { bestDist = d; targetTreatIdx = tIdx; }
          }

          if (targetTreatIdx !== -1) {
            a.stationId = null;
            const tr = treats[targetTreatIdx];
            const dx = tr.x - a.x, dy = tr.y - a.y, dist = Math.hypot(dx, dy) || 1;
            const chaseSpd = isFoodie ? 142 : 95 * pMeta.speedMult;
            a.vx = (dx / dist) * chaseSpd;
            a.vy = (dy / dist) * chaseSpd;
            a.facing = a.vx >= 0 ? 1 : -1;
            if (dist < 22) {
              treats.splice(targetTreatIdx, 1);
              a.hopVel = isFoodie ? 240 : 205;
              makeActorSpeak(a, isFoodie ? 'NOM NOM!' : 'Yummy!', 1.8, 'happy');
              spawnBurst(tr.x, tr.y, tr.color, '♥');
              playChirp(4);
            }
          } else if (bubblesRef.current.length > 0 && Math.hypot(bubblesRef.current[0].x - a.x, bubblesRef.current[0].y - a.y) < 165) {
            // Chase & Pop Soap Bubbles!
            const b = bubblesRef.current[0];
            const dx = b.x - a.x, dy = Math.max(minY, b.y) - a.y, dist = Math.hypot(dx, dy) || 1;
            a.vx = (dx / dist) * 92;
            a.vy = (dy / dist) * 92;
            a.facing = a.vx >= 0 ? 1 : -1;
            if (Math.hypot(b.x - a.x, b.y - (a.y - a.hopHeight - 24)) < b.r + 28) {
              bubblesRef.current.shift();
              a.hopVel = 185;
              makeActorSpeak(a, 'POP!!', 1.3, 'happy');
              spawnBurst(b.x, b.y, '#67e8f9', 'POP!');
              playChirp(5, 'sine', 0.08);
            }
          } else if (ball.active && Math.hypot(ball.x - a.x, ball.y - a.y) < 190) {
            a.stationId = null;
            const dx = ball.x - a.x, dy = ball.y - a.y, dist = Math.hypot(dx, dy) || 1;
            a.vx = (dx / dist) * 86;
            a.vy = (dy / dist) * 86;
            a.facing = a.vx >= 0 ? 1 : -1;
            if (dist < 26 && ball.z < 28) {
              ball.vx = (dx / dist) * (190 + Math.random() * 130) + (Math.random() - 0.5) * 90;
              ball.vy = (dy / dist) * (110 + Math.random() * 70) + (Math.random() - 0.5) * 60;
              ball.vz = 155 + Math.random() * 75;
              a.hopVel = 155;
              makeActorSpeak(a, Math.random() > 0.5 ? 'GOAL!!' : 'Pass it!', 1.4, 'happy');
              spawnBurst(ball.x, ball.y - 10, '#38bdf8');
              playChirp(5, 'triangle');
            }
          } else if (bb.active && Math.hypot(bb.x - a.x, bb.y - a.y) < 220) {
            // Dance in a circle around the Boombox!
            const dx = bb.x - a.x, dy = bb.y - a.y, dist = Math.hypot(dx, dy) || 1;
            if (dist > 82) {
              a.vx = (dx / dist) * 68;
              a.vy = (dy / dist) * 68;
            } else {
              a.vx = Math.sin(elapsed * 4 + a.phase) * 24;
              a.vy = 0;
              a.facing = bb.x >= a.x ? 1 : -1;
              if (a.hopHeight === 0 && Math.random() < dt * 2.8) a.hopVel = 135;
            }
          } else if (partyRef.current > 0) {
            if (a.hopHeight === 0 && Math.random() < dt * 2.5) a.hopVel = 155 + Math.random() * 85;
            a.vx += Math.sin(elapsed * 4.5 + a.phase) * 18 * dt;
          } else if (a.state === 'tag-chase' && a.targetActorId) {
            const target = actors.find((other) => other.sprite.id === a.targetActorId);
            if (!target || a.stateTimer <= 0) {
              a.state = 'wander';
              a.targetActorId = null;
              a.stateTimer = 2.0;
            } else {
              const dx = target.x - a.x, dy = target.y - a.y, dist = Math.hypot(dx, dy) || 1;
              a.vx = (dx / dist) * 80;
              a.vy = (dy / dist) * 80;
              a.facing = a.vx >= 0 ? 1 : -1;
              if (dist < 30) {
                spawnBurst(target.x, target.y - 24, '#f472b6', 'TAG!');
                a.state = 'happy';
                a.targetActorId = null;
                a.stateTimer = 1.8;
                a.hopVel = 175;
                makeActorSpeak(a, 'Gotcha!!', 1.8, 'happy');
                target.hopVel = 195;
                makeActorSpeak(target, 'No fair lol!', 2.0, 'surprised');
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
              const tx = st.nx * w, ty = st.ny * h + (st.kind === 'arcade-cab' ? 28 : 8);
              const dx = tx - a.x, dy = ty - a.y, dist = Math.hypot(dx, dy);
              if (dist > 16) {
                a.vx = (dx / dist) * 58;
                a.vy = (dy / dist) * 58;
              } else {
                a.vx = 0;
                a.vy = 0;
                if ((st.kind === 'clam-tramp' || st.kind === 'shroom' || st.kind === 'jump-pad') && a.hopHeight === 0) {
                  a.hopVel = st.kind === 'jump-pad' ? 285 : 245;
                  makeActorSpeak(a, 'BOING!!', 1.4, 'happy');
                  spawnBurst(a.x, a.y - 10, '#38bdf8');
                } else if (st.kind === 'arcade-cab' && a.hopHeight === 0 && Math.random() < dt * 2.2) {
                  a.hopVel = 75;
                  if (a.emoteTimer <= 0) makeActorSpeak(a, Math.random() > 0.5 ? 'GG!!' : 'Combo x10!', 1.6, 'happy');
                } else if (st.kind === 'dj-booth' && a.hopHeight === 0 && Math.random() < dt * 2.4) {
                  a.hopVel = 95;
                  if (a.emoteTimer <= 0) makeActorSpeak(a, '♪ Remix! ♪', 1.6, 'happy');
                } else if (st.kind === 'campfire' && a.emoteTimer <= 0 && Math.random() < dt * 0.5) {
                  makeActorSpeak(a, 'Toasty!', 1.8, 'happy');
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
              const pick = stations[Math.floor(Math.random() * stations.length)];
              a.state = 'station';
              a.stationId = pick.id;
              a.stateTimer = 5.5 + Math.random() * 4.0;
            } else if (roll < stationChance + tagChance && actors.length >= 2) {
              const others = actors.filter((o) => o.sprite.id !== a.sprite.id && o.state !== 'stacked');
              if (others.length > 0) {
                const target = others[Math.floor(Math.random() * others.length)];
                a.state = 'tag-chase';
                a.targetActorId = target.sprite.id;
                a.stateTimer = 4.2;
                makeActorSpeak(a, 'TAG!!', 1.8, 'happy');
              }
            } else if (roll < stationChance + tagChance + stackChance && actors.length >= 2) {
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
                makeActorSpeak(a, 'Tallest sprite!', 2.0, 'happy');
                makeActorSpeak(near, 'Hey watch my hat!', 2.0, 'surprised');
                playChirp(4);
              }
            } else if (roll < stationChance + tagChance + stackChance + restChance) {
              a.state = 'rest';
              a.vx = 0;
              a.vy = 0;
              a.stateTimer = 2.4 + Math.random() * 2.4;
              a.faceMood = 'sleepy';
              a.emote = 'Zzz';
              a.emoteTimer = 2.4;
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
        }

        a.x += a.vx * dt;
        a.y += a.vy * dt;

        if (a.x < 42) { a.x = 42; a.vx = Math.abs(a.vx); }
        else if (a.x > w - 42) { a.x = w - 42; a.vx = -Math.abs(a.vx); }
        if (a.y < minY) { a.y = minY; a.vy = Math.abs(a.vy); }
        else if (a.y > maxY) { a.y = maxY; a.vy = -Math.abs(a.vy); }
        if (Math.abs(a.vx) > 2) a.facing = a.vx >= 0 ? 1 : -1;

        // FUNNY TWO-LINE SPRITE CONVERSATIONS!
        if (a.emoteTimer <= 0 && !a.pendingReply && Math.random() < dt * 0.25) {
          for (let j = i + 1; j < actors.length; j++) {
            const b = actors[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < 76 && b.emoteTimer <= 0 && !b.pendingReply) {
              const match = BANTER_PAIRS.find((p) => p.match(a.sprite.personality, b.sprite.personality));
              if (match) {
                const [lineA, lineB] = match.lines[Math.floor(Math.random() * match.lines.length)];
                makeActorSpeak(a, lineA, 2.7, match.moodA);
                b.pendingReply = lineB;
                b.pendingReplyDelay = 1.25;
                b.faceMood = match.moodB;
                if (match.moodB === 'surprised') b.hopVel = 180;
                setLiveTicker(match.ticker(a.sprite, b.sprite));
              } else {
                const [lineA, lineB] = GENERAL_BANTER[Math.floor(Math.random() * GENERAL_BANTER.length)];
                makeActorSpeak(a, lineA, 2.5, 'happy');
                b.pendingReply = lineB;
                b.pendingReplyDelay = 1.2;
                b.faceMood = 'happy';
                setLiveTicker(`${a.sprite.name} & ${b.sprite.name} chatting`);
              }
              break;
            }
          }
        }
      }

      // =====================================================================
      // DRAW DEPTH-SORTED ARTICULATED LIVING SPRITES (LEGS, ARMS, EYES, MOUTH!)
      // =====================================================================
      const drawOrder = [...actors].sort((a, b) => a.y - b.y);
      for (const a of drawOrder) {
        const img = imgCacheRef.current.get(a.sprite.id);
        const grabbed = dragRef.current.actorId === a.sprite.id && dragRef.current.moved;
        const moving = Math.hypot(a.vx, a.vy) > 6;
        const dancing = partyRef.current > 0 || bb.active || a.stationId === 'dj-1';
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

        // Ground shadow
        if (a.state !== 'stacked') {
          ctx!.fillStyle = 'rgba(6, 4, 24, 0.44)';
          ctx!.beginPath();
          ctx!.ellipse(a.x, a.y - 1, Math.max(10, a.size * 0.32 - a.hopHeight * 0.08), Math.max(4, a.size * 0.1 - a.hopHeight * 0.025), 0, 0, Math.PI * 2);
          ctx!.fill();
        }

        if (a.welcomeTimer > 0) {
          ctx!.save();
          ctx!.strokeStyle = '#fbbf24';
          ctx!.lineWidth = 2.8;
          ctx!.beginPath();
          ctx!.ellipse(a.x, a.y - 2, a.size * 0.44 + Math.sin(elapsed * 8) * 3, a.size * 0.14, 0, 0, Math.PI * 2);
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

        // ARTICULATED SPRITE BODY + ANIMATED LEGS, ARMS, BLINKING EYES & TALKING MOUTH!
        if (img && img.complete && img.naturalWidth > 0) {
          ctx!.save();
          ctx!.translate(a.x, drawY);
          if (grabbed) ctx!.rotate(Math.sin(elapsed * 18) * 0.16);
          ctx!.scale(a.facing * squash, 2 - squash);

          // 1. Animated Walking / Kicking Legs underneath sprite body!
          const legSwing = grabbed
            ? Math.sin(elapsed * 26) * 7
            : moving || dancing
              ? Math.sin(a.walkPhase) * 6.5
              : 0;
          const legLiftL = grabbed ? Math.abs(Math.sin(elapsed * 26)) * 4 : moving ? Math.max(0, Math.sin(a.walkPhase)) * 5 : 0;
          const legLiftR = grabbed ? Math.abs(Math.cos(elapsed * 26)) * 4 : moving ? Math.max(0, -Math.sin(a.walkPhase)) * 5 : 0;

          if (a.state !== 'rest') {
            ctx!.strokeStyle = '#09071a';
            ctx!.lineWidth = 5.5;
            ctx!.lineCap = 'round';
            // Left & right little articulated legs
            ctx!.beginPath();
            ctx!.moveTo(-8, -10);
            ctx!.lineTo(-8 + legSwing * 0.7, -1 - legLiftL);
            ctx!.moveTo(8, -10);
            ctx!.lineTo(8 - legSwing * 0.7, -1 - legLiftR);
            ctx!.stroke();
            ctx!.strokeStyle = a.sprite.color;
            ctx!.lineWidth = 3;
            ctx!.beginPath();
            ctx!.moveTo(-8, -10);
            ctx!.lineTo(-8 + legSwing * 0.7, -1 - legLiftL);
            ctx!.moveTo(8, -10);
            ctx!.lineTo(8 - legSwing * 0.7, -1 - legLiftR);
            ctx!.stroke();
          }

          // 2. Expressive Animated Arms (pumping when walking, raised waving when dancing/grabbed/talking!)
          const waveUp = dancing || grabbed || a.talkTimer > 0 || a.hopHeight > 10;
          const armSwing = waveUp ? -14 - Math.sin(elapsed * 14 + a.phase) * 7 : Math.sin(a.walkPhase) * 6;
          ctx!.strokeStyle = '#09071a';
          ctx!.lineWidth = 5.2;
          ctx!.lineCap = 'round';
          ctx!.beginPath();
          ctx!.moveTo(-17, -24);
          ctx!.lineTo(-24, -22 + armSwing * 0.65);
          ctx!.moveTo(17, -24);
          ctx!.lineTo(24, -22 + (waveUp ? -14 + Math.sin(elapsed * 14 + a.phase) * 7 : -armSwing * 0.65));
          ctx!.stroke();
          ctx!.strokeStyle = a.sprite.accent || a.sprite.color;
          ctx!.lineWidth = 2.8;
          ctx!.beginPath();
          ctx!.moveTo(-17, -24);
          ctx!.lineTo(-24, -22 + armSwing * 0.65);
          ctx!.moveTo(17, -24);
          ctx!.lineTo(24, -22 + (waveUp ? -14 + Math.sin(elapsed * 14 + a.phase) * 7 : -armSwing * 0.65));
          ctx!.stroke();

          // 3. Draw Base High-Res Vector Sprite Body
          ctx!.drawImage(img, -a.size / 2, -a.size + 4, a.size, a.size);

          // 4. Live Blinking / Expressive Eyelids Overlay (opens & closes eyes naturally!)
          const eyeY = -a.size * 0.48;
          const isClosed = a.blinkDuration > 0 || a.faceMood === 'sleepy' || a.state === 'rest';
          if (isClosed) {
            ctx!.fillStyle = a.sprite.color;
            ctx!.fillRect(-13, eyeY - 4.5, 26, 8);
            ctx!.strokeStyle = '#09071a';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.moveTo(-10, eyeY);
            ctx!.lineTo(-4, eyeY);
            ctx!.moveTo(4, eyeY);
            ctx!.lineTo(10, eyeY);
            ctx!.stroke();
          } else if (a.faceMood === 'happy' && a.hopHeight > 12) {
            ctx!.fillStyle = a.sprite.color;
            ctx!.fillRect(-13, eyeY - 4.5, 26, 8);
            ctx!.strokeStyle = '#09071a';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.arc(-7, eyeY + 1, 3.5, Math.PI, 0);
            ctx!.stroke();
            ctx!.beginPath();
            ctx!.arc(7, eyeY + 1, 3.5, Math.PI, 0);
            ctx!.stroke();
          }

          // 5. Animated Talking / Cheering / Eating Mouth!
          if (a.talkTimer > 0 || a.faceMood === 'surprised') {
            const mouthY = -a.size * 0.34;
            const openAmt = a.faceMood === 'surprised' ? 4.2 : 1.8 + Math.abs(Math.sin(elapsed * 22)) * 3.4;
            ctx!.fillStyle = '#2b0918';
            ctx!.strokeStyle = '#09071a';
            ctx!.lineWidth = 1.4;
            ctx!.beginPath();
            ctx!.ellipse(0, mouthY, 4.2, openAmt, 0, 0, Math.PI * 2);
            ctx!.fill();
            ctx!.stroke();
            if (openAmt > 2.8) {
              ctx!.fillStyle = '#fb7185';
              ctx!.beginPath();
              ctx!.ellipse(0, mouthY + openAmt * 0.38, 2.4, openAmt * 0.4, 0, 0, Math.PI * 2);
              ctx!.fill();
            }
          }

          ctx!.restore();
        }

        // Campfire marshmallow stick
        if (activeBiome === 'meadow' && a.state === 'station' && a.stationId === 'fire-1') {
          const dir = w * 0.5 >= a.x ? 1 : -1;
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

        // Crisp Comic Speech Bubble!
        if (a.emoteTimer > 0 && a.emote) {
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, a.emoteTimer * 1.4);
          ctx!.font = '800 11px "Inter", sans-serif';
          const textW = ctx!.measureText(a.emote).width;
          const pillW = Math.max(34, textW + 18);
          const bx = Math.max(pillW / 2 + 8, Math.min(w - pillW / 2 - 8, a.x));
          const by = drawY - a.size - 4;

          ctx!.fillStyle = 'rgba(20, 17, 52, 0.94)';
          ctx!.strokeStyle = a.talkTimer > 0 ? '#67e8f9' : 'rgba(253, 224, 71, 0.55)';
          ctx!.lineWidth = 1.6;
          ctx!.beginPath();
          ctx!.roundRect(bx - pillW / 2, by - 16, pillW, 22, 11);
          ctx!.fill();
          ctx!.stroke();

          // Tiny comic pointer tail
          ctx!.fillStyle = 'rgba(20, 17, 52, 0.94)';
          ctx!.beginPath();
          ctx!.moveTo(bx - 4, by + 6);
          ctx!.lineTo(bx + 4, by + 6);
          ctx!.lineTo(bx, by + 11);
          ctx!.closePath();
          ctx!.fill();

          ctx!.fillStyle = a.emote.includes('♥') ? '#f9a8d4' : '#fef9c3';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(a.emote, bx, by - 5);
          ctx!.restore();
        }
      }

      // Draw Glowing Neon Laser Pointer Dot on Top!
      if (laserModeRef.current && laserPosRef.current.visible) {
        const lx = laserPosRef.current.x;
        const ly = laserPosRef.current.y;
        const lg = ctx!.createRadialGradient(lx, ly, 2, lx, ly, 24);
        lg.addColorStop(0, 'rgba(255, 45, 115, 0.95)');
        lg.addColorStop(0.45, 'rgba(255, 45, 115, 0.35)');
        lg.addColorStop(1, 'rgba(255, 45, 115, 0)');
        ctx!.fillStyle = lg;
        ctx!.beginPath();
        ctx!.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#ffffff';
        ctx!.beginPath();
        ctx!.arc(lx, ly, 4, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Draw Particles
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
    <div className="space-y-4">
      <section ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl">
        {/* Top Compact Biome & Toy Bar */}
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
          </div>

          {/* 7 Interactive Toys! */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleDropTreatsButton}
              disabled={activeSprites.length === 0}
              className="btn-arcade btn-arcade-mint rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{feedClaimed ? 'Treats' : 'Feed +15'}</span>
            </button>
            <button
              type="button"
              onClick={handleTossBeachBall}
              disabled={activeSprites.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${ballActive ? 'btn-arcade-cyan' : 'btn-arcade-indigo'}`}
            >
              <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ball</span>
            </button>
            <button
              type="button"
              onClick={handleToggleLaser}
              disabled={activeSprites.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${laserMode ? 'btn-arcade-pink' : 'btn-arcade-indigo'}`}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Laser</span>
            </button>
            <button
              type="button"
              onClick={handleToggleBoombox}
              disabled={activeSprites.length === 0}
              className={`btn-arcade rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45 ${boomboxOn ? 'btn-arcade-gold' : 'btn-arcade-indigo'}`}
            >
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Boombox</span>
            </button>
            <button
              type="button"
              onClick={handleBlowBubbles}
              disabled={activeSprites.length === 0}
              className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Wind className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span>Bubbles</span>
            </button>
            <button
              type="button"
              onClick={handleWhistleGather}
              disabled={activeSprites.length === 0}
              className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
            >
              <Megaphone className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>Call</span>
            </button>
            <button
              type="button"
              onClick={handleDanceParty}
              disabled={activeSprites.length === 0}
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

        {/* Live 60fps Canvas World */}
        <div className="relative h-[470px] w-full select-none sm:h-[530px]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => { laserPosRef.current.visible = false; }}
            className={`block h-full w-full touch-none ${laserMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
            aria-label="Interactive Sprite World"
          />

          {/* Top-Left Compact Discovery Counter */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-[#110e2d]/90 px-3 py-1 text-[11px] font-extrabold tabular-nums text-emerald-200 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{totalUnlocked.toLocaleString()} / {ARCADE_SPRITES.length.toLocaleString()}</span>
            </span>
            {petCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/45 bg-rose-500/20 px-2.5 py-1 text-[11px] font-extrabold text-rose-100 backdrop-blur-md">
                <Heart className="h-3 w-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                <span>{petCount}</span>
              </span>
            )}
            {coinsFound > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-amber-100 backdrop-blur-md">
                <Coins className="h-3 w-3 text-amber-300" aria-hidden="true" />
                <span>{coinsFound}/{MAX_DAILY_WORLD_COINS}</span>
              </span>
            )}
          </div>

          {/* PROMINENT, PUNCHY FLOATING LIVE MOMENT PILL (BOTTOM-RIGHT OF STAGE!) */}
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-3.5 right-3.5 z-10 inline-flex max-w-[85%] items-center gap-2 rounded-2xl border-2 border-cyan-300/65 bg-[#15113a]/95 px-4 py-2 text-xs font-extrabold text-white shadow-xl shadow-black/60 backdrop-blur-md sm:text-sm"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span className="truncate">{liveTicker}</span>
          </div>

          {/* FREE STARTER HATCH OVERLAY */}
          {isFreeStarterEligible && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0a0820]/78 p-4 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/55 bg-[#181442]/96 p-5 text-center shadow-2xl">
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

          {/* EMPTY SERIES FILTER */}
          {hydrated && totalUnlocked > 0 && activeSprites.length === 0 && seriesFilter !== 'all' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0a0820]/65 p-4 backdrop-blur-[2px]">
              <div className="rounded-2xl border border-indigo-300/30 bg-[#171340]/95 p-5 text-center shadow-2xl">
                <p className="font-display text-base font-extrabold text-white">
                  0 {getSeriesMeta(seriesFilter).shortName} Unlocked
                </p>
                <div className="mt-3 flex justify-center gap-2">
                  <a href={`/prizes?series=${seriesFilter}`} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                    Vend {getSeriesMeta(seriesFilter).shortName}
                  </a>
                  <button type="button" onClick={() => setSeriesFilter('all')} className="btn-arcade btn-arcade-indigo rounded-xl px-4 py-2 text-xs">
                    Show All ({totalUnlocked})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Compact Filter & Selected Sprite Sheet */}
        <div className="border-t border-indigo-300/20 bg-[#17143c]/95 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
                <option value="all">My Sprites ({totalUnlocked})</option>
                {SPRITE_SERIES.map((s) => (
                  <option key={s.id} value={s.id}>{s.shortName}</option>
                ))}
              </select>

              <a href="/prizes" className="btn-arcade btn-arcade-gold rounded-xl px-3.5 py-1.5 text-xs">
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hunt More &rarr;</span>
              </a>
            </div>
          </div>

          {selectedSprite && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-300/25 bg-[#110e2d] px-3.5 py-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-300/25 bg-[#1b1749]">
                  <SpriteAvatar sprite={selectedSprite} className="h-10 w-10" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-display text-sm font-extrabold text-white">
                      {selectedSprite.name}
                    </span>
                    <span className="text-[11px] font-bold tabular-nums text-indigo-300/75">
                      #{String(selectedSprite.number).padStart(4, '0')}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold ${PERSONALITY_META[selectedSprite.personality].badgeClass}`}>
                      {PERSONALITY_META[selectedSprite.personality].label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/12 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      <Heart className="h-2.5 w-2.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                      <span>{selectedSprite.favoriteItem}</span>
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-indigo-200/80">
                    {selectedSprite.backstory}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGiftFavoriteItem}
                  className="btn-arcade btn-arcade-gold rounded-xl px-3 py-1.5 text-xs"
                >
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Give {selectedSprite.favoriteItem}</span>
                </button>
                <button
                  type="button"
                  onClick={handleEquipSelected}
                  disabled={wallet?.equippedSpriteId === selectedSprite.id}
                  className="btn-arcade btn-arcade-mint rounded-xl px-3 py-1.5 text-xs disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{wallet?.equippedSpriteId === selectedSprite.id ? 'Active' : 'Equip'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
