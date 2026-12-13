---
name: vibearcade-release
description: Syncs Astro content collections, runs a production build, and checks scripts for VibeArcade.gg before pushing changes.
---

# VibeArcade Release Check

1. Run `node --check scripts/draft-game.mjs` to verify the generator script has no syntax errors.
2. Run `npx astro sync` and `npm run build` to confirm all Zod content schemas and pages compile cleanly.
3. Report any schema, TypeScript, or build errors clearly, or summarize what is ready to commit and push.
