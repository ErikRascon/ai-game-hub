export interface SteamInspirationPick {
  title: string;
  vibe: string;
  priceHint: string;
  humbleSlug: string;
  steamAppId: string;
  genres: string[];
  gameIds?: string[];
}

const HUMBLE_PARTNER = (import.meta.env.PUBLIC_HUMBLE_PARTNER_ID || '').trim();

function buildPartnerUrl(pick: SteamInspirationPick): { url: string; label: string } {
  if (HUMBLE_PARTNER) {
    return {
      url: `https://www.humblebundle.com/store/${pick.humbleSlug}?partner=${encodeURIComponent(HUMBLE_PARTNER)}`,
      label: 'Get on Humble',
    };
  }
  return {
    url: `https://store.steampowered.com/app/${pick.steamAppId}/?utm_source=vibearcade&utm_medium=inspiration`,
    label: 'View on Steam',
  };
}

const STEAM_HITS: SteamInspirationPick[] = [
  {
    title: 'Balatro',
    vibe: 'Poker-combo roguelike with wild Joker multipliers',
    priceHint: '$14.99',
    humbleSlug: 'balatro',
    steamAppId: '2379780',
    genres: ['Roguelike Deckbuilder'],
    gameIds: ['vibe-jokers', 'league-of-liars'],
  },
  {
    title: 'Slay the Spire',
    vibe: 'The gold-standard tactical roguelike deckbuilder',
    priceHint: '$24.99',
    humbleSlug: 'slay-the-spire',
    steamAppId: '646570',
    genres: ['Roguelike Deckbuilder'],
    gameIds: ['cryptdeck-mini', 'vibe-jokers'],
  },
  {
    title: 'Shogun Showdown',
    vibe: 'Tight turn-based positioning & tile-combo runs',
    priceHint: '$14.99',
    humbleSlug: 'shogun-showdown',
    steamAppId: '2084000',
    genres: ['Roguelike Deckbuilder', 'Strategy & Simulation'],
  },
  {
    title: 'Vampire Survivors',
    vibe: 'Auto-firing gothic bullet-heaven horde survival',
    priceHint: '$4.99',
    humbleSlug: 'vampire-survivors',
    steamAppId: '1794680',
    genres: ['Bullet Heaven'],
    gameIds: ['neon-survivors', 'azeroth-survivors', 'warcraft-survivors', 'azeroth-survivors-reborn'],
  },
  {
    title: 'Brotato',
    vibe: 'Fast 6-weapon arena waves & broken shop synergies',
    priceHint: '$4.99',
    humbleSlug: 'brotato',
    steamAppId: '1942280',
    genres: ['Bullet Heaven'],
    gameIds: ['neon-survivors', 'neon-dodge', 'neon-pulse-dodger'],
  },
  {
    title: 'Halls of Torment',
    vibe: 'Retro 90s dark-fantasy horde survival',
    priceHint: '$4.99',
    humbleSlug: 'halls-of-torment',
    steamAppId: '2218750',
    genres: ['Bullet Heaven', 'Retro & RPG'],
  },
  {
    title: 'Cookie Clicker (Steam)',
    vibe: 'Iconic idle clicker with cloud saves & Steam mods',
    priceHint: '$4.99',
    humbleSlug: 'cookie-clicker',
    steamAppId: '1454400',
    genres: ['Incremental & Idle'],
    gameIds: ['vibeforge-idle', 'antimatter-dimensions'],
  },
  {
    title: 'Melvor Idle',
    vibe: 'Deep RuneScape-inspired idle RPG progression',
    priceHint: '$9.99',
    humbleSlug: 'melvor-idle',
    steamAppId: '1267910',
    genres: ['Incremental & Idle', 'Retro & RPG'],
  },
  {
    title: 'Dorfromantik',
    vibe: 'Peaceful hex-tile landscape strategy builder',
    priceHint: '$13.99',
    humbleSlug: 'dorfromantik',
    steamAppId: '1455840',
    genres: ['Strategy & Simulation', 'Puzzle & Daily'],
    gameIds: ['cosyhex', 'the-evertree-must-live'],
  },
  {
    title: 'Into the Breach',
    vibe: 'Compact squad-tactics puzzle strategy',
    priceHint: '$14.99',
    humbleSlug: 'into-the-breach',
    steamAppId: '590380',
    genres: ['Strategy & Simulation', 'Puzzle & Daily'],
    gameIds: ['star-dominion', 'gridpulse-daily'],
  },
  {
    title: 'Monster Sanctuary',
    vibe: 'Monster taming meets deep team-synergy RPG',
    priceHint: '$19.99',
    humbleSlug: 'monster-sanctuary',
    steamAppId: '814370',
    genres: ['Retro & RPG'],
    gameIds: ['pokerogue', 'vanguard-monsters'],
  },
  {
    title: 'Mini Metro',
    vibe: 'Minimalist subway-line coffee-break puzzle hit',
    priceHint: '$9.99',
    humbleSlug: 'mini-metro',
    steamAppId: '287980',
    genres: ['Puzzle & Daily'],
    gameIds: ['neon-drop-merge', 'aqua-sort', 'gridpulse-daily', 'worldguessr'],
  },
  {
    title: 'Super Animal Royale',
    vibe: 'Fast top-down 2D battle royale with instant matches',
    priceHint: 'Free',
    humbleSlug: 'super-animal-royale',
    steamAppId: '843380',
    genres: ['Browser MMO & .io'],
    gameIds: ['azeroth-royale', 'suroi-io', 'smash-karts'],
  },
  {
    title: 'Core Keeper',
    vibe: 'Co-op underground sandbox adventure & bosses',
    priceHint: '$19.99',
    humbleSlug: 'core-keeper',
    steamAppId: '1621690',
    genres: ['Browser MMO & .io', 'Retro & RPG'],
    gameIds: ['azeroth-royale', 'dungeonbound', 'one-more-crypt'],
  },
];

export interface ResolvedSteamPick {
  title: string;
  vibe: string;
  priceHint: string;
  url: string;
  ctaLabel: string;
}

export function getSteamInspirations(gameId: string, genre: string, limit = 3): ResolvedSteamPick[] {
  const scored = STEAM_HITS.map((pick) => {
    let score = 0;
    if (pick.gameIds?.includes(gameId)) score += 10;
    if (pick.genres.includes(genre)) score += 4;
    return { pick, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const selected = scored.length >= limit ? scored.slice(0, limit) : STEAM_HITS.slice(0, limit).map((pick) => ({ pick, score: 1 }));

  return selected.map(({ pick }) => {
    const resolved = buildPartnerUrl(pick);
    return {
      title: pick.title,
      vibe: pick.vibe,
      priceHint: pick.priceHint,
      url: resolved.url,
      ctaLabel: resolved.label,
    };
  });
}
