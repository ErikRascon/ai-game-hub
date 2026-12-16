import type { ArcadeSprite } from './sprites';

export type GearSlot = 'head' | 'shoulders' | 'back' | 'pants' | 'wrist';
export type GearRarity = 'common' | 'rare' | 'epic' | 'holo_gold';

export interface GearPerks {
  warmth: number;
  defense: number;
  speedPct: number;
  miningPct: number;
  carryBonus: number;
}

export interface GearItem {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: GearRarity;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shopCost: number;
  perks: GearPerks;
  exclusiveSource?: string;
  bossDrop?: boolean;
  bossSource?: 'deadblock-outpost' | 'crypt-of-sparks' | 'starfall-blitz';
}

export type SpriteGearLoadout = Partial<Record<GearSlot, string>>;

export const GEAR_SLOTS: readonly { id: GearSlot; label: string; short: string }[] = [
  { id: 'head', label: 'Head', short: 'Head' },
  { id: 'shoulders', label: 'Shoulders', short: 'Shld' },
  { id: 'back', label: 'Back', short: 'Back' },
  { id: 'pants', label: 'Pants', short: 'Pants' },
  { id: 'wrist', label: 'Wrist', short: 'Wrist' },
];

export const GEAR_RARITY_META: Record<
  GearRarity,
  {
    label: string;
    badgeClass: string;
    borderClass: string;
    glow: string;
    dupeTokens: number;
    shimmer: boolean;
  }
> = {
  common: {
    label: 'Common',
    badgeClass: 'border-slate-500/60 bg-slate-800/90 text-slate-200',
    borderClass: 'border-slate-500/45',
    glow: 'rgba(148, 163, 184, 0.35)',
    dupeTokens: 12,
    shimmer: false,
  },
  rare: {
    label: 'Rare',
    badgeClass: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200',
    borderClass: 'border-cyan-400/55',
    glow: 'rgba(34, 211, 238, 0.55)',
    dupeTokens: 24,
    shimmer: false,
  },
  epic: {
    label: 'Epic',
    badgeClass: 'border-fuchsia-400/65 bg-fuchsia-500/20 text-fuchsia-200',
    borderClass: 'border-fuchsia-400/60',
    glow: 'rgba(217, 70, 239, 0.65)',
    dupeTokens: 45,
    shimmer: true,
  },
  holo_gold: {
    label: 'Holo-Gold',
    badgeClass:
      'border-amber-300/80 bg-gradient-to-r from-amber-400/30 via-yellow-300/25 to-pink-400/30 text-amber-100',
    borderClass: 'border-amber-300/75',
    glow: 'rgba(251, 191, 36, 0.85)',
    dupeTokens: 85,
    shimmer: true,
  },
};

export const GEAR_CATALOG: readonly GearItem[] = [
  // ================= HEAD (7) =================
  {
    id: 'cozy_beanie',
    name: 'Cozy Beanie',
    slot: 'head',
    rarity: 'common',
    description: 'Knit pom-pom beanie that cuts blizzard chill.',
    primaryColor: '#f43f5e',
    secondaryColor: '#fecdd3',
    accentColor: '#fde047',
    shopCost: 35,
    perks: { warmth: 28, defense: 0, speedPct: 0, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'miners_headlamp',
    name: "Miner's Headlamp",
    slot: 'head',
    rarity: 'common',
    description: 'Bright LED quarry helmet for bigger ore hauls.',
    primaryColor: '#facc15',
    secondaryColor: '#334155',
    accentColor: '#fef9c3',
    shopCost: 40,
    perks: { warmth: 4, defense: 6, speedPct: 0, miningPct: 35, carryBonus: 0 },
  },
  {
    id: 'explorer_safari',
    name: 'Trail Hat',
    slot: 'head',
    rarity: 'common',
    description: 'Wide-brim woods hat for sunny hikes and foraging.',
    primaryColor: '#b45309',
    secondaryColor: '#78350f',
    accentColor: '#34d399',
    shopCost: 35,
    perks: { warmth: 12, defense: 4, speedPct: 6, miningPct: 15, carryBonus: 0 },
  },
  {
    id: 'retro_headphones',
    name: 'Retro Headphones',
    slot: 'head',
    rarity: 'rare',
    description: 'Synth-wave ear cups that keep every step upbeat.',
    primaryColor: '#ec4899',
    secondaryColor: '#1e1b4b',
    accentColor: '#22d3ee',
    shopCost: 70,
    perks: { warmth: 8, defense: 4, speedPct: 16, miningPct: 10, carryBonus: 0 },
  },
  {
    id: 'neon_visor',
    name: 'Neon Visor',
    slot: 'head',
    rarity: 'rare',
    description: 'Cyber HUD shades that lock onto hazards early.',
    primaryColor: '#22d3ee',
    secondaryColor: '#0f172a',
    accentColor: '#a855f7',
    shopCost: 75,
    perks: { warmth: 0, defense: 18, speedPct: 12, miningPct: 10, carryBonus: 0 },
  },
  {
    id: 'alien_antennae',
    name: 'Alien Antennae',
    slot: 'head',
    rarity: 'epic',
    description: 'Bouncy glowing cosmic feelers salvaged from a UFO.',
    primaryColor: '#4ade80',
    secondaryColor: '#14532d',
    accentColor: '#facc15',
    shopCost: 135,
    perks: { warmth: 10, defense: 24, speedPct: 18, miningPct: 15, carryBonus: 0 },
    exclusiveSource: 'Alien Repeller Award & UFO Drops',
  },
  {
    id: 'knight_visor',
    name: 'Knight Visor',
    slot: 'head',
    rarity: 'rare',
    description: 'Forged steel dungeon helm with a glowing amber eye slit.',
    primaryColor: '#94a3b8',
    secondaryColor: '#334155',
    accentColor: '#fbbf24',
    shopCost: 85,
    perks: { warmth: 10, defense: 26, speedPct: 4, miningPct: 5, carryBonus: 0 },
    exclusiveSource: 'Deadblock Outpost Awards & 3D Vault',
  },
  {
    id: 'holo_crown',
    name: 'Holo Crown',
    slot: 'head',
    rarity: 'holo_gold',
    description: 'Prismatic floating crown reserved for arcade royalty.',
    primaryColor: '#fbbf24',
    secondaryColor: '#fef08a',
    accentColor: '#38bdf8',
    shopCost: 240,
    perks: { warmth: 20, defense: 26, speedPct: 18, miningPct: 25, carryBonus: 1 },
  },
  {
    id: 'cinder_crown',
    name: 'Cinder Crown',
    slot: 'head',
    rarity: 'holo_gold',
    description: 'Molten volcanic circlet forged from the Cinder Warden boss.',
    primaryColor: '#f97316',
    secondaryColor: '#fef08a',
    accentColor: '#ef4444',
    shopCost: 280,
    perks: { warmth: 38, defense: 34, speedPct: 16, miningPct: 22, carryBonus: 1 },
    exclusiveSource: 'Crypt of Sparks 3D Boss Drop · Cinder Warden',
    bossDrop: true,
    bossSource: 'crypt-of-sparks',
  },

  // ================= SHOULDERS (6) =================
  {
    id: 'varsity_pads',
    name: 'Varsity Pads',
    slot: 'shoulders',
    rarity: 'common',
    description: 'Turf-ready athletic shoulder pads with crisp stripes.',
    primaryColor: '#3b82f6',
    secondaryColor: '#f8fafc',
    accentColor: '#fbbf24',
    shopCost: 35,
    perks: { warmth: 4, defense: 14, speedPct: 8, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'fluff_mantle',
    name: 'Fluff Mantle',
    slot: 'shoulders',
    rarity: 'common',
    description: 'Plush winter collar that locks in cozy warmth.',
    primaryColor: '#f8fafc',
    secondaryColor: '#cbd5e1',
    accentColor: '#38bdf8',
    shopCost: 40,
    perks: { warmth: 34, defense: 6, speedPct: 0, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'moss_pauldrons',
    name: 'Forest Pauldrons',
    slot: 'shoulders',
    rarity: 'rare',
    description: 'Leaf-trimmed woods armor built for nimble scouts.',
    primaryColor: '#16a34a',
    secondaryColor: '#78350f',
    accentColor: '#bef264',
    shopCost: 65,
    perks: { warmth: 18, defense: 18, speedPct: 8, miningPct: 10, carryBonus: 0 },
  },
  {
    id: 'cyber_pads',
    name: 'Cyber Pads',
    slot: 'shoulders',
    rarity: 'rare',
    description: 'Sleek illuminated shoulder plates for arcade champs.',
    primaryColor: '#6366f1',
    secondaryColor: '#1e1b4b',
    accentColor: '#22d3ee',
    shopCost: 75,
    perks: { warmth: 6, defense: 22, speedPct: 12, miningPct: 10, carryBonus: 0 },
  },
  {
    id: 'survivor_vest',
    name: 'Survivor Tactical Vest',
    slot: 'shoulders',
    rarity: 'rare',
    description: 'Reinforced outpost shoulder rig packed with utility straps.',
    primaryColor: '#4d7c0f',
    secondaryColor: '#1e293b',
    accentColor: '#f59e0b',
    shopCost: 85,
    perks: { warmth: 16, defense: 24, speedPct: 6, miningPct: 12, carryBonus: 1 },
    exclusiveSource: 'Deadblock Outpost Night 3 Survivor',
  },
  {
    id: 'spike_pauldrons',
    name: 'Spike Pauldrons',
    slot: 'shoulders',
    rarity: 'epic',
    description: 'Bold neon spikes that make wild boars think twice.',
    primaryColor: '#e11d48',
    secondaryColor: '#1e293b',
    accentColor: '#fde047',
    shopCost: 130,
    perks: { warmth: 8, defense: 34, speedPct: 6, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'holo_epaulettes',
    name: 'Holo Epaulettes',
    slot: 'shoulders',
    rarity: 'holo_gold',
    description: 'Shimmering golden commander crests with prism fringe.',
    primaryColor: '#f59e0b',
    secondaryColor: '#fef08a',
    accentColor: '#ec4899',
    shopCost: 220,
    perks: { warmth: 20, defense: 32, speedPct: 16, miningPct: 20, carryBonus: 0 },
  },
  {
    id: 'void_mantle',
    name: 'Void Mantle',
    slot: 'shoulders',
    rarity: 'epic',
    description: 'Shadow-forged pauldrons orbited by Void Sovereign crystals.',
    primaryColor: '#6d28d9',
    secondaryColor: '#1e1b4b',
    accentColor: '#e879f9',
    shopCost: 195,
    perks: { warmth: 16, defense: 40, speedPct: 14, miningPct: 18, carryBonus: 0 },
    exclusiveSource: 'Outpost Apex Boss Drop · Void Siege',
    bossDrop: true,
    bossSource: 'deadblock-outpost',
  },

  // ================= BACK (7) =================
  {
    id: 'explorer_backpack',
    name: 'Explorer Backpack',
    slot: 'back',
    rarity: 'common',
    description: 'Roomy canvas pack boosting ore hauls and bag slots.',
    primaryColor: '#d97706',
    secondaryColor: '#92400e',
    accentColor: '#34d399',
    shopCost: 40,
    perks: { warmth: 6, defense: 4, speedPct: 0, miningPct: 30, carryBonus: 2 },
  },
  {
    id: 'frost_quiver',
    name: 'Trail Pack',
    slot: 'back',
    rarity: 'common',
    description: 'Compact insulated survival pack for chilly treks.',
    primaryColor: '#0284c7',
    secondaryColor: '#e0f2fe',
    accentColor: '#38bdf8',
    shopCost: 40,
    perks: { warmth: 18, defense: 10, speedPct: 6, miningPct: 10, carryBonus: 1 },
  },
  {
    id: 'thermal_cloak',
    name: 'Thermal Cloak',
    slot: 'back',
    rarity: 'rare',
    description: 'Heavy fur-lined cape that shrugs off severe blizzards.',
    primaryColor: '#dc2626',
    secondaryColor: '#fef3c7',
    accentColor: '#fbbf24',
    shopCost: 80,
    perks: { warmth: 44, defense: 10, speedPct: 4, miningPct: 0, carryBonus: 0 },
    exclusiveSource: 'Blizzard Survivor Award & Loot Boxes',
  },
  {
    id: 'neon_cape',
    name: 'Neon Cape',
    slot: 'back',
    rarity: 'rare',
    description: 'Flowing synth-trimmed hero cape with electric flutter.',
    primaryColor: '#a855f7',
    secondaryColor: '#4c1d95',
    accentColor: '#22d3ee',
    shopCost: 75,
    perks: { warmth: 10, defense: 12, speedPct: 20, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'boombox_pack',
    name: 'Boombox Pack',
    slot: 'back',
    rarity: 'epic',
    description: 'Strapped twin-subwoofer rig that drops bass anywhere.',
    primaryColor: '#ec4899',
    secondaryColor: '#1e1b4b',
    accentColor: '#fde047',
    shopCost: 135,
    perks: { warmth: 10, defense: 18, speedPct: 18, miningPct: 15, carryBonus: 1 },
  },
  {
    id: 'pixel_jetpack',
    name: 'Pixel Jetpack',
    slot: 'back',
    rarity: 'epic',
    description: 'Twin-thruster pack spitting neon sparks on every dash.',
    primaryColor: '#38bdf8',
    secondaryColor: '#1e293b',
    accentColor: '#fb923c',
    shopCost: 145,
    perks: { warmth: 12, defense: 14, speedPct: 32, miningPct: 15, carryBonus: 0 },
  },
  {
    id: 'dungeon_torch_cape',
    name: 'Dungeon Torch Cape',
    slot: 'back',
    rarity: 'epic',
    description: 'Ember-lined delve cloak carrying a flickering warm torch.',
    primaryColor: '#991b1b',
    secondaryColor: '#450a0a',
    accentColor: '#fb923c',
    shopCost: 145,
    perks: { warmth: 32, defense: 18, speedPct: 12, miningPct: 10, carryBonus: 0 },
    exclusiveSource: 'Outpost Night 3+ & 3D Vault',
  },
  {
    id: 'outpost_radio_pack',
    name: 'Outpost Radio Pack',
    slot: 'back',
    rarity: 'epic',
    description: 'Survivor squad comms pack with a live blinking radar beacon.',
    primaryColor: '#3f6212',
    secondaryColor: '#1e293b',
    accentColor: '#4ade80',
    shopCost: 150,
    perks: { warmth: 14, defense: 22, speedPct: 16, miningPct: 26, carryBonus: 2 },
    exclusiveSource: 'Deadblock Outpost Squad Leader',
  },
  {
    id: 'dragon_wings',
    name: 'Dragon Wings',
    slot: 'back',
    rarity: 'holo_gold',
    description: 'Radiant golden-prism wings that flap with every hop.',
    primaryColor: '#fbbf24',
    secondaryColor: '#f43f5e',
    accentColor: '#38bdf8',
    shopCost: 260,
    perks: { warmth: 24, defense: 30, speedPct: 30, miningPct: 15, carryBonus: 1 },
  },
  {
    id: 'aegis_wings',
    name: 'Aegis Wings',
    slot: 'back',
    rarity: 'holo_gold',
    description: 'Radiant sanctuary pinions dropped by Apex Siege Bosses.',
    primaryColor: '#38bdf8',
    secondaryColor: '#fef08a',
    accentColor: '#fbbf24',
    shopCost: 290,
    perks: { warmth: 28, defense: 42, speedPct: 32, miningPct: 20, carryBonus: 1 },
    exclusiveSource: 'Outpost Apex Boss Drop · Frost Siege',
    bossDrop: true,
    bossSource: 'deadblock-outpost',
  },
  {
    id: 'commander_bio_pack',
    name: 'Commander Bio-Pack',
    slot: 'back',
    rarity: 'epic',
    description: 'Pressurized bio-core rig salvaged from Apex Siege Titans.',
    primaryColor: '#15803d',
    secondaryColor: '#0f172a',
    accentColor: '#4ade80',
    shopCost: 200,
    perks: { warmth: 22, defense: 30, speedPct: 18, miningPct: 32, carryBonus: 2 },
    exclusiveSource: 'Outpost Boss Drop · Spore Titan',
    bossDrop: true,
    bossSource: 'deadblock-outpost',
  },

  // ================= PANTS (6) =================
  {
    id: 'cargo_shorts',
    name: 'Cargo Shorts',
    slot: 'pants',
    rarity: 'common',
    description: 'Multi-pocket shorts stuffed with extra coins & snacks.',
    primaryColor: '#65a30d',
    secondaryColor: '#3f6212',
    accentColor: '#fde047',
    shopCost: 35,
    perks: { warmth: 0, defense: 4, speedPct: 6, miningPct: 20, carryBonus: 1 },
  },
  {
    id: 'track_pants',
    name: 'Track Pants',
    slot: 'pants',
    rarity: 'common',
    description: 'Striped street-soccer joggers built for fast breaks.',
    primaryColor: '#0ea5e9',
    secondaryColor: '#f8fafc',
    accentColor: '#34d399',
    shopCost: 40,
    perks: { warmth: 8, defense: 4, speedPct: 24, miningPct: 0, carryBonus: 0 },
    exclusiveSource: 'Turf Champion Award & Loot Boxes',
  },
  {
    id: 'cyber_joggers',
    name: 'Cyber Joggers',
    slot: 'pants',
    rarity: 'rare',
    description: 'Neon-piped techwear joggers with reactive grip.',
    primaryColor: '#1e1b4b',
    secondaryColor: '#38bdf8',
    accentColor: '#f472b6',
    shopCost: 70,
    perks: { warmth: 10, defense: 14, speedPct: 24, miningPct: 10, carryBonus: 0 },
  },
  {
    id: 'frost_greaves',
    name: 'Frost Greaves',
    slot: 'pants',
    rarity: 'rare',
    description: 'Thermal armored leg guards that defy deep snow.',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    accentColor: '#818cf8',
    shopCost: 75,
    perks: { warmth: 36, defense: 16, speedPct: 4, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'scavenger_pants',
    name: 'Scavenger Utility Pants',
    slot: 'pants',
    rarity: 'rare',
    description: 'Armored cargo trousers with knee guards & deep salvage pockets.',
    primaryColor: '#57534e',
    secondaryColor: '#292524',
    accentColor: '#f59e0b',
    shopCost: 78,
    perks: { warmth: 14, defense: 18, speedPct: 8, miningPct: 28, carryBonus: 1 },
    exclusiveSource: 'Deadblock Outpost Master Builder',
  },
  {
    id: 'gold_trim_denim',
    name: 'Gold-Trim Denim',
    slot: 'pants',
    rarity: 'epic',
    description: 'Crisp indigo denim stitched with lucky golden thread.',
    primaryColor: '#2563eb',
    secondaryColor: '#1d4ed8',
    accentColor: '#fbbf24',
    shopCost: 130,
    perks: { warmth: 14, defense: 20, speedPct: 12, miningPct: 35, carryBonus: 1 },
  },
  {
    id: 'starlight_slacks',
    name: 'Starlight Slacks',
    slot: 'pants',
    rarity: 'holo_gold',
    description: 'Cosmic shimmer trousers woven from nebula gold.',
    primaryColor: '#f59e0b',
    secondaryColor: '#4c1d95',
    accentColor: '#67e8f9',
    shopCost: 225,
    perks: { warmth: 24, defense: 22, speedPct: 28, miningPct: 25, carryBonus: 1 },
  },
  {
    id: 'apex_exo_legs',
    name: 'Apex Exo-Legs',
    slot: 'pants',
    rarity: 'epic',
    description: 'Hydraulic survivor exo-frame legs forged from Juggernaut scrap.',
    primaryColor: '#f59e0b',
    secondaryColor: '#1e293b',
    accentColor: '#38bdf8',
    shopCost: 205,
    perks: { warmth: 18, defense: 34, speedPct: 32, miningPct: 24, carryBonus: 1 },
    exclusiveSource: 'Outpost Boss Drop · Juggernaut Brute',
    bossDrop: true,
    bossSource: 'deadblock-outpost',
  },

  // ================= WRIST (6) =================
  {
    id: 'arcade_sweatband',
    name: 'Arcade Sweatband',
    slot: 'wrist',
    rarity: 'common',
    description: 'Classic striped wristband for crisp button combos.',
    primaryColor: '#10b981',
    secondaryColor: '#ffffff',
    accentColor: '#fde047',
    shopCost: 30,
    perks: { warmth: 2, defense: 4, speedPct: 14, miningPct: 0, carryBonus: 0 },
  },
  {
    id: 'charm_bracelet',
    name: 'Charm Bracelet',
    slot: 'wrist',
    rarity: 'common',
    description: 'Lucky pixel charms that coax extra coins from rocks.',
    primaryColor: '#f472b6',
    secondaryColor: '#fde047',
    accentColor: '#38bdf8',
    shopCost: 35,
    perks: { warmth: 4, defense: 2, speedPct: 4, miningPct: 28, carryBonus: 0 },
  },
  {
    id: 'camp_compass',
    name: 'Trail Compass',
    slot: 'wrist',
    rarity: 'common',
    description: 'Brass survival compass for woods & quarry scouts.',
    primaryColor: '#d97706',
    secondaryColor: '#fef3c7',
    accentColor: '#ef4444',
    shopCost: 35,
    perks: { warmth: 12, defense: 6, speedPct: 6, miningPct: 20, carryBonus: 0 },
  },
  {
    id: 'holo_pip_watch',
    name: 'Holo Pip-Watch',
    slot: 'wrist',
    rarity: 'rare',
    description: 'Glowing wrist computer scanning ore veins & storms.',
    primaryColor: '#22d3ee',
    secondaryColor: '#0f172a',
    accentColor: '#34d399',
    shopCost: 75,
    perks: { warmth: 8, defense: 12, speedPct: 14, miningPct: 32, carryBonus: 0 },
  },
  {
    id: 'power_gauntlet',
    name: 'Power Gauntlet',
    slot: 'wrist',
    rarity: 'epic',
    description: 'Turbo arcade glove that sends boars & raiders packing.',
    primaryColor: '#f97316',
    secondaryColor: '#431407',
    accentColor: '#fde047',
    shopCost: 135,
    perks: { warmth: 6, defense: 36, speedPct: 8, miningPct: 20, carryBonus: 0 },
  },
  {
    id: 'arcane_rune_gauntlet',
    name: 'Arcane Rune Gauntlet',
    slot: 'wrist',
    rarity: 'holo_gold',
    description: 'Ancient golden-violet rune fist crackling with dungeon lightning.',
    primaryColor: '#a855f7',
    secondaryColor: '#fbbf24',
    accentColor: '#38bdf8',
    shopCost: 245,
    perks: { warmth: 14, defense: 40, speedPct: 20, miningPct: 20, carryBonus: 0 },
    exclusiveSource: 'Outpost High-Wave & 3D Vault',
  },
  {
    id: 'ray_wrist_blaster',
    name: 'Ray-Wrist Blaster',
    slot: 'wrist',
    rarity: 'holo_gold',
    description: 'Golden plasma wrist emitter built to repel UFO scouts.',
    primaryColor: '#fbbf24',
    secondaryColor: '#1e1b4b',
    accentColor: '#22d3ee',
    shopCost: 250,
    perks: { warmth: 12, defense: 45, speedPct: 16, miningPct: 20, carryBonus: 0 },
    exclusiveSource: 'UFO Encounters & Holo-Gold Boxes',
  },
  {
    id: 'siege_plasma_cannon',
    name: 'Siege Plasma Cannon',
    slot: 'wrist',
    rarity: 'holo_gold',
    description: 'Overcharged rotary plasma arm cannon dropped by Siege Bosses.',
    primaryColor: '#0ea5e9',
    secondaryColor: '#0f172a',
    accentColor: '#f43f5e',
    shopCost: 295,
    perks: { warmth: 16, defense: 50, speedPct: 18, miningPct: 28, carryBonus: 0 },
    exclusiveSource: 'Outpost Boss Drop · Apex Siege',
    bossDrop: true,
    bossSource: 'deadblock-outpost',
  },
];

const GEAR_MAP = new Map<string, GearItem>(GEAR_CATALOG.map((g) => [g.id, g]));

export function getGearById(id?: string | null): GearItem | undefined {
  if (!id) return undefined;
  return GEAR_MAP.get(id);
}

export function getGearBySlot(slot: GearSlot): GearItem[] {
  return GEAR_CATALOG.filter((g) => g.slot === slot);
}

export function getBossGearBySource(
  source: 'deadblock-outpost' | 'crypt-of-sparks' | 'starfall-blitz'
): GearItem[] {
  if (source === 'starfall-blitz') {
    const picks = ['holo_crown', 'pixel_jetpack', 'starlight_slacks']
      .map((id) => GEAR_MAP.get(id))
      .filter((g): g is GearItem => Boolean(g));
    return picks;
  }
  const exact = GEAR_CATALOG.filter((g) => g.bossDrop && g.bossSource === source);
  if (exact.length > 0) return exact;
  return GEAR_CATALOG.filter((g) => g.bossDrop);
}

export function computeSpriteGearStats(loadout?: SpriteGearLoadout | null): GearPerks & { equippedCount: number } {
  const totals = { warmth: 0, defense: 0, speedPct: 0, miningPct: 0, carryBonus: 0, equippedCount: 0 };
  if (!loadout) return totals;
  for (const slot of ['head', 'shoulders', 'back', 'pants', 'wrist'] as const) {
    const item = getGearById(loadout[slot]);
    if (!item) continue;
    totals.equippedCount += 1;
    totals.warmth += item.perks.warmth;
    totals.defense += item.perks.defense;
    totals.speedPct += item.perks.speedPct;
    totals.miningPct += item.perks.miningPct;
    totals.carryBonus += item.perks.carryBonus;
  }
  return totals;
}

// =========================================================================
// SHARED 5-SLOT VISUAL GEAR + ARTICULATED SPRITE CANVAS RENDERER
// Used identically in Living Sanctuary, 3D Vault Wardrobe & Deadblock Outpost!
// =========================================================================
export interface SpriteRenderOptions {
  x: number;
  y: number;
  size: number;
  facing: 1 | -1;
  elapsed: number;
  phase?: number;
  walkPhase?: number;
  moving?: boolean;
  dancing?: boolean;
  grabbed?: boolean;
  perched?: boolean;
  smoking?: boolean;
  napping?: boolean;
  gaming?: boolean;
  mining?: boolean;
  hopHeight?: number;
  squash?: number;
  blinkClosed?: boolean;
  talkOpen?: boolean;
  surprised?: boolean;
  happyEyes?: boolean;
  battleBrows?: boolean;
  teamColor?: string | null;
  umbrellaOpen?: boolean;
  loadout?: SpriteGearLoadout | null;
  // Phase 5 expressive body & secondary gear physics
  speedNorm?: number; // 0..1.5 normalized speed for lean, dust puffs & billowing capes
  dashing?: boolean; // tactical dash / jetpack hover burst
  recoil?: number; // 0..1 weapon/arm recoil kickback on attack
  chargeLevel?: number; // 0..1 cannon/gauntlet luminous charge glow
  hitFlash?: number; // 0..1 white rim-flash + impact squash on taking damage
  victory?: boolean; // celebratory victory pose & sparkles
}

function hasHighTierGear(loadout?: SpriteGearLoadout | null): 'holo_gold' | 'epic' | null {
  if (!loadout) return null;
  let found: 'holo_gold' | 'epic' | null = null;
  for (const id of Object.values(loadout)) {
    const g = getGearById(id);
    if (!g) continue;
    if (g.rarity === 'holo_gold') return 'holo_gold';
    if (g.rarity === 'epic') found = 'epic';
  }
  return found;
}

function drawBackGear(
  ctx: CanvasRenderingContext2D,
  gear: GearItem,
  scale: number,
  t: number,
  hop: number,
  speedNorm = 0,
  dashing = false
) {
  ctx.save();
  ctx.scale(scale, scale);
  const velDrag = Math.min(1.6, speedNorm) * 7.5 + (dashing ? 9.5 : 0);
  const flutter = Math.sin(t * (9 + speedNorm * 6) + hop * 0.1) * (3.5 + speedNorm * 2.2);

  if (gear.id === 'explorer_backpack' || gear.id === 'frost_quiver') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-26, -34, 15, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.secondaryColor;
    ctx.fillRect(-24, -27, 11, 5);
    ctx.fillStyle = gear.accentColor;
    ctx.fillRect(-20, -25, 4, 3);
  } else if (gear.id === 'thermal_cloak' || gear.id === 'neon_cape' || gear.id === 'dungeon_torch_cape') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = gear.accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.quadraticCurveTo(-26 - velDrag * 0.55, -20 - velDrag * 0.15, -28 - velDrag - flutter * 0.75, -4 - velDrag * 0.28);
    ctx.lineTo(-10 - velDrag * 0.35, -7 - velDrag * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (dashing && gear.id === 'neon_cape') {
      ctx.strokeStyle = '#67e8f9';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-26 - velDrag * 0.4, -18);
      ctx.lineTo(-38 - velDrag, -10);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (gear.id === 'thermal_cloak') {
      ctx.fillStyle = gear.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(-12, -33, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (gear.id === 'dungeon_torch_cape') {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -32);
      ctx.lineTo(-24 - velDrag * 0.25, -48);
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(-24 - velDrag * 0.25, -50, 4.5 + Math.sin(t * 16) * 1.1 + (dashing ? 2 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-24 - velDrag * 0.25, -50, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (gear.id === 'outpost_radio_pack') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-27, -34, 15, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.secondaryColor;
    ctx.fillRect(-24, -29, 9, 8);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, -34);
    ctx.lineTo(-24 - velDrag * 0.3, -54);
    ctx.stroke();
    ctx.fillStyle = Math.sin(t * 7) > 0 ? gear.accentColor : '#166534';
    ctx.beginPath();
    ctx.arc(-24 - velDrag * 0.3, -55, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (gear.id === 'pixel_jetpack') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-27, -34, 14, 21, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.secondaryColor;
    ctx.fillRect(-25, -14, 5, 5);
    ctx.fillRect(-18, -14, 5, 5);
    // Blue-gold overdrive thruster plumes during dash, jump, or hover!
    const boost = dashing ? 1.85 : hop > 4 ? 1.4 : 0.75 + speedNorm * 0.4;
    const flameH = (7 + Math.abs(Math.sin(t * 28)) * 7.5) * boost;
    ctx.fillStyle = dashing || hop > 4 ? '#38bdf8' : gear.accentColor;
    ctx.beginPath();
    ctx.moveTo(-25, -9);
    ctx.lineTo(-22.5 - velDrag * 0.25, -9 + flameH);
    ctx.lineTo(-20, -9);
    ctx.moveTo(-18, -9);
    ctx.lineTo(-15.5 - velDrag * 0.25, -9 + flameH * 0.92);
    ctx.lineTo(-13, -9);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-24, -9);
    ctx.lineTo(-22.5 - velDrag * 0.15, -9 + flameH * 0.62);
    ctx.lineTo(-21, -9);
    ctx.moveTo(-17, -9);
    ctx.lineTo(-15.5 - velDrag * 0.15, -9 + flameH * 0.56);
    ctx.lineTo(-14, -9);
    ctx.fill();
    if (dashing || hop > 4) {
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(-23 - velDrag * 0.3, -4 + flameH, 2.8, 0, Math.PI * 2);
      ctx.arc(-16 - velDrag * 0.25, -6 + flameH * 0.88, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (gear.id === 'boombox_pack') {
    const pulse = Math.abs(Math.sin(t * 10));
    ctx.fillStyle = gear.secondaryColor;
    ctx.strokeStyle = gear.primaryColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-28, -33, 16, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.beginPath();
    ctx.arc(-20, -24, 4.5 + pulse * 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (gear.id === 'dragon_wings' || gear.id === 'aegis_wings') {
    const flapSpeed = 7.5 + speedNorm * 6 + (dashing ? 7 : 0);
    const flap = Math.sin(t * flapSpeed) * (6 + speedNorm * 3.5 + (dashing ? 4 : 0));
    const sweep = velDrag * 0.48;
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = gear.secondaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -28);
    ctx.lineTo(-36 - sweep, -45 - flap);
    ctx.lineTo(-32 - sweep * 0.7, -24 - flap * 0.5);
    ctx.lineTo(-24, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -28);
    ctx.lineTo(30 - sweep * 0.4, -43 - flap);
    ctx.lineTo(26 - sweep * 0.3, -22 - flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (gear.id === 'aegis_wings') {
      ctx.strokeStyle = gear.accentColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-16, -29);
      ctx.lineTo(-31 - sweep * 0.8, -39 - flap * 0.85);
      ctx.moveTo(-15, -24);
      ctx.lineTo(-27 - sweep * 0.6, -27 - flap * 0.45);
      ctx.stroke();
    }
  } else if (gear.id === 'commander_bio_pack') {
    ctx.fillStyle = gear.secondaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-29, -37, 17, 25, 5);
    ctx.fill();
    ctx.stroke();
    const pulse = 0.72 + Math.sin(t * 8) * 0.25;
    ctx.fillStyle = gear.accentColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.roundRect(-26.5, -33, 4.5, 16, 2);
    ctx.roundRect(-19, -33, 4.5, 16, 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = gear.primaryColor;
    ctx.fillRect(-26, -40, 11, 3.5);
  }
  ctx.restore();
}

function drawPantsGear(
  ctx: CanvasRenderingContext2D,
  gear: GearItem,
  scale: number,
  legSwing: number,
  legLiftL: number,
  legLiftR: number
) {
  ctx.save();
  ctx.scale(scale, scale);
  // Waistband over lower hip
  ctx.fillStyle = gear.primaryColor;
  ctx.strokeStyle = '#09071a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-14, -16, 28, 7.5, 3);
  ctx.fill();
  ctx.stroke();

  // Pant legs tracking articulated legs
  ctx.strokeStyle = gear.primaryColor;
  ctx.lineWidth = gear.id === 'frost_greaves' ? 7 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7.5, -11);
  ctx.lineTo(-7.5 + legSwing * 0.65, -2.5 - legLiftL);
  ctx.moveTo(7.5, -11);
  ctx.lineTo(7.5 - legSwing * 0.65, -2.5 - legLiftR);
  ctx.stroke();

  // Stripe / trim accents
  ctx.strokeStyle = gear.accentColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-11, -13);
  ctx.lineTo(11, -13);
  ctx.stroke();
  if (gear.id === 'track_pants' || gear.id === 'cyber_joggers' || gear.id === 'starlight_slacks' || gear.id === 'apex_exo_legs') {
    ctx.strokeStyle = gear.secondaryColor;
    ctx.lineWidth = gear.id === 'apex_exo_legs' ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-9, -10);
    ctx.lineTo(-9 + legSwing * 0.6, -4 - legLiftL);
    ctx.moveTo(9, -10);
    ctx.lineTo(9 - legSwing * 0.6, -4 - legLiftR);
    ctx.stroke();
    if (gear.id === 'apex_exo_legs') {
      ctx.fillStyle = gear.accentColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-8 + legSwing * 0.35, -7 - legLiftL * 0.5, 2.7, 0, Math.PI * 2);
      ctx.arc(8 - legSwing * 0.35, -7 - legLiftR * 0.5, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawShouldersGear(ctx: CanvasRenderingContext2D, gear: GearItem, scale: number, t: number) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = gear.primaryColor;
  ctx.strokeStyle = '#09071a';
  ctx.lineWidth = 1.6;

  if (gear.id === 'fluff_mantle') {
    for (const ox of [-14, -6, 2, 10, 15]) {
      ctx.beginPath();
      ctx.arc(ox, -27, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Left & right sculpted shoulder pauldrons
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 16, -28, 7.5, 5.2, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (gear.id === 'spike_pauldrons') {
        ctx.fillStyle = gear.accentColor;
        ctx.beginPath();
        ctx.moveTo(side * 15, -32);
        ctx.lineTo(side * 22, -41);
        ctx.lineTo(side * 20, -29);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = gear.primaryColor;
      } else if (gear.id === 'void_mantle') {
        const bob = Math.sin(t * 7 + side) * 2.5;
        ctx.fillStyle = gear.accentColor;
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(side * 19, -43 + bob);
        ctx.lineTo(side * 23, -37 + bob);
        ctx.lineTo(side * 19, -31 + bob);
        ctx.lineTo(side * 15, -37 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = gear.primaryColor;
      } else if (gear.id === 'holo_epaulettes') {
        ctx.fillStyle = gear.accentColor;
        ctx.fillRect(side * 16 - 3, -25, 6, 3 + Math.sin(t * 8) * 1);
        ctx.fillStyle = gear.primaryColor;
      } else {
        ctx.fillStyle = gear.accentColor;
        ctx.beginPath();
        ctx.arc(side * 17, -28, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = gear.primaryColor;
      }
    }
  }
  ctx.restore();
}

function drawWristGear(
  ctx: CanvasRenderingContext2D,
  gear: GearItem,
  scale: number,
  armEndX: number,
  armEndY: number,
  t: number,
  recoil = 0,
  chargeLevel = 0
) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(armEndX - recoil * 4.2, armEndY - recoil * 1.4);
  if (recoil > 0.02) ctx.rotate(-recoil * 0.24);

  if (gear.id === 'power_gauntlet' || gear.id === 'arcane_rune_gauntlet') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = gear.id === 'arcane_rune_gauntlet' ? gear.secondaryColor : '#09071a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-5, -5, 11, 10, 3.5);
    ctx.fill();
    ctx.stroke();
    const glowR = (gear.id === 'arcane_rune_gauntlet' ? 2.8 + Math.sin(t * 14) * 0.8 : 2) + chargeLevel * 2.4;
    if (chargeLevel > 0.1 || gear.id === 'arcane_rune_gauntlet') {
      ctx.fillStyle = gear.accentColor;
      ctx.globalAlpha = 0.28 + chargeLevel * 0.45;
      ctx.beginPath();
      ctx.arc(1, 0, glowR + 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = chargeLevel > 0.5 ? '#ffffff' : gear.accentColor;
    ctx.beginPath();
    ctx.arc(1, 0, glowR, 0, Math.PI * 2);
    ctx.fill();
  } else if (gear.id === 'ray_wrist_blaster' || gear.id === 'siege_plasma_cannon') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-5, gear.id === 'siege_plasma_cannon' ? -5.5 : -4, gear.id === 'siege_plasma_cannon' ? 17 : 13, gear.id === 'siege_plasma_cannon' ? 11 : 8, 3.5);
    ctx.fill();
    ctx.stroke();
    if (gear.id === 'siege_plasma_cannon') {
      ctx.fillStyle = gear.secondaryColor;
      ctx.fillRect(2, -3.5, 9, 2.2);
      ctx.fillRect(2, 1.3, 9, 2.2);
    }
    const muzzleX = gear.id === 'siege_plasma_cannon' ? 13.5 : 10;
    const baseR = (gear.id === 'siege_plasma_cannon' ? 3.5 : 2.6) + Math.sin(t * 16) * 0.85 + chargeLevel * 2.5 + recoil * 2.4;
    if (chargeLevel > 0.08 || recoil > 0.1) {
      ctx.fillStyle = gear.accentColor;
      ctx.globalAlpha = 0.35 + Math.max(chargeLevel, recoil) * 0.4;
      ctx.beginPath();
      ctx.arc(muzzleX, 0, baseR + 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = recoil > 0.25 ? '#ffffff' : gear.accentColor;
    ctx.beginPath();
    ctx.arc(muzzleX, 0, baseR, 0, Math.PI * 2);
    ctx.fill();
  } else if (gear.id === 'holo_pip_watch' || gear.id === 'camp_compass') {
    ctx.fillStyle = gear.secondaryColor;
    ctx.strokeStyle = gear.primaryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-4, -4, 8, 8, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.fillRect(-2, -2, 4, 4);
  } else {
    // Arcade sweatband / charm bracelet
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = gear.secondaryColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-4, -3.5, 8, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeadGear(ctx: CanvasRenderingContext2D, gear: GearItem, scale: number, t: number) {
  ctx.save();
  ctx.scale(scale, scale);

  if (gear.id === 'cozy_beanie') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -49, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-16, -51, 32, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.beginPath();
    ctx.arc(0, -66, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (gear.id === 'miners_headlamp') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -50, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-17, -51, 34, 4);
    // Headlamp bulb + warm beam cone
    ctx.fillStyle = gear.accentColor;
    ctx.beginPath();
    ctx.arc(9, -56, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.22)';
    ctx.beginPath();
    ctx.moveTo(12, -56);
    ctx.lineTo(38, -66);
    ctx.lineTo(38, -44);
    ctx.closePath();
    ctx.fill();
  } else if (gear.id === 'explorer_safari') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, -50, 21, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-12, -61, 24, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.fillRect(-12, -53, 24, 3);
  } else if (gear.id === 'retro_headphones') {
    ctx.strokeStyle = gear.primaryColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -44, 18, Math.PI * 1.08, -Math.PI * 0.08);
    ctx.stroke();
    ctx.fillStyle = gear.secondaryColor;
    ctx.strokeStyle = gear.accentColor;
    ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(side * 16 - 4, -44, 8, 13, 3.5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (gear.id === 'neon_visor') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = gear.secondaryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-14, -36, 28, 9, 4);
    ctx.fill();
    ctx.stroke();
    // Moving cyan scan highlight
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-10 + Math.sin(t * 5) * 9, -34, 6, 4);
    ctx.globalAlpha = 1;
  } else if (gear.id === 'alien_antennae') {
    const sway = Math.sin(t * 8) * 3;
    ctx.strokeStyle = gear.primaryColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -53);
    ctx.quadraticCurveTo(-13, -64, -14 + sway, -70);
    ctx.moveTo(7, -53);
    ctx.quadraticCurveTo(13, -64, 14 + sway, -70);
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.beginPath();
    ctx.arc(-14 + sway, -70, 4, 0, Math.PI * 2);
    ctx.arc(14 + sway, -70, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (gear.id === 'knight_visor') {
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -49, 15.5, Math.PI, 0);
    ctx.lineTo(15.5, -40);
    ctx.lineTo(-15.5, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.secondaryColor;
    ctx.fillRect(-12, -46, 24, 4.5);
    ctx.fillStyle = gear.accentColor;
    ctx.fillRect(-8, -45, 5, 2.5);
    ctx.fillRect(3, -45, 5, 2.5);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-3, -64);
    ctx.quadraticCurveTo(6, -71, 10, -61);
    ctx.lineTo(-3, -60);
    ctx.closePath();
    ctx.fill();
  } else if (gear.id === 'holo_crown' || gear.id === 'cinder_crown') {
    const floatY = Math.sin(t * 5) * 2.2;
    ctx.translate(0, floatY);
    ctx.fillStyle = gear.primaryColor;
    ctx.strokeStyle = gear.id === 'cinder_crown' ? '#0f172a' : '#fef9c3';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-13, -54);
    ctx.lineTo(-16, -68);
    ctx.lineTo(-6, -60);
    ctx.lineTo(0, -72);
    ctx.lineTo(6, -60);
    ctx.lineTo(16, -68);
    ctx.lineTo(13, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gear.accentColor;
    ctx.beginPath();
    ctx.arc(0, -61, 2.8, 0, Math.PI * 2);
    ctx.fill();
    if (gear.id === 'cinder_crown') {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-11, -70 - Math.abs(Math.sin(t * 12)) * 4, 2.2, 0, Math.PI * 2);
      ctx.arc(0, -76 - Math.abs(Math.cos(t * 14)) * 5, 2.6, 0, Math.PI * 2);
      ctx.arc(11, -70 - Math.abs(Math.sin(t * 11 + 1)) * 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawArticulatedSpriteWithGear(
  ctx: CanvasRenderingContext2D,
  sprite: ArcadeSprite,
  img: HTMLImageElement | undefined,
  opts: SpriteRenderOptions
) {
  const {
    x,
    y,
    size,
    facing,
    elapsed,
    phase = 0,
    walkPhase = 0,
    moving = false,
    dancing = false,
    grabbed = false,
    perched = false,
    smoking = false,
    napping = false,
    gaming = false,
    mining = false,
    hopHeight = 0,
    squash = 1,
    blinkClosed = false,
    talkOpen = false,
    surprised = false,
    happyEyes = false,
    battleBrows = false,
    teamColor = null,
    umbrellaOpen = false,
    loadout,
    speedNorm = 0,
    dashing = false,
    recoil = 0,
    chargeLevel = 0,
    hitFlash = 0,
    victory = false,
  } = opts;

  const scale = size / 62;
  const backGear = getGearById(loadout?.back);
  const pantsGear = getGearById(loadout?.pants);
  const shouldersGear = getGearById(loadout?.shoulders);
  const wristGear = getGearById(loadout?.wrist);
  const headGear = getGearById(loadout?.head);
  const shimmerTier = hasHighTierGear(loadout);
  const effSpeed = speedNorm > 0 ? speedNorm : moving ? 0.65 : 0;

  // Expressive Squash & Stretch on walk, hop, hit-impact & victory!
  const dynamicSquash =
    hitFlash > 0.1
      ? 1 + hitFlash * 0.14
      : squash !== 1
        ? squash
        : dashing
          ? 1.12
          : hopHeight > 3 || victory
            ? 0.91 + (victory ? Math.sin(elapsed * 12) * 0.05 : 0)
            : dancing
              ? 1 + Math.sin(elapsed * 14 + phase) * 0.07
              : moving
                ? 1 + Math.sin(walkPhase * 2) * 0.048
                : 1 + Math.sin(elapsed * 3.2 + phase) * 0.018;

  ctx.save();
  ctx.translate(x, y);

  // Stride-synced footstep dust puffs right under the trailing heel!
  if ((moving || dashing) && !perched && !napping && hopHeight < 5) {
    const stridePulse = Math.abs(Math.sin(walkPhase));
    if (stridePulse > 0.65 || dashing) {
      const puffAlpha = dashing ? 0.55 : (stridePulse - 0.65) * 1.15;
      ctx.save();
      ctx.fillStyle = dashing ? 'rgba(103, 232, 249, 0.7)' : 'rgba(203, 213, 225, 0.55)';
      ctx.globalAlpha = Math.min(0.65, puffAlpha);
      const trailX = -facing * (11 + stridePulse * 8) * scale;
      ctx.beginPath();
      ctx.arc(trailX, -2.5 * scale, (3.2 + (dashing ? 2.2 : 0)) * scale, 0, Math.PI * 2);
      ctx.arc(trailX - facing * 5.5 * scale, -4.5 * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Velocity-based torso lean / banking when sprinting or dashing!
  const velocityLean = grabbed
    ? Math.sin(elapsed * 18) * 0.16
    : smoking
      ? -facing * 0.12
      : dashing
        ? facing * 0.22
        : moving && !perched
          ? facing * Math.min(0.14, effSpeed * 0.1)
          : 0;
  if (velocityLean !== 0) ctx.rotate(velocityLean);
  ctx.scale(facing * dynamicSquash, 2 - dynamicSquash);

  // Subtle Epic / Holo-Gold aura shimmer behind decked-out sprite
  if (shimmerTier) {
    const auraColor = shimmerTier === 'holo_gold' ? 'rgba(251, 191, 36, 0.25)' : 'rgba(217, 70, 239, 0.22)';
    const g = ctx.createRadialGradient(0, -size * 0.45, 4, 0, -size * 0.45, size * 0.65);
    g.addColorStop(0, auraColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -size * 0.45, size * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // LAYER 1: BACK GEAR (behind body — with speed-reactive cape billow, wing sweep & jetpack plumes!)
  if (backGear) {
    drawBackGear(ctx, backGear, scale, elapsed, hopHeight, effSpeed, dashing);
  }

  // LAYER 2: ARTICULATED LEGS + PANTS OVER LEGS
  const legSwing = perched
    ? Math.sin(elapsed * 5.2 + phase) * 7.5
    : grabbed
      ? Math.sin(elapsed * 26) * 7
      : moving || dancing
        ? Math.sin(walkPhase) * 6.5
        : 0;
  const legLiftL = perched ? -5 : moving ? Math.max(0, Math.sin(walkPhase)) * 5 : 0;
  const legLiftR = perched ? -5 : moving ? Math.max(0, -Math.sin(walkPhase)) * 5 : 0;

  if (!napping) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#09071a';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-8 + legSwing * 0.7, -1 - legLiftL);
    ctx.moveTo(8, -10);
    ctx.lineTo(8 - legSwing * 0.7, -1 - legLiftR);
    ctx.stroke();
    ctx.strokeStyle = sprite.color;
    ctx.lineWidth = 2.9;
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-8 + legSwing * 0.7, -1 - legLiftL);
    ctx.moveTo(8, -10);
    ctx.lineTo(8 - legSwing * 0.7, -1 - legLiftR);
    ctx.stroke();
    ctx.restore();

    if (pantsGear) {
      drawPantsGear(ctx, pantsGear, scale, legSwing, legLiftL, legLiftR);
    }
  }

  // Compute articulated arm endpoints (shared with wrist gear + mining pickaxe + weapon recoil!)
  const waveUp = victory || dancing || grabbed || talkOpen || hopHeight > 10;
  const armSwing = mining
    ? -18 + Math.sin(elapsed * 16) * 18
    : victory
      ? -19 - Math.sin(elapsed * 10) * 5
      : gaming
        ? Math.sin(elapsed * 32 + phase) * 5
        : waveUp
          ? -13 - Math.sin(elapsed * 14 + phase) * 7
          : Math.sin(walkPhase) * 5.5;
  const backArmY = -21 + armSwing * 0.6;
  const frontArmX = 23 - recoil * 4.5;
  const frontArmY =
    -21 +
    (mining
      ? armSwing * 0.85
      : victory
        ? -19 - Math.cos(elapsed * 10) * 5
        : gaming
          ? -armSwing * 0.6
          : waveUp
            ? -13 + Math.sin(elapsed * 14 + phase) * 7
            : -armSwing * 0.6) -
    recoil * 2.5;

  // Back arm
  ctx.save();
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#09071a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.lineTo(-23, backArmY);
  ctx.stroke();
  ctx.strokeStyle = sprite.accent || sprite.color;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.lineTo(-23, backArmY);
  ctx.stroke();
  ctx.restore();

  // LAYER 3: BASE HIGH-RES VECTOR SPRITE BODY WITH CRISP CEL-SHADED OUTLINE & RIM HIGHLIGHT!
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.shadowColor = '#0f172a';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2.2 * scale;
    ctx.drawImage(img, -size / 2, -size + 4, size, size);
    ctx.restore();
    // Soft cel-shaded inner rim highlight on upper brow
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 2.2 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -size * 0.47, size * 0.31, Math.PI * 1.12, Math.PI * 1.56);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = sprite.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.arc(0, -size * 0.45, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath();
    ctx.arc(0, -size * 0.45, size * 0.27, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();
  }

  // Team Headband for Pickup Sports
  if (teamColor) {
    ctx.fillStyle = teamColor;
    ctx.fillRect(-size * 0.22, -size * 0.64, size * 0.44, 4.5 * scale);
  }

  // LAYER 4: SHOULDERS GEAR (over upper torso!)
  if (shouldersGear) {
    drawShouldersGear(ctx, shouldersGear, scale, elapsed);
  }

  // Front arm + LAYER 5: WRIST GEAR tracking moving arm!
  ctx.save();
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#09071a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -24);
  ctx.lineTo(frontArmX, frontArmY);
  ctx.stroke();
  ctx.strokeStyle = sprite.accent || sprite.color;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(16, -24);
  ctx.lineTo(frontArmX, frontArmY);
  ctx.stroke();

  // Pickaxe in hand while mining!
  if (mining) {
    ctx.save();
    ctx.translate(23, frontArmY);
    ctx.rotate(-0.6 + Math.sin(elapsed * 16) * 0.75);
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -16);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -14, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  if (wristGear) {
    drawWristGear(ctx, wristGear, scale, frontArmX - 1, frontArmY, elapsed, recoil, chargeLevel);
  }

  // Smoke break ember (strictly rebel/chill)
  if (smoking) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(10, -23, 9, 2.6);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(19.5, -21.7, 1.9 + Math.sin(elapsed * 12) * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Expressive Animated Eyes: Blinks, Happy Arcs, Battle Brows!
  const eyeY = -size * 0.48;
  if (blinkClosed || napping) {
    ctx.fillStyle = sprite.color;
    ctx.fillRect(-12 * scale, eyeY - 4 * scale, 24 * scale, 7.5 * scale);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9.5 * scale, eyeY);
    ctx.lineTo(-3.5 * scale, eyeY);
    ctx.moveTo(3.5 * scale, eyeY);
    ctx.lineTo(9.5 * scale, eyeY);
    ctx.stroke();
  } else if (happyEyes || dancing || victory) {
    ctx.fillStyle = sprite.color;
    ctx.fillRect(-12 * scale, eyeY - 4.2 * scale, 24 * scale, 8 * scale);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.3 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-6.5 * scale, eyeY + 1.4 * scale, 3.6 * scale, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6.5 * scale, eyeY + 1.4 * scale, 3.6 * scale, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (battleBrows || mining) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10.5 * scale, eyeY - 5.2 * scale);
    ctx.lineTo(-3 * scale, eyeY - 2.6 * scale);
    ctx.moveTo(10.5 * scale, eyeY - 5.2 * scale);
    ctx.lineTo(3 * scale, eyeY - 2.6 * scale);
    ctx.stroke();
  }

  // Talking / Surprised Mouth
  if (talkOpen || surprised) {
    const mouthY = -size * 0.34;
    const openAmt = (surprised ? 4.0 : 1.7 + Math.abs(Math.sin(elapsed * 22)) * 3.2) * scale;
    ctx.fillStyle = '#2b0918';
    ctx.beginPath();
    ctx.ellipse(0, mouthY, 4 * scale, openAmt, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // LAYER 6: HEAD GEAR (on top!)
  if (headGear) {
    drawHeadGear(ctx, headGear, scale, elapsed);
  }

  // Rainstorm Umbrella!
  if (umbrellaOpen) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, -24);
    ctx.lineTo(16, -64);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(16, -62, 20, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Animated sparkle particles for Epic / Holo-Gold gear & Victory Poses!
  if (shimmerTier || victory) {
    const spCol = victory ? '#fde047' : shimmerTier === 'holo_gold' ? '#fef08a' : '#f0abfc';
    const count = victory ? 4 : 2;
    for (let k = 0; k < count; k++) {
      const ang = elapsed * (victory ? 4.2 : 2.6) + (k * Math.PI * 2) / count;
      const sx = Math.cos(ang) * size * 0.44;
      const sy = -size * 0.56 + Math.sin(ang * 1.4) * size * 0.25;
      const r = (1.6 + Math.sin(elapsed * 9 + k) * 0.9) * scale;
      ctx.fillStyle = spCol;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.8, r), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Brief white rim-flash overlay when taking damage!
  if (hitFlash > 0.05) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.92, hitFlash)})`;
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, hitFlash * 0.5)})`;
    ctx.lineWidth = 3.5 * scale;
    ctx.beginPath();
    ctx.arc(0, -size * 0.46, size * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// =========================================================================
// DEDICATED HIGH-RES STANDALONE GEAR SHOWCASE RENDERER
// Renders ANY 5-slot gear piece large, centered, cel-shaded & animated for
// the 3D Holographic Vault Reveal and the /prizes Armory Showroom!
// =========================================================================
function drawStandaloneGearArt(
  ctx: CanvasRenderingContext2D,
  gear: GearItem,
  size: number,
  elapsed: number
) {
  const s = size / 68;
  ctx.save();
  ctx.scale(s, s);

  if (gear.slot === 'head') {
    const oy =
      gear.id === 'neon_visor'
        ? 32
        : gear.id === 'retro_headphones'
          ? 42
          : gear.id === 'alien_antennae'
            ? 62
            : gear.id === 'holo_crown' || gear.id === 'cinder_crown'
              ? 62
              : 54;
    const sc = gear.id === 'miners_headlamp' ? 1.18 : gear.id === 'explorer_safari' ? 1.15 : 1.32;
    ctx.scale(sc, sc);
    ctx.translate(gear.id === 'miners_headlamp' ? -5 : 0, oy);
    drawHeadGear(ctx, gear, 1, elapsed);
  } else if (gear.slot === 'shoulders') {
    // Draw sculpted dark sci-fi armor yoke/collar connecting both pauldrons so they unmistakably read as shoulder gear!
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = gear.secondaryColor;
    ctx.lineWidth = 2.2;
    if (gear.id === 'survivor_vest') {
      // Tactical vest torso frame with chest pockets & amber buckles
      ctx.fillStyle = gear.primaryColor;
      ctx.strokeStyle = '#09071a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gear.secondaryColor;
      ctx.fillRect(-5, -14, 10, 30);
      ctx.fillStyle = gear.accentColor;
      ctx.fillRect(-14, -4, 7, 6);
      ctx.fillRect(7, -4, 7, 6);
      ctx.fillRect(-14, 6, 8, 5);
      ctx.fillRect(6, 6, 8, 5);
    } else if (gear.id !== 'fluff_mantle') {
      // Sculpted metallic neck yoke joining left & right pauldrons
      ctx.beginPath();
      ctx.moveTo(-20, -4);
      ctx.quadraticCurveTo(0, 10, 20, -4);
      ctx.lineTo(16, 12);
      ctx.quadraticCurveTo(0, 20, -16, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gear.accentColor;
      ctx.beginPath();
      ctx.arc(0, 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.scale(1.22, 1.22);
    ctx.translate(0, gear.id === 'survivor_vest' ? 16 : 26);
    drawShouldersGear(ctx, gear, 1, elapsed);
  } else if (gear.slot === 'back') {
    if (gear.id === 'dragon_wings' || gear.id === 'aegis_wings') {
      // Central metallic wing clasp connecting both sculpted wings
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = gear.accentColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-8, -8, 16, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.scale(0.86, 0.86);
      ctx.translate(1, 30);
      drawBackGear(ctx, gear, 1, elapsed, 0);
    } else if (gear.id === 'outpost_radio_pack') {
      ctx.scale(1.12, 1.12);
      ctx.translate(20, 34);
      drawBackGear(ctx, gear, 1, elapsed, 0);
    } else if (gear.id === 'dungeon_torch_cape') {
      ctx.scale(1.1, 1.1);
      ctx.translate(19, 32);
      drawBackGear(ctx, gear, 1, elapsed, 0);
    } else if (gear.id === 'pixel_jetpack') {
      ctx.scale(1.28, 1.28);
      ctx.translate(20, 21);
      drawBackGear(ctx, gear, 1, elapsed, 0);
    } else if (gear.id === 'thermal_cloak' || gear.id === 'neon_cape') {
      ctx.scale(1.26, 1.26);
      ctx.translate(18, 22);
      drawBackGear(ctx, gear, 1, elapsed, 0);
    } else {
      ctx.scale(1.45, 1.45);
      ctx.translate(19.5, 24);
      drawBackGear(ctx, gear, 1, elapsed, 0);
    }
  } else if (gear.slot === 'pants') {
    ctx.scale(1.55, 1.55);
    ctx.translate(0, 9.5);
    drawPantsGear(ctx, gear, 1, Math.sin(elapsed * 3.2) * 1.8, 0, 0);
  } else {
    // Bespoke unmistakable standalone Wrist Gear art for all 8 wrist pieces!
    if (gear.id === 'arcade_sweatband') {
      // Striped athletic sweatband cuff
      ctx.fillStyle = gear.primaryColor;
      ctx.strokeStyle = '#09071a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-20, -14, 40, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gear.secondaryColor;
      ctx.fillRect(-19, -5, 38, 10);
      ctx.fillStyle = gear.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (gear.id === 'charm_bracelet') {
      // Glowing charm ring bracelet with 5 dangling pixel charms
      ctx.strokeStyle = gear.secondaryColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, -2, 18, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      const charmCols = [gear.primaryColor, gear.accentColor, '#fde047', '#34d399', '#c084fc'];
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + elapsed * 0.6;
        const cx = Math.cos(ang) * 18;
        const cy = -2 + Math.sin(ang) * 13;
        ctx.fillStyle = charmCols[i];
        ctx.strokeStyle = '#09071a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (gear.id === 'camp_compass') {
      // Round brass trail compass with rotating magnetic needle!
      ctx.fillStyle = gear.primaryColor;
      ctx.strokeStyle = '#09071a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 2, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Top loop ring
      ctx.strokeStyle = gear.primaryColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -20, 5, 0, Math.PI * 2);
      ctx.stroke();
      // Cream dial face
      ctx.fillStyle = gear.secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 2, 14, 0, Math.PI * 2);
      ctx.fill();
      // Rotating compass needle
      ctx.save();
      ctx.translate(0, 2);
      ctx.rotate(Math.sin(elapsed * 2.2) * 0.75 - 0.5);
      ctx.fillStyle = gear.accentColor;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(4, 0);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, 11);
      ctx.lineTo(4, 0);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (gear.id === 'holo_pip_watch') {
      // Wrist strap + glowing cyan holographic radar watch!
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#09071a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-24, -8, 48, 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gear.secondaryColor;
      ctx.strokeStyle = gear.primaryColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-14, -15, 28, 30, 6);
      ctx.fill();
      ctx.stroke();
      // Radar sweep ring + blip
      ctx.strokeStyle = gear.accentColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      const ang = elapsed * 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(4, -3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (gear.id === 'power_gauntlet' || gear.id === 'arcane_rune_gauntlet') {
      // Sculpted heavy armored gauntlet with wrist cuff, knuckles & glowing core!
      const isArcane = gear.id === 'arcane_rune_gauntlet';
      ctx.fillStyle = gear.primaryColor;
      ctx.strokeStyle = isArcane ? gear.secondaryColor : '#09071a';
      ctx.lineWidth = 2.4;
      // Forearm cuff
      ctx.beginPath();
      ctx.roundRect(-22, -10, 16, 20, 4);
      ctx.fill();
      ctx.stroke();
      // Armored fist block
      ctx.beginPath();
      ctx.roundRect(-8, -14, 26, 28, 7);
      ctx.fill();
      ctx.stroke();
      // Knuckle ridges
      ctx.fillStyle = gear.secondaryColor;
      for (const ky of [-9, -3, 3, 9]) {
        ctx.beginPath();
        ctx.roundRect(12, ky - 2, 7, 4, 2);
        ctx.fill();
      }
      // Glowing power / arcane core
      const coreR = 5.5 + Math.sin(elapsed * 10) * 1.1;
      ctx.fillStyle = gear.accentColor;
      ctx.beginPath();
      ctx.arc(3, 0, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3, 0, coreR * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (gear.id === 'ray_wrist_blaster' || gear.id === 'siege_plasma_cannon') {
      ctx.scale(2.15, 2.15);
      ctx.translate(gear.id === 'siege_plasma_cannon' ? -5.5 : -3.5, 0);
      drawWristGear(ctx, gear, 1, 0, 0, elapsed);
    } else {
      ctx.scale(2.4, 2.4);
      drawWristGear(ctx, gear, 1, 0, 0, elapsed);
    }
  }

  ctx.restore();
}

export function drawGearShowcase(
  ctx: CanvasRenderingContext2D,
  gear: GearItem,
  cx: number,
  cy: number,
  size: number,
  elapsed: number
) {
  const rMeta = GEAR_RARITY_META[gear.rarity];
  const floatY = Math.sin(elapsed * 2.8) * (size * 0.032);
  const pulse = 0.85 + Math.sin(elapsed * 3.6) * 0.15;

  ctx.save();
  ctx.translate(cx, cy + floatY);

  // Soft Rarity Energy Halo
  const halo = ctx.createRadialGradient(0, 0, size * 0.06, 0, 0, size * 0.49);
  halo.addColorStop(0, rMeta.glow);
  halo.addColorStop(0.55, `${gear.primaryColor}33`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rotating holographic ring for Epic / Holo-Gold / Boss Drops
  if (gear.rarity === 'epic' || gear.rarity === 'holo_gold' || gear.bossDrop) {
    ctx.save();
    ctx.rotate(elapsed * 0.85);
    ctx.strokeStyle = gear.rarity === 'holo_gold' ? 'rgba(254, 240, 138, 0.55)' : 'rgba(232, 121, 249, 0.52)';
    ctx.lineWidth = Math.max(1.5, size * 0.016);
    ctx.setLineDash([size * 0.12, size * 0.08]);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.39 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Crisp standalone holographic gear showcase art (zero clipping, distinct silhouettes for all 44 items!)
  drawStandaloneGearArt(ctx, gear, size, elapsed);
  // Diagonal metallic / holo glint sweep
  const sweepPhase = (elapsed * 0.75) % 2.4;
  if (sweepPhase < 1) {
    const sx = -size * 0.42 + sweepPhase * size * 0.84;
    ctx.save();
    ctx.globalAlpha = Math.sin(sweepPhase * Math.PI) * 0.45;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, size * 0.032);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - size * 0.1, -size * 0.24);
    ctx.lineTo(sx + size * 0.1, size * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting specular sparkle motes on Rare+ items
  if (gear.rarity !== 'common') {
    const moteCount = gear.rarity === 'holo_gold' ? 4 : gear.rarity === 'epic' ? 3 : 2;
    const moteCol = gear.rarity === 'holo_gold' ? '#fef08a' : gear.rarity === 'epic' ? '#f0abfc' : '#67e8f9';
    for (let i = 0; i < moteCount; i++) {
      const ang = elapsed * 1.9 + (i * Math.PI * 2) / moteCount;
      const mx = Math.cos(ang) * size * 0.34;
      const my = Math.sin(ang * 1.3) * size * 0.28;
      const r = Math.max(1.2, size * 0.02 * (0.7 + Math.sin(elapsed * 8 + i) * 0.35));
      ctx.fillStyle = moteCol;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
