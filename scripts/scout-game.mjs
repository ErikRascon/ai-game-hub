import fs from 'node:fs';

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (!apiKey) {
  console.error('ERROR: GEMINI_API_KEY is missing.');
  process.exit(1);
}

const existing = fs.existsSync('src/content/games')
  ? fs.readdirSync('src/content/games').join(', ')
  : 'none';

const today = new Date().toISOString().slice(0, 10);

const prompt = `You are the autonomous curator for VibeArcade.gg.
Existing game files (DO NOT repeat these): ${existing}.
Pick ONE real, free, playable browser game from itch.io or the web (no login required, works directly in a browser) and return ONLY valid JSON with these exact keys:
- "slug": kebab-case string
- "gameMdx": valid MDX for src/content/games/<slug>.mdx with YAML frontmatter (title, tagline, genre [must be one of: Bullet Heaven | Incremental & Idle | Roguelike Deckbuilder | Browser MMO & .io | Retro & RPG | Strategy & Simulation | Puzzle & Daily], hostingType: "external", playUrl [must be a direct, specific playable game URL with a non-root path such as https://creator.itch.io/game-slug — NEVER a root homepage like https://itch.io or https://itch.io/], aiStack [array of 3 strings], engine, requiresWebGPU [boolean], editorScore [number 7.5-9.5], releaseDate: ${today}, creationMode ["fully-ai" | "ai-assisted" | "indie-human"]) followed by "## Why It’s Worth Playing" and "## Gameplay Tips"
- "guideMdx": valid MDX for src/content/guides/<slug>-guide.mdx with YAML frontmatter (title, gameId: "<slug>", guideType: "Build Guide", updatedDate: ${today}, description) followed by "## Early Priorities" and "## Synergy & Progression Tips"`;

function extractPlayUrl(mdxContent) {
  const frontmatterMatch = String(mdxContent || '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatterMatch) return null;
  const playUrlMatch = frontmatterMatch[1].match(/^playUrl:\s*(?:"([^"]+)"|'([^']+)'|(\S+))\s*$/m);
  if (!playUrlMatch) return null;
  return (playUrlMatch[1] || playUrlMatch[2] || playUrlMatch[3] || '').trim();
}

const BLOCKED_GENERIC_HOSTS = new Set([
  'itch.io',
  'www.itch.io',
  'github.com',
  'www.github.com',
  'example.com',
  'www.example.com',
]);

function assertSpecificGameUrl(rawUrl, label = 'playUrl') {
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
  if (BLOCKED_GENERIC_HOSTS.has(host) || host.endsWith('.example.com')) {
    throw new Error(
      `Invalid ${label}: "${rawUrl}" points to a generic/non-game host (${host}). Expected a direct playable game URL.`
    );
  }

  if (parsed.pathname === '/' || parsed.pathname.replace(/\/+$/, '') === '') {
    throw new Error(
      `Invalid ${label}: "${rawUrl}" is a root-only domain (pathname is "/"). Expected a specific game URL.`
    );
  }

  return parsed;
}

async function verifyPlayUrl(rawUrl) {
  assertSpecificGameUrl(rawUrl, 'playUrl');

  let response;
  try {
    response = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
      headers: {
        'User-Agent': 'VibeArcade-Scout/1.0 (+https://ai-game-hub.pages.dev)',
      },
    });
  } catch (err) {
    throw new Error(`Failed to fetch playUrl "${rawUrl}": ${err.message}`);
  }

  try {
    if (response.status !== 200) {
      throw new Error(
        `playUrl "${rawUrl}" returned HTTP ${response.status} (expected HTTP 200).`
      );
    }

    if (response.url) {
      assertSpecificGameUrl(response.url, 'final redirected playUrl');
    }
  } finally {
    await response.body?.cancel();
  }
}

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  }
);

const data = await res.json();
if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
  console.error('Gemini API error:', res.status, JSON.stringify(data, null, 2));
  process.exit(1);
}

const payload = JSON.parse(data.candidates[0].content.parts[0].text);
if (!payload?.slug || !payload?.gameMdx || !payload?.guideMdx) {
  console.error('ERROR: Gemini response missing required keys (slug, gameMdx, guideMdx).');
  process.exit(1);
}

const playUrl = extractPlayUrl(payload.gameMdx);
if (!playUrl) {
  console.error('ERROR: Could not extract playUrl from generated gameMdx frontmatter.');
  process.exit(1);
}

try {
  await verifyPlayUrl(playUrl);
  console.log(`Verified playUrl (HTTP 200): ${playUrl}`);
} catch (err) {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
}

fs.mkdirSync('src/content/games', { recursive: true });
fs.mkdirSync('src/content/guides', { recursive: true });
fs.writeFileSync(`src/content/games/${payload.slug}.mdx`, `${payload.gameMdx.trim()}\n`, 'utf8');
fs.writeFileSync(`src/content/guides/${payload.slug}-guide.mdx`, `${payload.guideMdx.trim()}\n`, 'utf8');
console.log(`Generated game and guide for: ${payload.slug}`);
