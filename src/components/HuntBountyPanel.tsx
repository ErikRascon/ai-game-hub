import { useEffect, useState } from 'react';
import { ArrowRight, Award, Check, Gift, Sparkles, Target } from 'lucide-react';
import {
  AWARDS_CATALOG,
  BOUNTY_POOL,
  ECONOMY_EVENT,
  LOOT_BOX_META,
  claimBounty,
  getTotalUnopenedBoxes,
  readEconomy,
  type ArcadeEconomyState,
} from '../lib/arcadeEconomy';

interface Props {
  compact?: boolean;
  onOpenLootBoxes?: () => void;
}

export default function HuntBountyPanel({ compact = false, onOpenLootBoxes }: Props) {
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [tab, setTab] = useState<'bounties' | 'awards'>('bounties');
  const [claimFlash, setClaimFlash] = useState<string>('');

  useEffect(() => {
    const sync = () => setEconomy(readEconomy());
    sync();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!economy) return null;

  const unlockedAwardCount = Object.keys(economy.awards).length;
  const unopenedBoxes = getTotalUnopenedBoxes(economy);

  function handleClaim(defId: string) {
    const res = claimBounty(defId);
    setEconomy(res.economy);
    if (res.ok) {
      const shardLabel = res.shardTier === 'holo' ? 'Holo' : res.shardTier === 'rare' ? 'Rare' : 'Std';
      const boxNote = res.boxAwarded ? ` + 1 ${LOOT_BOX_META[res.boxAwarded].label}` : '';
      setClaimFlash(`Claimed +${res.tokensAwarded}T & +${res.shardsAwarded} ${shardLabel} Shards${boxNote}!`);
      window.setTimeout(() => setClaimFlash(''), 3400);
    }
  }

  return (
    <section
      aria-label="Hunt Bounties & Awards"
      className="cabinet-frame rounded-3xl p-4 sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('bounties')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              tab === 'bounties'
                ? 'bg-emerald-400 text-slate-950'
                : 'border border-indigo-300/20 bg-[#100d2a] text-indigo-200 hover:text-white'
            }`}
          >
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hunt Bounties</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('awards')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              tab === 'awards'
                ? 'bg-amber-400 text-slate-950'
                : 'border border-indigo-300/20 bg-[#100d2a] text-indigo-200 hover:text-white'
            }`}
          >
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Awards ({unlockedAwardCount}/{AWARDS_CATALOG.length})
            </span>
          </button>
          <span className="rounded-full border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-cyan-200">
            {economy.points.toLocaleString()} Pts
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onOpenLootBoxes ? (
            <button
              type="button"
              onClick={onOpenLootBoxes}
              className="btn-arcade btn-arcade-gold rounded-xl px-3 py-1.5 text-xs"
            >
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Loot Boxes ({unopenedBoxes})</span>
            </button>
          ) : (
            <a href="/vault" className="btn-arcade btn-arcade-gold rounded-xl px-3 py-1.5 text-xs">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gear &amp; Boxes ({unopenedBoxes})</span>
            </a>
          )}
        </div>
      </div>

      {claimFlash && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-extrabold text-emerald-200">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span>{claimFlash}</span>
        </div>
      )}

      {tab === 'bounties' ? (
        <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'}`}>
          {economy.activeBounties.map((active) => {
            const def = BOUNTY_POOL.find((b) => b.id === active.defId);
            if (!def) return null;
            const pct = Math.min(100, Math.round((active.progress / def.target) * 100));
            const ready = active.progress >= def.target;
            const shardLabel = def.rewardShardTier === 'holo' ? 'Holo' : def.rewardShardTier === 'rare' ? 'Rare' : 'Std';
            const boxMeta = def.rewardBox ? LOOT_BOX_META[def.rewardBox] : null;

            return (
              <div
                key={def.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                  ready
                    ? 'border-emerald-400/75 bg-emerald-500/12 shadow-lg shadow-emerald-500/10'
                    : 'border-indigo-300/20 bg-[#120f31]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold uppercase ${
                        def.category === 'arcade'
                          ? 'border-pink-400/45 bg-pink-500/15 text-pink-200'
                          : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                      }`}
                    >
                      {def.category === 'arcade' ? 'Outpost Op' : 'Sanctuary'}
                    </span>
                    <span className="text-[10.5px] font-extrabold tabular-nums text-amber-300">
                      +{def.rewardTokens}T · +{def.rewardShards} {shardLabel} Shards{boxMeta ? ' + Crate' : ''}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-sm font-extrabold text-white">{def.title}</h3>
                  <p className="mt-0.5 text-[11px] text-indigo-200/80">{def.description}</p>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold">
                    <span className="text-indigo-200/75">Progress</span>
                    <span className="tabular-nums text-white">
                      {active.progress} / {def.target}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ready ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2.5">
                    {ready ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(def.id)}
                        className="btn-arcade btn-arcade-mint w-full justify-center rounded-xl py-1.5 text-xs"
                      >
                        <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Claim Contract Rewards!</span>
                      </button>
                    ) : (
                      <a
                        href={def.jumpHref}
                        className="btn-arcade btn-arcade-indigo w-full justify-center rounded-xl py-1.5 text-xs"
                      >
                        <span>{def.jumpLabel}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid max-h-[320px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
          {AWARDS_CATALOG.map((aw) => {
            const done = Boolean(economy.awards[aw.id]);
            return (
              <div
                key={aw.id}
                className={`rounded-2xl border p-3 ${
                  done
                    ? 'border-amber-300/60 bg-amber-400/12'
                    : 'border-white/10 bg-[#100d2a]/75 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-base">{aw.icon}</span>
                  {done && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-300">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      Unlocked
                    </span>
                  )}
                </div>
                <div className="mt-1 font-display text-xs font-extrabold text-white">{aw.title}</div>
                <p className="mt-0.5 text-[10.5px] text-indigo-200/75">{aw.description}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
