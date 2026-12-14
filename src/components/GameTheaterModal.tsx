import { useEffect } from 'react';
import { ArrowLeft, ExternalLink, Shield, Sparkles, Swords, Tv, Trophy, X } from 'lucide-react';
import type { WorldPortalId } from '../lib/spriteWorldEngine';
import CryptOfSparksGame from './CryptOfSparksGame';
import DeadblockOutpostGame from './DeadblockOutpostGame';
import CrtOverloadGame from './games/CrtOverloadGame';
import TurfBlitzGame from './games/TurfBlitzGame';

interface Props {
  gameId: WorldPortalId | null;
  onClose: () => void;
  onSwitchGame?: (nextId: WorldPortalId) => void;
}

const FRAME_THEME: Record<
  WorldPortalId,
  {
    title: string;
    subtitle: string;
    frameClass: string;
    pillClass: string;
    badge: string;
  }
> = {
  'crypt-of-sparks': {
    title: 'Crypt of Sparks',
    subtitle: 'Dungeon Crawler RPG',
    frameClass: 'border-amber-400/60 shadow-[0_0_60px_rgba(251,191,36,0.22)]',
    pillClass: 'bg-amber-400 text-slate-950',
    badge: 'STONE & GOLD RPG',
  },
  'deadblock-outpost': {
    title: 'Deadblock Outpost',
    subtitle: 'Zombie Survival & Rebuild',
    frameClass: 'border-amber-500/65 shadow-[0_0_60px_rgba(245,158,11,0.24)]',
    pillClass: 'bg-orange-400 text-slate-950',
    badge: 'QUARANTINE ZONE',
  },
  'crt-overload': {
    title: 'CRT Overload',
    subtitle: 'Neon Arcade Dodger',
    frameClass: 'border-cyan-400/65 shadow-[0_0_60px_rgba(34,211,238,0.25)]',
    pillClass: 'bg-cyan-400 text-slate-950',
    badge: 'NEON CRT',
  },
  'turf-blitz': {
    title: 'Turf Blitz',
    subtitle: '60s Street Soccer',
    frameClass: 'border-emerald-400/65 shadow-[0_0_60px_rgba(52,211,153,0.25)]',
    pillClass: 'bg-emerald-400 text-slate-950',
    badge: 'STADIUM TURF',
  },
};

const ALL_PORTAL_GAMES: readonly { id: WorldPortalId; label: string }[] = [
  { id: 'crypt-of-sparks', label: 'Crypt RPG' },
  { id: 'deadblock-outpost', label: 'Deadblock' },
  { id: 'crt-overload', label: 'CRT Overload' },
  { id: 'turf-blitz', label: 'Turf Blitz' },
];

export default function GameTheaterModal({ gameId, onClose, onSwitchGame }: Props) {
  useEffect(() => {
    if (!gameId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameId, onClose]);

  if (!gameId) return null;

  const theme = FRAME_THEME[gameId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/88 p-2.5 backdrop-blur-xl sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${theme.title} Game Theater`}
    >
      <div
        className={`flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 bg-[#110d2a]/96 ${theme.frameClass}`}
      >
        {/* Frosted Theater Chrome Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#17133a]/95 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/18"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to World</span>
            </button>
            <span className={`hidden rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase sm:inline-block ${theme.pillClass}`}>
              {theme.badge}
            </span>
            <span className="font-display text-sm font-extrabold text-white sm:text-base">
              {theme.title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onSwitchGame && (
              <div className="hidden items-center gap-1 md:flex">
                {ALL_PORTAL_GAMES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSwitchGame(g.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      g.id === gameId
                        ? 'bg-white/20 text-white'
                        : 'bg-white/5 text-indigo-200/75 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}
            <a
              href={`/play/${gameId}`}
              title="Open dedicated full game page"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-bold text-indigo-100 hover:bg-white/15"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Full Page</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Game Theater"
              className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-white hover:bg-rose-500/30"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Game Viewport */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-4">
          {gameId === 'crypt-of-sparks' && <CryptOfSparksGame />}
          {gameId === 'deadblock-outpost' && <DeadblockOutpostGame />}
          {gameId === 'crt-overload' && <CrtOverloadGame />}
          {gameId === 'turf-blitz' && <TurfBlitzGame />}
        </div>
      </div>
    </div>
  );
}
