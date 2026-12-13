import { useEffect, useState } from 'react';
import { Check, ChevronUp, Share2 } from 'lucide-react';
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
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleUpvote}
        disabled={voted || busy}
        aria-label={`Upvote ${gameTitle}`}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
          voted
            ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
            : 'border-white/[0.1] bg-[#0a0f1a] text-slate-200 hover:border-emerald-400/50 hover:text-emerald-300'
        }`}
      >
        <ChevronUp className={`h-4 w-4 ${voted ? 'text-emerald-300' : 'text-slate-400'}`} aria-hidden="true" />
        <span>{voted ? 'Upvoted' : 'Upvote'}</span>
        <span className="ml-0.5 rounded bg-white/[0.06] px-1.5 py-0.5 text-xs font-bold tabular-nums text-emerald-300">
          {votes}
        </span>
      </button>

      {showShare && (
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0a0f1a] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-400/40 hover:text-emerald-300"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          ) : (
            <Share2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          )}
          <span>{copied ? 'Link Copied' : 'Share'}</span>
        </button>
      )}
    </div>
  );
}
