import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() || 'https://ai-game-hub.pages.dev').replace(/\/$/, '');
  const [games, guides] = await Promise.all([
    getCollection('games'),
    getCollection('guides'),
  ]);

  const items = [
    ...games.map((g) => ({
      title: `${g.data.title} (${g.data.genre}) — ${g.data.editorScore}/10`,
      link: `${baseUrl}/games/${g.id}`,
      description: g.data.tagline,
      pubDate: g.data.releaseDate,
    })),
    ...guides.map((guide) => ({
      title: `[Guide] ${guide.data.title}`,
      link: `${baseUrl}/guides/${guide.id}`,
      description: guide.data.description,
      pubDate: guide.data.updatedDate,
    })),
  ].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>VibeArcade.gg — Curated AI-Made &amp; Indie Browser Games</title>
    <link>${baseUrl}</link>
    <description>Playable AI-made browser games, instant-play arcade originals, and strategy build guides.</description>
    <language>en-us</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
${items
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <pubDate>${item.pubDate.toUTCString()}</pubDate>
      <description>${escapeXml(item.description)}</description>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
