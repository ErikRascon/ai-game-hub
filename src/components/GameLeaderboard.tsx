import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Check, Crown, Flame, Medal, Send, Trophy } from 'lucide-react';
import { getSpriteById } from '../lib/sprites';
import { readWallet } from '../lib/vibeTokens';

interface ScoreEntry {
  id: number;
  initials: string;
  score: number;
  spriteId: string;
  isSupporter?: boolean;
  createdAt: string;
}

interface Props {
  gameId: string;
  gameTitle: string;
  tournamentSponsorName?: string;
  tournamentSponsorUrl?: string;
  tournamentPrize?: string;
}

const INITIALS_STORAGE_KEY = 'vibearcade_arcade_initials_v1';
const SYNC_CODE_KEY = 'vibearcade_cloud_sync_code_v1';

export default function GameLeaderboard({
  gameId,
  gameTitle,
  tournamentSponsorName = '',
  tournamentSponsorUrl = '',
  tournamentPrize = 'Top 3 Featured Every Monday',
}: Props) {
  const [scope, setScope] = useState<'weekly' | 'all' | 'daily'>('weekly');
  const [entries, setEntries] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [initials, setInitials] = useState('');
  const [pendingScore, setPendingScore] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(INITIALS_STORAGE_KEY);
      if (saved) setInitials(saved.toUpperCase().slice(0, 3));
    } catch {}
  }, []);

  async function loadBoard(nextScope: 'weekly' | 'all' | 'daily') {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/scores?gameId=${encodeURIComponent(gameId)}&scope=${nextScope}`,
        { cache: 'no-store' }
      );
      if (!res.ok) throw new Error('load failed');
      const data = await res.json();
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBoard(scope);
  }, [gameId, scope]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type?: string; gameId?: string; score?: number }
        | null;
      if (!data || data.type !== 'VIBEARCADE_SCORE') return;
      if (data.gameId && data.gameId !== gameId) return;
      const numeric = Math.floor(Number(data.score) || 0);
      if (numeric > 0) {
        setPendingScore((prev) => (prev && prev > numeric ? prev : numeric));
        setFeedback(null);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [gameId]);

  async function handleSubmitScore(event: FormEvent) {
    event.preventDefault();
    if (submitting || !pendingScore) return;
    const clean = initials
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 3);
    if (clean.length < 2) {
      setFeedback({ ok: false, text: 'Enter 2–3 arcade initials (A-Z, 0-9).' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      let syncCode = '';
      try {
        localStorage.setItem(INITIALS_STORAGE_KEY, clean);
        syncCode = localStorage.getItem(SYNC_CODE_KEY) || '';
      } catch {}
      const wallet = readWallet();
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId,
          initials: clean,
          score: pendingScore,
          spriteId: wallet.equippedSpriteId || '',
          syncCode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'Could not submit score.' });
        return;
      }
      setFeedback({
        ok: true,
        text: `Posted ${pendingScore.toLocaleString()} as ${clean} (Rank #${data.rank || 1})!`,
      });
      setPendingScore(null);
      await loadBoard(scope);
    } catch {
      setFeedback({ ok: false, text: 'Network error posting score.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label={`${gameTitle} Leaderboard`}
      className="mt-6 rounded-2xl border border-white/[0.08] bg-[#0e1422]/90 p-5"
    >
      {/* Weekly Sponsored Tournament Ribbon */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            <Flame className="h-3 w-3 text-amber-300" aria-hidden="true" />
            <span>Weekly Challenge</span>
          </span>
          <span className="font-medium text-slate-200">{tournamentPrize}</span>
        </div>
        {tournamentSponsorName && tournamentSponsorUrl ? (
          <a
            href={tournamentSponsorUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="text-[11px] font-semibold text-amber-300 hover:underline"
          >
            Presented by {tournamentSponsorName}
          </a>
        ) : (
          <a href="/sponsor" className="text-[11px] font-semibold text-amber-300/90 hover:underline">
            Sponsor a Tournament &rarr;
          </a>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-white">
            Arcade Leaderboard
          </h2>
        </div>

        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#080c14] p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setScope('weekly')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
              scope === 'weekly'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="h-3 w-3" aria-hidden="true" />
            <span>This Week</span>
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
              scope === 'all'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Medal className="h-3 w-3" aria-hidden="true" />
            <span>All-Time</span>
          </button>
          <button
            type="button"
            onClick={() => setScope('daily')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
              scope === 'daily'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="h-3 w-3" aria-hidden="true" />
            <span>Today</span>
          </button>
        </div>
      </div>

      {pendingScore !== null && (
        <form
          onSubmit={handleSubmitScore}
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5"
        >
          <div className="text-xs">
            <div className="font-semibold text-emerald-300">New Run Recorded</div>
            <div className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-white">
              {pendingScore.toLocaleString()} pts
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={3}
              value={initials}
              onChange={(e) =>
                setInitials(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
              }
              placeholder="AAA"
              aria-label="3-letter arcade initials"
              className="w-20 rounded-lg border border-white/15 bg-[#080c14] px-2.5 py-2 text-center font-mono text-sm font-bold uppercase tracking-widest text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-55"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? 'Posting...' : 'Post Score'}</span>
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <p
          role="status"
          className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${
            feedback.ok ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.ok && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{feedback.text}</span>
        </p>
      )}

      <div className="mt-4">
        {loading ? (
          <div className="py-5 text-center text-xs text-slate-500">
            Loading scores...
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#080c14]/60 px-4 py-5 text-center text-xs text-slate-400">
            No scores in this bracket yet. Finish a run above to claim{' '}
            <strong className="text-amber-300">#1</strong> with your 3-letter arcade tag!
          </div>
        ) : (
          <ol className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#080c14]/85">
            {entries.map((entry, idx) => {
              const sprite = getSpriteById(entry.spriteId);
              const rank = idx + 1;
              return (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 text-center font-mono font-bold tabular-nums ${
                        rank === 1
                          ? 'text-amber-300'
                          : rank === 2
                            ? 'text-slate-200'
                            : rank === 3
                              ? 'text-amber-500'
                              : 'text-slate-500'
                      }`}
                    >
                      #{rank}
                    </span>

                    {sprite ? (
                      <svg
                        viewBox="0 0 64 64"
                        className="h-5 w-5 shrink-0"
                        aria-hidden="true"
                        dangerouslySetInnerHTML={{ __html: sprite.svgInner }}
                      />
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[10px] font-bold text-slate-400">
                        {entry.initials[0]}
                      </span>
                    )}

                    <span
                      className={`font-mono text-sm font-bold tracking-wider ${
                        entry.isSupporter ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {entry.initials}
                    </span>

                    {entry.isSupporter && (
                      <Crown className="h-3.5 w-3.5 text-amber-300" aria-label="Vibe Club Supporter" />
                    )}
                  </div>

                  <span className="font-mono text-sm font-bold tabular-nums text-emerald-300">
                    {entry.score.toLocaleString()}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <p className="mt-3 text-[11px] text-slate-500">
        Play a run above to unlock 1-click score posting. Equipped{' '}
        <a href="/prizes" className="text-amber-300/90 hover:underline">
          Prize Machine sprites
        </a>{' '}
        &amp; Vibe Club crowns appear beside your initials.
      </p>
    </section>
  );
}
