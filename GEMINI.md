# VibeArcade.gg (`ai-game-hub`) Agent Instructions & Autonomous Playbook

## Product North Star
- **Positioning:** Pure-fun, zero-clutter dark-studio indie game & living-sprite sanctuary — 100% free, zero ads, zero paywalls, zero upsells, zero front-facing "AI" badge clutter. Build things people genuinely love spending time in first; traffic and community come from quality.
- **Play-First Architecture (VibeArcade 6.0):**
  1. **Playable Homepage (`/`):** Live playable VibeArcade Original framed 100% above the fold (with 1-click switcher across 5 flagship & Carnival titles: *Vibe Jokers*, *Stacker Tower*, *Neon Claw*, *Neon Coin Dozer*, *Prism Blocks*, plus `All 19 →`), seamlessly linked via a **Carnival → Vending → Sprite World** Arcade Floor loop, followed by a bold **Fresh Drop Spotlight** and interactive **3,600 Living Sprites Preview** (`SpriteVaultTeaser.tsx`).
  2. **19 VibeArcade Originals & Carnival Midway (`/play`) + Full Catalog (`/games`):** 3 flagship boardwalk Carnival Midway machines (*Stacker Tower*, *Neon Claw*, *Neon Coin Dozer*) plus 16 zero-dependency HTML5 Canvas / Web Audio originals — all wired to free Vibe Tokens and live D1 Leaderboards.
  3. **Glass-Front Tactile Vending Machine (`/prizes`) & Earned-Only Hyper-Alive Sprite World (`/world`):** Illuminated `A1`–`D3` spiral-coil cabinet with Quarter Coin Slot, Digital Vibe Card NFC tap pad, motorized robotic vacuum-elevator arm, `PUSH` pickup chute flap, and Free Welcome Starter. Only unlocked sprites populate `/world` (with Day-1 Free Starter Egg Hatch when `0` unlocked, 4 interactive biomes with playable mini arcade cabs, DJ decks, clam trampoline, bubble geyser, zero-G pads, campfire marshmallows, drag-and-drop pickup, beach ball physics, tag chases, totem stacks, Welcome Party confetti, and clickable `+5 Token` gift coins) plus free Friday Weekly Drops and D1 Cloud Save Sync.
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
