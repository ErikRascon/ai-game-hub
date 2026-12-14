import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Cookie,
  Crown,
  Heart,
  Maximize2,
  PartyPopper,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  RARITY_CONFIG,
  SPRITE_SERIES,
  getSeriesMeta,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
  type SpriteSeriesId,
} from '../lib/sprites';
import {
  WALLET_EVENT,
  awardVibeTokens,
  equipSprite,
  readWallet,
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
  { id: 'arcade', name: 'Arcade Lounge', tagline: 'Neon synth floor & glowing cabinets', accent: '#34d399' },
  { id: 'reef', name: 'Coral Lagoon', tagline: 'Underwater sunbeams & drifting bubbles', accent: '#22d3ee' },
  { id: 'space', name: 'Starlight Station', tagline: 'Low-gravity nebula & twinkling stars', accent: '#a855f7' },
  { id: 'meadow', name: 'Cozy Meadow', tagline: 'Twilight hills, campfire & fireflies', accent: '#fbbf24' },
];

interface WorldActor {
  sprite: ArcadeSprite;
  owned: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  phase: number;
  hopHeight: number;
  hopVel: number;
  state: 'wander' | 'rest' | 'chase' | 'happy';
  stateTimer: number;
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
}

interface Props {
  clubUrl?: string;
}

const FEED_BONUS_KEY = 'vibearcade_world_feed_day';
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

function sampleRandomSprites(pool: readonly ArcadeSprite[], count: number): ArcadeSprite[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export default function SpriteWorldHabitat({ clubUrl = '/sponsor#sprite-club' }: Props) {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [biome, setBiome] = useState<BiomeId>('arcade');
  const [mode, setMode] = useState<'mine' | 'tour'>('mine');
  const [seriesFilter, setSeriesFilter] = useState<SpriteSeriesId | 'all'>('all');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [selectedActor, setSelectedActor] = useState<{ sprite: ArcadeSprite; owned: boolean } | null>(null);
  const [partyTimer, setPartyTimer] = useState(0);
  const [feedClaimed, setFeedClaimed] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Click any sprite to pet it, or click anywhere in the habitat to drop treats!');
  const [petCount, setPetCount] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorsRef = useRef<WorldActor[]>([]);
  const treatsRef = useRef<Treat[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const biomeRef = useRef<BiomeId>(biome);
  const partyRef = useRef<number>(0);
  const mutedRef = useRef<boolean>(muted);
  const feedClaimedRef = useRef<boolean>(feedClaimed);

  biomeRef.current = biome;
  mutedRef.current = muted;
  feedClaimedRef.current = feedClaimed;

  useEffect(() => {
    setHydrated(true);
    setWallet(readWallet());
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      setFeedClaimed(localStorage.getItem(FEED_BONUS_KEY) === todayKey);
    } catch {}
    const sync = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  // Build active population for the habitat
  const { activeList, ownedInWorldCount, guestCount } = useMemo(() => {
    const ownedIds = wallet ? Object.keys(wallet.unlocked) : [];
    const ownedSprites: ArcadeSprite[] = [];
    for (const id of ownedIds) {
      const sp = getSpriteById(id);
      if (sp && (seriesFilter === 'all' || sp.series === seriesFilter)) {
        if (!ownedSprites.some((x) => x.id === sp.id)) ownedSprites.push(sp);
      }
    }

    const pool =
      seriesFilter === 'all'
        ? ARCADE_SPRITES
        : ARCADE_SPRITES.filter((s) => s.series === seriesFilter);

    // Keep initial SSR & first client hydration pass 100% deterministic (zero React #418 mismatch)
    if (!hydrated) {
      const deterministic = pool.filter((_, idx) => idx % 20 === 0).slice(0, 14);
      return {
        activeList: deterministic.map((sprite) => ({ sprite, owned: false })),
        ownedInWorldCount: 0,
        guestCount: deterministic.length,
      };
    }

    if (mode === 'tour') {
      const sampled = sampleRandomSprites(pool, 26);
      const list = sampled.map((sprite) => ({
        sprite,
        owned: Boolean(wallet?.unlocked[sprite.id]),
      }));
      return {
        activeList: list,
        ownedInWorldCount: list.filter((i) => i.owned).length,
        guestCount: list.filter((i) => !i.owned).length,
      };
    }

    // "My Collection" mode: up to 36 unlocked sprites (if < 12 unlocked, invite friendly guests so the world is always lively!)
    const mine = ownedSprites.slice(0, 36).map((sprite) => ({ sprite, owned: true }));
    const neededGuests = Math.max(0, 14 - mine.length);
    const guestPool = pool.filter((s) => !ownedSprites.some((o) => o.id === s.id));
    const guests = sampleRandomSprites(guestPool, neededGuests).map((sprite) => ({
      sprite,
      owned: false,
    }));
    return {
      activeList: [...mine, ...guests],
      ownedInWorldCount: mine.length,
      guestCount: guests.length,
    };
  }, [wallet, hydrated, mode, seriesFilter, shuffleSeed]);

  // Synchronize canvas actors whenever activeList changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const width = canvas ? canvas.clientWidth || 960 : 960;
    const height = canvas ? canvas.clientHeight || 520 : 520;

    // Preload high-DPI vector images
    for (const entry of activeList) {
      if (!imgCacheRef.current.has(entry.sprite.id)) {
        const img = new Image();
        img.src = getSpriteSvgDataUri(entry.sprite);
        imgCacheRef.current.set(entry.sprite.id, img);
      }
    }

    const existing = new Map(actorsRef.current.map((a) => [a.sprite.id, a]));
    actorsRef.current = activeList.map((entry, idx) => {
      const prev = existing.get(entry.sprite.id);
      if (prev) {
        prev.owned = entry.owned;
        return prev;
      }
      const cols = Math.max(4, Math.ceil(Math.sqrt(activeList.length)));
      const x = 70 + ((idx % cols) + 0.3 + Math.random() * 0.4) * ((width - 140) / cols);
      const y = height * 0.36 + Math.random() * (height * 0.5);
      const speed = 18 + Math.random() * 24;
      const angle = Math.random() * Math.PI * 2;
      return {
        sprite: entry.sprite,
        owned: entry.owned,
        x: Math.max(48, Math.min(width - 48, x)),
        y: Math.max(height * 0.25, Math.min(height - 46, y)),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.5,
        facing: Math.cos(angle) >= 0 ? 1 : -1,
        phase: Math.random() * Math.PI * 2,
        hopHeight: 0,
        hopVel: 0,
        state: 'wander',
        stateTimer: 1.5 + Math.random() * 3.5,
        emote: '',
        emoteTimer: 0,
        size: entry.sprite.rarity === 'mythic' ? 68 : entry.sprite.rarity === 'legendary' ? 64 : 58,
      };
    });

    if (!selectedActor && activeList.length > 0) {
      setSelectedActor(activeList[0]);
    }
  }, [activeList]);

  function playChirp(pitchIndex?: number) {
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
            ? pitchIndex % PENTATONIC.length
            : Math.floor(Math.random() * PENTATONIC.length)
        ];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  function spawnBurst(x: number, y: number, color: string, symbol?: string) {
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const spd = 40 + Math.random() * 90;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        color: i % 2 === 0 ? color : '#fde047',
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        size: 3 + Math.random() * 3,
      });
    }
    if (symbol) {
      particlesRef.current.push({
        x,
        y: y - 24,
        vx: (Math.random() - 0.5) * 16,
        vy: -38,
        color,
        life: 0,
        maxLife: 1.0,
        size: 16,
        text: symbol,
      });
    }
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

    if (!feedClaimedRef.current) {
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
      dropTreatAt(110 + Math.random() * (w - 220), h * 0.42 + Math.random() * (h * 0.42));
    }
  }

  function handleDanceParty() {
    partyRef.current = 6.0;
    setPartyTimer(6);
    setStatusMsg('Dance Party started! Every sprite is grooving!');
    playChirp(0);
    window.setTimeout(() => playChirp(2), 110);
    window.setTimeout(() => playChirp(4), 220);
    for (const actor of actorsRef.current) {
      actor.hopVel = 160 + Math.random() * 80;
      actor.emote = Math.random() > 0.5 ? '♪' : '★';
      actor.emoteTimer = 2.8;
    }
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Hit-test sprites from front to back (largest y is closest to viewer)
    const sorted = [...actorsRef.current].sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      const dx = clickX - actor.x;
      const dy = clickY - (actor.y - actor.hopHeight - actor.size * 0.35);
      if (Math.hypot(dx, dy) <= actor.size * 0.55) {
        actor.hopVel = 220;
        actor.state = 'happy';
        actor.stateTimer = 1.6;
        actor.emote = '♥';
        actor.emoteTimer = 2.0;
        spawnBurst(actor.x, actor.y - actor.size * 0.45, actor.sprite.color, '♥');
        playChirp();
        setPetCount((c) => c + 1);
        setSelectedActor({ sprite: actor.sprite, owned: actor.owned });
        setStatusMsg(`Petted ${actor.sprite.name} (#${String(actor.sprite.number).padStart(4, '0')})!`);
        return;
      }
    }

    // Empty ground click drops a Vibe Treat!
    dropTreatAt(clickX, Math.max(rect.height * 0.25, Math.min(rect.height - 30, clickY)));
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
    if (!selectedActor || !selectedActor.owned) return;
    const updated = equipSprite(selectedActor.sprite.id);
    setWallet(updated);
    setStatusMsg(`Equipped ${selectedActor.sprite.name} as your header avatar!`);
  }

  // Main 60fps Canvas World Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    // Pre-generate background stars/bubbles/fireflies
    const ambients = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + (i % 4) * 0.9,
      speed: 0.015 + Math.random() * 0.035,
      phase: Math.random() * Math.PI * 2,
    }));

    function drawBiomeBackground(w: number, h: number, t: number, activeBiome: BiomeId, party: number) {
      if (activeBiome === 'arcade') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#070b15');
        bg.addColorStop(0.55, '#0d1528');
        bg.addColorStop(1, '#091020');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Glowing horizon bar
        const horizon = h * 0.34;
        const glow = ctx!.createLinearGradient(0, horizon - 40, 0, horizon + 50);
        glow.addColorStop(0, 'rgba(16, 185, 129, 0)');
        glow.addColorStop(0.5, party > 0 ? 'rgba(236, 72, 153, 0.25)' : 'rgba(16, 185, 129, 0.16)');
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx!.fillStyle = glow;
        ctx!.fillRect(0, horizon - 40, w, 90);

        // Stylized retro arcade cabinets along back wall
        const cabCount = Math.max(4, Math.floor(w / 210));
        for (let i = 0; i < cabCount; i++) {
          const cx = ((i + 0.5) * w) / cabCount;
          const cw = 48;
          const ch = 76;
          const cy = horizon - ch + 8;
          ctx!.fillStyle = '#11192e';
          ctx!.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx!.lineWidth = 1.5;
          ctx!.beginPath();
          ctx!.roundRect(cx - cw / 2, cy, cw, ch, 6);
          ctx!.fill();
          ctx!.stroke();

          // Glowing screen
          const screenColors = ['#34d399', '#38bdf8', '#f472b6', '#fbbf24', '#a855f7'];
          const sc = screenColors[(i + (party > 0 ? Math.floor(t * 4) : 0)) % screenColors.length];
          ctx!.fillStyle = sc;
          ctx!.globalAlpha = 0.22 + 0.1 * Math.sin(t * 2.5 + i);
          ctx!.fillRect(cx - 17, cy + 16, 34, 24);
          ctx!.globalAlpha = 0.85;
          ctx!.fillRect(cx - 18, cy + 5, 36, 6);
          ctx!.globalAlpha = 1;
        }

        // Perspective synth floor grid
        ctx!.strokeStyle = party > 0 ? 'rgba(244, 114, 182, 0.22)' : 'rgba(52, 211, 153, 0.13)';
        ctx!.lineWidth = 1;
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
      } else if (activeBiome === 'reef') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#04253a');
        bg.addColorStop(0.65, '#071b2e');
        bg.addColorStop(1, '#091426');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Volumetric sunbeams
        for (let i = 0; i < 5; i++) {
          const bx = w * (0.12 + i * 0.2) + Math.sin(t * 0.6 + i) * 18;
          const beam = ctx!.createLinearGradient(bx, 0, bx + 40, h * 0.78);
          beam.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
          beam.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx!.fillStyle = beam;
          ctx!.beginPath();
          ctx!.moveTo(bx - 16, 0);
          ctx!.lineTo(bx + 26, 0);
          ctx!.lineTo(bx + 90, h * 0.85);
          ctx!.lineTo(bx - 30, h * 0.85);
          ctx!.closePath();
          ctx!.fill();
        }

        // Sandy ocean floor
        ctx!.fillStyle = '#0f283b';
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.82);
        ctx!.quadraticCurveTo(w * 0.35, h * 0.76, w * 0.7, h * 0.84);
        ctx!.quadraticCurveTo(w * 0.88, h * 0.88, w, h * 0.81);
        ctx!.lineTo(w, h);
        ctx!.lineTo(0, h);
        ctx!.closePath();
        ctx!.fill();

        // Swaying kelp fronds
        for (let i = 0; i < 9; i++) {
          const kx = w * (0.06 + i * 0.11);
          const sway = Math.sin(t * 1.6 + i * 0.9) * 12;
          ctx!.strokeStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.32)' : 'rgba(34, 211, 238, 0.25)';
          ctx!.lineWidth = 6;
          ctx!.lineCap = 'round';
          ctx!.beginPath();
          ctx!.moveTo(kx, h);
          ctx!.quadraticCurveTo(kx + sway, h - 55, kx - sway * 0.6, h - 105 - (i % 3) * 22);
          ctx!.stroke();
        }

        // Rising bubbles
        for (const b of ambients) {
          const by = ((1 - ((b.y + t * b.speed) % 1)) * h);
          const bx = b.x * w + Math.sin(t * 2 + b.phase) * 8;
          ctx!.strokeStyle = 'rgba(186, 230, 253, 0.35)';
          ctx!.lineWidth = 1.2;
          ctx!.beginPath();
          ctx!.arc(bx, by, b.r * 1.7, 0, Math.PI * 2);
          ctx!.stroke();
        }
      } else if (activeBiome === 'space') {
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#060714');
        bg.addColorStop(0.6, '#120d29');
        bg.addColorStop(1, '#090b18');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Nebula cloud
        const neb = ctx!.createRadialGradient(w * 0.72, h * 0.28, 10, w * 0.72, h * 0.28, 210);
        neb.addColorStop(0, 'rgba(168, 85, 247, 0.22)');
        neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = neb;
        ctx!.fillRect(0, 0, w, h);

        // Twinkling stars
        for (const st of ambients) {
          const alpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.4 + st.phase));
          ctx!.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(st.x * w, st.y * h * 0.78, st.r * 0.85, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Ringed planet
        const px = w * 0.78;
        const py = h * 0.24;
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
        ctx!.fillRect(0, h * 0.74, w, h * 0.26);
        ctx!.strokeStyle = 'rgba(168, 85, 247, 0.35)';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.74);
        ctx!.lineTo(w, h * 0.74);
        ctx!.stroke();
      } else {
        // Cozy Pixel Meadow
        const bg = ctx!.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0a1126');
        bg.addColorStop(0.48, '#112238');
        bg.addColorStop(1, '#0b1d1b');
        ctx!.fillStyle = bg;
        ctx!.fillRect(0, 0, w, h);

        // Crescent moon
        ctx!.fillStyle = '#fef08a';
        ctx!.beginPath();
        ctx!.arc(w * 0.82, h * 0.18, 22, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#0c152b';
        ctx!.beginPath();
        ctx!.arc(w * 0.82 + 8, h * 0.18 - 4, 20, 0, Math.PI * 2);
        ctx!.fill();

        // Rolling hills
        ctx!.fillStyle = '#0f2d27';
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.52);
        ctx!.quadraticCurveTo(w * 0.28, h * 0.36, w * 0.62, h * 0.48);
        ctx!.quadraticCurveTo(w * 0.85, h * 0.55, w, h * 0.42);
        ctx!.lineTo(w, h);
        ctx!.lineTo(0, h);
        ctx!.closePath();
        ctx!.fill();

        ctx!.fillStyle = '#12382c';
        ctx!.beginPath();
        ctx!.moveTo(0, h * 0.66);
        ctx!.quadraticCurveTo(w * 0.4, h * 0.54, w * 0.78, h * 0.64);
        ctx!.quadraticCurveTo(w * 0.92, h * 0.68, w, h * 0.6);
        ctx!.lineTo(w, h);
        ctx!.lineTo(0, h);
        ctx!.closePath();
        ctx!.fill();

        // Cozy glowing campfire in the meadow center
        const fx = w * 0.5;
        const fy = h * 0.63;
        const fireGlow = ctx!.createRadialGradient(fx, fy, 4, fx, fy, 68 + Math.sin(t * 7) * 6);
        fireGlow.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
        fireGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx!.fillStyle = fireGlow;
        ctx!.beginPath();
        ctx!.arc(fx, fy, 74, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#78350f';
        ctx!.fillRect(fx - 12, fy + 4, 24, 5);
        ctx!.fillStyle = '#f97316';
        ctx!.beginPath();
        ctx!.arc(fx, fy, 7 + Math.sin(t * 10) * 1.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = '#fde047';
        ctx!.beginPath();
        ctx!.arc(fx, fy + 1, 4, 0, Math.PI * 2);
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
      }

      // Party disco spotlights overlay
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
      drawBiomeBackground(w, h, elapsed, activeBiome, partyRef.current);

      const minY = isFloatBiome ? h * 0.18 : h * 0.36;
      const maxY = h - 26;
      const treats = treatsRef.current;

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
      const actors = actorsRef.current;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        a.phase += dt * (partyRef.current > 0 ? 7.5 : 3.4);
        a.stateTimer -= dt;
        if (a.emoteTimer > 0) a.emoteTimer -= dt;

        // Gravity for celebratory/hop jumps
        if (a.hopHeight > 0 || a.hopVel > 0) {
          a.hopHeight += a.hopVel * dt;
          a.hopVel -= 580 * dt;
          if (a.hopHeight <= 0) {
            a.hopHeight = 0;
            a.hopVel = 0;
          }
        }

        // Check nearest treat
        let targetTreatIdx = -1;
        let bestDist = 260;
        for (let tIdx = 0; tIdx < treats.length; tIdx++) {
          const d = Math.hypot(treats[tIdx].x - a.x, treats[tIdx].y - a.y);
          if (d < bestDist) {
            bestDist = d;
            targetTreatIdx = tIdx;
          }
        }

        if (targetTreatIdx !== -1) {
          const tr = treats[targetTreatIdx];
          const dx = tr.x - a.x;
          const dy = tr.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const chaseSpeed = 88;
          a.vx = (dx / dist) * chaseSpeed;
          a.vy = (dy / dist) * chaseSpeed;
          a.facing = a.vx >= 0 ? 1 : -1;
          if (a.emoteTimer <= 0) {
            a.emote = '!';
            a.emoteTimer = 0.8;
          }
          if (dist < 22) {
            treats.splice(targetTreatIdx, 1);
            a.hopVel = 195;
            a.emote = '♥';
            a.emoteTimer = 1.8;
            spawnBurst(tr.x, tr.y, tr.color, '♥');
            playChirp(4);
          }
        } else if (partyRef.current > 0) {
          if (a.hopHeight === 0 && Math.random() < dt * 2.2) {
            a.hopVel = 140 + Math.random() * 80;
          }
          a.vx += Math.sin(elapsed * 4 + a.phase) * 14 * dt;
        } else if (a.stateTimer <= 0) {
          const roll = Math.random();
          if (roll < 0.16) {
            a.state = 'rest';
            a.vx = 0;
            a.vy = 0;
            a.stateTimer = 2.0 + Math.random() * 2.5;
            a.emote = 'Zzz';
            a.emoteTimer = 2.2;
          } else {
            a.state = 'wander';
            const speed = (a.sprite.motion === 'glide' ? 28 : 22) + Math.random() * 24;
            const ang = Math.random() * Math.PI * 2;
            a.vx = Math.cos(ang) * speed;
            a.vy = Math.sin(ang) * speed * (isFloatBiome ? 0.65 : 0.42);
            a.stateTimer = 2.0 + Math.random() * 3.2;
            if (a.sprite.motion === 'hop' && a.hopHeight === 0 && Math.random() < 0.55) {
              a.hopVel = 110 + Math.random() * 45;
            }
          }
        }

        a.x += a.vx * dt;
        a.y += a.vy * dt;

        // Soft arena walls
        if (a.x < 40) {
          a.x = 40;
          a.vx = Math.abs(a.vx);
        } else if (a.x > w - 40) {
          a.x = w - 40;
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

        // Occasional friendly chat bubble when passing near another sprite
        if (a.emoteTimer <= 0 && Math.random() < dt * 0.18) {
          for (let j = i + 1; j < actors.length; j++) {
            const b = actors[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < 58 && b.emoteTimer <= 0) {
              const icons = ['♥', '★', '♪', '✨'];
              const pick = icons[Math.floor(Math.random() * icons.length)];
              a.emote = pick;
              a.emoteTimer = 1.6;
              b.emote = pick;
              b.emoteTimer = 1.6;
              break;
            }
          }
        }
      }

      // Draw depth-sorted sprites (y-sorting gives authentic 2.5D habitat depth!)
      const drawOrder = [...actors].sort((a, b) => a.y - b.y);
      for (const a of drawOrder) {
        const img = imgCacheRef.current.get(a.sprite.id);
        const bobOffset = isFloatBiome
          ? Math.sin(a.phase) * 7
          : a.state === 'rest'
            ? Math.sin(a.phase * 0.6) * 1.2
            : Math.abs(Math.sin(a.phase)) * (a.sprite.motion === 'hop' ? 6 : 3);

        const drawY = a.y - a.hopHeight - bobOffset;
        const squash =
          a.hopHeight > 6
            ? 0.93
            : a.state === 'rest'
              ? 1.04 + Math.sin(a.phase * 0.6) * 0.02
              : 1 + Math.sin(a.phase * 2) * 0.03;

        // Rarity halo ring on ground for Rare+ sprites
        if (a.sprite.rarity !== 'common') {
          ctx!.save();
          ctx!.strokeStyle = RARITY_CONFIG[a.sprite.rarity].glow;
          ctx!.lineWidth = a.sprite.rarity === 'mythic' ? 2.4 : 1.5;
          ctx!.beginPath();
          ctx!.ellipse(a.x, a.y - 2, a.size * 0.34, a.size * 0.11, 0, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        }

        // Draw crisp vector sprite
        if (img && img.complete && img.naturalWidth > 0) {
          ctx!.save();
          ctx!.translate(a.x, drawY);
          ctx!.scale(a.facing * squash, 2 - squash);
          ctx!.drawImage(img, -a.size / 2, -a.size + 6, a.size, a.size);
          ctx!.restore();
        }

        // Floating emote bubble
        if (a.emoteTimer > 0 && a.emote) {
          ctx!.save();
          ctx!.globalAlpha = Math.min(1, a.emoteTimer);
          const bx = a.x;
          const by = drawY - a.size + 2;
          ctx!.fillStyle = 'rgba(8, 12, 20, 0.88)';
          ctx!.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx!.lineWidth = 1;
          ctx!.beginPath();
          ctx!.roundRect(bx - 13, by - 14, 26, 18, 9);
          ctx!.fill();
          ctx!.stroke();
          ctx!.fillStyle = a.emote === '♥' ? '#fb7185' : a.emote === '★' ? '#fde047' : '#34d399';
          ctx!.font = 'bold 11px Inter, sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(a.emote, bx, by - 5);
          ctx!.restore();
        }
      }

      // Draw & update particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.text) p.vy += 120 * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx!.save();
        ctx!.globalAlpha = alpha;
        if (p.text) {
          ctx!.fillStyle = p.color;
          ctx!.font = `bold ${p.size}px Inter, sans-serif`;
          ctx!.textAlign = 'center';
          ctx!.fillText(p.text, p.x, p.y);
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

  const totalUnlocked = wallet ? Object.keys(wallet.unlocked).length : 0;

  return (
    <div className="space-y-4">
      {/* Top Interactive Habitat Sanctuary Stage */}
      <section
        ref={stageRef}
        className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#090d16] shadow-2xl shadow-black/60"
      >
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] bg-[#0e1422] px-4 py-3">
          {/* Biome Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            {BIOMES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBiome(b.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  biome === b.id
                    ? 'border-white/30 bg-white/14 text-white'
                    : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:border-white/20 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: b.accent }}
                  aria-hidden="true"
                />
                <span>{b.name}</span>
              </button>
            ))}
          </div>

          {/* Sanctuary Action Toys */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleDropTreatsButton}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{feedClaimed ? 'Drop Treats' : 'Feed (+15 Tokens)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDanceParty}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                partyTimer > 0
                  ? 'border-pink-400/60 bg-pink-500/20 text-pink-200'
                  : 'border-white/[0.09] bg-[#080c14] text-slate-200 hover:border-pink-400/45 hover:text-pink-200'
              }`}
            >
              <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dance Party</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute habitat audio' : 'Mute habitat audio'}
              className="inline-flex items-center justify-center rounded-lg border border-white/[0.09] bg-[#080c14] p-1.5 text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-500" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen Sprite World"
              className="inline-flex items-center justify-center rounded-lg border border-white/[0.09] bg-[#080c14] p-1.5 text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Live 60fps Canvas World */}
        <div className="relative h-[440px] w-full cursor-pointer select-none sm:h-[510px]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="block h-full w-full"
            aria-label="Interactive Sprite World Habitat — click sprites to pet them or click empty space to drop treats"
          />

          {/* Compact Overlay Status Pill */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/15 bg-[#080c14]/82 px-3 py-1 text-[11px] font-semibold tabular-nums text-slate-200 backdrop-blur-md">
              {activeList.length} Live On Screen{' '}
              <span className="text-slate-400">
                ({ownedInWorldCount} Yours{guestCount > 0 ? ` + ${guestCount} Guests` : ''})
              </span>
            </span>
            {petCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-200 backdrop-blur-md">
                <Heart className="h-3 w-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                <span>{petCount}</span>
              </span>
            )}
          </div>
        </div>

        {/* Bottom Population Mode, Series Filter & Selected Sprite Inspector */}
        <div className="border-t border-white/[0.08] bg-[#0e1422] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Mode Switcher: My Collection vs Tour All 3,600 */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#080c14] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMode('mine')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    mode === 'mine'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  My Sprites ({totalUnlocked})
                </button>
                <button
                  type="button"
                  onClick={() => setMode('tour')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    mode === 'tour'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Tour All 3,600
                </button>
              </div>

              <select
                value={seriesFilter}
                onChange={(e) => {
                  const val = e.target.value as SpriteSeriesId | 'all';
                  setSeriesFilter(val);
                  if (val !== 'all') {
                    setBiome(getSeriesMeta(val).biome);
                  }
                }}
                aria-label="Filter sprites in habitat by series"
                className="rounded-lg border border-white/[0.08] bg-[#080c14] px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-emerald-400/50"
              >
                <option value="all">All 12 Series (3,600)</option>
                {SPRITE_SERIES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (300)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#080c14] px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-emerald-400/45 hover:text-emerald-300"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shuffle</span>
              </button>
            </div>

            <p role="status" className="text-xs font-medium text-emerald-300">
              {statusMsg}
            </p>
          </div>

          {/* Selected Sprite Live Inspector */}
          {selectedActor && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#080c14] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0e1422]">
                  <SpriteAvatar sprite={selectedActor.sprite} className="h-10 w-10" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-display text-sm font-bold text-white">
                      {selectedActor.sprite.name}
                    </span>
                    <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                      #{String(selectedActor.sprite.number).padStart(4, '0')}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${
                        RARITY_CONFIG[selectedActor.sprite.rarity].badgeClass
                      }`}
                    >
                      {RARITY_CONFIG[selectedActor.sprite.rarity].label}
                    </span>
                    <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-slate-300">
                      {selectedActor.sprite.accessoryLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {getSeriesMeta(selectedActor.sprite.series).name} &middot; {selectedActor.sprite.tagline}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedActor.owned ? (
                  <button
                    type="button"
                    onClick={handleEquipSelected}
                    disabled={wallet?.equippedSpriteId === selectedActor.sprite.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-65"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {wallet?.equippedSpriteId === selectedActor.sprite.id
                        ? 'Active Avatar'
                        : 'Equip Avatar'}
                    </span>
                  </button>
                ) : (
                  <a
                    href={`/prizes?series=${selectedActor.sprite.series}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hunt in {getSeriesMeta(selectedActor.sprite.series).shortName} Capsule</span>
                  </a>
                )}
                <a
                  href={clubUrl}
                  target={clubUrl.startsWith('http') ? '_blank' : '_self'}
                  rel={clubUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                >
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>100-Sprite Club</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
