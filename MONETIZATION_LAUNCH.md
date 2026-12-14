# VibeArcade.gg Monetization Launch Checklist

Every monetization rail is already built in code and activates automatically via Cloudflare Pages environment variables (zero code edits required).

## 1. Self-Serve Stripe Checkout Links
Create live Stripe Payment Links and add them under **Cloudflare Pages -> `ai-game-hub` -> Settings -> Environment Variables**:
- `PUBLIC_BOOSTED_LAUNCH_URL` — `$29` one-time Boosted Game Launch (`/submit` & `/sponsor`)
- `PUBLIC_WEEKLY_SPONSOR_URL` — `$149/wk` Exclusive Sitewide Weekly Sponsor (`/sponsor`)
- `PUBLIC_VIBE_CLUB_URL` — `$4.99` Vibe Club Supporter Pass (`/prizes` & `/sponsor#vibe-club`)

## 2. Active Sitewide Sponsor & Weekly Tournament Banner
- `PUBLIC_SPONSOR_NAME` + `PUBLIC_SPONSOR_TAGLINE` + `PUBLIC_SPONSOR_URL` (renders live `SponsorSlot.astro`)
- `PUBLIC_TOURNAMENT_SPONSOR_NAME` + `PUBLIC_TOURNAMENT_SPONSOR_URL` + `PUBLIC_TOURNAMENT_PRIZE` (renders above every D1 Leaderboard)

## 3. Ads & Rewarded Video Ads (Requires Custom Domain)
1. Connect a custom domain (e.g. `vibearcade.gg`) to Cloudflare Pages (`*.pages.dev` is rejected by AdSense/H5 Ads).
2. Apply for **Google AdSense + H5 Games Ads** (or **NitroPay / AppLixir**).
3. Add your publisher line to `public/ads.txt` and set:
   - `PUBLIC_ADSENSE_CLIENT` (e.g. `ca-pub-XXXXXXXXXXXXXXXX`)
   - `PUBLIC_ADSENSE_SLOT` (your responsive display slot ID)
4. `public/hosted-games/vibearcade-sdk.js` automatically detects Google H5 `window.adBreak` and converts all game boost buttons (`+1 Hand`, `Revive + Nova`, `Clear 3 Orbs`, `+50 Vibe Tokens`) into opt-in rewarded video ads.

## 4. Steam-Hit & Creator Affiliate IDs
- `PUBLIC_HUMBLE_PARTNER_ID` — automatically switches every "Full PC & Steam Hits Like It" card (`src/lib/steamAffiliates.ts`) to your Humble Bundle Partner referral links.
- Optional creator-tool overrides (`src/lib/affiliates.ts`): `PUBLIC_AFFILIATE_CURSOR_URL`, `PUBLIC_AFFILIATE_CLAUDE_URL`, `PUBLIC_AFFILIATE_ELEVENLABS_URL`, `PUBLIC_AFFILIATE_CLOUDFLARE_URL`, `PUBLIC_AFFILIATE_SUPABASE_URL`.

## 5. Reverse Syndication (Earn Ad Rev-Share on Poki / CrazyGames / itch.io)
Run locally anytime to package upload-ready `.zip` builds of our flagship originals with `VibeArcade.gg` backlinks and external portal SDK adapters:
```bash
npm run export:syndication
```
Upload the generated zips inside `syndication-builds/` to itch.io (HTML5), CrazyGames Developer Portal, Poki, or GameDistribution.
