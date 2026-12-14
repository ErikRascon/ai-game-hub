import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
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
  clubUrl?: string;
}

const PAGE_SIZE = 24;
const VALID_SERIES = new Set<string>(SPRITE_SERIES.map((s) => s.id));
const RARITY_ORDER: SpriteRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

function formatSpriteNumber(num: number): string {
  return `#${String(num).padStart(4, '0')}`;
}

function CapsuleOrbArt({ spinning, accent }: { spinning: boolean; accent: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`h-24 w-24 ${spinning ? 'animate-spin' : ''}`}
      style={{ animationDuration: spinning ? '700ms' : undefined }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="capGlowDyn" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.48" />
          <stop offset="65%" stopColor={accent} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#080c14" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="capTopDyn" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
        <linearGradient id="capBottomDyn" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#capGlowDyn)" />
      <circle cx="60" cy="60" r="42" fill="url(#capBottomDyn)" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
      <path d="M18 60 A42 42 0 0 1 102 60 Z" fill="url(#capTopDyn)" />
      <rect x="18" y="56" width="84" height="8" rx="3" fill="#080c14" />
      <circle cx="60" cy="60" r="11" fill="#0e1422" stroke={accent} strokeWidth="3" />
      <circle cx="60" cy="60" r="4" fill="#fbbf24" />
      <path d="M35 34 Q46 25 60 26" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function VibePrizeMachine({
  earnGames = [],
  clubUrl = '/sponsor#sprite-club',
}: Props) {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [machineSeries, setMachineSeries] = useState<SpriteSeriesId | 'all'>('all');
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
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [vaultSeries, rarityFilter, statusFilter, searchQuery]);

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
        gain.gain.setValueAtTime(0.08, base + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, base + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(base + startOffset);
        osc.stop(base + startOffset + dur + 0.02);
      }
    } catch {}
  }

  function handleSelectMachineSeries(next: SpriteSeriesId | 'all') {
    setMachineSeries(next);
    setVaultSeries(next);
    setLastDrop(null);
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
      setStatusMsg(`+${DAILY_BONUS_AMOUNT} Vibe Tokens claimed!`);
    } else {
      setStatusMsg('Daily bonus already claimed today — come back tomorrow!');
    }
  }

  function handleRewardedBoost() {
    if (boostClaimed) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const grant = () => {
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
      setStatusMsg('+50 Bonus Vibe Tokens unlocked — ready for a free capsule spin!');
    };

    const adBreakFn = (window as unknown as { adBreak?: (cfg: unknown) => void }).adBreak;
    if (typeof adBreakFn === 'function') {
      try {
        adBreakFn({
          type: 'reward',
          name: 'prizes-token-boost',
          beforeReward: (showAd: () => void) => showAd(),
          adViewed: grant,
          adDismissed: () => setStatusMsg('Ad dismissed before completion.'),
          adBreakDone: (info: { breakStatus?: string }) => {
            if (info && info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed') {
              grant();
            }
          },
        });
        return;
      } catch {}
    }
    grant();
  }

  function handleSpin(overrideSeries?: SpriteSeriesId | 'all') {
    if (spinning || !wallet) return;
    const targetSeries = overrideSeries ?? machineSeries;
    if (overrideSeries) {
      setMachineSeries(overrideSeries);
      setVaultSeries(overrideSeries);
    }
    if (wallet.tokens < CAPSULE_COST) {
      setStatusMsg(`Need ${CAPSULE_COST - wallet.tokens} more Vibe Tokens — play any game or feed sprites in Sprite World!`);
      return;
    }

    setSpinning(true);
    setStatusMsg('');
    playNotes([
      [260, 0, 0.08],
      [330, 0.12, 0.08],
      [390, 0.24, 0.08],
      [480, 0.36, 0.12],
    ]);

    window.setTimeout(() => {
      const result = spinCapsule(targetSeries);
      setWallet(result.wallet);
      setSpinning(false);

      if (result.ok && result.sprite) {
        setLastDrop({
          sprite: result.sprite,
          isNew: Boolean(result.isNew),
          refund: result.refund || 0,
        });
        if (result.sprite.rarity === 'mythic') {
          playNotes([
            [523.25, 0, 0.09],
            [659.25, 0.08, 0.09],
            [783.99, 0.16, 0.1],
            [1046.5, 0.25, 0.14],
            [1318.51, 0.38, 0.34],
          ]);
        } else if (result.sprite.rarity === 'legendary' || result.sprite.rarity === 'epic') {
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
    }, 640);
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
    const text = `My VibeArcade Sprite Vault: ${unlockedIds.length.toLocaleString()}/${ARCADE_SPRITES.length.toLocaleString()} Living Sprites collected!${
      equipped ? ` Avatar: ${equipped.name} (${formatSpriteNumber(equipped.number)})` : ''
    }\nVisit Sprite World & spin free capsules: ${window.location.origin}/world`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {}
  }

  const unlockedCount = wallet ? Object.keys(wallet.unlocked).length : 0;
  const equippedSprite = getSpriteById(wallet?.equippedSpriteId);
  const dailyAvailable = wallet ? canClaimDailyBonus(wallet) : false;

  const activeMachineMeta = machineSeries === 'all' ? null : getSeriesMeta(machineSeries);
  const activeAccent = activeMachineMeta ? activeMachineMeta.accent : '#34d399';
  const perSeriesTotal = ARCADE_SPRITES.length / SPRITE_SERIES.length;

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
      {/* Weekly Drop Countdown & Sprite Club Banner */}
      <WeeklyDropBanner
        clubUrl={clubUrl}
        onSpinWeekly={() => handleSelectMachineSeries('club')}
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Sticky Themed Capsule Machine + Quick-Play Token Earner */}
        <section className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0e1422]/95 p-5 shadow-2xl shadow-black/40 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold tabular-nums text-amber-200">
                <Coins className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>{wallet ? wallet.tokens.toLocaleString() : '60'} Vibe Tokens</span>
              </div>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#080c14] px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                )}
                <span>{muted ? 'Muted' : 'SFX'}</span>
              </button>
            </div>

            {/* 12 Series Capsule Selector */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Choose Capsule Machine</span>
                <span className="tabular-nums text-slate-500">
                  {machineSeries === 'all'
                    ? `${ARCADE_SPRITES.length.toLocaleString()} Pool`
                    : `${perSeriesTotal} Pool`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectMachineSeries('all')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    machineSeries === 'all'
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>All {ARCADE_SPRITES.length.toLocaleString()}</span>
                </button>
                {SPRITE_SERIES.map((series) => {
                  const active = machineSeries === series.id;
                  return (
                    <button
                      key={series.id}
                      type="button"
                      onClick={() => handleSelectMachineSeries(series.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-white/30 bg-white/14 text-white'
                          : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: series.accent }}
                        aria-hidden="true"
                      />
                      <span>{series.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Arcade Capsule Display Chamber */}
            <div
              className="mt-4 flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#080c14] px-5 py-6 text-center"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 35%, ${activeAccent}24, transparent 68%)`,
              }}
            >
              {lastDrop && !spinning ? (
                <div className="flex flex-col items-center">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        RARITY_CONFIG[lastDrop.sprite.rarity].badgeClass
                      }`}
                    >
                      {RARITY_CONFIG[lastDrop.sprite.rarity].label} &middot;{' '}
                      {lastDrop.isNew ? 'NEW' : `DUPE (+${lastDrop.refund} Tokens)`}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-300">
                      {formatSpriteNumber(lastDrop.sprite.number)}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                      {lastDrop.sprite.accessoryLabel}
                    </span>
                  </div>
                  <div
                    className="mt-3.5 flex h-28 w-28 items-center justify-center rounded-full border border-white/[0.1] bg-[#0e1422]"
                    style={{
                      boxShadow: `0 0 40px ${RARITY_CONFIG[lastDrop.sprite.rarity].glow}`,
                    }}
                  >
                    <SpriteAvatar sprite={lastDrop.sprite} className="h-24 w-24" label />
                  </div>
                  <h2 className="mt-3.5 font-display text-xl font-bold text-white">
                    {lastDrop.sprite.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {getSeriesMeta(lastDrop.sprite.series).name} &middot; {lastDrop.sprite.tagline}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEquip(lastDrop.sprite.id)}
                      disabled={wallet?.equippedSpriteId === lastDrop.sprite.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-65"
                    >
                      {wallet?.equippedSpriteId === lastDrop.sprite.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Equipped as Avatar</span>
                        </>
                      ) : (
                        <span>Equip as Avatar</span>
                      )}
                    </button>
                    <a
                      href="/world"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-300"
                    >
                      <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>See in Sprite World</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center py-1.5">
                  <div className="flex h-28 w-28 items-center justify-center">
                    <CapsuleOrbArt spinning={spinning} accent={activeAccent} />
                  </div>
                  <h2 className="mt-3 font-display text-lg font-bold text-white">
                    {spinning
                      ? 'Cranking Capsule...'
                      : activeMachineMeta
                        ? `${activeMachineMeta.name} Capsule`
                        : 'All-Series Mega Capsule'}
                  </h2>
                  <p className="mt-1 max-w-xs text-xs text-slate-400">
                    {activeMachineMeta
                      ? `${activeMachineMeta.tagline} (${perSeriesTotal} living drops)`
                      : `Spin across all 12 themed series to collect ${ARCADE_SPRITES.length.toLocaleString()} living sprites.`}
                  </p>
                </div>
              )}
            </div>

            {/* Primary Spin & Daily Check-in Actions */}
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleSpin()}
                disabled={spinning || !wallet || wallet.tokens < CAPSULE_COST}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {spinning
                    ? 'Opening Capsule...'
                    : activeMachineMeta
                      ? `Spin ${activeMachineMeta.shortName} Capsule (${CAPSULE_COST} Tokens)`
                      : `Spin Mega Capsule (${CAPSULE_COST} Tokens)`}
                </span>
              </button>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDailyClaim}
                  disabled={!dailyAvailable}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    dailyAvailable
                      ? 'border-amber-400/45 bg-amber-400/12 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                      : 'border-white/[0.06] bg-[#080c14] text-slate-500'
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
                  onClick={handleRewardedBoost}
                  disabled={boostClaimed}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    !boostClaimed
                      ? 'border-cyan-400/35 bg-cyan-400/10 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-400/20'
                      : 'border-white/[0.06] bg-[#080c14] text-slate-500'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{boostClaimed ? 'Boost Claimed' : 'Bonus +50 Tokens'}</span>
                </button>
              </div>
            </div>

            {statusMsg && (
              <p role="status" className="mt-3 text-center text-xs font-medium text-emerald-300">
                {statusMsg}
              </p>
            )}

            {/* Transparent Odds Disclosure */}
            <div className="mt-4 border-t border-white/[0.07] pt-4 text-[11px] text-slate-400">
              <div className="font-semibold text-slate-300">Drop Rates (Free Tokens Only)</div>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                <span>Common 52%</span>
                <span className="text-cyan-300">Rare 28%</span>
                <span className="text-violet-300">Epic 13%</span>
                <span className="text-amber-300">Legendary 5.5%</span>
                <span className="font-semibold text-rose-300">Mythic 1.5%</span>
              </div>
              <div className="mt-1 text-slate-500">
                Duplicates refund +{DUPLICATE_REFUND} Tokens automatically. Every unlocked sprite comes alive in{' '}
                <a href="/world" className="text-emerald-400 hover:underline">
                  Sprite World
                </a>
                .
              </div>
            </div>
          </div>

          {/* Integrated Token Earner Card */}
          {earnGames.length > 0 && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0e1422]/85 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Earn Free Tokens &mdash; Play Originals
                </h2>
                <a
                  href="/play"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  <span>All Originals</span>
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

        {/* Right: 3,600-Sprite Animated Searchable & Paginated Vault */}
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
                    : 'Every unlocked sprite comes alive here and in Sprite World — click one to equip.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/world"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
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

            {/* Vault 12 Series Filter Tabs */}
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

            {/* Search + Rarity + Status Controls */}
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
                  placeholder="Search boba, kaiju, visor, wizard, crown, #0151..."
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

            {/* Living Animated Sprite Cards Grid */}
            {pageSprites.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-white/[0.1] bg-[#080c14]/70 px-4 py-10 text-center">
                <p className="text-sm font-semibold text-white">No sprites match those filters</p>
                <p className="mt-1 text-xs text-slate-400">
                  Try clearing your search or spinning the capsule machine to unlock more living sprites.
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
                          ? `${sprite.name} (${sprite.accessoryLabel}) — Click to equip as avatar`
                          : `${sprite.name} (${rarity.label} · ${sprite.accessoryLabel}) — Spin ${getSeriesMeta(sprite.series).name} or Mega Capsule`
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

                      <div className="mt-1 flex items-center justify-center gap-1">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide ${rarity.badgeClass}`}
                        >
                          {rarity.label}
                        </span>
                      </div>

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

            {/* Pagination Footer */}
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
