export type SpriteRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type SpriteSeriesId =
  | 'ocean'
  | 'pets'
  | 'aliens'
  | 'toons'
  | 'legends'
  | 'pop'
  | 'bots'
  | 'mythic';

export interface SpriteSeriesMeta {
  id: SpriteSeriesId;
  name: string;
  shortName: string;
  tagline: string;
  accent: string;
  badgeClass: string;
}

export interface ArcadeSprite {
  id: string;
  number: number;
  name: string;
  baseName: string;
  edition: string;
  series: SpriteSeriesId;
  rarity: SpriteRarity;
  color: string;
  accent: string;
  tagline: string;
  svgInner: string;
}

export const RARITY_CONFIG: Record<
  SpriteRarity,
  { label: string; odds: number; badgeClass: string; glow: string }
> = {
  common: {
    label: 'Common',
    odds: 52,
    badgeClass: 'border-slate-600/80 bg-slate-800/90 text-slate-200',
    glow: 'rgba(148, 163, 184, 0.3)',
  },
  rare: {
    label: 'Rare',
    odds: 28,
    badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    glow: 'rgba(34, 211, 238, 0.45)',
  },
  epic: {
    label: 'Epic',
    odds: 13,
    badgeClass: 'border-violet-400/50 bg-violet-500/20 text-violet-200',
    glow: 'rgba(167, 139, 250, 0.55)',
  },
  legendary: {
    label: 'Legendary',
    odds: 5.5,
    badgeClass: 'border-amber-400/70 bg-amber-400/20 text-amber-200',
    glow: 'rgba(251, 191, 36, 0.7)',
  },
  mythic: {
    label: 'Mythic',
    odds: 1.5,
    badgeClass: 'border-rose-400/75 bg-gradient-to-r from-rose-500/25 via-amber-400/25 to-cyan-400/25 text-white',
    glow: 'rgba(244, 63, 94, 0.78)',
  },
};

export const SPRITE_SERIES: readonly SpriteSeriesMeta[] = [
  {
    id: 'ocean',
    name: 'Ocean & Reef',
    shortName: 'Ocean',
    tagline: 'Axolotls, narwhals, sharks, puffers & reef friends.',
    accent: '#22d3ee',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200',
  },
  {
    id: 'pets',
    name: 'Cats & Dogs',
    shortName: 'Pets',
    tagline: 'Corgis, shibes, chonk tabbies, pugs & huskies.',
    accent: '#fb923c',
    badgeClass: 'border-orange-400/35 bg-orange-500/12 text-orange-200',
  },
  {
    id: 'aliens',
    name: 'Cosmic Aliens',
    shortName: 'Aliens',
    tagline: 'Saucer pilots, martians, cyclops & star slimes.',
    accent: '#a855f7',
    badgeClass: 'border-violet-400/35 bg-violet-500/12 text-violet-200',
  },
  {
    id: 'toons',
    name: 'Toon Chaos',
    shortName: 'Toons',
    tagline: 'Slapstick hares, anvil ducks, coyotes & cartoon pals.',
    accent: '#facc15',
    badgeClass: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
  },
  {
    id: 'legends',
    name: 'Arcade Legends',
    shortName: 'Legends',
    tagline: 'Original-name retro jumpers, speedsters & pixel icons.',
    accent: '#34d399',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
  },
  {
    id: 'pop',
    name: 'Pop Archetypes',
    shortName: 'Pop',
    tagline: 'Guitar shredders, skaters, DJs, chefs & astronauts.',
    accent: '#fb7185',
    badgeClass: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
  },
  {
    id: 'bots',
    name: 'Cyber Bots',
    shortName: 'Bots',
    tagline: 'CRT buddies, arcade cabs, boomboxes & mecha cats.',
    accent: '#38bdf8',
    badgeClass: 'border-sky-400/35 bg-sky-500/12 text-sky-200',
  },
  {
    id: 'mythic',
    name: 'Mythic Beasts',
    shortName: 'Mythic',
    tagline: 'Dragons, phoenixes, kitsunes, griffins & golems.',
    accent: '#f472b6',
    badgeClass: 'border-pink-400/35 bg-pink-500/12 text-pink-200',
  },
] as const;

type ShapeKey =
  | 'axolotl' | 'narwhal' | 'puffer' | 'octo' | 'shark' | 'turtle' | 'crab' | 'starfish'
  | 'dog' | 'cat' | 'corgi' | 'pug' | 'husky'
  | 'ufo' | 'martian' | 'slime' | 'cyclops' | 'frog' | 'moth'
  | 'hare' | 'duck' | 'coyote' | 'devil' | 'mouse' | 'bear'
  | 'jumper' | 'speedster' | 'zapmouse' | 'tunic' | 'miner' | 'ghost' | 'puffball' | 'jester'
  | 'rocker' | 'skater' | 'diva' | 'chef' | 'gamer' | 'astro' | 'detective'
  | 'crt' | 'cab' | 'boombox' | 'drone' | 'gamepad' | 'dino'
  | 'dragon' | 'phoenix' | 'kitsune' | 'unicorn' | 'lion' | 'golem';

interface BaseCharacterDef {
  slug: string;
  name: string;
  series: SpriteSeriesId;
  shape: ShapeKey;
  primary: string;
  secondary: string;
  belly: string;
  note: string;
}

interface EditionDef {
  slug: string;
  label: string;
  prefix: string;
  rarity: SpriteRarity;
  override?: [string, string, string]; // [primary, secondary, belly]
  addon: 'none' | 'blush' | 'retro' | 'shades' | 'frost' | 'magma' | 'shadow' | 'cosmic' | 'gold' | 'holo';
}

const EDITIONS: readonly EditionDef[] = [
  { slug: 'classic', label: 'Classic', prefix: '', rarity: 'common', addon: 'none' },
  { slug: 'pastel', label: 'Pastel', prefix: 'Pastel ', rarity: 'common', override: ['#f9a8d4', '#fbcfe8', '#fff1f2'], addon: 'blush' },
  { slug: 'retro', label: 'Retro 8-Bit', prefix: 'Retro ', rarity: 'common', override: ['#22d3ee', '#34d399', '#ecfeff'], addon: 'retro' },
  { slug: 'neon', label: 'Neon', prefix: 'Neon ', rarity: 'rare', override: ['#10b981', '#06b6d4', '#d1fae5'], addon: 'shades' },
  { slug: 'frost', label: 'Frost', prefix: 'Frost ', rarity: 'rare', override: ['#7dd3fc', '#38bdf8', '#f0f9ff'], addon: 'frost' },
  { slug: 'magma', label: 'Magma', prefix: 'Magma ', rarity: 'rare', override: ['#f97316', '#ef4444', '#fef3c7'], addon: 'magma' },
  { slug: 'shadow', label: 'Shadow', prefix: 'Shadow ', rarity: 'epic', override: ['#312e81', '#6366f1', '#c7d2fe'], addon: 'shadow' },
  { slug: 'cosmic', label: 'Cosmic', prefix: 'Cosmic ', rarity: 'epic', override: ['#7e22ce', '#c084fc', '#f5d0fe'], addon: 'cosmic' },
  { slug: 'gold', label: 'Golden', prefix: 'Golden ', rarity: 'legendary', override: ['#f59e0b', '#fde047', '#fef9c3'], addon: 'gold' },
  { slug: 'holo', label: 'Holo Prism', prefix: 'Holo ', rarity: 'mythic', override: ['#f43f5e', '#38bdf8', '#fef08a'], addon: 'holo' },
];

const BASE_CHARACTERS: readonly BaseCharacterDef[] = [
  // 1. OCEAN & REEF (15)
  { slug: 'axolotl', name: 'Axolotl', series: 'ocean', shape: 'axolotl', primary: '#f472b6', secondary: '#ec4899', belly: '#fce7f3', note: 'Frilly neon gill buddy.' },
  { slug: 'narwhal', name: 'Narwhal', series: 'ocean', shape: 'narwhal', primary: '#38bdf8', secondary: '#0284c7', belly: '#e0f2fe', note: 'Unicorn of the arcade sea.' },
  { slug: 'pufferfish', name: 'Pufferfish', series: 'ocean', shape: 'puffer', primary: '#fbbf24', secondary: '#f59e0b', belly: '#fef3c7', note: 'Puffs up on high-score combos.' },
  { slug: 'octopus', name: 'Octopus', series: 'ocean', shape: 'octo', primary: '#e879f9', secondary: '#a855f7', belly: '#fae8ff', note: 'Eight arms for eight buttons.' },
  { slug: 'orca', name: 'Baby Orca', series: 'ocean', shape: 'shark', primary: '#1e293b', secondary: '#0f172a', belly: '#f8fafc', note: 'Sleek tuxedo tide rider.' },
  { slug: 'reef-shark', name: 'Reef Shark', series: 'ocean', shape: 'shark', primary: '#64748b', secondary: '#38bdf8', belly: '#e2e8f0', note: 'Chomps through boss waves.' },
  { slug: 'clownfish', name: 'Clownfish', series: 'ocean', shape: 'puffer', primary: '#fb923c', secondary: '#f8fafc', belly: '#ffedd5', note: 'Bright striped reef sprinter.' },
  { slug: 'jellyfish', name: 'Jellyfish', series: 'ocean', shape: 'octo', primary: '#22d3ee', secondary: '#818cf8', belly: '#cffafe', note: 'Drifts with electric glow.' },
  { slug: 'sea-turtle', name: 'Sea Turtle', series: 'ocean', shape: 'turtle', primary: '#10b981', secondary: '#059669', belly: '#a7f3d0', note: 'Armored surfer of the deep.' },
  { slug: 'manta-ray', name: 'Manta Ray', series: 'ocean', shape: 'starfish', primary: '#0ea5e9', secondary: '#38bdf8', belly: '#e0f2fe', note: 'Glides across wide screens.' },
  { slug: 'seahorse', name: 'Seahorse', series: 'ocean', shape: 'narwhal', primary: '#2dd4bf', secondary: '#14b8a6', belly: '#ccfbf1', note: 'Curly-tailed coral scout.' },
  { slug: 'hammerhead', name: 'Hammerhead', series: 'ocean', shape: 'shark', primary: '#475569', secondary: '#22d3ee', belly: '#cbd5e1', note: 'Wide-angle ocean radar.' },
  { slug: 'hermit-crab', name: 'Hermit Crab', series: 'ocean', shape: 'crab', primary: '#fb7185', secondary: '#f43f5e', belly: '#ffe4e6', note: 'Side-steps bullet rings.' },
  { slug: 'beluga', name: 'Beluga', series: 'ocean', shape: 'narwhal', primary: '#e2e8f0', secondary: '#93c5fd', belly: '#ffffff', note: 'Smiling arctic sonar pal.' },
  { slug: 'starfish', name: 'Starfish', series: 'ocean', shape: 'starfish', primary: '#fb7185', secondary: '#fbbf24', belly: '#fef3c7', note: 'Five-pointed tide superstar.' },

  // 2. CATS & DOGS (15)
  { slug: 'corgi', name: 'Corgi Knight', series: 'pets', shape: 'corgi', primary: '#fb923c', secondary: '#ea580c', belly: '#fff7ed', note: 'Short legs, massive heart.' },
  { slug: 'shibe', name: 'Shibe Inu', series: 'pets', shape: 'dog', primary: '#f59e0b', secondary: '#d97706', belly: '#fef3c7', note: 'Much skill, very high score.' },
  { slug: 'tabby', name: 'Chonk Tabby', series: 'pets', shape: 'cat', primary: '#fb923c', secondary: '#c2410c', belly: '#ffedd5', note: 'Naps directly on keyboards.' },
  { slug: 'pug', name: 'Royal Pug', series: 'pets', shape: 'pug', primary: '#d6b48c', secondary: '#334155', belly: '#fef3c7', note: 'Snorts with pure confidence.' },
  { slug: 'husky', name: 'Husky Pup', series: 'pets', shape: 'husky', primary: '#64748b', secondary: '#38bdf8', belly: '#f8fafc', note: 'Howls at every new record.' },
  { slug: 'calico', name: 'Calico Cat', series: 'pets', shape: 'cat', primary: '#f8fafc', secondary: '#fb923c', belly: '#1e293b', note: 'Three-tone lucky charm.' },
  { slug: 'midnight-cat', name: 'Midnight Cat', series: 'pets', shape: 'cat', primary: '#1e293b', secondary: '#34d399', belly: '#334155', note: 'Lucky stealth alley pro.' },
  { slug: 'golden-pup', name: 'Golden Pup', series: 'pets', shape: 'dog', primary: '#fbbf24', secondary: '#d97706', belly: '#fef9c3', note: 'Certified goodest arcade boy.' },
  { slug: 'dachshund', name: 'Sausage Dog', series: 'pets', shape: 'corgi', primary: '#92400e', secondary: '#d97706', belly: '#fde68a', note: 'Long boy, zero hesitation.' },
  { slug: 'sphynx', name: 'Sphynx Cat', series: 'pets', shape: 'cat', primary: '#fda4af', secondary: '#f472b6', belly: '#ffe4e6', note: 'Wrinkly cosmic feline.' },
  { slug: 'shiba-ninja', name: 'Shiba Ninja', series: 'pets', shape: 'husky', primary: '#f59e0b', secondary: '#f43f5e', belly: '#fef3c7', note: 'Silent dash-strike pupper.' },
  { slug: 'bulldog', name: 'Bulldog Champ', series: 'pets', shape: 'pug', primary: '#a8a29e', secondary: '#ef4444', belly: '#f5f5f4', note: 'Unmovable tank defender.' },
  { slug: 'ragdoll', name: 'Ragdoll Kitty', series: 'pets', shape: 'cat', primary: '#e2e8f0', secondary: '#60a5fa', belly: '#ffffff', note: 'Fluffy blue-eyed purr ball.' },
  { slug: 'beagle', name: 'Beagle Scout', series: 'pets', shape: 'dog', primary: '#b45309', secondary: '#1e293b', belly: '#fef3c7', note: 'Sniffs out hidden secrets.' },
  { slug: 'pom-puff', name: 'Pom Puff', series: 'pets', shape: 'corgi', primary: '#fde68a', secondary: '#fb923c', belly: '#ffffff', note: '90% fluff, 10% turbo bark.' },

  // 3. COSMIC ALIENS (15)
  { slug: 'saucer-pilot', name: 'Saucer Pilot', series: 'aliens', shape: 'ufo', primary: '#34d399', secondary: '#38bdf8', belly: '#a7f3d0', note: 'Abducts top leaderboard spots.' },
  { slug: 'martian', name: 'Tentacle Martian', series: 'aliens', shape: 'martian', primary: '#4ade80', secondary: '#22c55e', belly: '#bbf7d0', note: 'Three antennae, zero lag.' },
  { slug: 'star-slime', name: 'Star Slime', series: 'aliens', shape: 'slime', primary: '#34d399', secondary: '#22d3ee', belly: '#a7f3d0', note: 'Bouncy blob from Sector 9.' },
  { slug: 'cyclops', name: 'Mono Cyclops', series: 'aliens', shape: 'cyclops', primary: '#a855f7', secondary: '#38bdf8', belly: '#f3e8ff', note: 'One giant laser-focused eye.' },
  { slug: 'astro-frog', name: 'Astro Frog', series: 'aliens', shape: 'frog', primary: '#4ade80', secondary: '#38bdf8', belly: '#dcfce7', note: 'Leaps across moon craters.' },
  { slug: 'moon-blob', name: 'Moon Blob', series: 'aliens', shape: 'slime', primary: '#c084fc', secondary: '#f472b6', belly: '#fae8ff', note: 'Zero-gravity jelly buddy.' },
  { slug: 'saturn-sprite', name: 'Saturn Sprite', series: 'aliens', shape: 'ufo', primary: '#fbbf24', secondary: '#a855f7', belly: '#fef3c7', note: 'Has its own glowing rings.' },
  { slug: 'void-moth', name: 'Spark Moth', series: 'aliens', shape: 'moth', primary: '#f472b6', secondary: '#fde047', belly: '#fbcfe8', note: 'Drawn straight to high scores.' },
  { slug: 'plasma-jelly', name: 'Plasma Jelly', series: 'aliens', shape: 'martian', primary: '#e879f9', secondary: '#22d3ee', belly: '#fae8ff', note: 'Hums with ionized energy.' },
  { slug: 'nebula-imp', name: 'Nebula Imp', series: 'aliens', shape: 'cyclops', primary: '#f43f5e', secondary: '#fbbf24', belly: '#ffe4e6', note: 'Mischievous warp prankster.' },
  { slug: 'comet-critter', name: 'Comet Critter', series: 'aliens', shape: 'slime', primary: '#38bdf8', secondary: '#fbbf24', belly: '#e0f2fe', note: 'Leaves a stardust trail.' },
  { slug: 'crystal-gray', name: 'Crystal Gray', series: 'aliens', shape: 'martian', primary: '#94a3b8', secondary: '#22d3ee', belly: '#f1f5f9', note: 'Classic Area-51 arcade pro.' },
  { slug: 'galaxy-gecko', name: 'Galaxy Gecko', series: 'aliens', shape: 'frog', primary: '#2dd4bf', secondary: '#c084fc', belly: '#ccfbf1', note: 'Sticks to orbital hulls.' },
  { slug: 'orbit-owl', name: 'Orbit Owl', series: 'aliens', shape: 'moth', primary: '#818cf8', secondary: '#fef08a', belly: '#e0e7ff', note: 'Watches every late-night run.' },
  { slug: 'quasar-squid', name: 'Quasar Squid', series: 'aliens', shape: 'octo', primary: '#d946ef', secondary: '#38bdf8', belly: '#f5d0fe', note: 'Eight arms of cosmic combos.' },

  // 4. TOON CHAOS (15) — Original Slapstick Cartoon Homages
  { slug: 'loony-hare', name: 'Loony Hare', series: 'toons', shape: 'hare', primary: '#94a3b8', secondary: '#f472b6', belly: '#f8fafc', note: 'What’s up, arcade champ?' },
  { slug: 'anvil-duck', name: 'Anvil Duck', series: 'toons', shape: 'duck', primary: '#1e293b', secondary: '#fb923c', belly: '#f8fafc', note: 'Always dodges falling anvils.' },
  { slug: 'road-dasher', name: 'Road Dasher', series: 'toons', shape: 'duck', primary: '#38bdf8', secondary: '#facc15', belly: '#e0f2fe', note: 'Beep-beep! Too fast to catch.' },
  { slug: 'spin-devil', name: 'Spin Devil', series: 'toons', shape: 'devil', primary: '#92400e', secondary: '#f59e0b', belly: '#fde68a', note: 'Whirlwind of chaotic energy.' },
  { slug: 'cartoon-hound', name: 'Cartoon Hound', series: 'toons', shape: 'dog', primary: '#f59e0b', secondary: '#1e293b', belly: '#fef3c7', note: 'Big floppy slapstick ears.' },
  { slug: 'acme-coyote', name: 'Rocket Coyote', series: 'toons', shape: 'coyote', primary: '#b45309', secondary: '#ef4444', belly: '#fde68a', note: 'Strapped to a giant firework.' },
  { slug: 'tux-cat', name: 'Tuxedo Cat', series: 'toons', shape: 'cat', primary: '#0f172a', secondary: '#ef4444', belly: '#ffffff', note: 'Chases birds in formalwear.' },
  { slug: 'cheese-mouse', name: 'Cheese Mouse', series: 'toons', shape: 'mouse', primary: '#fb923c', secondary: '#fde047', belly: '#ffedd5', note: 'Outsmarts traps every round.' },
  { slug: 'toon-piglet', name: 'Stutter Pig', series: 'toons', shape: 'pug', primary: '#f9a8d4', secondary: '#38bdf8', belly: '#fce7f3', note: 'That’s all, folks!' },
  { slug: 'rubber-pup', name: 'Rubber Pup', series: 'toons', shape: 'mouse', primary: '#1e293b', secondary: '#f8fafc', belly: '#e2e8f0', note: 'Classic 1930s bouncy ink.' },
  { slug: 'pie-clown', name: 'Pie Clown', series: 'toons', shape: 'jester', primary: '#f43f5e', secondary: '#facc15', belly: '#ffffff', note: 'Carries three backup pies.' },
  { slug: 'spring-frog', name: 'Top-Hat Frog', series: 'toons', shape: 'frog', primary: '#22c55e', secondary: '#1e293b', belly: '#bbf7d0', note: 'Only sings when nobody looks.' },
  { slug: 'boing-roo', name: 'Boing Roo', series: 'toons', shape: 'hare', primary: '#d97706', secondary: '#ef4444', belly: '#fef3c7', note: 'Boxing gloves always laced.' },
  { slug: 'dizzy-bird', name: 'Canary Pal', series: 'toons', shape: 'duck', primary: '#facc15', secondary: '#38bdf8', belly: '#fef9c3', note: 'Tiny bird, huge attitude.' },
  { slug: 'slap-bear', name: 'Picnic Bear', series: 'toons', shape: 'bear', primary: '#a16207', secondary: '#10b981', belly: '#fde68a', note: 'Smarter than the average bear.' },

  // 5. ARCADE LEGENDS (15) — Original-Name Game Homages
  { slug: 'mustache-jumper', name: 'Mustache Jumper', series: 'legends', shape: 'jumper', primary: '#ef4444', secondary: '#2563eb', belly: '#fde68a', note: 'Stomps bricks & grabs coins.' },
  { slug: 'blue-speedster', name: 'Blue Speedster', series: 'legends', shape: 'speedster', primary: '#2563eb', secondary: '#ef4444', belly: '#fde68a', note: 'Gotta go 60 frames per second.' },
  { slug: 'electric-mouse', name: 'Volt Mouse', series: 'legends', shape: 'zapmouse', primary: '#facc15', secondary: '#ef4444', belly: '#fef9c3', note: 'Cheeks charged to 100,000V.' },
  { slug: 'tunic-hero', name: 'Tunic Hero', series: 'legends', shape: 'tunic', primary: '#10b981', secondary: '#fbbf24', belly: '#fef3c7', note: 'Breaks pots for bonus gems.' },
  { slug: 'block-miner', name: 'Block Miner', series: 'legends', shape: 'miner', primary: '#22d3ee', secondary: '#78350f', belly: '#a5f3fc', note: 'Never digs straight down.' },
  { slug: 'pixel-phantom', name: 'Pixel Phantom', series: 'legends', shape: 'ghost', primary: '#f43f5e', secondary: '#38bdf8', belly: '#ffe4e6', note: 'Chases dots down neon mazes.' },
  { slug: 'pink-puffball', name: 'Pink Puffball', series: 'legends', shape: 'puffball', primary: '#f472b6', secondary: '#ef4444', belly: '#fbcfe8', note: 'Inhales every power-up.' },
  { slug: 'barrel-ape', name: 'Barrel Ape', series: 'legends', shape: 'bear', primary: '#78350f', secondary: '#ef4444', belly: '#fde68a', note: 'King of the top girder.' },
  { slug: 'ring-collector', name: 'Emerald Knuckle', series: 'legends', shape: 'speedster', primary: '#dc2626', secondary: '#10b981', belly: '#fee2e2', note: 'Guards the master gem.' },
  { slug: 'power-hunter', name: 'Bounty Visor', series: 'legends', shape: 'astro', primary: '#f97316', secondary: '#34d399', belly: '#fef08a', note: 'Rolls into a turbo morph ball.' },
  { slug: 'time-knight', name: 'Shovel Knightly', series: 'legends', shape: 'tunic', primary: '#0284c7', secondary: '#fbbf24', belly: '#bae6fd', note: 'Pogo-bounces on every boss.' },
  { slug: 'slime-bouncer', name: 'Royal Slime', series: 'legends', shape: 'slime', primary: '#3b82f6', secondary: '#fbbf24', belly: '#dbeafe', note: 'Classic RPG starter foe.' },
  { slug: 'portal-cube', name: 'Heart Cube', series: 'legends', shape: 'miner', primary: '#cbd5e1', secondary: '#f472b6', belly: '#ffffff', note: 'Faithful test-chamber friend.' },
  { slug: 'kart-racer', name: 'Turbo Plumb', series: 'legends', shape: 'jumper', primary: '#22c55e', secondary: '#1e3a8a', belly: '#dcfce7', note: 'Holds a blue shell in reserve.' },
  { slug: 'card-jester', name: 'Vibe Jester', series: 'legends', shape: 'jester', primary: '#fbbf24', secondary: '#f43f5e', belly: '#38bdf8', note: 'Multiplies every poker hand.' },

  // 6. POP ARCHETYPES (15) — Stylized Original Human/Pop Characters
  { slug: 'guitar-shredder', name: 'Guitar Shredder', series: 'pop', shape: 'rocker', primary: '#f43f5e', secondary: '#fbbf24', belly: '#ffe4e6', note: 'Cranks every amp to 11.' },
  { slug: 'skate-legend', name: 'Skate Legend', series: 'pop', shape: 'skater', primary: '#38bdf8', secondary: '#10b981', belly: '#e0f2fe', note: 'Lands 900-degree kickflips.' },
  { slug: 'disco-diva', name: 'Disco Diva', series: 'pop', shape: 'diva', primary: '#e879f9', secondary: '#facc15', belly: '#fae8ff', note: 'Grooves under mirrorballs.' },
  { slug: 'master-chef', name: 'Master Chef', series: 'pop', shape: 'chef', primary: '#f8fafc', secondary: '#ef4444', belly: '#e2e8f0', note: 'Cooks S-tier strategies.' },
  { slug: 'film-director', name: 'Film Director', series: 'pop', shape: 'detective', primary: '#475569', secondary: '#fbbf24', belly: '#e2e8f0', note: 'Calls action on every run.' },
  { slug: 'pro-gamer', name: 'Pro Gamer', series: 'pop', shape: 'gamer', primary: '#10b981', secondary: '#a855f7', belly: '#d1fae5', note: 'RGB headset always glowing.' },
  { slug: 'dj-turntable', name: 'Neon DJ', series: 'pop', shape: 'gamer', primary: '#22d3ee', secondary: '#f472b6', belly: '#cffafe', note: 'Drops synthwave basslines.' },
  { slug: 'astronaut-ace', name: 'Astronaut Ace', series: 'pop', shape: 'astro', primary: '#f8fafc', secondary: '#fb923c', belly: '#38bdf8', note: 'First player on Mars.' },
  { slug: 'noir-detective', name: 'Noir Detective', series: 'pop', shape: 'detective', primary: '#334155', secondary: '#fbbf24', belly: '#cbd5e1', note: 'Solves daily puzzles cold.' },
  { slug: 'street-artist', name: 'Street Artist', series: 'pop', shape: 'skater', primary: '#a855f7', secondary: '#34d399', belly: '#f3e8ff', note: 'Paints every neon wall.' },
  { slug: 'punk-drummer', name: 'Punk Drummer', series: 'pop', shape: 'rocker', primary: '#06b6d4', secondary: '#f43f5e', belly: '#cffafe', note: 'Keeps a 180 BPM beat.' },
  { slug: 'synth-star', name: 'Synth Popstar', series: 'pop', shape: 'diva', primary: '#fb7185', secondary: '#38bdf8', belly: '#ffe4e6', note: 'Sells out virtual arenas.' },
  { slug: 'kungfu-master', name: 'Dojo Master', series: 'pop', shape: 'tunic', primary: '#f59e0b', secondary: '#dc2626', belly: '#fef3c7', note: 'Parries every incoming wave.' },
  { slug: 'cozy-barista', name: 'Cozy Barista', series: 'pop', shape: 'chef', primary: '#10b981', secondary: '#92400e', belly: '#fef3c7', note: 'Pours espresso for daily runs.' },
  { slug: 'space-explorer', name: 'Star Captain', series: 'pop', shape: 'astro', primary: '#fbbf24', secondary: '#2563eb', belly: '#fef9c3', note: 'Charts uncharted browser worlds.' },

  // 7. CYBER BOTS (15)
  { slug: 'crt-buddy', name: 'CRT Buddy', series: 'bots', shape: 'crt', primary: '#334155', secondary: '#38bdf8', belly: '#34d399', note: 'Warm phosphor scanline pal.' },
  { slug: 'mecha-cat', name: 'Mecha Cat', series: 'bots', shape: 'cat', primary: '#0891b2', secondary: '#22d3ee', belly: '#34d399', note: 'Purrs in binary precision.' },
  { slug: 'arcade-cab', name: 'Arcade Cab', series: 'bots', shape: 'cab', primary: '#4f46e5', secondary: '#fbbf24', belly: '#34d399', note: 'Insert zero quarters to play.' },
  { slug: 'neon-drone', name: 'Neon Drone', series: 'bots', shape: 'drone', primary: '#0ea5e9', secondary: '#34d399', belly: '#e0f2fe', note: 'Hovers at locked 60fps.' },
  { slug: 'boombox-bot', name: 'Boombox Bot', series: 'bots', shape: 'boombox', primary: '#334155', secondary: '#f472b6', belly: '#38bdf8', note: 'Blasts crisp chiptune SFX.' },
  { slug: 'pixel-dino', name: 'Pixel Dino', series: 'bots', shape: 'dino', primary: '#34d399', secondary: '#10b981', belly: '#d1fae5', note: 'Jumps cacti even online.' },
  { slug: 'laser-turret', name: 'Laser Turret', series: 'bots', shape: 'drone', primary: '#475569', secondary: '#f43f5e', belly: '#fda4af', note: 'Auto-locks onto swarms.' },
  { slug: 'cassette-pal', name: 'Cassette Pal', series: 'bots', shape: 'boombox', primary: '#f59e0b', secondary: '#1e293b', belly: '#fef3c7', note: 'Rewinds with a pencil.' },
  { slug: 'floppy-buddy', name: 'Floppy Buddy', series: 'bots', shape: 'crt', primary: '#2563eb', secondary: '#e2e8f0', belly: '#93c5fd', note: '1.44MB of pure nostalgia.' },
  { slug: 'holo-visor', name: 'Holo Visor', series: 'bots', shape: 'gamer', primary: '#1e293b', secondary: '#22d3ee', belly: '#a5f3fc', note: 'Sees hidden combo math.' },
  { slug: 'quantum-core', name: 'Quantum Core', series: 'bots', shape: 'golem', primary: '#38bdf8', secondary: '#c084fc', belly: '#ffffff', note: 'Simultaneously wins & vibes.' },
  { slug: 'synth-bot', name: 'Synth Bot', series: 'bots', shape: 'cab', primary: '#db2777', secondary: '#38bdf8', belly: '#fbcfe8', note: 'Plays rising arpeggios.' },
  { slug: 'rocket-mech', name: 'Rocket Mech', series: 'bots', shape: 'dino', primary: '#ef4444', secondary: '#fbbf24', belly: '#fee2e2', note: 'Boosters primed for launch.' },
  { slug: 'gamepad-pal', name: 'Gamepad Pal', series: 'bots', shape: 'gamepad', primary: '#334155', secondary: '#10b981', belly: '#fb7185', note: 'Up-Up-Down-Down champion.' },
  { slug: 'glitch-cube', name: 'Glitch Cube', series: 'bots', shape: 'miner', primary: '#a855f7', secondary: '#34d399', belly: '#e9d5ff', note: 'Phases through solid walls.' },

  // 8. MYTHIC BEASTS (15)
  { slug: 'emerald-dragon', name: 'Emerald Dragon', series: 'mythic', shape: 'dragon', primary: '#10b981', secondary: '#fbbf24', belly: '#a7f3d0', note: 'Guardian of the high-score board.' },
  { slug: 'cosmic-phoenix', name: 'Cosmic Phoenix', series: 'mythic', shape: 'phoenix', primary: '#f43f5e', secondary: '#fbbf24', belly: '#fef08a', note: 'Rises with a streak multiplier.' },
  { slug: 'frost-kitsune', name: 'Volt Kitsune', series: 'mythic', shape: 'kitsune', primary: '#fff1f2', secondary: '#f43f5e', belly: '#fbbf24', note: 'Nine glowing arcade tails.' },
  { slug: 'star-unicorn', name: 'Star Unicorn', series: 'mythic', shape: 'unicorn', primary: '#f8fafc', secondary: '#e879f9', belly: '#fde047', note: 'Gallops over rainbow grids.' },
  { slug: 'cloud-griffin', name: 'Cloud Griffin', series: 'mythic', shape: 'phoenix', primary: '#fbbf24', secondary: '#38bdf8', belly: '#fef9c3', note: 'Swoops from the sky arena.' },
  { slug: 'mini-kraken', name: 'Mini Kraken', series: 'mythic', shape: 'octo', primary: '#0f766e', secondary: '#2dd4bf', belly: '#99f6e4', note: 'Pocket-sized deep terror.' },
  { slug: 'sun-lion', name: 'Sun Lion', series: 'mythic', shape: 'lion', primary: '#f59e0b', secondary: '#fbbf24', belly: '#fef3c7', note: 'Radiant golden mane roar.' },
  { slug: 'void-wolf', name: 'Void Wolf', series: 'mythic', shape: 'husky', primary: '#312e81', secondary: '#a855f7', belly: '#c7d2fe', note: 'Hunts through midnight waves.' },
  { slug: 'crystal-golem', name: 'Star Golem', series: 'mythic', shape: 'golem', primary: '#1e293b', secondary: '#38bdf8', belly: '#fbbf24', note: 'Forged from deep asteroids.' },
  { slug: 'thunder-wyvern', name: 'Thunder Wyvern', series: 'mythic', shape: 'dragon', primary: '#2563eb', secondary: '#facc15', belly: '#bfdbfe', note: 'Crackles with chain bolts.' },
  { slug: 'jade-serpent', name: 'Jade Serpent', series: 'mythic', shape: 'dragon', primary: '#059669', secondary: '#34d399', belly: '#d1fae5', note: 'Coils around lucky relics.' },
  { slug: 'moon-owl', name: 'Moon Owl', series: 'mythic', shape: 'moth', primary: '#6366f1', secondary: '#fde047', belly: '#e0e7ff', note: 'Keeper of nocturnal scores.' },
  { slug: 'ember-fox', name: 'Laser Fox', series: 'mythic', shape: 'kitsune', primary: '#fb923c', secondary: '#f97316', belly: '#fff7ed', note: 'Lightning-fast dodge reflexes.' },
  { slug: 'prism-hydra', name: 'Prism Hydra', series: 'mythic', shape: 'dragon', primary: '#c084fc', secondary: '#22d3ee', belly: '#fae8ff', note: 'Three heads, triple combo.' },
  { slug: 'astral-sphinx', name: 'Astral Sphinx', series: 'mythic', shape: 'lion', primary: '#eab308', secondary: '#38bdf8', belly: '#fef9c3', note: 'Masters every daily riddle.' },
];

function renderShape(shape: ShapeKey, c1: string, c2: string, c3: string): string {
  switch (shape) {
    case 'axolotl':
      return `<path d="M12 24 L20 28 M10 31 L19 32 M12 38 L20 36 M52 24 L44 28 M54 31 L45 32 M52 38 L44 36" stroke="${c2}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="32" cy="34" rx="16" ry="13" fill="${c1}"/><ellipse cx="32" cy="38" rx="10" ry="6" fill="${c3}" opacity="0.6"/><circle cx="25" cy="31" r="2.6" fill="#020617"/><circle cx="39" cy="31" r="2.6" fill="#020617"/><path d="M27 37 Q32 41 37 37" stroke="#020617" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'narwhal':
      return `<polygon points="44,24 58,12 48,30" fill="#fef08a"/><ellipse cx="31" cy="35" rx="17" ry="13" fill="${c1}"/><ellipse cx="31" cy="40" rx="12" ry="6" fill="${c3}"/><path d="M14 35 L7 29 L11 36 L7 43 Z" fill="${c2}"/><circle cx="37" cy="32" r="2.5" fill="#020617"/><path d="M35 38 Q39 40 42 38" stroke="#020617" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'puffer':
      return `<polygon points="32,12 35,20 29,20" fill="${c2}"/><polygon points="32,54 35,46 29,46" fill="${c2}"/><polygon points="10,33 18,30 18,36" fill="${c2}"/><polygon points="54,33 46,30 46,36" fill="${c2}"/><circle cx="32" cy="33" r="16" fill="${c1}"/><ellipse cx="32" cy="39" rx="11" ry="7" fill="${c3}"/><circle cx="25" cy="30" r="3" fill="#020617"/><circle cx="39" cy="30" r="3" fill="#020617"/><circle cx="32" cy="37" r="2.2" fill="#020617"/>`;
    case 'octo':
      return `<path d="M17 34 C17 16 47 16 47 34 Z" fill="${c1}"/><rect x="19" y="33" width="5" height="15" rx="2.5" fill="${c2}"/><rect x="26" y="33" width="5" height="17" rx="2.5" fill="${c2}"/><rect x="33" y="33" width="5" height="17" rx="2.5" fill="${c2}"/><rect x="40" y="33" width="5" height="15" rx="2.5" fill="${c2}"/><circle cx="26" cy="27" r="2.8" fill="#020617"/><circle cx="38" cy="27" r="2.8" fill="#020617"/><circle cx="25" cy="26" r="1" fill="#fff"/><circle cx="37" cy="26" r="1" fill="#fff"/>`;
    case 'shark':
      return `<polygon points="28,13 38,24 25,24" fill="${c2}"/><ellipse cx="32" cy="35" rx="18" ry="13" fill="${c1}"/><path d="M18 39 Q32 48 46 39 L44 44 Q32 50 20 44 Z" fill="${c3}"/><circle cx="26" cy="32" r="2.5" fill="#fff"/><circle cx="26" cy="32" r="1.4" fill="#020617"/><circle cx="38" cy="32" r="2.5" fill="#fff"/><circle cx="38" cy="32" r="1.4" fill="#020617"/><path d="M25 39 L28 42 L31 39 L34 42 L37 39 L40 42" stroke="#fff" stroke-width="1.6" fill="none"/>`;
    case 'turtle':
      return `<circle cx="15" cy="32" r="5" fill="${c3}"/><circle cx="49" cy="32" r="5" fill="${c3}"/><circle cx="22" cy="46" r="4" fill="${c3}"/><circle cx="42" cy="46" r="4" fill="${c3}"/><circle cx="32" cy="18" r="7" fill="${c3}"/><circle cx="29.5" cy="16.5" r="1.7" fill="#020617"/><circle cx="34.5" cy="16.5" r="1.7" fill="#020617"/><ellipse cx="32" cy="35" rx="15" ry="13" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><polygon points="32,27 38,31 38,39 32,43 26,39 26,31" fill="${c2}"/>`;
    case 'crab':
      return `<circle cx="14" cy="22" r="6" fill="${c2}"/><circle cx="50" cy="22" r="6" fill="${c2}"/><rect x="17" y="26" width="30" height="18" rx="8" fill="${c1}"/><rect x="20" y="44" width="5" height="6" rx="2" fill="${c2}"/><rect x="39" y="44" width="5" height="6" rx="2" fill="${c2}"/><circle cx="26" cy="34" r="2.6" fill="#020617"/><circle cx="38" cy="34" r="2.6" fill="#020617"/><path d="M29 39 Q32 42 35 39" stroke="#020617" stroke-width="2" fill="none"/>`;
    case 'starfish':
      return `<polygon points="32,12 38,25 52,27 42,37 44,51 32,44 20,51 22,37 12,27 26,25" fill="${c1}" stroke="${c2}" stroke-width="2"/><circle cx="27" cy="32" r="2.4" fill="#020617"/><circle cx="37" cy="32" r="2.4" fill="#020617"/><path d="M29 37 Q32 40 35 37" stroke="#020617" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'corgi':
      return `<polygon points="15,28 17,11 29,22" fill="${c1}"/><polygon points="49,28 47,11 35,22" fill="${c1}"/><polygon points="18,25 19,15 26,22" fill="${c3}"/><polygon points="46,25 45,15 38,22" fill="${c3}"/><circle cx="32" cy="35" r="16" fill="${c1}"/><path d="M18 39 Q32 32 46 39 A16 16 0 0 1 18 39 Z" fill="${c3}"/><circle cx="25" cy="32" r="2.6" fill="#020617"/><circle cx="39" cy="32" r="2.6" fill="#020617"/><ellipse cx="32" cy="37" rx="3.2" ry="2.2" fill="#020617"/><path d="M29 41 Q32 44 35 41" stroke="#f43f5e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'dog':
      return `<ellipse cx="15" cy="32" rx="6" ry="11" fill="${c2}"/><ellipse cx="49" cy="32" rx="6" ry="11" fill="${c2}"/><circle cx="32" cy="34" r="16" fill="${c1}"/><ellipse cx="32" cy="40" rx="10" ry="7" fill="${c3}"/><circle cx="25" cy="31" r="2.6" fill="#020617"/><circle cx="39" cy="31" r="2.6" fill="#020617"/><ellipse cx="32" cy="37" rx="3.4" ry="2.3" fill="#020617"/>`;
    case 'pug':
      return `<polygon points="15,24 22,19 19,31" fill="${c2}"/><polygon points="49,24 42,19 45,31" fill="${c2}"/><rect x="16" y="21" width="32" height="27" rx="12" fill="${c1}"/><ellipse cx="32" cy="38" rx="10" ry="7" fill="${c2}"/><circle cx="24" cy="31" r="3" fill="#020617"/><circle cx="40" cy="31" r="3" fill="#020617"/><ellipse cx="32" cy="36" rx="3" ry="2" fill="#020617"/><path d="M30 41 Q32 45 34 41" fill="#fb7185"/>`;
    case 'husky':
      return `<polygon points="16,28 19,12 29,22" fill="${c1}"/><polygon points="48,28 45,12 35,22" fill="${c1}"/><circle cx="32" cy="35" r="16" fill="${c1}"/><path d="M19 36 C21 26 28 28 32 32 C36 28 43 26 45 36 A15 15 0 0 1 19 36 Z" fill="${c3}"/><circle cx="25" cy="32" r="2.6" fill="${c2}"/><circle cx="39" cy="32" r="2.6" fill="${c2}"/><ellipse cx="32" cy="38" rx="3" ry="2" fill="#020617"/>`;
    case 'cat':
      return `<polygon points="16,28 19,12 30,22" fill="${c1}"/><polygon points="48,28 45,12 34,22" fill="${c1}"/><circle cx="32" cy="35" r="16" fill="${c1}"/><ellipse cx="32" cy="40" rx="8" ry="5" fill="${c3}" opacity="0.75"/><circle cx="25" cy="32" r="2.6" fill="#020617"/><circle cx="39" cy="32" r="2.6" fill="#020617"/><polygon points="30,36 34,36 32,39" fill="${c2}"/><path d="M13 36 H21 M13 40 H20 M51 36 H43 M51 40 H44" stroke="${c2}" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'ufo':
      return `<path d="M20 31 A12 12 0 0 1 44 31 Z" fill="${c2}" opacity="0.65"/><circle cx="32" cy="27" r="6" fill="${c1}"/><circle cx="29.5" cy="26" r="1.5" fill="#020617"/><circle cx="34.5" cy="26" r="1.5" fill="#020617"/><ellipse cx="32" cy="35" rx="22" ry="8" fill="${c1}" stroke="${c3}" stroke-width="2"/><circle cx="20" cy="35" r="2.2" fill="#fde047"/><circle cx="32" cy="37" r="2.2" fill="#fde047"/><circle cx="44" cy="35" r="2.2" fill="#fde047"/>`;
    case 'martian':
      return `<line x1="23" y1="22" x2="18" y2="12" stroke="${c2}" stroke-width="2.5"/><circle cx="18" cy="11" r="3" fill="${c3}"/><line x1="41" y1="22" x2="46" y2="12" stroke="${c2}" stroke-width="2.5"/><circle cx="46" cy="11" r="3" fill="${c3}"/><ellipse cx="32" cy="35" rx="16" ry="14" fill="${c1}"/><ellipse cx="25" cy="33" rx="4" ry="5.5" fill="#020617" transform="rotate(-12 25 33)"/><ellipse cx="39" cy="33" rx="4" ry="5.5" fill="#020617" transform="rotate(12 39 33)"/><circle cx="24" cy="31" r="1.2" fill="#fff"/><circle cx="38" cy="31" r="1.2" fill="#fff"/>`;
    case 'slime':
      return `<path d="M14 45 C14 23 21 17 32 17 C43 17 50 23 50 45 Q32 51 14 45 Z" fill="${c1}"/><ellipse cx="25" cy="26" rx="4.5" ry="2.6" fill="${c3}" opacity="0.8"/><circle cx="25" cy="35" r="2.8" fill="#020617"/><circle cx="39" cy="35" r="2.8" fill="#020617"/><path d="M29 40 Q32 43 35 40" stroke="#020617" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'cyclops':
      return `<polygon points="22,20 18,11 28,17" fill="${c2}"/><polygon points="42,20 46,11 36,17" fill="${c2}"/><circle cx="32" cy="35" r="16" fill="${c1}"/><circle cx="32" cy="32" r="8.5" fill="#fff"/><circle cx="32" cy="32" r="4.5" fill="${c2}"/><circle cx="32" cy="32" r="2.2" fill="#020617"/><path d="M26 44 Q32 47 38 44" stroke="#020617" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'frog':
      return `<circle cx="21" cy="22" r="7.5" fill="${c1}"/><circle cx="43" cy="22" r="7.5" fill="${c1}"/><ellipse cx="32" cy="37" rx="18" ry="12" fill="${c1}"/><ellipse cx="32" cy="41" rx="12" ry="6" fill="${c3}" opacity="0.7"/><circle cx="21" cy="22" r="3.2" fill="#020617"/><circle cx="43" cy="22" r="3.2" fill="#020617"/><path d="M23 38 Q32 44 41 38" stroke="#020617" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'moth':
      return `<ellipse cx="19" cy="32" rx="11" ry="14" fill="${c1}" transform="rotate(-18 19 32)"/><ellipse cx="45" cy="32" rx="11" ry="14" fill="${c1}" transform="rotate(18 45 32)"/><ellipse cx="32" cy="34" rx="7" ry="14" fill="${c2}"/><circle cx="29" cy="28" r="2.2" fill="#020617"/><circle cx="35" cy="28" r="2.2" fill="#020617"/>`;
    case 'hare':
      return `<ellipse cx="24" cy="17" rx="5" ry="13" fill="${c1}" transform="rotate(-10 24 17)"/><ellipse cx="40" cy="17" rx="5" ry="13" fill="${c1}" transform="rotate(10 40 17)"/><ellipse cx="24" cy="17" rx="2.5" ry="9" fill="${c2}" transform="rotate(-10 24 17)"/><ellipse cx="40" cy="17" rx="2.5" ry="9" fill="${c2}" transform="rotate(10 40 17)"/><circle cx="32" cy="37" r="14" fill="${c1}"/><ellipse cx="32" cy="42" rx="9" ry="6" fill="${c3}"/><circle cx="27" cy="34" r="2.6" fill="#020617"/><circle cx="37" cy="34" r="2.6" fill="#020617"/><rect x="29" y="42" width="6" height="5" rx="1" fill="#fff"/>`;
    case 'duck':
      return `<circle cx="32" cy="32" r="15" fill="${c1}"/><ellipse cx="32" cy="41" rx="12" ry="6" fill="${c2}"/><circle cx="26" cy="29" r="3" fill="#fff"/><circle cx="38" cy="29" r="3" fill="#fff"/><circle cx="26.5" cy="29" r="1.6" fill="#020617"/><circle cx="38.5" cy="29" r="1.6" fill="#020617"/><path d="M27 16 Q32 10 37 17" stroke="${c1}" stroke-width="3" fill="none"/>`;
    case 'coyote':
      return `<polygon points="15,28 16,10 28,22" fill="${c1}"/><polygon points="49,28 48,10 36,22" fill="${c1}"/><polygon points="16,32 32,50 48,32 32,20" fill="${c1}"/><ellipse cx="32" cy="41" rx="8" ry="6" fill="${c3}"/><circle cx="26" cy="30" r="3" fill="#fef08a"/><circle cx="38" cy="30" r="3" fill="#fef08a"/><circle cx="26" cy="30" r="1.5" fill="#020617"/><circle cx="38" cy="30" r="1.5" fill="#020617"/><circle cx="32" cy="46" r="3" fill="#020617"/>`;
    case 'devil':
      return `<polygon points="12,34 19,16 32,22 45,16 52,34 45,48 19,48" fill="${c1}"/><ellipse cx="32" cy="40" rx="12" ry="7" fill="${c3}"/><circle cx="25" cy="30" r="3" fill="#fff"/><circle cx="39" cy="30" r="3" fill="#fff"/><circle cx="25" cy="30" r="1.6" fill="#020617"/><circle cx="39" cy="30" r="1.6" fill="#020617"/><path d="M23 41 L27 44 L32 40 L37 44 L41 41" stroke="#020617" stroke-width="2" fill="none"/>`;
    case 'mouse':
      return `<circle cx="17" cy="20" r="9" fill="${c1}"/><circle cx="47" cy="20" r="9" fill="${c1}"/><circle cx="17" cy="20" r="5" fill="${c2}"/><circle cx="47" cy="20" r="5" fill="${c2}"/><circle cx="32" cy="36" r="15" fill="${c1}"/><ellipse cx="32" cy="40" rx="10" ry="7" fill="${c3}"/><circle cx="26" cy="33" r="2.6" fill="#020617"/><circle cx="38" cy="33" r="2.6" fill="#020617"/><circle cx="32" cy="38" r="2.5" fill="#020617"/>`;
    case 'bear':
      return `<circle cx="18" cy="20" r="7" fill="${c1}"/><circle cx="46" cy="20" r="7" fill="${c1}"/><circle cx="32" cy="35" r="16" fill="${c1}"/><ellipse cx="32" cy="40" rx="9" ry="7" fill="${c3}"/><circle cx="25" cy="31" r="2.5" fill="#020617"/><circle cx="39" cy="31" r="2.5" fill="#020617"/><ellipse cx="32" cy="37" rx="3.4" ry="2.2" fill="#020617"/>`;
    case 'jumper':
      return `<path d="M16 28 C16 14 48 14 48 28 Z" fill="${c1}"/><rect x="14" y="25" width="38" height="5" rx="2.5" fill="${c1}"/><circle cx="32" cy="20" r="4" fill="#fff"/><circle cx="32" cy="38" r="13" fill="${c3}"/><circle cx="27" cy="35" r="2.4" fill="#020617"/><circle cx="37" cy="35" r="2.4" fill="#020617"/><path d="M22 42 Q27 46 32 42 Q37 46 42 42" stroke="#1e293b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'speedster':
      return `<polygon points="10,26 24,20 22,34" fill="${c1}"/><polygon points="12,38 24,32 22,44" fill="${c1}"/><circle cx="35" cy="34" r="15" fill="${c1}"/><ellipse cx="38" cy="39" rx="10" ry="7" fill="${c3}"/><ellipse cx="32" cy="31" rx="4.5" ry="6" fill="#fff"/><ellipse cx="41" cy="31" rx="4.5" ry="6" fill="#fff"/><circle cx="33" cy="31" r="2" fill="#10b981"/><circle cx="42" cy="31" r="2" fill="#10b981"/>`;
    case 'zapmouse':
      return `<polygon points="18,26 14,9 28,20" fill="${c1}"/><polygon points="14,9 19,14 16,17" fill="#020617"/><polygon points="46,26 50,9 36,20" fill="${c1}"/><polygon points="50,9 45,14 48,17" fill="#020617"/><circle cx="32" cy="36" r="15" fill="${c1}"/><circle cx="21" cy="40" r="4" fill="${c2}"/><circle cx="43" cy="40" r="4" fill="${c2}"/><circle cx="26" cy="33" r="2.6" fill="#020617"/><circle cx="38" cy="33" r="2.6" fill="#020617"/>`;
    case 'tunic':
      return `<polygon points="14,24 32,12 52,24 44,30 20,30" fill="${c1}"/><circle cx="32" cy="38" r="13" fill="${c3}"/><polygon points="14,35 20,33 20,40" fill="${c3}"/><polygon points="50,35 44,33 44,40" fill="${c3}"/><circle cx="27" cy="37" r="2.5" fill="#020617"/><circle cx="37" cy="37" r="2.5" fill="#020617"/><rect x="20" y="25" width="24" height="4" rx="2" fill="${c2}"/>`;
    case 'miner':
      return `<rect x="16" y="16" width="32" height="32" rx="4" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><rect x="16" y="16" width="32" height="10" rx="2" fill="${c2}"/><rect x="22" y="30" width="6" height="5" fill="#fff"/><rect x="25" y="30" width="3" height="5" fill="#020617"/><rect x="36" y="30" width="6" height="5" fill="#fff"/><rect x="36" y="30" width="3" height="5" fill="#020617"/><rect x="27" y="40" width="10" height="4" fill="${c2}"/>`;
    case 'ghost':
      return `<path d="M16 49 V28 A16 16 0 0 1 48 28 V49 L42 43 L37 49 L32 43 L27 49 L22 43 Z" fill="${c1}"/><circle cx="26" cy="30" r="4.5" fill="#fff"/><circle cx="38" cy="30" r="4.5" fill="#fff"/><circle cx="27.5" cy="30" r="2.2" fill="${c2}"/><circle cx="39.5" cy="30" r="2.2" fill="${c2}"/>`;
    case 'puffball':
      return `<ellipse cx="22" cy="48" rx="8" ry="4.5" fill="${c2}"/><ellipse cx="42" cy="48" rx="8" ry="4.5" fill="${c2}"/><circle cx="32" cy="33" r="17" fill="${c1}"/><ellipse cx="22" cy="36" rx="3.5" ry="2" fill="${c2}" opacity="0.65"/><ellipse cx="42" cy="36" rx="3.5" ry="2" fill="${c2}" opacity="0.65"/><ellipse cx="27" cy="30" rx="2.4" ry="4.5" fill="#020617"/><ellipse cx="37" cy="30" rx="2.4" ry="4.5" fill="#020617"/><circle cx="27" cy="28" r="1.2" fill="#fff"/><circle cx="37" cy="28" r="1.2" fill="#fff"/>`;
    case 'jester':
      return `<path d="M14 26 L20 12 L32 22 L44 12 L50 26 Z" fill="${c1}"/><circle cx="20" cy="12" r="3.5" fill="${c2}"/><circle cx="44" cy="12" r="3.5" fill="${c3}"/><circle cx="32" cy="37" r="14" fill="#0f172a" stroke="${c1}" stroke-width="2.5"/><circle cx="26" cy="35" r="2.8" fill="${c3}"/><circle cx="38" cy="35" r="2.8" fill="${c2}"/><path d="M26 42 Q32 47 38 42" stroke="${c1}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    case 'rocker':
      return `<polygon points="15,28 20,12 28,22 32,10 38,22 46,14 49,28" fill="${c1}"/><circle cx="32" cy="37" r="14" fill="#fde68a"/><rect x="20" y="32" width="24" height="7" rx="3" fill="#020617" stroke="${c2}" stroke-width="1.8"/><path d="M27 44 Q32 47 37 44" stroke="#020617" stroke-width="2.2" fill="none"/>`;
    case 'skater':
      return `<path d="M18 28 C18 16 46 16 46 28 Z" fill="${c1}"/><rect x="10" y="25" width="38" height="4.5" rx="2" fill="${c2}"/><circle cx="32" cy="38" r="13" fill="#fde68a"/><circle cx="27" cy="36" r="2.4" fill="#020617"/><circle cx="37" cy="36" r="2.4" fill="#020617"/><path d="M27 42 Q32 46 37 42" stroke="#020617" stroke-width="2" fill="none"/>`;
    case 'diva':
      return `<circle cx="32" cy="28" r="20" fill="${c1}"/><circle cx="32" cy="36" r="13" fill="#fde68a"/><circle cx="27" cy="34" r="3.5" fill="${c2}" stroke="#020617" stroke-width="1.5"/><circle cx="37" cy="34" r="3.5" fill="${c2}" stroke="#020617" stroke-width="1.5"/><path d="M28 42 Q32 45 36 42" stroke="#f43f5e" stroke-width="2.4" fill="none"/>`;
    case 'chef':
      return `<circle cx="23" cy="18" r="7" fill="${c1}"/><circle cx="32" cy="15" r="8" fill="${c1}"/><circle cx="41" cy="18" r="7" fill="${c1}"/><rect x="19" y="21" width="26" height="7" fill="${c1}"/><circle cx="32" cy="39" r="13" fill="#fde68a"/><circle cx="27" cy="37" r="2.3" fill="#020617"/><circle cx="37" cy="37" r="2.3" fill="#020617"/><path d="M26 43 Q32 47 38 43" stroke="${c2}" stroke-width="2.4" fill="none"/>`;
    case 'gamer':
      return `<path d="M15 36 V30 A17 17 0 0 1 49 30 V36" stroke="${c1}" stroke-width="4" fill="none"/><rect x="12" y="30" width="6" height="12" rx="3" fill="${c2}"/><rect x="46" y="30" width="6" height="12" rx="3" fill="${c2}"/><circle cx="32" cy="36" r="13" fill="#0f172a" stroke="${c1}" stroke-width="2"/><rect x="22" y="31" width="20" height="7" rx="3" fill="${c1}"/><circle cx="27" cy="34.5" r="2" fill="#020617"/><circle cx="37" cy="34.5" r="2" fill="#020617"/>`;
    case 'astro':
      return `<circle cx="32" cy="33" r="19" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><ellipse cx="32" cy="33" rx="13" ry="10" fill="#0f172a" stroke="${c3}" stroke-width="2"/><ellipse cx="27" cy="29" rx="4" ry="2" fill="#fff" opacity="0.6"/><circle cx="28" cy="34" r="2" fill="#34d399"/><circle cx="36" cy="34" r="2" fill="#34d399"/>`;
    case 'detective':
      return `<ellipse cx="32" cy="25" rx="22" ry="5" fill="${c1}"/><path d="M19 25 L23 14 H41 L45 25 Z" fill="${c1}"/><rect x="21" y="21" width="22" height="3.5" fill="${c2}"/><circle cx="32" cy="39" r="12" fill="#fde68a"/><circle cx="27" cy="37" r="2.2" fill="#020617"/><circle cx="37" cy="37" r="2.2" fill="#020617"/>`;
    case 'crt':
      return `<rect x="14" y="16" width="36" height="28" rx="6" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><rect x="19" y="21" width="26" height="18" rx="3" fill="#090d16"/><circle cx="27" cy="29" r="2.5" fill="${c2}"/><circle cx="37" cy="29" r="2.5" fill="${c2}"/><path d="M28 34 Q32 37 36 34" stroke="${c3}" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="24" y="45" width="16" height="4" rx="2" fill="${c1}"/>`;
    case 'cab':
      return `<rect x="18" y="12" width="28" height="40" rx="5" fill="${c1}" stroke="${c2}" stroke-width="2"/><rect x="22" y="18" width="20" height="14" rx="2" fill="#090d16"/><circle cx="28" cy="25" r="2" fill="${c3}"/><circle cx="36" cy="25" r="2" fill="${c3}"/><circle cx="26" cy="39" r="2.5" fill="${c2}"/><circle cx="37" cy="39" r="2" fill="#f43f5e"/><circle cx="41" cy="39" r="2" fill="${c3}"/>`;
    case 'boombox':
      return `<path d="M22 22 V15 H42 V22" stroke="${c2}" stroke-width="3" fill="none"/><rect x="12" y="22" width="40" height="24" rx="5" fill="${c1}" stroke="${c2}" stroke-width="2"/><circle cx="22" cy="34" r="6" fill="#090d16" stroke="${c3}" stroke-width="2"/><circle cx="42" cy="34" r="6" fill="#090d16" stroke="${c3}" stroke-width="2"/><rect x="29" y="28" width="6" height="6" rx="1" fill="${c2}"/>`;
    case 'drone':
      return `<line x1="12" y1="22" x2="24" y2="22" stroke="${c2}" stroke-width="3" stroke-linecap="round"/><line x1="40" y1="22" x2="52" y2="22" stroke="${c2}" stroke-width="3" stroke-linecap="round"/><rect x="18" y="25" width="28" height="18" rx="9" fill="${c1}" stroke="${c2}" stroke-width="2"/><circle cx="32" cy="34" r="5" fill="#090d16"/><circle cx="32" cy="34" r="2.6" fill="${c2}"/>`;
    case 'gamepad':
      return `<rect x="12" y="22" width="40" height="22" rx="11" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><path d="M22 29 V37 M18 33 H26" stroke="${c2}" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="31" r="2.5" fill="${c3}"/><circle cx="45" cy="35" r="2.5" fill="#fbbf24"/>`;
    case 'dino':
      return `<rect x="24" y="14" width="22" height="16" rx="4" fill="${c1}"/><rect x="18" y="28" width="20" height="18" rx="4" fill="${c1}"/><rect x="12" y="34" width="8" height="6" rx="2" fill="${c2}"/><circle cx="38" cy="20" r="2.5" fill="#020617"/><rect x="20" y="45" width="5" height="6" rx="2" fill="${c2}"/><rect x="31" y="45" width="5" height="6" rx="2" fill="${c2}"/>`;
    case 'dragon':
      return `<polygon points="12,26 20,10 29,22" fill="${c2}"/><polygon points="52,26 44,10 35,22" fill="${c2}"/><path d="M16 44 C14 26 22 18 32 18 C42 18 50 26 48 44 L32 52 Z" fill="${c1}" stroke="${c3}" stroke-width="2"/><polygon points="24,30 29,33 24,35" fill="#fef08a"/><polygon points="40,30 35,33 40,35" fill="#fef08a"/><path d="M26 42 L32 45 L38 42" stroke="${c2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    case 'phoenix':
      return `<path d="M8 31 Q20 14 32 28 Q44 14 56 31 Q44 43 32 37 Q20 43 8 31 Z" fill="${c1}"/><circle cx="32" cy="31" r="12" fill="${c2}" stroke="${c3}" stroke-width="2"/><polygon points="29,34 35,34 32,41" fill="#ea580c"/><circle cx="28" cy="29" r="2.2" fill="#020617"/><circle cx="36" cy="29" r="2.2" fill="#020617"/>`;
    case 'kitsune':
      return `<polygon points="14,30 18,10 30,22" fill="${c2}"/><polygon points="50,30 46,10 34,22" fill="${c2}"/><polygon points="16,30 32,50 48,30 32,18" fill="${c1}" stroke="${c2}" stroke-width="2"/><circle cx="26" cy="31" r="2.5" fill="#020617"/><circle cx="38" cy="31" r="2.5" fill="#020617"/><polygon points="32,21 35,26 32,29 29,26" fill="${c3}"/>`;
    case 'unicorn':
      return `<polygon points="32,7 36,21 28,21" fill="#fde047"/><polygon points="18,24 22,14 28,22" fill="${c2}"/><polygon points="46,24 42,14 36,22" fill="${c2}"/><circle cx="32" cy="35" r="15" fill="${c1}" stroke="${c2}" stroke-width="2"/><circle cx="26" cy="33" r="2.5" fill="#020617"/><circle cx="38" cy="33" r="2.5" fill="#020617"/><ellipse cx="32" cy="41" rx="7" ry="4" fill="${c2}" opacity="0.5"/>`;
    case 'lion':
      return `<circle cx="32" cy="33" r="20" fill="${c2}" stroke="${c1}" stroke-width="3" stroke-dasharray="6 3"/><circle cx="32" cy="34" r="13" fill="${c1}"/><ellipse cx="32" cy="40" rx="7" ry="5" fill="${c3}"/><circle cx="27" cy="32" r="2.4" fill="#020617"/><circle cx="37" cy="32" r="2.4" fill="#020617"/><polygon points="30,37 34,37 32,40" fill="#020617"/>`;
    case 'golem':
      return `<polygon points="32,11 49,21 49,43 32,53 15,43 15,21" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><polygon points="32,22 41,32 32,42 23,32" fill="${c3}"/><circle cx="32" cy="32" r="3.5" fill="#ffffff"/>`;
  }
}

function renderAddon(addon: EditionDef['addon']): string {
  switch (addon) {
    case 'blush':
      return `<circle cx="19" cy="38" r="3" fill="#fb7185" opacity="0.55"/><circle cx="45" cy="38" r="3" fill="#fb7185" opacity="0.55"/>`;
    case 'retro':
      return `<rect x="8" y="8" width="4" height="4" fill="#22d3ee"/><rect x="52" y="10" width="4" height="4" fill="#34d399"/>`;
    case 'shades':
      return `<rect x="19" y="28" width="11" height="6" rx="2" fill="#020617" stroke="#34d399" stroke-width="1.5"/><rect x="34" y="28" width="11" height="6" rx="2" fill="#020617" stroke="#34d399" stroke-width="1.5"/><line x1="30" y1="31" x2="34" y2="31" stroke="#34d399" stroke-width="1.5"/>`;
    case 'frost':
      return `<circle cx="12" cy="14" r="2.5" fill="#e0f2fe"/><circle cx="52" cy="18" r="2" fill="#7dd3fc"/><circle cx="50" cy="48" r="2.5" fill="#bae6fd"/>`;
    case 'magma':
      return `<circle cx="13" cy="16" r="2.5" fill="#fde047"/><circle cx="51" cy="15" r="3" fill="#f97316"/><circle cx="12" cy="47" r="2" fill="#fb7185"/>`;
    case 'shadow':
      return `<circle cx="32" cy="32" r="26" fill="none" stroke="#818cf8" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.7"/>`;
    case 'cosmic':
      return `<circle cx="32" cy="32" r="27" fill="none" stroke="#c084fc" stroke-width="1.5" opacity="0.6"/><polygon points="12,12 14,16 18,16 15,19 16,23 12,20 8,23 9,19 6,16 10,16" fill="#fde047"/><circle cx="52" cy="16" r="2.5" fill="#38bdf8"/>`;
    case 'gold':
      return `<polygon points="22,15 25,7 32,12 39,7 42,15" fill="#fde047" stroke="#b45309" stroke-width="1.2"/><circle cx="12" cy="16" r="2" fill="#fef08a"/><circle cx="52" cy="18" r="2.2" fill="#fde047"/>`;
    case 'holo':
      return `<ellipse cx="32" cy="9" rx="12" ry="3" fill="none" stroke="#fef08a" stroke-width="2"/><polygon points="10,20 13,24 10,28 7,24" fill="#38bdf8"/><polygon points="54,18 57,22 54,26 51,22" fill="#f472b6"/><polygon points="52,46 55,50 52,54 49,50" fill="#34d399"/>`;
    default:
      return '';
  }
}

function buildCatalog(): ArcadeSprite[] {
  const list: ArcadeSprite[] = [];
  let num = 1;
  for (const base of BASE_CHARACTERS) {
    for (const ed of EDITIONS) {
      const [c1, c2, c3] = ed.override ?? [base.primary, base.secondary, base.belly];
      const id = `${base.series}-${base.slug}-${ed.slug}`;
      const name = `${ed.prefix}${base.name}`;
      const svgInner = `${renderShape(base.shape, c1, c2, c3)}${renderAddon(ed.addon)}`;
      list.push({
        id,
        number: num++,
        name,
        baseName: base.name,
        edition: ed.label,
        series: base.series,
        rarity: ed.rarity,
        color: c1,
        accent: c2,
        tagline: `${ed.label} Edition — ${base.note}`,
        svgInner,
      });
    }
  }
  return list;
}

export const ARCADE_SPRITES: readonly ArcadeSprite[] = buildCatalog();

const SPRITE_MAP = new Map<string, ArcadeSprite>(ARCADE_SPRITES.map((s) => [s.id, s]));

// Backwards-compatible aliases for earlier 20-sprite unlocks
const LEGACY_ALIASES: Record<string, string> = {
  'neon-slime': 'aliens-star-slime-classic',
  'pixel-duck': 'toons-dizzy-bird-classic',
  'byte-frog': 'aliens-astro-frog-classic',
  'crt-buddy': 'bots-crt-buddy-classic',
  'spark-moth': 'aliens-void-moth-classic',
  'cube-crab': 'ocean-hermit-crab-classic',
  'glow-shroom': 'aliens-moon-blob-pastel',
  'turbo-snail': 'ocean-sea-turtle-neon',
  'cyber-cat': 'bots-mecha-cat-neon',
  'laser-fox': 'mythic-ember-fox-neon',
  'astro-otter': 'pop-astronaut-ace-classic',
  'synth-owl': 'mythic-moon-owl-classic',
  'plasma-squid': 'aliens-quasar-squid-classic',
  'mecha-bee': 'bots-neon-drone-classic',
  'holo-ghost': 'legends-pixel-phantom-cosmic',
  'void-knight': 'legends-time-knight-shadow',
  'volt-kitsune': 'mythic-frost-kitsune-classic',
  'star-golem': 'mythic-crystal-golem-classic',
  'emerald-dragon': 'mythic-emerald-dragon-gold',
  'cosmic-phoenix': 'mythic-cosmic-phoenix-holo',
};

export function getSpriteById(id?: string | null): ArcadeSprite | undefined {
  if (!id) return undefined;
  const direct = SPRITE_MAP.get(id);
  if (direct) return direct;
  const alias = LEGACY_ALIASES[id];
  return alias ? SPRITE_MAP.get(alias) : undefined;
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

  const scoped = seriesId === 'all' ? ARCADE_SPRITES : ARCADE_SPRITES.filter((s) => s.series === seriesId);
  const pool = scoped.filter((s) => s.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? scoped[0] ?? ARCADE_SPRITES[0];
}
