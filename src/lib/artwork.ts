import { genreToSlug } from './genres';

const GAME_COVERS: Record<string, string> = {
  'crypt-of-sparks': '/images/games/crypt-of-sparks.svg',
  'deadblock-outpost': '/images/games/deadblock-outpost.svg',
  'crt-overload': '/images/games/crt-overload.svg',
  'turf-blitz': '/images/games/turf-blitz.svg',
  'stacker-tower': '/images/games/stacker-tower.svg',
  'neon-claw': '/images/games/neon-claw.svg',
  'coin-dozer': '/images/games/coin-dozer.svg',
  'vibe-jokers': '/images/games/vibe-jokers.svg',
  'prism-blocks': '/images/games/prism-blocks.svg',
  'neon-turf': '/images/games/neon-turf.svg',
  'pulse-dash': '/images/games/pulse-dash.svg',
  'ricochet-swarm': '/images/games/ricochet-swarm.svg',
  'viper-orbit': '/images/games/viper-orbit.svg',
  'vibe-defense': '/images/games/vibe-defense.svg',
  'drift-circuit': '/images/games/drift-circuit.svg',
  'vibe-beatbox': '/images/games/vibe-beatbox.svg',
  'neon-survivors': '/images/games/neon-survivors.svg',
  'neon-drop-merge': '/images/games/neon-drop-merge.svg',
  'neon-dodge': '/images/games/neon-dodge.svg',
  'azeroth-royale': '/images/games/azeroth-royale.svg',
  'neon-pulse-dodger': '/images/games/neon-pulse-dodger.jpg',
  'gridpulse-daily': '/images/games/gridpulse-daily.jpg',
  'vibeforge-idle': '/images/games/vibeforge-idle.jpg',
  'cryptdeck-mini': '/images/games/cryptdeck-mini.jpg',
  'antimatter-dimensions': '/images/games/antimatter-dimensions.svg',
  'aqua-sort': '/images/games/aqua-sort.svg',
  'azeroth-survivors': '/images/games/azeroth-survivors.svg',
  'azeroth-survivors-reborn': '/images/games/azeroth-survivors-reborn.svg',
  'cosyhex': '/images/games/cosyhex.svg',
  'crystal-cracker': '/images/games/crystal-cracker.svg',
  'dungeonbound': '/images/games/dungeonbound.svg',
  'league-of-liars': '/images/games/league-of-liars.svg',
  'lumiwisp': '/images/games/lumiwisp.svg',
  'one-more-crypt': '/images/games/one-more-crypt.svg',
  'pokerogue': '/images/games/pokerogue.svg',
  'shadow-arena': '/images/games/shadow-arena.svg',
  'smash-karts': '/images/games/smash-karts.svg',
  'star-dominion': '/images/games/star-dominion.svg',
  'suroi-io': '/images/games/suroi-io.svg',
  'the-evertree-must-live': '/images/games/the-evertree-must-live.svg',
  'vanguard-monsters': '/images/games/vanguard-monsters.svg',
  'warcraft-survivors': '/images/games/warcraft-survivors.svg',
  'worldguessr': '/images/games/worldguessr.svg',
};

export function getGenreCoverImage(genre: string): string {
  return `/images/genres/${genreToSlug(genre)}.jpg`;
}

export function getGameCoverImage(
  gameId: string,
  genre: string,
  explicitCover?: string
): string {
  if (explicitCover && !explicitCover.startsWith('/images/genres/')) {
    return explicitCover;
  }
  if (GAME_COVERS[gameId]) return GAME_COVERS[gameId];
  if (explicitCover) return explicitCover;
  return getGenreCoverImage(genre);
}
