export const ALLOWED_GENRES = [
  'Bullet Heaven',
  'Incremental & Idle',
  'Roguelike Deckbuilder',
  'Browser MMO & .io',
  'Retro & RPG',
  'Strategy & Simulation',
  'Puzzle & Daily',
] as const;

export type AllowedGenre = (typeof ALLOWED_GENRES)[number];

export interface GenreMeta {
  name: AllowedGenre;
  slug: string;
  shortTagline: string;
  seoDescription: string;
}

export const GENRE_META: readonly GenreMeta[] = [
  {
    name: 'Bullet Heaven',
    slug: 'bullet-heaven',
    shortTagline: 'Auto-firing horde survivors, screen-filling builds, and fast 10-minute runs.',
    seoDescription:
      'Play the best free AI-made and indie Bullet Heaven survivor browser games with build guides, synergies, and zero downloads.',
  },
  {
    name: 'Incremental & Idle',
    slug: 'incremental-idle',
    shortTagline: 'Numbers-go-up automation loops, prestige resets, and satisfying background progression.',
    seoDescription:
      'Curated free Incremental and Idle browser games with optimal progression guides and prestige shortcuts.',
  },
  {
    name: 'Roguelike Deckbuilder',
    slug: 'roguelike-deckbuilder',
    shortTagline: 'Tactical card combos, drafting decisions, and high-stakes browser runs.',
    seoDescription:
      'Discover the best free Roguelike Deckbuilder browser games and strategy guides curated on VibeArcade.gg.',
  },
  {
    name: 'Browser MMO & .io',
    slug: 'browser-mmo-io',
    shortTagline: 'Instant-join multiplayer arenas, co-op raids, and persistent web worlds.',
    seoDescription:
      'Jump straight into the top free Browser MMO and .io games playable right in your tab with zero install.',
  },
  {
    name: 'Retro & RPG',
    slug: 'retro-rpg',
    shortTagline: 'Pixel-art dungeon crawlers, turn-based tactics, and nostalgic browser quests.',
    seoDescription:
      'Explore hand-picked Retro and RPG browser games with beginner walkthroughs and relic guides.',
  },
  {
    name: 'Strategy & Simulation',
    slug: 'strategy-simulation',
    shortTagline: 'Fleet commanders, city builders, and cozy hex-grid planners in your browser.',
    seoDescription:
      'Play the best free Strategy and Simulation browser games with fleet tips and progression guides.',
  },
  {
    name: 'Puzzle & Daily',
    slug: 'puzzle-daily',
    shortTagline: '2-minute coffee-break brain teasers, daily challenges, and tactile physics puzzles.',
    seoDescription:
      'Play the best free Puzzle and Daily browser games—no accounts, instant sessions, and clever mechanics.',
  },
] as const;

export function genreToSlug(genre: string): string {
  const found = GENRE_META.find((g) => g.name === genre);
  if (found) return found.slug;
  return genre
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function getGenreMetaBySlug(slug: string): GenreMeta | undefined {
  return GENRE_META.find((g) => g.slug === slug);
}
