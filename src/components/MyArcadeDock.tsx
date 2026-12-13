import { useEffect, useState } from 'react';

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
  }, []);

  const activeItems = tab === 'saved' ? saved : recent.slice(0, 4);

  return (
    <section
      aria-label="Player Retention Bar"
      className="mb-8 rounded-2xl border border-slate-800/90 bg-slate-900/80 p-5 backdrop-blur"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            ★ My Arcade
          </span>
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('recent')}
              className={`rounded-md px-3 py-1 transition ${
                tab === 'recent'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Continue Playing ({recent.length}/4)
            </button>
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`rounded-md px-3 py-1 transition ${
                tab === 'saved'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Saved Games ({saved.length})
            </button>
          </div>
        </div>

        <a
          href="/play/gridpulse-daily"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
        >
          ⚡ Daily Streak: {dailyStreak} {dailyStreak === 1 ? 'day' : 'days'}
        </a>
      </div>

      {activeItems.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {activeItems.slice(0, 4).map((item) => (
            <a
              key={item.id}
              href={`/games/${item.id}`}
              className="group flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 transition hover:border-emerald-500/60"
            >
              <img
                src={item.cover}
                alt={item.title}
                className="h-12 w-16 shrink-0 rounded-lg object-cover"
                loading="lazy"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white group-hover:text-emerald-300">
                  {item.title}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {item.isPlayable ? 'Play On-Site ▶' : item.genre}
                </div>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
          <span>
            {tab === 'saved'
              ? 'No saved games yet — click "Save Game" on any game page to bookmark it here.'
              : 'Launch any game below and your last 4 played titles will appear here for instant 1-click return.'}
          </span>
          <a
            href="/games/neon-dodge"
            className="shrink-0 font-bold text-emerald-400 hover:underline"
          >
            Try Neon Dodge Now ▶
          </a>
        </div>
      )}
    </section>
  );
}
