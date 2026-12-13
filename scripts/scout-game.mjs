import fs from 'node:fs';
import path from 'node:path';

const RADAR_ONLY = process.argv.includes('--radar-only');
const apiKey = (process.env.GEMINI_API_KEY || '').trim();
const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

if (!RADAR_ONLY && !apiKey) {
  console.error('ERROR: GEMINI_API_KEY is missing (pass --radar-only to test live feed discovery without Gemini).');
  process.exit(1);
}

const GAMES_DIR = 'src/content/games';
const USER_AGENT = 'Mozilla/5.0 (compatible; VibeArcadeRadar/2.0; +https://ai-game-hub.pages.dev)';

const BLOCKED_HOSTS = new Set([
  'itch.io',
  'www.itch.io',
  'github.com',
  'www.github.com',
  'gitlab.com',
  'reddit.com',
  'www.reddit.com',
  'old.reddit.com',
  'i.redd.it',
  'v.redd.it',
  'youtu.be',
  'youtube.com',
  'www.youtube.com',
  'x.com',
  'twitter.com',
  'bsky.app',
  'discord.gg',
  'discord.com',
  'store.steampowered.com',
  'play.google.com',
  'apps.apple.com',
  'imgur.com',
  'i.imgur.com',
  'twitch.tv',
  'www.twitch.tv',
  'medium.com',
  'substack.com',
  'example.com',
  'www.example.com',
  'poki.com',
  'www.poki.com',
  'crazygames.com',
  'www.crazygames.com',
  'kongregate.com',
  'www.kongregate.com',
  'armorgames.com',
  'newgrounds.com',
]);

const SUBDOMAIN_REQUIRES_PATH = ['.itch.io'];

function normalizeUrl(raw) {
  try {
    const u = new URL(raw.trim());
    u.hash = '';
    const clean = u.toString().replace(/\/+$/, '');
    return clean.toLowerCase();
  } catch {
    return '';
  }
}

function loadExistingCatalog() {
  const slugs = [];
  const urls = new Set();
  const titles = [];

  if (!fs.existsSync(GAMES_DIR)) return { slugs, urls, titles };

  for (const file of fs.readdirSync(GAMES_DIR)) {
    if (!file.endsWith('.mdx') && !file.endsWith('.md')) continue;
    slugs.push(file.replace(/\.(mdx|md)$/, ''));
    const raw = fs.readFileSync(path.join(GAMES_DIR, file), 'utf8');
    const urlMatch = raw.match(/^playUrl:\s*(?:"([^"]+)"|'([^']+)'|(\S+))\s*$/m);
    if (urlMatch) {
      const normalized = normalizeUrl(urlMatch[1] || urlMatch[2] || urlMatch[3] || '');
      if (normalized) urls.add(normalized);
    }
    const titleMatch = raw.match(/^title:\s*(?:"([^"]+)"|'([^']+)'|(.+))\s*$/m);
    if (titleMatch) {
      titles.push((titleMatch[1] || titleMatch[2] || titleMatch[3] || '').trim());
    }
  }
  return { slugs, urls, titles };
}

function assertPlayableGameUrl(rawUrl, label = 'playUrl') {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid ${label}: "${rawUrl}" is not a valid URL.`);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Invalid ${label}: "${rawUrl}" must use http:// or https://.`);
  }

  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTS.has(host) || host.endsWith('.example.com') || host.endsWith('.reddit.com')) {
    throw new Error(`Invalid ${label}: "${rawUrl}" points to a blocked directory/social host (${host}).`);
  }

  if (/\.(png|jpe?g|gif|webp|mp4|webm|pdf|zip|exe|dmg)$/i.test(parsed.pathname)) {
    throw new Error(`Invalid ${label}: "${rawUrl}" points to a media/download file, not a browser game.`);
  }

  const isRoot = parsed.pathname === '/' || parsed.pathname.replace(/\/+$/, '') === '';
  if (isRoot && SUBDOMAIN_REQUIRES_PATH.some((suffix) => host.endsWith(suffix))) {
    throw new Error(`Invalid ${label}: "${rawUrl}" is a creator profile root, expected a specific game slug.`);
  }

  return parsed;
}

async function verifyPlayUrl(rawUrl) {
  assertPlayableGameUrl(rawUrl, 'playUrl');

  let response;
  try {
    response = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
    });
  } catch (err) {
    throw new Error(`Failed to fetch "${rawUrl}": ${err.message}`);
  }

  try {
    if (response.status !== 200) {
      throw new Error(`"${rawUrl}" returned HTTP ${response.status} (expected 200).`);
    }
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      throw new Error(`"${rawUrl}" returned non-HTML content-type (${contentType}).`);
    }
    if (response.url) {
      assertPlayableGameUrl(response.url, 'final redirected playUrl');
    }
    return response.url || rawUrl;
  } finally {
    await response.body?.cancel();
  }
}

function extractFirstUrlFromText(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s)\]>'"]+/gi) || [];
  for (const m of matches) {
    const cleaned = m.replace(/[.,;:!?]+$/, '');
    try {
      assertPlayableGameUrl(cleaned);
      return cleaned;
    } catch {}
  }
  return null;
}

function decodeXml(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchRedditCandidates() {
  const subs = ['WebGames', 'PBBG', 'incremental_games', 'playmygame'];
  const found = [];

  for (const sub of subs) {
    try {
      const res = await fetch(`https://www.reddit.com/r/${sub}/hot/.rss?limit=15`, {
        signal: AbortSignal.timeout(9000),
        headers: { 'User-Agent': 'script:vibearcade.radar:v2.0 (by /u/vibearcade_bot)' },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
      let match;
      while ((match = entryRegex.exec(xml)) !== null) {
        const block = match[1];
        const title = decodeXml((block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
        const contentRaw = (block.match(/<content[^>]*>([\s\S]*?)<\/content>/i) || [])[1] || '';
        const unescapedHtml = contentRaw
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"');
        const hrefMatches = unescapedHtml.match(/href="(https?:\/\/[^"]+)"/gi) || [];
        let candidateUrl = null;
        for (const h of hrefMatches) {
          const url = h.slice(6, -1);
          try {
            assertPlayableGameUrl(url);
            candidateUrl = url;
            break;
          } catch {}
        }
        if (!candidateUrl) {
          candidateUrl = extractFirstUrlFromText(unescapedHtml);
        }
        if (!candidateUrl || !title) continue;
        found.push({
          source: `r/${sub}`,
          title: title.slice(0, 140),
          url: candidateUrl,
          score: 20,
          snippet: decodeXml(unescapedHtml).slice(0, 220),
        });
      }
    } catch {}
  }
  return found;
}

async function fetchHackerNewsCandidates() {
  const found = [];
  try {
    const res = await fetch(
      'https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=browser%20game&hitsPerPage=20',
      { signal: AbortSignal.timeout(9000), headers: { 'User-Agent': USER_AGENT } }
    );
    if (!res.ok) return found;
    const json = await res.json();
    for (const hit of json?.hits || []) {
      if (!hit?.url) continue;
      try {
        assertPlayableGameUrl(hit.url);
        found.push({
          source: 'Show HN',
          title: String(hit.title || '').replace(/^Show HN:\s*/i, '').slice(0, 140),
          url: hit.url,
          score: Number(hit.points || 0),
          snippet: '',
        });
      } catch {}
    }
  } catch {}
  return found;
}

async function fetchItchWebCandidates() {
  const feeds = [
    'https://itch.io/games/new-and-popular/platform-web.xml',
    'https://itch.io/games/newest/platform-web.xml',
  ];
  const found = [];

  for (const feedUrl of feeds) {
    try {
      const res = await fetch(feedUrl, {
        signal: AbortSignal.timeout(9000),
        headers: { 'User-Agent': USER_AGENT },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
      let match;
      let count = 0;
      while ((match = itemRegex.exec(xml)) !== null && count < 12) {
        const block = match[1];
        const title = decodeXml((block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
        const link = decodeXml((block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]);
        const desc = decodeXml((block.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]);
        if (!title || !link) continue;
        try {
          assertPlayableGameUrl(link);
          found.push({
            source: 'itch.io Web',
            title: title.slice(0, 140),
            url: link,
            score: 10,
            snippet: desc.slice(0, 220),
          });
          count++;
        } catch {}
      }
    } catch {}
  }
  return found;
}

async function gatherVerifiedCandidates(existingUrls) {
  const [reddit, hn, itch] = await Promise.all([
    fetchRedditCandidates(),
    fetchHackerNewsCandidates(),
    fetchItchWebCandidates(),
  ]);

  // Round-robin interleave across Reddit, Show HN, and itch.io Web so every source gets verified
  const buckets = [
    reddit,
    hn.sort((a, b) => b.score - a.score),
    itch,
  ];
  const combined = [];
  const maxLen = Math.max(...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (bucket[i]) combined.push(bucket[i]);
    }
  }

  const seen = new Set(existingUrls);
  const unique = [];

  for (const c of combined) {
    const key = normalizeUrl(c.url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(c);
  }

  console.log(
    `Live radar fetched ${reddit.length} Reddit, ${hn.length} Show HN, ${itch.length} itch.io Web -> ${unique.length} new candidates.`
  );

  const verified = [];
  for (const candidate of unique.slice(0, 20)) {
    if (verified.length >= 8) break;
    try {
      const finalUrl = await verifyPlayUrl(candidate.url);
      if (existingUrls.has(normalizeUrl(finalUrl))) continue;
      verified.push({ ...candidate, url: finalUrl });
    } catch {}
  }

  return verified;
}

function extractPlayUrl(mdxContent) {
  const fm = String(mdxContent || '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return null;
  const m = fm[1].match(/^playUrl:\s*(?:"([^"]+)"|'([^']+)'|(\S+))\s*$/m);
  if (!m) return null;
  return (m[1] || m[2] || m[3] || '').trim();
}

async function main() {
  const catalog = loadExistingCatalog();
  const verifiedCandidates = await gatherVerifiedCandidates(catalog.urls);

  if (RADAR_ONLY) {
    console.log(`Verified HTTP 200 live candidates (${verifiedCandidates.length}):`);
    for (const c of verifiedCandidates) {
      console.log(`  [${c.source}] (score:${c.score}) ${c.title} -> ${c.url}`);
    }
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const candidatesText = verifiedCandidates.length
    ? verifiedCandidates
        .map(
          (c, i) =>
            `${i + 1}. [${c.source}] "${c.title}" | URL: ${c.url} | Notes: ${c.snippet || 'N/A'}`
        )
        .join('\n')
    : 'No RSS/API candidates returned; use Google Search to find a genuinely popular, live, free no-login browser game.';

  const prompt = `You are the live browser-game scout for VibeArcade.gg.
Already listed games (DO NOT duplicate any of these): ${catalog.titles.join(', ')}.

Verified live HTTP 200 browser game candidates discovered today:
${candidatesText}

Pick the SINGLE most fun, genuinely playable, free no-login browser game from the candidates above (skip blog posts, devlogs, tools, or non-game pages).
Return ONLY valid JSON with these exact two keys:
- "slug": kebab-case string (e.g. "azeroth-royale")
- "gameMdx": valid MDX for src/content/games/<slug>.mdx with YAML frontmatter:
  title: string
  tagline: 1 punchy sentence under 115 chars
  genre: one of "Bullet Heaven" | "Incremental & Idle" | "Roguelike Deckbuilder" | "Browser MMO & .io" | "Retro & RPG" | "Strategy & Simulation" | "Puzzle & Daily"
  hostingType: "external"
  playUrl: exact live playable URL from the candidate
  aiStack: array of 3 short tech tags
  engine: short engine string
  requiresWebGPU: boolean
  editorScore: number between 7.8 and 9.4
  releaseDate: ${today}
  creationMode: "fully-ai" | "ai-assisted" | "indie-human"

Keep the MDX body ULTRA-CONCISE (zero essays):
1 short punchy sentence describing the core gameplay loop, followed by "## Quick Tips" with exactly 3 crisp one-line bullet tips.`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json' },
  };
  if (verifiedCandidates.length === 0) {
    body.tools = [{ google_search: {} }];
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  const data = await res.json();
  if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('Gemini API error:', res.status, JSON.stringify(data, null, 2));
    process.exit(1);
  }

  const payload = JSON.parse(data.candidates[0].content.parts[0].text);
  if (!payload?.slug || !payload?.gameMdx) {
    console.error('ERROR: Gemini response missing required keys (slug, gameMdx).');
    process.exit(1);
  }

  const cleanSlug = String(payload.slug)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (catalog.slugs.includes(cleanSlug)) {
    console.error(`ERROR: Game slug "${cleanSlug}" already exists.`);
    process.exit(1);
  }

  const playUrl = extractPlayUrl(payload.gameMdx);
  if (!playUrl) {
    console.error('ERROR: Could not extract playUrl from generated gameMdx.');
    process.exit(1);
  }

  if (catalog.urls.has(normalizeUrl(playUrl))) {
    console.error(`ERROR: playUrl "${playUrl}" is already listed in VibeArcade.`);
    process.exit(1);
  }

  await verifyPlayUrl(playUrl);
  console.log(`Verified live playUrl (HTTP 200): ${playUrl}`);

  fs.mkdirSync(GAMES_DIR, { recursive: true });
  fs.writeFileSync(path.join(GAMES_DIR, `${cleanSlug}.mdx`), `${payload.gameMdx.trim()}\n`, 'utf8');
  console.log(`Drafted new game: ${GAMES_DIR}/${cleanSlug}.mdx`);
}

main().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});
