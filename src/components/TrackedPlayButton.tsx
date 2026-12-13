import { trackOutboundClick } from '../lib/supabase';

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
  const href = isSelfHosted ? `/play/${gameId}` : playUrl;

  function handleClick() {
    void trackOutboundClick(gameId, href, source);
  }

  return (
    <a
      href={href}
      target={isSelfHosted ? '_self' : '_blank'}
      rel={isSelfHosted ? undefined : 'noopener noreferrer'}
      onClick={handleClick}
      className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
    >
      {isSelfHosted ? 'Open Full Arcade View ▶' : 'Play Official Web Build ↗'}
    </a>
  );
}
