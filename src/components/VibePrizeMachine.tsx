import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  CreditCard,
  Globe2,
  Lock,
  Play,
  Search,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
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

export interface EarnGameLink {
  id: string;
  title: string;
}

interface Props {
  earnGames?: EarnGameLink[];
}

type VendPhase = 'idle' | 'paying' | 'moving' | 'coiling' | 'delivering' | 'ready_flap' | 'revealed';

const PAGE_SIZE = 24;
const VALID_SERIES = new Set<string>(SPRITE_SERIES.map((s) => s.id));
const RARITY_ORDER: SpriteRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

const SLOT_CODES = [
  'A1', 'A2', 'A3',
  'B1', 'B2', 'B3',
  'C1', 'C2', 'C3',
  'D1', 'D2', 'D3',
] as const;

function formatSpriteNumber(num: number): string {
  return `#${String(num).padStart(4, '0')}`;
}

function SpiralCoilSvg({ spinning, accent }: { spinning: boolean; accent: string }) {
  return (
    <svg viewBox="0 0 40 16" className="h-3.5 w-9 shrink-0" aria-hidden="true">
      <g
        style={{
          transformOrigin: '20px 8px',
          transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
          transform: spinning ? 'rotate(360deg) scaleX(1.12)' : 'rotate(0deg)',
        }}
      >
        <ellipse cx="10" cy="8" rx="4.5" ry="5.5" fill="none" stroke="#64748b" strokeWidth="1.6" />
        <ellipse cx="17" cy="8" rx="4.5" ry="5.5" fill="none" stroke="#94a3b8" strokeWidth="1.6" />
        <ellipse cx="24" cy="8" rx="4.5" ry="5.5" fill="none" stroke="#cbd5e1" strokeWidth="1.6" />
        <ellipse cx="30" cy="8" rx="4.5" ry="5.5" fill="none" stroke={spinning ? accent : '#e2e8f0'} strokeWidth="1.8" />
      </g>
    </svg>
  );
}

export default function VibePrizeMachine({ earnGames = [] }: Props) {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [muted, setMuted] = useState(false);
  const [machineSeries, setMachineSeries] = useState<SpriteSeriesId | 'all'>('all');
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<'coin' | 'card'>('coin');
  const [phase, setPhase] = useState<VendPhase>('idle');
  const [armPos, setArmPos] = useState<{ x: number; y: number }>({ x: 50, y: 92 });
  const [carryingPod, setCarryingPod] = useState<{ color: string; code: string } | null>(null);
  const [pendingDrop, setPendingDrop] = useState<{
    sprite: ArcadeSprite;
    isNew: boolean;
    refund: number;
  } | null>(null);
  const [lastDrop, setLastDrop] = useState<{
    sprite: ArcadeSprite;
    isNew: boolean;
    refund: number;
  } | null>(null);

  // Vault filters
  const [vaultSeries, setVaultSeries] = useState<SpriteSeriesId | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<SpriteRarity | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [statusMsg, setStatusMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [boostClaimed, setBoostClaimed] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setWallet(readWallet());
    try {
      const params = new URLSearchParams(window.location.search);
      const seriesParam = params.get('series');
      if (seriesParam && VALID_SERIES.has(seriesParam)) {
        const typed = seriesParam as SpriteSeriesId;
        setMachineSeries(typed);
        setVaultSeries(typed);
      }
      const todayKey = new Date().toISOString().slice(0, 10);
      setBoostClaimed(localStorage.getItem('vibearcade_token_boost_day') === todayKey);
    } catch {}

    const sync = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
      timersRef.current.forEach((t) => window.clearTimeout(t));
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [vaultSeries, rarityFilter, statusFilter, searchQuery]);

  function schedule(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }

  function playNotes(notes: Array<[number, number, number]>, type: OscillatorType = 'triangle') {
    if (muted || typeof window === 'undefined') return;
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
      const base = ctx.currentTime;
      for (const [freq, startOffset, dur] of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, base + startOffset);
        gain.gain.setValueAtTime(0.075, base + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, base + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(base + startOffset);
        osc.stop(base + startOffset + dur + 0.02);
      }
    } catch {}
  }

  // Build the 12 visible glass-shelf items based on selected machine series
  const shelfSlots = useMemo(() => {
    if (machineSeries === 'all') {
      return SPRITE_SERIES.map((ser, idx) => {
        const preview = getSpritesBySeries(ser.id)[idx % 15];
        return {
          code: SLOT_CODES[idx],
          seriesId: ser.id,
          label: ser.shortName,
          accent: ser.accent,
          preview,
        };
      });
    }
    const serMeta = getSeriesMeta(machineSeries);
    const list = getSpritesBySeries(machineSeries);
    return SLOT_CODES.map((code, idx) => {
      const preview = list[(idx * 17) % list.length];
      return {
        code,
        seriesId: machineSeries,
        label: preview ? preview.baseName.split(' ')[0] : serMeta.shortName,
        accent: preview ? preview.color : serMeta.accent,
        preview,
      };
    });
  }, [machineSeries]);

  function handleSelectMachineSeries(next: SpriteSeriesId | 'all') {
    if (phase !== 'idle' && phase !== 'revealed') return;
    setMachineSeries(next);
    setVaultSeries(next);
    setPhase('idle');
    setLastDrop(null);
    setPendingDrop(null);
    try {
      const url = new URL(window.location.href);
      if (next === 'all') url.searchParams.delete('series');
      else url.searchParams.set('series', next);
      window.history.replaceState({}, '', url.toString());
    } catch {}
  }

  function handleDailyClaim() {
    const res = claimDailyBonus();
    setWallet(res.wallet);
    if (res.claimed) {
      playNotes([
        [523.25, 0, 0.1],
        [659.25, 0.09, 0.12],
        [783.99, 0.18, 0.18],
      ]);
      setStatusMsg(`+${DAILY_BONUS_AMOUNT} Vibe Tokens added to your Arcade Card!`);
    } else {
      setStatusMsg('Daily bonus already claimed today — play Carnival booths for more!');
    }
  }

  function handleFreeBonus() {
    if (boostClaimed) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const updated = awardVibeTokens(50);
    setWallet(updated);
    setBoostClaimed(true);
    try {
      localStorage.setItem('vibearcade_token_boost_day', todayKey);
    } catch {}
    playNotes([
      [523.25, 0, 0.09],
      [659.25, 0.08, 0.1],
      [880, 0.16, 0.2],
    ]);
    setStatusMsg('+50 Free Arcade Tokens loaded — ready to vend a sprite!');
  }

  function startVend(slotIndex: number, method: 'coin' | 'card') {
    if (!wallet || (phase !== 'idle' && phase !== 'revealed')) return;
    const freeStarter = canClaimFreeStarter(wallet);
    if (!freeStarter && wallet.tokens < CAPSULE_COST) {
      setStatusMsg(
        `Need ${CAPSULE_COST - wallet.tokens} more Vibe Tokens — play Stacker, Claw Machine, or Coin Dozer!`
      );
      return;
    }

    const slot = shelfSlots[slotIndex] ?? shelfSlots[0];
    setSelectedSlot(slotIndex);
    setPayMethod(method);
    setLastDrop(null);
    setPendingDrop(null);
    setStatusMsg('');

    // Pre-roll atomically now so tokens deduct cleanly
    const targetSeries: SpriteSeriesId | 'all' =
      machineSeries === 'all' ? slot.seriesId : machineSeries;
    const result = spinCapsule(targetSeries, { freeStarter });
    if (!result.ok || !result.sprite) {
      setStatusMsg('Not enough Vibe Tokens.');
      return;
    }
    setWallet(result.wallet);

    const dropObj = {
      sprite: result.sprite,
      isNew: Boolean(result.isNew),
      refund: result.refund || 0,
    };
    setPendingDrop(dropObj);

    const col = slotIndex % 3;
    const row = Math.floor(slotIndex / 3);
    const targetX = col === 0 ? 17 : col === 1 ? 50 : 83;
    const targetY = row === 0 ? 13 : row === 1 ? 38 : row === 2 ? 63 : 87;

    // 1. Coin Clink / Card NFC Tap Beep
    setPhase('paying');
    if (method === 'coin') {
      playNotes(
        [
          [1480, 0, 0.06],
          [1980, 0.06, 0.09],
          [1320, 0.14, 0.08],
        ],
        'sine'
      );
    } else {
      playNotes(
        [
          [880, 0, 0.07],
          [1174, 0.09, 0.1],
        ],
        'sine'
      );
    }

    // 2. Motorized Robotic Elevator glides on X/Y tracks up to exact slot
    schedule(() => {
      setPhase('moving');
      setArmPos({ x: targetX, y: targetY });
      playNotes(
        [
          [190, 0, 0.14],
          [230, 0.15, 0.14],
          [270, 0.3, 0.14],
        ],
        'sawtooth'
      );
    }, 360);

    // 3. Spiral Coil Rotates + Vacuum Suction pulls the pod onto the arm!
    schedule(() => {
      setPhase('coiling');
      playNotes(
        [
          [420, 0, 0.06],
          [490, 0.12, 0.06],
          [560, 0.24, 0.08],
        ],
        'triangle'
      );
    }, 980);

    // 4. Arm descends smoothly carrying glowing pod to the bottom delivery chute!
    schedule(() => {
      setCarryingPod({ color: slot.accent, code: slot.code });
      setPhase('delivering');
      setArmPos({ x: 50, y: 95 });
      playNotes(
        [
          [320, 0, 0.12],
          [240, 0.14, 0.14],
        ],
        'triangle'
      );
    }, 1520);

    // 5. THUNK into clear acrylic pickup flap — ready to push open!
    schedule(() => {
      setCarryingPod(null);
      setPhase('ready_flap');
      playNotes(
        [
          [140, 0, 0.12],
          [523.25, 0.1, 0.1],
          [659.25, 0.18, 0.14],
        ],
        'triangle'
      );
    }, 2050);
  }

  function handleOpenPickupFlap() {
    if (phase !== 'ready_flap' || !pendingDrop) return;
    setLastDrop(pendingDrop);
    setPendingDrop(null);
    setPhase('revealed');
    if (pendingDrop.sprite.rarity === 'mythic') {
      playNotes([
        [523.25, 0, 0.09],
        [659.25, 0.08, 0.09],
        [783.99, 0.16, 0.1],
        [1046.5, 0.25, 0.14],
        [1318.51, 0.38, 0.34],
      ]);
    } else if (pendingDrop.sprite.rarity === 'legendary' || pendingDrop.sprite.rarity === 'epic') {
      playNotes([
        [523.25, 0, 0.1],
        [659.25, 0.1, 0.1],
        [783.99, 0.2, 0.12],
        [1046.5, 0.32, 0.3],
      ]);
    } else {
      playNotes([
        [440, 0, 0.1],
        [587.33, 0.1, 0.12],
        [783.99, 0.2, 0.18],
      ]);
    }
  }

  function handleEquip(spriteId: string) {
    const updated = equipSprite(spriteId);
    setWallet(updated);
    setStatusMsg('Equipped as your live animated header avatar.');
  }

  async function handleShareCollection() {
    if (!wallet || typeof window === 'undefined') return;
    const unlockedIds = Object.keys(wallet.unlocked);
    const equipped = getSpriteById(wallet.equippedSpriteId);
    const text = `My VibeArcade Sprite Vault: ${unlockedIds.length.toLocaleString()}/${ARCADE_SPRITES.length.toLocaleString()} Living Sprites unlocked!${
      equipped ? ` Avatar: ${equipped.name} (${formatSpriteNumber(equipped.number)})` : ''
    }\nPlay carnival games & pull the Vending Machine: ${window.location.origin}/prizes`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {}
  }

  const unlockedCount = wallet ? Object.keys(wallet.unlocked).length : 0;
  const equippedSprite = getSpriteById(wallet?.equippedSpriteId);
  const dailyAvailable = wallet ? canClaimDailyBonus(wallet) : false;
  const isFreeStarter = canClaimFreeStarter(wallet);
  const busy = phase !== 'idle' && phase !== 'revealed';
  const activeSlot = shelfSlots[selectedSlot] ?? shelfSlots[0];
  const perSeriesTotal = ARCADE_SPRITES.length / SPRITE_SERIES.length;

  const lcdText =
    phase === 'paying'
      ? payMethod === 'coin'
        ? 'QUARTER ACCEPTED!'
        : 'VIBE CARD APPROVED'
      : phase === 'moving'
        ? `ARM LOCKING ${activeSlot.code}...`
        : phase === 'coiling'
          ? `VACUUM PULL ${activeSlot.code}...`
          : phase === 'delivering'
            ? 'DELIVERING TO CHUTE'
            : phase === 'ready_flap'
              ? 'PUSH FLAP TO COLLECT!'
              : phase === 'revealed' && lastDrop
                ? `WON ${formatSpriteNumber(lastDrop.sprite.number)}!`
                : isFreeStarter
                  ? 'FREE STARTER READY'
                  : `SLOT ${activeSlot.code} · 50 TOKENS`;

  const unlockedBySeries = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!wallet) return counts;
    for (const id of Object.keys(wallet.unlocked)) {
      const sp = getSpriteById(id);
      if (sp) counts[sp.series] = (counts[sp.series] || 0) + 1;
    }
    return counts;
  }, [wallet]);

  const filteredSprites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARCADE_SPRITES.filter((s) => {
      if (vaultSeries !== 'all' && s.series !== vaultSeries) return false;
      if (rarityFilter !== 'all' && s.rarity !== rarityFilter) return false;
      const owned = Boolean(wallet?.unlocked[s.id]);
      if (statusFilter === 'unlocked' && !owned) return false;
      if (statusFilter === 'locked' && owned) return false;
      if (q) {
        const numStr = formatSpriteNumber(s.number);
        const matches =
          s.name.toLowerCase().includes(q) ||
          s.baseName.toLowerCase().includes(q) ||
          s.edition.toLowerCase().includes(q) ||
          s.accessoryLabel.toLowerCase().includes(q) ||
          s.propLabel.toLowerCase().includes(q) ||
          s.tagline.toLowerCase().includes(q) ||
          numStr.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [vaultSeries, rarityFilter, statusFilter, searchQuery, wallet]);

  const totalPages = Math.max(1, Math.ceil(filteredSprites.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageSprites = filteredSprites.slice(pageStart, pageStart + PAGE_SIZE);

  return (
    <div className="space-y-6">
      <WeeklyDropBanner onSpinWeekly={() => handleSelectMachineSeries('club')} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: TACTILE GLASS-FRONT ROBOTIC-ARM + SPIRAL COIL VENDING MACHINE */}
        <section className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-white/[0.12] bg-gradient-to-b from-[#131b30] via-[#0d1424] to-[#080c16] shadow-2xl shadow-black/60">
            {/* Illuminated Top Marquee */}
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0a1020] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" aria-hidden="true" />
                <span className="font-display text-sm font-extrabold tracking-wider uppercase text-white">
                  Vibe Vending <span className="text-emerald-400">3600</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/12 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-amber-200">
                  <Coins className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  <span>{wallet ? wallet.tokens.toLocaleString() : '60'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute vending sound effects' : 'Mute vending sound effects'}
                  className="rounded-lg border border-white/[0.08] bg-[#080c14] p-1 text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-500" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
                </button>
              </div>
            </div>

            {/* Machine Stock Series Picker */}
            <div className="border-b border-white/[0.06] bg-[#0a0f1d] px-3.5 py-2.5">
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSelectMachineSeries('all')}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition ${
                    machineSeries === 'all'
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:text-white'
                  }`}
                >
                  <span>Mix All 12</span>
                </button>
                {SPRITE_SERIES.map((series) => (
                  <button
                    key={series.id}
                    type="button"
                    disabled={busy}
                    onClick={() => handleSelectMachineSeries(series.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition ${
                      machineSeries === series.id
                        ? 'border-white/30 bg-white/14 text-white'
                        : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: series.accent }} />
                    <span>{series.shortName}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* MAIN CABINET BODY: Left Backlit Glass Shelves + Right Payment/Keypad Bezel */}
            <div className="grid grid-cols-12 gap-2.5 p-3.5">
              {/* Backlit Glass Showcase (8 cols) */}
              <div className="relative col-span-8 overflow-hidden rounded-xl border border-cyan-300/20 bg-[#060a13] p-2 shadow-inner">
                {/* Subtle diagonal glass reflection */}
                <div
                  className="pointer-events-none absolute inset-0 z-20"
                  style={{
                    background:
                      'linear-gradient(125deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 38%, rgba(56,189,248,0.03) 100%)',
                  }}
                  aria-hidden="true"
                />

                {/* 4x3 Illuminated Spiral Shelves */}
                <div className="relative z-10 grid grid-cols-3 gap-1.5">
                  {shelfSlots.map((slot, idx) => {
                    const isSel = selectedSlot === idx;
                    const isCoilingThis = phase === 'coiling' && isSel;
                    const isEmptyThis = (phase === 'delivering' || phase === 'ready_flap') && isSel;

                    return (
                      <button
                        key={slot.code}
                        type="button"
                        disabled={busy}
                        onClick={() => setSelectedSlot(idx)}
                        className={`group relative flex flex-col items-center justify-between rounded-lg border p-1.5 text-center transition ${
                          isSel
                            ? 'border-emerald-400/70 bg-emerald-500/10 shadow-[0_0_12px_rgba(52,211,153,0.18)]'
                            : 'border-white/[0.06] bg-[#0c1222]/90 hover:border-white/25'
                        }`}
                      >
                        {/* Backlit Pod / Capsule sitting in coil */}
                        <div
                          className={`relative flex h-10 w-10 items-center justify-center transition-all duration-300 ${
                            isEmptyThis
                              ? 'scale-50 opacity-0'
                              : isCoilingThis
                                ? 'translate-y-1 scale-110'
                                : 'group-hover:-translate-y-0.5'
                          }`}
                        >
                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 shadow-md"
                            style={{
                              background: `radial-gradient(circle at 35% 30%, ${slot.accent}55, #0a1020 85%)`,
                              boxShadow: isSel ? `0 0 14px ${slot.accent}55` : undefined,
                            }}
                          >
                            {slot.preview && (
                              <SpriteAvatar
                                sprite={slot.preview}
                                className="h-7 w-7 opacity-85"
                                animate={isSel}
                              />
                            )}
                          </div>
                        </div>

                        {/* Metal Spiral Coil */}
                        <SpiralCoilSvg spinning={isCoilingThis} accent={slot.accent} />

                        {/* Shelf Price/Code Strip */}
                        <div className="mt-0.5 flex w-full items-center justify-between rounded bg-[#070b14] px-1 py-0.5 text-[8.5px] font-mono font-bold">
                          <span className={isSel ? 'text-emerald-300' : 'text-slate-400'}>{slot.code}</span>
                          <span className="truncate text-slate-500">{slot.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Motorized X/Y Robotic Vacuum-Arm Elevator Track Overlay */}
                {(phase === 'moving' || phase === 'coiling' || phase === 'delivering') && (
                  <div className="pointer-events-none absolute inset-0 z-30">
                    {/* Horizontal Aluminum Gantry Rail */}
                    <div
                      className="absolute left-0 right-0 h-1.5 bg-gradient-to-r from-slate-700 via-cyan-300/70 to-slate-700 shadow-[0_0_10px_#22d3ee]"
                      style={{
                        top: `${armPos.y}%`,
                        transition: 'top 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                    {/* Robotic Vacuum Carriage */}
                    <div
                      className="absolute -ml-5 -mt-4 flex h-9 w-10 flex-col items-center justify-center rounded-lg border border-cyan-300 bg-[#0c162b]/95 shadow-[0_0_18px_rgba(34,211,238,0.6)]"
                      style={{
                        left: `${armPos.x}%`,
                        top: `${armPos.y}%`,
                        transition: 'left 520ms cubic-bezier(0.22, 1, 0.36, 1), top 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          phase === 'coiling' ? 'animate-ping bg-amber-300' : 'bg-cyan-300'
                        }`}
                      />
                      {carryingPod && (
                        <span
                          className="mt-0.5 h-3.5 w-5 rounded border border-white/50"
                          style={{ backgroundColor: carryingPod.color }}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Bezel: LCD Screen, Coin Slot, Digital Card Tap & Keypad (4 cols) */}
              <div className="col-span-4 flex flex-col justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0a101e] p-2">
                {/* Green Matrix LCD Display */}
                <div className="rounded-lg border border-emerald-400/35 bg-[#041410] px-2 py-2 text-center font-mono text-[10px] font-bold leading-tight text-emerald-300 shadow-inner">
                  <div className="truncate">{lcdText}</div>
                </div>

                {/* Physical Quarter Coin Slot */}
                <button
                  type="button"
                  disabled={busy || (!isFreeStarter && (!wallet || wallet.tokens < CAPSULE_COST))}
                  onClick={() => startVend(selectedSlot, 'coin')}
                  className="group relative flex flex-col items-center rounded-xl border border-amber-400/40 bg-amber-400/10 p-2 text-center transition hover:bg-amber-400/20 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-amber-300 bg-[#080c14] shadow-inner">
                    <div
                      className={`h-4 w-1 rounded-full bg-amber-300 transition-transform duration-300 ${
                        phase === 'paying' && payMethod === 'coin' ? 'scale-y-0' : 'group-hover:scale-y-110'
                      }`}
                    />
                  </div>
                  <span className="mt-1 text-[10px] font-extrabold text-amber-200">
                    {isFreeStarter ? 'FREE STARTER' : 'DROP QUARTER'}
                  </span>
                  <span className="text-[9px] font-semibold text-amber-300/80">
                    {isFreeStarter ? '0 Tokens!' : `${CAPSULE_COST} Tokens`}
                  </span>
                </button>

                {/* Digital Vibe Card NFC Tap Reader */}
                <button
                  type="button"
                  disabled={busy || (!isFreeStarter && (!wallet || wallet.tokens < CAPSULE_COST))}
                  onClick={() => startVend(selectedSlot, 'card')}
                  className="group flex flex-col items-center rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-2 text-center transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <div
                    className={`flex items-center gap-1 rounded-md border border-cyan-300/40 bg-[#080c14] px-2 py-1 ${
                      phase === 'paying' && payMethod === 'card' ? 'ring-2 ring-emerald-400' : ''
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    <span className="font-mono text-[9px] font-bold text-cyan-200">TAP</span>
                  </div>
                  <span className="mt-1 text-[10px] font-bold text-cyan-200">VIBE CARD</span>
                </button>

                {/* Compact Keypad + Random */}
                <div className="space-y-1">
                  <div className="grid grid-cols-3 gap-1">
                    {SLOT_CODES.slice(0, 6).map((code, i) => (
                      <button
                        key={code}
                        type="button"
                        disabled={busy}
                        onClick={() => setSelectedSlot(i)}
                        className={`rounded py-0.5 font-mono text-[9px] font-bold transition ${
                          selectedSlot === i
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-[#131d33] text-slate-300 hover:text-white'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                    {SLOT_CODES.slice(6).map((code, i) => (
                      <button
                        key={code}
                        type="button"
                        disabled={busy}
                        onClick={() => setSelectedSlot(i + 6)}
                        className={`rounded py-0.5 font-mono text-[9px] font-bold transition ${
                          selectedSlot === i + 6
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-[#131d33] text-slate-300 hover:text-white'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={busy || (!isFreeStarter && (!wallet || wallet.tokens < CAPSULE_COST))}
                    onClick={() => startVend(Math.floor(Math.random() * SLOT_CODES.length), 'card')}
                    className="w-full rounded-lg bg-emerald-500 py-1.5 text-[10px] font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
                  >
                    SURPRISE ME
                  </button>
                </div>
              </div>
            </div>

            {/* BOTTOM DELIVERY CHUTE / CLEAR ACRYLIC PUSH FLAP + UNBOXING REVEAL */}
            <div className="border-t border-white/[0.08] bg-[#070b14] p-3.5">
              {phase === 'ready_flap' && pendingDrop ? (
                <button
                  type="button"
                  onClick={handleOpenPickupFlap}
                  className="flex w-full animate-pulse items-center justify-between rounded-xl border-2 border-emerald-400 bg-emerald-500/15 px-4 py-3.5 text-left shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-500/25"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300/60 bg-[#0b1324] text-lg font-black text-emerald-300">
                      ?
                    </span>
                    <div>
                      <div className="font-display text-sm font-extrabold text-white">
                        PRIZE DROPPED IN CHUTE!
                      </div>
                      <div className="text-xs font-medium text-emerald-300">
                        Click to push flap open &amp; unbox your sprite
                      </div>
                    </div>
                  </div>
                  <span className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950">
                    PUSH
                  </span>
                </button>
              ) : phase === 'revealed' && lastDrop ? (
                <div className="flex flex-col items-center rounded-xl border border-white/[0.1] bg-[#0d1424] p-4 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        RARITY_CONFIG[lastDrop.sprite.rarity].badgeClass
                      }`}
                    >
                      {RARITY_CONFIG[lastDrop.sprite.rarity].label} &middot;{' '}
                      {lastDrop.isNew ? 'NEW UNLOCK!' : `DUPE (+${lastDrop.refund} Tokens)`}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-300">
                      {formatSpriteNumber(lastDrop.sprite.number)}
                    </span>
                  </div>
                  <div
                    className="mt-3 flex h-24 w-24 items-center justify-center rounded-full border border-white/[0.12] bg-[#080c14]"
                    style={{
                      boxShadow: `0 0 36px ${RARITY_CONFIG[lastDrop.sprite.rarity].glow}`,
                    }}
                  >
                    <SpriteAvatar sprite={lastDrop.sprite} className="h-20 w-20" label />
                  </div>
                  <h2 className="mt-2.5 font-display text-lg font-extrabold text-white">
                    {lastDrop.sprite.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {getSeriesMeta(lastDrop.sprite.series).name} &middot; {lastDrop.sprite.tagline}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <a
                      href="/world"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Meet in Sprite World</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleEquip(lastDrop.sprite.id)}
                      disabled={wallet?.equippedSpriteId === lastDrop.sprite.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#080c14] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300 disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{wallet?.equippedSpriteId === lastDrop.sprite.id ? 'Avatar Active' : 'Equip Avatar'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b1120] px-4 py-3 text-xs text-slate-400">
                  <span className="font-mono font-bold uppercase tracking-wider text-slate-500">
                    [ PUSH PICKUP FLAP ]
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {busy ? 'Dispensing prize...' : 'Pick any slot A1–D3 & drop a quarter'}
                  </span>
                </div>
              )}

              {/* Free Token Buttons */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDailyClaim}
                  disabled={!dailyAvailable}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    dailyAvailable
                      ? 'border-amber-400/45 bg-amber-400/12 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                      : 'border-white/[0.06] bg-[#0a0f1c] text-slate-500'
                  }`}
                >
                  {dailyAvailable ? (
                    <>
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Daily +{DAILY_BONUS_AMOUNT}</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Daily Claimed</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleFreeBonus}
                  disabled={boostClaimed}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    !boostClaimed
                      ? 'border-cyan-400/35 bg-cyan-400/10 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-400/20'
                      : 'border-white/[0.06] bg-[#0a0f1c] text-slate-500'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{boostClaimed ? 'Bonus Claimed' : 'Free +50 Tokens'}</span>
                </button>
              </div>

              {statusMsg && (
                <p role="status" className="mt-2.5 text-center text-xs font-medium text-emerald-300">
                  {statusMsg}
                </p>
              )}

              <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[10.5px] tabular-nums text-slate-500">
                <span>Common 52% · Rare 28% · Epic 13% · Leg 5.5% · Mythic 1.5%</span>
                <span>Dupes +{DUPLICATE_REFUND}</span>
              </div>
            </div>
          </div>

          {/* Carnival & Arcade Token Earners */}
          {earnGames.length > 0 && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0e1422]/85 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Earn Free Tokens &mdash; Carnival &amp; Arcade
                </h2>
                <a
                  href="/play"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  <span>All 19 Games</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {earnGames.map((game) => (
                  <a
                    key={game.id}
                    href={`/games/${game.id}`}
                    className="group flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#080c14] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-300"
                  >
                    <Play
                      className="h-3 w-3 shrink-0 fill-emerald-400/80 text-emerald-400 transition group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span className="truncate">{game.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: 3,600 INDIVIDUALLY UNIQUE SPRITE VAULT */}
        <section className="lg:col-span-7">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0e1422]/90 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  {ARCADE_SPRITES.length.toLocaleString()}-Sprite Vault{' '}
                  <span className="font-normal tabular-nums text-slate-400">
                    ({unlockedCount.toLocaleString()}/{ARCADE_SPRITES.length.toLocaleString()})
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {equippedSprite
                    ? `Active Avatar: ${equippedSprite.name} (${formatSpriteNumber(equippedSprite.number)})`
                    : 'Every unlocked sprite moves into your Sprite World — click any unlocked sprite to equip.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/world"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
                >
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sprite World</span>
                </a>
                <button
                  type="button"
                  onClick={handleShareCollection}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#080c14] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-300"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied' : 'Share'}</span>
                </button>
              </div>
            </div>

            {/* 12 Series Tabs */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setVaultSeries('all')}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  vaultSeries === 'all'
                    ? 'border-emerald-400/50 bg-emerald-500 text-slate-950'
                    : 'border-white/[0.07] bg-[#080c14] text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                All ({ARCADE_SPRITES.length.toLocaleString()})
              </button>
              {SPRITE_SERIES.map((series) => {
                const active = vaultSeries === series.id;
                const ownedInSeries = unlockedBySeries[series.id] || 0;
                return (
                  <button
                    key={series.id}
                    type="button"
                    onClick={() => setVaultSeries(series.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-white/30 bg-white/15 text-white'
                        : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: series.accent }}
                      aria-hidden="true"
                    />
                    <span>{series.shortName}</span>
                    <span className="text-[10px] tabular-nums opacity-70">
                      {ownedInSeries}/{perSeriesTotal}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search + Rarity + Status */}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search boba, pizza, sword, guitar, wizard, #2401..."
                  aria-label="Search 3,600 sprites"
                  className="w-full rounded-lg border border-white/[0.08] bg-[#080c14] py-1.5 pl-8 pr-8 text-xs text-white placeholder-slate-500 outline-none transition focus:border-emerald-400/50"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear sprite search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={rarityFilter}
                  onChange={(e) => setRarityFilter(e.target.value as SpriteRarity | 'all')}
                  aria-label="Filter by rarity"
                  className="rounded-lg border border-white/[0.08] bg-[#080c14] px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none transition focus:border-emerald-400/50"
                >
                  <option value="all">All Rarities</option>
                  {RARITY_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {RARITY_CONFIG[r].label} ({RARITY_CONFIG[r].odds}%)
                    </option>
                  ))}
                </select>

                <div className="inline-flex rounded-lg border border-white/[0.07] bg-[#080c14] p-0.5 text-xs font-medium">
                  {(['all', 'unlocked', 'locked'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`rounded-md px-2 py-1 capitalize transition ${
                        statusFilter === tab
                          ? 'bg-emerald-500 font-semibold text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Grid */}
            {pageSprites.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-white/[0.1] bg-[#080c14]/70 px-4 py-10 text-center">
                <p className="text-sm font-semibold text-white">No sprites match those filters</p>
                <p className="mt-1 text-xs text-slate-400">
                  Clear your search or vend from the machine to hunt more unique sprites.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {pageSprites.map((sprite) => {
                  const count = wallet?.unlocked[sprite.id] || 0;
                  const owned = count > 0;
                  const isEquipped = wallet?.equippedSpriteId === sprite.id;
                  const rarity = RARITY_CONFIG[sprite.rarity];

                  return (
                    <button
                      key={sprite.id}
                      type="button"
                      disabled={!owned}
                      onClick={() => owned && handleEquip(sprite.id)}
                      title={
                        owned
                          ? `${sprite.name} — Click to equip as avatar`
                          : `${sprite.name} (${rarity.label}) — Vend from ${getSeriesMeta(sprite.series).name} to bring into Sprite World!`
                      }
                      className={`group relative flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                        isEquipped
                          ? 'border-emerald-400/70 bg-emerald-500/12 shadow-lg shadow-emerald-950/30'
                          : owned
                            ? 'border-white/[0.1] bg-[#090d16] hover:border-emerald-400/50'
                            : 'border-white/[0.05] bg-[#080c14]/75'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between text-[9px] font-semibold tabular-nums text-slate-500">
                        <span>{formatSpriteNumber(sprite.number)}</span>
                        {!owned ? (
                          <Lock className="h-2.5 w-2.5 text-slate-600" aria-hidden="true" />
                        ) : (
                          <span className="text-emerald-400">x{count}</span>
                        )}
                      </div>

                      <div className="mt-1 flex h-14 w-14 items-center justify-center">
                        <SpriteAvatar
                          sprite={sprite}
                          className="h-13 w-13 group-hover:scale-110"
                          animate={owned}
                          locked={!owned}
                        />
                      </div>

                      <div
                        className={`mt-1.5 w-full truncate text-[11px] font-semibold ${
                          owned ? 'text-white' : 'text-slate-400'
                        }`}
                      >
                        {sprite.name}
                      </div>

                      <span
                        className={`mt-1 rounded-full border px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide ${rarity.badgeClass}`}
                      >
                        {rarity.label}
                      </span>

                      {owned && (
                        <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-300">
                          {isEquipped ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Equipped</span>
                            </>
                          ) : (
                            <span>Equip</span>
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {filteredSprites.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs text-slate-400">
                <span className="tabular-nums">
                  Showing {pageStart + 1}&ndash;
                  {Math.min(pageStart + PAGE_SIZE, filteredSprites.length)} of{' '}
                  {filteredSprites.length.toLocaleString()} sprites
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#080c14] px-2.5 py-1 font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span className="px-2 font-semibold tabular-nums text-slate-300">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#080c14] px-2.5 py-1 font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
