import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  Check,
  Coins,
  CreditCard,
  Gift,
  Globe2,
  Lock,
  Search,
  Share2,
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
  getSpritesBySeries,
  type ArcadeSprite,
  type SpriteRarity,
  type SpriteSeriesId,
} from '../lib/sprites';
import {
  CAPSULE_COST,
  DAILY_BONUS_AMOUNT,
  DUPLICATE_REFUND,
  WALLET_EVENT,
  awardVibeTokens,
  canClaimDailyBonus,
  canClaimFreeStarter,
  claimDailyBonus,
  equipSprite,
  readWallet,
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

type MachineStyle = 'spiral' | 'vacuum' | 'digital';
type MachinePhase = 'idle' | 'pay' | 'dispense' | 'fall' | 'ready' | 'crack' | 'reveal';

const MACHINE_STYLES: ReadonlyArray<{
  id: MachineStyle;
  name: string;
  badge: string;
  payment: string;
  accent: string;
  activeClass: string;
}> = [
  {
    id: 'spiral',
    name: 'Spiral Classic',
    badge: 'Quarter + Metal Coils',
    payment: 'Drop Quarter',
    accent: '#fb7185',
    activeClass: 'btn-arcade-pink',
  },
  {
    id: 'vacuum',
    name: 'Robo-Vacuum',
    badge: 'NFC Card + Suction Arm',
    payment: 'Tap Vibe Card',
    accent: '#22d3ee',
    activeClass: 'btn-arcade-cyan',
  },
  {
    id: 'digital',
    name: 'Holo-Glass',
    badge: 'Digital Touchscreen',
    payment: 'Tap & Roll',
    accent: '#c084fc',
    activeClass: 'btn-arcade-gold',
  },
];

// Vibrant wrapped mystery pod palettes (zero sprite spoilers!)
const MYSTERY_COLORS: ReadonlyArray<{ top: string; bot: string; stripe: string; shape: 'capsule' | 'box' | 'pod' }> = [
  { top: '#f43f5e', bot: '#fff1f2', stripe: '#fde047', shape: 'capsule' },
  { top: '#06b6d4', bot: '#ecfeff', stripe: '#38bdf8', shape: 'box' },
  { top: '#f59e0b', bot: '#fefce8', stripe: '#fb7185', shape: 'capsule' },
  { top: '#a855f7', bot: '#faf5ff', stripe: '#67e8f9', shape: 'pod' },
  { top: '#10b981', bot: '#ecfdf5', stripe: '#fde047', shape: 'box' },
  { top: '#ec4899', bot: '#fdf2f8', stripe: '#34d399', shape: 'capsule' },
  { top: '#3b82f6', bot: '#eff6ff', stripe: '#f472b6', shape: 'pod' },
  { top: '#eab308', bot: '#fef9c3', stripe: '#818cf8', shape: 'box' },
];

const ROW_LABELS = ['A', 'B', 'C', 'D'] as const;
const COLS = 4;
const ROWS = 4;

const RARITY_BEAM: Record<SpriteRarity, { main: string; glow: string }> = {
  common: { main: '#34d399', glow: 'rgba(52, 211, 153, 0.55)' },
  rare: { main: '#38bdf8', glow: 'rgba(56, 189, 248, 0.65)' },
  epic: { main: '#c084fc', glow: 'rgba(192, 132, 252, 0.72)' },
  legendary: { main: '#fbbf24', glow: 'rgba(251, 191, 36, 0.8)' },
  mythic: { main: '#f43f97', glow: 'rgba(244, 63, 151, 0.85)' },
};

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

interface AnimState {
  phase: MachinePhase;
  phaseTime: number;
  targetRow: number;
  targetCol: number;
  armX: number;
  armY: number;
  suction: number;
  fallX: number;
  fallY: number;
  fallVx: number;
  fallVy: number;
  fallRot: number;
  fallVrot: number;
  bounces: number;
  flapAngle: number;
  rouletteIdx: number;
  rouletteTick: number;
  podColorIdx: number;
  emptySlot: number; // row*4+col temporarily emptied during vend
  rarity: SpriteRarity;
  particles: BurstParticle[];
}

export default function VibePrizeMachine({ earnGames }: Props) {
  const [hydrated, setHydrated] = useState(false);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [machineStyle, setMachineStyle] = useState<MachineStyle>('spiral');
  const [mysteryPool, setMysteryPool] = useState<SpriteSeriesId | 'all'>('all');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [phase, setPhase] = useState<MachinePhase>('idle');
  const [pendingReveal, setPendingReveal] = useState<{
    sprite: ArcadeSprite;
    isNew: boolean;
    refund: number;
    wasFreeStarter: boolean;
  } | null>(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [bonusReady, setBonusReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    'Pick any mystery capsule on the glass or hit Vend — every sprite is a total surprise until it cracks open!'
  );
  const [copiedShare, setCopiedShare] = useState(false);

  // Vault explorer state (cleanly positioned below the hero machine)
  const [vaultSeries, setVaultSeries] = useState<SpriteSeriesId | 'all'>('all');
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultRarity, setVaultRarity] = useState<SpriteRarity | 'all'>('all');
  const [vaultOwnership, setVaultOwnership] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [vaultPage, setVaultPage] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);
  const styleRef = useRef<MachineStyle>(machineStyle);
  const selectedSlotRef = useRef<number | null>(selectedSlotIdx);
  const mutedRef = useRef<boolean>(muted);

  const animRef = useRef<AnimState>({
    phase: 'idle',
    phaseTime: 0,
    targetRow: 1,
    targetCol: 2,
    armX: 0.5,
    armY: 0.85,
    suction: 0,
    fallX: 0,
    fallY: 0,
    fallVx: 0,
    fallVy: 0,
    fallRot: 0,
    fallVrot: 0,
    bounces: 0,
    flapAngle: 0,
    rouletteIdx: 0,
    rouletteTick: 0,
    podColorIdx: 0,
    emptySlot: -1,
    rarity: 'rare',
    particles: [],
  });

  // Canvas hitboxes updated each frame so clicking directly on the machine works!
  const hitboxesRef = useRef<{
    slots: Array<{ idx: number; x: number; y: number; w: number; h: number }>;
    payArea: { x: number; y: number; w: number; h: number };
    chuteArea: { x: number; y: number; w: number; h: number };
  }>({
    slots: [],
    payArea: { x: 0, y: 0, w: 0, h: 0 },
    chuteArea: { x: 0, y: 0, w: 0, h: 0 },
  });

  styleRef.current = machineStyle;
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

  // Layered Web Audio Foley Synthesizer (Quarter Clink, NFC Beep, Coil Whir, Thud, Crack & Fanfare!)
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
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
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
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    } catch {}
  }

  function playQuarterClink() {
    tone(1980, 0.09, 'triangle', 0.08, 0, 2640);
    tone(2960, 0.14, 'sine', 0.06, 0.08, 2400);
    tone(740, 0.1, 'square', 0.04, 0.2, 420);
    tone(980, 0.06, 'sine', 0.05, 0.36);
    tone(1320, 0.07, 'sine', 0.05, 0.45);
  }

  function playNfcChime() {
    tone(880, 0.08, 'sine', 0.06, 0);
    tone(1318.5, 0.14, 'sine', 0.07, 0.09);
    tone(1760, 0.16, 'triangle', 0.05, 0.2);
  }

  function playCoilMotor() {
    for (let i = 0; i < 6; i++) {
      tone(155 + (i % 2) * 28, 0.14, 'sawtooth', 0.025, i * 0.16, 195);
    }
  }

  function playVacuumSuction() {
    tone(220, 0.35, 'triangle', 0.05, 0, 480);
    tone(520, 0.25, 'sine', 0.05, 0.45, 290);
    tone(660, 0.18, 'triangle', 0.05, 0.85, 880);
  }

  function playDigitalRoulette() {
    for (let i = 0; i < 9; i++) {
      tone(420 + i * 65, 0.06, 'triangle', 0.045, i * 0.11);
    }
    tone(1174, 0.22, 'sine', 0.07, 1.05);
  }

  function playChuteThud() {
    tone(160, 0.14, 'triangle', 0.11, 0, 52);
    tone(240, 0.09, 'sine', 0.06, 0.14, 95);
    tone(660, 0.12, 'sine', 0.06, 0.28);
    tone(990, 0.16, 'sine', 0.06, 0.38);
  }

  function playCrackAndFanfare(rarity: SpriteRarity) {
    // Rising suspense shimmer
    tone(280, 0.55, 'triangle', 0.055, 0, 740);
    tone(420, 0.45, 'sine', 0.05, 0.35, 1180);
    // Explosive pop + joyful chord!
    const notes =
      rarity === 'mythic' || rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      tone(f, 0.28, 'triangle', 0.075, 0.96 + idx * 0.075);
    });
  }

  function spawnCanvasBurst(cx: number, cy: number, mainColor: string, count = 70) {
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
  const canAfford = Boolean(wallet && (isFreeStarter || wallet.tokens >= CAPSULE_COST));

  function startVend(forcedSlotIdx?: number) {
    if (phase !== 'idle' && phase !== 'reveal') return;
    if (!canAfford) {
      setStatusMsg('Need 50 Vibe Tokens — grab your free daily bonus or play Stacker, Claw & Coin Dozer!');
      return;
    }

    const freeStarterNow = canClaimFreeStarter(readWallet());
    const result = spinCapsule(mysteryPool, { freeStarter: freeStarterNow });
    if (!result.ok || !result.sprite) {
      setStatusMsg('Not enough Vibe Tokens yet — win tokens on any Carnival booth below!');
      return;
    }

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
    const style = styleRef.current;

    setSelectedSlotIdx(chosenIdx);
    setWallet(result.wallet);
    setPendingReveal({
      sprite: result.sprite,
      isNew: Boolean(result.isNew),
      refund: result.refund || 0,
      wasFreeStarter: freeStarterNow,
    });

    const anim = animRef.current;
    anim.phase = 'pay';
    anim.phaseTime = 0;
    anim.targetRow = targetRow;
    anim.targetCol = targetCol;
    anim.podColorIdx = chosenIdx % MYSTERY_COLORS.length;
    anim.emptySlot = -1;
    anim.bounces = 0;
    anim.flapAngle = 0;
    anim.suction = 0;
    anim.rarity = result.sprite.rarity;
    anim.rouletteIdx = 0;
    anim.rouletteTick = 0;
    setPhase('pay');

    if (style === 'spiral') {
      playQuarterClink();
      setStatusMsg(
        freeStarterNow
          ? `Free Welcome Quarter dropped! Dialing mystery coil ${slotCode}...`
          : `CLINK! Quarter accepted — turning coil ${slotCode}...`
      );
    } else if (style === 'vacuum') {
      playNfcChime();
      setStatusMsg(`BEEP! Vibe Card tapped — robotic arm heading to pod ${slotCode}...`);
    } else {
      playNfcChime();
      setStatusMsg(`Holographic tap accepted — rolling digital mystery display...`);
    }

    const t1 = window.setTimeout(() => {
      anim.phase = 'dispense';
      anim.phaseTime = 0;
      setPhase('dispense');
      if (style === 'spiral') {
        playCoilMotor();
        setStatusMsg(`Spiral coil ${slotCode} turning — pushing your mystery capsule forward...`);
      } else if (style === 'vacuum') {
        playVacuumSuction();
        setStatusMsg(`Robotic vacuum cup locking onto mystery pod ${slotCode}...`);
      } else {
        playDigitalRoulette();
        setStatusMsg(`Touchscreen locking onto a surprise mystery cube...`);
      }
    }, 820);

    const dispenseDuration = style === 'vacuum' ? 1550 : style === 'digital' ? 1350 : 1250;
    const t2 = window.setTimeout(() => {
      anim.phase = 'fall';
      anim.phaseTime = 0;
      anim.emptySlot = chosenIdx;
      setPhase('fall');
      if (style === 'spiral') {
        setStatusMsg(`Mystery capsule tumbling down to the pickup tray...`);
      } else if (style === 'vacuum') {
        setStatusMsg(`Elevator carrying your mystery pod down to the delivery port...`);
      } else {
        setStatusMsg(`Tractor beam dropping your mystery cube into the delivery bay...`);
      }
    }, 820 + dispenseDuration);

    const fallDuration = style === 'vacuum' ? 1120 : 980;
    const t3 = window.setTimeout(() => {
      anim.phase = 'ready';
      anim.phaseTime = 0;
      anim.flapAngle = 0.25;
      playChuteThud();
      setPhase('ready');
      setStatusMsg(
        style === 'spiral'
          ? 'THUD! Mystery capsule landed in the bin — PUSH the glowing pickup flap to crack it open!'
          : 'DELIVERED! Click the glowing pickup bay to pull out your mystery capsule!'
      );
    }, 820 + dispenseDuration + fallDuration);

    timersRef.current = [t1, t2, t3];
  }

  function handleOpenPickupFlap() {
    if (phase !== 'ready' || !pendingReveal) return;
    clearTimers();
    const anim = animRef.current;
    anim.phase = 'crack';
    anim.phaseTime = 0;
    anim.flapAngle = 1.0;
    setPhase('crack');
    playCrackAndFanfare(pendingReveal.sprite.rarity);
    setStatusMsg('Mystery capsule shaking... what living sprite is inside?!');

    const t = window.setTimeout(() => {
      anim.phase = 'reveal';
      anim.phaseTime = 0;
      const canvas = canvasRef.current;
      const cw = canvas ? canvas.clientWidth || 920 : 920;
      const ch = canvas ? canvas.clientHeight || 560 : 560;
      spawnCanvasBurst(cw * 0.5, ch * 0.48, RARITY_BEAM[pendingReveal.sprite.rarity].main, 85);
      setPhase('reveal');
      setStatusMsg(
        pendingReveal.isNew
          ? `NEW DISCOVERY! ${pendingReveal.sprite.name} (${formatNum(pendingReveal.sprite.number)}) popped out and is ready for Sprite World!`
          : `Duplicate ${pendingReveal.sprite.name} — +${pendingReveal.refund} Vibe Tokens refunded!`
      );
    }, 1000);
    timersRef.current = [t];
  }

  function handleResetForAnother() {
    clearTimers();
    animRef.current.phase = 'idle';
    animRef.current.emptySlot = -1;
    animRef.current.flapAngle = 0;
    setPendingReveal(null);
    setPhase('idle');
    setSelectedSlotIdx(null);
    setStatusMsg('Ready for another mystery vend! Click any capsule on the glass or press Vend.');
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hb = hitboxesRef.current;

    if (phase === 'ready') {
      handleOpenPickupFlap();
      return;
    }

    if (phase !== 'idle') return;

    // Clicked directly on the Coin Slot / NFC Card Pad -> immediately vend!
    if (
      x >= hb.payArea.x &&
      x <= hb.payArea.x + hb.payArea.w &&
      y >= hb.payArea.y &&
      y <= hb.payArea.y + hb.payArea.h
    ) {
      startVend();
      return;
    }

    // Clicked directly on any mystery capsule slot on the glass!
    for (const s of hb.slots) {
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
        setSelectedSlotIdx(s.idx);
        tone(760 + (s.idx % 4) * 90, 0.06, 'sine', 0.05);
        const r = Math.floor(s.idx / COLS);
        const c = s.idx % COLS;
        setStatusMsg(
          `Selected Mystery Slot ${ROW_LABELS[r]}${c + 1}! Click the coin/card slot or hit Vend to dispense!`
        );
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
    playQuarterClink();
    setStatusMsg('+25 bonus Vibe Tokens dropped into your coin cup!');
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
    const text = `I've discovered ${unlockedCount.toLocaleString()} / ${ARCADE_SPRITES.length.toLocaleString()} living sprites from the Vibe Vending Machine on VibeArcade.gg!`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {}
  }

  // =========================================================================
  // 60FPS HD CANVAS PHYSICAL VENDING MACHINE RENDERER (3 ICONIC MACHINES!)
  // =========================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let t = 0;

    // Warm arcade wall bokeh orbs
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
        const g = ctx!.createRadialGradient(0, 0, size * 0.15, 0, 0, size * (1.2 + crackFrac * 0.9));
        g.addColorStop(0, crackFrac > 0 ? rarityColor : 'rgba(253, 224, 71, 0.7)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(0, 0, size * (1.2 + crackFrac * 0.9), 0, Math.PI * 2);
        ctx!.fill();
      }

      if (pal.shape === 'capsule') {
        const r = size * 0.5;
        // Soft shadow
        ctx!.fillStyle = 'rgba(0,0,0,0.34)';
        ctx!.beginPath();
        ctx!.ellipse(0, r * 0.95, r * 0.75, r * 0.22, 0, 0, Math.PI * 2);
        ctx!.fill();
        // Bottom frosted half
        const botG = ctx!.createLinearGradient(-r, 0, r, r);
        botG.addColorStop(0, '#ffffff');
        botG.addColorStop(1, '#cbd5e1');
        ctx!.fillStyle = botG;
        ctx!.beginPath();
        ctx!.arc(0, 0, r, 0, Math.PI);
        ctx!.closePath();
        ctx!.fill();
        // Top vibrant candy dome
        const topG = ctx!.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
        topG.addColorStop(0, '#ffffff');
        topG.addColorStop(0.28, pal.top);
        topG.addColorStop(1, '#1e1b4b');
        ctx!.fillStyle = topG;
        ctx!.beginPath();
        ctx!.arc(0, 0, r, Math.PI, 0);
        ctx!.closePath();
        ctx!.fill();
        // Center seam ring
        ctx!.fillStyle = pal.stripe;
        ctx!.fillRect(-r, -2.5, r * 2, 5);
        // Gloss highlight dot
        ctx!.fillStyle = 'rgba(255,255,255,0.68)';
        ctx!.beginPath();
        ctx!.ellipse(-r * 0.36, -r * 0.42, r * 0.22, r * 0.11, -0.5, 0, Math.PI * 2);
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
        ctx!.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx!.lineWidth = 1.6;
        ctx!.stroke();
        // Ribbon cross
        ctx!.fillStyle = pal.stripe;
        ctx!.fillRect(-4, -s / 2, 8, s);
        ctx!.fillRect(-s / 2, -4, s, 8);
        // Gloss top strip
        ctx!.fillStyle = 'rgba(255,255,255,0.28)';
        ctx!.beginPath();
        ctx!.roundRect(-s / 2 + 2, -s / 2 + 2, s - 4, s * 0.34, 6);
        ctx!.fill();
      } else {
        // Cylindrical glowing gacha pod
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
        ctx!.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
        // Top & bottom metallic caps
        ctx!.fillStyle = pal.stripe;
        ctx!.beginPath();
        ctx!.roundRect(-rw, -rh, rw * 2, rh * 0.42, [rw * 0.8, rw * 0.8, 3, 3]);
        ctx!.fill();
      }

      // Bold "?" Mystery Mark on every unopened capsule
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

      // Glowing crack lines during crack-open climax!
      if (crackFrac > 0.05) {
        ctx!.strokeStyle = '#ffffff';
        ctx!.shadowColor = rarityColor;
        ctx!.shadowBlur = 14;
        ctx!.lineWidth = 2.5 + crackFrac * 2.5;
        const rays = 6;
        for (let i = 0; i < rays; i++) {
          const a = (Math.PI * 2 * i) / rays + 0.3;
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.lineTo(Math.cos(a) * size * 0.58 * crackFrac, Math.sin(a) * size * 0.58 * crackFrac);
          ctx!.stroke();
        }
        ctx!.shadowBlur = 0;
      }

      ctx!.restore();
    }

    function drawHelicalSpiral(x: number, y: number, w: number, spinPhase: number, active: boolean) {
      ctx!.save();
      ctx!.strokeStyle = active ? '#fde047' : '#cbd5e1';
      ctx!.lineWidth = active ? 3.2 : 2.3;
      ctx!.lineCap = 'round';
      const loops = 4;
      for (let i = 0; i < loops; i++) {
        const lx = x - w * 0.36 + (i / (loops - 1)) * w * 0.72;
        const shift = Math.sin(spinPhase + i * 1.1) * 3.5;
        ctx!.beginPath();
        ctx!.ellipse(lx, y + shift * 0.35, 5.5, 9.5, 0.22, 0, Math.PI * 2);
        ctx!.stroke();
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

      const style = styleRef.current;
      const anim = animRef.current;
      anim.phaseTime += dt;

      // 1. RICH VIBRANT ARCADE HALL BACKDROP
      const bg = ctx!.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#17113b');
      bg.addColorStop(0.58, '#1e164c');
      bg.addColorStop(0.76, '#121032');
      bg.addColorStop(1, '#0c0c24');
      ctx!.fillStyle = bg;
      ctx!.fillRect(0, 0, w, h);

      // Ambient colorful arcade wall bokeh
      for (const b of bokeh) {
        const bx = b.x * w + Math.sin(t * 0.4 + b.phase) * 14;
        const by = b.y * h + Math.cos(t * 0.35 + b.phase) * 8;
        const rad = ctx!.createRadialGradient(bx, by, 2, bx, by, b.r * 1.6);
        rad.addColorStop(0, b.color + '33');
        rad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = rad;
        ctx!.beginPath();
        ctx!.arc(bx, by, b.r * 1.6, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Glowing neon wall accent tubes flanking the machine
      const tubeColorL = style === 'spiral' ? '#f43f5e' : style === 'vacuum' ? '#22d3ee' : '#c084fc';
      const tubeColorR = style === 'spiral' ? '#fbbf24' : style === 'vacuum' ? '#f472b6' : '#34d399';
      [
        { x: w * 0.08, c: tubeColorL },
        { x: w * 0.92, c: tubeColorR },
      ].forEach((tube) => {
        const tg = ctx!.createRadialGradient(tube.x, h * 0.42, 4, tube.x, h * 0.42, 130);
        tg.addColorStop(0, tube.c + '36');
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx!.fillStyle = tg;
        ctx!.fillRect(tube.x - 130, 0, 260, h);
        ctx!.strokeStyle = tube.c;
        ctx!.lineWidth = 4;
        ctx!.beginPath();
        ctx!.moveTo(tube.x, 42);
        ctx!.lineTo(tube.x, h * 0.68);
        ctx!.stroke();
      });

      // Perspective glossy arcade floor + neon underglow
      const floorY = h * 0.84;
      const floorGrad = ctx!.createLinearGradient(0, floorY, 0, h);
      floorGrad.addColorStop(0, '#1f1850');
      floorGrad.addColorStop(1, '#0b0a20');
      ctx!.fillStyle = floorGrad;
      ctx!.fillRect(0, floorY, w, h - floorY);
      ctx!.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx!.lineWidth = 1;
      for (let i = -8; i <= 8; i++) {
        ctx!.beginPath();
        ctx!.moveTo(w / 2 + i * 48, floorY);
        ctx!.lineTo(w / 2 + i * 165, h);
        ctx!.stroke();
      }
      ctx!.beginPath();
      ctx!.moveTo(0, floorY);
      ctx!.lineTo(w, floorY);
      ctx!.stroke();

      // Overhead arcade spotlight cone shining down on the machine
      const spot = ctx!.createLinearGradient(w * 0.5, 0, w * 0.5, h * 0.85);
      spot.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      spot.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx!.fillStyle = spot;
      ctx!.beginPath();
      ctx!.moveTo(w * 0.36, 0);
      ctx!.lineTo(w * 0.64, 0);
      ctx!.lineTo(w * 0.82, h * 0.9);
      ctx!.lineTo(w * 0.18, h * 0.9);
      ctx!.closePath();
      ctx!.fill();

      // 2. COMPUTE CENTERPIECE VENDING MACHINE DIMENSIONS
      const cabW = Math.min(540, w - 36);
      const cabH = Math.min(510, h - 30);
      const cabX = (w - cabW) / 2;
      const cabY = (h - cabH) / 2 - 4;

      // Ground shadow & colorful cabinet underglow
      const under = ctx!.createRadialGradient(w / 2, cabY + cabH + 2, 18, w / 2, cabY + cabH + 2, cabW * 0.6);
      under.addColorStop(0, tubeColorL + '66');
      under.addColorStop(1, 'rgba(0,0,0,0)');
      ctx!.fillStyle = under;
      ctx!.beginPath();
      ctx!.ellipse(w / 2, cabY + cabH + 4, cabW * 0.58, 22, 0, 0, Math.PI * 2);
      ctx!.fill();

      // Cabinet Outer 3D Body (themed per Machine Style!)
      const bodyGrad = ctx!.createLinearGradient(cabX, cabY, cabX + cabW, cabY + cabH);
      if (style === 'spiral') {
        bodyGrad.addColorStop(0, '#f43f5e');
        bodyGrad.addColorStop(0.5, '#be123c');
        bodyGrad.addColorStop(1, '#881337');
      } else if (style === 'vacuum') {
        bodyGrad.addColorStop(0, '#f8fafc');
        bodyGrad.addColorStop(0.45, '#cbd5e1');
        bodyGrad.addColorStop(1, '#64748b');
      } else {
        bodyGrad.addColorStop(0, '#312e81');
        bodyGrad.addColorStop(0.5, '#1e1b4b');
        bodyGrad.addColorStop(1, '#0f0c29');
      }

      // 3D depth side rim
      ctx!.fillStyle = '#09071a';
      ctx!.beginPath();
      ctx!.roundRect(cabX + 8, cabY + 10, cabW, cabH, 22);
      ctx!.fill();

      ctx!.fillStyle = bodyGrad;
      ctx!.beginPath();
      ctx!.roundRect(cabX, cabY, cabW, cabH, 20);
      ctx!.fill();
      ctx!.strokeStyle =
        style === 'spiral'
          ? 'rgba(255, 228, 230, 0.5)'
          : style === 'vacuum'
            ? 'rgba(34, 211, 238, 0.75)'
            : 'rgba(192, 132, 252, 0.75)';
      ctx!.lineWidth = 3;
      ctx!.stroke();

      // Chrome top bevel highlight
      ctx!.fillStyle = 'rgba(255,255,255,0.22)';
      ctx!.beginPath();
      ctx!.roundRect(cabX + 8, cabY + 5, cabW - 16, 12, 8);
      ctx!.fill();

      // TOP ILLUMINATED ARCADE MARQUEE SIGN
      const mqX = cabX + 18;
      const mqY = cabY + 14;
      const mqW = cabW - 36;
      const mqH = 44;
      const mqGrad = ctx!.createLinearGradient(mqX, mqY, mqX + mqW, mqY);
      if (style === 'spiral') {
        mqGrad.addColorStop(0, '#fde047');
        mqGrad.addColorStop(0.5, '#fb923c');
        mqGrad.addColorStop(1, '#f43f5e');
      } else if (style === 'vacuum') {
        mqGrad.addColorStop(0, '#06b6d4');
        mqGrad.addColorStop(0.5, '#3b82f6');
        mqGrad.addColorStop(1, '#ec4899');
      } else {
        mqGrad.addColorStop(0, '#ec4899');
        mqGrad.addColorStop(0.35, '#a855f7');
        mqGrad.addColorStop(0.7, '#22d3ee');
        mqGrad.addColorStop(1, '#34d399');
      }
      ctx!.fillStyle = mqGrad;
      ctx!.beginPath();
      ctx!.roundRect(mqX, mqY, mqW, mqH, 11);
      ctx!.fill();
      ctx!.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx!.lineWidth = 2;
      ctx!.stroke();

      // Chasing marquee bulbs along top border
      const bulbCount = 14;
      for (let b = 0; b < bulbCount; b++) {
        const bx = mqX + 14 + (b / (bulbCount - 1)) * (mqW - 28);
        const lit = (Math.floor(t * 7) + b) % 2 === 0;
        ctx!.fillStyle = lit ? '#ffffff' : 'rgba(255,255,255,0.35)';
        ctx!.beginPath();
        ctx!.arc(bx, mqY + 5.5, 2.5, 0, Math.PI * 2);
        ctx!.fill();
      }

      ctx!.fillStyle = style === 'spiral' ? '#1e0a12' : '#ffffff';
      ctx!.font = '900 18px "Plus Jakarta Sans", sans-serif';
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';
      const marqueeTitle =
        style === 'spiral'
          ? 'VIBE MYSTERY COILS'
          : style === 'vacuum'
            ? 'ROBO-VACUUM 3600'
            : 'HOLO-GLASS VENDING';
      ctx!.fillText(marqueeTitle, mqX + mqW / 2, mqY + mqH / 2 + 2);

      // INTERIOR GLASS DISPLAY CHAMBER (LEFT 70%) + PAYMENT CONSOLE (RIGHT 30%)
      const glassX = cabX + 18;
      const glassY = mqY + mqH + 12;
      const glassW = Math.round((cabW - 46) * 0.71);
      const glassH = cabH - 178;
      const panelX = glassX + glassW + 12;
      const panelW = cabX + cabW - 18 - panelX;

      // Dark illuminated showcase interior
      const intGrad = ctx!.createLinearGradient(glassX, glassY, glassX, glassY + glassH);
      intGrad.addColorStop(0, style === 'vacuum' ? '#0c2340' : '#120e30');
      intGrad.addColorStop(1, '#09071d');
      ctx!.fillStyle = intGrad;
      ctx!.beginPath();
      ctx!.roundRect(glassX, glassY, glassW, glassH, 12);
      ctx!.fill();

      // Glowing white/cyan interior side LED tubes
      ctx!.fillStyle = style === 'vacuum' ? 'rgba(103, 232, 249, 0.7)' : 'rgba(254, 249, 195, 0.65)';
      ctx!.fillRect(glassX + 3, glassY + 8, 3.5, glassH - 16);
      ctx!.fillRect(glassX + glassW - 6.5, glassY + 8, 3.5, glassH - 16);

      // Compute 4x4 Mystery Shelf Grid
      const cellW = (glassW - 22) / COLS;
      const cellH = (glassH - 18) / ROWS;
      const slots: Array<{ idx: number; x: number; y: number; w: number; h: number }> = [];

      // Digital Touchscreen Roulette stepping
      if (style === 'digital' && anim.phase === 'dispense') {
        anim.rouletteTick += dt * (18 - Math.min(11, anim.phaseTime * 7));
        if (anim.phaseTime < 1.05) {
          anim.rouletteIdx = Math.floor(anim.rouletteTick) % (ROWS * COLS);
        } else {
          anim.rouletteIdx = anim.targetRow * COLS + anim.targetCol;
        }
      }

      // Draw each of the 4 shelves + 16 colorful MYSTERY capsules/boxes
      for (let r = 0; r < ROWS; r++) {
        const shelfTop = glassY + 10 + r * cellH;
        const shelfBottom = shelfTop + cellH - 8;

        // Shelf metal ledge (for Spiral & Vacuum machines)
        if (style !== 'digital') {
          const ledgeG = ctx!.createLinearGradient(glassX + 10, shelfBottom, glassX + 10, shelfBottom + 7);
          ledgeG.addColorStop(0, style === 'vacuum' ? '#94a3b8' : '#e2e8f0');
          ledgeG.addColorStop(1, '#334155');
          ctx!.fillStyle = ledgeG;
          ctx!.fillRect(glassX + 10, shelfBottom, glassW - 20, 6);
        }

        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          const cx = glassX + 11 + c * cellW + cellW / 2;
          const cy = shelfTop + cellH * 0.44;
          slots.push({
            idx,
            x: glassX + 11 + c * cellW,
            y: shelfTop,
            w: cellW,
            h: cellH,
          });

          const isSelected = selectedSlotRef.current === idx;
          const isTarget = anim.targetRow === r && anim.targetCol === c && anim.phase !== 'idle';
          const isRouletteLit = style === 'digital' && anim.phase === 'dispense' && anim.rouletteIdx === idx;

          // Digital touchscreen glowing tiles
          if (style === 'digital') {
            ctx!.fillStyle = isRouletteLit
              ? 'rgba(251, 191, 36, 0.35)'
              : isSelected
                ? 'rgba(34, 211, 238, 0.25)'
                : 'rgba(139, 92, 246, 0.14)';
            ctx!.strokeStyle = isRouletteLit
              ? '#fde047'
              : isSelected
                ? '#22d3ee'
                : 'rgba(167, 139, 250, 0.28)';
            ctx!.lineWidth = isRouletteLit || isSelected ? 2.2 : 1;
            ctx!.beginPath();
            ctx!.roundRect(glassX + 14 + c * cellW, shelfTop + 2, cellW - 6, cellH - 8, 8);
            ctx!.fill();
            ctx!.stroke();
          } else if (isSelected || (isTarget && anim.phase === 'dispense')) {
            ctx!.fillStyle = 'rgba(253, 224, 71, 0.18)';
            ctx!.beginPath();
            ctx!.roundRect(glassX + 14 + c * cellW, shelfTop + 2, cellW - 6, cellH - 10, 8);
            ctx!.fill();
          }

          // Slot label tag (A1-D4)
          ctx!.fillStyle = isSelected || isRouletteLit ? '#fde047' : '#94a3b8';
          ctx!.font = '800 9.5px "Inter", sans-serif';
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillText(`${ROW_LABELS[r]}${c + 1}`, cx, shelfBottom + 3);

          // Draw mystery pod (unless currently falling/emptied!)
          if (anim.emptySlot !== idx) {
            let pushScale = 1;
            let pushY = 0;
            if (style === 'spiral' && isTarget && anim.phase === 'dispense') {
              const frac = Math.min(1, anim.phaseTime / 1.25);
              pushScale = 1 + frac * 0.22;
              pushY = frac * 11;
            }
            const idleBob = style === 'digital' ? Math.sin(t * 3 + idx * 0.7) * 2.5 : 0;
            drawMysteryPod(
              cx,
              cy + pushY + idleBob,
              Math.min(cellW * 0.56, cellH * 0.62) * pushScale,
              idx,
              style === 'spiral' && isTarget && anim.phase === 'dispense' ? Math.sin(t * 22) * 0.1 : 0,
              isSelected || isRouletteLit
            );
          }

          // Rotating 3D metallic spiral coil right in front of shelf on Spiral Classic!
          if (style === 'spiral') {
            const spinPhase = isTarget && anim.phase === 'dispense' ? anim.phaseTime * 11 : 0.4;
            drawHelicalSpiral(cx, shelfBottom - 10, cellW * 0.72, spinPhase, isTarget && anim.phase === 'dispense');
          }
        }
      }
      hitboxesRef.current.slots = slots;

      // ROBO-VACUUM: Chrome X/Y Gantry Rails + Motorized Suction Elevator Arm!
      if (style === 'vacuum') {
        const targetSlotX = glassX + 11 + anim.targetCol * cellW + cellW / 2;
        const targetSlotY = glassY + 10 + anim.targetRow * cellH + cellH * 0.46;
        const restX = glassX + glassW - 34;
        const restY = glassY + glassH - 22;

        let desiredX = restX;
        let desiredY = restY;
        let hasPodInBasket = false;

        if (anim.phase === 'dispense') {
          desiredX = targetSlotX;
          desiredY = targetSlotY + 14;
          anim.suction = anim.phaseTime > 0.65 ? Math.min(1, (anim.phaseTime - 0.65) / 0.4) : 0;
          if (anim.phaseTime > 1.15) {
            anim.emptySlot = anim.targetRow * COLS + anim.targetCol;
            hasPodInBasket = true;
          }
        } else if (anim.phase === 'fall') {
          desiredX = restX;
          desiredY = restY;
          anim.suction = Math.max(0, anim.suction - dt * 3);
          hasPodInBasket = anim.phaseTime < 0.92;
        } else {
          anim.suction = 0;
        }

        // Smooth servo interpolation
        anim.armX += (desiredX - anim.armX) * Math.min(1, dt * 6.5);
        anim.armY += (desiredY - anim.armY) * Math.min(1, dt * 6.5);
        if (anim.armX < glassX || anim.armX > glassX + glassW) anim.armX = restX;
        if (anim.armY < glassY || anim.armY > glassY + glassH) anim.armY = restY;

        // Horizontal chrome rail bar moving vertically
        const railG = ctx!.createLinearGradient(0, anim.armY - 4, 0, anim.armY + 4);
        railG.addColorStop(0, '#e2e8f0');
        railG.addColorStop(0.5, '#ffffff');
        railG.addColorStop(1, '#475569');
        ctx!.fillStyle = railG;
        ctx!.fillRect(glassX + 6, anim.armY - 3, glassW - 12, 6);

        // Glowing cyan elevator basket carriage
        ctx!.fillStyle = '#0f172a';
        ctx!.strokeStyle = '#22d3ee';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.roundRect(anim.armX - 24, anim.armY - 12, 48, 22, 6);
        ctx!.fill();
        ctx!.stroke();

        // Pneumatic suction cup & glowing suction rings!
        if (anim.suction > 0.05) {
          ctx!.strokeStyle = '#67e8f9';
          ctx!.lineWidth = 4;
          ctx!.beginPath();
          ctx!.moveTo(anim.armX, anim.armY - 12);
          ctx!.lineTo(anim.armX, anim.armY - 12 - anim.suction * 16);
          ctx!.stroke();
          ctx!.strokeStyle = `rgba(34, 211, 238, ${0.85 * Math.abs(Math.sin(t * 14))})`;
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.arc(anim.armX, anim.armY - 14 - anim.suction * 16, 12 + Math.sin(t * 18) * 4, 0, Math.PI * 2);
          ctx!.stroke();
        }

        // Mystery pod riding smoothly inside the robotic elevator basket!
        if (hasPodInBasket) {
          drawMysteryPod(anim.armX, anim.armY - 10, 32, anim.podColorIdx, 0, true);
        }
      }

      // HOLO-GLASS: Plasma Tractor Beam Drop!
      if (style === 'digital' && anim.phase === 'fall') {
        const frac = Math.min(1, anim.phaseTime / 0.95);
        const startX = glassX + 11 + anim.targetCol * cellW + cellW / 2;
        const startY = glassY + 10 + anim.targetRow * cellH + cellH * 0.44;
        const endX = glassX + glassW / 2;
        const endY = glassY + glassH + 28;
        const px = startX + (endX - startX) * frac;
        const py = startY + (endY - startY) * frac;

        const beam = ctx!.createLinearGradient(px, startY, px, endY);
        beam.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
        beam.addColorStop(0.5, 'rgba(236, 72, 153, 0.35)');
        beam.addColorStop(1, 'rgba(52, 211, 153, 0.1)');
        ctx!.fillStyle = beam;
        ctx!.fillRect(px - 24, startY, 48, endY - startY);
        drawMysteryPod(px, py, 36, anim.podColorIdx, frac * Math.PI * 4, true);
      }

      // SPIRAL CLASSIC: Real Gravity + Bounce Tumbling Capsule Physics!
      if (style === 'spiral' && anim.phase === 'fall') {
        if (anim.phaseTime < dt * 1.5) {
          anim.fallX = glassX + 11 + anim.targetCol * cellW + cellW / 2;
          anim.fallY = glassY + 10 + anim.targetRow * cellH + cellH * 0.5;
          anim.fallVx = (glassX + glassW * 0.5 - anim.fallX) * 0.55 + (Math.random() - 0.5) * 35;
          anim.fallVy = -55;
          anim.fallRot = 0;
          anim.fallVrot = (Math.random() > 0.5 ? 1 : -1) * 9.5;
        }
        anim.fallVy += 980 * dt;
        anim.fallX += anim.fallVx * dt;
        anim.fallY += anim.fallVy * dt;
        anim.fallRot += anim.fallVrot * dt;

        const binFloorY = glassY + glassH + 46;
        if (anim.fallY > binFloorY) {
          anim.fallY = binFloorY;
          anim.fallVy = -Math.abs(anim.fallVy) * 0.42;
          anim.fallVx *= 0.65;
          anim.fallVrot *= 0.6;
          if (anim.bounces < 2) {
            anim.bounces++;
            spawnCanvasBurst(anim.fallX, binFloorY, '#fde047', 12);
          }
        }
        drawMysteryPod(anim.fallX, anim.fallY, 38, anim.podColorIdx, anim.fallRot, true);
      }

      // REALISTIC CURVED GLASS SPECULAR REFLECTION OVER SHOWCASE
      ctx!.save();
      ctx!.beginPath();
      ctx!.roundRect(glassX, glassY, glassW, glassH, 12);
      ctx!.clip();
      const glare = ctx!.createLinearGradient(glassX, glassY, glassX + glassW * 0.7, glassY + glassH);
      glare.addColorStop(0, 'rgba(255,255,255,0.16)');
      glare.addColorStop(0.28, 'rgba(255,255,255,0.04)');
      glare.addColorStop(0.45, 'rgba(255,255,255,0)');
      glare.addColorStop(0.62, 'rgba(255,255,255,0.09)');
      glare.addColorStop(0.7, 'rgba(255,255,255,0)');
      ctx!.fillStyle = glare;
      ctx!.fillRect(glassX, glassY, glassW, glassH);
      ctx!.restore();

      ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx!.lineWidth = 2;
      ctx!.beginPath();
      ctx!.roundRect(glassX, glassY, glassW, glassH, 12);
      ctx!.stroke();

      // RIGHT PAYMENT & CONTROL CONSOLE
      ctx!.fillStyle = '#0d0c24';
      ctx!.beginPath();
      ctx!.roundRect(panelX, glassY, panelW, glassH, 12);
      ctx!.fill();
      ctx!.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx!.lineWidth = 1.5;
      ctx!.stroke();

      // Digital LED Screen Readout
      const lcdX = panelX + 9;
      const lcdY = glassY + 12;
      const lcdW = panelW - 18;
      const lcdH = 38;
      ctx!.fillStyle = '#041a14';
      ctx!.beginPath();
      ctx!.roundRect(lcdX, lcdY, lcdW, lcdH, 6);
      ctx!.fill();
      ctx!.strokeStyle = '#10b981';
      ctx!.lineWidth = 1.5;
      ctx!.stroke();
      ctx!.fillStyle = '#34d399';
      ctx!.font = '800 10px monospace';
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';
      const lcdLine =
        anim.phase === 'pay'
          ? 'CREDIT OK!'
          : anim.phase === 'dispense'
            ? `SLOT ${ROW_LABELS[anim.targetRow]}${anim.targetCol + 1}`
            : anim.phase === 'fall'
              ? 'DROPPING..'
              : anim.phase === 'ready'
                ? 'OPEN FLAP!'
                : anim.phase === 'crack'
                  ? 'UNBOXING!'
                  : selectedSlotRef.current !== null
                    ? `PICK ${ROW_LABELS[Math.floor(selectedSlotRef.current / COLS)]}${(selectedSlotRef.current % COLS) + 1}`
                    : 'MYSTERY ?';
      ctx!.fillText(lcdLine, lcdX + lcdW / 2, lcdY + lcdH / 2);

      // INTERACTIVE COIN SLOT (Spiral Classic) OR NFC CARD TAP PAD (Vacuum & Holo-Glass)
      const payX = panelX + 9;
      const payY = lcdY + lcdH + 14;
      const payW = panelW - 18;
      const payH = 104;
      hitboxesRef.current.payArea = { x: payX, y: payY, w: payW, h: payH };

      const payPulse = anim.phase === 'idle' ? 0.55 + 0.45 * Math.sin(t * 4) : 1;
      if (style === 'spiral') {
        // Gleaming Brushed Brass Quarter Coin Slot
        const brass = ctx!.createLinearGradient(payX, payY, payX + payW, payY + payH);
        brass.addColorStop(0, '#451a03');
        brass.addColorStop(0.5, '#78350f');
        brass.addColorStop(1, '#451a03');
        ctx!.fillStyle = brass;
        ctx!.beginPath();
        ctx!.roundRect(payX, payY, payW, payH, 10);
        ctx!.fill();
        ctx!.strokeStyle = `rgba(253, 224, 71, ${0.4 + payPulse * 0.5})`;
        ctx!.lineWidth = 2;
        ctx!.stroke();

        // Chrome coin entry plate + vertical slot
        const plateCx = payX + payW / 2;
        const plateCy = payY + 42;
        ctx!.fillStyle = '#e2e8f0';
        ctx!.beginPath();
        ctx!.arc(plateCx, plateCy, 22, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = '#64748b';
        ctx!.lineWidth = 2.5;
        ctx!.stroke();
        // Dark coin slit
        ctx!.fillStyle = '#09071a';
        ctx!.beginPath();
        ctx!.roundRect(plateCx - 3.5, plateCy - 13, 7, 26, 3);
        ctx!.fill();

        // Animated 3D Quarter flying into the brass coin slot during 'pay'!
        if (anim.phase === 'pay') {
          const pf = Math.min(1, anim.phaseTime / 0.65);
          const qx = plateCx + (1 - pf) * 65;
          const qy = plateCy + (1 - pf) * 48;
          const edgeScale = Math.max(0.18, 1 - pf * 0.82);
          ctx!.save();
          ctx!.translate(qx, qy);
          ctx!.scale(edgeScale, 1);
          const qg = ctx!.createRadialGradient(-4, -4, 2, 0, 0, 16);
          qg.addColorStop(0, '#fef08a');
          qg.addColorStop(0.7, '#f59e0b');
          qg.addColorStop(1, '#b45309');
          ctx!.fillStyle = qg;
          ctx!.beginPath();
          ctx!.arc(0, 0, 16, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.strokeStyle = '#fffbeb';
          ctx!.lineWidth = 2;
          ctx!.stroke();
          ctx!.restore();
          if (pf > 0.72) {
            ctx!.strokeStyle = '#fde047';
            ctx!.lineWidth = 2;
            ctx!.beginPath();
            ctx!.arc(plateCx, plateCy, 14 + (pf - 0.72) * 55, 0, Math.PI * 2);
            ctx!.stroke();
          }
        }

        ctx!.fillStyle = '#fef08a';
        ctx!.font = '800 9.5px "Inter", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.fillText('INSERT QUARTER', plateCx, payY + payH - 18);
      } else {
        // Glowing Contactless NFC Vibe Card Tap Pad
        const padGrad = ctx!.createLinearGradient(payX, payY, payX, payY + payH);
        padGrad.addColorStop(0, '#0f2942');
        padGrad.addColorStop(1, '#091529');
        ctx!.fillStyle = padGrad;
        ctx!.beginPath();
        ctx!.roundRect(payX, payY, payW, payH, 10);
        ctx!.fill();
        ctx!.strokeStyle = `rgba(34, 211, 238, ${0.4 + payPulse * 0.55})`;
        ctx!.lineWidth = 2;
        ctx!.stroke();

        const padCx = payX + payW / 2;
        const padCy = payY + 42;
        // NFC radio wave arcs
        for (let a = 1; a <= 3; a++) {
          ctx!.strokeStyle = `rgba(103, 232, 249, ${0.25 + a * 0.22})`;
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.arc(padCx, padCy + 8, a * 8, Math.PI * 1.2, Math.PI * 1.8);
          ctx!.stroke();
        }

        // Animated Holographic Vibe Member Card gliding in & tapping pad during 'pay'!
        if (anim.phase === 'pay') {
          const pf = Math.min(1, anim.phaseTime / 0.55);
          const tapX = padCx + (1 - Math.sin(pf * Math.PI * 0.5)) * 70;
          const tapY = padCy + (1 - pf) * 18;
          ctx!.save();
          ctx!.translate(tapX, tapY);
          ctx!.rotate(-0.18 + pf * 0.14);
          const cg = ctx!.createLinearGradient(-26, -16, 26, 16);
          cg.addColorStop(0, '#ec4899');
          cg.addColorStop(0.5, '#38bdf8');
          cg.addColorStop(1, '#fbbf24');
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
        ctx!.font = '800 9.5px "Inter", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.fillText('TAP VIBE CARD', padCx, payY + payH - 18);
      }

      // Decorative Illuminated Mini Keypad below Coin/NFC area
      const kpY = payY + payH + 14;
      const kpSize = Math.min(20, (panelW - 26) / 3);
      for (let kr = 0; kr < 4; kr++) {
        for (let kc = 0; kc < 3; kc++) {
          const kx = panelX + 11 + kc * (kpSize + 4);
          const ky = kpY + kr * (kpSize * 0.8 + 4);
          if (ky + kpSize > glassY + glassH - 12) continue;
          ctx!.fillStyle = (kr + kc + Math.floor(t * 2)) % 5 === 0 ? 'rgba(56, 189, 248, 0.35)' : '#1e293b';
          ctx!.beginPath();
          ctx!.roundRect(kx, ky, kpSize, kpSize * 0.72, 4);
          ctx!.fill();
        }
      }

      // BOTTOM ILLUMINATED PICKUP CHUTE & SWINGING ACRYLIC FLAP
      const chuteX = cabX + 24;
      const chuteY = glassY + glassH + 14;
      const chuteW = cabW - 48;
      const chuteH = cabY + cabH - 18 - chuteY;
      hitboxesRef.current.chuteArea = { x: chuteX, y: chuteY, w: chuteW, h: chuteH };

      // Recessed dark chute interior
      ctx!.fillStyle = '#050412';
      ctx!.beginPath();
      ctx!.roundRect(chuteX, chuteY, chuteW, chuteH, 12);
      ctx!.fill();

      // Glowing mystery capsule sitting inside the pickup bin when READY!
      if (anim.phase === 'ready') {
        const readyGlow = ctx!.createRadialGradient(
          chuteX + chuteW / 2,
          chuteY + chuteH / 2,
          8,
          chuteX + chuteW / 2,
          chuteY + chuteH / 2,
          chuteW * 0.45
        );
        readyGlow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        readyGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx!.fillStyle = readyGlow;
        ctx!.fillRect(chuteX, chuteY, chuteW, chuteH);
        drawMysteryPod(
          chuteX + chuteW / 2,
          chuteY + chuteH / 2 + 2,
          44,
          anim.podColorIdx,
          Math.sin(t * 7) * 0.12,
          true
        );
      }

      // Clear swinging acrylic PUSH door overlay
      const flapLift = anim.phase === 'ready' ? Math.abs(Math.sin(t * 5)) * 4 : anim.flapAngle * 14;
      ctx!.fillStyle =
        anim.phase === 'ready'
          ? 'rgba(253, 224, 71, 0.16)'
          : 'rgba(148, 163, 184, 0.14)';
      ctx!.strokeStyle =
        anim.phase === 'ready'
          ? `rgba(253, 224, 71, ${0.65 + 0.35 * Math.sin(t * 9)})`
          : 'rgba(255,255,255,0.22)';
      ctx!.lineWidth = anim.phase === 'ready' ? 3 : 2;
      ctx!.beginPath();
      ctx!.roundRect(chuteX + 4, chuteY + 4 - flapLift * 0.2, chuteW - 8, chuteH - 8, 9);
      ctx!.fill();
      ctx!.stroke();

      ctx!.fillStyle = anim.phase === 'ready' ? '#fef08a' : 'rgba(226, 232, 240, 0.55)';
      ctx!.font = anim.phase === 'ready' ? '900 15px "Plus Jakarta Sans", sans-serif' : '800 12px "Plus Jakarta Sans", sans-serif';
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';
      ctx!.fillText(
        anim.phase === 'ready'
          ? '>> CLICK TO PUSH OPEN & UNBOX! <<'
          : 'P U S H   P I C K U P   F L A P',
        chuteX + chuteW / 2,
        chuteY + chuteH / 2
      );

      // 3. DRAMATIC CENTER-STAGE MYSTERY CAPSULE CRACK-OPEN CLIMAX!
      if (anim.phase === 'crack') {
        const cf = Math.min(1, anim.phaseTime / 0.98);
        const beamPalette = RARITY_BEAM[anim.rarity];

        // Dim background dramatically
        ctx!.fillStyle = `rgba(6, 5, 22, ${0.4 + cf * 0.45})`;
        ctx!.fillRect(0, 0, w, h);

        // Spinning rarity light god-rays behind the vibrating capsule!
        ctx!.save();
        ctx!.translate(w / 2, h / 2);
        ctx!.rotate(t * (1.8 + cf * 4));
        const rayCount = 12;
        for (let i = 0; i < rayCount; i++) {
          ctx!.rotate((Math.PI * 2) / rayCount);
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

        // Oversized mystery capsule shaking & cracking open!
        const shakeX = Math.sin(t * (32 + cf * 45)) * (4 + cf * 11);
        const shakeY = Math.cos(t * (28 + cf * 40)) * (3 + cf * 7);
        const popScale = 1 + cf * 0.35;
        drawMysteryPod(
          w / 2 + shakeX,
          h / 2 + shakeY,
          112 * popScale,
          anim.podColorIdx,
          Math.sin(t * 25) * 0.14 * (0.4 + cf),
          true,
          cf,
          beamPalette.main
        );

        // Flash peak right before reveal!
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
        const alpha = 1 - p.life / p.maxLife;
        ctx!.save();
        ctx!.globalAlpha = alpha;
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.rot);
        ctx!.fillStyle = p.color;
        if (p.ribbon) {
          ctx!.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        } else {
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

  // Vault explorer filtering (cleanly placed below the Vending Machine centerpiece)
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
        sprite.tagline.toLowerCase().includes(term) ||
        sprite.accessoryLabel.toLowerCase().includes(term) ||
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

  const activeStyleMeta = MACHINE_STYLES.find((m) => m.id === machineStyle) ?? MACHINE_STYLES[0];
  const isBusy = phase === 'pay' || phase === 'dispense' || phase === 'fall' || phase === 'crack';

  return (
    <div className="space-y-8">
      {/* ================================================================= */}
      {/* 1. FULL-WIDTH CENTERPIECE HD CANVAS MYSTERY VENDING STAGE         */}
      {/* ================================================================= */}
      <section
        aria-label="Interactive Mystery Vending Machine Stage"
        className="cabinet-frame relative overflow-hidden rounded-3xl"
      >
        {/* Top Machine Switcher & Wallet Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-300/20 bg-[#191642]/95 px-4 py-3.5 sm:px-6">
          {/* Switch between all 3 iconic physical vending machines */}
          <div className="flex flex-wrap items-center gap-2">
            {MACHINE_STYLES.map((m) => {
              const active = m.id === machineStyle;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isBusy || phase === 'ready'}
                  onClick={() => {
                    setMachineStyle(m.id);
                    if (phase === 'reveal') handleResetForAnother();
                  }}
                  className={`btn-arcade rounded-xl px-3.5 py-2 text-xs disabled:opacity-60 ${
                    active ? m.activeClass : 'btn-arcade-indigo'
                  }`}
                >
                  <span>{m.name}</span>
                  <span className="hidden text-[10px] font-semibold opacity-80 sm:inline">
                    &middot; {m.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Wallet & Sound Bar */}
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
                className="btn-arcade btn-arcade-cyan rounded-xl px-3 py-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+25 Free</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute vending machine audio' : 'Mute vending machine audio'}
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

        {/* LIVE 60FPS HD CANVAS STAGE WITH DRAMATIC SURPRISE REVEAL OVERLAY */}
        <div className="relative h-[500px] w-full select-none sm:h-[560px]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="block h-full w-full cursor-pointer"
            aria-label="Interactive Mystery Vending Machine — click a mystery capsule, coin slot, card pad, or pickup flap"
          />

          {/* SURPRISE LIVING SPRITE REVEAL OVERLAY (ONLY APPEARS AFTER CRACK-OPEN!) */}
          {phase === 'reveal' && pendingReveal && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#09071d]/80 p-4 backdrop-blur-md">
              <div className="animate-reveal-pop relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-300/65 bg-gradient-to-b from-[#251f5c] via-[#181542] to-[#110e30] p-6 text-center shadow-2xl shadow-black/80">
                <div
                  className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl"
                  style={{ backgroundColor: RARITY_BEAM[pendingReveal.sprite.rarity].glow }}
                  aria-hidden="true"
                />

                <div className="relative">
                  <div className="flex items-center justify-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider ${
                        RARITY_CONFIG[pendingReveal.sprite.rarity].badgeClass
                      }`}
                    >
                      {RARITY_CONFIG[pendingReveal.sprite.rarity].label}
                      {pendingReveal.isNew ? ' · NEW DISCOVERY!' : ` · +${pendingReveal.refund} REFUND`}
                    </span>
                    <span className="text-xs font-extrabold tabular-nums text-indigo-200">
                      {formatNum(pendingReveal.sprite.number)}
                    </span>
                  </div>

                  {/* Giant Living Animated Sprite Pedestal */}
                  <div className="mx-auto mt-4 flex h-36 w-36 items-center justify-center rounded-full border-2 border-white/25 bg-gradient-to-b from-white/15 to-transparent shadow-2xl">
                    <SpriteAvatar sprite={pendingReveal.sprite} className="h-28 w-28" label />
                  </div>

                  <h2 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {pendingReveal.sprite.name}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-indigo-200/90 sm:text-sm">
                    {getSeriesMeta(pendingReveal.sprite.series).name} &middot;{' '}
                    {pendingReveal.sprite.accessoryLabel}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">{pendingReveal.sprite.tagline}</p>

                  {/* Joyful Next-Step Buttons */}
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <a
                      href="/world"
                      className="btn-arcade btn-arcade-mint rounded-xl px-4 py-2.5 text-xs sm:text-sm"
                    >
                      <Globe2 className="h-4 w-4" aria-hidden="true" />
                      <span>Meet in Sprite World</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleEquip(pendingReveal.sprite.id)}
                      disabled={wallet?.equippedSpriteId === pendingReveal.sprite.id}
                      className="btn-arcade btn-arcade-indigo rounded-xl px-4 py-2.5 text-xs disabled:opacity-65 sm:text-sm"
                    >
                      <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                      <span>
                        {wallet?.equippedSpriteId === pendingReveal.sprite.id
                          ? 'Equipped'
                          : 'Equip Avatar'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetForAnother}
                    className="btn-arcade btn-arcade-gold mt-3 w-full rounded-xl px-4 py-2.5 text-sm"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Vend Another Mystery Capsule!</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Tactile Control Deck (Primary Vend / Open Flap CTA + Optional Mystery Mix) */}
        <div className="border-t border-indigo-300/20 bg-[#17143c]/96 px-4 py-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            {/* Status + Mystery Mix Selector (Always Random!) */}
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
                  aria-label="Choose mystery capsule pool"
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
                  50 Tokens &middot; Dupes +{DUPLICATE_REFUND}
                </span>
              </div>
            </div>

            {/* Giant Tactile 3D Arcade Action Button */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {phase === 'ready' ? (
                <button
                  type="button"
                  onClick={handleOpenPickupFlap}
                  className="btn-arcade btn-arcade-gold animate-bounce rounded-2xl px-7 py-3.5 text-sm sm:text-base"
                >
                  <Gift className="h-5 w-5" aria-hidden="true" />
                  <span>PUSH OPEN PICKUP FLAP &amp; UNBOX!</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isBusy || !canAfford}
                  onClick={() => startVend()}
                  className={`btn-arcade rounded-2xl px-7 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:text-base ${
                    isFreeStarter ? 'btn-arcade-mint' : 'btn-arcade-gold'
                  }`}
                >
                  {machineStyle === 'spiral' ? (
                    <Coins className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span>
                    {isBusy
                      ? 'Vending Mystery Capsule...'
                      : isFreeStarter
                        ? `Use Free Welcome ${machineStyle === 'spiral' ? 'Quarter' : 'Tap'}!`
                        : `${activeStyleMeta.payment} (${CAPSULE_COST} Tokens)`}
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
      {/* 2. QUICK EARN TOKENS — CARNIVAL MIDWAY & ARCADE STRIP             */}
      {/* ================================================================= */}
      <section className="studio-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
              Need More Quarters? Win Free Tokens at the Carnival &amp; Arcade
            </h2>
            <p className="text-xs text-indigo-200/80">
              Every run pays out free Vibe Tokens straight into your wallet &mdash; Stacker Row 15 pays +100!
            </p>
          </div>
          <a
            href="/play"
            className="btn-arcade btn-arcade-cyan rounded-xl px-3.5 py-2 text-xs"
          >
            <span>All 19 Games</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {earnGames.map((game) => (
            <a
              key={game.id}
              href={`/play/${game.id}`}
              className="group flex items-center justify-between gap-2 rounded-xl border border-indigo-300/20 bg-[#121032]/90 px-3.5 py-2.5 text-xs font-bold text-indigo-100 transition hover:-translate-y-0.5 hover:border-amber-300/60 hover:bg-[#1c194a] hover:text-amber-200"
            >
              <span className="truncate">{game.title}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-300 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. FREE WEEKLY FRIDAY DROP BANNER                                 */}
      {/* ================================================================= */}
      <WeeklyDropBanner
        onSpinWeekly={() => {
          setMysteryPool('club');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* ================================================================= */}
      {/* 4. FULL 3,600-SPRITE COLLECTION VAULT (CLEANLY BELOW MACHINE)     */}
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
              {equippedSprite
                ? `Active Header Avatar: ${equippedSprite.name} (${formatNum(equippedSprite.number)})`
                : 'Vend mystery capsules above to discover living sprites and bring them home to Sprite World!'}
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
              placeholder="Search axolotl, shiba, boba, wizard, crown..."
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

            return (
              <div
                key={sprite.id}
                className={`flex flex-col items-center justify-between rounded-2xl border p-3 text-center transition ${
                  equipped
                    ? 'border-emerald-300 bg-emerald-500/18 shadow-lg shadow-emerald-500/20'
                    : owned
                      ? 'border-cyan-300/40 bg-[#1a1844] hover:-translate-y-0.5 hover:border-amber-300/60'
                      : 'border-indigo-300/12 bg-[#110f2d]/80 opacity-85'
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
                <span
                  className={`mt-1 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${rarity.badgeClass}`}
                >
                  {rarity.label}
                </span>

                {owned && (
                  <button
                    type="button"
                    onClick={() => handleEquip(sprite.id)}
                    disabled={equipped}
                    className={`mt-2 w-full rounded-lg px-2 py-1 text-[10.5px] font-extrabold transition ${
                      equipped
                        ? 'bg-emerald-400 text-slate-950'
                        : 'border border-indigo-300/25 bg-[#100d2a] text-indigo-100 hover:border-emerald-300 hover:text-emerald-300'
                    }`}
                  >
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Pagination */}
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
