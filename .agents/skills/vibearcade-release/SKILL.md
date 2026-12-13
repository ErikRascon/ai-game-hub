---
name: vibearcade-release
description: Full engineering, content quality, release verification, and Cloudflare Pages deployment checklist for VibeArcade.gg (games, guides, /play arcade originals, and VibeTV channels).
---

# VibeArcade.gg Engineering & Release Skill

Use this checklist whenever adding games, strategy guides, `/play` originals, VibeTV episodes, scripts, or Cloudflare Pages Functions.

## 1. Content & Schema Integrity Standards
- **Allowed Game Genres (Strict Enum):** `Bullet Heaven` | `Incremental & Idle` | `Roguelike Deckbuilder` | `Browser MMO & .io` | `Retro & RPG` | `Strategy & Simulation` | `Puzzle & Daily`.
- **Allowed VibeTV Channels (Strict Enum):** `anime-pulse` | `arcade-news` | `ai-tech-wire` | `internet-culture` | `science-future`.
- **Zero Placeholder Links:** External `playUrl` values must point to a real playable build (never bare `itch.io`, `github.com`, `example.com`, or root `/` URLs) and return HTTP 200.
- **Copyright & Monetization Safety:**
  - Only host original VibeArcade HTML5 builds or creator-authorized builds in `public/hosted-games/`. Never scrape or mirror third-party game files.
  - Strategy guides must include researched mechanics, structured tables/tips, and actionable advice (no generic fluff).
  - VibeTV episodes must synthesize **original scripts** from public APIs/RSS facts and always cite source URLs.
- **No Raw LaTeX in MDX:** Astro MDX does not enable KaTeX; use plain Unicode or inline backticks for formulas in `.mdx` files.
- **No Hardcoded Secrets:** Always read `GEMINI_API_KEY` and `PUBLIC_*` config from environment variables or Cloudflare Pages bindings.

## 2. Automated Verification Gate (Run Before Every Commit)
1. **Syntax-check all automation scripts & Pages Functions:**
   ```pwsh
   foreach ($f in Get-ChildItem scripts/*.mjs, functions/api/*.js) { node --check $f.FullName; if ($LASTEXITCODE -ne 0) { exit 1 } }
   ```
2. **Verify local self-hosted assets exist:**
   - Every `hostingType: "self-hosted"` game's `embedUrl` must exist under `public/`.
   - Every `coverImage` path referenced in `games`, `episodes`, or `src/lib/artwork.ts` must exist under `public/images/`.
3. **Sync Astro collections & run production build** (set `ASTRO_TELEMETRY_DISABLED=1` on Windows to avoid global config `EPERM`):
   ```pwsh
   $env:ASTRO_TELEMETRY_DISABLED='1'; npx astro sync; npm run build
   ```
4. **Confirm generated outputs:** Verify `dist/sitemap-index.xml`, `dist/rss.xml`, `dist/robots.txt`, `dist/og/*.svg`, `dist/tv/index.html`, and all genre/game/guide routes built with zero errors.

## 3. Post-Push Live Production Smoke Check
After pushing to `origin/main` (auto-deploys to Cloudflare Pages `https://ai-game-hub.pages.dev`):
1. Confirm latest Cloudflare Pages deployment status is `deploy: success`.
2. Verify HTTP 200 on live D1 endpoints (`/api/stats`, `/api/votes`, `/api/tv`) and newly added routes (`/tv`, `/play/*`, `/games/*`, `/guides/*`).
3. Report commit SHA, page count, and any warnings clearly.
