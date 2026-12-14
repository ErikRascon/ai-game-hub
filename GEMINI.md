# VibeArcade.gg (`ai-game-hub`) Agent Instructions & Autonomous Playbook

## Product North Star
- **Positioning:** Pure-fun, zero-clutter dark-studio indie game & living-sprite sanctuary — 100% free, zero ads, zero paywalls, zero upsells, zero front-facing "AI" badge clutter. Build things people genuinely love spending time in first; traffic and community come from quality.
- **Play-First Architecture (VibeArcade 5.0):**
  1. **Playable Homepage (`/`):** Live playable VibeArcade Original framed 100% above the fold (with 1-click switcher across 5 flagship Originals: *Vibe Jokers*, *Prism Blocks*, *Neon Turf*, *Pulse Dash*, *Vibe Beatbox*, plus `All 16 →`), followed by a bold **Fresh Drop Spotlight**, an interactive **3,600 Unique Living Sprites Preview** (`SpriteVaultTeaser.tsx`), and direct links to `/world` and `/games`.
  2. **16 VibeArcade Originals (`/play`) & Full Catalog (`/games`):** 16 zero-dependency HTML5 Canvas / Web Audio originals covering Poki & CrazyGames' top-played genres (*Balatro*-style poker roguelike, *Block Blast* 8×8 puzzle, *Paper.io* turf arena, *Geometry Dash* rhythm runner, *Ballz* ricochet swarm, *Slither.io* serpent arena, *Incredibox*-style beat mixer, *Drift Boss* isometric drifter, Tower Defense, Bullet Heaven, Suika Merge, Daily Puzzle, Idle, Deckbuilder) — all wired to free Vibe Tokens and live D1 Leaderboards.
  3. **3,600 Individually Unique Living Sprites (`/prizes`) & Sprite World (`/world`):** 12 themed series with **8-layer combinatorial uniqueness** (65+ distinct species silhouettes, per-sprite HSL color harmony, 12 eye styles, 10 expressions, 11 body patterns, 10 wings/capes/tails, 16 held props, 20 headgear waves, interleaved ordering so zero consecutive cards repeat a silhouette — 3,600/3,600 unique SVGs), free Friday Weekly Drops (`src/lib/weeklyDrops.ts`), free 60-sprite Sprite World sanctuary across 4 animated biomes, and free D1 Cloud Save Sync.
- **No Premature Monetization Clutter:** Do not render AdSense banners, sponsor slots, affiliate cards, or paid club upsells until the user explicitly asks to re-enable them.

## Architecture & Hosting
- **Framework:** Astro static site (`output: "static"`) with React, MDX, Tailwind CSS v4 (`@tailwindcss/vite`), self-hosted Plus Jakarta Sans + Inter variable fonts (`@fontsource-variable/*`), `lucide-react`, and `@astrojs/sitemap`.
- **Hosting & Data:** Cloudflare Pages (`https://ai-game-hub.pages.dev`) + Cloudflare D1 (`vibearcade-db`, bound as `DB`) powering `functions/api/` (`votes.js`, `scores.js`, `click.js`, `subscribe.js`, `submit.js`, `stats.js`).
- **Content Collection:** `src/content/games/<slug>.mdx` (`title`, `tagline`, `genre`, `hostingType`, `playUrl`, `aiStack`, `engine`, `requiresWebGPU`, `editorScore`, `releaseDate`, `creationMode`, optional `coverImage`, `embedUrl`, `featured`, `sponsorLabel`).

## Allowed Genres (Strict Enum)
`Bullet Heaven` | `Incremental & Idle` | `Roguelike Deckbuilder` | `Browser MMO & .io` | `Retro & RPG` | `Strategy & Simulation` | `Puzzle & Daily`

## Rules & Autonomous Guardrails
1. **Autonomous Shipping Allowed:** Build, verify (`node --check`, `ASTRO_TELEMETRY_DISABLED=1`, `npx astro sync`, `npm run build`), commit, push to `origin/main`, confirm Cloudflare Pages `deploy: success`, and verify live in the browser without waiting for permission on routine improvements.
2. **Always Pause Before:** Spending money, creating/modifying Stripe billing or paid accounts, registering domains, or deleting live production data/deployments.
3. **Play-First Brevity & Visual Craft:** Keep copy ultra-concise (1 short sentence + 3 punchy bullet tips per game; no long essays), use crisp vector icons (zero raw OS emojis), and give every game a unique cover in `public/images/games/`.
4. **Security & Secrets:** Never hardcode API keys or secrets. Keep `public/_headers` intact (`font-src 'self' data:`), sanitize launch/embed URLs via `src/lib/urlSafety.ts`, and restrict `allow-same-origin` iframes strictly to first-party `/hosted-games/` paths.
