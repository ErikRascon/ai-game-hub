import { useEffect, useState } from 'react';
import { Bookmark, Check, Share2 } from 'lucide-react';

const SAVED_KEY = 'vibearcade_saved_games_v1';
const RECENT_KEY = 'vibearcade_recent_games_v1';

interface SavedEntry {
  id: string;
  title: string;
  genre: string;
  cover: string;
  isPlayable: boolean;
}

interface Props {
  gameId: string;
  gameTitle: string;
  genre: string;
  cover: string;
  isPlayable: boolean;
}

function readList(key: string): SavedEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key: string, items: SavedEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {}
}

export default function SaveGameButton({
  gameId,
  gameTitle,
  genre,
  cover,
  isPlayable,
}: Props) {
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const list = readList(SAVED_KEY);
    setSaved(list.some((item) => item.id === gameId));

    // Automatically track the last 4 played/visited games for Continue Playing
    const recent = readList(RECENT_KEY).filter((item) => item.id !== gameId);
    recent.unshift({ id: gameId, title: gameTitle, genre, cover, isPlayable });
    writeList(RECENT_KEY, recent.slice(0, 4));
  }, [gameId, gameTitle, genre, cover, isPlayable]);

  function toggleSave() {
    const list = readList(SAVED_KEY);
    if (list.some((item) => item.id === gameId)) {
      const next = list.filter((item) => item.id !== gameId);
      writeList(SAVED_KEY, next);
      setSaved(false);
    } else {
      const next = [
        { id: gameId, title: gameTitle, genre, cover, isPlayable },
        ...list,
      ].slice(0, 12);
      writeList(SAVED_KEY, next);
      setSaved(true);
    }
  }

  async function handleShareGame() {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/games/${gameId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShared(true);
      window.setTimeout(() => setShared(false), 2200);
    } catch {
      setShared(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggleSave}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
          saved
            ? 'border-amber-400/45 bg-amber-400/12 text-amber-200'
            : 'border-white/[0.1] bg-[#0a0f1a] text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
        }`}
      >
        <Bookmark
          className={`h-3.5 w-3.5 ${saved ? 'fill-amber-300 text-amber-300' : 'text-slate-400'}`}
          aria-hidden="true"
        />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>

      <button
        type="button"
        onClick={handleShareGame}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0a0f1a] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-300 sm:text-sm"
      >
        {shared ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        ) : (
          <Share2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        )}
        <span>{shared ? 'Copied Link' : 'Share'}</span>
      </button>
    </div>
  );
}
