import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Gift, Globe2, Sparkles } from 'lucide-react';
import {
  ARCADE_SPRITES,
  RARITY_CONFIG,
  SPRITE_SERIES,
  getSeriesMeta,
  getSpritesBySeries,
  type SpriteSeriesId,
} from '../lib/sprites';
import { WALLET_EVENT, readWallet, type VibeWallet } from '../lib/vibeTokens';
import SpriteAvatar from './SpriteAvatar';

// Pick 8 showcase sprites from each 300-sprite series (15 characters x 20 editions)
// showcasing diverse species + cool wearable gear (Classic, Neon Visor, Lo-Fi Beats, Shades, Wizard, Jet Wings, Gold Crown, Holo Prism)
const SHOWCASE_PICKS: Array<[number, number]> = [
  [0, 0],   // Char 1 - Classic
  [1, 6],   // Char 2 - Neon Cyber (Visor)
  [2, 10],  // Char 3 - Lo-Fi Beats (Headphones)
  [4, 11],  // Char 5 - Cool Shades
  [6, 13],  // Char 7 - Arcane Mage (Wizard Hat)
  [8, 15],  // Char 9 - Mecha Jet (Jet Wings)
  [10, 16], // Char 11 - Golden Royal (Gold Crown)
  [12, 18], // Char 13 - Holo Prism (Mythic)
];

function formatNum(n: number): string {
  return `#${String(n).padStart(4, '0')}`;
}

export default function SpriteVaultTeaser() {
  const [activeSeries, setActiveSeries] = useState<SpriteSeriesId>('ocean');
  const [wallet, setWallet] = useState<VibeWallet | null>(null);

  useEffect(() => {
    setWallet(readWallet());
    const sync = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const seriesMeta = getSeriesMeta(activeSeries);

  const sampleSprites = useMemo(() => {
    const allInSeries = getSpritesBySeries(activeSeries);
    return SHOWCASE_PICKS.map(([charIdx, edIdx]) => allInSeries[charIdx * 20 + edIdx]).filter(
      Boolean
    );
  }, [activeSeries]);

  const unlockedCount = wallet ? Object.keys(wallet.unlocked).length : 0;

  return (
    <section
      aria-label="Living Collectible Sprite Vault Preview"
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1422]/95 p-5 shadow-2xl shadow-black/35 sm:p-7"
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-3xl transition-colors duration-500"
        style={{ backgroundColor: `${seriesMeta.accent}1f` }}
        aria-hidden="true"
      />

      {/* Header */}
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            <Gift className="h-3 w-3 text-amber-300" aria-hidden="true" />
            <span>3,600 Living Sprites &middot; Weekly Friday Drops</span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Collect <span className="text-amber-300">{ARCADE_SPRITES.length.toLocaleString()}</span> Living Sprites
          </h2>
          <p className="mt-1 max-w-xl text-xs text-slate-400 sm:text-sm">
            Earn free Vibe Tokens playing any game, crank 12 themed capsules with custom gear &amp; rare prism editions, and watch them live &amp; play inside Sprite World.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#080c14] px-3 py-2 text-xs font-semibold tabular-nums text-slate-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>
              {unlockedCount.toLocaleString()} / {ARCADE_SPRITES.length.toLocaleString()}
            </span>
          </div>
          <a
            href="/world"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Visit Sprite World</span>
          </a>
          <a
            href="/prizes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <span>Full Vault</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* 12 Series Tabs */}
      <div className="relative mt-5 flex flex-wrap gap-1.5">
        {SPRITE_SERIES.map((series) => {
          const isActive = series.id === activeSeries;
          return (
            <button
              key={series.id}
              type="button"
              onClick={() => setActiveSeries(series.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'border-white/30 bg-white/14 text-white shadow-sm'
                  : 'border-white/[0.07] bg-[#080c14] text-slate-400 hover:border-white/20 hover:text-slate-100'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: series.accent }}
                aria-hidden="true"
              />
              <span>{series.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Series Banner + 8 Animated Living Sprites */}
      <div className="relative mt-4 rounded-xl border border-white/[0.06] bg-[#080c14]/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
          <div>
            <span className="font-display text-sm font-bold text-white">{seriesMeta.name}</span>
            <span className="ml-2 text-xs text-slate-400">
              300 living sprites &middot; {seriesMeta.tagline}
            </span>
          </div>
          <a
            href={`/prizes?series=${seriesMeta.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Spin {seriesMeta.shortName} Capsule</span>
          </a>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {sampleSprites.map((sprite) => {
            const owned = Boolean(wallet?.unlocked[sprite.id]);
            const rarity = RARITY_CONFIG[sprite.rarity];
            return (
              <a
                key={sprite.id}
                href={`/prizes?series=${sprite.series}`}
                className={`group flex flex-col items-center rounded-xl border p-2.5 text-center transition hover:-translate-y-0.5 ${
                  owned
                    ? 'border-emerald-400/50 bg-emerald-500/10'
                    : 'border-white/[0.07] bg-[#0d1320] hover:border-white/25'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[9px] font-semibold tabular-nums text-slate-500">
                  <span>{formatNum(sprite.number)}</span>
                  {owned && <Check className="h-2.5 w-2.5 text-emerald-400" aria-hidden="true" />}
                </div>
                <div className="mt-1 flex h-14 w-14 items-center justify-center">
                  <SpriteAvatar
                    sprite={sprite}
                    className="h-12 w-12 group-hover:scale-110"
                    label
                  />
                </div>
                <div className="mt-1.5 w-full truncate text-[10.5px] font-semibold text-slate-100 group-hover:text-white">
                  {sprite.baseName}
                </div>
                <span
                  className={`mt-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide ${rarity.badgeClass}`}
                >
                  {sprite.accessoryLabel}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
