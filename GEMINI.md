# VibeArcade.gg (`ai-game-hub`) Agent Instructions & Autonomous Playbook

## Product North Star
- **Positioning:** Pure-fun, zero-clutter dark sci-fi **HD-2D Lit Diorama** sanctuary & survival game client — 100% free, zero ads, zero paywalls, zero upsells, zero directory clutter.
- **Lean 4-Route Game Client Architecture (Phase 1+ Rebuild):**
  1. **`/` — Living Sanctuary (`Vibe Park` & `Starship Odyssey`):** Full-viewport (`100dvh`) living world with 30 curated high-detail Hero Sprites, 5-slot visual gear, autonomous survival economy, unscripted world events, and the flagship portal straight into **Deadblock Outpost** (Phase 3 upgrades the Sanctuary stage into a full Three.js/R3F HD-2D lit 3D diorama).
  2. **`/vault` — 3D Holographic Loot Vault, Armory & HD-2D Hero Pedestal:** Interactive Three.js 3D crate unboxing (`VaultCrate3D.tsx`), live hovering animated gear showroom (`GearShopPanel.tsx` + `GearPreviewCanvas.tsx`), 5-slot Wardrobe (`SpriteWardrobeModal.tsx`), D1 Cloud Save Sync (`CloudSyncPanel.tsx`), and our live **HD-2D 3D Hero Pedestal** (`HeroPedestalShowcase3D.tsx` + `Hd2dStageShell.tsx` + `HeroCutout3D.tsx`) showing 2D geared Hero Cutouts casting real 3D shadows under selective emissive Bloom. (Cloudflare Pages `public/_redirects` cleanly 301-redirects `/prizes` → `/vault`.)
  3. **`/play` — 1 Flagship Game: `Deadblock Outpost` (HD-2D Dark Sci-Fi Survival & Rebuild):** Scavenge scrap by day, rescue stranded Hero Sprites into your live squad, build barricades/auto-turrets/campfires/generators, survive escalating night waves & Apex Siege Bosses for Outpost Scrap, Tokens, 3D Vault Crates, and all 6 exclusive Boss-Drop Gear items, paired with live Cloudflare D1 rankings (`PlayFlagshipShell.tsx` + `DeadblockOutpostGame.tsx` + `GameLeaderboard.tsx`).
  4. **`/privacy` — Lightweight Privacy & Saves Policy.**
- **Art Direction — HD-2D Lit Diorama + High-Craft Dark Sci-Fi:**
  - Real Three.js / `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing` lit 3D environments (tilted diorama camera, real directional shadows, atmospheric fog, selective Bloom) paired with crisp high-detail **2D cutout Hero Sprites (`HeroCutout3D.tsx`)** rendering all 5 visible gear slots (`head`, `shoulders`, `back`, `pants`, `wrist`) with alpha-tested 3D cast shadows.
  - Real layered audio pipeline via **Howler.js** + procedural Web Audio fallback (`src/lib/audioEngine.ts`), plus spring UI transitions via `motion`.

## Architecture & Hosting
- **Framework:** Astro static site (`output: "static"`) with React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Three.js + R3F + Drei + Postprocessing, Motion, Howler, self-hosted Plus Jakarta Sans + Inter variable fonts (`@fontsource-variable/*`), `lucide-react`, and `@astrojs/sitemap`.
- **Hosting & Data:** Cloudflare Pages (`https://ai-game-hub.pages.dev`) + Cloudflare D1 (`vibearcade-db`, bound as `DB`) powering `functions/api/scores.js` (global/weekly/daily leaderboards) and `functions/api/profile.js` (`XXXX-XXXX` free cloud save sync).
- **Save Preservation:** Always preserve `vibearcade_wallet_v1` and `vibearcade_economy_v1` backwards-compatibility across upgrades so player Tokens, Hero unlocks, 44 gear pieces, and Outpost upgrades never reset.

## Rules & Autonomous Guardrails
1. **Autonomous Shipping Allowed:** Build, verify (`node --check`, `ASTRO_TELEMETRY_DISABLED=1`, `npx astro sync`, `npm run build`), commit, push to `origin/main`, confirm Cloudflare Pages `deploy: success`, and verify live in the browser without waiting for permission on routine improvements.
2. **Always Pause Before:** Spending money, creating/modifying Stripe billing or paid accounts, registering domains, or deleting live production D1 data/deployments.
3. **Performance & WebGL Hygiene:** Cap renderer DPR (`<= 1.75`), strictly enforce **1 active WebGL context max per view**, never use deprecated `THREE.Clock` (use delta-time refs), always dispose WebGL textures/geometries/materials cleanly on unmount, and provide a `High / Low` graphics quality toggle + graceful WebGL fallback.
4. **Security & Secrets:** Never hardcode API keys or secrets. Keep `public/_headers` intact (`font-src 'self' data:`, `blob:` enabled for WebGL/audio/`.glb` workers).
