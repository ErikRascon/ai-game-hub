# VibeArcade.gg (`ai-game-hub`) Agent Instructions & Autonomous Playbook

## Product North Star
- **Positioning:** Pure-fun, zero-clutter dark-studio indie game & living-sprite sanctuary — 100% free, zero ads, zero paywalls, zero upsells, zero front-facing "AI" badge clutter. Build things people genuinely love spending time in first; traffic and community come from quality.
- **Play-First Architecture (VibeArcade 8.0 — Vibrant Neon Arcade & Toybox):**
  1. **Playable Homepage (`/`):** Vibrant Neon Arcade visual palette (twilight-indigo sky, rainbow neon marquee bar, glossy 3D arcade push-buttons) with live playable switcher (*Vibe Jokers*, *Stacker Tower*, *Neon Claw*, *Neon Coin Dozer*, *Prism Blocks*, `All 19 →`), connected via the **Free Originals → Carnival Midway (10T/Play) → Holo-Glass Vending & 25T Lotto Tumbler → Living Sprite World** loop.
  2. **16 Free Originals + 3 Paid-Entry Carnival Midway Booths (`/play`) & Catalog (`/games`):** Free Originals earn free Vibe Tokens; Carnival Booths (*Stacker Tower*, *Neon Claw*, *Neon Coin Dozer*) cost `10 Vibe Tokens` per play/credit via a live two-way `VIBEARCADE_SPEND` / `VIBEARCADE_WALLET` postMessage bridge for big jackpots (up to `+120`!).
  3. **Unified Holo-Glass Vending (50T) + Lotto Ball Tumbler & 12-Wedge Prize Wheel (25T) (`/prizes`) & Living Sprite World (`/world`):** Full-width HD Canvas **Holo-Glass Vending 3600** (zero spoilers, NFC Vibe Card tap, plasma tractor beam, rarity crack-open reveal) paired with a live 60fps physics **Lotto Ball Tumbler & Neon Prize Wheel** (22 swirling balls + clacking wheel pegs awarding Mystery Sprites, Gold Rare+ Sprites, and `+100` Jackpots). Every one of the **3,600 living sprites** has a deterministic **Personality** (8 archetypes), **Favorite Item**, and **Backstory** driving dynamic pairwise scenarios (pranks, snack picnics, rival duels, gentle cheers, stargazing, high-fives) and Favorite Item gifting in `/world`.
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
