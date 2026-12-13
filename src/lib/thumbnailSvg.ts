export interface ThumbnailPalette {
  bgStart: string;
  bgEnd: string;
  primary: string;
  secondary: string;
  accent: string;
}

const GENRE_PALETTES: Record<string, ThumbnailPalette> = {
  'Bullet Heaven': {
    bgStart: '#062c2b',
    bgEnd: '#020617',
    primary: '#34d399',
    secondary: '#fb7185',
    accent: '#fbbf24',
  },
  'Incremental & Idle': {
    bgStart: '#0b2b26',
    bgEnd: '#020617',
    primary: '#10b981',
    secondary: '#fbbf24',
    accent: '#38bdf8',
  },
  'Roguelike Deckbuilder': {
    bgStart: '#1e1338',
    bgEnd: '#020617',
    primary: '#a78bfa',
    secondary: '#34d399',
    accent: '#f472b6',
  },
  'Browser MMO & .io': {
    bgStart: '#08263b',
    bgEnd: '#020617',
    primary: '#38bdf8',
    secondary: '#34d399',
    accent: '#fbbf24',
  },
  'Retro & RPG': {
    bgStart: '#1c1932',
    bgEnd: '#020617',
    primary: '#34d399',
    secondary: '#f59e0b',
    accent: '#818cf8',
  },
  'Strategy & Simulation': {
    bgStart: '#0d1f3c',
    bgEnd: '#020617',
    primary: '#22d3ee',
    secondary: '#6366f1',
    accent: '#34d399',
  },
  'Puzzle & Daily': {
    bgStart: '#0a2930',
    bgEnd: '#020617',
    primary: '#2dd4bf',
    secondary: '#fbbf24',
    accent: '#38bdf8',
  },
};

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function escapeSvgText(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getGenrePalette(genre: string): ThumbnailPalette {
  return GENRE_PALETTES[genre] || GENRE_PALETTES['Bullet Heaven'];
}

export function buildGenreVectorArtwork(
  genre: string,
  seed: number,
  palette: ThumbnailPalette
): string {
  const rand = seededRand(seed);
  const cx = 420 + Math.round((rand() - 0.5) * 40);
  const cy = 175 + Math.round((rand() - 0.5) * 26);

  if (genre === 'Bullet Heaven') {
    const orbs = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + rand() * 0.4;
      const dist = 52 + (i % 3) * 34 + rand() * 18;
      const x = Math.round(cx + Math.cos(a) * dist);
      const y = Math.round(cy + Math.sin(a) * dist * 0.72);
      const r = 4 + (i % 3) * 2;
      const fill = i % 4 === 0 ? palette.accent : palette.secondary;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="0.9"/>`;
    }).join('');
    return `
      <circle cx="${cx}" cy="${cy}" r="118" fill="none" stroke="${palette.primary}" stroke-width="1.5" stroke-dasharray="8 8" opacity="0.45"/>
      <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="${palette.secondary}" stroke-width="1.5" opacity="0.5"/>
      ${orbs}
      <polygon points="${cx},${cy - 22} ${cx + 18},${cy + 14} ${cx},${cy + 5} ${cx - 18},${cy + 14}" fill="${palette.primary}" stroke="#ecfdf5" stroke-width="1.5"/>
    `;
  }

  if (genre === 'Roguelike Deckbuilder') {
    return `
      <g transform="translate(${cx - 20}, ${cy})">
        <rect x="-70" y="-66" width="84" height="118" rx="12" fill="#0f172a" stroke="${palette.primary}" stroke-width="2.5" transform="rotate(-14)"/>
        <rect x="-32" y="-76" width="84" height="118" rx="12" fill="#0f172a" stroke="${palette.secondary}" stroke-width="2.5" transform="rotate(2)"/>
        <rect x="8" y="-62" width="84" height="118" rx="12" fill="#0f172a" stroke="${palette.accent}" stroke-width="2.5" transform="rotate(17)"/>
        <polygon points="10,-40 28,-14 10,12 -8,-14" fill="${palette.secondary}" opacity="0.9"/>
        <circle cx="10" cy="-14" r="6" fill="#ffffff"/>
      </g>
    `;
  }

  if (genre === 'Puzzle & Daily') {
    const cells: string[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const on = rand() > 0.45;
        const x = cx - 84 + c * 42;
        const y = cy - 78 + r * 42;
        cells.push(
          `<rect x="${x}" y="${y}" width="34" height="34" rx="7" fill="${
            on ? palette.primary : '#0f172a'
          }" fill-opacity="${on ? '0.88' : '0.75'}" stroke="${
            on ? '#ccfbf1' : palette.accent
          }" stroke-width="1.6"/>`
        );
      }
    }
    return `
      <line x1="${cx - 120}" y1="${cy - 40}" x2="${cx + 120}" y2="${cy + 40}" stroke="${palette.accent}" stroke-width="2.5" opacity="0.65"/>
      ${cells.join('')}
    `;
  }

  if (genre === 'Incremental & Idle') {
    return `
      <circle cx="${cx}" cy="${cy}" r="94" fill="none" stroke="${palette.primary}" stroke-width="10" stroke-dasharray="220 380" stroke-linecap="round" opacity="0.8"/>
      <circle cx="${cx}" cy="${cy}" r="68" fill="none" stroke="${palette.secondary}" stroke-width="8" stroke-dasharray="180 280" stroke-linecap="round" opacity="0.9"/>
      <circle cx="${cx}" cy="${cy}" r="36" fill="${palette.primary}" fill-opacity="0.22" stroke="${palette.primary}" stroke-width="2.5"/>
      <path d="M${cx - 14} ${cy + 8} L${cx} ${cy - 14} L${cx + 14} ${cy + 8} M${cx} ${cy - 14} L${cx} ${cy + 18}" fill="none" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  }

  if (genre === 'Strategy & Simulation') {
    return `
      <polygon points="${cx},${cy - 86} ${cx + 76},${cy - 43} ${cx + 76},${cy + 43} ${cx},${cy + 86} ${cx - 76},${cy + 43} ${cx - 76},${cy - 43}" fill="${palette.primary}" fill-opacity="0.1" stroke="${palette.primary}" stroke-width="2"/>
      <polygon points="${cx},${cy - 52} ${cx + 46},${cy - 26} ${cx + 46},${cy + 26} ${cx},${cy + 52} ${cx - 46},${cy + 26} ${cx - 46},${cy - 26}" fill="none" stroke="${palette.accent}" stroke-width="1.8" stroke-dasharray="6 5"/>
      <path d="M${cx - 90} ${cy + 48} Q${cx} ${cy - 45} ${cx + 96} ${cy - 32}" fill="none" stroke="${palette.secondary}" stroke-width="2.5"/>
      <circle cx="${cx}" cy="${cy}" r="12" fill="${palette.primary}"/>
      <circle cx="${cx + 76}" cy="${cy - 43}" r="7" fill="${palette.accent}"/>
      <circle cx="${cx - 76}" cy="${cy + 43}" r="7" fill="${palette.secondary}"/>
    `;
  }

  if (genre === 'Retro & RPG') {
    return `
      <path d="M${cx - 64} ${cy + 78} V${cy - 18} A64 64 0 0 1 ${cx + 64} ${cy - 18} V${cy + 78} Z" fill="#0f172a" fill-opacity="0.72" stroke="${palette.primary}" stroke-width="2.5"/>
      <polygon points="${cx},${cy - 46} ${cx + 26},${cy - 6} ${cx},${cy + 34} ${cx - 26},${cy - 6}" fill="${palette.secondary}" fill-opacity="0.85" stroke="#fef3c7" stroke-width="2"/>
      <circle cx="${cx - 88}" cy="${cy - 10}" r="10" fill="${palette.primary}" opacity="0.85"/>
      <circle cx="${cx + 88}" cy="${cy - 10}" r="10" fill="${palette.primary}" opacity="0.85"/>
    `;
  }

  // Browser MMO & .io
  return `
    <circle cx="${cx}" cy="${cy}" r="96" fill="none" stroke="${palette.primary}" stroke-width="2" opacity="0.5"/>
    <circle cx="${cx}" cy="${cy}" r="42" fill="${palette.primary}" fill-opacity="0.18" stroke="${palette.secondary}" stroke-width="2"/>
    <line x1="${cx - 78}" y1="${cy - 32}" x2="${cx}" y2="${cy}" stroke="${palette.primary}" stroke-width="2"/>
    <line x1="${cx + 78}" y1="${cy + 28}" x2="${cx}" y2="${cy}" stroke="${palette.accent}" stroke-width="2"/>
    <line x1="${cx + 42}" y1="${cy - 68}" x2="${cx}" y2="${cy}" stroke="${palette.secondary}" stroke-width="2"/>
    <circle cx="${cx - 78}" cy="${cy - 32}" r="11" fill="${palette.primary}"/>
    <circle cx="${cx + 78}" cy="${cy + 28}" r="11" fill="${palette.accent}"/>
    <circle cx="${cx + 42}" cy="${cy - 68}" r="9" fill="${palette.secondary}"/>
    <circle cx="${cx}" cy="${cy}" r="14" fill="#ffffff"/>
  `;
}

export function renderGameOgSvg(params: {
  id: string;
  title: string;
  tagline: string;
  genre: string;
  hostingType: 'external' | 'self-hosted';
  editorScore: number;
}): string {
  const { id, title, tagline, genre, hostingType, editorScore } = params;
  const seed = hashSeed(`${id}:${title}`);
  const palette = getGenrePalette(genre);
  const motif = buildGenreVectorArtwork(genre, seed, palette);
  const isOnSite = hostingType === 'self-hosted';
  const safeTitle = escapeSvgText(title.length > 28 ? `${title.slice(0, 27)}…` : title);
  const safeTagline = escapeSvgText(tagline.length > 84 ? `${tagline.slice(0, 83)}…` : tagline);
  const safeGenre = escapeSvgText(genre.toUpperCase());
  const badgeLabel = isOnSite ? 'PLAYABLE ON-SITE' : 'EXTERNAL WEB BUILD';
  const badgeBg = isOnSite ? '#10b981' : '#1e293b';
  const badgeText = isOnSite ? '#020617' : '#e2e8f0';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bgStart}"/>
      <stop offset="100%" stop-color="${palette.bgEnd}"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#334155" stroke-width="1" opacity="0.28"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <g transform="translate(360, 40) scale(1.65)">${motif}</g>
  <rect x="0" y="0" width="760" height="630" fill="#020617" opacity="0.72"/>
  <rect x="64" y="64" width="248" height="40" rx="10" fill="${badgeBg}"/>
  <text x="84" y="90" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="16" font-weight="900" letter-spacing="1.4" fill="${badgeText}">${badgeLabel}</text>
  <text x="64" y="156" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="22" font-weight="800" letter-spacing="2" fill="${palette.primary}">${safeGenre}</text>
  <text x="64" y="246" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="62" font-weight="900" fill="#ffffff">${safeTitle}</text>
  <text x="64" y="308" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" font-weight="500" fill="#cbd5e1">${safeTagline}</text>
  <rect x="64" y="476" width="210" height="68" rx="14" fill="#0f172a" stroke="${palette.primary}" stroke-width="2"/>
  <text x="90" y="519" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="30" font-weight="900" fill="${palette.primary}">SCORE ${editorScore}/10</text>
  <text x="64" y="590" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="22" font-weight="800" fill="#94a3b8">VibeArcade.gg — Curated Playable Browser Games</text>
</svg>`;
}
