import {
  ARCADE_SPRITES,
  getSpriteById,
  type ArcadeSprite,
  type SpriteSeriesId,
} from './sprites';

export interface WeeklyDropWave {
  waveNumber: number;
  code: string;
  title: string;
  subtitle: string;
  accent: string;
  focusSeries: SpriteSeriesId;
  clubExclusiveId: string;
  featuredIds: readonly string[];
}

export const SPRITE_CLUB_PRICE_MONTHLY = '$4.99/mo';
export const SPRITE_CLUB_PRICE_YEARLY = '$39/yr';

export const SPRITE_CLUB_PERKS = [
  'Instant claim of every Friday’s Weekly Club Mythic Sprite',
  '100-Sprite Mega Sanctuary capacity in Sprite World (vs 30 free)',
  '2× Daily Vibe Token Check-In + 150 Bonus Tokens every Friday',
  'Gold Crown badge on all leaderboards, Ad-Free Play & Cloud Save Sync',
] as const;

// Rotating Friday Weekly Release Schedule — append new waves here every week
// or run `node scripts/add-weekly-drop.mjs` to scaffold the next drop wave.
export const WEEKLY_DROPS: readonly WeeklyDropWave[] = [
  {
    waveNumber: 1,
    code: 'DROP #01',
    title: 'Neon Genesis',
    subtitle: 'Founding Sprite Club launch wave featuring Holo Prism & Diamond VIP originals.',
    accent: '#34d399',
    focusSeries: 'club',
    clubExclusiveId: 'club-genesis-star-club',
    featuredIds: [
      'club-diamond-corgi-club',
      'club-vibe-joker-holo',
      'club-neon-reaper-neon',
      'club-arcade-dragon-gold',
      'club-friday-cat-beats',
      'club-synth-ufo-cosmic',
    ],
  },
  {
    waveNumber: 2,
    code: 'DROP #02',
    title: 'Reef & Kaiju Surge',
    subtitle: 'Deep-sea swimmers collide with neon mini-kaijus & glowing magma drakes.',
    accent: '#22d3ee',
    focusSeries: 'ocean',
    clubExclusiveId: 'club-crown-axolotl-club',
    featuredIds: [
      'ocean-axolotl-holo',
      'ocean-narwhal-frost',
      'dinos-baby-kaiju-neon',
      'dinos-tiny-rex-gold',
      'club-golden-kaiju-gold',
      'ocean-mantis-shrimp-cosmic',
    ],
  },
  {
    waveNumber: 3,
    code: 'DROP #03',
    title: 'Snack & Retro Remix',
    subtitle: 'Midnight boba bears, ramen foxes & arcade legend homages in 8-bit neon.',
    accent: '#f472b6',
    focusSeries: 'snacks',
    clubExclusiveId: 'club-cyber-ramen-club',
    featuredIds: [
      'snacks-boba-bear-pastel',
      'snacks-taco-cat-shades',
      'snacks-donut-duck-holo',
      'legends-mustache-hero-gold',
      'legends-turbo-hog-neon',
      'legends-pocket-volt-beats',
    ],
  },
  {
    waveNumber: 4,
    code: 'DROP #04',
    title: 'Pocket Guild & Mythics',
    subtitle: 'Archmage owls, lucky mimics, emerald dragons & celestial phoenixes.',
    accent: '#a855f7',
    focusSeries: 'fantasy',
    clubExclusiveId: 'club-guild-phoenix-club',
    featuredIds: [
      'fantasy-archmage-owl-arcane',
      'fantasy-mimic-chest-gold',
      'fantasy-fairy-wisp-angel',
      'mythic-emerald-dragon-holo',
      'mythic-cosmic-phoenix-club',
      'mythic-frost-kitsune-frost',
    ],
  },
  {
    waveNumber: 5,
    code: 'DROP #05',
    title: 'Pets & Toon Chaos',
    subtitle: 'Corgi knights, shibes, slapstick hares & rocket coyotes on full bounce.',
    accent: '#fb923c',
    focusSeries: 'pets',
    clubExclusiveId: 'club-diamond-corgi-club',
    featuredIds: [
      'pets-corgi-knight-gold',
      'pets-shibe-inu-beats',
      'pets-chonk-tabby-holo',
      'toons-loony-hare-shades',
      'toons-anvil-duck-magma',
      'toons-coyote-acme-mecha',
    ],
  },
  {
    waveNumber: 6,
    code: 'DROP #06',
    title: 'Starlight Synthwave',
    subtitle: 'Saucer pilots, CRT buddies, mecha cats & stadium guitar shredders.',
    accent: '#38bdf8',
    focusSeries: 'bots',
    clubExclusiveId: 'club-infinity-bot-club',
    featuredIds: [
      'bots-crt-buddy-holo',
      'bots-mecha-cat-neon',
      'aliens-saucer-pilot-cosmic',
      'aliens-star-slime-angel',
      'pop-neon-dj-beats',
      'pop-shred-star-magma',
    ],
  },
];

// Anchor date: Friday epoch so waves rotate cleanly every Friday at 16:00 UTC
const EPOCH_MS = Date.UTC(2026, 11, 11, 16, 0, 0);
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function getActiveWeeklyDrop(nowMs = Date.now()): WeeklyDropWave {
  const weeksSince = Math.max(0, Math.floor((nowMs - EPOCH_MS) / WEEK_MS));
  const idx = weeksSince % WEEKLY_DROPS.length;
  return WEEKLY_DROPS[idx];
}

export function getNextDropTimestamp(nowMs = Date.now()): number {
  const weeksSince = Math.floor((nowMs - EPOCH_MS) / WEEK_MS);
  const nextWeekIndex = weeksSince + 1;
  return EPOCH_MS + nextWeekIndex * WEEK_MS;
}

export function formatDropCountdown(targetMs: number, nowMs = Date.now()): string {
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / (24 * 3600 * 1000));
  const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
  const mins = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  const secs = Math.floor((diff % (60 * 1000)) / 1000);
  return `${hours}h ${mins}m ${secs}s`;
}

export function getDropFeaturedSprites(wave: WeeklyDropWave): ArcadeSprite[] {
  const result: ArcadeSprite[] = [];
  const clubSprite = getSpriteById(wave.clubExclusiveId);
  if (clubSprite) result.push(clubSprite);
  for (const id of wave.featuredIds) {
    const sp = getSpriteById(id);
    if (sp && !result.some((r) => r.id === sp.id)) result.push(sp);
  }
  return result.length > 0 ? result : ARCADE_SPRITES.slice(0, 6);
}
