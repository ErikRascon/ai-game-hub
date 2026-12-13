import fs from 'node:fs';

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
const title = (process.env.GAME_TITLE || '').trim();
const playUrl = (process.env.PLAY_URL || '').trim();
const genre = (process.env.GENRE || 'Bullet Heaven').trim();
const notes = (process.env.NOTES || '').trim();
const withGuide = (process.env.WITH_GUIDE || 'true').trim().toLowerCase() !== 'false';

if (!apiKey) {
  console.error('ERROR: GEMINI_API_KEY is missing.');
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

async function callGemini(promptText) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
      }),
    }
  );
  const data = await res.json();
  if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('Gemini API error:', res.status, JSON.stringify(data, null, 2));
    process.exit(1);
  }
  return data.candidates[0].content.parts[0].text
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

const gamePrompt = `Output ONLY valid MDX content (no markdown code fences) for an Astro content collection.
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
creationMode: ("fully-ai" | "ai-assisted" | "indie-human")

Body: Write two concise Markdown sections "## Why It’s Worth Playing" and "## Gameplay Tips" based on: ${notes}`;

const gameMdx = await callGemini(gamePrompt);
fs.mkdirSync('src/content/games', { recursive: true });
fs.writeFileSync(`src/content/games/${slug}.mdx`, `${gameMdx}\n`, 'utf8');
console.log(`Wrote src/content/games/${slug}.mdx`);

if (withGuide) {
  const guidePrompt = `Output ONLY valid MDX content (no markdown code fences) for an Astro guides collection.
Frontmatter fields required:
title: "${title}: Best Builds & Beginner Tips"
gameId: "${slug}"
guideType: "Build Guide"
updatedDate: ${today}
description: (SEO summary under 150 chars)

Body: Write two concise Markdown sections "## Early Priorities" and "## Synergy & Progression Tips" based on: ${notes}`;

  const guideMdx = await callGemini(guidePrompt);
  fs.mkdirSync('src/content/guides', { recursive: true });
  fs.writeFileSync(`src/content/guides/${slug}-guide.mdx`, `${guideMdx}\n`, 'utf8');
  console.log(`Wrote src/content/guides/${slug}-guide.mdx`);
}
