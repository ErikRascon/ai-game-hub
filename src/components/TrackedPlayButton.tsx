import { ArrowUpRight, Play } from 'lucide-react';
import { trackOutboundClick } from '../lib/supabase';
import { sanitizeLaunchUrl } from '../lib/urlSafety';

interface Props {
  gameId: string;
  playUrl: string;
  hostingType: 'external' | 'self-hosted';
  source?: string;
}

export default function TrackedPlayButton({
  gameId,
  playUrl,
  hostingType,
  source = 'game_page',
}: Props) {
  const isSelfHosted = hostingType === 'self-hosted';
  const href = isSelfHosted ? `/play/${gameId}` : sanitizeLaunchUrl(playUrl);
  const disabled = href === '#';

  function handleClick() {
    if (disabled) return;
    void trackOutboundClick(gameId, href, source);
  }

  if (disabled) {
    return (
      <span className="inline-flex items-center rounded-lg border border-white/[0.08] bg-slate-900 px-5 py-2.5 text-xs font-semibold text-slate-400">
        Link Unavailable
      </span>
    );
  }

  return (
    <a
      href={href}
      target={isSelfHosted ? '_self' : '_blank'}
      rel={isSelfHosted ? undefined : 'noopener noreferrer'}
      onClick={handleClick}
      className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400"
    >
      {isSelfHosted ? (
        <>
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>Arcade Mode</span>
        </>
      ) : (
        <>
          <span>Play Game</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </>
      )}
    </a>
  );
}
