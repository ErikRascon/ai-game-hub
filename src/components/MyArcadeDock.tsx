import { useEffect, useState } from 'react';
import { Flame, Gift, Play, Star } from 'lucide-react';
import { ARCADE_SPRITES, getSpriteById } from '../lib/sprites';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';

interface DockEntry {
  id: string;
  title: string;
  genre: string;
  cover: string;
  isPlayable: boolean;
}

const SAVED_KEY = 'vibearcade_saved_games_v1';
const RECENT_KEY = 'vibearcade_recent_games_v1';
const DAILY_STREAK_KEY = 'vibearcade_gridpulse_streak_v1';

export default function MyArcadeDock() {
  const [saved, setSaved] = useState<DockEntry[]>([]);
  const [recent, setRecent] = useState<DockEntry[]>([]);
  const [dailyStreak, setDailyStreak] = useState<number>(0);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [tab, setTab] = useState<'recent' | 'saved'>('recent');

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      const r = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      const streak = Number(localStorage.getItem(DAILY_STREAK_KEY) || 0);
      const savedList = Array.isArray(s) ? s : [];
      const recentList = Array.isArray(r) ? r.slice(0, 4) : [];
      setSaved(savedList);
      setRecent(recentList);
      setDailyStreak(streak);
      if (recentList.length === 0 && savedList.length > 0) {
        setTab('saved');
      }
    } catch {}

    setWallet(readWallet());
    const onWallet = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, onWallet);
    return () => window.removeEventListener(WALLET_EVENT, onWallet);
  }, []);

  const activeItems = tab === 'saved' ? saved : recent.slice(0, 4);
  const sprite = getSpriteById(wallet?.equippedSpriteId);
  const unlockedCount = wallet ? Object.keys(wallet.unlocked).length : 0;

  return (
    <section
      aria-label="My Arcade"
      className="mb-6 rounded-2xl border border-white/[0.08] bg-[#0e1422]/85 px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/prizes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-200 transition hover:text-amber-200"
            title="View your VibeArcade sprites and avatar"
          >
            {sprite ? (
              <svg
                viewBox="0 0 64 64"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: sprite.svgInner }}
              />
            ) : (
              <Star className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            )}
            <span>My Arcade</span>
          </a>

          <div className="inline-flex rounded-lg border border-white/[0.07] bg-[#080c14] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab('recent')}
              className={`rounded-md px-2.5 py-1 transition ${
                tab === 'recent'
                  ? 'bg-emerald-500 font-semibold text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Continue ({recent.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`rounded-md px-2.5 py-1 transition ${
                tab === 'saved'
                  ? 'bg-emerald-500 font-semibold text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Saved ({saved.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/prizes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:border-amber-300/60"
          >
            <Gift className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span className="tabular-nums">
              {unlockedCount.toLocaleString()}/{ARCADE_SPRITES.length.toLocaleString()} Sprites
            </span>
          </a>
          <a
            href="/play/gridpulse-daily"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/35 hover:text-emerald-300"
          >
            <Flame className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Streak: {dailyStreak}</span>
          </a>
        </div>
      </div>

      {activeItems.length > 0 && (
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {activeItems.slice(0, 4).map((item) => (
            <a
              key={item.id}
              href={`/games/${item.id}`}
              className="group flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#090d16]/90 p-2 transition hover:border-emerald-400/40"
            >
              <img
                src={item.cover}
                alt={item.title}
                className="h-10 w-14 shrink-0 rounded-md object-cover"
                loading="lazy"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white group-hover:text-emerald-300">
                  {item.title}
                </div>
                <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-400">
                  {item.isPlayable ? (
                    <>
                      <Play className="h-2.5 w-2.5 fill-emerald-400 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">Play On-Site</span>
                    </>
                  ) : (
                    <span>{item.genre}</span>
                  )}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
