import type { CSSProperties } from 'react';
import type { ArcadeSprite } from '../lib/sprites';

interface Props {
  sprite: ArcadeSprite;
  className?: string;
  animate?: boolean;
  locked?: boolean;
  label?: boolean;
}

export default function SpriteAvatar({
  sprite,
  className = 'h-12 w-12',
  animate = true,
  locked = false,
  label = false,
}: Props) {
  // Deterministic staggered delay based on sprite number so neighboring sprites never move in unison
  const delaySec = -((sprite.number * 0.37) % 3.2);
  const motionClass =
    animate && !locked ? `sprite-live sprite-motion-${sprite.motion}` : '';
  const mythicGlow =
    !locked && sprite.rarity === 'mythic' ? 'sprite-holo-filter' : '';

  const style = {
    '--sprite-delay': `${delaySec.toFixed(2)}s`,
  } as CSSProperties;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} ${motionClass} ${mythicGlow} ${
        locked ? 'opacity-45 saturate-50' : ''
      } transition-transform duration-200`}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label ? sprite.name : undefined}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: sprite.svgInner }}
    />
  );
}
