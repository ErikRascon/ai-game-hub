import { useEffect, useRef } from 'react';
import { drawGearShowcase, type GearItem } from '../lib/spriteGear';

interface Props {
  gear: GearItem;
  size?: number;
  className?: string;
}

// Lightweight, DPR-crisp animated gear preview canvas using drawGearShowcase()
export default function GearPreviewCanvas({ gear, size = 128, className = '' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    let rafId = 0;
    let visible = true;
    const startMs = performance.now();

    const obs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    obs?.observe(canvas);

    const tick = (now: number) => {
      if (visible) {
        const elapsed = (now - startMs) / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);
        drawGearShowcase(ctx, gear, size * 0.5, size * 0.5, size * 0.86, elapsed);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      obs?.disconnect();
    };
  }, [gear, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block select-none ${className}`}
      aria-label={`${gear.name} animated preview`}
    />
  );
}
