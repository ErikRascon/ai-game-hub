# VibeArcade.gg (`ai-game-hub`) Agent Instructions & Autonomous Playbook

## Product North Star
- **Positioning:** Pure-fun, zero-clutter dark-studio indie game & living-sprite sanctuary — 100% free, zero ads, zero paywalls, zero upsells, zero front-facing "AI" badge clutter. Build things people genuinely love spending time in first; traffic and community come from quality.
- **Play-to-Deck-Out & Survive Architecture (VibeArcade 11.0 — Scrollable Sprite World, 5-Slot Visual Gear & Sprite Arcade):**
  1. **Scrollable 2800px Living Sprite World Hero (`/`):** 5 distinct zones (`Deep Woods`, `Crystal Quarry`, `Vibe Town & Corner Store`, `Camp & Spring Pond`, `Open Turf Field`) in `src/lib/spriteWorldEngine.ts` + `src/components/SpriteWorldHabitat.tsx` with click-drag panning, zone quick-jumps, interactive minimap, camera follow lock, sprite vitals (`hunger`, `thirst`, `warmth`, `health`), autonomous mining/shopping/sharing, dynamic Weather (`clear`, `rain`, `blizzard`, `heatwave`), clickable Wildlife & UFO encounters, plus all classic emergent interactions (`TV + Game Console`, `Boombox Jam`, `Tree Climbing + Prankster`, `Hopscotch`, `Smoke Breaks`, `Pickup Sports`).
  2. **5-Slot Visual Sprite Gear, Wardrobe & Unified Economy:** 32 unique visual gear items across `head`, `shoulders`, `back`, `pants`, and `wrist` (`src/lib/spriteGear.ts` + `SpriteWardrobeModal.tsx`) rendered live in layered order in both Sprite World and embedded games; unified Points, Tokens, 16 Awards, Survival Supplies, Loot Boxes (`LootBoxModal.tsx`), and rotating Hunt Bounties (`src/lib/arcadeEconomy.ts` + `HuntBountyPanel.tsx`), preserving `vibearcade_wallet_v1`.
  3. **Sprite-Powered Embedded Arcade (`/play`) & Vending + Gear Shop (`/prizes`):** Two flagship 60fps Canvas games featuring your decked-out sprite (`CRT Overload` & `Turf Blitz`), 16 Free Originals, 3 Carnival Midway Booths (*Stacker Tower* 10T, *Neon Claw* 3T, shared D1 *Neon Coin Dozer* 1T), Holo-Glass Vending (50T), Lotto Wheel (25T), and Gear & Supply Shop (`GearShopPanel.tsx`).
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
