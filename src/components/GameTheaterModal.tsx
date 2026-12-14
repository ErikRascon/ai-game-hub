import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ExternalLink, X } from 'lucide-react';
import { playSfx } from '../lib/audioEngine';
import type { WorldPortalId } from '../lib/spriteWorldEngine';
import DeadblockOutpostGame from './DeadblockOutpostGame';

interface Props {
  gameId: WorldPortalId | null;
  initialDailyOp?: boolean;
  onClose: () => void;
}

export default function GameTheaterModal({ gameId, initialDailyOp = false, onClose }: Props) {
  useEffect(() => {
    if (!gameId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameId, onClose]);

  return (
    <AnimatePresence>
      {gameId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/88 p-2.5 backdrop-blur-xl sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Deadblock Outpost Game Theater"
        >
          <motion.div
            initial={{ scale: 0.94, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-amber-500/65 bg-[#110d2a]/96 shadow-[0_0_60px_rgba(245,158,11,0.24)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#17133a]/95 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('ui_click');
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/18"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Return to Sanctuary</span>
                </button>
                <span className="hidden rounded-full bg-orange-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-950 sm:inline-block">
                  QUARANTINE ZONE
                </span>
                <span className="font-display text-sm font-extrabold text-white sm:text-base">
                  Deadblock Outpost
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <a
                  href="/play"
                  onClick={() => playSfx('ui_tab')}
                  title="Open dedicated full game client"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-bold text-indigo-100 hover:bg-white/15"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Full Client</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('ui_click');
                    onClose();
                  }}
                  aria-label="Close Game Theater"
                  className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-white hover:bg-rose-500/30"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 sm:p-4">
              <DeadblockOutpostGame initialDailyOp={initialDailyOp} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
