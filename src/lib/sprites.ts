export type SpriteRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ArcadeSprite {
  id: string;
  name: string;
  rarity: SpriteRarity;
  color: string;
  accent: string;
  tagline: string;
  svgInner: string;
}

export const RARITY_CONFIG: Record<
  SpriteRarity,
  { label: string; odds: number; badgeClass: string; glow: string }
> = {
  common: {
    label: 'Common',
    odds: 55,
    badgeClass: 'border-slate-600 bg-slate-800 text-slate-200',
    glow: 'rgba(148, 163, 184, 0.35)',
  },
  rare: {
    label: 'Rare',
    odds: 28,
    badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    glow: 'rgba(34, 211, 238, 0.45)',
  },
  epic: {
    label: 'Epic',
    odds: 13,
    badgeClass: 'border-violet-400/50 bg-violet-500/20 text-violet-200',
    glow: 'rgba(167, 139, 250, 0.55)',
  },
  legendary: {
    label: 'Legendary',
    odds: 4,
    badgeClass: 'border-amber-400/70 bg-amber-400/20 text-amber-200',
    glow: 'rgba(251, 191, 36, 0.7)',
  },
};

export const ARCADE_SPRITES: readonly ArcadeSprite[] = [
  // Common (8)
  {
    id: 'neon-slime',
    name: 'Neon Slime',
    rarity: 'common',
    color: '#34d399',
    accent: '#a7f3d0',
    tagline: 'Bouncy little blob born inside a 60fps canvas.',
    svgInner:
      '<path d="M16 44 C16 24 22 18 32 18 C42 18 48 24 48 44 Q32 50 16 44Z" fill="#34d399"/><ellipse cx="26" cy="26" rx="4" ry="2.5" fill="#a7f3d0" opacity="0.8"/><circle cx="26" cy="34" r="3" fill="#020617"/><circle cx="38" cy="34" r="3" fill="#020617"/><path d="M29 39 Q32 42 35 39" stroke="#020617" stroke-width="2" fill="none" stroke-linecap="round"/>',
  },
  {
    id: 'pixel-duck',
    name: 'Pixel Duck',
    rarity: 'common',
    color: '#fbbf24',
    accent: '#fde68a',
    tagline: 'Rubber-duck debugger turned arcade mascot.',
    svgInner:
      '<rect x="20" y="20" width="22" height="16" rx="4" fill="#fbbf24"/><rect x="16" y="34" width="30" height="14" rx="5" fill="#f59e0b"/><rect x="40" y="26" width="9" height="5" rx="2" fill="#fb7185"/><circle cx="35" cy="26" r="2.5" fill="#020617"/><rect x="22" y="38" width="12" height="5" rx="2" fill="#fde68a"/>',
  },
  {
    id: 'byte-frog',
    name: 'Byte Frog',
    rarity: 'common',
    color: '#4ade80',
    accent: '#bbf7d0',
    tagline: 'Hops cleanly between browser tabs.',
    svgInner:
      '<circle cx="22" cy="22" r="7" fill="#4ade80"/><circle cx="42" cy="22" r="7" fill="#4ade80"/><ellipse cx="32" cy="36" rx="18" ry="13" fill="#22c55e"/><circle cx="22" cy="22" r="3" fill="#020617"/><circle cx="42" cy="22" r="3" fill="#020617"/><path d="M24 38 Q32 44 40 38" stroke="#020617" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  },
  {
    id: 'crt-buddy',
    name: 'CRT Buddy',
    rarity: 'common',
    color: '#38bdf8',
    accent: '#bae6fd',
    tagline: 'Warm phosphor glow and happy scanlines.',
    svgInner:
      '<rect x="14" y="16" width="36" height="28" rx="6" fill="#334155" stroke="#38bdf8" stroke-width="2.5"/><rect x="19" y="21" width="26" height="18" rx="3" fill="#0f172a"/><circle cx="27" cy="29" r="2.5" fill="#38bdf8"/><circle cx="37" cy="29" r="2.5" fill="#38bdf8"/><path d="M28 34 Q32 37 36 34" stroke="#34d399" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="24" y="45" width="16" height="4" rx="2" fill="#475569"/>',
  },
  {
    id: 'spark-moth',
    name: 'Spark Moth',
    rarity: 'common',
    color: '#f472b6',
    accent: '#fbcfe8',
    tagline: 'Drawn straight toward high-score screens.',
    svgInner:
      '<ellipse cx="21" cy="32" rx="11" ry="14" fill="#f472b6" transform="rotate(-18 21 32)"/><ellipse cx="43" cy="32" rx="11" ry="14" fill="#f472b6" transform="rotate(18 43 32)"/><ellipse cx="32" cy="34" rx="6" ry="13" fill="#fde047"/><circle cx="30" cy="28" r="2" fill="#020617"/><circle cx="34" cy="28" r="2" fill="#020617"/>',
  },
  {
    id: 'cube-crab',
    name: 'Cube Crab',
    rarity: 'common',
    color: '#fb7185',
    accent: '#fecdd3',
    tagline: 'Side-steps bullet waves with zero effort.',
    svgInner:
      '<rect x="18" y="26" width="28" height="18" rx="6" fill="#fb7185"/><circle cx="14" cy="22" r="6" fill="#f43f5e"/><circle cx="50" cy="22" r="6" fill="#f43f5e"/><circle cx="26" cy="34" r="2.5" fill="#020617"/><circle cx="38" cy="34" r="2.5" fill="#020617"/><rect x="20" y="44" width="5" height="6" rx="2" fill="#f43f5e"/><rect x="39" y="44" width="5" height="6" rx="2" fill="#f43f5e"/>',
  },
  {
    id: 'glow-shroom',
    name: 'Glow Shroom',
    rarity: 'common',
    color: '#2dd4bf',
    accent: '#99f6e4',
    tagline: 'Grants +1 cozy vibe wherever you place it.',
    svgInner:
      '<path d="M12 34 C12 18 22 14 32 14 C42 14 52 18 52 34 Z" fill="#2dd4bf"/><rect x="24" y="34" width="16" height="14" rx="4" fill="#e2e8f0"/><circle cx="24" cy="23" r="3" fill="#99f6e4"/><circle cx="39" cy="25" r="2.5" fill="#99f6e4"/><circle cx="29" cy="40" r="2" fill="#020617"/><circle cx="35" cy="40" r="2" fill="#020617"/>',
  },
  {
    id: 'turbo-snail',
    name: 'Turbo Snail',
    rarity: 'common',
    color: '#a78bfa',
    accent: '#ddd6fe',
    tagline: 'Slow and steady until the nitro shell kicks in.',
    svgInner:
      '<circle cx="26" cy="32" r="13" fill="#a78bfa"/><circle cx="26" cy="32" r="7" fill="none" stroke="#ddd6fe" stroke-width="2.5"/><path d="M18 45 L46 45 C50 45 52 40 48 37 L37 37" fill="#34d399"/><circle cx="46" cy="39" r="2" fill="#020617"/>',
  },

  // Rare (6)
  {
    id: 'cyber-cat',
    name: 'Cyber Cat',
    rarity: 'rare',
    color: '#22d3ee',
    accent: '#a5f3fc',
    tagline: 'Wears neon shades and never misses a combo.',
    svgInner:
      '<polygon points="16,28 20,13 30,22" fill="#22d3ee"/><polygon points="48,28 44,13 34,22" fill="#22d3ee"/><circle cx="32" cy="34" r="16" fill="#0891b2"/><rect x="19" y="28" width="26" height="8" rx="3" fill="#020617" stroke="#67e8f9" stroke-width="1.8"/><rect x="22" y="30" width="8" height="4" fill="#34d399"/><rect x="34" y="30" width="8" height="4" fill="#34d399"/><path d="M29 41 Q32 44 35 41" stroke="#a5f3fc" stroke-width="2" fill="none" stroke-linecap="round"/>',
  },
  {
    id: 'laser-fox',
    name: 'Laser Fox',
    rarity: 'rare',
    color: '#fb923c',
    accent: '#fed7aa',
    tagline: 'Quick reflexes made for bullet-heaven dodging.',
    svgInner:
      '<polygon points="15,28 19,11 30,22" fill="#f97316"/><polygon points="49,28 45,11 34,22" fill="#f97316"/><polygon points="16,30 32,48 48,30 32,20" fill="#fb923c"/><polygon points="24,36 32,48 40,36" fill="#fff7ed"/><circle cx="26" cy="31" r="2.5" fill="#020617"/><circle cx="38" cy="31" r="2.5" fill="#020617"/><circle cx="32" cy="45" r="2.5" fill="#020617"/>',
  },
  {
    id: 'astro-otter',
    name: 'Astro Otter',
    rarity: 'rare',
    color: '#38bdf8',
    accent: '#e0f2fe',
    tagline: 'Floats through zero-gravity puzzle grids.',
    svgInner:
      '<circle cx="32" cy="32" r="20" fill="none" stroke="#bae6fd" stroke-width="2.5" opacity="0.85"/><circle cx="32" cy="34" r="13" fill="#d97706"/><ellipse cx="32" cy="38" rx="8" ry="6" fill="#fef3c7"/><circle cx="27" cy="32" r="2.5" fill="#020617"/><circle cx="37" cy="32" r="2.5" fill="#020617"/><ellipse cx="32" cy="36" rx="3" ry="2" fill="#020617"/>',
  },
  {
    id: 'synth-owl',
    name: 'Synth Owl',
    rarity: 'rare',
    color: '#818cf8',
    accent: '#c7d2fe',
    tagline: 'Stays up late cracking par on daily puzzles.',
    svgInner:
      '<ellipse cx="32" cy="35" rx="16" ry="17" fill="#6366f1"/><circle cx="25" cy="30" r="6" fill="#fef08a"/><circle cx="39" cy="30" r="6" fill="#fef08a"/><circle cx="25" cy="30" r="3" fill="#020617"/><circle cx="39" cy="30" r="3" fill="#020617"/><polygon points="29,36 35,36 32,42" fill="#f59e0b"/>',
  },
  {
    id: 'plasma-squid',
    name: 'Plasma Squid',
    rarity: 'rare',
    color: '#e879f9',
    accent: '#f5d0fe',
    tagline: 'Eight tentacles for simultaneous combo chains.',
    svgInner:
      '<path d="M18 34 C18 16 46 16 46 34 Z" fill="#d946ef"/><rect x="20" y="34" width="4" height="14" rx="2" fill="#e879f9"/><rect x="27" y="34" width="4" height="16" rx="2" fill="#e879f9"/><rect x="34" y="34" width="4" height="16" rx="2" fill="#e879f9"/><rect x="41" y="34" width="4" height="14" rx="2" fill="#e879f9"/><circle cx="26" cy="27" r="2.8" fill="#020617"/><circle cx="38" cy="27" r="2.8" fill="#020617"/>',
  },
  {
    id: 'mecha-bee',
    name: 'Mecha Bee',
    rarity: 'rare',
    color: '#facc15',
    accent: '#fef9c3',
    tagline: 'Hums at a steady 60Hz idle tick rate.',
    svgInner:
      '<ellipse cx="24" cy="20" rx="8" ry="5" fill="#bae6fd" opacity="0.8"/><ellipse cx="40" cy="20" rx="8" ry="5" fill="#bae6fd" opacity="0.8"/><ellipse cx="32" cy="35" rx="17" ry="12" fill="#facc15"/><rect x="24" y="24" width="4" height="22" fill="#0f172a"/><rect x="33" y="24" width="4" height="22" fill="#0f172a"/><circle cx="43" cy="33" r="2.5" fill="#020617"/>',
  },

  // Epic (4)
  {
    id: 'holo-ghost',
    name: 'Holo Ghost',
    rarity: 'epic',
    color: '#c084fc',
    accent: '#f3e8ff',
    tagline: 'Phases smoothly through every red laser ring.',
    svgInner:
      '<path d="M16 48 V28 A16 16 0 0 1 48 28 V48 L42 43 L37 48 L32 43 L27 48 L22 43 Z" fill="#a855f7" stroke="#e9d5ff" stroke-width="2"/><circle cx="26" cy="30" r="3.5" fill="#34d399"/><circle cx="38" cy="30" r="3.5" fill="#34d399"/>',
  },
  {
    id: 'void-knight',
    name: 'Void Knight',
    rarity: 'epic',
    color: '#6366f1',
    accent: '#34d399',
    tagline: 'Champion of Floor 8 in CryptDeck Mini.',
    svgInner:
      '<path d="M18 46 V24 C18 15 46 15 46 24 V46 Z" fill="#1e1b4b" stroke="#818cf8" stroke-width="2.5"/><polygon points="18,22 12,11 25,18" fill="#818cf8"/><polygon points="46,22 52,11 39,18" fill="#818cf8"/><rect x="22" y="28" width="20" height="7" rx="3" fill="#020617"/><circle cx="27" cy="31.5" r="2.5" fill="#34d399"/><circle cx="37" cy="31.5" r="2.5" fill="#34d399"/>',
  },
  {
    id: 'volt-kitsune',
    name: 'Volt Kitsune',
    rarity: 'epic',
    color: '#f43f5e',
    accent: '#fde047',
    tagline: 'Nine glowing tails crackling with arcade lightning.',
    svgInner:
      '<polygon points="14,30 18,10 30,22" fill="#f43f5e"/><polygon points="50,30 46,10 34,22" fill="#f43f5e"/><polygon points="16,30 32,50 48,30 32,18" fill="#fff1f2" stroke="#f43f5e" stroke-width="2"/><path d="M22 30 L28 32 L22 34" stroke="#f43f5e" stroke-width="2" fill="none"/><path d="M42 30 L36 32 L42 34" stroke="#f43f5e" stroke-width="2" fill="none"/><polygon points="32,20 35,26 32,29 29,26" fill="#fbbf24"/>',
  },
  {
    id: 'star-golem',
    name: 'Star Golem',
    rarity: 'epic',
    color: '#38bdf8',
    accent: '#fbbf24',
    tagline: 'Forged from deep-space asteroids and pure focus.',
    svgInner:
      '<polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/><polygon points="32,22 40,32 32,42 24,32" fill="#fbbf24"/><circle cx="32" cy="32" r="3.5" fill="#ffffff"/>',
  },

  // Legendary (2)
  {
    id: 'emerald-dragon',
    name: 'Emerald Dragon',
    rarity: 'legendary',
    color: '#10b981',
    accent: '#fbbf24',
    tagline: 'Mythic guardian of the VibeArcade high-score board.',
    svgInner:
      '<polygon points="12,26 20,10 29,22" fill="#fbbf24"/><polygon points="52,26 44,10 35,22" fill="#fbbf24"/><path d="M16 44 C14 26 22 18 32 18 C42 18 50 26 48 44 L32 52 Z" fill="#10b981" stroke="#a7f3d0" stroke-width="2"/><polygon points="24,30 29,33 24,35" fill="#fef08a"/><polygon points="40,30 35,33 40,35" fill="#fef08a"/><path d="M26 42 L32 45 L38 42" stroke="#fbbf24" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  },
  {
    id: 'cosmic-phoenix',
    name: 'Cosmic Phoenix',
    rarity: 'legendary',
    color: '#f59e0b',
    accent: '#f43f5e',
    tagline: 'Rises every morning with a golden streak multiplier.',
    svgInner:
      '<path d="M8 30 Q20 14 32 28 Q44 14 56 30 Q44 42 32 36 Q20 42 8 30Z" fill="#f43f5e"/><circle cx="32" cy="30" r="12" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/><polygon points="29,33 35,33 32,40" fill="#ea580c"/><circle cx="28" cy="28" r="2.2" fill="#020617"/><circle cx="36" cy="28" r="2.2" fill="#020617"/><polygon points="32,10 36,19 28,19" fill="#fde047"/>',
  },
];

export function getSpriteById(id?: string | null): ArcadeSprite | undefined {
  if (!id) return undefined;
  return ARCADE_SPRITES.find((s) => s.id === id);
}

export function rollCapsuleSprite(): ArcadeSprite {
  const roll = Math.random() * 100;
  let rarity: SpriteRarity = 'common';
  if (roll < 4) rarity = 'legendary';
  else if (roll < 17) rarity = 'epic';
  else if (roll < 45) rarity = 'rare';

  const pool = ARCADE_SPRITES.filter((s) => s.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? ARCADE_SPRITES[0];
}
