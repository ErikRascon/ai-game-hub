import { genreToSlug } from './genres';

const GAME_COVERS: Record<string, string> = {
  'neon-drop-merge': '/images/games/neon-drop-merge.svg',
  'neon-dodge': '/images/games/neon-dodge.svg',
  'azeroth-royale': '/images/games/azeroth-royale.svg',
  'neon-pulse-dodger': '/images/games/neon-pulse-dodger.jpg',
  'gridpulse-daily': '/images/games/gridpulse-daily.jpg',
  'vibeforge-idle': '/images/games/vibeforge-idle.jpg',
  'cryptdeck-mini': '/images/games/cryptdeck-mini.jpg',
};

export function getGenreCoverImage(genre: string): string {
  return `/images/genres/${genreToSlug(genre)}.jpg`;
}

export function getGameCoverImage(
  gameId: string,
  genre: string,
  explicitCover?: string
): string {
  if (explicitCover) return explicitCover;
  if (GAME_COVERS[gameId]) return GAME_COVERS[gameId];
  return getGenreCoverImage(genre);
}
