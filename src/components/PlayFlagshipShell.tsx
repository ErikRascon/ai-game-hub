import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Coins, Gift, Shield, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import {
  ECONOMY_EVENT,
  getTotalUnopenedBoxes,
  readEconomy,
  type ArcadeEconomyState,
} from '../lib/arcadeEconomy';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  toggleSfxEnabled,
  type AudioPrefs,
} from '../lib/audioEngine';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import DeadblockOutpostGame from './DeadblockOutpostGame';
import GameLeaderboard from './GameLeaderboard';

export default function PlayFlagshipShell() {
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [audio, setAudio] = useState<AudioPrefs>({ sfxEnabled: true, musicEnabled: true, masterVolume: 0.72 });
  const [boardOpen, setBoardOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    const syncAudio = () => setAudio(readAudioPrefs());
    sync();
    syncAudio();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener(AUDIO_EVENT, syncAudio);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener(AUDIO_EVENT, syncAudio);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const totalBoxes = getTotalUnopenedBoxes(economy);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#070615] text-slate-100">
      {/* Slim Game-Client Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0d0a24]/92 px-3 py-2 backdrop-blur-xl sm:px-5">
        <div className="flex items-center gap-2">
          <a
            href="/"
            onClick={() => playSfx('ui_click')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-extrabold text-white transition hover:border-emerald-300/60 hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span className="hidden sm:inline">Sanctuary</span>
          </a>

          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-2.5 py-1 text-xs font-extrabold text-amber-200">
            <Shield className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Deadblock Outpost</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300/40 bg-amber-400/15 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-amber-200">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            {wallet ? wallet.tokens.toLocaleString() : '—'}T
          </span>

          <a
            href="/vault"
            onClick={() => playSfx('ui_tab')}
            className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-extrabold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">3D Vault</span>
            {totalBoxes > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-black text-slate-950">
                {totalBoxes}
              </span>
            )}
          </a>

          <button
            type="button"
            onClick={() => {
              playSfx('ui_click');
              setBoardOpen((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
              boardOpen
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-white/15 bg-white/8 text-slate-100 hover:border-amber-300/60'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Ranks</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = toggleSfxEnabled();
              setAudio(next);
              if (next.sfxEnabled) playSfx('ui_click');
            }}
            aria-label={audio.sfxEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-cyan-200 transition hover:border-cyan-300/60"
          >
            {audio.sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
          </button>
        </div>
      </header>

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
              className="fixed inset-y-0 right-0 top-[52px] z-40 w-full max-w-sm overflow-y-auto border-l border-white/15 bg-[#0b0920]/96 p-4 shadow-2xl backdrop-blur-xl sm:w-[360px]"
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
