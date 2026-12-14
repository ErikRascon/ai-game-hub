export type GfxQuality = 'high' | 'low';

const GFX_QUALITY_KEY = 'vibearcade_gfx_quality_v1';
export const GFX_QUALITY_EVENT = 'vibearcade:gfx-quality';

export function readGfxQuality(): GfxQuality {
  if (typeof window === 'undefined') return 'high';
  try {
    const saved = window.localStorage.getItem(GFX_QUALITY_KEY);
    if (saved === 'low' || saved === 'high') return saved;
  } catch {}
  return 'high';
}

export function saveGfxQuality(next: GfxQuality): GfxQuality {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GFX_QUALITY_KEY, next);
      window.dispatchEvent(new CustomEvent(GFX_QUALITY_EVENT, { detail: next }));
    } catch {}
  }
  return next;
}

export function detectWebGlSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const test = document.createElement('canvas');
    return Boolean(test.getContext('webgl2') || test.getContext('webgl'));
  } catch {
    return false;
  }
}
