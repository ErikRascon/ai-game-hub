import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const TARGETS = [
  {
    slug: 'vibe-jokers',
    title: 'Vibe Jokers',
    pitch: 'Neon poker-combo roguelike: stack 5 synergistic Vibe Relics and multiply Chips x Mult across escalating Antes.',
    controls: 'Mouse / Touch click cards to select up to 5, click Play Hand or Discard.',
    tags: 'roguelike, poker, deckbuilder, balatro-like, html5, singleplayer',
  },
  {
    slug: 'neon-survivors',
    title: 'Neon Survivors',
    pitch: 'Auto-firing 360-degree neon horde survivor: collect XP gems, draft 3-card weapon synergies, and melt Elite Bosses.',
    controls: 'WASD / Arrow keys (or touch drag on mobile). Weapons fire automatically.',
    tags: 'bullet-heaven, survivors, roguelite, action, arcade, html5',
  },
  {
    slug: 'neon-drop-merge',
    title: 'Neon Drop Merge',
    pitch: 'Physics drop-merge puzzle with rising-pitch Web Audio pops across 10 glowing orb tiers up to Mythic.',
    controls: 'Move & Click / Touch Drag to drop orbs (or A/D + Space).',
    tags: 'suika, merge, physics, puzzle, arcade, html5',
  },
  {
    slug: 'neon-dodge',
    title: 'Neon Dodge',
    pitch: 'Fast 60fps neon laser-storm survival with Phase Dash invulnerability and x8 score multiplier chains.',
    controls: 'WASD / Arrows + Space to Dash (or touch drag + Dash button on mobile).',
    tags: 'arcade, dodge, bullet-hell, highscore, html5',
  },
];

const OUT_ROOT = 'syndication-builds';
const SDK_SRC = 'public/hosted-games/vibearcade-sdk.js';
const SITE_URL = 'https://ai-game-hub.pages.dev';

function buildBacklinkSnippet(slug) {
  const href = `${SITE_URL}/?utm_source=syndication&utm_medium=${encodeURIComponent(slug)}`;
  return `
<!-- VibeArcade Syndication Backlink -->
<a href="${href}" target="_blank" rel="noopener noreferrer" style="position:fixed;bottom:8px;right:10px;z-index:9999;padding:4px 9px;border-radius:999px;background:rgba(8,12,20,0.84);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font:700 10px/1 system-ui,sans-serif;text-decoration:none;backdrop-filter:blur(4px);">More at VibeArcade.gg &nearr;</a>
</body>`;
}

fs.mkdirSync(OUT_ROOT, { recursive: true });
const sdkContent = fs.readFileSync(SDK_SRC, 'utf8');

for (const game of TARGETS) {
  const srcHtmlPath = path.join('public', 'hosted-games', game.slug, 'index.html');
  if (!fs.existsSync(srcHtmlPath)) {
    console.warn(`Skipping missing game: ${srcHtmlPath}`);
    continue;
  }

  const destDir = path.join(OUT_ROOT, game.slug);
  fs.mkdirSync(destDir, { recursive: true });

  let html = fs.readFileSync(srcHtmlPath, 'utf8');
  // Make SDK path relative for standalone zip uploads (itch.io, CrazyGames, Poki, GameDistribution)
  if (html.includes('/hosted-games/vibearcade-sdk.js')) {
    html = html.replace(/\/hosted-games\/vibearcade-sdk\.js/g, './vibearcade-sdk.js');
  } else {
    html = html.replace('</head>', '  <script src="./vibearcade-sdk.js"></script>\n  </head>');
  }

  // Inject clean backlink pill to drive portal players back to VibeArcade
  if (html.includes('</body>')) {
    html = html.replace('</body>', buildBacklinkSnippet(game.slug));
  }

  fs.writeFileSync(path.join(destDir, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(destDir, 'vibearcade-sdk.js'), sdkContent, 'utf8');

  const metaTxt = [
    `Title: ${game.title}`,
    `Playable Origin: ${SITE_URL}/games/${game.slug}/`,
    `Short Pitch: ${game.pitch}`,
    `Controls: ${game.controls}`,
    `Tags: ${game.tags}`,
    `Upload Notes: Upload ${game.slug}-syndication.zip directly to itch.io (HTML5), CrazyGames Developer Portal, Poki, or GameDistribution.`,
  ].join('\n');
  fs.writeFileSync(path.join(destDir, 'PORTAL_SUBMISSION.txt'), `${metaTxt}\n`, 'utf8');

  const zipPath = path.resolve(OUT_ROOT, `${game.slug}-syndication.zip`);
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

  try {
    if (process.platform === 'win32') {
      execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          `Compress-Archive -Path '${path.resolve(destDir)}\\*' -DestinationPath '${zipPath}' -Force`,
        ],
        { stdio: 'pipe' }
      );
    } else {
      execFileSync('zip', ['-r', '-q', zipPath, '.'], { cwd: destDir, stdio: 'pipe' });
    }
    console.log(`Exported syndication bundle: ${zipPath}`);
  } catch (err) {
    console.warn(`Folder ready at ${destDir} (zip step skipped: ${err.message})`);
  }
}
