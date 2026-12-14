#!/usr/bin/env node
/**
 * Weekly Sprite Drop Scaffolder — VibeArcade.gg Sprite Club Framework
 * Usage: node scripts/add-weekly-drop.mjs "Cyber Summer" "ocean"
 * Prints a ready-to-paste WeeklyDropWave entry for src/lib/weeklyDrops.ts
 */
const title = process.argv[2] || 'Friday Spotlight';
const focusSeries = process.argv[3] || 'club';
const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const template = {
  waveNumber: 7,
  code: 'DROP #07',
  title,
  subtitle: `Fresh Friday Sprite Club release spotlighting ${title} variants and a limited Club Mythic.`,
  accent: '#34d399',
  focusSeries,
  clubExclusiveId: `club-genesis-star-club`,
  featuredIds: [
    `${focusSeries}-example-1-holo`,
    `${focusSeries}-example-2-gold`,
    `${focusSeries}-example-3-neon`,
    `${focusSeries}-example-4-beats`,
    `${focusSeries}-example-5-arcade`,
    `club-${slugBase}-club`,
  ],
};

console.log('\nAdd this wave to WEEKLY_DROPS in src/lib/weeklyDrops.ts:\n');
console.log(JSON.stringify(template, null, 2));
console.log('\nTip: Match featuredIds to any valid ID in ARCADE_SPRITES (run `npm run build` to verify).\n');
