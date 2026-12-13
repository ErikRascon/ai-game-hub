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
- "gameMdx": valid MDX for src/content/games/<slug>.mdx with YAML frontmatter (title, tagline, genre [must be one of: Bullet Heaven | Incremental & Idle | Roguelike Deckbuilder | Browser MMO & .io | Retro & RPG | Strategy & Simulation | Puzzle & Daily], hostingType: "external", playUrl, aiStack [array of 3 strings], engine, requiresWebGPU [boolean], editorScore [number 7.5-9.5], releaseDate: ${today}) followed by "## Why It’s Worth Playing" and "## Gameplay Tips"
- "guideMdx": valid MDX for src/content/guides/<slug>-guide.mdx with YAML frontmatter (title, gameId: "<slug>", guideType: "Build Guide", updatedDate: ${today}, description) followed by "## Early Priorities" and "## Synergy & Progression Tips"`;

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
fs.mkdirSync('src/content/games', { recursive: true });
fs.mkdirSync('src/content/guides', { recursive: true });
fs.writeFileSync(`src/content/games/${payload.slug}.mdx`, `${payload.gameMdx.trim()}\n`, 'utf8');
fs.writeFileSync(`src/content/guides/${payload.slug}-guide.mdx`, `${payload.guideMdx.trim()}\n`, 'utf8');
console.log(`Generated game and guide for: ${payload.slug}`);
