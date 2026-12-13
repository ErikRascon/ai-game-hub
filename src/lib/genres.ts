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
    shortTagline: 'Auto-firing horde survivors and fast 10-minute runs.',
    seoDescription:
      'Play free indie Bullet Heaven survivor games right in your browser with zero downloads.',
  },
  {
    name: 'Incremental & Idle',
    slug: 'incremental-idle',
    shortTagline: 'Numbers-go-up automation, upgrades, and prestige loops.',
    seoDescription:
      'Play curated free Incremental and Idle browser games with instant local saves.',
  },
  {
    name: 'Roguelike Deckbuilder',
    slug: 'roguelike-deckbuilder',
    shortTagline: 'Card combos, quick drafts, and tactical browser runs.',
    seoDescription:
      'Play free Roguelike Deckbuilder games directly in your browser—no downloads or logins.',
  },
  {
    name: 'Browser MMO & .io',
    slug: 'browser-mmo-io',
    shortTagline: 'Instant-join battle royales, multiplayer arenas, and web worlds.',
    seoDescription:
      'Jump into free Browser MMO and .io multiplayer games right in your tab with zero install.',
  },
  {
    name: 'Retro & RPG',
    slug: 'retro-rpg',
    shortTagline: 'Pixel dungeons, roguelite battlers, and classic web quests.',
    seoDescription:
      'Play free Retro and RPG browser games instantly with zero downloads.',
  },
  {
    name: 'Strategy & Simulation',
    slug: 'strategy-simulation',
    shortTagline: 'Fleet tactics, cozy hex builders, and sandbox sims.',
    seoDescription:
      'Play free Strategy and Simulation browser games right in your tab.',
  },
  {
    name: 'Puzzle & Daily',
    slug: 'puzzle-daily',
    shortTagline: 'Quick daily brain teasers and physics merge games.',
    seoDescription:
      'Play free Puzzle and Daily browser games—instant sessions, no accounts needed.',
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
