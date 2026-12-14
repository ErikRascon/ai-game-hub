import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Crown, Sparkles } from 'lucide-react';
import {
  SPRITE_CLUB_PRICE_MONTHLY,
  formatDropCountdown,
  getActiveWeeklyDrop,
  getDropFeaturedSprites,
  getNextDropTimestamp,
} from '../lib/weeklyDrops';
import { RARITY_CONFIG } from '../lib/sprites';
import SpriteAvatar from './SpriteAvatar';

interface Props {
  clubUrl?: string;
  onSpinWeekly?: () => void;
  compact?: boolean;
}

export default function WeeklyDropBanner({
  clubUrl = '/sponsor#sprite-club',
  onSpinWeekly,
  compact = false,
}: Props) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const wave = useMemo(() => getActiveWeeklyDrop(now ?? Date.UTC(2026, 11, 11, 16, 0, 0)), [now]);
  const nextTs = useMemo(() => (now !== null ? getNextDropTimestamp(now) : null), [now]);
  const countdown = nextTs !== null && now !== null ? formatDropCountdown(nextTs, now) : 'Every Friday';
  const featuredSprites = useMemo(() => getDropFeaturedSprites(wave).slice(0, 5), [wave]);
  const isExternalClub = clubUrl.startsWith('http');

  return (
    <section
      aria-label="Weekly Sprite Drop & Sprite Club"
      className="relative overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#12182b] via-[#0e1422] to-[#0a0f1c] p-4 shadow-xl shadow-black/35 sm:p-5"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl"
        style={{ backgroundColor: `${wave.accent}22` }}
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Live Weekly Release &middot; {wave.code}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#080c14] px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-300">
              <Calendar className="h-3 w-3 text-amber-300" aria-hidden="true" />
              <span>Next Friday Drop: {countdown}</span>
            </span>
          </div>

          <h2 className="mt-2 font-display text-lg font-extrabold text-white sm:text-xl">
            {wave.title}{' '}
            <span className="font-semibold text-amber-300">&middot; New Sprites Every Friday</span>
          </h2>
          {!compact && (
            <p className="mt-1 max-w-2xl text-xs text-slate-300">
              {wave.subtitle} Sprite Club members auto-claim every Friday&apos;s Club Mythic, unlock 100-sprite Mega Sanctuaries, and earn 2&times; tokens.
            </p>
          )}
        </div>

        {/* Animated Mini Showcase of This Week's Drops */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#080c14]/90 px-2.5 py-1.5">
            {featuredSprites.map((sp, i) => (
              <div
                key={sp.id}
                title={`${sp.name} (${RARITY_CONFIG[sp.rarity].label})`}
                className={`relative flex h-11 w-11 items-center justify-center rounded-lg border ${
                  i === 0
                    ? 'border-amber-400/55 bg-amber-400/10'
                    : 'border-white/[0.06] bg-[#0e1422]'
                }`}
              >
                <SpriteAvatar sprite={sp} className="h-9 w-9" />
                {i === 0 && (
                  <Crown
                    className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-[#080c14] p-0.5 text-amber-300"
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSpinWeekly ? (
              <button
                type="button"
                onClick={onSpinWeekly}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Spin Weekly Drop</span>
              </button>
            ) : (
              <a
                href="/prizes?series=club"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Spin Weekly Drop</span>
              </a>
            )}
            <a
              href={clubUrl}
              target={isExternalClub ? '_blank' : '_self'}
              rel={isExternalClub ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sprite Club ({SPRITE_CLUB_PRICE_MONTHLY})</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
