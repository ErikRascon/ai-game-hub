import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ExternalLink, Play, Radio, ShieldAlert, Trophy, X } from 'lucide-react';
import { getDailyOperationSpec } from '../lib/arcadeEconomy';
import { playSfx } from '../lib/audioEngine';

interface LeaderboardEntry {
  tag: string;
  score: number;
  createdAt?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onPlayDailyOp: () => void;
}

export default function DailyOpModal({ open, onClose, onPlayDailyOp }: Props) {
  const dailySpec = useMemo(() => getDailyOperationSpec(), []);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);

    fetch('/api/scores?gameId=deadblock-outpost&scope=daily')
      .then((r) => (r.ok ? r.json() : { entries: [] }))
      .then((data: { entries?: LeaderboardEntry[] }) => {
        if (alive) setEntries(Array.isArray(data.entries) ? data.entries.slice(0, 6) : []);
      })
      .catch(() => {
        if (alive) setEntries([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/84 p-3 backdrop-blur-md sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Daily Operation Holoboard"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-violet-400/45 bg-[#0d0a24] p-5 shadow-[0_0_55px_rgba(168,85,247,0.22)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/50 bg-violet-500/20 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-violet-200">
                  <Radio className="h-3 w-3 animate-pulse text-cyan-300" />
                  <span>Daily Op Holoboard · {dailySpec.dateKey} UTC</span>
                </div>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white">
                  {dailySpec.codename}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Daily Op Holoboard"
                className="rounded-xl border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active UTC Modifier Card */}
            <div className="mt-3 rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-cyan-950/65 via-[#141038] to-violet-950/65 p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-cyan-200">
                <ShieldAlert className="h-4 w-4 text-amber-300" />
                <span>Active Modifier: {dailySpec.modifierTitle}</span>
              </div>
              <p className="mt-1 text-xs text-indigo-100/85">
                {dailySpec.modifierDesc}. Same deterministic crates, stranded heroes, and wave pattern for every commander worldwide today.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-extrabold">
                <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 text-amber-200">
                  Score ×{dailySpec.scoreBonusMult.toFixed(2)}
                </span>
                <span className="rounded-lg bg-cyan-400/20 px-2 py-0.5 text-cyan-200">
                  Salvage ×{dailySpec.salvageMult.toFixed(2)}
                </span>
                <span className="rounded-lg bg-emerald-400/20 px-2 py-0.5 text-emerald-200">
                  Turret ×{dailySpec.turretMult.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Live Cloudflare D1 Daily Leaderboard */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5 text-amber-200">
                  <Trophy className="h-3.5 w-3.5 text-amber-300" />
                  <span>Top D1 Daily Commanders</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] text-indigo-300/80">
                  <Calendar className="h-3 w-3" />
                  Resets 00:00 UTC
                </span>
              </div>

              <div className="rounded-2xl border border-white/12 bg-[#120e30] p-2.5">
                {loading ? (
                  <div className="py-5 text-center text-xs font-bold text-indigo-200/75">
                    Scanning Cloudflare D1 ranks...
                  </div>
                ) : entries.length === 0 ? (
                  <div className="py-5 text-center text-xs font-bold text-indigo-200/80">
                    No runs posted yet today — deploy now to claim #1 on {dailySpec.codename}!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {entries.map((row, idx) => (
                      <div
                        key={`${row.tag}-${idx}`}
                        className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-extrabold ${
                              idx === 0
                                ? 'bg-amber-400 text-slate-950'
                                : idx === 1
                                  ? 'bg-slate-300 text-slate-950'
                                  : idx === 2
                                    ? 'bg-amber-700 text-white'
                                    : 'bg-white/10 text-indigo-200'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-display font-extrabold tracking-wider text-white">
                            {row.tag}
                          </span>
                        </div>
                        <span className="font-display font-extrabold tabular-nums text-cyan-200">
                          {row.score.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 1-Click Play Today's Op CTA */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <a
                href="/play?daily=1"
                onClick={() => playSfx('portal')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-bold text-indigo-100 transition hover:bg-white/15 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5 text-cyan-300" />
                <span>Full Client</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  playSfx('portal');
                  onClose();
                  onPlayDailyOp();
                }}
                className="btn-arcade btn-arcade-cyan flex-1 justify-center rounded-xl px-5 py-2.5 text-xs sm:flex-none"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Play Today&apos;s Op</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
