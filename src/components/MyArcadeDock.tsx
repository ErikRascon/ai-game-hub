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
      aria-label="My Arcade"
      className="mb-7 rounded-2xl border border-slate-800 bg-slate-900/75 px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
            ★ My Arcade
          </span>
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('recent')}
              className={`rounded-md px-2.5 py-1 transition ${
                tab === 'recent'
                  ? 'bg-emerald-500 text-slate-950'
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
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Saved ({saved.length})
            </button>
          </div>
        </div>

        <a
          href="/play/gridpulse-daily"
          className="text-xs font-bold text-emerald-300 hover:underline"
        >
          ⚡ Daily Streak: {dailyStreak}
        </a>
      </div>

      {activeItems.length > 0 && (
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {activeItems.slice(0, 4).map((item) => (
            <a
              key={item.id}
              href={`/games/${item.id}`}
              className="group flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/90 p-2 transition hover:border-emerald-500/60"
            >
              <img
                src={item.cover}
                alt={item.title}
                className="h-10 w-14 shrink-0 rounded-md object-cover"
                loading="lazy"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white group-hover:text-emerald-300">
                  {item.title}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {item.isPlayable ? 'Play On-Site ▶' : item.genre}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
