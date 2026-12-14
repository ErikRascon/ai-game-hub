export type SpriteRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type SpriteMotion = 'bob' | 'hop' | 'glide' | 'groove';

export type SpriteSeriesId =
  | 'ocean'
  | 'pets'
  | 'aliens'
  | 'toons'
  | 'legends'
  | 'pop'
  | 'bots'
  | 'mythic'
  | 'snacks'
  | 'dinos'
  | 'fantasy'
  | 'club';

export interface SpriteSeriesMeta {
  id: SpriteSeriesId;
  name: string;
  shortName: string;
  tagline: string;
  accent: string;
  biome: 'arcade' | 'reef' | 'space' | 'meadow';
  badgeClass: string;
}

export interface ArcadeSprite {
  id: string;
  number: number;
  name: string;
  baseName: string;
  edition: string;
  editionId: string;
  accessoryLabel: string;
  series: SpriteSeriesId;
  rarity: SpriteRarity;
  motion: SpriteMotion;
  color: string;
  accent: string;
  tagline: string;
  clubPrestige: boolean;
  readonly svgInner: string;
}

export const RARITY_CONFIG: Record<
  SpriteRarity,
  { label: string; odds: number; badgeClass: string; glow: string }
> = {
  common: {
    label: 'Common',
    odds: 52,
    badgeClass: 'border-slate-600/80 bg-slate-800/90 text-slate-200',
    glow: 'rgba(148, 163, 184, 0.34)',
  },
  rare: {
    label: 'Rare',
    odds: 28,
    badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    glow: 'rgba(34, 211, 238, 0.5)',
  },
  epic: {
    label: 'Epic',
    odds: 13,
    badgeClass: 'border-violet-400/50 bg-violet-500/20 text-violet-200',
    glow: 'rgba(167, 139, 250, 0.58)',
  },
  legendary: {
    label: 'Legendary',
    odds: 5.5,
    badgeClass: 'border-amber-400/70 bg-amber-400/20 text-amber-200',
    glow: 'rgba(251, 191, 36, 0.72)',
  },
  mythic: {
    label: 'Mythic',
    odds: 1.5,
    badgeClass:
      'border-rose-400/75 bg-gradient-to-r from-rose-500/25 via-amber-400/25 to-cyan-400/25 text-white',
    glow: 'rgba(244, 63, 94, 0.8)',
  },
};

export const SPRITE_SERIES: readonly SpriteSeriesMeta[] = [
  {
    id: 'ocean',
    name: 'Ocean & Reef',
    shortName: 'Ocean',
    tagline: 'Axolotls, narwhals, sharks, puffers & reef swimmers.',
    accent: '#22d3ee',
    biome: 'reef',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200',
  },
  {
    id: 'pets',
    name: 'Cats & Dogs',
    shortName: 'Pets',
    tagline: 'Corgis, shibes, chonk tabbies, pugs & huskies.',
    accent: '#fb923c',
    biome: 'meadow',
    badgeClass: 'border-orange-400/35 bg-orange-500/12 text-orange-200',
  },
  {
    id: 'aliens',
    name: 'Cosmic Aliens',
    shortName: 'Aliens',
    tagline: 'Saucer pilots, martians, star slimes & nebula buds.',
    accent: '#a855f7',
    biome: 'space',
    badgeClass: 'border-violet-400/35 bg-violet-500/12 text-violet-200',
  },
  {
    id: 'toons',
    name: 'Toon Chaos',
    shortName: 'Toons',
    tagline: 'Slapstick hares, anvil ducks, coyotes & cartoon pals.',
    accent: '#facc15',
    biome: 'arcade',
    badgeClass: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
  },
  {
    id: 'legends',
    name: 'Arcade Legends',
    shortName: 'Legends',
    tagline: 'Original-name retro jumpers, speedsters & pixel icons.',
    accent: '#34d399',
    biome: 'arcade',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
  },
  {
    id: 'pop',
    name: 'Pop Archetypes',
    shortName: 'Pop',
    tagline: 'Guitar shredders, skaters, DJs, chefs & astronauts.',
    accent: '#fb7185',
    biome: 'arcade',
    badgeClass: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
  },
  {
    id: 'bots',
    name: 'Cyber Bots',
    shortName: 'Bots',
    tagline: 'CRT buddies, mecha cats, arcade cabs & synth drones.',
    accent: '#38bdf8',
    biome: 'space',
    badgeClass: 'border-sky-400/35 bg-sky-500/12 text-sky-200',
  },
  {
    id: 'mythic',
    name: 'Mythic Beasts',
    shortName: 'Mythic',
    tagline: 'Emerald dragons, cosmic phoenixes, kitsunes & golems.',
    accent: '#e879f9',
    biome: 'meadow',
    badgeClass: 'border-fuchsia-400/35 bg-fuchsia-500/12 text-fuchsia-200',
  },
  {
    id: 'snacks',
    name: 'Snack Squad',
    shortName: 'Snacks',
    tagline: 'Boba bears, ramen foxes, sushi rolls & taco cats.',
    accent: '#f472b6',
    biome: 'arcade',
    badgeClass: 'border-pink-400/35 bg-pink-500/12 text-pink-200',
  },
  {
    id: 'dinos',
    name: 'Dino & Kaiju',
    shortName: 'Dinos',
    tagline: 'Tiny T-Rexes, baby kaijus, stegos & magma drakes.',
    accent: '#4ade80',
    biome: 'meadow',
    badgeClass: 'border-green-400/35 bg-green-500/12 text-green-200',
  },
  {
    id: 'fantasy',
    name: 'Pocket Guild',
    shortName: 'Guild',
    tagline: 'Paladin pups, potion slimes, mimic chests & mage owls.',
    accent: '#818cf8',
    biome: 'meadow',
    badgeClass: 'border-indigo-400/35 bg-indigo-500/12 text-indigo-200',
  },
  {
    id: 'club',
    name: 'Weekly Drops',
    shortName: 'Drops',
    tagline: 'Rotating Friday Wave & Sprite Club showcase icons.',
    accent: '#fbbf24',
    biome: 'space',
    badgeClass: 'border-amber-300/45 bg-amber-400/15 text-amber-100',
  },
];

type ShapeId =
  | 'axolotl'
  | 'shark'
  | 'octo'
  | 'narwhal'
  | 'jelly'
  | 'turtle'
  | 'penguin'
  | 'corgi'
  | 'shiba'
  | 'cat'
  | 'pug'
  | 'alien'
  | 'saucer'
  | 'slime'
  | 'frog'
  | 'moth'
  | 'hare'
  | 'duck'
  | 'coyote'
  | 'bear'
  | 'jumper'
  | 'speedster'
  | 'spark'
  | 'block'
  | 'ghost'
  | 'knight'
  | 'rocker'
  | 'dj'
  | 'chef'
  | 'astro'
  | 'crt'
  | 'mechcat'
  | 'drone'
  | 'dragon'
  | 'phoenix'
  | 'kitsune'
  | 'golem'
  | 'boba'
  | 'ramen'
  | 'taco'
  | 'donut'
  | 'trex'
  | 'stego'
  | 'kaiju'
  | 'mage'
  | 'mimic'
  | 'fairy'
  | 'starlord';

type AccessoryId =
  | 'none'
  | 'blush'
  | 'sprout'
  | 'pin'
  | 'pixels'
  | 'hearts'
  | 'visor'
  | 'icecrown'
  | 'horns'
  | 'cap'
  | 'headphones'
  | 'shades'
  | 'ninja'
  | 'wizard'
  | 'orbit'
  | 'jetpack'
  | 'crown'
  | 'angel'
  | 'holo'
  | 'clubvip';

interface BaseCharacter {
  slug: string;
  name: string;
  series: SpriteSeriesId;
  shape: ShapeId;
  motion: SpriteMotion;
  p1: string;
  p2: string;
  p3: string;
  note: string;
}

interface EditionDef {
  id: string;
  label: string;
  prefix: string;
  rarity: SpriteRarity;
  accessory: AccessoryId;
  accessoryLabel: string;
  clubPrestige?: boolean;
  palette?: [string, string, string];
}

// 20 Distinct Collectible Editions (Palettes + Wearable Accessories + Rarity Auras)
const EDITIONS: readonly EditionDef[] = [
  { id: 'classic', label: 'Classic', prefix: '', rarity: 'common', accessory: 'none', accessoryLabel: 'Signature' },
  {
    id: 'pastel',
    label: 'Pastel Plush',
    prefix: 'Pastel',
    rarity: 'common',
    accessory: 'blush',
    accessoryLabel: 'Plush Blush',
    palette: ['#f9a8d4', '#fbcfe8', '#fde68a'],
  },
  {
    id: 'mint',
    label: 'Mint Sprout',
    prefix: 'Mint',
    rarity: 'common',
    accessory: 'sprout',
    accessoryLabel: 'Leaf Sprout',
    palette: ['#6ee7b7', '#a7f3d0', '#34d399'],
  },
  {
    id: 'sunset',
    label: 'Sunset Soda',
    prefix: 'Sunset',
    rarity: 'common',
    accessory: 'pin',
    accessoryLabel: 'Star Pin',
    palette: ['#fb923c', '#fda4af', '#fef08a'],
  },
  {
    id: 'retro',
    label: 'Retro 8-Bit',
    prefix: 'Retro',
    rarity: 'common',
    accessory: 'pixels',
    accessoryLabel: 'Pixel Dust',
    palette: ['#5eead4', '#99f6e4', '#fde047'],
  },
  {
    id: 'berry',
    label: 'Berry Pop',
    prefix: 'Berry',
    rarity: 'common',
    accessory: 'hearts',
    accessoryLabel: 'Heart Spark',
    palette: ['#ec4899', '#f472b6', '#fce7f3'],
  },
  {
    id: 'neon',
    label: 'Neon Cyber',
    prefix: 'Neon',
    rarity: 'rare',
    accessory: 'visor',
    accessoryLabel: 'Cyber Visor',
    palette: ['#22d3ee', '#34d399', '#f472b6'],
  },
  {
    id: 'frost',
    label: 'Frost Crystal',
    prefix: 'Frost',
    rarity: 'rare',
    accessory: 'icecrown',
    accessoryLabel: 'Ice Tiara',
    palette: ['#38bdf8', '#bae6fd', '#e0f2fe'],
  },
  {
    id: 'magma',
    label: 'Magma Core',
    prefix: 'Magma',
    rarity: 'rare',
    accessory: 'horns',
    accessoryLabel: 'Ember Horns',
    palette: ['#f97316', '#ef4444', '#fde047'],
  },
  {
    id: 'skater',
    label: 'Street Cap',
    prefix: 'Street',
    rarity: 'rare',
    accessory: 'cap',
    accessoryLabel: 'Arcade Cap',
    palette: ['#3b82f6', '#60a5fa', '#fbbf24'],
  },
  {
    id: 'beats',
    label: 'Lo-Fi Beats',
    prefix: 'Lo-Fi',
    rarity: 'rare',
    accessory: 'headphones',
    accessoryLabel: 'Headphones',
    palette: ['#8b5cf6', '#c4b5fd', '#38bdf8'],
  },
  {
    id: 'shades',
    label: 'Cool Shades',
    prefix: 'Cool',
    rarity: 'rare',
    accessory: 'shades',
    accessoryLabel: 'Neon Shades',
    palette: ['#84cc16', '#bef264', '#facc15'],
  },
  {
    id: 'shadow',
    label: 'Shadow Ninja',
    prefix: 'Shadow',
    rarity: 'epic',
    accessory: 'ninja',
    accessoryLabel: 'Ninja Band',
    palette: ['#334155', '#6366f1', '#f43f5e'],
  },
  {
    id: 'arcane',
    label: 'Arcane Mage',
    prefix: 'Arcane',
    rarity: 'epic',
    accessory: 'wizard',
    accessoryLabel: 'Wizard Hat',
    palette: ['#7c3aed', '#a78bfa', '#fbbf24'],
  },
  {
    id: 'cosmic',
    label: 'Cosmic Nebula',
    prefix: 'Cosmic',
    rarity: 'epic',
    accessory: 'orbit',
    accessoryLabel: 'Planet Ring',
    palette: ['#4f46e5', '#a855f7', '#38bdf8'],
  },
  {
    id: 'mecha',
    label: 'Mecha Jet',
    prefix: 'Mecha',
    rarity: 'epic',
    accessory: 'jetpack',
    accessoryLabel: 'Jet Wings',
    palette: ['#10b981', '#64748b', '#38bdf8'],
  },
  {
    id: 'gold',
    label: 'Golden Royal',
    prefix: 'Golden',
    rarity: 'legendary',
    accessory: 'crown',
    accessoryLabel: 'Gold Crown',
    palette: ['#f59e0b', '#fcd34d', '#fffbeb'],
  },
  {
    id: 'angel',
    label: 'Celestial',
    prefix: 'Celestial',
    rarity: 'legendary',
    accessory: 'angel',
    accessoryLabel: 'Angel Wings',
    palette: ['#e0f2fe', '#93c5fd', '#fde047'],
  },
  {
    id: 'holo',
    label: 'Holo Prism',
    prefix: 'Holo',
    rarity: 'mythic',
    accessory: 'holo',
    accessoryLabel: 'Prism Orbit',
    palette: ['#ec4899', '#22d3ee', '#fde047'],
  },
  {
    id: 'club',
    label: 'Club Diamond',
    prefix: 'Diamond',
    rarity: 'mythic',
    accessory: 'clubvip',
    accessoryLabel: 'VIP Diamond',
    clubPrestige: true,
    palette: ['#34d399', '#38bdf8', '#fde047'],
  },
];

// 180 Base Characters (15 per series x 12 series)
const BASE_CHARACTERS: readonly BaseCharacter[] = [
  // 1. OCEAN & REEF (15)
  { slug: 'axolotl', name: 'Coral Axolotl', series: 'ocean', shape: 'axolotl', motion: 'bob', p1: '#fb7185', p2: '#fda4af', p3: '#fef08a', note: 'Frilly neon reef smiler.' },
  { slug: 'narwhal', name: 'Frost Narwhal', series: 'ocean', shape: 'narwhal', motion: 'bob', p1: '#38bdf8', p2: '#bae6fd', p3: '#fde047', note: 'Unicorn of the arctic tide.' },
  { slug: 'reef-shark', name: 'Reef Shark', series: 'ocean', shape: 'shark', motion: 'glide', p1: '#64748b', p2: '#cbd5e1', p3: '#38bdf8', note: 'Friendly finned arcade cruiser.' },
  { slug: 'octo-dj', name: 'Octo DJ', series: 'ocean', shape: 'octo', motion: 'groove', p1: '#c084fc', p2: '#e9d5ff', p3: '#22d3ee', note: 'Eight arms on the synth deck.' },
  { slug: 'puffer', name: 'Puffer Pop', series: 'ocean', shape: 'slime', motion: 'bob', p1: '#facc15', p2: '#fef08a', p3: '#fb923c', note: 'Spiky golden reef balloon.' },
  { slug: 'sea-turtle', name: 'Turbo Turtle', series: 'ocean', shape: 'turtle', motion: 'bob', p1: '#10b981', p2: '#6ee7b7', p3: '#38bdf8', note: 'Cruises the kelp highway.' },
  { slug: 'jelly-glow', name: 'Glow Jelly', series: 'ocean', shape: 'jelly', motion: 'glide', p1: '#f472b6', p2: '#fbcfe8', p3: '#67e8f9', note: 'Bioluminescent deep drifter.' },
  { slug: 'orca-pup', name: 'Orca Pup', series: 'ocean', shape: 'shark', motion: 'bob', p1: '#1e293b', p2: '#f8fafc', p3: '#38bdf8', note: 'Tuxedo whale champion.' },
  { slug: 'penguin', name: 'Slide Penguin', series: 'ocean', shape: 'penguin', motion: 'hop', p1: '#334155', p2: '#f8fafc', p3: '#fb923c', note: 'Belly-slides at 60 FPS.' },
  { slug: 'sea-dragon', name: 'Leafy Dragon', series: 'ocean', shape: 'dragon', motion: 'glide', p1: '#14b8a6', p2: '#5eead4', p3: '#fde047', note: 'Rare tide-pool guardian.' },
  { slug: 'hermit-crab', name: 'Shell Crab', series: 'ocean', shape: 'turtle', motion: 'hop', p1: '#f97316', p2: '#fdba74', p3: '#38bdf8', note: 'Side-stepping loot collector.' },
  { slug: 'otter-wave', name: 'Wave Otter', series: 'ocean', shape: 'corgi', motion: 'bob', p1: '#b45309', p2: '#fcd34d', p3: '#38bdf8', note: 'Floats with a lucky shell.' },
  { slug: 'manta-ray', name: 'Neon Manta', series: 'ocean', shape: 'moth', motion: 'glide', p1: '#0284c7', p2: '#7dd3fc', p3: '#34d399', note: 'Glides like a stealth wing.' },
  { slug: 'starfish', name: 'Starfish Bud', series: 'ocean', shape: 'starlord', motion: 'bob', p1: '#fb7185', p2: '#fde047', p3: '#fff1f2', note: 'Five-pointed tide superstar.' },
  { slug: 'mantis-shrimp', name: 'Prism Shrimp', series: 'ocean', shape: 'axolotl', motion: 'hop', p1: '#06b6d4', p2: '#f472b6', p3: '#facc15', note: 'Packs a rainbow sonic punch.' },

  // 2. CATS & DOGS (15)
  { slug: 'corgi-knight', name: 'Corgi Knight', series: 'pets', shape: 'corgi', motion: 'hop', p1: '#f97316', p2: '#fff7ed', p3: '#fbbf24', note: 'Short legs, unstoppable loaf.' },
  { slug: 'shibe-inu', name: 'Shibe Inu', series: 'pets', shape: 'shiba', motion: 'hop', p1: '#fb923c', p2: '#fef3c7', p3: '#34d399', note: 'Much skill, very high score.' },
  { slug: 'chonk-tabby', name: 'Chonk Tabby', series: 'pets', shape: 'cat', motion: 'hop', p1: '#f59e0b', p2: '#fde68a', p3: '#fb7185', note: 'Naps on warm keyboards.' },
  { slug: 'husky-pup', name: 'Husky Pup', series: 'pets', shape: 'corgi', motion: 'hop', p1: '#64748b', p2: '#f1f5f9', p3: '#38bdf8', note: 'Howls whenever you beat a boss.' },
  { slug: 'midnight-cat', name: 'Midnight Cat', series: 'pets', shape: 'cat', motion: 'groove', p1: '#312e81', p2: '#818cf8', p3: '#facc15', note: 'Lucky black cat of the arcade.' },
  { slug: 'pug-boss', name: 'Pug Boss', series: 'pets', shape: 'pug', motion: 'hop', p1: '#d6a36c', p2: '#473628', p3: '#fb7185', note: 'Snorts with pure confidence.' },
  { slug: 'ragdoll', name: 'Ragdoll Kitty', series: 'pets', shape: 'cat', motion: 'bob', p1: '#e2e8f0', p2: '#94a3b8', p3: '#38bdf8', note: 'Flops softly onto high scores.' },
  { slug: 'sphynx-cat', name: 'Sphynx Cat', series: 'pets', shape: 'cat', motion: 'groove', p1: '#f4a5a5', p2: '#fbcfe8', p3: '#34d399', note: 'Wrinkly cosmic feline.' },
  { slug: 'golden-pup', name: 'Golden Pup', series: 'pets', shape: 'shiba', motion: 'hop', p1: '#eab308', p2: '#fef08a', p3: '#fb7185', note: 'Always brings back extra coins.' },
  { slug: 'calico-cat', name: 'Calico Cat', series: 'pets', shape: 'cat', motion: 'hop', p1: '#fb923c', p2: '#f8fafc', p3: '#334155', note: 'Three colors of pure luck.' },
  { slug: 'frenchie', name: 'Frenchie Bat', series: 'pets', shape: 'pug', motion: 'hop', p1: '#94a3b8', p2: '#e2e8f0', p3: '#f472b6', note: 'Radar ears hear every bonus.' },
  { slug: 'shiba-ninja', name: 'Shiba Ninja', series: 'pets', shape: 'shiba', motion: 'groove', p1: '#ef4444', p2: '#fef3c7', p3: '#22d3ee', note: 'Stealthy treat collector.' },
  { slug: 'tuxedo-cat', name: 'Tuxedo Cat', series: 'pets', shape: 'cat', motion: 'groove', p1: '#1e293b', p2: '#f8fafc', p3: '#34d399', note: 'Always dressed for VIP nights.' },
  { slug: 'sausage-dog', name: 'Wiener Dash', series: 'pets', shape: 'corgi', motion: 'hop', p1: '#b45309', p2: '#f59e0b', p3: '#fef08a', note: 'Extra-long combo extender.' },
  { slug: 'pom-cloud', name: 'Cloud Pom', series: 'pets', shape: 'pug', motion: 'bob', p1: '#fde68a', p2: '#fffbeb', p3: '#fb7185', note: '90% fluff, 10% pure speed.' },

  // 3. COSMIC ALIENS (15)
  { slug: 'saucer-pilot', name: 'Saucer Pilot', series: 'aliens', shape: 'saucer', motion: 'glide', p1: '#34d399', p2: '#a7f3d0', p3: '#38bdf8', note: 'Parks his UFO outside the arcade.' },
  { slug: 'tri-martian', name: 'Tri-Eye Bud', series: 'aliens', shape: 'alien', motion: 'bob', p1: '#84cc16', p2: '#d9f99d', p3: '#a855f7', note: 'Watches three lanes at once.' },
  { slug: 'star-slime', name: 'Star Slime', series: 'aliens', shape: 'slime', motion: 'hop', p1: '#22d3ee', p2: '#a5f3fc', p3: '#fde047', note: 'Bouncy stardust jelly cube.' },
  { slug: 'astro-frog', name: 'Astro Frog', series: 'aliens', shape: 'frog', motion: 'hop', p1: '#4ade80', p2: '#bbf7d0', p3: '#38bdf8', note: 'Leaps across moon craters.' },
  { slug: 'void-moth', name: 'Void Moth', series: 'aliens', shape: 'moth', motion: 'glide', p1: '#a855f7', p2: '#e9d5ff', p3: '#facc15', note: 'Drawn to glowing high scores.' },
  { slug: 'quasar-squid', name: 'Quasar Squid', series: 'aliens', shape: 'octo', motion: 'glide', p1: '#ec4899', p2: '#f9a8d4', p3: '#22d3ee', note: 'Swims through nebula clouds.' },
  { slug: 'nebula-jelly', name: 'Nebula Jelly', series: 'aliens', shape: 'jelly', motion: 'glide', p1: '#818cf8', p2: '#c7d2fe', p3: '#f472b6', note: 'Hums gentle synth chords.' },
  { slug: 'moon-blob', name: 'Moon Mochi', series: 'aliens', shape: 'slime', motion: 'bob', p1: '#e2e8f0', p2: '#f8fafc', p3: '#fbbf24', note: 'Zero-gravity squishy friend.' },
  { slug: 'orbit-orb', name: 'Orbit Cyclops', series: 'aliens', shape: 'alien', motion: 'glide', p1: '#f43f5e', p2: '#fda4af', p3: '#38bdf8', note: 'One big eye, zero missed shots.' },
  { slug: 'comet-pup', name: 'Comet Pup', series: 'aliens', shape: 'corgi', motion: 'glide', p1: '#38bdf8', p2: '#e0f2fe', p3: '#facc15', note: 'Leaves a glittering tail.' },
  { slug: 'gravity-cat', name: 'Gravity Cat', series: 'aliens', shape: 'cat', motion: 'glide', p1: '#c084fc', p2: '#f3e8ff', p3: '#34d399', note: 'Floats upside down for fun.' },
  { slug: 'saturn-imp', name: 'Saturn Imp', series: 'aliens', shape: 'saucer', motion: 'bob', p1: '#f59e0b', p2: '#fde68a', p3: '#818cf8', note: 'Spins planetary rings like hoops.' },
  { slug: 'nova-drake', name: 'Nova Drake', series: 'aliens', shape: 'dragon', motion: 'glide', p1: '#fb7185', p2: '#fdba74', p3: '#38bdf8', note: 'Hatched from a shooting star.' },
  { slug: 'solar-bug', name: 'Solar Beetle', series: 'aliens', shape: 'moth', motion: 'bob', p1: '#facc15', p2: '#fef08a', p3: '#fb923c', note: 'Charged by pure sunlight.' },
  { slug: 'prism-gremlin', name: 'Star Gremlin', series: 'aliens', shape: 'alien', motion: 'hop', p1: '#14b8a6', p2: '#99f6e4', p3: '#f472b6', note: 'Collects shiny space bolts.' },

  // 4. TOON CHAOS (15)
  { slug: 'loony-hare', name: 'Loony Hare', series: 'toons', shape: 'hare', motion: 'hop', p1: '#94a3b8', p2: '#f8fafc', p3: '#fb923c', note: 'Cheeky slapstick trickster.' },
  { slug: 'anvil-duck', name: 'Anvil Duck', series: 'toons', shape: 'duck', motion: 'hop', p1: '#1e293b', p2: '#facc15', p3: '#fb923c', note: 'Dodges falling cartoon anvils.' },
  { slug: 'road-dasher', name: 'Road Dasher', series: 'toons', shape: 'duck', motion: 'groove', p1: '#38bdf8', p2: '#818cf8', p3: '#facc15', note: 'Beep-beep turbo desert sprinter.' },
  { slug: 'coyote-acme', name: 'Rocket Coyote', series: 'toons', shape: 'coyote', motion: 'hop', p1: '#b45309', p2: '#fde68a', p3: '#ef4444', note: 'Always strapping on giant rockets.' },
  { slug: 'rubber-cat', name: 'Rubber Cat', series: 'toons', shape: 'cat', motion: 'groove', p1: '#334155', p2: '#f8fafc', p3: '#f43f5e', note: 'Vintage 1930s bouncy hose pal.' },
  { slug: 'stutter-pig', name: 'Bowtie Pig', series: 'toons', shape: 'pug', motion: 'hop', p1: '#f9a8d4', p2: '#fbcfe8', p3: '#ef4444', note: 'That is all, folks!' },
  { slug: 'pie-clown', name: 'Cream Pie Pal', series: 'toons', shape: 'bear', motion: 'hop', p1: '#facc15', p2: '#f43f5e', p3: '#38bdf8', note: 'Master of slapstick comebacks.' },
  { slug: 'boing-roo', name: 'Boing Roo', series: 'toons', shape: 'hare', motion: 'hop', p1: '#d97706', p2: '#fef3c7', p3: '#ef4444', note: 'Boxing gloves and springy jumps.' },
  { slug: 'whistle-bird', name: 'Whistle Bird', series: 'toons', shape: 'duck', motion: 'bob', p1: '#fde047', p2: '#fef9c3', p3: '#fb923c', note: 'Too fast for sneaky cats.' },
  { slug: 'tuba-bear', name: 'Tuba Bear', series: 'toons', shape: 'bear', motion: 'groove', p1: '#92400e', p2: '#fcd34d', p3: '#34d399', note: 'Plays comical brass fanfare.' },
  { slug: 'spring-mouse', name: 'Spring Mouse', series: 'toons', shape: 'hare', motion: 'hop', p1: '#64748b', p2: '#f8fafc', p3: '#facc15', note: 'Outsmarts giant traps daily.' },
  { slug: 'dizzy-owl', name: 'Dizzy Owl', series: 'toons', shape: 'duck', motion: 'bob', p1: '#a855f7', p2: '#e9d5ff', p3: '#fde047', note: 'Spinning stars around his cap.' },
  { slug: 'zany-fox', name: 'Zany Fox', series: 'toons', shape: 'coyote', motion: 'groove', p1: '#f97316', p2: '#fff7ed', p3: '#38bdf8', note: 'Pops out of magician hats.' },
  { slug: 'banana-chimp', name: 'Banana Chimp', series: 'toons', shape: 'bear', motion: 'hop', p1: '#a16207', p2: '#fef08a', p3: '#facc15', note: 'Drops peels behind rivals.' },
  { slug: 'hound-det', name: 'Sleuth Hound', series: 'toons', shape: 'coyote', motion: 'hop', p1: '#ca8a04', p2: '#fef3c7', p3: '#34d399', note: 'Sniffs out secret warp zones.' },

  // 5. ARCADE LEGENDS (15 — Original Names, Retro Homage!)
  { slug: 'mustache-hero', name: 'Red Cap Jumper', series: 'legends', shape: 'jumper', motion: 'hop', p1: '#ef4444', p2: '#3b82f6', p3: '#facc15', note: 'Breaks brick blocks for coins.' },
  { slug: 'turbo-hog', name: 'Turbo Quill', series: 'legends', shape: 'speedster', motion: 'groove', p1: '#2563eb', p2: '#93c5fd', p3: '#ef4444', note: 'Collects golden speed rings.' },
  { slug: 'pocket-volt', name: 'Volt Mouse', series: 'legends', shape: 'spark', motion: 'hop', p1: '#facc15', p2: '#fef08a', p3: '#ef4444', note: 'Tiny electric pocket buddy.' },
  { slug: 'block-crafter', name: 'Voxel Crafter', series: 'legends', shape: 'block', motion: 'hop', p1: '#22d3ee', p2: '#10b981', p3: '#fbbf24', note: 'Mines diamond blocks all night.' },
  { slug: 'dot-chomper', name: 'Dot Chomper', series: 'legends', shape: 'slime', motion: 'groove', p1: '#facc15', p2: '#fde047', p3: '#f43f5e', note: 'Clears neon mazes nonstop.' },
  { slug: 'pixel-ghost', name: 'Maze Phantom', series: 'legends', shape: 'ghost', motion: 'glide', p1: '#f43f5e', p2: '#fda4af', p3: '#38bdf8', note: 'Chases high scores through corridors.' },
  { slug: 'time-knight', name: 'Emerald Blade', series: 'legends', shape: 'knight', motion: 'hop', p1: '#10b981', p2: '#6ee7b7', p3: '#facc15', note: 'Hero of timeless dungeon quests.' },
  { slug: 'star-puff', name: 'Pink Star Puff', series: 'legends', shape: 'slime', motion: 'bob', p1: '#f472b6', p2: '#fbcfe8', p3: '#facc15', note: 'Floats on a warp star.' },
  { slug: 'barrel-kong', name: 'Barrel Champ', series: 'legends', shape: 'bear', motion: 'hop', p1: '#92400e', p2: '#fcd34d', p3: '#ef4444', note: 'Guards the golden banana hoard.' },
  { slug: 'kart-drift', name: 'Drift Racer', series: 'legends', shape: 'jumper', motion: 'groove', p1: '#10b981', p2: '#facc15', p3: '#ef4444', note: 'Sparks blue boost on every turn.' },
  { slug: 'space-invader', name: 'Pixel Invader', series: 'legends', shape: 'alien', motion: 'groove', p1: '#4ade80', p2: '#bbf7d0', p3: '#f472b6', note: 'Classic 1978 cabinet icon.' },
  { slug: 'coin-shroom', name: 'One-Up Cap', series: 'legends', shape: 'boba', motion: 'hop', p1: '#ef4444', p2: '#f8fafc', p3: '#34d399', note: 'Grants instant extra lives.' },
  { slug: 'cyber-buster', name: 'Mega Blaster', series: 'legends', shape: 'knight', motion: 'groove', p1: '#0284c7', p2: '#7dd3fc', p3: '#facc15', note: 'Charges plasma shots on jump.' },
  { slug: 'whip-hunter', name: 'Crypt Hunter', series: 'legends', shape: 'knight', motion: 'hop', p1: '#6366f1', p2: '#c7d2fe', p3: '#fbbf24', note: 'Clears candlelit castle towers.' },
  { slug: 'tetris-wiz', name: 'Line Dropper', series: 'legends', shape: 'block', motion: 'groove', p1: '#a855f7', p2: '#38bdf8', p3: '#34d399', note: 'Stacks four-line clears cleanly.' },

  // 6. POP ARCHETYPES (15)
  { slug: 'shred-star', name: 'Guitar Shredder', series: 'pop', shape: 'rocker', motion: 'groove', p1: '#f43f5e', p2: '#fda4af', p3: '#facc15', note: 'Drops stadium-shaking solos.' },
  { slug: 'neon-dj', name: 'Neon DJ', series: 'pop', shape: 'dj', motion: 'groove', p1: '#22d3ee', p2: '#a855f7', p3: '#34d399', note: 'Spins synthwave drops till dawn.' },
  { slug: 'skater-kid', name: 'Kickflip Kid', series: 'pop', shape: 'jumper', motion: 'hop', p1: '#3b82f6', p2: '#fde047', p3: '#fb7185', note: 'Lands tre-flips over stairs.' },
  { slug: 'master-chef', name: 'Flame Chef', series: 'pop', shape: 'chef', motion: 'hop', p1: '#f8fafc', p2: '#fb923c', p3: '#ef4444', note: 'Cooks 5-star arcade combos.' },
  { slug: 'astro-ace', name: 'Astro Ace', series: 'pop', shape: 'astro', motion: 'glide', p1: '#e2e8f0', p2: '#38bdf8', p3: '#facc15', note: 'Moonwalks across every stage.' },
  { slug: 'pop-diva', name: 'Starlight Diva', series: 'pop', shape: 'rocker', motion: 'groove', p1: '#ec4899', p2: '#f9a8d4', p3: '#fde047', note: 'Sells out pixel arenas.' },
  { slug: 'bboy-spin', name: 'Street B-Boy', series: 'pop', shape: 'dj', motion: 'groove', p1: '#f59e0b', p2: '#fb923c', p3: '#22d3ee', note: 'Headspins on the boombox.' },
  { slug: 'pro-gamer', name: 'Pro Speedrunner', series: 'pop', shape: 'dj', motion: 'groove', p1: '#10b981', p2: '#6ee7b7', p3: '#a855f7', note: 'Frame-perfect world records.' },
  { slug: 'barista', name: 'Latte Artist', series: 'pop', shape: 'chef', motion: 'bob', p1: '#b45309', p2: '#fef3c7', p3: '#34d399', note: 'Pours pixel hearts in foam.' },
  { slug: 'sushi-master', name: 'Sushi Sensei', series: 'pop', shape: 'chef', motion: 'groove', p1: '#ef4444', p2: '#f8fafc', p3: '#10b981', note: 'Lightning-fast sashimi slices.' },
  { slug: 'graffiti-pro', name: 'Spray Artist', series: 'pop', shape: 'rocker', motion: 'hop', p1: '#a855f7', p2: '#22d3ee', p3: '#facc15', note: 'Paints glowing murals.' },
  { slug: 'vinyl-king', name: 'Vinyl Collector', series: 'pop', shape: 'dj', motion: 'groove', p1: '#6366f1', p2: '#e2e8f0', p3: '#fb7185', note: 'Crates full of rare soundtracks.' },
  { slug: 'sneaker-vip', name: 'Hype Sneaker', series: 'pop', shape: 'jumper', motion: 'hop', p1: '#f43f5e', p2: '#f8fafc', p3: '#22d3ee', note: 'Fresh drops every Friday.' },
  { slug: 'film-buff', name: 'Indie Director', series: 'pop', shape: 'astro', motion: 'bob', p1: '#475569', p2: '#facc15', p3: '#f43f5e', note: 'Lights, camera, arcade action.' },
  { slug: 'synth-wiz', name: 'Synth Producer', series: 'pop', shape: 'dj', motion: 'groove', p1: '#06b6d4', p2: '#f472b6', p3: '#fde047', note: 'Patches chiptune anthems.' },

  // 7. CYBER BOTS (15)
  { slug: 'crt-buddy', name: 'CRT Buddy', series: 'bots', shape: 'crt', motion: 'groove', p1: '#38bdf8', p2: '#0f172a', p3: '#34d399', note: 'Happy glowing retro monitor.' },
  { slug: 'mecha-cat', name: 'Mecha Cat', series: 'bots', shape: 'mechcat', motion: 'hop', p1: '#22d3ee', p2: '#64748b', p3: '#f472b6', note: 'Chrome whiskers & laser eyes.' },
  { slug: 'neon-drone', name: 'Synth Drone', series: 'bots', shape: 'drone', motion: 'glide', p1: '#a855f7', p2: '#cbd5e1', p3: '#34d399', note: 'Hovers with emerald rotors.' },
  { slug: 'arcade-cab', name: 'Mini Cabinet', series: 'bots', shape: 'crt', motion: 'hop', p1: '#10b981', p2: '#1e293b', p3: '#facc15', note: 'Pocket coin-op legend.' },
  { slug: 'robo-shiba', name: 'Robo Shiba', series: 'bots', shape: 'mechcat', motion: 'hop', p1: '#fb923c', p2: '#94a3b8', p3: '#22d3ee', note: 'Upgraded bark firmware v4.0.' },
  { slug: 'cassette-bot', name: 'Tape Deck Bot', series: 'bots', shape: 'crt', motion: 'groove', p1: '#f472b6', p2: '#1e293b', p3: '#fde047', note: 'Rewinds mixtapes on beat.' },
  { slug: 'laser-core', name: 'Laser Core', series: 'bots', shape: 'drone', motion: 'glide', p1: '#f43f5e', p2: '#334155', p3: '#38bdf8', note: 'Orbital defense companion.' },
  { slug: 'floppy-pal', name: 'Floppy Friend', series: 'bots', shape: 'block', motion: 'hop', p1: '#3b82f6', p2: '#e2e8f0', p3: '#34d399', note: 'Saves 1.44MB of pure joy.' },
  { slug: 'hover-vac', name: 'Turbo Roomba', series: 'bots', shape: 'saucer', motion: 'glide', p1: '#64748b', p2: '#34d399', p3: '#facc15', note: 'Sweeps up stray pixels.' },
  { slug: 'beatbox-bot', name: 'Beatbox Mech', series: 'bots', shape: 'crt', motion: 'groove', p1: '#8b5cf6', p2: '#1e293b', p3: '#22d3ee', note: 'Subwoofer chest bass.' },
  { slug: 'holo-rover', name: 'Mars Rover', series: 'bots', shape: 'drone', motion: 'hop', p1: '#f59e0b', p2: '#cbd5e1', p3: '#38bdf8', note: 'Explores red crater valleys.' },
  { slug: 'circuit-owl', name: 'Circuit Owl', series: 'bots', shape: 'mechcat', motion: 'bob', p1: '#14b8a6', p2: '#1e293b', p3: '#fde047', note: 'Night-vision logic processor.' },
  { slug: 'glitch-cube', name: 'Glitch Cube', series: 'bots', shape: 'block', motion: 'glide', p1: '#ec4899', p2: '#22d3ee', p3: '#facc15', note: 'Friendly bonus-stage anomaly.' },
  { slug: 'neon-tank', name: 'Micro Tank', series: 'bots', shape: 'drone', motion: 'hop', p1: '#4ade80', p2: '#334155', p3: '#facc15', note: 'Fires harmless confetti blasts.' },
  { slug: 'pixel-turret', name: 'Friendly Turret', series: 'bots', shape: 'drone', motion: 'bob', p1: '#e2e8f0', p2: '#475569', p3: '#ef4444', note: 'Are you still there? Hi!' },

  // 8. MYTHIC BEASTS (15)
  { slug: 'emerald-dragon', name: 'Emerald Dragon', series: 'mythic', shape: 'dragon', motion: 'glide', p1: '#10b981', p2: '#6ee7b7', p3: '#facc15', note: 'Guardian of the Vibe Vault.' },
  { slug: 'cosmic-phoenix', name: 'Cosmic Phoenix', series: 'mythic', shape: 'phoenix', motion: 'glide', p1: '#f97316', p2: '#fde047', p3: '#ec4899', note: 'Rises in neon stardust flames.' },
  { slug: 'frost-kitsune', name: 'Frost Kitsune', series: 'mythic', shape: 'kitsune', motion: 'hop', p1: '#38bdf8', p2: '#f8fafc', p3: '#a855f7', note: 'Nine-tailed aurora fox.' },
  { slug: 'ember-fox', name: 'Ember Kitsune', series: 'mythic', shape: 'kitsune', motion: 'hop', p1: '#f43f5e', p2: '#fdba74', p3: '#fde047', note: 'Dashes with fiery sparkles.' },
  { slug: 'crystal-golem', name: 'Crystal Golem', series: 'mythic', shape: 'golem', motion: 'hop', p1: '#818cf8', p2: '#c7d2fe', p3: '#22d3ee', note: 'Gentle giant of prism stone.' },
  { slug: 'moon-owl', name: 'Synth Griffin', series: 'mythic', shape: 'phoenix', motion: 'glide', p1: '#a855f7', p2: '#fde68a', p3: '#38bdf8', note: 'Soars above twilight castles.' },
  { slug: 'thunder-wyvern', name: 'Storm Wyvern', series: 'mythic', shape: 'dragon', motion: 'glide', p1: '#06b6d4', p2: '#fde047', p3: '#6366f1', note: 'Crackles with arcade lightning.' },
  { slug: 'star-pegasus', name: 'Star Pegasus', series: 'mythic', shape: 'kitsune', motion: 'glide', p1: '#f8fafc', p2: '#bae6fd', p3: '#facc15', note: 'Gallops across rainbow bridges.' },
  { slug: 'shadow-hydra', name: 'Neon Hydra', series: 'mythic', shape: 'dragon', motion: 'bob', p1: '#6366f1', p2: '#34d399', p3: '#f472b6', note: 'Three times the friendly grin.' },
  { slug: 'sun-kraken', name: 'Sun Kraken', series: 'mythic', shape: 'octo', motion: 'bob', p1: '#f59e0b', p2: '#fef08a', p3: '#ef4444', note: 'Rules the golden horizon sea.' },
  { slug: 'astral-kirin', name: 'Astral Kirin', series: 'mythic', shape: 'kitsune', motion: 'glide', p1: '#34d399', p2: '#e0f2fe', p3: '#fbbf24', note: 'Brings mythic drop fortune.' },
  { slug: 'void-sphinx', name: 'Star Sphinx', series: 'mythic', shape: 'cat', motion: 'bob', p1: '#eab308', p2: '#312e81', p3: '#22d3ee', note: 'Keeper of daily puzzle riddles.' },
  { slug: 'coral-levi', name: 'Coral Leviathan', series: 'mythic', shape: 'dragon', motion: 'bob', p1: '#0ea5e9', p2: '#fb7185', p3: '#6ee7b7', note: 'Ancient protector of reef worlds.' },
  { slug: 'cloud-yeti', name: 'Cloud Yeti', series: 'mythic', shape: 'golem', motion: 'hop', p1: '#e2e8f0', p2: '#bae6fd', p3: '#38bdf8', note: 'Gives the warmest frosty hugs.' },
  { slug: 'rune-gargoyle', name: 'Rune Gargoyle', series: 'mythic', shape: 'golem', motion: 'bob', p1: '#64748b', p2: '#a78bfa', p3: '#34d399', note: 'Wakes up every Friday drop.' },

  // 9. SNACK SQUAD (15)
  { slug: 'boba-bear', name: 'Boba Bear', series: 'snacks', shape: 'boba', motion: 'hop', p1: '#d97706', p2: '#fef3c7', p3: '#1e293b', note: 'Extra tapioca pearls included.' },
  { slug: 'ramen-fox', name: 'Ramen Fox', series: 'snacks', shape: 'ramen', motion: 'bob', p1: '#ef4444', p2: '#fde047', p3: '#f8fafc', note: 'Cozy midnight noodle bowl.' },
  { slug: 'taco-cat', name: 'Taco Cat', series: 'snacks', shape: 'taco', motion: 'hop', p1: '#facc15', p2: '#4ade80', p3: '#ef4444', note: 'Spelled backwards it is Taco Cat.' },
  { slug: 'donut-duck', name: 'Glazed Donut', series: 'snacks', shape: 'donut', motion: 'groove', p1: '#f472b6', p2: '#fde68a', p3: '#38bdf8', note: 'Rainbow sprinkles on every spin.' },
  { slug: 'sushi-roll', name: 'Salmon Nigiri', series: 'snacks', shape: 'taco', motion: 'hop', p1: '#fb7185', p2: '#f8fafc', p3: '#1e293b', note: 'Freshly rolled pixel perfection.' },
  { slug: 'matcha-frog', name: 'Matcha Latte', series: 'snacks', shape: 'boba', motion: 'bob', p1: '#4ade80', p2: '#dcfce7', p3: '#f472b6', note: 'Whisked to calm focus.' },
  { slug: 'pizza-pal', name: 'Pepperoni Pal', series: 'snacks', shape: 'taco', motion: 'groove', p1: '#f59e0b', p2: '#fde047', p3: '#ef4444', note: 'Cheesy slice of arcade night.' },
  { slug: 'dumpling', name: 'Bao Bunny', series: 'snacks', shape: 'slime', motion: 'hop', p1: '#fef3c7', p2: '#fffbeb', p3: '#fb7185', note: 'Steamed warm and ultra squishy.' },
  { slug: 'waffle-bot', name: 'Syrup Waffle', series: 'snacks', shape: 'block', motion: 'hop', p1: '#d97706', p2: '#fde68a', p3: '#facc15', note: 'Crispy golden breakfast buff.' },
  { slug: 'onigiri', name: 'Onigiri Ghost', series: 'snacks', shape: 'ghost', motion: 'bob', p1: '#f8fafc', p2: '#1e293b', p3: '#34d399', note: 'Sweet little rice-ball spirit.' },
  { slug: 'cone-chill', name: 'Swirl Cone', series: 'snacks', shape: 'boba', motion: 'bob', p1: '#f9a8d4', p2: '#38bdf8', p3: '#fde68a', note: 'Double-scoop neon sundae.' },
  { slug: 'burger-boss', name: 'Burger Boss', series: 'snacks', shape: 'ramen', motion: 'hop', p1: '#f59e0b', p2: '#4ade80', p3: '#ef4444', note: 'Stacked high with secret sauce.' },
  { slug: 'croissant', name: 'Flaky Croissant', series: 'snacks', shape: 'taco', motion: 'bob', p1: '#ea580c', p2: '#fed7aa', p3: '#fde047', note: 'Buttery golden bakery star.' },
  { slug: 'soda-fizz', name: 'Arcade Fizz', series: 'snacks', shape: 'boba', motion: 'groove', p1: '#22d3ee', p2: '#a5f3fc', p3: '#f43f5e', note: 'Sparkling berry power-up.' },
  { slug: 'chili-pep', name: 'Spicy Chili', series: 'snacks', shape: 'ramen', motion: 'hop', p1: '#ef4444', p2: '#4ade80', p3: '#facc15', note: 'Turns up the streak heat.' },

  // 10. DINO & KAIJU (15)
  { slug: 'tiny-rex', name: 'Tiny T-Rex', series: 'dinos', shape: 'trex', motion: 'hop', p1: '#22c55e', p2: '#bbf7d0', p3: '#facc15', note: 'Tiny arms, huge arcade heart.' },
  { slug: 'stego-spike', name: 'Stego Spikes', series: 'dinos', shape: 'stego', motion: 'hop', p1: '#14b8a6', p2: '#facc15', p3: '#5eead4', note: 'Glowing dorsal neon plates.' },
  { slug: 'baby-kaiju', name: 'Baby Kaiju', series: 'dinos', shape: 'kaiju', motion: 'hop', p1: '#3b82f6', p2: '#22d3ee', p3: '#f472b6', note: 'Breaths tiny neon plasma beams.' },
  { slug: 'trike-tank', name: 'Trike Charger', series: 'dinos', shape: 'stego', motion: 'hop', p1: '#f97316', p2: '#fed7aa', p3: '#fef08a', note: 'Three-horned shield buddy.' },
  { slug: 'ptero-ace', name: 'Sky Ptero', series: 'dinos', shape: 'phoenix', motion: 'glide', p1: '#a855f7', p2: '#e9d5ff', p3: '#facc15', note: 'Swoops over volcanic cliffs.' },
  { slug: 'bronto-cloud', name: 'Bronto Cloud', series: 'dinos', shape: 'trex', motion: 'bob', p1: '#38bdf8', p2: '#e0f2fe', p3: '#34d399', note: 'Tallest snack nibbler around.' },
  { slug: 'spino-fin', name: 'Spino Sail', series: 'dinos', shape: 'stego', motion: 'hop', p1: '#ec4899', p2: '#f9a8d4', p3: '#22d3ee', note: 'Flashy sailfin river hunter.' },
  { slug: 'anky-club', name: 'Anky Bumper', series: 'dinos', shape: 'turtle', motion: 'hop', p1: '#84cc16', p2: '#d9f99d', p3: '#f59e0b', note: 'Pinball tail knocks down records.' },
  { slug: 'raptor-dash', name: 'Raptor Dash', series: 'dinos', shape: 'trex', motion: 'groove', p1: '#ef4444', p2: '#fdba74', p3: '#fde047', note: 'Clever girl of speedruns.' },
  { slug: 'magma-zilla', name: 'Magma Kaiju', series: 'dinos', shape: 'kaiju', motion: 'hop', p1: '#ea580c', p2: '#fde047', p3: '#ef4444', note: 'Stomps to retro synth drums.' },
  { slug: 'mecha-rex', name: 'Mecha Rex', series: 'dinos', shape: 'kaiju', motion: 'groove', p1: '#64748b', p2: '#22d3ee', p3: '#34d399', note: 'Titanium jaws, friendly purr.' },
  { slug: 'moss-mammoth', name: 'Moss Mammoth', series: 'dinos', shape: 'golem', motion: 'bob', p1: '#92400e', p2: '#4ade80', p3: '#fef3c7', note: 'Fluffy ice-age gentle giant.' },
  { slug: 'saber-cub', name: 'Saber Cub', series: 'dinos', shape: 'cat', motion: 'hop', p1: '#f59e0b', p2: '#fef3c7', p3: '#f8fafc', note: 'Adorable prehistoric pouncer.' },
  { slug: 'amber-velo', name: 'Amber Dino', series: 'dinos', shape: 'trex', motion: 'hop', p1: '#fbbf24', p2: '#fef08a', p3: '#ea580c', note: 'Preserved in golden glow.' },
  { slug: 'meteor-drake', name: 'Meteor Drake', series: 'dinos', shape: 'kaiju', motion: 'glide', p1: '#8b5cf6', p2: '#f43f5e', p3: '#fde047', note: 'Surfing shooting stars.' },

  // 11. POCKET GUILD (15)
  { slug: 'paladin-pup', name: 'Paladin Pup', series: 'fantasy', shape: 'knight', motion: 'hop', p1: '#fbbf24', p2: '#e2e8f0', p3: '#38bdf8', note: 'Sworn protector of party HP.' },
  { slug: 'potion-slime', name: 'Potion Slime', series: 'fantasy', shape: 'boba', motion: 'bob', p1: '#ec4899', p2: '#fbcfe8', p3: '#34d399', note: 'Restores +100 cozy vibes.' },
  { slug: 'archmage-owl', name: 'Archmage Owl', series: 'fantasy', shape: 'mage', motion: 'bob', p1: '#6366f1', p2: '#c7d2fe', p3: '#facc15', note: 'Casts glitter starlight spells.' },
  { slug: 'mimic-chest', name: 'Lucky Mimic', series: 'fantasy', shape: 'mimic', motion: 'hop', p1: '#b45309', p2: '#facc15', p3: '#f43f5e', note: 'Only bites bad luck!' },
  { slug: 'fairy-wisp', name: 'Lantern Fairy', series: 'fantasy', shape: 'fairy', motion: 'glide', p1: '#34d399', p2: '#a7f3d0', p3: '#fde047', note: 'Lights the way to rare drops.' },
  { slug: 'bard-frog', name: 'Bard Frog', series: 'fantasy', shape: 'frog', motion: 'groove', p1: '#22c55e', p2: '#facc15', p3: '#f472b6', note: 'Buffs the squad with lute jams.' },
  { slug: 'rogue-coon', name: 'Rogue Bandit', series: 'fantasy', shape: 'kitsune', motion: 'hop', p1: '#475569', p2: '#cbd5e1', p3: '#34d399', note: 'Nat-20 stealth every roll.' },
  { slug: 'necro-cat', name: 'Spell Cat', series: 'fantasy', shape: 'mage', motion: 'glide', p1: '#7c3aed', p2: '#ddd6fe', p3: '#34d399', note: 'Summons floating yarn orbs.' },
  { slug: 'goblin-tink', name: 'Goblin Tinker', series: 'fantasy', shape: 'alien', motion: 'hop', p1: '#84cc16', p2: '#fde047', p3: '#fb923c', note: 'Builds turbo arcade gadgets.' },
  { slug: 'ranger-fox', name: 'Ranger Fox', series: 'fantasy', shape: 'kitsune', motion: 'hop', p1: '#10b981', p2: '#fb923c', p3: '#fef08a', note: 'Never misses a bullseye.' },
  { slug: 'dwarf-smith', name: 'Forge Smith', series: 'fantasy', shape: 'golem', motion: 'hop', p1: '#f97316', p2: '#94a3b8', p3: '#fde047', note: 'Hammers legendary gold frames.' },
  { slug: 'alch-duck', name: 'Alchemist Duck', series: 'fantasy', shape: 'mage', motion: 'bob', p1: '#38bdf8', p2: '#fde047', p3: '#ec4899', note: 'Brews sparkling rainbow fizz.' },
  { slug: 'beetle-tank', name: 'Knight Beetle', series: 'fantasy', shape: 'knight', motion: 'hop', p1: '#0ea5e9', p2: '#bae6fd', p3: '#fbbf24', note: 'Polished royal carapace.' },
  { slug: 'druid-deer', name: 'Druid Fawn', series: 'fantasy', shape: 'fairy', motion: 'bob', p1: '#4ade80', p2: '#fde68a', p3: '#f472b6', note: 'Blooms glowing flowers on step.' },
  { slug: 'cloud-monk', name: 'Cloud Monk', series: 'fantasy', shape: 'fairy', motion: 'glide', p1: '#f8fafc', p2: '#38bdf8', p3: '#facc15', note: 'Meditates mid-air calmly.' },

  // 12. WEEKLY CLUB DROPS (15 — Rotating Showcase & Club Wave Series!)
  { slug: 'genesis-star', name: 'Genesis Star', series: 'club', shape: 'starlord', motion: 'glide', p1: '#34d399', p2: '#38bdf8', p3: '#fde047', note: 'Drop #01 flagship mascot.' },
  { slug: 'prism-king', name: 'Prism Monarch', series: 'club', shape: 'starlord', motion: 'bob', p1: '#f43f5e', p2: '#a855f7', p3: '#fde047', note: 'Crown jewel of Sprite Club.' },
  { slug: 'vibe-joker', name: 'Ace Jester', series: 'club', shape: 'mage', motion: 'groove', p1: '#ec4899', p2: '#22d3ee', p3: '#facc15', note: 'Vibe Jokers official mascot.' },
  { slug: 'neon-reaper', name: 'Orbital Ace', series: 'club', shape: 'astro', motion: 'glide', p1: '#10b981', p2: '#22d3ee', p3: '#f8fafc', note: 'Neon Survivors champion.' },
  { slug: 'orb-merger', name: 'Prism Orb', series: 'club', shape: 'slime', motion: 'hop', p1: '#a855f7', p2: '#f472b6', p3: '#38bdf8', note: 'Neon Drop Merge VIP orb.' },
  { slug: 'friday-cat', name: 'Friday VIP Cat', series: 'club', shape: 'cat', motion: 'groove', p1: '#fbbf24', p2: '#fef3c7', p3: '#ec4899', note: 'Celebrates every weekly drop.' },
  { slug: 'crown-axolotl', name: 'Royal Axolotl', series: 'club', shape: 'axolotl', motion: 'bob', p1: '#22d3ee', p2: '#f472b6', p3: '#fde047', note: 'Wave #02 Reef Showcase icon.' },
  { slug: 'golden-kaiju', name: 'Gold Kaiju', series: 'club', shape: 'kaiju', motion: 'hop', p1: '#f59e0b', p2: '#fde047', p3: '#34d399', note: 'Wave #02 Kaiju Surge boss.' },
  { slug: 'cyber-ramen', name: 'Cyber Ramen', series: 'club', shape: 'ramen', motion: 'groove', p1: '#38bdf8', p2: '#f472b6', p3: '#fde047', note: 'Wave #03 Snack Mashup star.' },
  { slug: 'arcade-dragon', name: 'Arcade Wyrm', series: 'club', shape: 'dragon', motion: 'glide', p1: '#34d399', p2: '#a855f7', p3: '#fde047', note: 'Wave #03 Retro Remix guardian.' },
  { slug: 'guild-phoenix', name: 'Guild Phoenix', series: 'club', shape: 'phoenix', motion: 'glide', p1: '#818cf8', p2: '#fbbf24', p3: '#34d399', note: 'Wave #04 Pocket Guild crest.' },
  { slug: 'diamond-corgi', name: 'VIP Corgi', series: 'club', shape: 'corgi', motion: 'hop', p1: '#38bdf8', p2: '#f8fafc', p3: '#fbbf24', note: 'Official Sprite Club mascot.' },
  { slug: 'synth-ufo', name: 'Disco Saucer', series: 'club', shape: 'saucer', motion: 'groove', p1: '#ec4899', p2: '#34d399', p3: '#fde047', note: 'Starts Habitat dance parties.' },
  { slug: 'holo-mimic', name: 'Vault Chest', series: 'club', shape: 'mimic', motion: 'hop', p1: '#a855f7', p2: '#fde047', p3: '#22d3ee', note: 'Overflows with Vibe Tokens.' },
  { slug: 'infinity-bot', name: 'Vibe Sentinel', series: 'club', shape: 'crt', motion: 'bob', p1: '#34d399', p2: '#0f172a', p3: '#fbbf24', note: 'Founding Sprite Club emblem.' },
];

const INK = '#090d16';

function renderEyes(x1: number, x2: number, y: number, eyeColor = '#090d16', r = 2.9): string {
  return `<g class="sprite-eye-blink">
    <circle cx="${x1}" cy="${y}" r="${r}" fill="${eyeColor}"/>
    <circle cx="${x2}" cy="${y}" r="${r}" fill="${eyeColor}"/>
    <circle cx="${x1 - 0.9}" cy="${y - 0.9}" r="1.05" fill="#fff"/>
    <circle cx="${x2 - 0.9}" cy="${y - 0.9}" r="1.05" fill="#fff"/>
    <circle cx="${x1 + 0.9}" cy="${y + 0.9}" r="0.55" fill="#fff" opacity="0.75"/>
    <circle cx="${x2 + 0.9}" cy="${y + 0.9}" r="0.55" fill="#fff" opacity="0.75"/>
  </g>`;
}

function renderBlush(x1: number, x2: number, y: number, color = '#fb7185'): string {
  return `<ellipse cx="${x1}" cy="${y}" rx="2.7" ry="1.4" fill="${color}" opacity="0.48"/><ellipse cx="${x2}" cy="${y}" rx="2.7" ry="1.4" fill="${color}" opacity="0.48"/>`;
}

function renderAura(rarity: SpriteRarity, c1: string, c2: string, c3: string): string {
  if (rarity === 'common') {
    return `<ellipse cx="32" cy="57.5" rx="14" ry="3.2" fill="#000" opacity="0.35"/>`;
  }
  if (rarity === 'rare') {
    return `<circle cx="32" cy="34" r="24" fill="${c1}" opacity="0.14" class="sprite-aura"/><ellipse cx="32" cy="57.5" rx="15" ry="3.4" fill="#000" opacity="0.38"/>`;
  }
  if (rarity === 'epic') {
    return `<circle cx="32" cy="34" r="25" fill="${c2}" opacity="0.18" class="sprite-aura"/><circle cx="32" cy="34" r="26" fill="none" stroke="${c1}" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.55"/><ellipse cx="32" cy="57.5" rx="16" ry="3.5" fill="#000" opacity="0.4"/>`;
  }
  if (rarity === 'legendary') {
    return `<circle cx="32" cy="34" r="26" fill="${c2}" opacity="0.22" class="sprite-aura"/><circle cx="32" cy="34" r="27.5" fill="none" stroke="#fde047" stroke-width="1.4" stroke-dasharray="3 4" opacity="0.75"/><path d="M10 17l1.8-3.8 1.8 3.8 3.8 1.8-3.8 1.8-1.8 3.8-1.8-3.8-3.8-1.8z" fill="#fde047" class="sprite-spark"/><ellipse cx="32" cy="57.5" rx="16.5" ry="3.6" fill="#000" opacity="0.42"/>`;
  }
  // Mythic / Holo / Club Prestige
  return `<circle cx="32" cy="34" r="27" fill="${c1}" opacity="0.2" class="sprite-aura"/><circle cx="32" cy="34" r="28" fill="none" stroke="${c3}" stroke-width="1.5" stroke-dasharray="5 3" opacity="0.85"/><path d="M9 17l1.6-3.5 1.6 3.5 3.5 1.6-3.5 1.6-1.6 3.5-1.6-3.5-3.5-1.6z" fill="${c2}" class="sprite-spark"/><path d="M51 15l1.3-2.8 1.3 2.8 2.8 1.3-2.8 1.3-1.3 2.8-1.3-2.8-2.8-1.3z" fill="${c3}" class="sprite-spark"/><ellipse cx="32" cy="57.5" rx="17" ry="3.8" fill="#000" opacity="0.45"/>`;
}

// Multi-layered chibi mascot body builder (crisp dark outline + glossy highlight + cute limbs + animated eyes)
function renderCharacterBody(shape: ShapeId, c1: string, c2: string, c3: string): string {
  const s = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
  const shine = `<path d="M23 21 Q29 16 37 18" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.45"/>`;

  switch (shape) {
    case 'axolotl':
      return `<path d="M13 24 L18 28 M12 31 L18 32 M14 38 L19 36 M51 24 L46 28 M52 31 L46 32 M50 38 L45 36" stroke="${c3}" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="24" cy="53" rx="4.2" ry="3" fill="${c1}" ${s}/><ellipse cx="40" cy="53" rx="4.2" ry="3" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13" ry="10" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="8" ry="6" fill="${c2}" opacity="0.9"/>
        <ellipse cx="32" cy="30" rx="15.5" ry="12.5" fill="${c1}" ${s}/>${shine}
        ${renderEyes(26, 38, 29.5)}${renderBlush(21.5, 42.5, 33.5)}
        <path d="M27.5 34 Q32 38 36.5 34" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;

    case 'shark':
      return `<path d="M32 10 L39 22 L25 22 Z" fill="${c1}" ${s}/>
        <path d="M12 40 L21 37 L18 46 Z M52 40 L43 37 L46 46 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="38" rx="17" ry="15" fill="${c1}" ${s}/>
        <path d="M18 42 Q32 52 46 42 Q43 52 32 53 Q21 52 18 42 Z" fill="${c2}"/>${shine}
        ${renderEyes(25, 39, 34)}
        <path d="M24 41 Q32 45 40 41 L37 44 L34 42 L32 44.5 L30 42 L27 44 Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;

    case 'octo':
      return `<path d="M16 46 Q14 54 19 54 M24 48 Q23 56 28 55 M36 48 Q37 56 41 55 M48 46 Q50 54 45 54" stroke="${c1}" stroke-width="5.2" stroke-linecap="round" fill="none"/>
        <path d="M16 46 Q14 54 19 54 M24 48 Q23 56 28 55 M36 48 Q37 56 41 55 M48 46 Q50 54 45 54" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.55"/>
        <ellipse cx="32" cy="34" rx="16.5" ry="15" fill="${c1}" ${s}/><circle cx="23" cy="26" r="2.8" fill="${c2}" opacity="0.55"/><circle cx="42" cy="27" r="2" fill="${c2}" opacity="0.55"/>${shine}
        ${renderEyes(25.5, 38.5, 34.5)}${renderBlush(21, 43, 38.5)}
        <circle cx="32" cy="40" r="2.2" fill="${c3}" stroke="${INK}" stroke-width="1.3"/>`;

    case 'narwhal':
      return `<polygon points="32,7 28.5,20 35.5,20" fill="${c3}" ${s}/>
        <ellipse cx="16" cy="42" rx="4.5" ry="2.6" fill="${c1}" ${s}/><ellipse cx="48" cy="42" rx="4.5" ry="2.6" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="38" rx="17" ry="14" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="11.5" ry="7" fill="${c2}"/>${shine}
        ${renderEyes(25, 39, 35)}${renderBlush(20.5, 43.5, 38.5)}
        <path d="M29 39 Q32 42 35 39" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;

    case 'jelly':
      return `<path d="M22 42 Q19 50 23 55 M29 44 Q27 52 30 56 M36 44 Q38 52 35 56 M42 42 Q45 50 41 55" stroke="${c3}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M15 36 C15 20 49 20 49 36 C49 43 43 43 40 40 C37 43 34 43 32 40 C30 43 27 43 24 40 C21 43 15 43 15 36 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="27" rx="9" ry="4.5" fill="${c2}" opacity="0.55"/>${shine}
        ${renderEyes(26, 38, 33)}${renderBlush(21.5, 42.5, 36.5)}
        <path d="M29.5 36.5 Q32 39 34.5 36.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'turtle':
      return `<ellipse cx="20" cy="51" rx="4.2" ry="3" fill="${c2}" ${s}/><ellipse cx="44" cy="51" rx="4.2" ry="3" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="40" rx="17.5" ry="13.5" fill="${c1}" ${s}/>
        <polygon points="32,29 41,35 38,45 26,45 23,35" fill="${c3}" opacity="0.45" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="32" cy="30" r="10.5" fill="${c2}" ${s}/>${shine}
        ${renderEyes(28, 36, 29.5, INK, 2.4)}${renderBlush(24.5, 39.5, 32.5)}
        <path d="M29.5 33.5 Q32 36 34.5 33.5" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;

    case 'penguin':
      return `<ellipse cx="25" cy="54" rx="4.8" ry="2.6" fill="${c3}" ${s}/><ellipse cx="39" cy="54" rx="4.8" ry="2.6" fill="${c3}" ${s}/>
        <path d="M13 36 Q10 44 17 46 L20 36 Z M51 36 Q54 44 47 46 L44 36 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="38" rx="15.5" ry="17" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="42" rx="10.5" ry="11.5" fill="${c2}"/>
        ${renderEyes(26, 38, 31)}${renderBlush(21.5, 42.5, 34.5)}
        <polygon points="28.5,35 35.5,35 32,39.5" fill="${c3}" stroke="${INK}" stroke-width="1.4"/>`;

    case 'corgi':
      return `<polygon points="17,27 14,12 27,21" fill="${c1}" ${s}/><polygon points="18,24 16.5,15.5 24,21" fill="${c2}"/>
        <polygon points="47,27 50,12 37,21" fill="${c1}" ${s}/><polygon points="46,24 47.5,15.5 40,21" fill="${c2}"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13.5" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8.5" ry="6" fill="${c2}"/>
        <ellipse cx="32" cy="31" rx="15" ry="12.5" fill="${c1}" ${s}/>
        <path d="M21 35 Q32 29 43 35 Q42 42 32 43 Q22 42 21 35 Z" fill="${c2}"/>${shine}
        ${renderEyes(25.5, 38.5, 30.5)}${renderBlush(21, 43, 35)}
        <ellipse cx="32" cy="35" rx="2.6" ry="1.8" fill="${INK}"/><path d="M29 38.5 Q32 41 35 38.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'shiba':
      return `<polygon points="18,26 16,13 27,20" fill="${c1}" ${s}/><polygon points="46,26 48,13 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="47" rx="8" ry="6" fill="${c2}"/>
        <ellipse cx="32" cy="31" rx="15" ry="12.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="36.5" rx="11.5" ry="6.8" fill="${c2}"/>
        <circle cx="25.5" cy="25.5" r="1.6" fill="${c2}"/><circle cx="38.5" cy="25.5" r="1.6" fill="${c2}"/>
        ${renderEyes(25.5, 38.5, 31)}${renderBlush(20.5, 43.5, 34.5)}
        <ellipse cx="32" cy="35" rx="2.5" ry="1.8" fill="${INK}"/><path d="M29 38 Q32 40.5 35 38" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'cat':
      return `<path d="M44 48 Q53 45 51 37" stroke="${c1}" stroke-width="4.2" stroke-linecap="round" fill="none"/>
        <polygon points="18,27 17,12 28,21" fill="${c1}" ${s}/><polygon points="46,27 47,12 36,21" fill="${c1}" ${s}/>
        <polygon points="19.5,24 19,16 25.5,21" fill="${c3}" opacity="0.65"/><polygon points="44.5,24 45,16 38.5,21" fill="${c3}" opacity="0.65"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13.5" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8.5" ry="6" fill="${c2}"/>
        <ellipse cx="32" cy="31.5" rx="15" ry="12.5" fill="${c1}" ${s}/>${shine}
        ${renderEyes(25.5, 38.5, 31.5)}${renderBlush(20.5, 43.5, 35.5)}
        <path d="M29 36 Q30.5 38 32 36 Q33.5 38 35 36" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <path d="M14 33 L19 34 M14 37 L19 36.5 M50 33 L45 34 M50 37 L45 36.5" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`;

    case 'pug':
      return `<ellipse cx="17" cy="27" rx="4.5" ry="6.5" fill="${c2}" ${s}/><ellipse cx="47" cy="27" rx="4.5" ry="6.5" fill="${c2}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="13.5" ry="9.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="31.5" rx="14.5" ry="12.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="36.5" rx="8.5" ry="5.5" fill="${c2}"/>${shine}
        ${renderEyes(25, 39, 30.5)}${renderBlush(20, 44, 34.5)}
        <ellipse cx="32" cy="35" rx="2.6" ry="1.8" fill="${INK}"/><ellipse cx="32" cy="39.5" rx="2" ry="2.2" fill="#fb7185"/>`;

    case 'alien':
      return `<path d="M24 20 L20 11 M40 20 L44 11" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="20" cy="10.5" r="3" fill="${c3}" ${s}/><circle cx="44" cy="10.5" r="3" fill="${c3}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="3.8" ry="2.8" fill="${c1}" ${s}/><ellipse cx="39" cy="53.5" rx="3.8" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="12" ry="9" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="31" rx="15.5" ry="13" fill="${c1}" ${s}/>${shine}
        <g class="sprite-eye-blink">
          <circle cx="24" cy="31" r="2.8" fill="${INK}"/><circle cx="32" cy="27" r="2.8" fill="${INK}"/><circle cx="40" cy="31" r="2.8" fill="${INK}"/>
          <circle cx="23.2" cy="30.2" r="1" fill="#fff"/><circle cx="31.2" cy="26.2" r="1" fill="#fff"/><circle cx="39.2" cy="30.2" r="1" fill="#fff"/>
        </g>
        <path d="M27.5 37 Q32 40.5 36.5 37" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;

    case 'saucer':
      return `<path d="M22 46 L16 56 L48 56 L42 46 Z" fill="${c3}" opacity="0.22"/>
        <path d="M18 33 C18 18 46 18 46 33 Z" fill="${c2}" opacity="0.88" ${s}/>
        <circle cx="32" cy="29" r="7.5" fill="${c1}" ${s}/>
        ${renderEyes(29.2, 34.8, 28.5, INK, 1.9)}
        <ellipse cx="32" cy="38" rx="22" ry="7.5" fill="${c1}" ${s}/>
        <circle cx="20" cy="38" r="2.2" fill="${c3}"/><circle cx="32" cy="40.5" r="2.4" fill="${c3}"/><circle cx="44" cy="38" r="2.2" fill="${c3}"/>`;

    case 'slime':
      return `<path d="M15 44 C15 24 22 18 32 18 C42 18 49 24 49 44 C49 52 42 54 32 54 C22 54 15 52 15 44 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="46" rx="12" ry="5.5" fill="${c2}" opacity="0.5"/>
        <ellipse cx="24" cy="26" rx="4.5" ry="2.4" transform="rotate(-24 24 26)" fill="#fff" opacity="0.55"/>
        ${renderEyes(25.5, 38.5, 36.5)}${renderBlush(20.5, 43.5, 40.5)}
        <path d="M28.5 41 Q32 44.5 35.5 41" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;

    case 'frog':
      return `<circle cx="22" cy="22" r="6.5" fill="${c1}" ${s}/><circle cx="42" cy="22" r="6.5" fill="${c1}" ${s}/>
        <ellipse cx="23" cy="53" rx="5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="41" cy="53" rx="5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="39" rx="17" ry="14" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="11.5" ry="7.5" fill="${c2}"/>
        ${renderEyes(22, 42, 22, INK, 2.8)}${renderBlush(20, 44, 36)}
        <path d="M25 36.5 Q32 42 39 36.5" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`;

    case 'moth':
      return `<ellipse cx="16" cy="34" rx="10" ry="13" transform="rotate(-22 16 34)" fill="${c2}" ${s}/>
        <ellipse cx="48" cy="34" rx="10" ry="13" transform="rotate(22 48 34)" fill="${c2}" ${s}/>
        <circle cx="15" cy="31" r="3.5" fill="${c3}"/><circle cx="49" cy="31" r="3.5" fill="${c3}"/>
        <path d="M27 20 Q23 12 19 14 M37 20 Q41 12 45 14" stroke="${c3}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="32" cy="38" rx="11.5" ry="14.5" fill="${c1}" ${s}/>${shine}
        ${renderEyes(27.5, 36.5, 34, INK, 2.6)}${renderBlush(24, 40, 38)}
        <path d="M29.5 39 Q32 41.5 34.5 39" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'hare':
      return `<ellipse cx="25" cy="15" rx="4.2" ry="11" transform="rotate(-10 25 15)" fill="${c1}" ${s}/>
        <ellipse cx="39" cy="15" rx="4.2" ry="11" transform="rotate(10 39 15)" fill="${c1}" ${s}/>
        <ellipse cx="25" cy="15.5" rx="2" ry="7" transform="rotate(-10 25 15.5)" fill="${c3}" opacity="0.7"/>
        <ellipse cx="39" cy="15.5" rx="2" ry="7" transform="rotate(10 39 15.5)" fill="${c3}" opacity="0.7"/>
        <ellipse cx="24" cy="53.5" rx="4.8" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4.8" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="12.5" ry="9" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="7.5" ry="6" fill="${c2}"/>
        <ellipse cx="32" cy="32" rx="14" ry="11.5" fill="${c1}" ${s}/>
        ${renderEyes(26.5, 37.5, 30.5)}${renderBlush(21.5, 42.5, 34.5)}
        <rect x="29.5" y="36.5" width="5" height="3.8" rx="1" fill="#fff" stroke="${INK}" stroke-width="1.2"/>
        <ellipse cx="32" cy="34.5" rx="2.4" ry="1.6" fill="#fb7185"/>`;

    case 'duck':
      return `<path d="M29 18 Q32 10 36 16 Q39 11 40 19" stroke="${c1}" stroke-width="3" stroke-linecap="round" fill="none"/>
        <ellipse cx="25" cy="54" rx="5" ry="2.6" fill="${c3}" ${s}/><ellipse cx="39" cy="54" rx="5" ry="2.6" fill="${c3}" ${s}/>
        <ellipse cx="32" cy="44" rx="14" ry="10.5" fill="${c1}" ${s}/>
        <circle cx="32" cy="30" r="13.5" fill="${c1}" ${s}/>${shine}
        ${renderEyes(26, 38, 28.5)}${renderBlush(21, 43, 32)}
        <ellipse cx="32" cy="35" rx="7.5" ry="3.8" fill="${c3}" ${s}/>`;

    case 'coyote':
      return `<polygon points="17,28 13,10 27,20" fill="${c1}" ${s}/><polygon points="47,28 51,10 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="12.5" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="7.5" ry="6" fill="${c2}"/>
        <ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/>
        <polygon points="21,34 43,34 32,44" fill="${c2}"/>
        ${renderEyes(26, 38, 30)}${renderBlush(21, 43, 34)}
        <circle cx="32" cy="36.5" r="2.6" fill="${INK}"/>`;

    case 'bear':
      return `<circle cx="19" cy="20" r="5.5" fill="${c1}" ${s}/><circle cx="45" cy="20" r="5.5" fill="${c1}" ${s}/>
        <circle cx="19" cy="20" r="2.6" fill="${c2}"/><circle cx="45" cy="20" r="2.6" fill="${c2}"/>
        <ellipse cx="24" cy="53.5" rx="4.5" ry="3" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4.5" ry="3" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="14.5" ry="10" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="9" ry="6.5" fill="${c2}"/>
        <circle cx="32" cy="31" r="14.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="35.5" rx="7" ry="5" fill="${c2}"/>${shine}
        ${renderEyes(25.5, 38.5, 29.5)}${renderBlush(20.5, 43.5, 33.5)}
        <ellipse cx="32" cy="34" rx="2.5" ry="1.8" fill="${INK}"/>`;

    case 'jumper':
      return `<ellipse cx="25" cy="54" rx="4.5" ry="2.8" fill="#78350f" ${s}/><ellipse cx="39" cy="54" rx="4.5" ry="2.8" fill="#78350f" ${s}/>
        <rect x="20" y="39" width="24" height="14" rx="6" fill="${c2}" ${s}/>
        <circle cx="26" cy="45" r="1.8" fill="${c3}"/><circle cx="38" cy="45" r="1.8" fill="${c3}"/>
        <circle cx="32" cy="30" r="12.5" fill="#fed7aa" ${s}/>
        <path d="M18 26 C18 15 46 15 46 26 Z" fill="${c1}" ${s}/>
        <rect x="17" y="24" width="32" height="4.5" rx="2.2" fill="${c1}" ${s}/>
        <circle cx="32" cy="20.5" r="3" fill="#fff"/><text x="32" y="22.3" text-anchor="middle" font-size="4.8" font-weight="900" fill="${c1}">V</text>
        ${renderEyes(27, 37, 30.5, INK, 2.3)}
        <path d="M25 35.5 Q28.5 38 32 35.5 Q35.5 38 39 35.5" stroke="#451a03" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;

    case 'speedster':
      return `<polygon points="15,24 8,28 17,32" fill="${c1}" ${s}/><polygon points="15,31 9,36 18,38" fill="${c1}" ${s}/>
        <polygon points="49,24 56,28 47,32" fill="${c1}" ${s}/><polygon points="49,31 55,36 46,38" fill="${c1}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="5.2" ry="3" fill="${c3}" ${s}/><ellipse cx="39" cy="53.5" rx="5.2" ry="3" fill="${c3}" ${s}/>
        <ellipse cx="32" cy="45" rx="12" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="7" ry="6" fill="#fed7aa"/>
        <circle cx="32" cy="30" r="13.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="35" rx="10" ry="5.8" fill="#fed7aa"/>${shine}
        ${renderEyes(27, 37, 29.5)}
        <path d="M29 36.5 Q33 38.5 36.5 35.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'spark':
      return `<polygon points="18,26 11,9 26,20" fill="${c1}" ${s}/><polygon points="13.2,14 11,9 16.5,13" fill="${INK}"/>
        <polygon points="46,26 53,9 38,20" fill="${c1}" ${s}/><polygon points="50.8,14 53,9 47.5,13" fill="${INK}"/>
        <path d="M46 46 L54 38 L50 38 L56 30" stroke="${c1}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13" ry="10" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/>${shine}
        ${renderEyes(25.5, 38.5, 30)}${renderBlush(20, 44, 35, c3)}
        <path d="M29 35.5 Q32 38 35 35.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'block':
      return `<rect x="21" y="49" width="8" height="6" rx="1.5" fill="${c2}" ${s}/><rect x="35" y="49" width="8" height="6" rx="1.5" fill="${c2}" ${s}/>
        <rect x="17" y="36" width="30" height="15" rx="3" fill="${c2}" ${s}/>
        <rect x="16" y="16" width="32" height="24" rx="4" fill="${c1}" ${s}/>
        <rect x="16" y="16" width="32" height="7" rx="3" fill="${c3}" opacity="0.5"/>
        <g class="sprite-eye-blink"><rect x="22" y="26" width="5.5" height="5.5" rx="1" fill="${INK}"/><rect x="36.5" y="26" width="5.5" height="5.5" rx="1" fill="${INK}"/><rect x="23" y="27" width="2" height="2" fill="#fff"/><rect x="37.5" y="27" width="2" height="2" fill="#fff"/></g>
        <rect x="28" y="33.5" width="8" height="2.4" rx="1" fill="${INK}"/>`;

    case 'ghost':
      return `<path d="M16 34 C16 18 48 18 48 34 L48 53 L42 48 L36 53 L32 48 L28 53 L22 48 L16 53 Z" fill="${c1}" ${s}/>${shine}
        ${renderEyes(25.5, 38.5, 33)}${renderBlush(20.5, 43.5, 37.5)}
        <ellipse cx="32" cy="39.5" rx="3" ry="2.2" fill="${INK}"/>`;

    case 'knight':
      return `<path d="M26 14 L32 8 L38 14" fill="${c3}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/><ellipse cx="39" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/>
        <rect x="19" y="38" width="26" height="15" rx="6" fill="${c1}" ${s}/>
        <path d="M26 42 L32 48 L38 42" stroke="${c3}" stroke-width="2" fill="none"/>
        <rect x="17" y="16" width="30" height="23" rx="9" fill="${c2}" ${s}/>
        <rect x="21" y="24" width="22" height="9" rx="3.5" fill="${INK}"/>
        <g class="sprite-eye-blink"><circle cx="27" cy="28.5" r="2.3" fill="${c3}"/><circle cx="37" cy="28.5" r="2.3" fill="${c3}"/></g>`;

    case 'rocker':
      return `<polygon points="18,22 22,10 29,18 35,9 41,18 47,12 46,24" fill="${c1}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="${INK}"/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="${INK}"/>
        <rect x="19" y="39" width="26" height="14" rx="6" fill="#1e293b" ${s}/>
        <path d="M24 44 L40 48" stroke="${c3}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="32" cy="30" r="12.5" fill="#fde68a" ${s}/>
        ${renderEyes(27, 37, 29.5, INK, 2.4)}${renderBlush(22.5, 41.5, 33)}
        <path d="M28 34.5 Q32 38.5 36 34.5" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;

    case 'dj':
      return `<path d="M16 30 C16 14 48 14 48 30" stroke="${c1}" stroke-width="4" fill="none"/>
        <rect x="12" y="25" width="6" height="12" rx="3" fill="${c3}" ${s}/><rect x="46" y="25" width="6" height="12" rx="3" fill="${c3}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/>
        <rect x="19" y="39" width="26" height="14" rx="6" fill="${c2}" ${s}/>
        <circle cx="32" cy="30" r="12.5" fill="#fed7aa" ${s}/>
        <rect x="21.5" y="26" width="21" height="6.5" rx="3" fill="${INK}"/>
        <rect x="23.5" y="28" width="17" height="2.2" rx="1" fill="${c1}"/>
        <path d="M28.5 36 Q32 38.5 35.5 36" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;

    case 'chef':
      return `<path d="M21 22 C16 16 22 10 28 13 C31 8 36 8 38 13 C44 10 49 16 43 22 Z" fill="#fff" ${s}/>
        <rect x="21" y="20" width="22" height="5" rx="2" fill="#f1f5f9" ${s}/>
        <ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="#1e293b"/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="#1e293b"/>
        <rect x="19" y="40" width="26" height="13.5" rx="6" fill="#fff" ${s}/>
        <path d="M25 40 L32 45 L39 40" stroke="${c2}" stroke-width="2.5" fill="none"/>
        <circle cx="32" cy="32" r="11.5" fill="#fed7aa" ${s}/>
        ${renderEyes(27.5, 36.5, 31.5, INK, 2.2)}${renderBlush(23.5, 40.5, 34.5)}
        <path d="M28.5 36.5 Q32 39 35.5 36.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'astro':
      return `<ellipse cx="25" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/><ellipse cx="39" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/>
        <rect x="19" y="39" width="26" height="14" rx="6" fill="${c1}" ${s}/>
        <rect x="26" y="43" width="12" height="5" rx="2" fill="${c2}" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="32" cy="28" r="14.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="28.5" rx="10.5" ry="8.5" fill="#0f172a" stroke="${c2}" stroke-width="1.6"/>
        <path d="M24 25 Q28 21.5 34 22.5" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.55"/>
        <g class="sprite-eye-blink"><circle cx="28" cy="29.5" r="2" fill="${c3}"/><circle cx="36" cy="29.5" r="2" fill="${c3}"/></g>`;

    case 'crt':
      return `<path d="M25 18 L20 11 M39 18 L44 11" stroke="${c1}" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="22" y="49" width="6.5" height="5.5" rx="2" fill="${c1}" ${s}/><rect x="35.5" y="49" width="6.5" height="5.5" rx="2" fill="${c1}" ${s}/>
        <rect x="14" y="18" width="36" height="31" rx="7" fill="${c1}" ${s}/>
        <rect x="19" y="23" width="26" height="19" rx="4" fill="${c2}" stroke="${INK}" stroke-width="1.4"/>
        <g class="sprite-eye-blink"><circle cx="27" cy="31" r="2.6" fill="${c3}"/><circle cx="37" cy="31" r="2.6" fill="${c3}"/></g>
        <path d="M28 36.5 Q32 39.5 36 36.5" stroke="${c3}" stroke-width="2" stroke-linecap="round" fill="none"/>`;

    case 'mechcat':
      return `<polygon points="18,26 16,12 28,20" fill="${c2}" ${s}/><polygon points="46,26 48,12 36,20" fill="${c2}" ${s}/>
        <rect x="22" y="49" width="7" height="5.5" rx="2" fill="${c2}" ${s}/><rect x="35" y="49" width="7" height="5.5" rx="2" fill="${c2}" ${s}/>
        <rect x="19" y="38" width="26" height="13" rx="5" fill="${c2}" ${s}/><circle cx="32" cy="44.5" r="3" fill="${c1}"/>
        <rect x="16" y="19" width="32" height="21" rx="8" fill="${c1}" ${s}/>
        <rect x="21" y="25" width="22" height="9" rx="4" fill="#0f172a"/>
        <g class="sprite-eye-blink"><circle cx="27" cy="29.5" r="2.4" fill="${c3}"/><circle cx="37" cy="29.5" r="2.4" fill="${c3}"/></g>`;

    case 'drone':
      return `<rect x="11" y="18" width="14" height="3.5" rx="1.8" fill="${c3}" ${s}/><rect x="39" y="18" width="14" height="3.5" rx="1.8" fill="${c3}" ${s}/>
        <path d="M18 21 L22 27 M46 21 L42 27" stroke="${INK}" stroke-width="2"/>
        <circle cx="32" cy="36" r="15" fill="${c1}" ${s}/>
        <circle cx="32" cy="36" r="9" fill="#0f172a" stroke="${c2}" stroke-width="1.8"/>
        <g class="sprite-eye-blink"><circle cx="32" cy="36" r="4.5" fill="${c3}"/><circle cx="30.5" cy="34.5" r="1.5" fill="#fff"/></g>`;

    case 'dragon':
      return `<path d="M16 33 L6 21 L12 40 Z M48 33 L58 21 L52 40 Z" fill="${c2}" ${s}/>
        <polygon points="22,20 18,10 27,17" fill="${c3}" ${s}/><polygon points="42,20 46,10 37,17" fill="${c3}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4.5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4.5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13.5" ry="10.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="8" ry="7" fill="${c3}" opacity="0.85"/>
        <ellipse cx="32" cy="29.5" rx="14" ry="11.5" fill="${c1}" ${s}/>${shine}
        ${renderEyes(26, 38, 29)}${renderBlush(21.5, 42.5, 33)}
        <path d="M27.5 34 Q32 37.5 36.5 34" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;

    case 'phoenix':
      return `<path d="M18 37 Q5 24 12 16 Q19 25 22 30 M46 37 Q59 24 52 16 Q45 25 42 30" fill="${c2}" ${s}/>
        <path d="M27 17 L32 8 L37 17" fill="${c3}" ${s}/>
        <ellipse cx="32" cy="42" rx="13" ry="11.5" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="7.5" ry="7" fill="${c2}"/>
        <circle cx="32" cy="28" r="12" fill="${c1}" ${s}/>${shine}
        ${renderEyes(27, 37, 27.5)}${renderBlush(23, 41, 31)}
        <polygon points="29,31.5 35,31.5 32,36" fill="${c2}" stroke="${INK}" stroke-width="1.3"/>`;

    case 'kitsune':
      return `<path d="M44 46 Q56 40 53 26 Q47 33 43 38" fill="${c2}" ${s}/><path d="M45 50 Q57 48 56 38" stroke="${c3}" stroke-width="4" stroke-linecap="round" fill="none"/>
        <polygon points="18,26 14,10 27,20" fill="${c1}" ${s}/><polygon points="46,26 50,10 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8" ry="6" fill="${c2}"/>
        <ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/>
        <path d="M21 35 Q32 30 43 35 Q41 42 32 43 Q23 42 21 35 Z" fill="${c2}"/>
        ${renderEyes(26, 38, 30.5)}${renderBlush(21, 43, 34.5)}
        <ellipse cx="32" cy="35" rx="2.3" ry="1.6" fill="${INK}"/>`;

    case 'golem':
      return `<polygon points="20,16 26,8 32,16 38,9 44,16" fill="${c3}" ${s}/>
        <rect x="19" y="48" width="9" height="7" rx="2.5" fill="${c1}" ${s}/><rect x="36" y="48" width="9" height="7" rx="2.5" fill="${c1}" ${s}/>
        <polygon points="15,24 22,16 42,16 49,24 46,49 18,49" fill="${c1}" ${s}/>
        <polygon points="24,38 32,33 40,38 36,46 28,46" fill="${c3}" opacity="0.65"/>
        <g class="sprite-eye-blink"><circle cx="26" cy="28" r="3" fill="${c3}"/><circle cx="38" cy="28" r="3" fill="${c3}"/></g>`;

    case 'boba':
      return `<rect x="29.5" y="7" width="5" height="14" rx="1.8" fill="${c3}" ${s}/>
        <path d="M18 22 L46 22 L42 53 L22 53 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="22" rx="14.5" ry="4" fill="${c2}" ${s}/>
        <circle cx="25" cy="48" r="2.6" fill="${INK}"/><circle cx="32" cy="49" r="2.6" fill="${INK}"/><circle cx="39" cy="48" r="2.6" fill="${INK}"/>
        ${renderEyes(26.5, 37.5, 34)}${renderBlush(22, 42, 37.5)}
        <path d="M29 38.5 Q32 41 35 38.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'ramen':
      return `<path d="M22 14 Q24 9 22 6 M32 13 Q34 8 32 5 M42 14 Q44 9 42 6" stroke="${c3}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.7"/>
        <ellipse cx="32" cy="28" rx="18" ry="8" fill="${c2}" ${s}/>
        <circle cx="40" cy="26" r="4" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="40" cy="26" r="1.8" fill="#fb7185"/>
        <path d="M14 29 C14 48 22 54 32 54 C42 54 50 48 50 29 Z" fill="${c1}" ${s}/>
        ${renderEyes(26, 38, 40)}${renderBlush(21, 43, 43.5)}
        <path d="M29 44.5 Q32 47 35 44.5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;

    case 'taco':
      return `<path d="M13 42 C13 21 51 21 51 42 Z" fill="${c2}" ${s}/>
        <circle cx="24" cy="29" r="4" fill="${c3}"/><circle cx="39" cy="29" r="4" fill="${c3}"/>
        <path d="M11 43 C11 26 53 26 53 43 C53 51 44 53 32 53 C20 53 11 51 11 43 Z" fill="${c1}" ${s}/>
        ${renderEyes(25.5, 38.5, 40)}${renderBlush(20.5, 43.5, 43.5)}
        <path d="M29 44.5 Q32 47 35 44.5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;

    case 'donut':
      return `<circle cx="32" cy="35" r="19" fill="${c2}" ${s}/>
        <path d="M14 34 C14 19 50 19 50 34 C47 38 43 35 40 38 C36 41 33 36 29 39 C25 41 21 36 18 38 C15 39 14 36 14 34 Z" fill="${c1}" ${s}/>
        <circle cx="32" cy="35" r="5.5" fill="#090d16"/>
        <rect x="22" y="22" width="4" height="1.8" rx="0.9" transform="rotate(-25 22 22)" fill="${c3}"/>
        <rect x="38" y="22" width="4" height="1.8" rx="0.9" transform="rotate(20 38 22)" fill="#fde047"/>
        ${renderEyes(23, 41, 34, INK, 2.5)}${renderBlush(19, 45, 38)}`;

    case 'trex':
      return `<path d="M42 46 Q53 45 55 37 L46 40 Z" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4.8" ry="2.8" fill="${c1}" ${s}/><ellipse cx="38" cy="53.5" rx="4.8" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="31" cy="44" rx="13" ry="10.5" fill="${c1}" ${s}/><ellipse cx="29" cy="45" rx="7.5" ry="7" fill="${c2}"/>
        <rect x="17" y="17" width="29" height="21" rx="9" fill="${c1}" ${s}/>${shine}
        ${renderEyes(24.5, 36.5, 26.5)}${renderBlush(20, 41, 31)}
        <path d="M22 33 Q29 36.5 36 33" stroke="${INK}" stroke-width="1.8" fill="none"/><polygon points="25,34 27,37 29,34.5" fill="#fff"/>`;

    case 'stego':
      return `<polygon points="18,24 14,14 23,19" fill="${c2}" ${s}/><polygon points="28,19 32,9 36,19" fill="${c2}" ${s}/><polygon points="41,19 50,14 46,24" fill="${c2}" ${s}/>
        <ellipse cx="23" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="41" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="39" rx="17.5" ry="14" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="11" ry="7" fill="${c3}" opacity="0.65"/>${shine}
        ${renderEyes(25.5, 38.5, 35.5)}${renderBlush(20.5, 43.5, 39.5)}
        <path d="M28.5 40.5 Q32 43.5 35.5 40.5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;

    case 'kaiju':
      return `<polygon points="27,16 32,7 37,16" fill="${c2}" ${s}/><polygon points="17,22 12,13 22,19" fill="${c2}" ${s}/><polygon points="47,22 52,13 42,19" fill="${c2}" ${s}/>
        <ellipse cx="23" cy="53.5" rx="5" ry="3" fill="${c1}" ${s}/><ellipse cx="41" cy="53.5" rx="5" ry="3" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="43" rx="15" ry="11.5" fill="${c1}" ${s}/><ellipse cx="32" cy="45" rx="9" ry="7.5" fill="${c2}" opacity="0.75"/>
        <ellipse cx="32" cy="29" rx="14.5" ry="11.5" fill="${c1}" ${s}/>
        ${renderEyes(26, 38, 28, INK, 2.8)}${renderBlush(21, 43, 32.5)}
        <path d="M25 33.5 Q32 37.5 39 33.5" stroke="${INK}" stroke-width="1.8" fill="none"/><polygon points="27,34.5 29,37.5 31,35" fill="#fff"/><polygon points="33,35 35,37.5 37,34.5" fill="#fff"/>`;

    case 'mage':
      return `<ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/>
        <path d="M18 52 L24 34 L40 34 L46 52 Z" fill="${c1}" ${s}/>
        <circle cx="32" cy="32" r="10.5" fill="#0f172a" ${s}/>
        <g class="sprite-eye-blink"><circle cx="28" cy="32" r="2.4" fill="${c3}"/><circle cx="36" cy="32" r="2.4" fill="${c3}"/></g>
        <path d="M13 26 Q32 21 51 26 Q32 30 13 26 Z" fill="${c1}" ${s}/>
        <polygon points="20,25 32,7 44,25" fill="${c1}" ${s}/>
        <rect x="22" y="21" width="20" height="3.2" rx="1.5" fill="${c3}"/>`;

    case 'mimic':
      return `<rect x="15" y="23" width="34" height="29" rx="5" fill="${c1}" ${s}/>
        <rect x="15" y="34" width="34" height="5" fill="${INK}"/>
        <polygon points="20,34 22.5,38.5 25,34" fill="#fff"/><polygon points="39,34 41.5,38.5 44,34" fill="#fff"/>
        <rect x="15" y="23" width="34" height="11" rx="4" fill="${c1}" ${s}/>
        <rect x="28" y="31" width="8" height="8" rx="2" fill="${c2}" ${s}/>
        <g class="sprite-eye-blink"><circle cx="23.5" cy="28.5" r="2.5" fill="${c2}"/><circle cx="40.5" cy="28.5" r="2.5" fill="${c2}"/></g>`;

    case 'fairy':
      return `<ellipse cx="17" cy="34" rx="9" ry="12" transform="rotate(-28 17 34)" fill="${c2}" opacity="0.82" ${s}/>
        <ellipse cx="47" cy="34" rx="9" ry="12" transform="rotate(28 47 34)" fill="${c2}" opacity="0.82" ${s}/>
        <circle cx="32" cy="35" r="14" fill="${c1}" ${s}/>${shine}
        ${renderEyes(26.5, 37.5, 34)}${renderBlush(22, 42, 38)}
        <path d="M29 39 Q32 42 35 39" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

    case 'starlord':
    default:
      return `<polygon points="32,10 38.5,24 54,26 42.5,37 45.5,53 32,45.5 18.5,53 21.5,37 10,26 25.5,24" fill="${c1}" ${s}/>
        <circle cx="32" cy="34" r="11" fill="${c2}" opacity="0.45"/>
        ${renderEyes(27, 37, 32)}${renderBlush(22.5, 41.5, 36)}
        <path d="M29 37.5 Q32 40.5 35 37.5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;
  }
}

function renderAccessory(acc: AccessoryId, c1: string, c2: string, c3: string): string {
  const s = `stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"`;
  switch (acc) {
    case 'none':
      return '';
    case 'blush':
      return `<circle cx="15" cy="18" r="2.2" fill="#f9a8d4" opacity="0.85"/><circle cx="49" cy="18" r="2.2" fill="#fde68a" opacity="0.85"/>`;
    case 'sprout':
      return `<path d="M32 17 Q32 10 37 9" stroke="#22c55e" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="38.5" cy="9.5" rx="4" ry="2.2" transform="rotate(-18 38.5 9.5)" fill="#4ade80" ${s}/>`;
    case 'pin':
      return `<path d="M47 16l1.4-3 1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4z" fill="#fef08a" class="sprite-spark"/>`;
    case 'pixels':
      return `<rect x="10" y="16" width="3.5" height="3.5" fill="${c1}"/><rect x="50" y="20" width="3.5" height="3.5" fill="${c3}"/><rect x="12" y="46" width="3" height="3" fill="${c2}"/>`;
    case 'hearts':
      return `<path d="M47 17 C47 15 49.5 14 50.5 16 C51.5 14 54 15 54 17 C54 19.5 50.5 21.5 50.5 21.5 C50.5 21.5 47 19.5 47 17 Z" fill="#f43f5e" class="sprite-spark"/>`;
    case 'visor':
      return `<rect x="20" y="26.5" width="24" height="6.2" rx="3" fill="#090d16" opacity="0.88" stroke="${c1}" stroke-width="1.3"/><line x1="23" y1="29.6" x2="41" y2="29.6" stroke="${c1}" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'icecrown':
      return `<polygon points="24,18 26,10 30,15 32,8 34,15 38,10 40,18" fill="#bae6fd" ${s}/>`;
    case 'horns':
      return `<path d="M22 19 Q17 12 20 8 Q24 12 26 17 Z M42 19 Q47 12 44 8 Q40 12 38 17 Z" fill="#f97316" ${s}/>`;
    case 'cap':
      return `<path d="M20 20 C20 12 44 12 44 20 Z" fill="#2563eb" ${s}/><rect x="34" y="17.5" width="14" height="3.5" rx="1.6" fill="#fbbf24" ${s}/>`;
    case 'headphones':
      return `<path d="M16 30 C16 12 48 12 48 30" stroke="#8b5cf6" stroke-width="3.2" fill="none"/><rect x="12.5" y="25" width="5" height="10" rx="2.5" fill="#38bdf8" ${s}/><rect x="46.5" y="25" width="5" height="10" rx="2.5" fill="#38bdf8" ${s}/>`;
    case 'shades':
      return `<rect x="20.5" y="27" width="10" height="5.5" rx="1.8" fill="#090d16" stroke="#bef264" stroke-width="1.1"/><rect x="33.5" y="27" width="10" height="5.5" rx="1.8" fill="#090d16" stroke="#bef264" stroke-width="1.1"/><line x1="30.5" y1="29.5" x2="33.5" y2="29.5" stroke="#bef264" stroke-width="1.3"/>`;
    case 'ninja':
      return `<rect x="18" y="20" width="28" height="4.2" rx="2" fill="#f43f5e" ${s}/><path d="M46 22 L53 19 M46 23 L52 26" stroke="#f43f5e" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'wizard':
      return `<ellipse cx="32" cy="18" rx="14" ry="3.2" fill="#7c3aed" ${s}/><polygon points="22,18 32,4 42,18" fill="#7c3aed" ${s}/><circle cx="32" cy="13" r="1.8" fill="#fde047"/>`;
    case 'orbit':
      return `<ellipse cx="32" cy="35" rx="27" ry="7.5" transform="rotate(-16 32 35)" fill="none" stroke="${c3}" stroke-width="1.8" opacity="0.78"/><circle cx="55" cy="27" r="2.8" fill="#fde047" ${s}/>`;
    case 'jetpack':
      return `<polygon points="10,44 17,34 17,48" fill="#38bdf8" ${s}/><polygon points="54,44 47,34 47,48" fill="#38bdf8" ${s}/><circle cx="13" cy="49" r="2.4" fill="#fb923c" class="sprite-spark"/><circle cx="51" cy="49" r="2.4" fill="#fb923c" class="sprite-spark"/>`;
    case 'crown':
      return `<polygon points="22,18 24,8 29,14 32,6 35,14 40,8 42,18" fill="#facc15" ${s}/><circle cx="32" cy="14" r="1.8" fill="#f43f5e"/>`;
    case 'angel':
      return `<ellipse cx="32" cy="8.5" rx="9" ry="2.6" fill="none" stroke="#fde047" stroke-width="2.2"/><path d="M12 33 Q4 26 9 20 Q15 24 16 32 M52 33 Q60 26 55 20 Q49 24 48 32" fill="#f8fafc" opacity="0.9" ${s}/>`;
    case 'holo':
      return `<ellipse cx="32" cy="8.5" rx="10" ry="2.8" fill="none" stroke="#22d3ee" stroke-width="2"/><polygon points="32,3 35,8 32,13 29,8" fill="#f472b6" opacity="0.9"/><path d="M51 44l1.5-3.2 1.5 3.2 3.2 1.5-3.2 1.5-1.5 3.2-1.5-3.2-3.2-1.5z" fill="#fde047" class="sprite-spark"/>`;
    case 'clubvip':
      return `<polygon points="22,17 25,7 30,13 32,5 34,13 39,7 42,17" fill="#34d399" ${s}/><polygon points="32,9 35,13 32,17 29,13" fill="#fde047"/><path d="M9 36l1.5-3.2 1.5 3.2 3.2 1.5-3.2 1.5-1.5 3.2-1.5-3.2-3.2-1.5z" fill="#38bdf8" class="sprite-spark"/><path d="M51 36l1.5-3.2 1.5 3.2 3.2 1.5-3.2 1.5-1.5 3.2-1.5-3.2-3.2-1.5z" fill="#fde047" class="sprite-spark"/>`;
  }
}

// Lazy cache so building 3,600 sprites costs < 3ms and zero wasted memory
const SVG_CACHE = new Map<string, string>();
const DATA_URI_CACHE = new Map<string, string>();

interface InternalSpriteSpec {
  base: BaseCharacter;
  ed: EditionDef;
  c1: string;
  c2: string;
  c3: string;
}

const SPEC_MAP = new Map<string, InternalSpriteSpec>();

export function getSpriteSvgInner(sprite: Pick<ArcadeSprite, 'id'>): string {
  const cached = SVG_CACHE.get(sprite.id);
  if (cached) return cached;
  const spec = SPEC_MAP.get(sprite.id);
  if (!spec) return '';
  const { base, ed, c1, c2, c3 } = spec;
  const svg = `${renderAura(ed.rarity, c1, c2, c3)}${renderCharacterBody(base.shape, c1, c2, c3)}${renderAccessory(ed.accessory, c1, c2, c3)}`;
  if (SVG_CACHE.size > 600) {
    // Simple bounded cache eviction
    const firstKey = SVG_CACHE.keys().next().value;
    if (firstKey) SVG_CACHE.delete(firstKey);
  }
  SVG_CACHE.set(sprite.id, svg);
  return svg;
}

export function getSpriteSvgDataUri(sprite: ArcadeSprite): string {
  const cached = DATA_URI_CACHE.get(sprite.id);
  if (cached) return cached;
  const inner = getSpriteSvgInner(sprite);
  const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${inner}</svg>`;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fullSvg)}`;
  if (DATA_URI_CACHE.size > 300) {
    const firstKey = DATA_URI_CACHE.keys().next().value;
    if (firstKey) DATA_URI_CACHE.delete(firstKey);
  }
  DATA_URI_CACHE.set(sprite.id, uri);
  return uri;
}

function buildCatalog(): ArcadeSprite[] {
  const list: ArcadeSprite[] = [];
  let num = 1;
  for (const base of BASE_CHARACTERS) {
    for (const ed of EDITIONS) {
      const [c1, c2, c3] = ed.palette ?? [base.p1, base.p2, base.p3];
      const id = `${base.series}-${base.slug}-${ed.id}`;
      const displayName = ed.prefix ? `${ed.prefix} ${base.name}` : base.name;
      SPEC_MAP.set(id, { base, ed, c1, c2, c3 });

      const item: ArcadeSprite = {
        id,
        number: num++,
        name: displayName,
        baseName: base.name,
        edition: ed.label,
        editionId: ed.id,
        accessoryLabel: ed.accessoryLabel,
        series: base.series,
        rarity: ed.rarity,
        motion: base.motion,
        color: c1,
        accent: c2,
        tagline: `${ed.label} (${ed.accessoryLabel}) — ${base.note}`,
        clubPrestige: Boolean(ed.clubPrestige || base.series === 'club'),
        get svgInner() {
          return getSpriteSvgInner(this);
        },
      };
      list.push(item);
    }
  }
  return list;
}

export const ARCADE_SPRITES: readonly ArcadeSprite[] = buildCatalog();

const SPRITE_MAP = new Map<string, ArcadeSprite>(ARCADE_SPRITES.map((s) => [s.id, s]));

// Backwards-compatible aliases for v1 (20 sprites) & v3 (1,200 sprites) unlocked IDs
const LEGACY_ALIASES: Record<string, string> = {
  'neon-slime': 'aliens-star-slime-classic',
  'pixel-duck': 'toons-anvil-duck-classic',
  'byte-frog': 'aliens-astro-frog-classic',
  'crt-buddy': 'bots-crt-buddy-classic',
  'spark-moth': 'aliens-void-moth-classic',
  'cube-crab': 'ocean-hermit-crab-classic',
  'glow-shroom': 'aliens-moon-blob-pastel',
  'turbo-snail': 'ocean-sea-turtle-neon',
  'cyber-cat': 'bots-mecha-cat-neon',
  'laser-fox': 'mythic-ember-fox-neon',
  'astro-otter': 'pop-astro-ace-classic',
  'synth-owl': 'mythic-moon-owl-classic',
  'plasma-squid': 'aliens-quasar-squid-classic',
  'mecha-bee': 'bots-neon-drone-classic',
  'holo-ghost': 'legends-pixel-ghost-cosmic',
  'void-knight': 'legends-time-knight-shadow',
  'volt-kitsune': 'mythic-frost-kitsune-classic',
  'star-golem': 'mythic-crystal-golem-classic',
  'emerald-dragon': 'mythic-emerald-dragon-gold',
  'cosmic-phoenix': 'mythic-cosmic-phoenix-holo',
  'pets-sphynx-cat-classic': 'pets-sphynx-cat-classic',
};

export function getSpriteById(id?: string | null): ArcadeSprite | undefined {
  if (!id) return undefined;
  const direct = SPRITE_MAP.get(id);
  if (direct) return direct;
  const alias = LEGACY_ALIASES[id];
  if (alias) return SPRITE_MAP.get(alias);
  // Graceful fallback if a v3 slug slightly changed: match by series prefix
  const seriesPrefix = id.split('-')[0] as SpriteSeriesId;
  if (SPRITE_SERIES.some((s) => s.id === seriesPrefix)) {
    return ARCADE_SPRITES.find((s) => s.series === seriesPrefix);
  }
  return undefined;
}

export function getSeriesMeta(seriesId: SpriteSeriesId): SpriteSeriesMeta {
  return SPRITE_SERIES.find((s) => s.id === seriesId) ?? SPRITE_SERIES[0];
}

export function getSpritesBySeries(seriesId: SpriteSeriesId | 'all'): ArcadeSprite[] {
  if (seriesId === 'all') return [...ARCADE_SPRITES];
  return ARCADE_SPRITES.filter((s) => s.series === seriesId);
}

export function rollCapsuleSprite(seriesId: SpriteSeriesId | 'all' = 'all'): ArcadeSprite {
  const roll = Math.random() * 100;
  let rarity: SpriteRarity = 'common';
  if (roll < 1.5) rarity = 'mythic';
  else if (roll < 7) rarity = 'legendary';
  else if (roll < 20) rarity = 'epic';
  else if (roll < 48) rarity = 'rare';

  const scoped =
    seriesId === 'all' ? ARCADE_SPRITES : ARCADE_SPRITES.filter((s) => s.series === seriesId);
  const pool = scoped.filter((s) => s.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? scoped[0] ?? ARCADE_SPRITES[0];
}
