# VibeArcade.gg (`ai-game-hub`) Agent Instructions & Autonomous Playbook

## Product North Star
- **Positioning:** Poki × CrazyGames × Tamagotchi Sanctuary reimagined with a sleek, zero-clutter dark studio aesthetic — faster, cleaner, no pop-up junk, instant play in one click. Brand proudly around **VibeArcade Originals**, **3,600 Living Animated Sprites**, **Sprite World (`/world`)**, and the **Vibe Sprite Club** weekly-drop membership — with zero front-facing "AI" badge clutter.
- **Curated Play-First Architecture (VibeArcade 4.0):**
  1. **Playable Homepage (`/`):** Live playable VibeArcade Original framed 100% above the fold (with quick switcher between top Originals), followed by a bold **Fresh Drop Spotlight**, an interactive **3,600 Living Sprites Vault Preview** (`SpriteVaultTeaser.tsx`) across 12 themed series, and direct links to `/world` and `/games`.
  2. **Sprite World Sanctuary (`/world`):** 60fps interactive HTML5 Canvas habitat across 4 animated biomes (`Arcade Lounge`, `Coral Lagoon`, `Starlight Station`, `Cozy Meadow`) where unlocked sprites walk, hop, swim, chat, emote, chase dropped Vibe Treats (`+15` daily bonus), and dance.
  3. **3,600 Living Sprites & Weekly Drop Club (`/prizes`):** 12 themed capsule series (`Ocean & Reef`, `Cats & Dogs`, `Cosmic Aliens`, `Toon Chaos`, `Arcade Legends`, `Pop Archetypes`, `Cyber Bots`, `Mythic Beasts`, `Snack Squad`, `Dino & Kaiju`, `Pocket Guild`, `Weekly Drops`), 180 multi-layered animated chibi characters × 20 wearable-gear editions = 3,600 sprites (`#0001–#3600`), lazy SVG caching, Friday weekly release calendar (`src/lib/weeklyDrops.ts` + `scripts/add-weekly-drop.mjs`), and D1 Cloud Save Sync (4,000-sprite cap).
  4. **Monetization Core — Vibe Sprite Club ($4.99/mo):** Weekly Club Exclusive Mythic drops, 100-sprite Mega Sanctuary capacity in Sprite World, 2× daily Vibe Tokens, Gold Crown leaderboard badge, and Ad-Free play (`PUBLIC_SPRITE_CLUB_URL`).
- **Monetization Rails:**
  - Self-serve creator promotions (`PUBLIC_BOOSTED_LAUNCH_URL` for $29 Boosted Launch, `PUBLIC_WEEKLY_SPONSOR_URL` for $149 Weekly Sponsor) + exclusive `SponsorSlot.astro`.
  - Clean optional AdSense / H5 ad architecture (`AdSlot.astro`, activated only via `PUBLIC_ADSENSE_CLIENT` + `PUBLIC_ADSENSE_SLOT` once connected to a custom domain).
  - Creator tool & gaming affiliate catalog in `src/lib/affiliates.ts` (`PUBLIC_AFFILIATE_*` overrides).
  - Creator on-site embed opt-in on `/submit`.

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
