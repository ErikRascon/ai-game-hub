import { useEffect, useState } from 'react';
import {
  fetchGameVoteCount,
  hasUserVoted,
  upvoteGame,
} from '../lib/supabase';

interface Props {
  gameId: string;
  gameTitle: string;
  showShare?: boolean;
}

export default function GameUpvoteButton({
  gameId,
  gameTitle,
  showShare = true,
}: Props) {
  const [votes, setVotes] = useState<number>(0);
  const [voted, setVoted] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setVoted(hasUserVoted(gameId));
    fetchGameVoteCount(gameId).then((count) => setVotes(count));
  }, [gameId]);

  async function handleUpvote() {
    if (voted || busy) return;
    setBusy(true);
    try {
      const result = await upvoteGame(gameId, votes);
      setVotes(result.votes);
      setVoted(result.voted);
    } finally {
      setBusy(false);
    }
  }

  async function handleShare() {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/games/${gameId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleUpvote}
        disabled={voted || busy}
        aria-label={`Upvote ${gameTitle}`}
        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold transition ${
          voted
            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
            : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-emerald-500 hover:text-emerald-300'
        }`}
      >
        <span aria-hidden="true">{voted ? '▲' : '△'}</span>
        <span>{voted ? 'Upvoted' : 'Upvote'}</span>
        <span className="rounded bg-slate-900/90 px-2 py-0.5 text-xs font-extrabold text-emerald-400">
          {votes}
        </span>
      </button>

      {showShare && (
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
        >
          {copied ? 'Link Copied!' : 'Share for Votes'}
        </button>
      )}
    </div>
  );
}
