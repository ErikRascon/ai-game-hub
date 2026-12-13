import fs from 'node:fs';

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
const title = (process.env.GAME_TITLE || '').trim();
const playUrl = (process.env.PLAY_URL || '').trim();
const genre = (process.env.GENRE || 'Bullet Heaven').trim();
const notes = (process.env.NOTES || '').trim();

if (!apiKey) {
  console.error('ERROR: GEMINI_API_KEY is missing. Add it under Settings -> Secrets and variables -> Actions.');
  process.exit(1);
}

if (!title || !playUrl) {
  console.error('ERROR: GAME_TITLE and PLAY_URL are required.');
  process.exit(1);
}

const slug = title
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '');

const today = new Date().toISOString().slice(0, 10);

const prompt = `Output ONLY valid MDX content (no markdown code fences) for an Astro content collection.
Frontmatter fields required:
title: "${title}"
tagline: (1 sentence under 115 chars)
genre: "${genre}"
hostingType: "external"
playUrl: "${playUrl}"
aiStack: (JSON array of 3 string tags)
engine: (string)
requiresWebGPU: (boolean)
editorScore: (number between 7.5 and 9.5)
releaseDate: ${today}

Body: Write two concise Markdown sections "## Why It’s Worth Playing" and "## Gameplay Tips" based on: ${notes}`;

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  }
);

const data = await res.json();

if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
  console.error('Gemini API error:', res.status, JSON.stringify(data, null, 2));
  process.exit(1);
}

const mdx = data.candidates[0].content.parts[0].text
  .replace(/^```[a-z]*\s*/i, '')
  .replace(/\s*```$/i, '')
  .trim();

fs.mkdirSync('src/content/games', { recursive: true });
fs.writeFileSync(`src/content/games/${slug}.mdx`, `${mdx}\n`, 'utf8');
console.log(`Successfully created src/content/games/${slug}.mdx`);
