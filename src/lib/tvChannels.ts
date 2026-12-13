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
}

export const TV_CHANNELS: readonly TvChannelMeta[] = [
  {
    slug: 'anime-pulse',
    number: 'CH 01',
    name: 'Anime Pulse',
    shortName: 'Anime',
    tagline: 'Trending seasonal anime, AniList chart movers, and fast 60-second hype recaps.',
    accent: '#f472b6',
    accentBg: 'from-pink-500/20 to-violet-950/60',
    backdropImage: '/images/genres/retro-rpg.jpg',
    motionTheme: 'sakura',
    dataSourceLabel: 'AniList GraphQL & Seasonal Charts',
  },
  {
    slug: 'arcade-news',
    number: 'CH 02',
    name: 'Arcade & Indie News',
    shortName: 'Gaming',
    tagline: 'Breakout browser games, WebGPU breakthroughs, game jams, and VibeArcade picks.',
    accent: '#34d399',
    accentBg: 'from-emerald-500/20 to-slate-950/60',
    backdropImage: '/images/hero-arcade.jpg',
    motionTheme: 'arcade',
    dataSourceLabel: 'Indie Game Feeds & VibeArcade Scout',
  },
  {
    slug: 'ai-tech-wire',
    number: 'CH 03',
    name: 'AI & Tech Wire',
    shortName: 'AI & Tech',
    tagline: 'Breaking AI coding agents, model launches, and solo-dev stack teardowns.',
    accent: '#38bdf8',
    accentBg: 'from-cyan-500/20 to-slate-950/60',
    backdropImage: '/images/genres/incremental-idle.jpg',
    motionTheme: 'neural',
    dataSourceLabel: 'Hacker News API & Developer Feeds',
  },
  {
    slug: 'internet-culture',
    number: 'CH 04',
    name: 'Internet & Pop Culture',
    shortName: 'Culture',
    tagline: 'Viral gaming moments, daily-puzzle crazes, and creator economy explainers.',
    accent: '#fbbf24',
    accentBg: 'from-amber-500/20 to-slate-950/60',
    backdropImage: '/images/genres/browser-mmo-io.jpg',
    motionTheme: 'synthwave',
    dataSourceLabel: 'Trending Web Culture & Creator Feeds',
  },
  {
    slug: 'science-future',
    number: 'CH 05',
    name: 'Science & Future Drops',
    shortName: 'Science',
    tagline: 'Space launches, robotics milestones, and frontier science in bite-sized drops.',
    accent: '#a78bfa',
    accentBg: 'from-violet-500/20 to-slate-950/60',
    backdropImage: '/images/genres/strategy-simulation.jpg',
    motionTheme: 'orbital',
    dataSourceLabel: 'NASA, Space & Frontier Tech Feeds',
  },
] as const;

export function getTvChannel(slug: string): TvChannelMeta {
  return TV_CHANNELS.find((c) => c.slug === slug) ?? TV_CHANNELS[0];
}
