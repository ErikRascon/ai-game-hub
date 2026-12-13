# VibeArcade.gg (`ai-game-hub`) Agent Instructions

## Architecture & Hosting
- **Framework:** Astro static site (`output: "static"`) with React, MDX, Tailwind CSS v4 (`@tailwindcss/vite`), and `@astrojs/sitemap`.
- **Hosting:** Cloudflare Pages (`https://ai-game-hub.pages.dev`). Every merge to `main` runs `npm run build` and deploys `dist/`.
- **Content Collection:**
  - `src/content/games/<slug>.mdx`: Game entries (`title`, `tagline`, `genre`, `hostingType`, `playUrl`, `aiStack`, `engine`, `requiresWebGPU`, `editorScore`, `releaseDate`, `creationMode`).

## Allowed Genres (Strict Enum)
`Bullet Heaven` | `Incremental & Idle` | `Roguelike Deckbuilder` | `Browser MMO & .io` | `Retro & RPG` | `Strategy & Simulation` | `Puzzle & Daily`

## Rules for Agents
1. Always run `npx astro sync` and `npm run build` (with `ASTRO_TELEMETRY_DISABLED=1` on Windows) before finishing code changes to verify Zod schemas and static routes compile cleanly.
2. Never hardcode API keys or secrets; use `GEMINI_API_KEY` from environment variables.
3. Keep game pages ultra-concise and play-first: 1 short gameplay pitch + 3 quick bullet tips. No long guide essays.
