import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  Check,
  Coins,
  CreditCard,
  Dices,
  Gift,
  Globe2,
  Heart,
  Lock,
  Search,
  Share2,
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
  getSpritesBySeries,
  type ArcadeSprite,
  type SpriteRarity,
  type SpriteSeriesId,
} from '../lib/sprites';
import {
  CAPSULE_COST,
  DAILY_BONUS_AMOUNT,
  DUPLICATE_REFUND,
  LOTTO_COST,
  WALLET_EVENT,
  awardVibeTokens,
  canClaimDailyBonus,
  canClaimFreeStarter,
  claimDailyBonus,
  equipSprite,
  grantSurpriseSprite,
  readWallet,
  spendVibeTokens,
  spinCapsule,
  type VibeWallet,
} from '../lib/vibeTokens';
import SpriteAvatar from './SpriteAvatar';
import WeeklyDropBanner from './WeeklyDropBanner';

interface EarnGame {
  id: string;
  title: string;
}

interface Props {
  earnGames: EarnGame[];
}

type AttractionMode = 'holo' | 'lotto';
type StagePhase = 'idle' | 'pay' | 'dispense' | 'fall' | 'ready' | 'crack' | 'reveal' | 'wheel-spin' | 'token-reveal';

const ROW_LABELS = ['A', 'B', 'C', 'D'] as const;
const COLS = 4;
const ROWS = 4;

const MYSTERY_COLORS: ReadonlyArray<{ top: string; stripe: string; shape: 'capsule' | 'box' | 'pod' }> = [
  { top: '#f43f97', stripe: '#fde047', shape: 'capsule' },
  { top: '#06b6d4', stripe: '#67e8f9', shape: 'box' },
  { top: '#f59e0b', stripe: '#fb7185', shape: 'capsule' },
  { top: '#a855f7', stripe: '#38bdf8', shape: 'pod' },
  { top: '#10b981', stripe: '#fde047', shape: 'box' },
  { top: '#ec4899', stripe: '#34d399', shape: 'capsule' },
  { top: '#3b82f6', stripe: '#f472b6', shape: 'pod' },
  { top: '#eab308', stripe: '#c084fc', shape: 'box' },
];

const RARITY_BEAM: Record<SpriteRarity, { main: string; glow: string }> = {
  common: { main: '#34d399', glow: 'rgba(52, 211, 153, 0.55)' },
  rare: { main: '#38bdf8', glow: 'rgba(56, 189, 248, 0.65)' },
  epic: { main: '#c084fc', glow: 'rgba(192, 132, 252, 0.72)' },
  legendary: { main: '#fbbf24', glow: 'rgba(251, 191, 36, 0.8)' },
  mythic: { main: '#f43f97', glow: 'rgba(244, 63, 151, 0.85)' },
};

interface WheelWedge {
  label: string;
  short: string;
  color: string;
  kind: 'sprite' | 'gold-sprite' | 'tokens';
  tokens?: number;
}

const WHEEL_WEDGES: readonly WheelWedge[] = [
  { label: 'Mystery Sprite Ball!', short: 'SPRITE ?', color: '#06b6d4', kind: 'sprite' },
  { label: '+50 Vibe Tokens!', short: '+50 TOKENS', color: '#10b981', kind: 'tokens', tokens: 50 },
  { label: 'Gold Rare+ Sprite!', short: 'RARE+ ★', color: '#f59e0b', kind: 'gold-sprite' },
  { label: '+30 Bonus Tokens!', short: '+30 TOKENS', color: '#8b5cf6', kind: 'tokens', tokens: 30 },
  { label: 'Mystery Sprite Ball!', short: 'SPRITE ?', color: '#ec4899', kind: 'sprite' },
  { label: '+100 MEGA JACKPOT!', short: '+100 ★', color: '#f43f5e', kind: 'tokens', tokens: 100 },
  { label: 'Mystery Sprite Ball!', short: 'SPRITE ?', color: '#0ea5e9', kind: 'sprite' },
  { label: '+30 Bonus Tokens!', short: '+30 TOKENS', color: '#14b8a6', kind: 'tokens', tokens: 30 },
  { label: '+50 Vibe Tokens!', short: '+50 TOKENS', color: '#22c55e', kind: 'tokens', tokens: 50 },
  { label: 'Mystery Sprite Ball!', short: 'SPRITE ?', color: '#d946ef', kind: 'sprite' },
  { label: 'Lucky +25 Free Re-Spin!', short: '+25 FREE', color: '#6366f1', kind: 'tokens', tokens: 25 },
  { label: 'Mystery Sprite Ball!', short: 'SPRITE ?', color: '#fb7185', kind: 'sprite' },
];

const BONUS_SPIN_KEY = 'vibearcade_bonus_tokens_claimed_v1';
const PAGE_SIZE = 48;

function formatNum(n: number): string {
  return `#${String(n).padStart(4, '0')}`;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  ribbon: boolean;
}

interface LottoBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  label: string;
}

interface AnimState {
  phase: StagePhase;
  phaseTime: number;
  targetRow: number;
  targetCol: number;
  rouletteIdx: number;
  rouletteTick: number;
  podColorIdx: number;
  emptySlot: number;
  rarity: SpriteRarity;
  // Lotto Wheel & Tumbler physics
  wheelAngle: number;
  wheelStartAngle: number;
  wheelTargetAngle: number;
  wheelDuration: number;
  lastPegIndex: number;
  flapperKick: number;
  winningWedgeIdx: number;
  winningBallLift: number;
  balls: LottoBall[];
  particles: BurstParticle[];
}

export default function VibePrizeMachine({ earnGames }: Props) {
  const [hydrated, setHydrated] = useState(false);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [mode, setMode] = useState<AttractionMode>('holo');
  const [mysteryPool, setMysteryPool] = useState<SpriteSeriesId | 'all'>('all');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [phase, setPhase] = useState<StagePhase>('idle');
  const [pendingReveal, setPendingReveal] = useState<{
    sprite: ArcadeSprite;
    isNew: boolean;
    refund: number;
    fromLotto?: boolean;
  } | null>(null);
  const [tokenWinReveal, setTokenWinReveal] = useState<{
    amount: number;
    label: string;
  } | null>(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [bonusReady, setBonusReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    'Tap your Vibe Card on Holo-Glass for a guaranteed living sprite, or try the 25-Token Lotto Tumbler & Prize Wheel!'
  );
  const [copiedShare, setCopiedShare] = useState(false);

  // Vault explorer + selected character lore sheet
  const [vaultSeries, setVaultSeries] = useState<SpriteSeriesId | 'all'>('all');
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultRarity, setVaultRarity] = useState<SpriteRarity | 'all'>('all');
  const [vaultOwnership, setVaultOwnership] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [vaultPage, setVaultPage] = useState(1);
  const [inspectedSprite, setInspectedSprite] = useState<ArcadeSprite | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);
  const modeRef = useRef<AttractionMode>(mode);
  const selectedSlotRef = useRef<number | null>(selectedSlotIdx);
  const mutedRef = useRef<boolean>(muted);

  const animRef = useRef<AnimState>({
    phase: 'idle',
    phaseTime: 0,
    targetRow: 1,
    targetCol: 2,
    rouletteIdx: 0,
    rouletteTick: 0,
    podColorIdx: 0,
    emptySlot: -1,
    rarity: 'rare',
    wheelAngle: 0,
    wheelStartAngle: 0,
    wheelTargetAngle: 0,
    wheelDuration: 4.1,
    lastPegIndex: 0,
    flapperKick: 0,
    winningWedgeIdx: 0,
    winningBallLift: 0,
    balls: Array.from({ length: 22 }, (_, i) => ({
      x: ((i % 5) - 2) * 18,
      y: 20 + Math.floor(i / 5) * 14,
      vx: ((i % 3) - 1) * 55,
      vy: -30 - (i % 4) * 20,
      r: 12.5,
      color: ['#22d3ee', '#f43f97', '#fde047', '#34d399', '#a855f7', '#fb923c'][i % 6],
      label: ['?', '★', '50', '?', '100', '30'][i % 6],
    })),
    particles: [],
  });

  const hitboxesRef = useRef<{
    slots: Array<{ idx: number; x: number; y: number; w: number; h: number }>;
    payArea: { x: number; y: number; w: number; h: number };
    centerArea: { cx: number; cy: number; r: number };
  }>({
    slots: [],
    payArea: { x: 0, y: 0, w: 0, h: 0 },
    centerArea: { cx: 460, cy: 280, r: 190 },
  });

  modeRef.current = mode;
  selectedSlotRef.current = selectedSlotIdx;
  mutedRef.current = muted;

  function clearTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  useEffect(() => {
    setHydrated(true);
    const w = readWallet();
    setWallet(w);
    setDailyReady(canClaimDailyBonus(w));
    try {
      setBonusReady(!localStorage.getItem(BONUS_SPIN_KEY));
      const params = new URLSearchParams(window.location.search);
      const qSeries = params.get('series') as SpriteSeriesId | null;
      if (qSeries && SPRITE_SERIES.some((s) => s.id === qSeries)) {
        setMysteryPool(qSeries);
        setVaultSeries(qSeries);
      }
      if (params.get('mode') === 'lotto') {
        setMode('lotto');
      }
    } catch {}

    const sync = () => {
      const next = readWallet();
      setWallet(next);
      setDailyReady(canClaimDailyBonus(next));
    };
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      clearTimers();
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  // Layered Web Audio Foley Synthesizer
  function getAudio(): AudioContext | null {
    if (mutedRef.current || typeof window === 'undefined') return null;
    try {
      if (!audioCtxRef.current) {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        audioCtxRef.current = new Ctor();
      }
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume().catch(() => {});
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }

  function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.06, delay = 0, slideTo?: number) {
    const ctx = getAudio();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    } catch {}
  }

  function playNfcChime() {
    tone(880, 0.08, 'sine', 0.06, 0);
    tone(1318.5, 0.14, 'sine', 0.07, 0.09);
    tone(1760, 0.16, 'triangle', 0.05, 0.2);
  }

  function playDigitalRoulette() {
    for (let i = 0; i < 9; i++) {
      tone(420 + i * 65, 0.06, 'triangle', 0.045, i * 0.11);
    }
    tone(1174, 0.22, 'sine', 0.07, 1.05);
  }

  function playPegClick() {
    tone(920 + Math.random() * 140, 0.03, 'triangle', 0.05, 0, 420);
  }

  function playChuteThud() {
    tone(160, 0.14, 'triangle', 0.1, 0, 52);
    tone(660, 0.12, 'sine', 0.06, 0.18);
    tone(990, 0.16, 'sine', 0.06, 0.28);
  }

  function playCrackAndFanfare(rarity: SpriteRarity) {
    tone(280, 0.55, 'triangle', 0.055, 0, 740);
    tone(420, 0.45, 'sine', 0.05, 0.35, 1180);
    const notes =
      rarity === 'mythic' || rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => tone(f, 0.28, 'triangle', 0.075, 0.96 + idx * 0.075));
  }

  function playTokenJackpot() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) =>
      tone(f, 0.2, 'triangle', 0.075, idx * 0.08)
    );
  }

  function spawnCanvasBurst(cx: number, cy: number, mainColor: string, count = 75) {
    const palette = ['#fde047', '#34d399', '#22d3ee', '#f472b6', '#c084fc', '#ffffff', mainColor];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 95 + Math.random() * 290;
      animRef.current.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        color: palette[i % palette.length],
        size: 4 + Math.random() * 6,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.75,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        ribbon: i % 3 !== 0,
      });
    }
  }

  const isFreeStarter = hydrated && canClaimFreeStarter(wallet);
  const canAffordHolo = Boolean(wallet && (isFreeStarter || wallet.tokens >= CAPSULE_COST));
  const canAffordLotto = Boolean(wallet && wallet.tokens >= LOTTO_COST);

  // =========================================================================
  // ATTRACTION 1: HOLO-GLASS MYSTERY VENDING (50 Tokens — Guaranteed Sprite!)
  // =========================================================================
  function startHoloVend(forcedSlotIdx?: number) {
    if (phase !== 'idle' && phase !== 'reveal' && phase !== 'token-reveal') return;
    if (!canAffordHolo) {
      setStatusMsg('Need 50 Vibe Tokens — win free tokens in the Arcade Originals or try the 25-Token Lotto Wheel!');
      return;
    }

    const freeStarterNow = canClaimFreeStarter(readWallet());
    const result = spinCapsule(mysteryPool, { freeStarter: freeStarterNow });
    if (!result.ok || !result.sprite) return;

    clearTimers();
    const chosenIdx =
      typeof forcedSlotIdx === 'number'
        ? forcedSlotIdx
        : selectedSlotRef.current !== null
          ? selectedSlotRef.current
          : Math.floor(Math.random() * (ROWS * COLS));

    const targetRow = Math.floor(chosenIdx / COLS);
    const targetCol = chosenIdx % COLS;
    const slotCode = `${ROW_LABELS[targetRow]}${targetCol + 1}`;

    setSelectedSlotIdx(chosenIdx);
    setWallet(result.wallet);
    setTokenWinReveal(null);
    setPendingReveal({
      sprite: result.sprite,
      isNew: Boolean(result.isNew),
      refund: result.refund || 0,
      fromLotto: false,
    });

    const anim = animRef.current;
    anim.phase = 'pay';
    anim.phaseTime = 0;
    anim.targetRow = targetRow;
    anim.targetCol = targetCol;
    anim.podColorIdx = chosenIdx % MYSTERY_COLORS.length;
    anim.emptySlot = -1;
    anim.rarity = result.sprite.rarity;
    anim.rouletteIdx = 0;
    anim.rouletteTick = 0;
    setPhase('pay');
    playNfcChime();
    setStatusMsg(
      freeStarterNow
        ? `Free Welcome Tap accepted! Scanning Holo-Glass mystery slot ${slotCode}...`
        : `Holographic Vibe Card tapped! Rolling digital mystery showcase...`
    );

    const t1 = window.setTimeout(() => {
      anim.phase = 'dispense';
      anim.phaseTime = 0;
      setPhase('dispense');
      playDigitalRoulette();
      setStatusMsg(`Holo-Glass scanning & locking onto mystery cube ${slotCode}...`);
    }, 800);

    const t2 = window.setTimeout(() => {
      anim.phase = 'fall';
      anim.phaseTime = 0;
      anim.emptySlot = chosenIdx;
      setPhase('fall');
      setStatusMsg(`Plasma tractor beam beaming your mystery cube into the delivery bay...`);
    }, 2180);

    const t3 = window.setTimeout(() => {
      anim.phase = 'ready';
      anim.phaseTime = 0;
      playChuteThud();
      setPhase('ready');
      setStatusMsg('MYSTERY CUBE DELIVERED! Tap the glowing pickup bay to crack it open!');
    }, 3180);

    timersRef.current = [t1, t2, t3];
  }

  function handleOpenHoloPickup() {
    if (phase !== 'ready' || !pendingReveal) return;
    clearTimers();
    const anim = animRef.current;
    anim.phase = 'crack';
    anim.phaseTime = 0;
    setPhase('crack');
    playCrackAndFanfare(pendingReveal.sprite.rarity);
    setStatusMsg('Mystery cube charging with light rays... who is inside?!');

    const t = window.setTimeout(() => {
      anim.phase = 'reveal';
      anim.phaseTime = 0;
      const canvas = canvasRef.current;
      const cw = canvas ? canvas.clientWidth || 920 : 920;
      const ch = canvas ? canvas.clientHeight || 560 : 560;
      spawnCanvasBurst(cw * 0.5, ch * 0.48, RARITY_BEAM[pendingReveal.sprite.rarity].main, 90);
      setPhase('reveal');
      setStatusMsg(
        pendingReveal.isNew
          ? `NEW DISCOVERY! Meet ${pendingReveal.sprite.name} (${PERSONALITY_META[pendingReveal.sprite.personality].label})!`
          : `Duplicate ${pendingReveal.sprite.name} — +${pendingReveal.refund} Vibe Tokens refunded!`
      );
    }, 1000);
    timersRef.current = [t];
  }

  // =========================================================================
  // ATTRACTION 2: LOTTO BALL TUMBLER & PRIZE WHEEL (25 Tokens!)
  // =========================================================================
  function startLottoSpin() {
    if (phase !== 'idle' && phase !== 'reveal' && phase !== 'token-reveal') return;
    if (!canAffordLotto) {
      setStatusMsg('Need 25 Vibe Tokens to spin the Lotto Tumbler & Prize Wheel — play free Arcade Originals to reload!');
      return;
    }

    const spent = spendVibeTokens(LOTTO_COST);
    if (!spent.ok) return;

    clearTimers();
    setWallet(spent.wallet);
    setPendingReveal(null);
    setTokenWinReveal(null);

    // Pick a winning wedge cleanly
    const wedgeIdx = Math.floor(Math.random() * WHEEL_WEDGES.length);
    const wedge = WHEEL_WEDGES[wedgeIdx];
    const wedgeArc = (Math.PI * 2) / WHEEL_WEDGES.length;

    // Top pointer sits at -Math.PI/2. Solve wheelAngle so wedgeIdx center lands right under top pointer!
    const currentNorm = ((animRef.current.wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const desiredNorm =
      (((-Math.PI / 2 - (wedgeIdx + 0.5) * wedgeArc) % (Math.PI * 2)) + Math.PI * 2) %
      (Math.PI * 2);
    const delta = ((desiredNorm - currentNorm) + Math.PI * 2) % (Math.PI * 2);
    const extraSpins = (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;
    const jitter = (Math.random() - 0.5) * wedgeArc * 0.52;

    const anim = animRef.current;
    anim.phase = 'wheel-spin';
    anim.phaseTime = 0;
    anim.wheelStartAngle = anim.wheelAngle;
    anim.wheelTargetAngle = anim.wheelAngle + extraSpins + delta + jitter;
    anim.wheelDuration = 4.15;
    anim.winningWedgeIdx = wedgeIdx;
    anim.winningBallLift = 0;
    anim.podColorIdx = wedgeIdx % MYSTERY_COLORS.length;

    // Kick all 22 Lotto Balls into joyful turbo air-jet chaos!
    for (const ball of anim.balls) {
      const a = Math.random() * Math.PI * 2;
      const spd = 220 + Math.random() * 240;
      ball.vx = Math.cos(a) * spd;
      ball.vy = Math.sin(a) * spd - 140;
    }

    setPhase('wheel-spin');
    playNfcChime();
    setStatusMsg('TURBO AIR JETS ENGAGED! Lotto balls tumbling & Prize Wheel spinning...');

    const tFinish = window.setTimeout(() => {
      if (wedge.kind === 'tokens' && wedge.tokens) {
        const nextWallet = awardVibeTokens(wedge.tokens);
        setWallet(nextWallet);
        setTokenWinReveal({ amount: wedge.tokens, label: wedge.label });
        anim.phase = 'token-reveal';
        anim.phaseTime = 0;
        const canvas = canvasRef.current;
        spawnCanvasBurst(
          (canvas?.clientWidth || 920) * 0.5,
          (canvas?.clientHeight || 560) * 0.48,
          wedge.color,
          85
        );
        playTokenJackpot();
        setPhase('token-reveal');
        setStatusMsg(`${wedge.label} Added straight to your Vibe Wallet!`);
      } else {
        // Won a Surprise Sprite Ball or Gold Rare+ Sprite Ball!
        const granted = grantSurpriseSprite(mysteryPool, {
          minRarity: wedge.kind === 'gold-sprite' ? 'rare' : undefined,
        });
        setWallet(granted.wallet);
        setPendingReveal({
          sprite: granted.sprite,
          isNew: granted.isNew,
          refund: granted.refund,
          fromLotto: true,
        });
        anim.rarity = granted.sprite.rarity;
        anim.phase = 'crack';
        anim.phaseTime = 0;
        setPhase('crack');
        playCrackAndFanfare(granted.sprite.rarity);
        setStatusMsg(
          wedge.kind === 'gold-sprite'
            ? 'GOLD RARE+ LOTTO BALL DRAWN!! Cracking open your surprise sprite...'
            : 'MYSTERY SPRITE BALL DRAWN!! Cracking open your surprise sprite...'
        );

        const tReveal = window.setTimeout(() => {
          anim.phase = 'reveal';
          anim.phaseTime = 0;
          const canvas = canvasRef.current;
          spawnCanvasBurst(
            (canvas?.clientWidth || 920) * 0.5,
            (canvas?.clientHeight || 560) * 0.48,
            RARITY_BEAM[granted.sprite.rarity].main,
            95
          );
          setPhase('reveal');
          setStatusMsg(
            granted.isNew
              ? `LOTTO DISCOVERY! ${granted.sprite.name} (${PERSONALITY_META[granted.sprite.personality].label}) joined your Sprite World!`
              : `Lotto Sprite: ${granted.sprite.name} (+${granted.refund} dupe refund)!`
          );
        }, 1000);
        timersRef.current.push(tReveal);
      }
    }, 4250);

    timersRef.current = [tFinish];
  }

  function handleResetForAnother() {
    clearTimers();
    animRef.current.phase = 'idle';
    animRef.current.emptySlot = -1;
    setPendingReveal(null);
    setTokenWinReveal(null);
    setPhase('idle');
    setSelectedSlotIdx(null);
    setStatusMsg(
      modeRef.current === 'holo'
        ? 'Holo-Glass ready! Click any floating mystery cube or tap your Vibe Card.'
        : 'Lotto Tumbler & Prize Wheel ready! Spin for 25 Tokens to win Mystery Sprites or +100 Jackpots!'
    );
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hb = hitboxesRef.current;

    if (modeRef.current === 'lotto') {
      if (phase === 'idle') {
        const d = Math.hypot(x - hb.centerArea.cx, y - hb.centerArea.cy);
        if (d <= hb.centerArea.r) startLottoSpin();
      }
      return;
    }

    if (phase === 'ready') {
      handleOpenHoloPickup();
      return;
    }
    if (phase !== 'idle') return;

    if (
      x >= hb.payArea.x &&
      x <= hb.payArea.x + hb.payArea.w &&
      y >= hb.payArea.y &&
      y <= hb.payArea.y + hb.payArea.h
    ) {
      startHoloVend();
      return;
    }

    for (const s of hb.slots) {
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
        setSelectedSlotIdx(s.idx);
        tone(760 + (s.idx % 4) * 90, 0.06, 'sine', 0.05);
        const r = Math.floor(s.idx / COLS);
        const c = s.idx % COLS;
        setStatusMsg(`Selected Holo-Glass Slot ${ROW_LABELS[r]}${c + 1}! Tap your Vibe Card to vend!`);
        return;
      }
    }
  }

  function handleDailyBonus() {
    const { claimed, wallet: next } = claimDailyBonus();
    setWallet(next);
    setDailyReady(false);
    if (claimed) {
      playNfcChime();
      setStatusMsg(`+${DAILY_BONUS_AMOUNT} daily Vibe Tokens added to your balance!`);
    }
  }

  function handleFreeBonus() {
    if (!bonusReady) return;
    const next = awardVibeTokens(25);
    setWallet(next);
    setBonusReady(false);
    try {
      localStorage.setItem(BONUS_SPIN_KEY, '1');
    } catch {}
    playTokenJackpot();
    setStatusMsg('+25 bonus Vibe Tokens dropped into your wallet!');
  }

  function handleEquip(spriteId: string) {
    const next = equipSprite(spriteId);
    setWallet(next);
    const sp = getSpriteById(spriteId);
    if (sp) setStatusMsg(`Equipped ${sp.name} as your header avatar!`);
  }

  async function handleShareCollection() {
    if (!wallet) return;
    const unlockedCount = Object.keys(wallet.unlocked).length;
    const text = `I've discovered ${unlockedCount.toLocaleString()} / ${ARCADE_SPRITES.length.toLocaleString()} living sprites on VibeArcade.gg!`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {}
  }

  // =========================================================================
  // 60FPS HD CANVAS: HOLO-GLASS VENDING 3600 + LOTTO TUMBLER & PRIZE WHEEL!
  // =========================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let t = 0;

    const bokeh = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 0.137 + 0.05) % 1,
      y: (i * 0.213 + 0.08) % 0.72,
      r: 24 + (i % 4) * 18,
      color: ['#f43f97', '#22d3ee', '#fbbf24', '#a855f7', '#34d399'][i % 5],
      phase: i * 1.1,
    }));

    function drawMysteryPod(
      cx: number,
      cy: number,
      size: number,
      colorIdx: number,
      rot = 0,
      glowing = false,
      crackFrac = 0,
      rarityColor = '#fbbf24'
    ) {
      const pal = MYSTERY_COLORS[colorIdx % MYSTERY_COLORS.length];
      ctx!.save();
      ctx!.translate(cx, cy);
      ctx!.rotate(rot);

      if (glowing || crackFrac > 0) {
        const g = ctx!.createRadialGradient(0, 0, size * 0.15, 0, 0, size * (1.25 + crackFrac * 0.9));
        g.addColorStop(0, crackFrac > 0 ? rarityColor : 'rgba(103, 232, 249, 0.75)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(0, 0, size * (1.25 + crackFrac * 0.9), 0, Math.PI * 2);
        ctx!.fill();
      }

      if (pal.shape === 'capsule') {
        const r = size * 0.5;
        const botG = ctx!.createLinearGradient(-r, 0, r, r);
        botG.addColorStop(0, '#ffffff');
        botG.addColorStop(1, '#cbd5e1');
        ctx!.fillStyle = botG;
        ctx!.beginPath();
        ctx!.arc(0, 0, r, 0, Math.PI);
        ctx!.closePath();
        ctx!.fill();
        const topG = ctx!.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
        topG.addColorStop(0, '#ffffff');
        topG.addColorStop(0.28, pal.top);
        topG.addColorStop(1, '#1e1b4b');
        ctx!.fillStyle = topG;
        ctx!.beginPath();
        ctx!.arc(0, 0, r, Math.PI, 0);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = pal.stripe;
        ctx!.fillRect(-r, -2.5, r * 2, 5);
        ctx!.fillStyle = 'rgba(255,255,255,0.7)';
        ctx!.beginPath();
        ctx!.ellipse(-r * 0.35, -r * 0.42, r * 0.22, r * 0.11, -0.5, 0, Math.PI * 2);
        ctx!.fill();
      } else if (pal.shape === 'box') {
        const s = size * 0.88;
        const grad = ctx!.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
        grad.addColorStop(0, pal.top);
        grad.addColorStop(1, '#1e1b4b');
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.roundRect(-s / 2, -s / 2, s, s, 8);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx!.lineWidth = 1.6;
        ctx!.stroke();
        ctx!.fillStyle = pal.stripe;
        ctx!.fillRect(-4, -s / 2, 8, s);
        ctx!.fillRect(-s / 2, -4, s, 8);
      } else {
        const rw = size * 0.42;
        const rh = size * 0.5;
        const grad = ctx!.createLinearGradient(-rw, 0, rw, 0);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.32, pal.top);
        grad.addColorStop(0.6, '#ffffff');
        grad.addColorStop(0.82, pal.top);
        grad.addColorStop(1, '#0f172a');
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.roundRect(-rw, -rh, rw * 2, rh * 2, rw * 0.8);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
      }

      ctx!.fillStyle = '#0f172a';
      ctx!.beginPath();
      ctx!.arc(0, 1, size * 0.21, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.strokeStyle = '#fde047';
      ctx!.lineWidth = 1.6;
      ctx!.stroke();
      ctx!.fillStyle = '#fef08a';
      ctx!.font = `900 ${Math.max(11, Math.round(size * 0.26))}px "Plus Jakarta Sans", sans-serif`;
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';
      ctx!.fillText('?', 0, 2);

      if (crackFrac > 0.05) {
        ctx!.strokeStyle = '#ffffff';
        ctx!.shadowColor = rarityColor;
        ctx!.shadowBlur = 16;
        ctx!.lineWidth = 2.6 + crackFrac * 2.5;
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + 0.3;
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.lineTo(Math.cos(a) * size * 0.62 * crackFrac, Math.sin(a) * size * 0.62 * crackFrac);
          ctx!.stroke();
        }
        ctx!.shadowBlur = 0;
      }
      ctx!.restore();
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas!.clientWidth || 920;
      const h = canvas!.clientHeight || 560;
      if (canvas!.width !== Math.round(w * dpr) || canvas!.height !== Math.round(h * dpr)) {
        canvas!.width = Math.round(w * dpr);
        canvas!.height = Math.round(h * dpr);
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const activeMode = modeRef.current;
      const anim = animRef.current;
      anim.phaseTime += dt;

      // 1. VIBRANT NEON ARCADE HALL BACKDROP
      const bg = ctx!.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#18113f');
      bg.addColorStop(0.58, '#211857');
      bg.addColorStop(0.78, '#131034');
      bg.addColorStop(1, '#0c0b24');
      ctx!.fillStyle = bg;
      ctx!.fillRect(0, 0, w, h);

      for (const b of bokeh) {
        const bx = b.x * w + Math.sin(t * 0.4 + b.phase) * 14;
        const by = b.y * h + Math.cos(t * 0.35 + b.phase) * 8;
        const rad = ctx!.createRadialGradient(bx, by, 2, bx, by, b.r * 1.6);
        rad.addColorStop(0, b.color + '38');
        rad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = rad;
        ctx!.beginPath();
        ctx!.arc(bx, by, b.r * 1.6, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Flanking glowing neon pillars
      [
        { x: w * 0.07, c: activeMode === 'holo' ? '#c084fc' : '#f43f97' },
        { x: w * 0.93, c: activeMode === 'holo' ? '#22d3ee' : '#fbbf24' },
      ].forEach((tube) => {
        const tg = ctx!.createRadialGradient(tube.x, h * 0.44, 4, tube.x, h * 0.44, 130);
        tg.addColorStop(0, tube.c + '36');
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = tg;
        ctx!.fillRect(tube.x - 130, 0, 260, h);
        ctx!.strokeStyle = tube.c;
        ctx!.lineWidth = 4;
        ctx!.beginPath();
        ctx!.moveTo(tube.x, 38);
        ctx!.lineTo(tube.x, h * 0.68);
        ctx!.stroke();
      });

      // Reflective perspective arcade floor
      const floorY = h * 0.84;
      const floorGrad = ctx!.createLinearGradient(0, floorY, 0, h);
      floorGrad.addColorStop(0, '#231b5b');
      floorGrad.addColorStop(1, '#0b0a20');
      ctx!.fillStyle = floorGrad;
      ctx!.fillRect(0, floorY, w, h - floorY);
      ctx!.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx!.lineWidth = 1;
      for (let i = -8; i <= 8; i++) {
        ctx!.beginPath();
        ctx!.moveTo(w / 2 + i * 48, floorY);
        ctx!.lineTo(w / 2 + i * 165, h);
        ctx!.stroke();
      }

      if (activeMode === 'holo') {
        // ===================================================================
        // FLAGSHIP SINGLE MACHINE: HOLO-GLASS VENDING 3600!
        // ===================================================================
        const cabW = Math.min(560, w - 36);
        const cabH = Math.min(515, h - 26);
        const cabX = (w - cabW) / 2;
        const cabY = (h - cabH) / 2 - 2;

        // Neon magenta-cyan underglow
        const under = ctx!.createRadialGradient(w / 2, cabY + cabH + 4, 20, w / 2, cabY + cabH + 4, cabW * 0.62);
        under.addColorStop(0, 'rgba(34, 211, 238, 0.48)');
        under.addColorStop(0.5, 'rgba(192, 132, 252, 0.25)');
        under.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = under;
        ctx!.beginPath();
        ctx!.ellipse(w / 2, cabY + cabH + 4, cabW * 0.6, 22, 0, 0, Math.PI * 2);
        ctx!.fill();

        // Sleek 3D obsidian-indigo holographic glass body
        ctx!.fillStyle = '#08061a';
        ctx!.beginPath();
        ctx!.roundRect(cabX + 8, cabY + 10, cabW, cabH, 22);
        ctx!.fill();

        const bodyG = ctx!.createLinearGradient(cabX, cabY, cabX + cabW, cabY + cabH);
        bodyG.addColorStop(0, '#3730a3');
        bodyG.addColorStop(0.45, '#1e1b4b');
        bodyG.addColorStop(1, '#0f0c2e');
        ctx!.fillStyle = bodyG;
        ctx!.beginPath();
        ctx!.roundRect(cabX, cabY, cabW, cabH, 20);
        ctx!.fill();

        const rimG = ctx!.createLinearGradient(cabX, cabY, cabX + cabW, cabY + cabH);
        rimG.addColorStop(0, '#f472b6');
        rimG.addColorStop(0.5, '#22d3ee');
        rimG.addColorStop(1, '#34d399');
        ctx!.strokeStyle = rimG;
        ctx!.lineWidth = 3;
        ctx!.stroke();

        // Rainbow Illuminated Marquee Header
        const mqX = cabX + 18;
        const mqY = cabY + 14;
        const mqW = cabW - 36;
        const mqH = 44;
        const mqG = ctx!.createLinearGradient(mqX, mqY, mqX + mqW, mqY);
        mqG.addColorStop(0, '#ec4899');
        mqG.addColorStop(0.35, '#a855f7');
        mqG.addColorStop(0.7, '#22d3ee');
        mqG.addColorStop(1, '#34d399');
        ctx!.fillStyle = mqG;
        ctx!.beginPath();
        ctx!.roundRect(mqX, mqY, mqW, mqH, 11);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx!.lineWidth = 2;
        ctx!.stroke();

        for (let b = 0; b < 14; b++) {
          const bx = mqX + 14 + (b / 13) * (mqW - 28);
          const lit = (Math.floor(t * 7) + b) % 2 === 0;
          ctx!.fillStyle = lit ? '#ffffff' : 'rgba(255,255,255,0.35)';
          ctx!.beginPath();
          ctx!.arc(bx, mqY + 5.5, 2.5, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.fillStyle = '#ffffff';
        ctx!.font = '900 18px "Plus Jakarta Sans", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText('HOLO-GLASS VENDING 3600', mqX + mqW / 2, mqY + mqH / 2 + 2);

        // Full-Glass Animated Touchscreen Display (Left 71%) + NFC Tap Console (Right 29%)
        const glassX = cabX + 18;
        const glassY = mqY + mqH + 12;
        const glassW = Math.round((cabW - 46) * 0.71);
        const glassH = cabH - 178;
        const panelX = glassX + glassW + 12;
        const panelW = cabX + cabW - 18 - panelX;

        const intG = ctx!.createLinearGradient(glassX, glassY, glassX, glassY + glassH);
        intG.addColorStop(0, '#171147');
        intG.addColorStop(1, '#09071e');
        ctx!.fillStyle = intG;
        ctx!.beginPath();
        ctx!.roundRect(glassX, glassY, glassW, glassH, 12);
        ctx!.fill();

        // Ambient holographic scanline wave across the touchscreen
        const scanY = glassY + ((t * 55) % glassH);
        const scanG = ctx!.createLinearGradient(0, scanY - 20, 0, scanY + 20);
        scanG.addColorStop(0, 'rgba(34, 211, 238, 0)');
        scanG.addColorStop(0.5, 'rgba(34, 211, 238, 0.14)');
        scanG.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx!.fillStyle = scanG;
        ctx!.fillRect(glassX + 2, scanY - 20, glassW - 4, 40);

        const cellW = (glassW - 22) / COLS;
        const cellH = (glassH - 18) / ROWS;
        const slots: Array<{ idx: number; x: number; y: number; w: number; h: number }> = [];

        if (anim.phase === 'dispense') {
          anim.rouletteTick += dt * (19 - Math.min(12, anim.phaseTime * 7.5));
          if (anim.phaseTime < 1.08) {
            anim.rouletteIdx = Math.floor(anim.rouletteTick) % (ROWS * COLS);
          } else {
            anim.rouletteIdx = anim.targetRow * COLS + anim.targetCol;
          }
        }

        for (let r = 0; r < ROWS; r++) {
          const shelfTop = glassY + 10 + r * cellH;
          const shelfBottom = shelfTop + cellH - 8;
          for (let c = 0; c < COLS; c++) {
            const idx = r * COLS + c;
            const cx = glassX + 11 + c * cellW + cellW / 2;
            const cy = shelfTop + cellH * 0.44;
            slots.push({ idx, x: glassX + 11 + c * cellW, y: shelfTop, w: cellW, h: cellH });

            const isSelected = selectedSlotRef.current === idx;
            const isRouletteLit = anim.phase === 'dispense' && anim.rouletteIdx === idx;

            ctx!.fillStyle = isRouletteLit
              ? 'rgba(253, 224, 71, 0.36)'
              : isSelected
                ? 'rgba(34, 211, 238, 0.28)'
                : 'rgba(139, 92, 246, 0.16)';
            ctx!.strokeStyle = isRouletteLit
              ? '#fde047'
              : isSelected
                ? '#22d3ee'
                : 'rgba(167, 139, 250, 0.32)';
            ctx!.lineWidth = isRouletteLit || isSelected ? 2.4 : 1.1;
            ctx!.beginPath();
            ctx!.roundRect(glassX + 14 + c * cellW, shelfTop + 2, cellW - 6, cellH - 8, 9);
            ctx!.fill();
            ctx!.stroke();

            ctx!.fillStyle = isSelected || isRouletteLit ? '#fde047' : '#a5b4fc';
            ctx!.font = '800 9.5px "Inter", sans-serif';
            ctx!.textAlign = 'center';
            ctx!.textBaseline = 'middle';
            ctx!.fillText(`${ROW_LABELS[r]}${c + 1}`, cx, shelfBottom + 2);

            if (anim.emptySlot !== idx) {
              const bob = Math.sin(t * 3 + idx * 0.7) * 2.8;
              drawMysteryPod(
                cx,
                cy + bob,
                Math.min(cellW * 0.56, cellH * 0.62) * (isRouletteLit ? 1.14 : 1),
                idx,
                0,
                isSelected || isRouletteLit
              );
            }
          }
        }
        hitboxesRef.current.slots = slots;

        // Plasma Tractor-Beam Drop into Pickup Bay!
        if (anim.phase === 'fall') {
          const frac = Math.min(1, anim.phaseTime / 0.95);
          const startX = glassX + 11 + anim.targetCol * cellW + cellW / 2;
          const startY = glassY + 10 + anim.targetRow * cellH + cellH * 0.44;
          const endX = glassX + glassW / 2;
          const endY = glassY + glassH + 28;
          const px = startX + (endX - startX) * frac;
          const py = startY + (endY - startY) * frac;

          const beam = ctx!.createLinearGradient(px, startY, px, endY);
          beam.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
          beam.addColorStop(0.5, 'rgba(236, 72, 153, 0.42)');
          beam.addColorStop(1, 'rgba(52, 211, 153, 0.14)');
          ctx!.fillStyle = beam;
          ctx!.fillRect(px - 26, startY, 52, endY - startY);
          drawMysteryPod(px, py, 38, anim.podColorIdx, frac * Math.PI * 4, true);
        }

        // Glass specular glare
        ctx!.save();
        ctx!.beginPath();
        ctx!.roundRect(glassX, glassY, glassW, glassH, 12);
        ctx!.clip();
        const glare = ctx!.createLinearGradient(glassX, glassY, glassX + glassW * 0.7, glassY + glassH);
        glare.addColorStop(0, 'rgba(255,255,255,0.16)');
        glare.addColorStop(0.32, 'rgba(255,255,255,0.03)');
        glare.addColorStop(0.6, 'rgba(255,255,255,0.09)');
        glare.addColorStop(0.7, 'rgba(255,255,255,0)');
        ctx!.fillStyle = glare;
        ctx!.fillRect(glassX, glassY, glassW, glassH);
        ctx!.restore();

        // Right NFC Console
        ctx!.fillStyle = '#0d0c28';
        ctx!.beginPath();
        ctx!.roundRect(panelX, glassY, panelW, glassH, 12);
        ctx!.fill();
        ctx!.strokeStyle = 'rgba(165, 180, 252, 0.25)';
        ctx!.lineWidth = 1.5;
        ctx!.stroke();

        const lcdX = panelX + 9;
        const lcdY = glassY + 12;
        const lcdW = panelW - 18;
        const lcdH = 38;
        ctx!.fillStyle = '#041c18';
        ctx!.beginPath();
        ctx!.roundRect(lcdX, lcdY, lcdW, lcdH, 6);
        ctx!.fill();
        ctx!.strokeStyle = '#34d399';
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
        ctx!.fillStyle = '#6ee7b7';
        ctx!.font = '800 10px monospace';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        const lcdLine =
          anim.phase === 'pay'
            ? 'CARD OK!'
            : anim.phase === 'dispense'
              ? 'ROLLING...'
              : anim.phase === 'fall'
                ? 'BEAMING!'
                : anim.phase === 'ready'
                  ? 'TAP BAY!'
                  : 'HOLO READY';
        ctx!.fillText(lcdLine, lcdX + lcdW / 2, lcdY + lcdH / 2);

        const payX = panelX + 9;
        const payY = lcdY + lcdH + 14;
        const payW = panelW - 18;
        const payH = 112;
        hitboxesRef.current.payArea = { x: payX, y: payY, w: payW, h: payH };

        const padPulse = anim.phase === 'idle' ? 0.55 + 0.45 * Math.sin(t * 4.2) : 1;
        const padG = ctx!.createLinearGradient(payX, payY, payX, payY + payH);
        padG.addColorStop(0, '#132a4f');
        padG.addColorStop(1, '#0b1633');
        ctx!.fillStyle = padG;
        ctx!.beginPath();
        ctx!.roundRect(payX, payY, payW, payH, 10);
        ctx!.fill();
        ctx!.strokeStyle = `rgba(34, 211, 238, ${0.4 + padPulse * 0.55})`;
        ctx!.lineWidth = 2.2;
        ctx!.stroke();

        const padCx = payX + payW / 2;
        const padCy = payY + 46;
        for (let a = 1; a <= 3; a++) {
          ctx!.strokeStyle = `rgba(103, 232, 249, ${0.28 + a * 0.22})`;
          ctx!.lineWidth = 2.2;
          ctx!.beginPath();
          ctx!.arc(padCx, padCy + 8, a * 8.5, Math.PI * 1.2, Math.PI * 1.8);
          ctx!.stroke();
        }

        if (anim.phase === 'pay') {
          const pf = Math.min(1, anim.phaseTime / 0.55);
          const tapX = padCx + (1 - Math.sin(pf * Math.PI * 0.5)) * 70;
          const tapY = padCy + (1 - pf) * 18;
          ctx!.save();
          ctx!.translate(tapX, tapY);
          ctx!.rotate(-0.18 + pf * 0.14);
          const cg = ctx!.createLinearGradient(-26, -16, 26, 16);
          cg.addColorStop(0, '#ec4899');
          cg.addColorStop(0.5, '#22d3ee');
          cg.addColorStop(1, '#fde047');
          ctx!.fillStyle = cg;
          ctx!.beginPath();
          ctx!.roundRect(-26, -16, 52, 32, 5);
          ctx!.fill();
          ctx!.strokeStyle = '#ffffff';
          ctx!.lineWidth = 1.5;
          ctx!.stroke();
          ctx!.fillStyle = '#fde047';
          ctx!.fillRect(-18, -5, 10, 8);
          ctx!.restore();

          if (pf > 0.6) {
            ctx!.strokeStyle = '#22d3ee';
            ctx!.lineWidth = 2.5;
            ctx!.beginPath();
            ctx!.arc(padCx, padCy, 12 + (pf - 0.6) * 65, 0, Math.PI * 2);
            ctx!.stroke();
          }
        }

        ctx!.fillStyle = '#67e8f9';
        ctx!.font = '900 9.5px "Inter", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.fillText('TAP VIBE CARD', padCx, payY + payH - 18);

        // Live animated neon equalizer bars below NFC pad
        const eqY = payY + payH + 16;
        const eqH = Math.max(24, glassY + glassH - eqY - 12);
        const bars = 7;
        const barW = (payW - (bars - 1) * 4) / bars;
        for (let i = 0; i < bars; i++) {
          const bh = 8 + Math.abs(Math.sin(t * 4.5 + i * 0.9)) * (eqH - 10);
          ctx!.fillStyle = ['#ec4899', '#a855f7', '#22d3ee', '#34d399', '#fde047'][i % 5];
          ctx!.beginPath();
          ctx!.roundRect(payX + i * (barW + 4), eqY + eqH - bh, barW, bh, 3);
          ctx!.fill();
        }

        // Bottom Glowing Delivery Bay
        const chuteX = cabX + 24;
        const chuteY = glassY + glassH + 14;
        const chuteW = cabW - 48;
        const chuteH = cabY + cabH - 18 - chuteY;
        ctx!.fillStyle = '#060417';
        ctx!.beginPath();
        ctx!.roundRect(chuteX, chuteY, chuteW, chuteH, 12);
        ctx!.fill();

        if (anim.phase === 'ready') {
          const rg = ctx!.createRadialGradient(
            chuteX + chuteW / 2,
            chuteY + chuteH / 2,
            8,
            chuteX + chuteW / 2,
            chuteY + chuteH / 2,
            chuteW * 0.45
          );
          rg.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
          rg.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx!.fillStyle = rg;
          ctx!.fillRect(chuteX, chuteY, chuteW, chuteH);
          drawMysteryPod(
            chuteX + chuteW / 2,
            chuteY + chuteH / 2 + 2,
            44,
            anim.podColorIdx,
            Math.sin(t * 7) * 0.14,
            true
          );
        }

        ctx!.strokeStyle =
          anim.phase === 'ready'
            ? `rgba(103, 232, 249, ${0.65 + 0.35 * Math.sin(t * 9)})`
            : 'rgba(165, 180, 252, 0.28)';
        ctx!.lineWidth = anim.phase === 'ready' ? 3 : 2;
        ctx!.beginPath();
        ctx!.roundRect(chuteX + 4, chuteY + 4, chuteW - 8, chuteH - 8, 9);
        ctx!.stroke();
        ctx!.fillStyle = anim.phase === 'ready' ? '#fef08a' : 'rgba(199, 210, 254, 0.62)';
        ctx!.font = anim.phase === 'ready' ? '900 15px "Plus Jakarta Sans", sans-serif' : '800 12px "Plus Jakarta Sans", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText(
          anim.phase === 'ready' ? '>> TAP DELIVERY BAY TO UNBOX! <<' : 'H O L O   D E L I V E R Y   B A Y',
          chuteX + chuteW / 2,
          chuteY + chuteH / 2
        );
      } else {
        // ===================================================================
        // ATTRACTION 2: NEON LOTTO BALL TUMBLER & 12-WEDGE PRIZE WHEEL!!
        // ===================================================================
        const cx = w / 2;
        const cy = h * 0.5;
        const outerR = Math.min(w * 0.42, h * 0.43, 224);
        const domeR = outerR * 0.49;
        hitboxesRef.current.centerArea = { cx, cy, r: outerR };

        // Animate wheel easing & peg clicks during 'wheel-spin'
        if (anim.phase === 'wheel-spin') {
          const frac = Math.min(1, anim.phaseTime / anim.wheelDuration);
          // Smooth quartic ease-out for dramatic slowdown suspense!
          const eased = 1 - Math.pow(1 - frac, 4);
          anim.wheelAngle =
            anim.wheelStartAngle + (anim.wheelTargetAngle - anim.wheelStartAngle) * eased;
          const wedgeArc = (Math.PI * 2) / WHEEL_WEDGES.length;
          const pegIdx = Math.floor(anim.wheelAngle / wedgeArc);
          if (pegIdx !== anim.lastPegIndex) {
            anim.lastPegIndex = pegIdx;
            anim.flapperKick = 1.0;
            playPegClick();
          }
          if (frac > 0.72) {
            anim.winningBallLift = Math.min(1, (frac - 0.72) / 0.26);
          }
        }
        anim.flapperKick = Math.max(0, anim.flapperKick - dt * 8);

        // Glowing aura behind the Prize Wheel
        const wheelGlow = ctx!.createRadialGradient(cx, cy, outerR * 0.4, cx, cy, outerR * 1.25);
        wheelGlow.addColorStop(0, 'rgba(244, 63, 151, 0.36)');
        wheelGlow.addColorStop(0.6, 'rgba(34, 211, 238, 0.2)');
        wheelGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = wheelGlow;
        ctx!.beginPath();
        ctx!.arc(cx, cy, outerR * 1.25, 0, Math.PI * 2);
        ctx!.fill();

        // Pedestal Stand supporting the Lotto Wheel
        ctx!.fillStyle = '#1e1b4b';
        ctx!.strokeStyle = '#6366f1';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.moveTo(cx - 56, cy + outerR - 14);
        ctx!.lineTo(cx + 56, cy + outerR - 14);
        ctx!.lineTo(cx + 82, cy + outerR + 36);
        ctx!.lineTo(cx - 82, cy + outerR + 36);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();

        // Outer Illuminated Ring with Chasing Carnival Bulbs
        ctx!.fillStyle = '#141038';
        ctx!.beginPath();
        ctx!.arc(cx, cy, outerR + 14, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = '#fde047';
        ctx!.lineWidth = 3.5;
        ctx!.stroke();

        const rimBulbs = 24;
        for (let b = 0; b < rimBulbs; b++) {
          const ang = (Math.PI * 2 * b) / rimBulbs;
          const bx = cx + Math.cos(ang) * (outerR + 7);
          const by = cy + Math.sin(ang) * (outerR + 7);
          const lit = (Math.floor(t * (anim.phase === 'wheel-spin' ? 14 : 5)) + b) % 2 === 0;
          ctx!.fillStyle = lit ? '#fef08a' : '#f43f97';
          ctx!.beginPath();
          ctx!.arc(bx, by, lit ? 3.8 : 2.6, 0, Math.PI * 2);
          ctx!.fill();
        }

        // 12-Wedge Rotating Neon Prize Wheel
        const wedgeArc = (Math.PI * 2) / WHEEL_WEDGES.length;
        ctx!.save();
        ctx!.translate(cx, cy);
        ctx!.rotate(anim.wheelAngle);
        for (let i = 0; i < WHEEL_WEDGES.length; i++) {
          const wdg = WHEEL_WEDGES[i];
          const a0 = i * wedgeArc;
          const a1 = a0 + wedgeArc;
          ctx!.fillStyle = wdg.color;
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.arc(0, 0, outerR, a0, a1);
          ctx!.closePath();
          ctx!.fill();
          ctx!.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx!.lineWidth = 2;
          ctx!.stroke();

          // Crisp radial prize label
          ctx!.save();
          ctx!.rotate(a0 + wedgeArc / 2);
          ctx!.fillStyle = '#0f0c29';
          ctx!.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
          ctx!.textAlign = 'right';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(wdg.short, outerR - 14, 0);
          ctx!.restore();

          // Golden metallic peg at every divider
          ctx!.fillStyle = '#fef08a';
          ctx!.beginPath();
          ctx!.arc(Math.cos(a0) * (outerR - 5), Math.sin(a0) * (outerR - 5), 4, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.restore();

        // CENTER CRYSTAL GLASS LOTTO BALL TUMBLER DOME (60fps Physics!)
        const domeBg = ctx!.createRadialGradient(cx - 18, cy - 22, 8, cx, cy, domeR);
        domeBg.addColorStop(0, '#272066');
        domeBg.addColorStop(1, '#09071e');
        ctx!.fillStyle = domeBg;
        ctx!.beginPath();
        ctx!.arc(cx, cy, domeR, 0, Math.PI * 2);
        ctx!.fill();

        // Swirling air jet streaks inside dome during spin
        const spinning = anim.phase === 'wheel-spin';
        if (spinning) {
          for (let j = 0; j < 4; j++) {
            const jetX = cx + Math.sin(t * 9 + j * 1.7) * (domeR * 0.45);
            const jetG = ctx!.createLinearGradient(jetX, cy + domeR, jetX, cy - domeR * 0.6);
            jetG.addColorStop(0, 'rgba(103, 232, 249, 0.48)');
            jetG.addColorStop(1, 'rgba(103, 232, 249, 0)');
            ctx!.strokeStyle = jetG;
            ctx!.lineWidth = 3;
            ctx!.beginPath();
            ctx!.moveTo(jetX, cy + domeR - 8);
            ctx!.lineTo(jetX + Math.sin(t * 14 + j) * 18, cy - domeR * 0.5);
            ctx!.stroke();
          }
        }

        // Update & draw 22 colorful glossy Lotto Balls bouncing inside the glass sphere!
        ctx!.save();
        ctx!.beginPath();
        ctx!.arc(cx, cy, domeR - 3, 0, Math.PI * 2);
        ctx!.clip();

        for (const ball of anim.balls) {
          ball.vy += (spinning ? 260 : 340) * dt;
          if (spinning && ball.y > domeR * 0.18 && Math.abs(ball.x) < domeR * 0.62) {
            // Turbo bottom air blower blasts balls skyward!
            ball.vy -= 1420 * dt;
            ball.vx += (Math.random() - 0.5) * 920 * dt;
          } else if (!spinning && ball.y > domeR * 0.25 && Math.abs(ball.x) < domeR * 0.48) {
            // Gentle continuous arcade blower keeps the 22 lotto balls playfully floating & swirling!
            ball.vy -= 620 * dt;
            ball.vx += (Math.random() - 0.5) * 320 * dt;
          }
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          ball.vx *= spinning ? 0.992 : 0.985;
          ball.vy *= spinning ? 0.992 : 0.985;

          const dist = Math.hypot(ball.x, ball.y) || 0.1;
          const maxDist = domeR - ball.r - 4;
          if (dist > maxDist) {
            const nx = ball.x / dist;
            const ny = ball.y / dist;
            ball.x = nx * maxDist;
            ball.y = ny * maxDist;
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot > 0) {
              ball.vx -= 1.65 * dot * nx;
              ball.vy -= 1.65 * dot * ny;
            }
          }
        }

        // Ball-to-ball separation so all 22 glossy Lotto Balls visibly fill & bounce around the dome!
        for (let i = 0; i < anim.balls.length; i++) {
          for (let j = i + 1; j < anim.balls.length; j++) {
            const a = anim.balls[i];
            const b = anim.balls[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.1;
            const minD = a.r + b.r;
            if (d < minD) {
              const push = (minD - d) * 0.52;
              const nx = dx / d;
              const ny = dy / d;
              a.x -= nx * push;
              a.y -= ny * push;
              b.x += nx * push;
              b.y += ny * push;
            }
          }
        }

        for (const ball of anim.balls) {
          // Glossy 3D shaded Lotto Ball
          const bx = cx + ball.x;
          const by = cy + ball.y;
          const bgBall = ctx!.createRadialGradient(bx - 4, by - 4, 2, bx, by, ball.r);
          bgBall.addColorStop(0, '#ffffff');
          bgBall.addColorStop(0.32, ball.color);
          bgBall.addColorStop(1, '#1e1b4b');
          ctx!.fillStyle = bgBall;
          ctx!.beginPath();
          ctx!.arc(bx, by, ball.r, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.fillStyle = 'rgba(255,255,255,0.92)';
          ctx!.beginPath();
          ctx!.arc(bx, by, ball.r * 0.52, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.fillStyle = '#0f172a';
          ctx!.font = '900 8px "Inter", sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(ball.label, bx, by + 0.5);
        }

        // Winning Lotto Ball rising smoothly toward top glass extractor!
        if (spinning && anim.winningBallLift > 0.02) {
          const wdg = WHEEL_WEDGES[anim.winningWedgeIdx];
          const wy = cy + (1 - anim.winningBallLift) * (domeR * 0.4) - anim.winningBallLift * (domeR * 0.52);
          const wg = ctx!.createRadialGradient(cx - 5, wy - 5, 2, cx, wy, 22);
          wg.addColorStop(0, '#ffffff');
          wg.addColorStop(0.35, wdg.color);
          wg.addColorStop(1, '#0f0c29');
          ctx!.fillStyle = wg;
          ctx!.beginPath();
          ctx!.arc(cx, wy, 19 + anim.winningBallLift * 5, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.strokeStyle = '#fde047';
          ctx!.lineWidth = 3;
          ctx!.stroke();
        }
        ctx!.restore();

        // Crystal Dome Specular Glass Reflection & Chrome Rim
        const domeGlare = ctx!.createLinearGradient(cx - domeR, cy - domeR, cx + domeR * 0.4, cy + domeR * 0.4);
        domeGlare.addColorStop(0, 'rgba(255,255,255,0.34)');
        domeGlare.addColorStop(0.38, 'rgba(255,255,255,0.04)');
        domeGlare.addColorStop(1, 'rgba(255,255,255,0)');
        ctx!.fillStyle = domeGlare;
        ctx!.beginPath();
        ctx!.arc(cx, cy, domeR, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = '#67e8f9';
        ctx!.lineWidth = 4;
        ctx!.beginPath();
        ctx!.arc(cx, cy, domeR, 0, Math.PI * 2);
        ctx!.stroke();

        // Top Golden Flapper Pointer (flexes physically on every peg click!)
        ctx!.save();
        ctx!.translate(cx, cy - outerR - 14);
        ctx!.rotate(-anim.flapperKick * 0.36);
        ctx!.fillStyle = '#fde047';
        ctx!.strokeStyle = '#78350f';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.moveTo(-14, -4);
        ctx!.lineTo(14, -4);
        ctx!.lineTo(0, 32);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();
        ctx!.restore();
      }

      // 3. DRAMATIC CENTER-STAGE CRACK-OPEN CLIMAX (Shared by both Holo-Glass & Lotto Sprite Ball!)
      if (anim.phase === 'crack') {
        const cf = Math.min(1, anim.phaseTime / 0.98);
        const beamPalette = RARITY_BEAM[anim.rarity];
        ctx!.fillStyle = `rgba(6, 5, 22, ${0.42 + cf * 0.45})`;
        ctx!.fillRect(0, 0, w, h);

        ctx!.save();
        ctx!.translate(w / 2, h / 2);
        ctx!.rotate(t * (1.8 + cf * 4.2));
        for (let i = 0; i < 12; i++) {
          ctx!.rotate((Math.PI * 2) / 12);
          const rg = ctx!.createLinearGradient(0, 0, 0, -Math.max(w, h) * 0.65);
          rg.addColorStop(0, beamPalette.glow);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx!.fillStyle = rg;
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.lineTo(-22 - cf * 18, -Math.max(w, h) * 0.65);
          ctx!.lineTo(22 + cf * 18, -Math.max(w, h) * 0.65);
          ctx!.closePath();
          ctx!.fill();
        }
        ctx!.restore();

        const shakeX = Math.sin(t * (32 + cf * 45)) * (4 + cf * 11);
        const shakeY = Math.cos(t * (28 + cf * 40)) * (3 + cf * 7);
        drawMysteryPod(
          w / 2 + shakeX,
          h / 2 + shakeY,
          112 * (1 + cf * 0.35),
          anim.podColorIdx,
          Math.sin(t * 25) * 0.14 * (0.4 + cf),
          true,
          cf,
          beamPalette.main
        );
        if (cf > 0.88) {
          ctx!.fillStyle = `rgba(255, 255, 255, ${(cf - 0.88) / 0.12})`;
          ctx!.fillRect(0, 0, w, h);
        }
      }

      // 4. CONFETTI & STARBURST PARTICLES
      for (let i = anim.particles.length - 1; i >= 0; i--) {
        const p = anim.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          anim.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.rot += p.vrot * dt;
        ctx!.save();
        ctx!.globalAlpha = 1 - p.life / p.maxLife;
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.rot);
        ctx!.fillStyle = p.color;
        if (p.ribbon) ctx!.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        else {
          ctx!.beginPath();
          ctx!.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    }

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Vault explorer filtering
  const unlockedCount = hydrated && wallet ? Object.keys(wallet.unlocked).length : 0;
  const equippedSprite = hydrated ? getSpriteById(wallet?.equippedSpriteId) : null;

  const filteredVault = useMemo(() => {
    const base = vaultSeries === 'all' ? ARCADE_SPRITES : getSpritesBySeries(vaultSeries);
    const term = vaultSearch.trim().toLowerCase();
    return base.filter((sprite) => {
      if (vaultRarity !== 'all' && sprite.rarity !== vaultRarity) return false;
      const owned = Boolean(hydrated && wallet?.unlocked[sprite.id]);
      if (vaultOwnership === 'unlocked' && !owned) return false;
      if (vaultOwnership === 'locked' && owned) return false;
      if (!term) return true;
      return (
        sprite.name.toLowerCase().includes(term) ||
        sprite.favoriteItem.toLowerCase().includes(term) ||
        sprite.personality.toLowerCase().includes(term) ||
        sprite.tagline.toLowerCase().includes(term) ||
        String(sprite.number).includes(term)
      );
    });
  }, [vaultSeries, vaultSearch, vaultRarity, vaultOwnership, wallet, hydrated]);

  const totalPages = Math.max(1, Math.ceil(filteredVault.length / PAGE_SIZE));
  const safePage = Math.min(vaultPage, totalPages);
  const pageSprites = useMemo(
    () => filteredVault.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredVault, safePage]
  );

  const isBusy =
    phase === 'pay' ||
    phase === 'dispense' ||
    phase === 'fall' ||
    phase === 'crack' ||
    phase === 'wheel-spin';

  return (
    <div className="space-y-8">
      {/* ================================================================= */}
      {/* 1. CENTER-STAGE HOLO-GLASS VENDING + LOTTO TUMBLER & PRIZE WHEEL  */}
      {/* ================================================================= */}
      <section
        aria-label="Holo-Glass Vending Machine and Lotto Prize Wheel"
        className="cabinet-frame relative overflow-hidden rounded-3xl"
      >
        {/* Top Dual Attraction Switcher & Wallet Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-300/20 bg-[#191642]/95 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy || phase === 'ready'}
              onClick={() => {
                setMode('holo');
                if (phase === 'reveal' || phase === 'token-reveal') handleResetForAnother();
              }}
              className={`btn-arcade rounded-xl px-4 py-2 text-xs disabled:opacity-60 ${
                mode === 'holo' ? 'btn-arcade-cyan' : 'btn-arcade-indigo'
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Holo-Glass Vending</span>
              <span className="hidden text-[10px] font-semibold opacity-80 sm:inline">
                &middot; 50T Guaranteed Sprite
              </span>
            </button>

            <button
              type="button"
              disabled={isBusy || phase === 'ready'}
              onClick={() => {
                setMode('lotto');
                if (phase === 'reveal' || phase === 'token-reveal') handleResetForAnother();
              }}
              className={`btn-arcade rounded-xl px-4 py-2 text-xs disabled:opacity-60 ${
                mode === 'lotto' ? 'btn-arcade-pink' : 'btn-arcade-indigo'
              }`}
            >
              <Dices className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lotto Tumbler &amp; Wheel</span>
              <span className="hidden text-[10px] font-semibold opacity-80 sm:inline">
                &middot; 25T Fun Randomizer
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/50 bg-amber-400/15 px-3 py-1.5 text-xs font-extrabold tabular-nums text-amber-200">
              <Coins className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>{wallet ? wallet.tokens.toLocaleString() : '60'} Tokens</span>
            </span>

            {dailyReady && (
              <button
                type="button"
                onClick={handleDailyBonus}
                className="btn-arcade btn-arcade-mint rounded-xl px-3 py-1.5 text-xs"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+{DAILY_BONUS_AMOUNT} Daily</span>
              </button>
            )}

            {bonusReady && (
              <button
                type="button"
                onClick={handleFreeBonus}
                className="btn-arcade btn-arcade-gold rounded-xl px-3 py-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+25 Free</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="btn-arcade btn-arcade-indigo rounded-xl p-2"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-cyan-300" />
              )}
            </button>
          </div>
        </div>

        {/* LIVE 60FPS HD CANVAS STAGE */}
        <div className="relative h-[500px] w-full select-none sm:h-[560px]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="block h-full w-full cursor-pointer"
            aria-label={
              mode === 'holo'
                ? 'Interactive Holo-Glass Vending Machine — click any floating mystery cube or tap your card'
                : 'Interactive Lotto Ball Tumbler and Neon Prize Wheel — click the wheel to spin'
            }
          />

          {/* SURPRISE LIVING SPRITE REVEAL CARD (WITH PERSONALITY, FAVORITE ITEM & BACKSTORY!) */}
          {phase === 'reveal' && pendingReveal && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#09071d]/82 p-4 backdrop-blur-md">
              <div className="animate-reveal-pop relative w-full max-w-lg overflow-hidden rounded-3xl border-2 border-amber-300/65 bg-gradient-to-b from-[#251f5c] via-[#181542] to-[#110e30] p-5 text-center shadow-2xl shadow-black/80 sm:p-6">
                <div
                  className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl"
                  style={{ backgroundColor: RARITY_BEAM[pendingReveal.sprite.rarity].glow }}
                  aria-hidden="true"
                />

                <div className="relative">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span
                      className={`rounded-full border px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider ${
                        RARITY_CONFIG[pendingReveal.sprite.rarity].badgeClass
                      }`}
                    >
                      {RARITY_CONFIG[pendingReveal.sprite.rarity].label}
                      {pendingReveal.isNew ? ' · NEW DISCOVERY!' : ` · +${pendingReveal.refund} REFUND`}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                        PERSONALITY_META[pendingReveal.sprite.personality].badgeClass
                      }`}
                    >
                      {PERSONALITY_META[pendingReveal.sprite.personality].label}
                    </span>
                    <span className="text-xs font-extrabold tabular-nums text-indigo-200">
                      {formatNum(pendingReveal.sprite.number)}
                    </span>
                  </div>

                  <div className="mx-auto mt-3 flex h-32 w-32 items-center justify-center rounded-full border-2 border-white/25 bg-gradient-to-b from-white/15 to-transparent shadow-2xl">
                    <SpriteAvatar sprite={pendingReveal.sprite} className="h-24 w-24" label />
                  </div>

                  <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {pendingReveal.sprite.name}
                  </h2>

                  {/* Favorite Item & Personality Trait Pill */}
                  <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-indigo-300/25 bg-[#100d2a]/85 px-3 py-1.5 text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                      <Heart className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                      <span>Favorite: {pendingReveal.sprite.favoriteItem}</span>
                    </span>
                    <span className="text-indigo-400">&middot;</span>
                    <span className="font-semibold text-cyan-200">
                      {getSeriesMeta(pendingReveal.sprite.series).name}
                    </span>
                  </div>

                  {/* Unique Handcrafted Backstory */}
                  <p className="mx-auto mt-2.5 max-w-md text-xs leading-relaxed text-indigo-100/90">
                    {pendingReveal.sprite.backstory}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <a
                      href="/world"
                      className="btn-arcade btn-arcade-mint rounded-xl px-4 py-2 text-xs sm:text-sm"
                    >
                      <Globe2 className="h-4 w-4" aria-hidden="true" />
                      <span>Meet in Sprite World</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleEquip(pendingReveal.sprite.id)}
                      disabled={wallet?.equippedSpriteId === pendingReveal.sprite.id}
                      className="btn-arcade btn-arcade-indigo rounded-xl px-4 py-2 text-xs disabled:opacity-65 sm:text-sm"
                    >
                      <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                      <span>
                        {wallet?.equippedSpriteId === pendingReveal.sprite.id ? 'Equipped' : 'Equip Avatar'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetForAnother}
                    className="btn-arcade btn-arcade-gold mt-3 w-full rounded-xl px-4 py-2.5 text-sm"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>{pendingReveal.fromLotto ? 'Spin Lotto Wheel Again!' : 'Vend Another Mystery Cube!'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LOTTO TOKEN PAYOUT REVEAL CARD */}
          {phase === 'token-reveal' && tokenWinReveal && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#09071d]/80 p-4 backdrop-blur-md">
              <div className="animate-reveal-pop w-full max-w-md rounded-3xl border-2 border-amber-300/70 bg-gradient-to-b from-[#2b1d5a] via-[#1a1545] to-[#110e30] p-6 text-center shadow-2xl">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-400/20 text-amber-300 shadow-lg shadow-amber-500/30">
                  <Coins className="h-10 w-10" aria-hidden="true" />
                </div>
                <div className="mt-3 text-xs font-extrabold uppercase tracking-wider text-pink-300">
                  Lotto Wheel Winner!
                </div>
                <h2 className="mt-1 font-display text-3xl font-extrabold text-amber-300">
                  +{tokenWinReveal.amount} Vibe Tokens!
                </h2>
                <p className="mt-1.5 text-sm text-indigo-100/90">{tokenWinReveal.label}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetForAnother}
                    className="btn-arcade btn-arcade-pink rounded-xl px-5 py-2.5 text-sm"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    <span>Spin Again (25T)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('holo');
                      handleResetForAnother();
                    }}
                    className="btn-arcade btn-arcade-cyan rounded-xl px-5 py-2.5 text-sm"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>Holo-Glass Vending</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Tactile 3D Arcade Action Deck */}
        <div className="border-t border-indigo-300/20 bg-[#17143c]/96 px-4 py-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex flex-col items-center gap-2 text-center md:items-start md:text-left">
              <p role="status" className="text-xs font-bold text-cyan-200 sm:text-sm">
                {statusMsg}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <label className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                  Mystery Pool:
                </label>
                <select
                  value={mysteryPool}
                  disabled={isBusy || phase === 'ready'}
                  onChange={(e) => setMysteryPool(e.target.value as SpriteSeriesId | 'all')}
                  aria-label="Choose mystery sprite pool"
                  className="rounded-lg border border-indigo-300/30 bg-[#100d2a] px-2.5 py-1 text-xs font-semibold text-white outline-none focus:border-cyan-400"
                >
                  <option value="all">All 3,600 Mystery Sprites (Pure Random!)</option>
                  {SPRITE_SERIES.map((s) => (
                    <option key={s.id} value={s.id}>
                      Random {s.name} Mystery (300)
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-indigo-300/80">
                  {mode === 'holo'
                    ? `50 Tokens · Dupes +${DUPLICATE_REFUND}`
                    : '25 Tokens · Win Sprites, Gold Rare+ & +100 Jackpots!'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {mode === 'holo' ? (
                phase === 'ready' ? (
                  <button
                    type="button"
                    onClick={handleOpenHoloPickup}
                    className="btn-arcade btn-arcade-gold animate-bounce rounded-2xl px-7 py-3.5 text-sm sm:text-base"
                  >
                    <Gift className="h-5 w-5" aria-hidden="true" />
                    <span>TAP DELIVERY BAY TO UNBOX!</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy || !canAffordHolo}
                    onClick={() => startHoloVend()}
                    className={`btn-arcade rounded-2xl px-7 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:text-base ${
                      isFreeStarter ? 'btn-arcade-mint' : 'btn-arcade-cyan'
                    }`}
                  >
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {isBusy
                        ? 'Vending Mystery Cube...'
                        : isFreeStarter
                          ? 'Use Free Welcome Tap!'
                          : `Tap Vibe Card (${CAPSULE_COST} Tokens)`}
                    </span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={isBusy || !canAffordLotto}
                  onClick={startLottoSpin}
                  className="btn-arcade btn-arcade-pink rounded-2xl px-7 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                >
                  <Dices className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {isBusy ? 'Tumbling Lotto Balls...' : `Spin Lotto & Wheel (${LOTTO_COST} Tokens)`}
                  </span>
                </button>
              )}

              <a
                href="#sprite-vault"
                className="btn-arcade btn-arcade-indigo rounded-2xl px-4 py-3.5 text-xs sm:text-sm"
              >
                <span>Vault ({unlockedCount.toLocaleString()}/3,600)</span>
                <ArrowDown className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. EARN FREE TOKENS & CARNIVAL MIDWAY STRIP                       */}
      {/* ================================================================= */}
      <section className="studio-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
              Win Free Tokens in Originals &mdash; Multiply Them in Carnival Booths!
            </h2>
            <p className="text-xs text-indigo-200/80">
              Play 16 free Arcade Originals to fill your wallet, then hit Stacker Tower (+120), Neon Claw (+65), or Coin Dozer (10 Tokens/play)!
            </p>
          </div>
          <a href="/play" className="btn-arcade btn-arcade-cyan rounded-xl px-3.5 py-2 text-xs">
            <span>All 19 Games</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {earnGames.map((game) => {
            const isCarnival = ['stacker-tower', 'neon-claw', 'coin-dozer'].includes(game.id);
            return (
              <a
                key={game.id}
                href={`/play/${game.id}`}
                className={`group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition hover:-translate-y-0.5 ${
                  isCarnival
                    ? 'border-amber-300/35 bg-[#1d174a]/90 text-amber-100 hover:border-amber-300'
                    : 'border-indigo-300/20 bg-[#121032]/90 text-indigo-100 hover:border-emerald-300/60 hover:text-emerald-200'
                }`}
              >
                <span className="truncate">{game.title}</span>
                <span className="shrink-0 text-[10px] font-extrabold opacity-80">
                  {isCarnival ? '10T' : 'FREE'}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. FREE WEEKLY FRIDAY DROP BANNER                                 */}
      {/* ================================================================= */}
      <WeeklyDropBanner
        onSpinWeekly={() => {
          setMysteryPool('club');
          setMode('holo');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* ================================================================= */}
      {/* 4. FULL 3,600-SPRITE VAULT WITH CHARACTER LORE CARDS              */}
      {/* ================================================================= */}
      <section id="sprite-vault" className="studio-card scroll-mt-20 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              Your 3,600-Sprite Vault{' '}
              <span className="text-base font-bold tabular-nums text-amber-300">
                ({unlockedCount.toLocaleString()} / {ARCADE_SPRITES.length.toLocaleString()})
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-indigo-200/80">
              Click any sprite to inspect its personality, favorite item, and backstory!
              {equippedSprite ? ` Active Avatar: ${equippedSprite.name}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a href="/world" className="btn-arcade btn-arcade-mint rounded-xl px-3.5 py-2 text-xs">
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Visit Sprite World</span>
            </a>
            <button
              type="button"
              onClick={handleShareCollection}
              className="btn-arcade btn-arcade-indigo rounded-xl px-3.5 py-2 text-xs"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  <span>Share Progress</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inline Character Bio Drawer when clicking any Sprite in the Vault */}
        {inspectedSprite && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-cyan-400/40 bg-[#121036] p-4">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-indigo-300/25 bg-[#1b1749]">
                <SpriteAvatar
                  sprite={inspectedSprite}
                  className="h-14 w-14"
                  locked={!Boolean(hydrated && wallet?.unlocked[inspectedSprite.id])}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-base font-extrabold text-white">
                    {inspectedSprite.name}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-indigo-300">
                    {formatNum(inspectedSprite.number)}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                      PERSONALITY_META[inspectedSprite.personality].badgeClass
                    }`}
                  >
                    {PERSONALITY_META[inspectedSprite.personality].label}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/12 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    <Heart className="h-2.5 w-2.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                    <span>{inspectedSprite.favoriteItem}</span>
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-indigo-100/90">
                  {inspectedSprite.backstory}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {Boolean(hydrated && wallet?.unlocked[inspectedSprite.id]) && (
                <button
                  type="button"
                  onClick={() => handleEquip(inspectedSprite.id)}
                  className="btn-arcade btn-arcade-mint rounded-xl px-3 py-1.5 text-xs"
                >
                  <span>
                    {wallet?.equippedSpriteId === inspectedSprite.id ? 'Equipped' : 'Equip Avatar'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectedSprite(null)}
                className="btn-arcade btn-arcade-indigo rounded-xl px-3 py-1.5 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Series Filter Chips */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setVaultSeries('all');
              setVaultPage(1);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              vaultSeries === 'all'
                ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950'
                : 'border border-indigo-300/20 bg-[#121030] text-indigo-200 hover:border-cyan-300/50 hover:text-white'
            }`}
          >
            All ({ARCADE_SPRITES.length.toLocaleString()})
          </button>
          {SPRITE_SERIES.map((s) => {
            const active = vaultSeries === s.id;
            const seriesOwned =
              hydrated && wallet
                ? getSpritesBySeries(s.id).filter((sp) => Boolean(wallet.unlocked[sp.id])).length
                : 0;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setVaultSeries(s.id);
                  setVaultPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-white/40 bg-white/15 text-white'
                    : 'border-indigo-300/18 bg-[#121030] text-indigo-200/85 hover:border-indigo-200/40 hover:text-white'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.accent }} aria-hidden="true" />
                <span>{s.shortName}</span>
                <span className="text-[10px] font-semibold tabular-nums text-indigo-300/70">
                  {seriesOwned}/300
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Rarity & Ownership Controls */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-300"
              aria-hidden="true"
            />
            <input
              type="search"
              value={vaultSearch}
              onChange={(e) => {
                setVaultSearch(e.target.value);
                setVaultPage(1);
              }}
              placeholder="Search name, personality (hyper, shy, foodie), or favorite item..."
              aria-label="Search 3,600 sprites"
              className="w-full rounded-xl border border-indigo-300/25 bg-[#100d2a] py-2 pl-8 pr-3 text-xs text-white placeholder-indigo-300/50 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <select
            value={vaultRarity}
            onChange={(e) => {
              setVaultRarity(e.target.value as SpriteRarity | 'all');
              setVaultPage(1);
            }}
            aria-label="Filter by rarity"
            className="rounded-xl border border-indigo-300/25 bg-[#100d2a] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-cyan-400"
          >
            <option value="all">All Rarities</option>
            <option value="common">Common</option>
            <option value="rare">Rare</option>
            <option value="epic">Epic</option>
            <option value="legendary">Legendary</option>
            <option value="mythic">Mythic</option>
          </select>

          <div className="inline-flex rounded-xl border border-indigo-300/25 bg-[#100d2a] p-0.5 text-xs font-bold">
            {(['all', 'unlocked', 'locked'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setVaultOwnership(tab);
                  setVaultPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 capitalize transition ${
                  vaultOwnership === tab
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-indigo-200 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Living Sprite Vault Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {pageSprites.map((sprite) => {
            const count = hydrated ? wallet?.unlocked[sprite.id] || 0 : 0;
            const owned = count > 0;
            const equipped = hydrated && wallet?.equippedSpriteId === sprite.id;
            const rarity = RARITY_CONFIG[sprite.rarity];
            const pers = PERSONALITY_META[sprite.personality];

            return (
              <div
                key={sprite.id}
                onClick={() => setInspectedSprite(sprite)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedSprite(sprite);
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-between rounded-2xl border p-3 text-center transition ${
                  equipped
                    ? 'border-emerald-300 bg-emerald-500/18 shadow-lg shadow-emerald-500/20'
                    : owned
                      ? 'border-cyan-300/40 bg-[#1a1844] hover:-translate-y-0.5 hover:border-amber-300/60'
                      : 'border-indigo-300/12 bg-[#110f2d]/80 opacity-85 hover:border-indigo-300/35'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[10px] font-bold tabular-nums text-indigo-300/75">
                  <span>{formatNum(sprite.number)}</span>
                  {owned ? (
                    <span className="text-emerald-300">x{count}</span>
                  ) : (
                    <Lock className="h-3 w-3 text-indigo-400/60" aria-hidden="true" />
                  )}
                </div>

                <div className="mt-1.5 flex h-14 w-14 items-center justify-center">
                  <SpriteAvatar sprite={sprite} className="h-12 w-12" locked={!owned} label />
                </div>

                <div className="mt-1.5 w-full truncate text-xs font-bold text-white">
                  {sprite.name}
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                  <span
                    className={`rounded-full border px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-wide ${rarity.badgeClass}`}
                  >
                    {rarity.label}
                  </span>
                  <span
                    className={`rounded-full border px-1.5 py-0.5 text-[8.5px] font-bold ${pers.badgeClass}`}
                  >
                    {pers.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-300/18 pt-4 text-xs">
            <span className="font-semibold tabular-nums text-indigo-200/80">
              Page {safePage} of {totalPages} &middot; {filteredVault.length.toLocaleString()} sprites
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setVaultPage((p) => Math.max(1, p - 1))}
                className="btn-arcade btn-arcade-indigo rounded-xl px-3.5 py-1.5 text-xs disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setVaultPage((p) => Math.min(totalPages, p + 1))}
                className="btn-arcade btn-arcade-indigo rounded-xl px-3.5 py-1.5 text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
