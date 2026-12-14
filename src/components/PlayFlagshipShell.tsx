import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Trophy, X } from 'lucide-react';
import { playSfx } from '../lib/audioEngine';
import DeadblockOutpostGame from './DeadblockOutpostGame';
import GameLeaderboard from './GameLeaderboard';

export default function PlayFlagshipShell() {
  const [boardOpen, setBoardOpen] = useState(false);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#070615] text-slate-100">
      {/* Slim Outpost Sub-Bar (Persistent GameClientChrome handles primary nav, tokens, shards & audio) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0d0a24]/88 px-3 py-1.5 backdrop-blur-xl sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-2.5 py-1 text-xs font-extrabold text-amber-200">
            <Shield className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Deadblock Outpost</span>
          </div>
          <span className="hidden text-[11px] font-bold text-indigo-200/75 sm:inline">
            4-Sector HD-2D Tactical Survival · Push-Your-Luck Extraction
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            playSfx('ui_click');
            setBoardOpen((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold transition ${
            boardOpen
              ? 'border-amber-300 bg-amber-400 text-slate-950'
              : 'border-white/15 bg-white/8 text-slate-100 hover:border-amber-300/60'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>D1 Ranks</span>
        </button>
      </div>

      {/* Main Play Viewport + Optional Slide-Over D1 Global Leaderboard */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-4">
          <div className="mx-auto max-w-5xl">
            <DeadblockOutpostGame />
          </div>
        </div>

        <AnimatePresence>
          {boardOpen && (
            <motion.aside
              initial={{ x: '100%', opacity: 0.4 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.4 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="fixed inset-y-0 right-0 top-[92px] z-40 w-full max-w-sm overflow-y-auto border-l border-white/15 bg-[#0b0920]/96 p-4 shadow-2xl backdrop-blur-xl sm:w-[360px]"
              aria-label="Deadblock Outpost Global Leaderboard"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-sm font-extrabold text-white">Global D1 Rankings</span>
                <button
                  type="button"
                  onClick={() => setBoardOpen(false)}
                  aria-label="Close leaderboard"
                  className="rounded-lg border border-white/15 bg-white/8 p-1 text-slate-200 hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <GameLeaderboard
                gameId="deadblock-outpost"
                gameTitle="Deadblock Outpost"
                tournamentPrize="Top Survivors Featured Live"
              />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
