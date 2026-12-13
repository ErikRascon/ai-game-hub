import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { renderGameOgSvg } from '../../lib/thumbnailSvg';

export async function getStaticPaths() {
  const games = await getCollection('games');
  return games.map((game) => ({
    params: { id: game.id },
    props: { game },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { game } = props as {
    game: Awaited<ReturnType<typeof getCollection<'games'>>>[number];
  };

  const svg = renderGameOgSvg({
    id: game.id,
    title: game.data.title,
    tagline: game.data.tagline,
    genre: game.data.genre,
    hostingType: game.data.hostingType,
    editorScore: game.data.editorScore,
  });

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
