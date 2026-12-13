import fs from 'node:fs';

const CHANNELS = [
  'anime-pulse',
  'arcade-news',
  'ai-tech-wire',
  'internet-culture',
  'science-future',
];

const CHANNEL_COVERS = {
  'anime-pulse': '/images/genres/retro-rpg.jpg',
  'arcade-news': '/images/hero-arcade.jpg',
  'ai-tech-wire': '/images/genres/incremental-idle.jpg',
  'internet-culture': '/images/genres/browser-mmo-io.jpg',
  'science-future': '/images/genres/strategy-simulation.jpg',
};

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (!apiKey) {
  console.error('ERROR: GEMINI_API_KEY is missing.');
  process.exit(1);
}

const dayOfYear = Math.floor(
  (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
);
const requestedChannel = (process.env.TV_CHANNEL || '').trim();
const channel = CHANNELS.includes(requestedChannel)
  ? requestedChannel
  : CHANNELS[dayOfYear % CHANNELS.length];

const today = new Date().toISOString().slice(0, 10);
const availableGameIds = fs.existsSync('src/content/games')
  ? fs
      .readdirSync('src/content/games')
      .filter((f) => f.endsWith('.mdx') || f.endsWith('.md'))
      .map((f) => f.replace(/\.(mdx|md)$/, ''))
  : [];

async function fetchJsonSafe(url, options = {}) {
  try {
    const res = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(12000),
      headers: {
        'User-Agent': 'VibeArcade-TVScout/1.0 (+https://ai-game-hub.pages.dev)',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchChannelSignals(ch) {
  const items = [];

  if (ch === 'anime-pulse') {
    const query = `query {
      Page(page: 1, perPage: 6) {
        media(type: ANIME, sort: TRENDING_DESC) {
          title { english romaji }
          averageScore
          popularity
          episodes
          genres
          siteUrl
        }
      }
    }`;
    const data = await fetchJsonSafe('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    for (const m of data?.data?.Page?.media || []) {
      items.push({
        headline: m.title?.english || m.title?.romaji || 'Trending Anime',
        stats: `Score: ${m.averageScore ?? 'N/A'}% | Popularity: ${m.popularity ?? 'N/A'} | Genres: ${(m.genres || []).slice(0, 3).join(', ')}`,
        url: m.siteUrl || 'https://anilist.co/search/anime/trending',
      });
    }
  } else if (ch === 'science-future') {
    const data = await fetchJsonSafe(
      'https://api.spaceflightnewsapi.net/v4/articles/?limit=6'
    );
    for (const a of data?.results || []) {
      items.push({
        headline: a.title,
        stats: `${a.news_site || 'Spaceflight News'} — ${(a.summary || '').slice(0, 140)}`,
        url: a.url || 'https://www.nasa.gov/news/',
      });
    }
  } else {
    const queryMap = {
      'ai-tech-wire': 'AI OR LLM OR WebGPU OR coding',
      'arcade-news': 'browser game OR WebGL OR WebGPU OR indie game',
      'internet-culture': 'viral OR internet OR puzzle OR gaming',
    };
    const q = encodeURIComponent(queryMap[ch] || 'AI');
    const data = await fetchJsonSafe(
      `https://hn.algolia.com/api/v1/search?query=${q}&tags=story&hitsPerPage=6`
    );
    for (const hit of data?.hits || []) {
      if (!hit.title) continue;
      items.push({
        headline: hit.title,
        stats: `${hit.points ?? 0} points | ${hit.num_comments ?? 0} comments`,
        url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      });
    }
  }

  return items;
}

async function fetchTopViewerTopic(ch) {
  const data = await fetchJsonSafe('https://ai-game-hub.pages.dev/api/tv');
  const match = (data?.topics || [])
    .filter((t) => t.channelSlug === ch)
    .sort((a, b) => (b.votes || 0) - (a.votes || 0))[0];
  return match ? `${match.topicTitle} (${match.votes} viewer votes)` : null;
}

const [signals, viewerTopic] = await Promise.all([
  fetchChannelSignals(channel),
  fetchTopViewerTopic(channel),
]);

console.log(`Scouting VibeTV channel "${channel}" (${signals.length} live signals found)`);

const prompt = `You are the editor and showrunner for VibeTV on VibeArcade.gg—a fun, approachable gaming, anime, pop culture, and science web portal for everyday audiences.
Channel: "${channel}"
Date: ${today}
Top Community-Voted Topic Request: ${viewerTopic || 'None — pick the most entertaining angle from live signals'}
Available VibeArcade game IDs you may optionally cross-link in "relatedGameId": ${availableGameIds.join(', ')}

Live Public Signals Fetched Today:
${JSON.stringify(signals, null, 2)}

Write in a warm, energetic, human editorial voice (like a favorite YouTube gaming/anime/science creator). Avoid robotic buzzwords or mentioning "AI-generated" in the story copy.
Synthesize ONE 100% ORIGINAL, entertaining, copyright-safe 40-second visual story (NEVER copy source paragraphs verbatim; synthesize fresh commentary from the facts and cite the real source URLs).

Return ONLY valid JSON with these exact keys:
{
  "slug": "kebab-case-episode-slug-including-channel-and-date",
  "title": "Punchy episode title under 75 chars",
  "channel": "${channel}",
  "publishedDate": "${today}",
  "durationSeconds": 40,
  "formatStyle": "e.g. Fast-Cut Top 3 Breakdown | Live News Wire | Deep Explainer",
  "hook": "1 punchy hook sentence under 130 chars",
  "summary": "1-2 sentence episode description under 180 chars",
  "relatedGameId": "one exact game ID from the available list above, or omit",
  "coverImage": "${CHANNEL_COVERS[channel]}",
  "sources": [{ "label": "Source Name", "url": "https://..." }],
  "scenes": [
    {
      "heading": "ALL CAPS SHORT HEADING (3-6 WORDS)",
      "caption": "Crisp on-screen subtitle sentence under 125 chars",
      "narration": "Natural 1-2 sentence spoken voiceover script (18-30 words)",
      "statBadge": "SHORT STAT PILL (2-4 WORDS)",
      "durationSec": 8,
      "accentColor": "#34d399"
    }
  ]
}
Requirements: Include exactly 5 scenes. Every source URL must be a real https:// URL from the live signals (or https://anilist.co / https://news.ycombinator.com / https://www.nasa.gov/news/ if signals were sparse).`;

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  }
);

const data = await res.json();
if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
  console.error('Gemini API error:', res.status, JSON.stringify(data, null, 2));
  process.exit(1);
}

const rawEpisode = JSON.parse(data.candidates[0].content.parts[0].text);
const slug = String(rawEpisode.slug || `${channel}-${today}`)
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, '-')
  .replace(/(^-|-$)/g, '');

if (!Array.isArray(rawEpisode.scenes) || rawEpisode.scenes.length < 3) {
  console.error('ERROR: Generated episode must contain at least 3 scenes.');
  process.exit(1);
}

const validSources = (Array.isArray(rawEpisode.sources) ? rawEpisode.sources : []).filter(
  (s) => s?.label && typeof s?.url === 'string' && /^https?:\/\//.test(s.url)
);
if (validSources.length === 0) {
  console.error('ERROR: Generated episode has no valid http(s) source citations.');
  process.exit(1);
}

const cleanEpisode = {
  title: String(rawEpisode.title || '').trim(),
  channel,
  publishedDate: today,
  durationSeconds: Math.max(
    20,
    Math.min(
      180,
      rawEpisode.scenes.reduce((sum, s) => sum + (Number(s.durationSec) || 8), 0)
    )
  ),
  formatStyle: String(rawEpisode.formatStyle || 'AI Broadcast Drop').trim(),
  hook: String(rawEpisode.hook || '').trim(),
  summary: String(rawEpisode.summary || '').trim(),
  ...(rawEpisode.relatedGameId && availableGameIds.includes(rawEpisode.relatedGameId)
    ? { relatedGameId: rawEpisode.relatedGameId }
    : {}),
  coverImage: CHANNEL_COVERS[channel],
  sources: validSources,
  scenes: rawEpisode.scenes.map((s) => ({
    heading: String(s.heading || 'HIGHLIGHT').trim(),
    caption: String(s.caption || '').trim(),
    narration: String(s.narration || s.caption || '').trim(),
    ...(s.statBadge ? { statBadge: String(s.statBadge).trim() } : {}),
    durationSec: Math.max(4, Math.min(20, Number(s.durationSec) || 8)),
    ...(s.accentColor ? { accentColor: String(s.accentColor).trim() } : {}),
  })),
};

fs.mkdirSync('src/content/episodes', { recursive: true });
const outPath = `src/content/episodes/${slug}.json`;
fs.writeFileSync(outPath, `${JSON.stringify(cleanEpisode, null, 2)}\n`, 'utf8');
console.log(`Wrote VibeTV episode: ${outPath}`);
