import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Check, Coins, Flame, Gift, Sparkles, X } from 'lucide-react';
import {
  DAILY_STREAK_REWARDS,
  ECONOMY_EVENT,
  LOOT_BOX_META,
  SUPPLY_META,
  claimDailySupplyDrop,
  getDailyCheckInStatus,
  readEconomy,
  type DailyCheckInStatus,
  type DailyStreakReward,
} from '../lib/arcadeEconomy';
import { playSfx } from '../lib/audioEngine';

interface Props {
  open: boolean;
  onClose: () => void;
  onOpenVault?: () => void;
}

export default function DailyDropModal({ open, onClose, onOpenVault }: Props) {
  const [status, setStatus] = useState<DailyCheckInStatus | null>(null);
  const [claimedReward, setClaimedReward] = useState<DailyStreakReward | null>(null);

  useEffect(() => {
    if (!open) return;
    setClaimedReward(null);
    const sync = () => setStatus(getDailyCheckInStatus(readEconomy()));
    sync();
    window.addEventListener(ECONOMY_EVENT, sync);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  function handleClaim() {
    const res = claimDailySupplyDrop();
    setStatus(getDailyCheckInStatus(res.economy));
    if (res.ok) {
      setClaimedReward(res.reward);
      playSfx('daily_claim');
    }
  }

  return (
    <AnimatePresence>
      {open && status && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/84 p-3 backdrop-blur-md sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Daily Supply Drop Streak"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-amber-400/40 bg-[#0d0a24] p-5 shadow-[0_0_55px_rgba(245,158,11,0.18)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-amber-200">
                  <Flame className="h-3 w-3 text-amber-300" />
                  <span>7-Day Supply Drop · {status.todayKey} UTC</span>
                </div>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white">
                  Daily Supply Drop
                </h2>
                <p className="mt-0.5 text-xs text-indigo-200/80">
                  Check in every day for escalating Vibe Tokens, Sanctuary supplies, a guaranteed{' '}
                  <span className="font-bold text-cyan-300">Rare Crate on Day 3</span>, and a{' '}
                  <span className="font-bold text-amber-300">Holo-Gold Vault on Day 7</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Daily Supply Drop"
                className="rounded-xl border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 7-Day Escalating Reward Track */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DAILY_STREAK_REWARDS.map((r) => {
                const isCompleted = status.canClaim
                  ? r.day <= status.currentStreak
                  : r.day <= status.currentStreak;
                const isToday = status.canClaim && r.day === status.nextDayNum;
                const isMilestone = Boolean(r.boxTier);
                return (
                  <div
                    key={r.day}
                    className={`relative flex flex-col justify-between rounded-2xl border p-3 transition ${
                      r.day === 7 ? 'sm:col-span-2' : ''
                    } ${
                      isToday
                        ? 'border-amber-300 bg-gradient-to-br from-amber-500/22 via-indigo-950/90 to-cyan-500/15 shadow-[0_0_24px_rgba(251,191,36,0.22)]'
                        : isCompleted
                          ? 'border-emerald-400/45 bg-emerald-950/35'
                          : isMilestone
                            ? 'border-cyan-400/35 bg-[#151238]'
                            : 'border-white/12 bg-[#120f2e]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10.5px] font-extrabold uppercase tracking-wider ${
                          isToday
                            ? 'text-amber-200'
                            : isCompleted
                              ? 'text-emerald-300'
                              : 'text-indigo-300/80'
                        }`}
                      >
                        Day {r.day}
                      </span>
                      {isCompleted ? (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      ) : isToday ? (
                        <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-950">
                          Ready
                        </span>
                      ) : r.boxTier ? (
                        <Gift
                          className={`h-3.5 w-3.5 ${
                            r.boxTier === 'holo_gold' ? 'text-amber-300' : 'text-cyan-300'
                          }`}
                        />
                      ) : null}
                    </div>

                    <div className="mt-2">
                      <div className="flex items-center gap-1 font-display text-lg font-extrabold text-white">
                        <Coins className="h-4 w-4 text-amber-300" />
                        <span>+{r.tokens}T</span>
                      </div>
                      {r.boxTier && (
                        <div
                          className={`mt-1 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                            r.boxTier === 'holo_gold'
                              ? 'bg-amber-400/25 text-amber-200'
                              : 'bg-cyan-400/20 text-cyan-200'
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>{LOOT_BOX_META[r.boxTier].label}</span>
                        </div>
                      )}
                      {r.supplyId && r.supplyQty && (
                        <div className="mt-1 text-[10.5px] font-bold text-indigo-100/85">
                          {SUPPLY_META[r.supplyId].icon} +{r.supplyQty} {SUPPLY_META[r.supplyId].label}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Claim Result Banner or Claim Action */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#141033] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-100">
                <Calendar className="h-4 w-4 text-cyan-300" />
                {claimedReward ? (
                  <span className="text-emerald-300">
                    Claimed Day {status.currentStreak}: +{claimedReward.tokens}T
                    {claimedReward.boxTier
                      ? ` + 1 ${LOOT_BOX_META[claimedReward.boxTier].label}!`
                      : ' & supplies!'}
                  </span>
                ) : status.canClaim ? (
                  <span>
                    Current Streak: <strong className="text-amber-300">{status.currentStreak}d</strong> ·
                    Claim Day {status.nextDayNum} now!
                  </span>
                ) : (
                  <span className="text-emerald-300">
                    Day {status.currentStreak} claimed! Return tomorrow (UTC) for Day {status.nextDayNum}.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {status.canClaim ? (
                  <button
                    type="button"
                    onClick={handleClaim}
                    className="btn-arcade btn-arcade-gold rounded-xl px-5 py-2 text-xs"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    <span>Claim Day {status.nextDayNum} Drop</span>
                  </button>
                ) : onOpenVault ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVault();
                    }}
                    className="btn-arcade btn-arcade-cyan rounded-xl px-4 py-2 text-xs"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    <span>Open 3D Vault</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-arcade btn-arcade-indigo rounded-xl px-4 py-2 text-xs"
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
