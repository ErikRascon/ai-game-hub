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
      <span className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold text-slate-400">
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
      className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400"
    >
      {isSelfHosted ? 'Arcade Mode ▶' : 'Play Game ↗'}
    </a>
  );
}
