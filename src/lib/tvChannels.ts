export const TV_CHANNEL_SLUGS = [
  'anime-pulse',
  'arcade-news',
  'ai-tech-wire',
  'internet-culture',
  'science-future',
] as const;

export type TvChannelSlug = (typeof TV_CHANNEL_SLUGS)[number];

export interface TvChannelMeta {
  slug: TvChannelSlug;
  number: string;
  name: string;
  shortName: string;
  tagline: string;
  accent: string;
  accentBg: string;
  backdropImage: string;
  motionTheme: 'sakura' | 'arcade' | 'neural' | 'synthwave' | 'orbital';
  dataSourceLabel: string;
  chords: number[][];
}

export const TV_CHANNELS: readonly TvChannelMeta[] = [
  {
    slug: 'anime-pulse',
    number: 'CH 01',
    name: 'Anime Pulse',
    shortName: 'Anime',
    tagline: 'Seasonal anime hits, chart risers, and quick 45-second watchlist recaps.',
    accent: '#f472b6',
    accentBg: 'from-pink-500/20 to-violet-950/60',
    backdropImage: '/images/genres/retro-rpg.jpg',
    motionTheme: 'sakura',
    dataSourceLabel: 'AniList & Seasonal Charts',
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ],
  },
  {
    slug: 'arcade-news',
    number: 'CH 02',
    name: 'Indie Arcade',
    shortName: 'Gaming',
    tagline: 'Breakout browser games, hidden indie gems, and community spotlights.',
    accent: '#34d399',
    accentBg: 'from-emerald-500/20 to-slate-950/60',
    backdropImage: '/images/hero-arcade.jpg',
    motionTheme: 'arcade',
    dataSourceLabel: 'Indie Game Feeds & Editor Picks',
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 349.23],
      [261.63, 329.63, 392.0, 493.88],
      [196.0, 246.94, 293.66, 349.23],
    ],
  },
  {
    slug: 'ai-tech-wire',
    number: 'CH 03',
    name: 'Tech & Creators',
    shortName: 'Tech',
    tagline: 'How solo creators build ambitious games, cool web tech, and creative tools.',
    accent: '#38bdf8',
    accentBg: 'from-cyan-500/20 to-slate-950/60',
    backdropImage: '/images/genres/incremental-idle.jpg',
    motionTheme: 'neural',
    dataSourceLabel: 'Tech News & Creator Stories',
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 293.66],
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 440.0, 523.25],
    ],
  },
  {
    slug: 'internet-culture',
    number: 'CH 04',
    name: 'Pop Culture',
    shortName: 'Culture',
    tagline: 'Daily puzzle crazes, viral web moments, and bite-sized internet explainers.',
    accent: '#fbbf24',
    accentBg: 'from-amber-500/20 to-slate-950/60',
    backdropImage: '/images/genres/browser-mmo-io.jpg',
    motionTheme: 'synthwave',
    dataSourceLabel: 'Trending Web Culture',
    chords: [
      [293.66, 349.23, 440.0, 523.25],
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 392.0],
    ],
  },
  {
    slug: 'science-future',
    number: 'CH 05',
    name: 'Space & Science',
    shortName: 'Science',
    tagline: 'Rocket launches, orbital factories, and wild breakthroughs explained simply.',
    accent: '#a78bfa',
    accentBg: 'from-violet-500/20 to-slate-950/60',
    backdropImage: '/images/genres/strategy-simulation.jpg',
    motionTheme: 'orbital',
    dataSourceLabel: 'NASA & Spaceflight News',
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [220.0, 261.63, 329.63, 440.0],
      [261.63, 329.63, 392.0, 493.88],
    ],
  },
] as const;

export function getTvChannel(slug: string): TvChannelMeta {
  return TV_CHANNELS.find((c) => c.slug === slug) ?? TV_CHANNELS[0];
}
