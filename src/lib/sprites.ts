export type SpriteRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type SpriteMotion = 'bob' | 'hop' | 'glide' | 'groove';
export type SpritePersonalityId =
  | 'hyper'
  | 'chill'
  | 'mischievous'
  | 'shy'
  | 'showoff'
  | 'foodie'
  | 'dreamer'
  | 'loyal';

export type SpriteTrait =
  | 'climber'
  | 'sports_fan'
  | 'gamer'
  | 'playful'
  | 'rebel'
  | 'chill'
  | 'musician'
  | 'social';

export interface SpriteTraitMeta {
  id: SpriteTrait;
  label: string;
  badgeClass: string;
  accent: string;
}

export const TRAIT_META: Record<SpriteTrait, SpriteTraitMeta> = {
  climber: {
    id: 'climber',
    label: 'Climber',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/18 text-emerald-200',
    accent: '#34d399',
  },
  sports_fan: {
    id: 'sports_fan',
    label: 'Sports Fan',
    badgeClass: 'border-sky-400/45 bg-sky-500/18 text-sky-200',
    accent: '#38bdf8',
  },
  gamer: {
    id: 'gamer',
    label: 'Gamer',
    badgeClass: 'border-violet-400/45 bg-violet-500/18 text-violet-200',
    accent: '#a78bfa',
  },
  playful: {
    id: 'playful',
    label: 'Playful',
    badgeClass: 'border-amber-400/45 bg-amber-500/18 text-amber-200',
    accent: '#fbbf24',
  },
  rebel: {
    id: 'rebel',
    label: 'Rebel',
    badgeClass: 'border-rose-400/45 bg-rose-500/18 text-rose-200',
    accent: '#fb7185',
  },
  chill: {
    id: 'chill',
    label: 'Chill',
    badgeClass: 'border-cyan-400/45 bg-cyan-500/18 text-cyan-200',
    accent: '#22d3ee',
  },
  musician: {
    id: 'musician',
    label: 'Musician',
    badgeClass: 'border-fuchsia-400/45 bg-fuchsia-500/18 text-fuchsia-200',
    accent: '#e879f9',
  },
  social: {
    id: 'social',
    label: 'Social',
    badgeClass: 'border-pink-400/45 bg-pink-500/18 text-pink-200',
    accent: '#f472b6',
  },
};

export type CarriedItemId =
  | 'tv'
  | 'game_console'
  | 'soccer_ball'
  | 'football'
  | 'chalk'
  | 'cigarette'
  | 'boombox'
  | 'skateboard'
  | 'snack';

export interface CarriedItemMeta {
  id: CarriedItemId;
  label: string;
  icon: string;
  accent: string;
}

export const CARRIED_ITEM_META: Record<CarriedItemId, CarriedItemMeta> = {
  tv: { id: 'tv', label: 'Mini TV', icon: '📺', accent: '#38bdf8' },
  game_console: { id: 'game_console', label: 'Console', icon: '🎮', accent: '#a855f7' },
  soccer_ball: { id: 'soccer_ball', label: 'Soccer Ball', icon: '⚽', accent: '#34d399' },
  football: { id: 'football', label: 'Football', icon: '🏈', accent: '#f97316' },
  chalk: { id: 'chalk', label: 'Chalk', icon: '🖍️', accent: '#fde047' },
  cigarette: { id: 'cigarette', label: 'Smoke', icon: '💨', accent: '#cbd5e1' },
  boombox: { id: 'boombox', label: 'Boombox', icon: '📻', accent: '#f472b6' },
  skateboard: { id: 'skateboard', label: 'Skateboard', icon: '🛹', accent: '#fb7185' },
  snack: { id: 'snack', label: 'Snack', icon: '🍪', accent: '#fbbf24' },
};

const ALL_TRAITS: readonly SpriteTrait[] = [
  'climber',
  'sports_fan',
  'gamer',
  'playful',
  'rebel',
  'chill',
  'musician',
  'social',
];

const GENERAL_CARRIED_ITEMS: readonly CarriedItemId[] = [
  'tv',
  'game_console',
  'soccer_ball',
  'football',
  'chalk',
  'boombox',
  'skateboard',
  'snack',
];

export interface SpritePersonalityMeta {
  id: SpritePersonalityId;
  label: string;
  vibe: string;
  badgeClass: string;
  accent: string;
  speedMult: number;
}

export const PERSONALITY_META: Record<SpritePersonalityId, SpritePersonalityMeta> = {
  hyper: {
    id: 'hyper',
    label: 'Hyper',
    vibe: 'Zooms non-stop & challenges everyone',
    badgeClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    accent: '#fb7185',
    speedMult: 1.38,
  },
  chill: {
    id: 'chill',
    label: 'Chill',
    vibe: 'Mellow lounger & cozy vibemaker',
    badgeClass: 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200',
    accent: '#22d3ee',
    speedMult: 0.78,
  },
  mischievous: {
    id: 'mischievous',
    label: 'Mischievous',
    vibe: 'Cheeky prankster & tag instigator',
    badgeClass: 'border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200',
    accent: '#e879f9',
    speedMult: 1.22,
  },
  shy: {
    id: 'shy',
    label: 'Shy',
    vibe: 'Gentle sweetheart who loves quiet pets',
    badgeClass: 'border-pink-300/50 bg-pink-500/20 text-pink-100',
    accent: '#f9a8d4',
    speedMult: 0.86,
  },
  showoff: {
    id: 'showoff',
    label: 'Showoff',
    vibe: 'Spotlight star, DJ ace & totem stacker',
    badgeClass: 'border-amber-400/55 bg-amber-500/20 text-amber-200',
    accent: '#fbbf24',
    speedMult: 1.15,
  },
  foodie: {
    id: 'foodie',
    label: 'Foodie',
    vibe: 'First to every snack & campfire s’more',
    badgeClass: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
    accent: '#fb923c',
    speedMult: 1.05,
  },
  dreamer: {
    id: 'dreamer',
    label: 'Dreamer',
    vibe: 'Stargazer lost in cosmic daydreams',
    badgeClass: 'border-violet-400/50 bg-violet-500/20 text-violet-200',
    accent: '#a78bfa',
    speedMult: 0.88,
  },
  loyal: {
    id: 'loyal',
    label: 'Loyal',
    vibe: 'Best buddy who shares gift coins & cheers',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200',
    accent: '#34d399',
    speedMult: 1.08,
  },
};

const PERSONALITY_IDS: readonly SpritePersonalityId[] = [
  'hyper',
  'chill',
  'mischievous',
  'shy',
  'showoff',
  'foodie',
  'dreamer',
  'loyal',
];

const FAVORITE_ITEMS_BY_SERIES: Record<SpriteSeriesId, readonly string[]> = {
  ocean: ['Glowing Sea Pearl', 'Bubble Wand', 'Kelp Smoothie', 'Mini Surfboard', 'Golden Clam Shell'],
  pets: ['Squeaky Star Plush', 'Honey Waffle', 'Velvet Cushion', 'Golden Tennis Ball', 'Warm Knit Scarf'],
  aliens: ['Moon Cheese Cube', 'Mini UFO Remote', 'Stardust Soda', 'Gravity Yo-Yo', 'Cosmic Kazoo'],
  toons: ['Giant Rubber Mallet', 'Cream Pie Tin', 'Springy Sneakers', 'Pocket Trumpet', 'Acme Confetti Cannon'],
  legends: ['Lucky Arcade Quarter', 'Golden Joystick', '8-Bit Cartridge', '1-Up Mushroom Cap', 'High-Score Trophy'],
  pop: ['Vinyl Synth Record', 'Neon Boombox', 'Pixel Skate Deck', 'Autograph Sharpie', 'VIP Backstage Pass'],
  bots: ['RGB Mechanical Keycap', 'Overclock Battery', 'Holo Floppy Disk', 'Thermal Paste Shake', 'Laser Pointer'],
  mythic: ['Starlight Compass', 'Phoenix Feather Quill', 'Crystal Prism Shard', 'Ancient Spell Scroll', 'Moonstone Amulet'],
  snacks: ['Strawberry Boba', 'Extra-Crispy Ramen Cup', 'Rainbow Donut', 'Toasted S’more Stick', 'Matcha Parfait'],
  dinos: ['Glowing Amber Gem', 'Volcano Hot Sauce', 'Prehistoric Leaf Wrap', 'Meteor Pebble', 'Fossil Drumstick'],
  fantasy: ['Mana Potion Flask', 'Lucky d20 Die', 'Mini Treasure Chest', 'Guild Tavern Mug', 'Enchanted Lantern'],
  club: ['Founding Hologram Pin', 'Golden VIP Ticket', 'Friday Drop Confetti', 'Starburst Shades', 'Prism Crown Polish'],
};

const ORIGIN_SPOTS: Record<SpriteSeriesId, readonly string[]> = {
  ocean: ['a sunlit tide pool beneath the boardwalk', 'the sunken arcade reef', 'a bioluminescent coral cavern'],
  pets: ['a cozy corner behind the prize counter', 'a sunbeam next to the campfire', 'a velvet cushion in the arcade lounge'],
  aliens: ['an orbiting neon nebula', 'a glowing crater near Starlight Station', 'a saucer parked behind the roof sign'],
  toons: ['a Saturday-morning inkwell', 'a runaway spring-loaded prize box', 'the slapstick backlot of VibeArcade'],
  legends: ['a glowing 1984 arcade motherboard', 'Level 99 of a forgotten cartridge', 'a secret warp pipe behind Stacker Tower'],
  pop: ['a rooftop synthwave studio', 'the front row of a midnight concert', 'a freshly opened Friday vinyl crate'],
  bots: ['a glowing CRT repair bench', 'the overclocked server rack', 'a spare-parts tray inside the claw machine'],
  mythic: ['an astral crystal spire', 'the hidden aurora above Cozy Meadow', 'a moonlit sanctuary older than the boardwalk'],
  snacks: ['the midnight boardwalk food truck', 'a steaming boba shop window', 'the warm glow of a marshmallow campfire'],
  dinos: ['a lush neon fern valley', 'a crystal-lined volcano ridge', 'an amber fossil awakened by arcade music'],
  fantasy: ['the cozy candlelit guild tavern', 'a hidden chest inside a pixel dungeon', 'an alchemist’s glowing potion shelf'],
  club: ['the exclusive Friday Drop vault', 'a holographic laser beam at midnight', 'the center spotlight of the main stage'],
};

const PERSONALITY_QUIRKS: Record<SpritePersonalityId, readonly string[]> = {
  hyper: ['never walks when it can triple-hop', 'challenges every passerby to beat its high score', 'vibrates whenever music starts'],
  chill: ['turns any quiet corner into an instant nap zone', 'hums slow lo-fi melodies all afternoon', 'keeps everyone calm during boss waves'],
  mischievous: ['loves sneaking up for surprise tag chases', 'occasionally rearranges shiny coins when nobody looks', 'always has a cheeky grin ready'],
  shy: ['peeks out gently until you offer a pat on the head', 'collects tiny sparkles to gift to close friends', 'blushes brightly whenever cheered on'],
  showoff: ['always aims for the DJ decks or top of a totem stack', 'strikes a victory pose after every single jump', 'lives for dance party spotlights'],
  foodie: ['can spot a dropped treat from across the entire biome', 'insists every campfire session needs extra marshmallows', 'grades every hangout by snack quality'],
  dreamer: ['spends hours counting shooting stars and floating bubbles', 'writes tiny wishes on glowing petals', 'swears the constellations spell out secret cheat codes'],
  loyal: ['never leaves a fellow sprite hanging out alone', 'loves cheering friends on and dropping lucky gift coins', 'memorizes everyone else’s favorite hangout spot'],
};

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
  propLabel: string;
  series: SpriteSeriesId;
  rarity: SpriteRarity;
  motion: SpriteMotion;
  color: string;
  accent: string;
  tagline: string;
  personality: SpritePersonalityId;
  traits: readonly SpriteTrait[];
  carriedItems: readonly CarriedItemId[];
  favoriteItem: string;
  backstory: string;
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
    tagline: 'Axolotls, narwhals, sharks, mantas, crabs & sea dragons.',
    accent: '#22d3ee',
    biome: 'reef',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200',
  },
  {
    id: 'pets',
    name: 'Cats & Dogs',
    shortName: 'Pets',
    tagline: 'Corgis, shibes, tabbies, pugs, huskies & fluffy companions.',
    accent: '#fb923c',
    biome: 'meadow',
    badgeClass: 'border-orange-400/35 bg-orange-500/12 text-orange-200',
  },
  {
    id: 'aliens',
    name: 'Cosmic Aliens',
    shortName: 'Aliens',
    tagline: 'UFO pilots, martians, star slimes, void moths & space buds.',
    accent: '#a855f7',
    biome: 'space',
    badgeClass: 'border-violet-400/35 bg-violet-500/12 text-violet-200',
  },
  {
    id: 'toons',
    name: 'Toon Chaos',
    shortName: 'Toons',
    tagline: 'Slapstick hares, anvil ducks, coyotes, bears & cartoon pals.',
    accent: '#facc15',
    biome: 'arcade',
    badgeClass: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
  },
  {
    id: 'legends',
    name: 'Arcade Legends',
    shortName: 'Legends',
    tagline: 'Retro jumpers, speedsters, pixel ghosts & cabinet icons.',
    accent: '#34d399',
    biome: 'arcade',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
  },
  {
    id: 'pop',
    name: 'Pop Archetypes',
    shortName: 'Pop',
    tagline: 'Guitar shredders, DJs, skaters, chefs & astronauts.',
    accent: '#fb7185',
    biome: 'arcade',
    badgeClass: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
  },
  {
    id: 'bots',
    name: 'Cyber Bots',
    shortName: 'Bots',
    tagline: 'CRT monitors, mecha cats, tape decks, drones & rovers.',
    accent: '#38bdf8',
    biome: 'space',
    badgeClass: 'border-sky-400/35 bg-sky-500/12 text-sky-200',
  },
  {
    id: 'mythic',
    name: 'Mythic Beasts',
    shortName: 'Mythic',
    tagline: 'Dragons, phoenixes, kitsunes, griffins, golems & kirins.',
    accent: '#e879f9',
    biome: 'meadow',
    badgeClass: 'border-fuchsia-400/35 bg-fuchsia-500/12 text-fuchsia-200',
  },
  {
    id: 'snacks',
    name: 'Snack Squad',
    shortName: 'Snacks',
    tagline: 'Boba bears, ramen bowls, pizza slices, tacos, burgers & sushi.',
    accent: '#f472b6',
    biome: 'arcade',
    badgeClass: 'border-pink-400/35 bg-pink-500/12 text-pink-200',
  },
  {
    id: 'dinos',
    name: 'Dino & Kaiju',
    shortName: 'Dinos',
    tagline: 'T-Rexes, stegos, triceratops, pterodactyls & neon kaijus.',
    accent: '#4ade80',
    biome: 'meadow',
    badgeClass: 'border-green-400/35 bg-green-500/12 text-green-200',
  },
  {
    id: 'fantasy',
    name: 'Pocket Guild',
    shortName: 'Guild',
    tagline: 'Paladins, archmages, mimics, fairies, bards & potion slimes.',
    accent: '#818cf8',
    biome: 'meadow',
    badgeClass: 'border-indigo-400/35 bg-indigo-500/12 text-indigo-200',
  },
  {
    id: 'club',
    name: 'Weekly Drops',
    shortName: 'Drops',
    tagline: 'Fresh Friday showcase sprites — 100% free to hunt & collect.',
    accent: '#fbbf24',
    biome: 'space',
    badgeClass: 'border-amber-300/45 bg-amber-400/15 text-amber-100',
  },
];

// 60+ Distinct Character Silhouettes so every creature looks authentically itself!
type ShapeId =
  | 'axolotl'
  | 'shark'
  | 'octo'
  | 'narwhal'
  | 'jelly'
  | 'turtle'
  | 'penguin'
  | 'puffer'
  | 'crab'
  | 'manta'
  | 'starfish'
  | 'seahorse'
  | 'corgi'
  | 'shiba'
  | 'cat'
  | 'pug'
  | 'husky'
  | 'frenchie'
  | 'wiener'
  | 'pom'
  | 'alien'
  | 'saucer'
  | 'slime'
  | 'frog'
  | 'moth'
  | 'cyclops'
  | 'saturn'
  | 'hare'
  | 'duck'
  | 'coyote'
  | 'bear'
  | 'pig'
  | 'mouse'
  | 'owl'
  | 'jumper'
  | 'speedster'
  | 'spark'
  | 'block'
  | 'ghost'
  | 'knight'
  | 'chomper'
  | 'shroom'
  | 'invader'
  | 'rocker'
  | 'dj'
  | 'chef'
  | 'astro'
  | 'skater'
  | 'sneaker'
  | 'crt'
  | 'mechcat'
  | 'drone'
  | 'cassette'
  | 'floppy'
  | 'tank'
  | 'dragon'
  | 'phoenix'
  | 'kitsune'
  | 'golem'
  | 'hydra'
  | 'boba'
  | 'ramen'
  | 'taco'
  | 'donut'
  | 'sushi'
  | 'pizza'
  | 'bao'
  | 'waffle'
  | 'onigiri'
  | 'cone'
  | 'burger'
  | 'croissant'
  | 'soda'
  | 'chili'
  | 'trex'
  | 'stego'
  | 'kaiju'
  | 'trike'
  | 'ptero'
  | 'bronto'
  | 'mammoth'
  | 'mage'
  | 'mimic'
  | 'fairy'
  | 'potion'
  | 'goblin'
  | 'deer'
  | 'starlord';

type EyeStyle =
  | 'sparkle'
  | 'happy'
  | 'wink'
  | 'stars'
  | 'hearts'
  | 'cool'
  | 'hero'
  | 'pixel'
  | 'wide'
  | 'side'
  | 'sleepy'
  | 'neon';

type MouthStyle =
  | 'smile'
  | 'cat'
  | 'fang'
  | 'grin'
  | 'tongue'
  | 'wow'
  | 'smirk'
  | 'whistle'
  | 'tiny'
  | 'stache';

type PatternStyle =
  | 'none'
  | 'stripes'
  | 'spots'
  | 'stars'
  | 'bolt'
  | 'heart'
  | 'checker'
  | 'galaxy'
  | 'diamond'
  | 'scales'
  | 'circuit';

type BackAddon =
  | 'none'
  | 'cape'
  | 'fairywings'
  | 'dragonwings'
  | 'jetpack'
  | 'angelwings'
  | 'kitsunetail'
  | 'bolttail'
  | 'ring'
  | 'crystals';

type PropId =
  | 'none'
  | 'sword'
  | 'wand'
  | 'gamepad'
  | 'boba'
  | 'guitar'
  | 'shield'
  | 'lantern'
  | 'donut'
  | 'trophy'
  | 'orb'
  | 'flag'
  | 'potion'
  | 'boombox'
  | 'balloon'
  | 'heart';

type AccessoryId =
  | 'none'
  | 'flower'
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
  | 'beret'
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
  hueShift: number;
  satShift: number;
  lightShift: number;
  tintOverride?: [string, string, string];
}

// 20 Distinct Variant Waves — Each shifts the character's OWN unique hue harmoniously (never stamping everyone one color!)
const EDITIONS: readonly EditionDef[] = [
  { id: 'classic', label: 'Classic', prefix: '', rarity: 'common', accessory: 'none', accessoryLabel: 'Signature', hueShift: 0, satShift: 0, lightShift: 0 },
  { id: 'pastel', label: 'Pastel', prefix: 'Pastel', rarity: 'common', accessory: 'flower', accessoryLabel: 'Blossom', hueShift: 18, satShift: -12, lightShift: 15 },
  { id: 'mint', label: 'Sprout', prefix: 'Forest', rarity: 'common', accessory: 'sprout', accessoryLabel: 'Leaf Sprout', hueShift: 44, satShift: 4, lightShift: 4 },
  { id: 'sunset', label: 'Sunset', prefix: 'Sunset', rarity: 'common', accessory: 'pin', accessoryLabel: 'Star Pin', hueShift: -28, satShift: 12, lightShift: 2 },
  { id: 'retro', label: '8-Bit', prefix: 'Retro', rarity: 'common', accessory: 'pixels', accessoryLabel: 'Pixel Aura', hueShift: 145, satShift: 6, lightShift: 3 },
  { id: 'berry', label: 'Berry', prefix: 'Berry', rarity: 'common', accessory: 'hearts', accessoryLabel: 'Heart Spark', hueShift: -52, satShift: 14, lightShift: 1 },
  { id: 'neon', label: 'Cyber', prefix: 'Cyber', rarity: 'rare', accessory: 'visor', accessoryLabel: 'Cyber Visor', hueShift: 175, satShift: 22, lightShift: 5 },
  { id: 'frost', label: 'Glacier', prefix: 'Frost', rarity: 'rare', accessory: 'icecrown', accessoryLabel: 'Ice Tiara', hueShift: 195, satShift: 5, lightShift: 14 },
  { id: 'magma', label: 'Volcanic', prefix: 'Magma', rarity: 'rare', accessory: 'horns', accessoryLabel: 'Ember Horns', hueShift: -135, satShift: 20, lightShift: -2 },
  { id: 'skater', label: 'Street', prefix: 'Street', rarity: 'rare', accessory: 'cap', accessoryLabel: 'Arcade Cap', hueShift: 82, satShift: 10, lightShift: 2 },
  { id: 'beats', label: 'Lo-Fi', prefix: 'Lo-Fi', rarity: 'rare', accessory: 'headphones', accessoryLabel: 'Headphones', hueShift: -88, satShift: 8, lightShift: 4 },
  { id: 'shades', label: 'Chill', prefix: 'Cool', rarity: 'rare', accessory: 'shades', accessoryLabel: 'Neon Shades', hueShift: 112, satShift: 15, lightShift: 4 },
  { id: 'shadow', label: 'Shinobi', prefix: 'Shadow', rarity: 'epic', accessory: 'ninja', accessoryLabel: 'Ninja Band', hueShift: 225, satShift: -10, lightShift: -16 },
  { id: 'arcane', label: 'Arcane', prefix: 'Arcane', rarity: 'epic', accessory: 'wizard', accessoryLabel: 'Wizard Hat', hueShift: 268, satShift: 16, lightShift: 0 },
  { id: 'cosmic', label: 'Nebula', prefix: 'Cosmic', rarity: 'epic', accessory: 'orbit', accessoryLabel: 'Planet Ring', hueShift: -165, satShift: 20, lightShift: -4 },
  { id: 'mecha', label: 'Artist', prefix: 'Studio', rarity: 'epic', accessory: 'beret', accessoryLabel: 'Studio Beret', hueShift: 64, satShift: 12, lightShift: 3 },
  { id: 'gold', label: 'Royal', prefix: 'Golden', rarity: 'legendary', accessory: 'crown', accessoryLabel: 'Gold Crown', hueShift: 35, satShift: 18, lightShift: 6, tintOverride: ['#f59e0b', '#fde68a', '#fffbeb'] },
  { id: 'angel', label: 'Celestial', prefix: 'Celestial', rarity: 'legendary', accessory: 'angel', accessoryLabel: 'Sky Halo', hueShift: 205, satShift: 6, lightShift: 18 },
  { id: 'holo', label: 'Prism', prefix: 'Holo', rarity: 'mythic', accessory: 'holo', accessoryLabel: 'Prism Orbit', hueShift: -118, satShift: 28, lightShift: 8 },
  { id: 'club', label: 'Starburst', prefix: 'Diamond', rarity: 'mythic', accessory: 'clubvip', accessoryLabel: 'Star Crown', hueShift: 158, satShift: 26, lightShift: 10 },
];

const PROPS: readonly { id: PropId; label: string }[] = [
  { id: 'none', label: 'Freehand' },
  { id: 'sword', label: 'Pixel Blade' },
  { id: 'wand', label: 'Star Wand' },
  { id: 'gamepad', label: 'Gamepad' },
  { id: 'boba', label: 'Mini Boba' },
  { id: 'guitar', label: 'Shred Axe' },
  { id: 'shield', label: 'Aegis Shield' },
  { id: 'lantern', label: 'Glow Lantern' },
  { id: 'donut', label: 'Snack Ring' },
  { id: 'trophy', label: 'Gold Cup' },
  { id: 'orb', label: 'Plasma Orb' },
  { id: 'flag', label: 'Win Flag' },
  { id: 'potion', label: 'Elixir Flask' },
  { id: 'boombox', label: 'Boombox' },
  { id: 'balloon', label: 'Star Balloon' },
  { id: 'heart', label: 'Vibe Heart' },
];

const EYE_STYLES: readonly EyeStyle[] = [
  'sparkle', 'happy', 'wink', 'stars', 'hearts', 'cool',
  'hero', 'pixel', 'wide', 'side', 'sleepy', 'neon',
];

const MOUTH_STYLES: readonly MouthStyle[] = [
  'smile', 'cat', 'fang', 'grin', 'tongue', 'wow',
  'smirk', 'whistle', 'tiny', 'stache',
];

const PATTERN_STYLES: readonly PatternStyle[] = [
  'none', 'stripes', 'spots', 'stars', 'bolt', 'heart',
  'checker', 'galaxy', 'diamond', 'scales', 'circuit',
];

const BACK_ADDONS: readonly BackAddon[] = [
  'none', 'cape', 'fairywings', 'dragonwings', 'jetpack',
  'angelwings', 'kitsunetail', 'bolttail', 'ring', 'crystals',
];

// 180 Base Characters — Each species mapped to its OWN authentic shape!
const BASE_CHARACTERS: readonly BaseCharacter[] = [
  // 1. OCEAN & REEF (15 distinct silhouettes)
  { slug: 'axolotl', name: 'Coral Axolotl', series: 'ocean', shape: 'axolotl', motion: 'bob', p1: '#fb7185', p2: '#fda4af', p3: '#fef08a', note: 'Frilly neon reef smiler.' },
  { slug: 'narwhal', name: 'Frost Narwhal', series: 'ocean', shape: 'narwhal', motion: 'bob', p1: '#38bdf8', p2: '#bae6fd', p3: '#fde047', note: 'Unicorn of the arctic tide.' },
  { slug: 'reef-shark', name: 'Reef Shark', series: 'ocean', shape: 'shark', motion: 'glide', p1: '#64748b', p2: '#e2e8f0', p3: '#38bdf8', note: 'Friendly finned arcade cruiser.' },
  { slug: 'octo-dj', name: 'Octo DJ', series: 'ocean', shape: 'octo', motion: 'groove', p1: '#c084fc', p2: '#e9d5ff', p3: '#22d3ee', note: 'Eight arms on the synth deck.' },
  { slug: 'puffer', name: 'Puffer Pop', series: 'ocean', shape: 'puffer', motion: 'bob', p1: '#facc15', p2: '#fef08a', p3: '#fb923c', note: 'Spiky golden reef balloon.' },
  { slug: 'sea-turtle', name: 'Turbo Turtle', series: 'ocean', shape: 'turtle', motion: 'bob', p1: '#10b981', p2: '#6ee7b7', p3: '#38bdf8', note: 'Cruises the kelp highway.' },
  { slug: 'jelly-glow', name: 'Glow Jelly', series: 'ocean', shape: 'jelly', motion: 'glide', p1: '#f472b6', p2: '#fbcfe8', p3: '#67e8f9', note: 'Bioluminescent deep drifter.' },
  { slug: 'orca-pup', name: 'Orca Pup', series: 'ocean', shape: 'shark', motion: 'bob', p1: '#1e293b', p2: '#f8fafc', p3: '#38bdf8', note: 'Tuxedo whale champion.' },
  { slug: 'penguin', name: 'Slide Penguin', series: 'ocean', shape: 'penguin', motion: 'hop', p1: '#334155', p2: '#f8fafc', p3: '#fb923c', note: 'Belly-slides at 60 FPS.' },
  { slug: 'sea-dragon', name: 'Leafy Dragon', series: 'ocean', shape: 'seahorse', motion: 'glide', p1: '#14b8a6', p2: '#5eead4', p3: '#fde047', note: 'Rare tide-pool guardian.' },
  { slug: 'hermit-crab', name: 'Shell Crab', series: 'ocean', shape: 'crab', motion: 'hop', p1: '#f97316', p2: '#fdba74', p3: '#38bdf8', note: 'Side-stepping loot collector.' },
  { slug: 'otter-wave', name: 'Wave Otter', series: 'ocean', shape: 'pom', motion: 'bob', p1: '#b45309', p2: '#fcd34d', p3: '#38bdf8', note: 'Floats with a lucky shell.' },
  { slug: 'manta-ray', name: 'Neon Manta', series: 'ocean', shape: 'manta', motion: 'glide', p1: '#0284c7', p2: '#7dd3fc', p3: '#34d399', note: 'Glides like a stealth wing.' },
  { slug: 'starfish', name: 'Starfish Bud', series: 'ocean', shape: 'starfish', motion: 'bob', p1: '#fb7185', p2: '#fde047', p3: '#fff1f2', note: 'Five-pointed tide superstar.' },
  { slug: 'mantis-shrimp', name: 'Prism Shrimp', series: 'ocean', shape: 'crab', motion: 'hop', p1: '#06b6d4', p2: '#f472b6', p3: '#facc15', note: 'Packs a rainbow sonic punch.' },

  // 2. CATS & DOGS (15 distinct breeds)
  { slug: 'corgi-knight', name: 'Corgi Knight', series: 'pets', shape: 'corgi', motion: 'hop', p1: '#f97316', p2: '#fff7ed', p3: '#fbbf24', note: 'Short legs, unstoppable loaf.' },
  { slug: 'shibe-inu', name: 'Shibe Inu', series: 'pets', shape: 'shiba', motion: 'hop', p1: '#fb923c', p2: '#fef3c7', p3: '#34d399', note: 'Much skill, very high score.' },
  { slug: 'chonk-tabby', name: 'Chonk Tabby', series: 'pets', shape: 'cat', motion: 'hop', p1: '#f59e0b', p2: '#fde68a', p3: '#fb7185', note: 'Naps on warm keyboards.' },
  { slug: 'husky-pup', name: 'Husky Pup', series: 'pets', shape: 'husky', motion: 'hop', p1: '#64748b', p2: '#f1f5f9', p3: '#38bdf8', note: 'Howls whenever you beat a boss.' },
  { slug: 'midnight-cat', name: 'Midnight Cat', series: 'pets', shape: 'cat', motion: 'groove', p1: '#312e81', p2: '#818cf8', p3: '#facc15', note: 'Lucky black cat of the arcade.' },
  { slug: 'pug-boss', name: 'Pug Boss', series: 'pets', shape: 'pug', motion: 'hop', p1: '#d6a36c', p2: '#473628', p3: '#fb7185', note: 'Snorts with pure confidence.' },
  { slug: 'ragdoll', name: 'Ragdoll Kitty', series: 'pets', shape: 'pom', motion: 'bob', p1: '#e2e8f0', p2: '#94a3b8', p3: '#38bdf8', note: 'Flops softly onto high scores.' },
  { slug: 'sphynx-cat', name: 'Sphynx Cat', series: 'pets', shape: 'frenchie', motion: 'groove', p1: '#f4a5a5', p2: '#fbcfe8', p3: '#34d399', note: 'Wrinkly cosmic feline.' },
  { slug: 'golden-pup', name: 'Golden Pup', series: 'pets', shape: 'shiba', motion: 'hop', p1: '#eab308', p2: '#fef08a', p3: '#fb7185', note: 'Always brings back extra coins.' },
  { slug: 'calico-cat', name: 'Calico Cat', series: 'pets', shape: 'cat', motion: 'hop', p1: '#fb923c', p2: '#f8fafc', p3: '#334155', note: 'Three colors of pure luck.' },
  { slug: 'frenchie', name: 'Frenchie Bat', series: 'pets', shape: 'frenchie', motion: 'hop', p1: '#94a3b8', p2: '#e2e8f0', p3: '#f472b6', note: 'Radar ears hear every bonus.' },
  { slug: 'shiba-ninja', name: 'Shiba Ninja', series: 'pets', shape: 'husky', motion: 'groove', p1: '#ef4444', p2: '#fef3c7', p3: '#22d3ee', note: 'Stealthy treat collector.' },
  { slug: 'tuxedo-cat', name: 'Tuxedo Cat', series: 'pets', shape: 'cat', motion: 'groove', p1: '#1e293b', p2: '#f8fafc', p3: '#34d399', note: 'Always dressed for game night.' },
  { slug: 'sausage-dog', name: 'Wiener Dash', series: 'pets', shape: 'wiener', motion: 'hop', p1: '#b45309', p2: '#f59e0b', p3: '#fef08a', note: 'Extra-long combo extender.' },
  { slug: 'pom-cloud', name: 'Cloud Pom', series: 'pets', shape: 'pom', motion: 'bob', p1: '#fde68a', p2: '#fffbeb', p3: '#fb7185', note: '90% fluff, 10% pure speed.' },

  // 3. COSMIC ALIENS (15 distinct cosmic entities)
  { slug: 'saucer-pilot', name: 'Saucer Pilot', series: 'aliens', shape: 'saucer', motion: 'glide', p1: '#34d399', p2: '#a7f3d0', p3: '#38bdf8', note: 'Parks his UFO outside the arcade.' },
  { slug: 'tri-martian', name: 'Tri-Eye Bud', series: 'aliens', shape: 'alien', motion: 'bob', p1: '#84cc16', p2: '#d9f99d', p3: '#a855f7', note: 'Watches three lanes at once.' },
  { slug: 'star-slime', name: 'Star Slime', series: 'aliens', shape: 'slime', motion: 'hop', p1: '#22d3ee', p2: '#a5f3fc', p3: '#fde047', note: 'Bouncy stardust jelly cube.' },
  { slug: 'astro-frog', name: 'Astro Frog', series: 'aliens', shape: 'frog', motion: 'hop', p1: '#4ade80', p2: '#bbf7d0', p3: '#38bdf8', note: 'Leaps across moon craters.' },
  { slug: 'void-moth', name: 'Void Moth', series: 'aliens', shape: 'moth', motion: 'glide', p1: '#a855f7', p2: '#e9d5ff', p3: '#facc15', note: 'Drawn to glowing high scores.' },
  { slug: 'quasar-squid', name: 'Quasar Squid', series: 'aliens', shape: 'octo', motion: 'glide', p1: '#ec4899', p2: '#f9a8d4', p3: '#22d3ee', note: 'Swims through nebula clouds.' },
  { slug: 'nebula-jelly', name: 'Nebula Jelly', series: 'aliens', shape: 'jelly', motion: 'glide', p1: '#818cf8', p2: '#c7d2fe', p3: '#f472b6', note: 'Hums gentle synth chords.' },
  { slug: 'moon-blob', name: 'Moon Mochi', series: 'aliens', shape: 'bao', motion: 'bob', p1: '#e2e8f0', p2: '#f8fafc', p3: '#fbbf24', note: 'Zero-gravity squishy friend.' },
  { slug: 'orbit-orb', name: 'Orbit Cyclops', series: 'aliens', shape: 'cyclops', motion: 'glide', p1: '#f43f5e', p2: '#fda4af', p3: '#38bdf8', note: 'One big eye, zero missed shots.' },
  { slug: 'comet-pup', name: 'Comet Pup', series: 'aliens', shape: 'corgi', motion: 'glide', p1: '#38bdf8', p2: '#e0f2fe', p3: '#facc15', note: 'Leaves a glittering tail.' },
  { slug: 'gravity-cat', name: 'Gravity Cat', series: 'aliens', shape: 'cat', motion: 'glide', p1: '#c084fc', p2: '#f3e8ff', p3: '#34d399', note: 'Floats upside down for fun.' },
  { slug: 'saturn-imp', name: 'Saturn Imp', series: 'aliens', shape: 'saturn', motion: 'bob', p1: '#f59e0b', p2: '#fde68a', p3: '#818cf8', note: 'Spins planetary rings like hoops.' },
  { slug: 'nova-drake', name: 'Nova Drake', series: 'aliens', shape: 'dragon', motion: 'glide', p1: '#fb7185', p2: '#fdba74', p3: '#38bdf8', note: 'Hatched from a shooting star.' },
  { slug: 'solar-bug', name: 'Solar Beetle', series: 'aliens', shape: 'moth', motion: 'bob', p1: '#facc15', p2: '#fef08a', p3: '#fb923c', note: 'Charged by pure sunlight.' },
  { slug: 'prism-gremlin', name: 'Star Gremlin', series: 'aliens', shape: 'goblin', motion: 'hop', p1: '#14b8a6', p2: '#99f6e4', p3: '#f472b6', note: 'Collects shiny space bolts.' },

  // 4. TOON CHAOS (15 slapstick icons)
  { slug: 'loony-hare', name: 'Loony Hare', series: 'toons', shape: 'hare', motion: 'hop', p1: '#94a3b8', p2: '#f8fafc', p3: '#fb923c', note: 'Cheeky slapstick trickster.' },
  { slug: 'anvil-duck', name: 'Anvil Duck', series: 'toons', shape: 'duck', motion: 'hop', p1: '#1e293b', p2: '#facc15', p3: '#fb923c', note: 'Dodges falling cartoon anvils.' },
  { slug: 'road-dasher', name: 'Road Dasher', series: 'toons', shape: 'ptero', motion: 'groove', p1: '#38bdf8', p2: '#818cf8', p3: '#facc15', note: 'Beep-beep turbo desert sprinter.' },
  { slug: 'coyote-acme', name: 'Rocket Coyote', series: 'toons', shape: 'coyote', motion: 'hop', p1: '#b45309', p2: '#fde68a', p3: '#ef4444', note: 'Always strapping on giant rockets.' },
  { slug: 'rubber-cat', name: 'Rubber Cat', series: 'toons', shape: 'cat', motion: 'groove', p1: '#334155', p2: '#f8fafc', p3: '#f43f5e', note: 'Vintage 1930s bouncy hose pal.' },
  { slug: 'stutter-pig', name: 'Bowtie Pig', series: 'toons', shape: 'pig', motion: 'hop', p1: '#f9a8d4', p2: '#fbcfe8', p3: '#ef4444', note: 'That is all, folks!' },
  { slug: 'pie-clown', name: 'Cream Pie Pal', series: 'toons', shape: 'bear', motion: 'hop', p1: '#facc15', p2: '#f43f5e', p3: '#38bdf8', note: 'Master of slapstick comebacks.' },
  { slug: 'boing-roo', name: 'Boing Roo', series: 'toons', shape: 'hare', motion: 'hop', p1: '#d97706', p2: '#fef3c7', p3: '#ef4444', note: 'Boxing gloves and springy jumps.' },
  { slug: 'whistle-bird', name: 'Whistle Bird', series: 'toons', shape: 'duck', motion: 'bob', p1: '#fde047', p2: '#fef9c3', p3: '#fb923c', note: 'Too fast for sneaky cats.' },
  { slug: 'tuba-bear', name: 'Tuba Bear', series: 'toons', shape: 'bear', motion: 'groove', p1: '#92400e', p2: '#fcd34d', p3: '#34d399', note: 'Plays comical brass fanfare.' },
  { slug: 'spring-mouse', name: 'Spring Mouse', series: 'toons', shape: 'mouse', motion: 'hop', p1: '#64748b', p2: '#f8fafc', p3: '#facc15', note: 'Outsmarts giant traps daily.' },
  { slug: 'dizzy-owl', name: 'Dizzy Owl', series: 'toons', shape: 'owl', motion: 'bob', p1: '#a855f7', p2: '#e9d5ff', p3: '#fde047', note: 'Spinning stars around his cap.' },
  { slug: 'zany-fox', name: 'Zany Fox', series: 'toons', shape: 'kitsune', motion: 'groove', p1: '#f97316', p2: '#fff7ed', p3: '#38bdf8', note: 'Pops out of magician hats.' },
  { slug: 'banana-chimp', name: 'Banana Chimp', series: 'toons', shape: 'mouse', motion: 'hop', p1: '#a16207', p2: '#fef08a', p3: '#facc15', note: 'Drops peels behind rivals.' },
  { slug: 'hound-det', name: 'Sleuth Hound', series: 'toons', shape: 'wiener', motion: 'hop', p1: '#ca8a04', p2: '#fef3c7', p3: '#34d399', note: 'Sniffs out secret warp zones.' },

  // 5. ARCADE LEGENDS (15 distinct retro homages)
  { slug: 'mustache-hero', name: 'Red Cap Jumper', series: 'legends', shape: 'jumper', motion: 'hop', p1: '#ef4444', p2: '#3b82f6', p3: '#facc15', note: 'Breaks brick blocks for coins.' },
  { slug: 'turbo-hog', name: 'Turbo Quill', series: 'legends', shape: 'speedster', motion: 'groove', p1: '#2563eb', p2: '#93c5fd', p3: '#ef4444', note: 'Collects golden speed rings.' },
  { slug: 'pocket-volt', name: 'Volt Mouse', series: 'legends', shape: 'spark', motion: 'hop', p1: '#facc15', p2: '#fef08a', p3: '#ef4444', note: 'Tiny electric pocket buddy.' },
  { slug: 'block-crafter', name: 'Voxel Crafter', series: 'legends', shape: 'block', motion: 'hop', p1: '#22d3ee', p2: '#10b981', p3: '#fbbf24', note: 'Mines diamond blocks all night.' },
  { slug: 'dot-chomper', name: 'Dot Chomper', series: 'legends', shape: 'chomper', motion: 'groove', p1: '#facc15', p2: '#fde047', p3: '#f43f5e', note: 'Clears neon mazes nonstop.' },
  { slug: 'pixel-ghost', name: 'Maze Phantom', series: 'legends', shape: 'ghost', motion: 'glide', p1: '#f43f5e', p2: '#fda4af', p3: '#38bdf8', note: 'Chases high scores through corridors.' },
  { slug: 'time-knight', name: 'Emerald Blade', series: 'legends', shape: 'knight', motion: 'hop', p1: '#10b981', p2: '#6ee7b7', p3: '#facc15', note: 'Hero of timeless dungeon quests.' },
  { slug: 'star-puff', name: 'Pink Star Puff', series: 'legends', shape: 'slime', motion: 'bob', p1: '#f472b6', p2: '#fbcfe8', p3: '#facc15', note: 'Floats on a warp star.' },
  { slug: 'barrel-kong', name: 'Barrel Champ', series: 'legends', shape: 'bear', motion: 'hop', p1: '#92400e', p2: '#fcd34d', p3: '#ef4444', note: 'Guards the golden banana hoard.' },
  { slug: 'kart-drift', name: 'Drift Racer', series: 'legends', shape: 'skater', motion: 'groove', p1: '#10b981', p2: '#facc15', p3: '#ef4444', note: 'Sparks blue boost on every turn.' },
  { slug: 'space-invader', name: 'Pixel Invader', series: 'legends', shape: 'invader', motion: 'groove', p1: '#4ade80', p2: '#bbf7d0', p3: '#f472b6', note: 'Classic 1978 cabinet icon.' },
  { slug: 'coin-shroom', name: 'One-Up Cap', series: 'legends', shape: 'shroom', motion: 'hop', p1: '#ef4444', p2: '#f8fafc', p3: '#34d399', note: 'Grants instant extra lives.' },
  { slug: 'cyber-buster', name: 'Mega Blaster', series: 'legends', shape: 'knight', motion: 'groove', p1: '#0284c7', p2: '#7dd3fc', p3: '#facc15', note: 'Charges plasma shots on jump.' },
  { slug: 'whip-hunter', name: 'Crypt Hunter', series: 'legends', shape: 'mage', motion: 'hop', p1: '#6366f1', p2: '#c7d2fe', p3: '#fbbf24', note: 'Clears candlelit castle towers.' },
  { slug: 'tetris-wiz', name: 'Line Dropper', series: 'legends', shape: 'block', motion: 'groove', p1: '#a855f7', p2: '#38bdf8', p3: '#34d399', note: 'Stacks four-line clears cleanly.' },

  // 6. POP ARCHETYPES (15 distinct characters)
  { slug: 'shred-star', name: 'Guitar Shredder', series: 'pop', shape: 'rocker', motion: 'groove', p1: '#f43f5e', p2: '#fda4af', p3: '#facc15', note: 'Drops stadium-shaking solos.' },
  { slug: 'neon-dj', name: 'Neon DJ', series: 'pop', shape: 'dj', motion: 'groove', p1: '#22d3ee', p2: '#a855f7', p3: '#34d399', note: 'Spins synthwave drops till dawn.' },
  { slug: 'skater-kid', name: 'Kickflip Kid', series: 'pop', shape: 'skater', motion: 'hop', p1: '#3b82f6', p2: '#fde047', p3: '#fb7185', note: 'Lands tre-flips over stairs.' },
  { slug: 'master-chef', name: 'Flame Chef', series: 'pop', shape: 'chef', motion: 'hop', p1: '#f8fafc', p2: '#fb923c', p3: '#ef4444', note: 'Cooks 5-star arcade combos.' },
  { slug: 'astro-ace', name: 'Astro Ace', series: 'pop', shape: 'astro', motion: 'glide', p1: '#e2e8f0', p2: '#38bdf8', p3: '#facc15', note: 'Moonwalks across every stage.' },
  { slug: 'pop-diva', name: 'Starlight Diva', series: 'pop', shape: 'starlord', motion: 'groove', p1: '#ec4899', p2: '#f9a8d4', p3: '#fde047', note: 'Sells out pixel arenas.' },
  { slug: 'bboy-spin', name: 'Street B-Boy', series: 'pop', shape: 'skater', motion: 'groove', p1: '#f59e0b', p2: '#fb923c', p3: '#22d3ee', note: 'Headspins on the boombox.' },
  { slug: 'pro-gamer', name: 'Pro Speedrunner', series: 'pop', shape: 'dj', motion: 'groove', p1: '#10b981', p2: '#6ee7b7', p3: '#a855f7', note: 'Frame-perfect world records.' },
  { slug: 'barista', name: 'Latte Artist', series: 'pop', shape: 'boba', motion: 'bob', p1: '#b45309', p2: '#fef3c7', p3: '#34d399', note: 'Pours pixel hearts in foam.' },
  { slug: 'sushi-master', name: 'Sushi Sensei', series: 'pop', shape: 'chef', motion: 'groove', p1: '#ef4444', p2: '#f8fafc', p3: '#10b981', note: 'Lightning-fast sashimi slices.' },
  { slug: 'graffiti-pro', name: 'Spray Artist', series: 'pop', shape: 'rocker', motion: 'hop', p1: '#a855f7', p2: '#22d3ee', p3: '#facc15', note: 'Paints glowing murals.' },
  { slug: 'vinyl-king', name: 'Vinyl Collector', series: 'pop', shape: 'cassette', motion: 'groove', p1: '#6366f1', p2: '#e2e8f0', p3: '#fb7185', note: 'Crates full of rare soundtracks.' },
  { slug: 'sneaker-vip', name: 'Hype Sneaker', series: 'pop', shape: 'sneaker', motion: 'hop', p1: '#f43f5e', p2: '#f8fafc', p3: '#22d3ee', note: 'Fresh drops every Friday.' },
  { slug: 'film-buff', name: 'Indie Director', series: 'pop', shape: 'crt', motion: 'bob', p1: '#475569', p2: '#facc15', p3: '#f43f5e', note: 'Lights, camera, arcade action.' },
  { slug: 'synth-wiz', name: 'Synth Producer', series: 'pop', shape: 'dj', motion: 'groove', p1: '#06b6d4', p2: '#f472b6', p3: '#fde047', note: 'Patches chiptune anthems.' },

  // 7. CYBER BOTS (15 distinct machines)
  { slug: 'crt-buddy', name: 'CRT Buddy', series: 'bots', shape: 'crt', motion: 'groove', p1: '#38bdf8', p2: '#0f172a', p3: '#34d399', note: 'Happy glowing retro monitor.' },
  { slug: 'mecha-cat', name: 'Mecha Cat', series: 'bots', shape: 'mechcat', motion: 'hop', p1: '#22d3ee', p2: '#64748b', p3: '#f472b6', note: 'Chrome whiskers & laser eyes.' },
  { slug: 'neon-drone', name: 'Synth Drone', series: 'bots', shape: 'drone', motion: 'glide', p1: '#a855f7', p2: '#cbd5e1', p3: '#34d399', note: 'Hovers with emerald rotors.' },
  { slug: 'arcade-cab', name: 'Mini Cabinet', series: 'bots', shape: 'crt', motion: 'hop', p1: '#10b981', p2: '#1e293b', p3: '#facc15', note: 'Pocket coin-op legend.' },
  { slug: 'robo-shiba', name: 'Robo Shiba', series: 'bots', shape: 'mechcat', motion: 'hop', p1: '#fb923c', p2: '#94a3b8', p3: '#22d3ee', note: 'Upgraded bark firmware v4.0.' },
  { slug: 'cassette-bot', name: 'Tape Deck Bot', series: 'bots', shape: 'cassette', motion: 'groove', p1: '#f472b6', p2: '#1e293b', p3: '#fde047', note: 'Rewinds mixtapes on beat.' },
  { slug: 'laser-core', name: 'Laser Core', series: 'bots', shape: 'cyclops', motion: 'glide', p1: '#f43f5e', p2: '#334155', p3: '#38bdf8', note: 'Orbital defense companion.' },
  { slug: 'floppy-pal', name: 'Floppy Friend', series: 'bots', shape: 'floppy', motion: 'hop', p1: '#3b82f6', p2: '#e2e8f0', p3: '#34d399', note: 'Saves 1.44MB of pure joy.' },
  { slug: 'hover-vac', name: 'Turbo Roomba', series: 'bots', shape: 'saucer', motion: 'glide', p1: '#64748b', p2: '#34d399', p3: '#facc15', note: 'Sweeps up stray pixels.' },
  { slug: 'beatbox-bot', name: 'Beatbox Mech', series: 'bots', shape: 'cassette', motion: 'groove', p1: '#8b5cf6', p2: '#1e293b', p3: '#22d3ee', note: 'Subwoofer chest bass.' },
  { slug: 'holo-rover', name: 'Mars Rover', series: 'bots', shape: 'tank', motion: 'hop', p1: '#f59e0b', p2: '#cbd5e1', p3: '#38bdf8', note: 'Explores red crater valleys.' },
  { slug: 'circuit-owl', name: 'Circuit Owl', series: 'bots', shape: 'owl', motion: 'bob', p1: '#14b8a6', p2: '#1e293b', p3: '#fde047', note: 'Night-vision logic processor.' },
  { slug: 'glitch-cube', name: 'Glitch Cube', series: 'bots', shape: 'block', motion: 'glide', p1: '#ec4899', p2: '#22d3ee', p3: '#facc15', note: 'Friendly bonus-stage anomaly.' },
  { slug: 'neon-tank', name: 'Micro Tank', series: 'bots', shape: 'tank', motion: 'hop', p1: '#4ade80', p2: '#334155', p3: '#facc15', note: 'Fires harmless confetti blasts.' },
  { slug: 'pixel-turret', name: 'Friendly Turret', series: 'bots', shape: 'drone', motion: 'bob', p1: '#e2e8f0', p2: '#475569', p3: '#ef4444', note: 'Are you still there? Hi!' },

  // 8. MYTHIC BEASTS (15 legendary creatures)
  { slug: 'emerald-dragon', name: 'Emerald Dragon', series: 'mythic', shape: 'dragon', motion: 'glide', p1: '#10b981', p2: '#6ee7b7', p3: '#facc15', note: 'Guardian of the Vibe Vault.' },
  { slug: 'cosmic-phoenix', name: 'Cosmic Phoenix', series: 'mythic', shape: 'phoenix', motion: 'glide', p1: '#f97316', p2: '#fde047', p3: '#ec4899', note: 'Rises in neon stardust flames.' },
  { slug: 'frost-kitsune', name: 'Frost Kitsune', series: 'mythic', shape: 'kitsune', motion: 'hop', p1: '#38bdf8', p2: '#f8fafc', p3: '#a855f7', note: 'Nine-tailed aurora fox.' },
  { slug: 'ember-fox', name: 'Ember Kitsune', series: 'mythic', shape: 'kitsune', motion: 'hop', p1: '#f43f5e', p2: '#fdba74', p3: '#fde047', note: 'Dashes with fiery sparkles.' },
  { slug: 'crystal-golem', name: 'Crystal Golem', series: 'mythic', shape: 'golem', motion: 'hop', p1: '#818cf8', p2: '#c7d2fe', p3: '#22d3ee', note: 'Gentle giant of prism stone.' },
  { slug: 'moon-owl', name: 'Synth Griffin', series: 'mythic', shape: 'owl', motion: 'glide', p1: '#a855f7', p2: '#fde68a', p3: '#38bdf8', note: 'Soars above twilight castles.' },
  { slug: 'thunder-wyvern', name: 'Storm Wyvern', series: 'mythic', shape: 'ptero', motion: 'glide', p1: '#06b6d4', p2: '#fde047', p3: '#6366f1', note: 'Crackles with arcade lightning.' },
  { slug: 'star-pegasus', name: 'Star Pegasus', series: 'mythic', shape: 'deer', motion: 'glide', p1: '#f8fafc', p2: '#bae6fd', p3: '#facc15', note: 'Gallops across rainbow bridges.' },
  { slug: 'shadow-hydra', name: 'Neon Hydra', series: 'mythic', shape: 'hydra', motion: 'bob', p1: '#6366f1', p2: '#34d399', p3: '#f472b6', note: 'Three times the friendly grin.' },
  { slug: 'sun-kraken', name: 'Sun Kraken', series: 'mythic', shape: 'octo', motion: 'bob', p1: '#f59e0b', p2: '#fef08a', p3: '#ef4444', note: 'Rules the golden horizon sea.' },
  { slug: 'astral-kirin', name: 'Astral Kirin', series: 'mythic', shape: 'deer', motion: 'glide', p1: '#34d399', p2: '#e0f2fe', p3: '#fbbf24', note: 'Brings mythic drop fortune.' },
  { slug: 'void-sphinx', name: 'Star Sphinx', series: 'mythic', shape: 'cat', motion: 'bob', p1: '#eab308', p2: '#312e81', p3: '#22d3ee', note: 'Keeper of daily puzzle riddles.' },
  { slug: 'coral-levi', name: 'Coral Leviathan', series: 'mythic', shape: 'seahorse', motion: 'bob', p1: '#0ea5e9', p2: '#fb7185', p3: '#6ee7b7', note: 'Ancient protector of reef worlds.' },
  { slug: 'cloud-yeti', name: 'Cloud Yeti', series: 'mythic', shape: 'mammoth', motion: 'hop', p1: '#e2e8f0', p2: '#bae6fd', p3: '#38bdf8', note: 'Gives the warmest frosty hugs.' },
  { slug: 'rune-gargoyle', name: 'Rune Gargoyle', series: 'mythic', shape: 'golem', motion: 'bob', p1: '#64748b', p2: '#a78bfa', p3: '#34d399', note: 'Wakes up every Friday drop.' },

  // 9. SNACK SQUAD (15 completely distinct foods!)
  { slug: 'boba-bear', name: 'Boba Bear', series: 'snacks', shape: 'boba', motion: 'hop', p1: '#d97706', p2: '#fef3c7', p3: '#1e293b', note: 'Extra tapioca pearls included.' },
  { slug: 'ramen-fox', name: 'Ramen Bowl', series: 'snacks', shape: 'ramen', motion: 'bob', p1: '#ef4444', p2: '#fde047', p3: '#f8fafc', note: 'Cozy midnight noodle bowl.' },
  { slug: 'taco-cat', name: 'Taco Cat', series: 'snacks', shape: 'taco', motion: 'hop', p1: '#facc15', p2: '#4ade80', p3: '#ef4444', note: 'Spelled backwards it is Taco Cat.' },
  { slug: 'donut-duck', name: 'Glazed Donut', series: 'snacks', shape: 'donut', motion: 'groove', p1: '#f472b6', p2: '#fde68a', p3: '#38bdf8', note: 'Rainbow sprinkles on every spin.' },
  { slug: 'sushi-roll', name: 'Salmon Nigiri', series: 'snacks', shape: 'sushi', motion: 'hop', p1: '#fb7185', p2: '#f8fafc', p3: '#1e293b', note: 'Freshly rolled pixel perfection.' },
  { slug: 'matcha-frog', name: 'Matcha Frog', series: 'snacks', shape: 'frog', motion: 'bob', p1: '#4ade80', p2: '#dcfce7', p3: '#f472b6', note: 'Whisked to calm focus.' },
  { slug: 'pizza-pal', name: 'Pepperoni Pal', series: 'snacks', shape: 'pizza', motion: 'groove', p1: '#f59e0b', p2: '#fde047', p3: '#ef4444', note: 'Cheesy slice of arcade night.' },
  { slug: 'dumpling', name: 'Bao Bunny', series: 'snacks', shape: 'bao', motion: 'hop', p1: '#fef3c7', p2: '#fffbeb', p3: '#fb7185', note: 'Steamed warm and ultra squishy.' },
  { slug: 'waffle-bot', name: 'Syrup Waffle', series: 'snacks', shape: 'waffle', motion: 'hop', p1: '#d97706', p2: '#fde68a', p3: '#facc15', note: 'Crispy golden breakfast buff.' },
  { slug: 'onigiri', name: 'Onigiri Ghost', series: 'snacks', shape: 'onigiri', motion: 'bob', p1: '#f8fafc', p2: '#1e293b', p3: '#34d399', note: 'Sweet little rice-ball spirit.' },
  { slug: 'cone-chill', name: 'Swirl Cone', series: 'snacks', shape: 'cone', motion: 'bob', p1: '#f9a8d4', p2: '#d97706', p3: '#38bdf8', note: 'Double-scoop neon sundae.' },
  { slug: 'burger-boss', name: 'Burger Boss', series: 'snacks', shape: 'burger', motion: 'hop', p1: '#f59e0b', p2: '#4ade80', p3: '#ef4444', note: 'Stacked high with secret sauce.' },
  { slug: 'croissant', name: 'Flaky Croissant', series: 'snacks', shape: 'croissant', motion: 'bob', p1: '#ea580c', p2: '#fed7aa', p3: '#fde047', note: 'Buttery golden bakery star.' },
  { slug: 'soda-fizz', name: 'Arcade Fizz', series: 'snacks', shape: 'soda', motion: 'groove', p1: '#22d3ee', p2: '#a5f3fc', p3: '#f43f5e', note: 'Sparkling berry power-up.' },
  { slug: 'chili-pep', name: 'Spicy Chili', series: 'snacks', shape: 'chili', motion: 'hop', p1: '#ef4444', p2: '#4ade80', p3: '#facc15', note: 'Turns up the streak heat.' },

  // 10. DINO & KAIJU (15 prehistoric & monster legends)
  { slug: 'tiny-rex', name: 'Tiny T-Rex', series: 'dinos', shape: 'trex', motion: 'hop', p1: '#22c55e', p2: '#bbf7d0', p3: '#facc15', note: 'Tiny arms, huge arcade heart.' },
  { slug: 'stego-spike', name: 'Stego Spikes', series: 'dinos', shape: 'stego', motion: 'hop', p1: '#14b8a6', p2: '#facc15', p3: '#5eead4', note: 'Glowing dorsal neon plates.' },
  { slug: 'baby-kaiju', name: 'Baby Kaiju', series: 'dinos', shape: 'kaiju', motion: 'hop', p1: '#3b82f6', p2: '#22d3ee', p3: '#f472b6', note: 'Breathes tiny neon plasma beams.' },
  { slug: 'trike-tank', name: 'Trike Charger', series: 'dinos', shape: 'trike', motion: 'hop', p1: '#f97316', p2: '#fed7aa', p3: '#fef08a', note: 'Three-horned shield buddy.' },
  { slug: 'ptero-ace', name: 'Sky Ptero', series: 'dinos', shape: 'ptero', motion: 'glide', p1: '#a855f7', p2: '#e9d5ff', p3: '#facc15', note: 'Swoops over volcanic cliffs.' },
  { slug: 'bronto-cloud', name: 'Bronto Cloud', series: 'dinos', shape: 'bronto', motion: 'bob', p1: '#38bdf8', p2: '#e0f2fe', p3: '#34d399', note: 'Tallest snack nibbler around.' },
  { slug: 'spino-fin', name: 'Spino Sail', series: 'dinos', shape: 'stego', motion: 'hop', p1: '#ec4899', p2: '#f9a8d4', p3: '#22d3ee', note: 'Flashy sailfin river hunter.' },
  { slug: 'anky-club', name: 'Anky Bumper', series: 'dinos', shape: 'turtle', motion: 'hop', p1: '#84cc16', p2: '#d9f99d', p3: '#f59e0b', note: 'Pinball tail knocks down records.' },
  { slug: 'raptor-dash', name: 'Raptor Dash', series: 'dinos', shape: 'trex', motion: 'groove', p1: '#ef4444', p2: '#fdba74', p3: '#fde047', note: 'Clever speedrun champion.' },
  { slug: 'magma-zilla', name: 'Magma Kaiju', series: 'dinos', shape: 'kaiju', motion: 'hop', p1: '#ea580c', p2: '#fde047', p3: '#ef4444', note: 'Stomps to retro synth drums.' },
  { slug: 'mecha-rex', name: 'Mecha Rex', series: 'dinos', shape: 'tank', motion: 'groove', p1: '#64748b', p2: '#22d3ee', p3: '#34d399', note: 'Titanium jaws, friendly purr.' },
  { slug: 'moss-mammoth', name: 'Moss Mammoth', series: 'dinos', shape: 'mammoth', motion: 'bob', p1: '#92400e', p2: '#4ade80', p3: '#fef3c7', note: 'Fluffy ice-age gentle giant.' },
  { slug: 'saber-cub', name: 'Saber Cub', series: 'dinos', shape: 'husky', motion: 'hop', p1: '#f59e0b', p2: '#fef3c7', p3: '#f8fafc', note: 'Adorable prehistoric pouncer.' },
  { slug: 'amber-velo', name: 'Amber Dino', series: 'dinos', shape: 'bronto', motion: 'hop', p1: '#fbbf24', p2: '#fef08a', p3: '#ea580c', note: 'Preserved in golden glow.' },
  { slug: 'meteor-drake', name: 'Meteor Drake', series: 'dinos', shape: 'hydra', motion: 'glide', p1: '#8b5cf6', p2: '#f43f5e', p3: '#fde047', note: 'Surfing shooting stars.' },

  // 11. POCKET GUILD (15 distinct fantasy classes)
  { slug: 'paladin-pup', name: 'Paladin Pup', series: 'fantasy', shape: 'knight', motion: 'hop', p1: '#fbbf24', p2: '#e2e8f0', p3: '#38bdf8', note: 'Sworn protector of party HP.' },
  { slug: 'potion-slime', name: 'Potion Flask', series: 'fantasy', shape: 'potion', motion: 'bob', p1: '#ec4899', p2: '#fbcfe8', p3: '#34d399', note: 'Restores +100 cozy vibes.' },
  { slug: 'archmage-owl', name: 'Archmage Owl', series: 'fantasy', shape: 'mage', motion: 'bob', p1: '#6366f1', p2: '#c7d2fe', p3: '#facc15', note: 'Casts glitter starlight spells.' },
  { slug: 'mimic-chest', name: 'Lucky Mimic', series: 'fantasy', shape: 'mimic', motion: 'hop', p1: '#b45309', p2: '#facc15', p3: '#f43f5e', note: 'Only bites bad luck!' },
  { slug: 'fairy-wisp', name: 'Lantern Fairy', series: 'fantasy', shape: 'fairy', motion: 'glide', p1: '#34d399', p2: '#a7f3d0', p3: '#fde047', note: 'Lights the way to rare drops.' },
  { slug: 'bard-frog', name: 'Bard Frog', series: 'fantasy', shape: 'frog', motion: 'groove', p1: '#22c55e', p2: '#facc15', p3: '#f472b6', note: 'Buffs the squad with lute jams.' },
  { slug: 'rogue-coon', name: 'Rogue Bandit', series: 'fantasy', shape: 'coyote', motion: 'hop', p1: '#475569', p2: '#cbd5e1', p3: '#34d399', note: 'Nat-20 stealth every roll.' },
  { slug: 'necro-cat', name: 'Spell Cat', series: 'fantasy', shape: 'cat', motion: 'glide', p1: '#7c3aed', p2: '#ddd6fe', p3: '#34d399', note: 'Summons floating yarn orbs.' },
  { slug: 'goblin-tink', name: 'Goblin Tinker', series: 'fantasy', shape: 'goblin', motion: 'hop', p1: '#84cc16', p2: '#fde047', p3: '#fb923c', note: 'Builds turbo arcade gadgets.' },
  { slug: 'ranger-fox', name: 'Ranger Fox', series: 'fantasy', shape: 'kitsune', motion: 'hop', p1: '#10b981', p2: '#fb923c', p3: '#fef08a', note: 'Never misses a bullseye.' },
  { slug: 'dwarf-smith', name: 'Forge Smith', series: 'fantasy', shape: 'golem', motion: 'hop', p1: '#f97316', p2: '#94a3b8', p3: '#fde047', note: 'Hammers legendary gold frames.' },
  { slug: 'alch-duck', name: 'Alchemist Duck', series: 'fantasy', shape: 'duck', motion: 'bob', p1: '#38bdf8', p2: '#fde047', p3: '#ec4899', note: 'Brews sparkling rainbow fizz.' },
  { slug: 'beetle-tank', name: 'Knight Beetle', series: 'fantasy', shape: 'trike', motion: 'hop', p1: '#0ea5e9', p2: '#bae6fd', p3: '#fbbf24', note: 'Polished royal carapace.' },
  { slug: 'druid-deer', name: 'Druid Fawn', series: 'fantasy', shape: 'deer', motion: 'bob', p1: '#4ade80', p2: '#fde68a', p3: '#f472b6', note: 'Blooms glowing flowers on step.' },
  { slug: 'cloud-monk', name: 'Cloud Monk', series: 'fantasy', shape: 'fairy', motion: 'glide', p1: '#f8fafc', p2: '#38bdf8', p3: '#facc15', note: 'Meditates mid-air calmly.' },

  // 12. WEEKLY DROPS (15 showcase icons)
  { slug: 'genesis-star', name: 'Genesis Star', series: 'club', shape: 'starlord', motion: 'glide', p1: '#34d399', p2: '#38bdf8', p3: '#fde047', note: 'Drop #01 flagship mascot.' },
  { slug: 'prism-king', name: 'Prism Monarch', series: 'club', shape: 'phoenix', motion: 'bob', p1: '#f43f5e', p2: '#a855f7', p3: '#fde047', note: 'Crown jewel of Friday Drops.' },
  { slug: 'vibe-joker', name: 'Ace Jester', series: 'club', shape: 'mage', motion: 'groove', p1: '#ec4899', p2: '#22d3ee', p3: '#facc15', note: 'Vibe Jokers official mascot.' },
  { slug: 'neon-reaper', name: 'Orbital Ace', series: 'club', shape: 'astro', motion: 'glide', p1: '#10b981', p2: '#22d3ee', p3: '#f8fafc', note: 'Neon Survivors champion.' },
  { slug: 'orb-merger', name: 'Prism Orb', series: 'club', shape: 'saturn', motion: 'hop', p1: '#a855f7', p2: '#f472b6', p3: '#38bdf8', note: 'Neon Drop Merge mascot.' },
  { slug: 'friday-cat', name: 'Friday Cat', series: 'club', shape: 'cat', motion: 'groove', p1: '#fbbf24', p2: '#fef3c7', p3: '#ec4899', note: 'Celebrates every Friday wave.' },
  { slug: 'crown-axolotl', name: 'Royal Axolotl', series: 'club', shape: 'axolotl', motion: 'bob', p1: '#22d3ee', p2: '#f472b6', p3: '#fde047', note: 'Wave #02 Reef Showcase icon.' },
  { slug: 'golden-kaiju', name: 'Gold Kaiju', series: 'club', shape: 'kaiju', motion: 'hop', p1: '#f59e0b', p2: '#fde047', p3: '#34d399', note: 'Wave #02 Kaiju Surge boss.' },
  { slug: 'cyber-ramen', name: 'Cyber Ramen', series: 'club', shape: 'ramen', motion: 'groove', p1: '#38bdf8', p2: '#f472b6', p3: '#fde047', note: 'Wave #03 Snack Mashup star.' },
  { slug: 'arcade-dragon', name: 'Arcade Wyrm', series: 'club', shape: 'dragon', motion: 'glide', p1: '#34d399', p2: '#a855f7', p3: '#fde047', note: 'Wave #03 Retro Remix guardian.' },
  { slug: 'guild-phoenix', name: 'Guild Phoenix', series: 'club', shape: 'phoenix', motion: 'glide', p1: '#818cf8', p2: '#fbbf24', p3: '#34d399', note: 'Wave #04 Pocket Guild crest.' },
  { slug: 'diamond-corgi', name: 'Star Corgi', series: 'club', shape: 'corgi', motion: 'hop', p1: '#38bdf8', p2: '#f8fafc', p3: '#fbbf24', note: 'Official VibeArcade mascot.' },
  { slug: 'synth-ufo', name: 'Disco Saucer', series: 'club', shape: 'saucer', motion: 'groove', p1: '#ec4899', p2: '#34d399', p3: '#fde047', note: 'Starts Habitat dance parties.' },
  { slug: 'holo-mimic', name: 'Vault Chest', series: 'club', shape: 'mimic', motion: 'hop', p1: '#a855f7', p2: '#fde047', p3: '#22d3ee', note: 'Overflows with Vibe Tokens.' },
  { slug: 'infinity-bot', name: 'Vibe Sentinel', series: 'club', shape: 'crt', motion: 'bob', p1: '#34d399', p2: '#0f172a', p3: '#fbbf24', note: 'Founding VibeArcade emblem.' },
];

const INK = '#090d16';

// Fast deterministic hash for per-sprite individuality
function hash32(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(8, Math.min(98, s)) / 100;
  const ll = Math.max(16, Math.min(88, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0, g = 0, b = 0;
  if (hh < 60) { r = c; g = x; }
  else if (hh < 120) { r = x; g = c; }
  else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; }
  else if (hh < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function shiftColor(hex: string, dh: number, ds: number, dl: number): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const [h, s, l] = hexToHsl(hex);
  return hslToHex(h + dh, s + ds, l + dl);
}

// 12 Distinct Expressive Eye Styles (each blinks!)
function renderCustomEyes(x1: number, x2: number, y: number, style: EyeStyle, accent: string, r = 2.7): string {
  switch (style) {
    case 'happy':
      return `<g class="sprite-eye-blink"><path d="M${x1 - 2.6} ${y + 0.8} Q${x1} ${y - 3} ${x1 + 2.6} ${y + 0.8}" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M${x2 - 2.6} ${y + 0.8} Q${x2} ${y - 3} ${x2 + 2.6} ${y + 0.8}" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/></g>`;
    case 'wink':
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x1 - 0.8}" cy="${y - 0.8}" r="1" fill="#fff"/><path d="M${x2 - 2.4} ${y + 0.4} Q${x2} ${y - 2.4} ${x2 + 2.4} ${y + 0.4}" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/></g>`;
    case 'stars':
      return `<g class="sprite-eye-blink"><path d="M${x1} ${y - 3}l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="${INK}"/><path d="M${x2} ${y - 3}l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="${INK}"/><circle cx="${x1}" cy="${y}" r="1" fill="#fde047"/><circle cx="${x2}" cy="${y}" r="1" fill="#fde047"/></g>`;
    case 'hearts':
      return `<g class="sprite-eye-blink"><circle cx="${x1 - 1.1}" cy="${y - 0.6}" r="1.6" fill="#f43f5e"/><circle cx="${x1 + 1.1}" cy="${y - 0.6}" r="1.6" fill="#f43f5e"/><polygon points="${x1 - 2.5},${y} ${x1 + 2.5},${y} ${x1},${y + 3}" fill="#f43f5e"/><circle cx="${x2 - 1.1}" cy="${y - 0.6}" r="1.6" fill="#f43f5e"/><circle cx="${x2 + 1.1}" cy="${y - 0.6}" r="1.6" fill="#f43f5e"/><polygon points="${x2 - 2.5},${y} ${x2 + 2.5},${y} ${x2},${y + 3}" fill="#f43f5e"/></g>`;
    case 'cool':
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y + 0.5}" r="${r}" fill="${INK}"/><circle cx="${x2}" cy="${y + 0.5}" r="${r}" fill="${INK}"/><line x1="${x1 - 3.2}" y1="${y - 1.3}" x2="${x1 + 3.2}" y2="${y - 1.3}" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/><line x1="${x2 - 3.2}" y1="${y - 1.3}" x2="${x2 + 3.2}" y2="${y - 1.3}" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/><circle cx="${x1 - 0.8}" cy="${y + 0.2}" r="0.9" fill="#fff"/><circle cx="${x2 - 0.8}" cy="${y + 0.2}" r="0.9" fill="#fff"/></g>`;
    case 'hero':
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y + 0.5}" r="${r}" fill="${INK}"/><circle cx="${x2}" cy="${y + 0.5}" r="${r}" fill="${INK}"/><line x1="${x1 - 2.8}" y1="${y - 2.8}" x2="${x1 + 2.8}" y2="${y - 1.1}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><line x1="${x2 + 2.8}" y1="${y - 2.8}" x2="${x2 - 2.8}" y2="${y - 1.1}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><circle cx="${x1 - 0.7}" cy="${y}" r="0.9" fill="#fff"/><circle cx="${x2 - 0.7}" cy="${y}" r="0.9" fill="#fff"/></g>`;
    case 'pixel':
      return `<g class="sprite-eye-blink"><rect x="${x1 - 2.4}" y="${y - 2.4}" width="4.8" height="4.8" rx="0.7" fill="${INK}"/><rect x="${x2 - 2.4}" y="${y - 2.4}" width="4.8" height="4.8" rx="0.7" fill="${INK}"/><rect x="${x1 - 1.5}" y="${y - 1.5}" width="1.7" height="1.7" fill="#fff"/><rect x="${x2 - 1.5}" y="${y - 1.5}" width="1.7" height="1.7" fill="#fff"/></g>`;
    case 'wide':
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y}" r="${r + 0.8}" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="${r + 0.8}" fill="${INK}"/><circle cx="${x1 - 1}" cy="${y - 1}" r="1.4" fill="#fff"/><circle cx="${x2 - 1}" cy="${y - 1}" r="1.4" fill="#fff"/><circle cx="${x1 + 1}" cy="${y + 1.1}" r="0.7" fill="#fff"/></g>`;
    case 'side':
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y}" r="${r + 0.4}" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="${x2}" cy="${y}" r="${r + 0.4}" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="${x1 + 1}" cy="${y}" r="1.8" fill="${INK}"/><circle cx="${x2 + 1}" cy="${y}" r="1.8" fill="${INK}"/></g>`;
    case 'sleepy':
      return `<g class="sprite-eye-blink"><path d="M${x1 - 2.5} ${y} Q${x1} ${y + 2.6} ${x1 + 2.5} ${y}" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" fill="none"/><path d="M${x2 - 2.5} ${y} Q${x2} ${y + 2.6} ${x2 + 2.5} ${y}" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" fill="none"/></g>`;
    case 'neon':
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y}" r="${r + 0.3}" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="${r + 0.3}" fill="${INK}"/><circle cx="${x1}" cy="${y}" r="1.6" fill="${accent}"/><circle cx="${x2}" cy="${y}" r="1.6" fill="${accent}"/></g>`;
    case 'sparkle':
    default:
      return `<g class="sprite-eye-blink"><circle cx="${x1}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x1 - 0.9}" cy="${y - 0.9}" r="1.05" fill="#fff"/><circle cx="${x2 - 0.9}" cy="${y - 0.9}" r="1.05" fill="#fff"/><circle cx="${x1 + 0.9}" cy="${y + 0.9}" r="0.55" fill="#fff" opacity="0.8"/><circle cx="${x2 + 0.9}" cy="${y + 0.9}" r="0.55" fill="#fff" opacity="0.8"/></g>`;
  }
}

// 10 Distinct Mouth / Expression Styles
function renderCustomMouth(cx: number, cy: number, style: MouthStyle): string {
  switch (style) {
    case 'cat':
      return `<path d="M${cx - 3.6} ${cy} Q${cx - 1.8} ${cy + 2.6} ${cx} ${cy} Q${cx + 1.8} ${cy + 2.6} ${cx + 3.6} ${cy}" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    case 'fang':
      return `<path d="M${cx - 3.6} ${cy} Q${cx} ${cy + 3.2} ${cx + 3.6} ${cy}" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/><polygon points="${cx - 2.2},${cy + 0.9} ${cx - 1},${cy + 3.2} ${cx},${cy + 1.2}" fill="#fff"/>`;
    case 'grin':
      return `<path d="M${cx - 3.8} ${cy - 0.5} Q${cx} ${cy + 4.8} ${cx + 3.8} ${cy - 0.5} Z" fill="#f43f5e" stroke="${INK}" stroke-width="1.4"/>`;
    case 'tongue':
      return `<path d="M${cx - 3.2} ${cy} Q${cx} ${cy + 2.2} ${cx + 3.2} ${cy}" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/><ellipse cx="${cx + 0.8}" cy="${cy + 2.3}" rx="1.8" ry="2" fill="#fb7185" stroke="${INK}" stroke-width="1.1"/>`;
    case 'wow':
      return `<circle cx="${cx}" cy="${cy + 1}" r="2.1" fill="${INK}"/><circle cx="${cx}" cy="${cy + 1.4}" r="1" fill="#fb7185"/>`;
    case 'smirk':
      return `<path d="M${cx - 2.4} ${cy + 1} Q${cx + 1.2} ${cy + 2} ${cx + 3.6} ${cy - 1}" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;
    case 'whistle':
      return `<circle cx="${cx + 1}" cy="${cy + 0.8}" r="1.5" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
    case 'tiny':
      return `<path d="M${cx - 2} ${cy + 0.5} Q${cx} ${cy + 2.3} ${cx + 2} ${cy + 0.5}" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    case 'stache':
      return `<path d="M${cx - 5.2} ${cy + 0.8} Q${cx - 2.5} ${cy - 1.5} ${cx} ${cy + 0.5} Q${cx + 2.5} ${cy - 1.5} ${cx + 5.2} ${cy + 0.8}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
    case 'smile':
    default:
      return `<path d="M${cx - 3.4} ${cy} Q${cx} ${cy + 3.2} ${cx + 3.4} ${cy}" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;
  }
}

function renderBlush(x1: number, x2: number, y: number, color = '#fb7185'): string {
  return `<ellipse cx="${x1}" cy="${y}" rx="2.6" ry="1.3" fill="${color}" opacity="0.46"/><ellipse cx="${x2}" cy="${y}" rx="2.6" ry="1.3" fill="${color}" opacity="0.46"/>`;
}

// 11 Surface Markings / Patterns layered over the belly/chest
function renderPattern(pattern: PatternStyle, c2: string, c3: string): string {
  switch (pattern) {
    case 'stripes':
      return `<path d="M25 43 H39 M26 47 H38" stroke="${c3}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>`;
    case 'spots':
      return `<circle cx="26" cy="44" r="1.9" fill="${c3}" opacity="0.6"/><circle cx="36" cy="43" r="1.6" fill="${c3}" opacity="0.6"/><circle cx="31" cy="48" r="1.7" fill="${c2}" opacity="0.6"/>`;
    case 'stars':
      return `<path d="M32 42l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="${c3}" opacity="0.85"/>`;
    case 'bolt':
      return `<polygon points="33,41 29,46 32,46 30.5,50 35.5,44.5 32.5,44.5" fill="${c3}" opacity="0.9"/>`;
    case 'heart':
      return `<path d="M32 48.5 C32 48.5 27.5 46 27.5 43.8 C27.5 42.3 29.5 41.8 32 43.7 C34.5 41.8 36.5 42.3 36.5 43.8 C36.5 46 32 48.5 32 48.5 Z" fill="#f43f5e" opacity="0.82"/>`;
    case 'checker':
      return `<rect x="27" y="43" width="3.2" height="3.2" fill="${c3}" opacity="0.5"/><rect x="33.4" y="43" width="3.2" height="3.2" fill="${c3}" opacity="0.5"/><rect x="30.2" y="46.2" width="3.2" height="3.2" fill="${c3}" opacity="0.5"/>`;
    case 'galaxy':
      return `<circle cx="27" cy="43" r="1" fill="#fff" opacity="0.8"/><circle cx="36" cy="45" r="1.2" fill="#fde047" opacity="0.85"/><circle cx="31" cy="47.5" r="0.9" fill="#38bdf8" opacity="0.9"/>`;
    case 'diamond':
      return `<polygon points="32,41.5 36,45.5 32,49.5 28,45.5" fill="${c3}" opacity="0.72"/>`;
    case 'scales':
      return `<path d="M27 45 Q29.5 48 32 45 Q34.5 48 37 45" stroke="${c3}" stroke-width="1.5" fill="none" opacity="0.6"/>`;
    case 'circuit':
      return `<path d="M26 45 H30 L32 43 H36" stroke="${c3}" stroke-width="1.4" fill="none" opacity="0.75"/><circle cx="36.5" cy="43" r="1.2" fill="${c3}"/>`;
    case 'none':
    default:
      return '';
  }
}

// 10 Back Attachments (wings, capes, tails, rings, floating crystals)
function renderBackAddon(addon: BackAddon, c1: string, c2: string, c3: string): string {
  const s = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"`;
  switch (addon) {
    case 'cape':
      return `<path d="M19 36 L10 53 Q32 57 54 53 L45 36 Z" fill="${c3}" opacity="0.9" ${s}/>`;
    case 'fairywings':
      return `<ellipse cx="13" cy="34" rx="8.5" ry="11" transform="rotate(-24 13 34)" fill="${c2}" opacity="0.75" ${s}/><ellipse cx="51" cy="34" rx="8.5" ry="11" transform="rotate(24 51 34)" fill="${c2}" opacity="0.75" ${s}/>`;
    case 'dragonwings':
      return `<path d="M18 35 L5 22 L10 42 Z M46 35 L59 22 L54 42 Z" fill="${c3}" ${s}/>`;
    case 'jetpack':
      return `<rect x="11" y="34" width="6.5" height="14" rx="3" fill="#64748b" ${s}/><rect x="46.5" y="34" width="6.5" height="14" rx="3" fill="#64748b" ${s}/><circle cx="14.2" cy="50" r="2.6" fill="#fb923c" class="sprite-spark"/><circle cx="49.8" cy="50" r="2.6" fill="#fb923c" class="sprite-spark"/>`;
    case 'angelwings':
      return `<path d="M16 36 Q4 26 9 19 Q16 24 18 34 M48 36 Q60 26 55 19 Q48 24 46 34" fill="#f8fafc" ${s}/>`;
    case 'kitsunetail':
      return `<path d="M44 48 Q58 42 54 27 Q47 35 42 42" fill="${c2}" ${s}/><path d="M46 50 Q57 48 56 39" stroke="${c3}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
    case 'bolttail':
      return `<path d="M45 46 L54 39 L49 38 L56 29" stroke="#facc15" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'ring':
      return `<ellipse cx="32" cy="36" rx="28" ry="8" transform="rotate(-14 32 36)" fill="none" stroke="${c3}" stroke-width="2" opacity="0.7"/>`;
    case 'crystals':
      return `<polygon points="10,28 13,20 16,28 13,33" fill="${c3}" ${s} class="sprite-spark"/><polygon points="48,26 51,18 54,26 51,31" fill="${c2}" ${s} class="sprite-spark"/>`;
    case 'none':
    default:
      return '';
  }
}

// 16 Held Props / Side Items so individual sprites carry totally different gear!
function renderProp(prop: PropId, c3: string): string {
  const s = `stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"`;
  switch (prop) {
    case 'sword':
      return `<g transform="translate(47,30) rotate(18)"><polygon points="3,0 6,3 5,15 1,15 0,3" fill="#e2e8f0" ${s}/><rect x="-1" y="14" width="8" height="2.4" rx="1" fill="#fbbf24" ${s}/><rect x="2" y="16" width="2.2" height="5" fill="#78350f"/></g>`;
    case 'wand':
      return `<g transform="translate(46,28) rotate(22)"><line x1="3" y1="6" x2="3" y2="21" stroke="#c084fc" stroke-width="2.4" stroke-linecap="round"/><path d="M3 0l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4z" fill="#fde047" ${s}/></g>`;
    case 'gamepad':
      return `<g transform="translate(43,41) rotate(-12)"><rect x="0" y="0" width="14" height="8.5" rx="4" fill="#1e293b" ${s}/><line x1="3.5" y1="4.2" x2="6.5" y2="4.2" stroke="#34d399" stroke-width="1.4"/><line x1="5" y1="2.7" x2="5" y2="5.7" stroke="#34d399" stroke-width="1.4"/><circle cx="10.2" cy="3.6" r="1" fill="#f43f5e"/><circle cx="11.8" cy="5.2" r="1" fill="#38bdf8"/></g>`;
    case 'boba':
      return `<g transform="translate(46,38)"><rect x="3" y="-4" width="2" height="5" fill="#f472b6"/><path d="M0 1 L8 1 L7 11 L1 11 Z" fill="#fef3c7" ${s}/><circle cx="3" cy="9" r="1" fill="${INK}"/><circle cx="5.5" cy="9" r="1" fill="${INK}"/></g>`;
    case 'guitar':
      return `<g transform="translate(45,27) rotate(24)"><rect x="3" y="0" width="2.4" height="13" fill="#fde68a" ${s}/><ellipse cx="4.2" cy="17" rx="5.2" ry="6" fill="#f43f5e" ${s}/><circle cx="4.2" cy="17" r="1.8" fill="#090d16"/></g>`;
    case 'shield':
      return `<path d="M8 36 L17 36 L17 44 Q12.5 50 8 44 Z" fill="#38bdf8" ${s}/><path d="M12.5 38 V46 M9.5 41.5 H15.5" stroke="#fde047" stroke-width="1.5"/>`;
    case 'lantern':
      return `<g transform="translate(7,35)"><rect x="1" y="3" width="8" height="10" rx="3" fill="#fde047" ${s}/><path d="M2 3 Q5 -1 8 3" stroke="#78350f" stroke-width="1.5" fill="none"/><circle cx="5" cy="8" r="2.2" fill="#fff"/></g>`;
    case 'donut':
      return `<g transform="translate(46,41)"><circle cx="5" cy="5" r="5" fill="#f472b6" ${s}/><circle cx="5" cy="5" r="1.8" fill="#090d16"/></g>`;
    case 'trophy':
      return `<g transform="translate(46,37)"><path d="M1 1 H9 L8 7 Q5 10 2 7 Z" fill="#facc15" ${s}/><rect x="3.5" y="9" width="3" height="3" fill="#facc15"/><rect x="2" y="12" width="6" height="2" fill="#f59e0b" ${s}/></g>`;
    case 'orb':
      return `<circle cx="52" cy="40" r="4.6" fill="${c3}" ${s} class="sprite-spark"/><circle cx="50.8" cy="38.6" r="1.4" fill="#fff"/>`;
    case 'flag':
      return `<g transform="translate(47,26)"><line x1="1" y1="0" x2="1" y2="21" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/><polygon points="2,1 12,5 2,9" fill="#34d399" ${s}/></g>`;
    case 'potion':
      return `<g transform="translate(6,39)"><rect x="3.5" y="0" width="3" height="3" fill="#cbd5e1" ${s}/><circle cx="5" cy="7.5" r="4.8" fill="#ec4899" ${s}/><circle cx="3.8" cy="6.2" r="1.2" fill="#fff" opacity="0.8"/></g>`;
    case 'boombox':
      return `<g transform="translate(42,42)"><rect x="0" y="2" width="15" height="9" rx="2" fill="#334155" ${s}/><path d="M4 2 V0 H11 V2" stroke="#94a3b8" stroke-width="1.3" fill="none"/><circle cx="4" cy="6.5" r="2.2" fill="#38bdf8"/><circle cx="11" cy="6.5" r="2.2" fill="#38bdf8"/></g>`;
    case 'balloon':
      return `<g transform="translate(47,18)"><path d="M5 11 Q6 17 3 24" stroke="#e2e8f0" stroke-width="1.2" fill="none"/><ellipse cx="5" cy="6" rx="4.6" ry="5.6" fill="#fb7185" ${s}/><circle cx="3.6" cy="4" r="1.2" fill="#fff" opacity="0.7"/></g>`;
    case 'heart':
      return `<path d="M49 38 C49 35.5 52 34.5 53 36.8 C54 34.5 57 35.5 57 38 C57 41 53 43.5 53 43.5 C53 43.5 49 41 49 38 Z" fill="#f43f5e" ${s} class="sprite-spark"/>`;
    case 'none':
    default:
      return '';
  }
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
  return `<circle cx="32" cy="34" r="27" fill="${c1}" opacity="0.2" class="sprite-aura"/><circle cx="32" cy="34" r="28" fill="none" stroke="${c3}" stroke-width="1.5" stroke-dasharray="5 3" opacity="0.85"/><path d="M9 17l1.6-3.5 1.6 3.5 3.5 1.6-3.5 1.6-1.6 3.5-1.6-3.5-3.5-1.6z" fill="${c2}" class="sprite-spark"/><path d="M51 15l1.3-2.8 1.3 2.8 2.8 1.3-2.8 1.3-1.3 2.8-1.3-2.8-2.8-1.3z" fill="${c3}" class="sprite-spark"/><ellipse cx="32" cy="57.5" rx="17" ry="3.8" fill="#000" opacity="0.45"/>`;
}

// 65+ Distinct Character Silhouettes accepting per-sprite eyeStyle, mouthStyle, and surface pattern!
function renderCharacterBody(
  shape: ShapeId,
  c1: string,
  c2: string,
  c3: string,
  eye: EyeStyle,
  mouth: MouthStyle,
  pattern: PatternStyle
): string {
  const s = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
  const shine = `<path d="M23 21 Q29 16 37 18" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.44"/>`;
  const pat = renderPattern(pattern, c2, c3);

  switch (shape) {
    // OCEAN
    case 'axolotl':
      return `<path d="M13 24 L18 28 M12 31 L18 32 M14 38 L19 36 M51 24 L46 28 M52 31 L46 32 M50 38 L45 36" stroke="${c3}" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="24" cy="53" rx="4.2" ry="3" fill="${c1}" ${s}/><ellipse cx="40" cy="53" rx="4.2" ry="3" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13" ry="10" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="8" ry="6" fill="${c2}" opacity="0.9"/>${pat}
        <ellipse cx="32" cy="30" rx="15.5" ry="12.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(26, 38, 29.5, eye, c3)}${renderBlush(21.5, 42.5, 33.5)}${renderCustomMouth(32, 34.5, mouth)}`;

    case 'shark':
      return `<path d="M32 10 L39 22 L25 22 Z" fill="${c1}" ${s}/><path d="M12 40 L21 37 L18 46 Z M52 40 L43 37 L46 46 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="38" rx="17" ry="15" fill="${c1}" ${s}/><path d="M18 42 Q32 52 46 42 Q43 52 32 53 Q21 52 18 42 Z" fill="${c2}"/>${pat}${shine}
        ${renderCustomEyes(25, 39, 34, eye, c3)}<path d="M24 41 Q32 45 40 41 L37 44 L34 42 L32 44.5 L30 42 L27 44 Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;

    case 'octo':
      return `<path d="M16 46 Q14 54 19 54 M24 48 Q23 56 28 55 M36 48 Q37 56 41 55 M48 46 Q50 54 45 54" stroke="${c1}" stroke-width="5.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="32" cy="34" rx="16.5" ry="15" fill="${c1}" ${s}/><circle cx="23" cy="26" r="2.8" fill="${c2}" opacity="0.55"/><circle cx="42" cy="27" r="2" fill="${c2}" opacity="0.55"/>${pat}${shine}
        ${renderCustomEyes(25.5, 38.5, 34.5, eye, c3)}${renderBlush(21, 43, 38.5)}${renderCustomMouth(32, 39.5, mouth)}`;

    case 'narwhal':
      return `<polygon points="32,6 28.5,20 35.5,20" fill="${c3}" ${s}/><ellipse cx="16" cy="42" rx="4.5" ry="2.6" fill="${c1}" ${s}/><ellipse cx="48" cy="42" rx="4.5" ry="2.6" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="38" rx="17" ry="14" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="11.5" ry="7" fill="${c2}"/>${pat}${shine}
        ${renderCustomEyes(25, 39, 35, eye, c3)}${renderBlush(20.5, 43.5, 38.5)}${renderCustomMouth(32, 39.5, mouth)}`;

    case 'jelly':
      return `<path d="M22 42 Q19 50 23 55 M29 44 Q27 52 30 56 M36 44 Q38 52 35 56 M42 42 Q45 50 41 55" stroke="${c3}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M15 36 C15 20 49 20 49 36 C49 43 43 43 40 40 C37 43 34 43 32 40 C30 43 27 43 24 40 C21 43 15 43 15 36 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="27" rx="9" ry="4.5" fill="${c2}" opacity="0.55"/>${shine}
        ${renderCustomEyes(26, 38, 33, eye, c3)}${renderBlush(21.5, 42.5, 36.5)}${renderCustomMouth(32, 36.8, mouth)}`;

    case 'turtle':
      return `<ellipse cx="20" cy="51" rx="4.2" ry="3" fill="${c2}" ${s}/><ellipse cx="44" cy="51" rx="4.2" ry="3" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="40" rx="17.5" ry="13.5" fill="${c1}" ${s}/><polygon points="32,29 41,35 38,45 26,45 23,35" fill="${c3}" opacity="0.45" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="32" cy="30" r="10.5" fill="${c2}" ${s}/>${shine}
        ${renderCustomEyes(28, 36, 29.5, eye, c3, 2.3)}${renderBlush(24.5, 39.5, 32.5)}${renderCustomMouth(32, 33.5, mouth)}`;

    case 'penguin':
      return `<ellipse cx="25" cy="54" rx="4.8" ry="2.6" fill="${c3}" ${s}/><ellipse cx="39" cy="54" rx="4.8" ry="2.6" fill="${c3}" ${s}/>
        <path d="M13 36 Q10 44 17 46 L20 36 Z M51 36 Q54 44 47 46 L44 36 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="38" rx="15.5" ry="17" fill="${c1}" ${s}/><ellipse cx="32" cy="42" rx="10.5" ry="11.5" fill="${c2}"/>${pat}
        ${renderCustomEyes(26, 38, 31, eye, c3)}${renderBlush(21.5, 42.5, 34.5)}<polygon points="28.5,35 35.5,35 32,39.5" fill="${c3}" stroke="${INK}" stroke-width="1.4"/>`;

    case 'puffer':
      return `<path d="M32 14 L34 21 M32 54 L34 49 M12 35 L19 35 M52 35 L45 35 M18 21 L23 26 M46 21 L41 26 M18 49 L23 44 M46 49 L41 44" stroke="${c3}" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="32" cy="35" r="16" fill="${c1}" ${s}/><ellipse cx="32" cy="42" rx="11" ry="7" fill="${c2}"/>${pat}${shine}
        ${renderCustomEyes(25.5, 38.5, 33, eye, c3)}${renderBlush(20.5, 43.5, 37)}${renderCustomMouth(32, 38, mouth)}`;

    case 'crab':
      return `<path d="M15 36 Q9 28 14 23 C17 20 20 24 18 27 C21 25 22 29 18 32 M49 36 Q55 28 50 23 C47 20 44 24 46 27 C43 25 42 29 46 32" fill="${c1}" ${s}/>
        <path d="M18 48 L12 53 M23 50 L19 55 M46 48 L52 53 M41 50 L45 55" stroke="${c1}" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="32" cy="40" rx="16" ry="12" fill="${c1}" ${s}/>${pat}${shine}
        ${renderCustomEyes(25.5, 38.5, 37, eye, c3)}${renderBlush(20.5, 43.5, 41)}${renderCustomMouth(32, 42, mouth)}`;

    case 'manta':
      return `<path d="M32 45 L32 57" stroke="${c1}" stroke-width="3" stroke-linecap="round"/>
        <polygon points="32,16 56,34 42,48 32,44 22,48 8,34" fill="${c1}" ${s}/>
        <polygon points="32,23 45,35 32,42 19,35" fill="${c2}" opacity="0.6"/>${shine}
        ${renderCustomEyes(26, 38, 32, eye, c3)}${renderBlush(21.5, 42.5, 35.5)}${renderCustomMouth(32, 36.5, mouth)}`;

    case 'starfish':
      return `<path d="M32 10 L38 24 L53 26 L42 37 L45 53 L32 45 L19 53 L22 37 L11 26 L26 24 Z" fill="${c1}" ${s}/>
        <circle cx="32" cy="34" r="10" fill="${c2}" opacity="0.5"/>${pat}
        ${renderCustomEyes(26.5, 37.5, 32, eye, c3)}${renderBlush(22, 42, 36)}${renderCustomMouth(32, 37, mouth)}`;

    case 'seahorse':
      return `<path d="M36 46 Q46 53 38 56 Q31 57 32 51" stroke="${c1}" stroke-width="5.5" stroke-linecap="round" fill="none"/>
        <path d="M18 28 L12 22 L15 36 Z" fill="${c3}" ${s}/>
        <ellipse cx="31" cy="40" rx="11.5" ry="12.5" fill="${c1}" ${s}/><ellipse cx="34" cy="41" rx="6" ry="8" fill="${c2}"/>${pat}
        <circle cx="30" cy="25" r="11" fill="${c1}" ${s}/><rect x="36" y="24" width="10" height="4.5" rx="2.2" fill="${c1}" ${s}/>
        ${renderCustomEyes(27, 34, 24.5, eye, c3, 2.3)}${renderBlush(23, 35, 28)}`;

    // PETS
    case 'corgi':
      return `<polygon points="17,27 13,11 27,21" fill="${c1}" ${s}/><polygon points="18,24 16,15 24,21" fill="${c2}"/>
        <polygon points="47,27 51,11 37,21" fill="${c1}" ${s}/><polygon points="46,24 48,15 40,21" fill="${c2}"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13.5" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8.5" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="31" rx="15" ry="12.5" fill="${c1}" ${s}/><path d="M21 35 Q32 29 43 35 Q42 42 32 43 Q22 42 21 35 Z" fill="${c2}"/>${shine}
        ${renderCustomEyes(25.5, 38.5, 30.5, eye, c3)}${renderBlush(21, 43, 35)}<ellipse cx="32" cy="35" rx="2.4" ry="1.6" fill="${INK}"/>${renderCustomMouth(32, 38, mouth)}`;

    case 'shiba':
      return `<polygon points="18,26 16,13 27,20" fill="${c1}" ${s}/><polygon points="46,26 48,13 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="47" rx="8" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="31" rx="15" ry="12.5" fill="${c1}" ${s}/><ellipse cx="32" cy="36.5" rx="11.5" ry="6.8" fill="${c2}"/>
        <circle cx="25.5" cy="25.5" r="1.6" fill="${c2}"/><circle cx="38.5" cy="25.5" r="1.6" fill="${c2}"/>
        ${renderCustomEyes(25.5, 38.5, 31, eye, c3)}${renderBlush(20.5, 43.5, 34.5)}<ellipse cx="32" cy="35" rx="2.4" ry="1.6" fill="${INK}"/>${renderCustomMouth(32, 37.8, mouth)}`;

    case 'husky':
      return `<polygon points="18,26 16,11 27,20" fill="${c1}" ${s}/><polygon points="46,26 48,11 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="31" rx="15" ry="12.5" fill="${c1}" ${s}/>
        <path d="M20 32 Q25 23 32 28 Q39 23 44 32 Q44 43 32 43 Q20 43 20 32 Z" fill="${c2}"/>
        ${renderCustomEyes(25.5, 38.5, 31, eye, c3)}${renderBlush(20.5, 43.5, 35)}<ellipse cx="32" cy="35" rx="2.4" ry="1.7" fill="${INK}"/>${renderCustomMouth(32, 38, mouth)}`;

    case 'cat':
      return `<path d="M44 48 Q53 45 51 37" stroke="${c1}" stroke-width="4" stroke-linecap="round" fill="none"/>
        <polygon points="18,27 17,12 28,21" fill="${c1}" ${s}/><polygon points="46,27 47,12 36,21" fill="${c1}" ${s}/>
        <polygon points="19.5,24 19,16 25.5,21" fill="${c3}" opacity="0.65"/><polygon points="44.5,24 45,16 38.5,21" fill="${c3}" opacity="0.65"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13.5" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8.5" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="31.5" rx="15" ry="12.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(25.5, 38.5, 31.5, eye, c3)}${renderBlush(20.5, 43.5, 35.5)}${renderCustomMouth(32, 36.2, mouth)}
        <path d="M14 33 L19 34 M14 37 L19 36.5 M50 33 L45 34 M50 37 L45 36.5" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`;

    case 'pug':
      return `<ellipse cx="17" cy="27" rx="4.5" ry="6.5" fill="${c2}" ${s}/><ellipse cx="47" cy="27" rx="4.5" ry="6.5" fill="${c2}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="13.5" ry="9.5" fill="${c1}" ${s}/>${pat}
        <ellipse cx="32" cy="31.5" rx="14.5" ry="12.5" fill="${c1}" ${s}/><ellipse cx="32" cy="36.5" rx="8.5" ry="5.5" fill="${c2}"/>${shine}
        ${renderCustomEyes(25, 39, 30.5, eye, c3)}${renderBlush(20, 44, 34.5)}<ellipse cx="32" cy="35" rx="2.5" ry="1.8" fill="${INK}"/>${renderCustomMouth(32, 38.2, mouth)}`;

    case 'frenchie':
      return `<ellipse cx="20" cy="18" rx="5.5" ry="9" transform="rotate(-14 20 18)" fill="${c1}" ${s}/><ellipse cx="44" cy="18" rx="5.5" ry="9" transform="rotate(14 44 18)" fill="${c1}" ${s}/>
        <ellipse cx="20" cy="18.5" rx="2.8" ry="5.5" transform="rotate(-14 20 18.5)" fill="${c3}" opacity="0.55"/><ellipse cx="44" cy="18.5" rx="2.8" ry="5.5" transform="rotate(14 44 18.5)" fill="${c3}" opacity="0.55"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13" ry="9.5" fill="${c1}" ${s}/>${pat}
        <ellipse cx="32" cy="32" rx="14.5" ry="11.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(25.5, 38.5, 31.5, eye, c3)}${renderBlush(20.5, 43.5, 35.5)}<ellipse cx="32" cy="35" rx="2.3" ry="1.6" fill="${INK}"/>${renderCustomMouth(32, 38, mouth)}`;

    case 'wiener':
      return `<ellipse cx="15" cy="33" rx="4.2" ry="7.5" fill="${c2}" ${s}/><ellipse cx="49" cy="33" rx="4.2" ry="7.5" fill="${c2}" ${s}/>
        <ellipse cx="20" cy="53.5" rx="4" ry="2.6" fill="${c1}" ${s}/><ellipse cx="44" cy="53.5" rx="4" ry="2.6" fill="${c1}" ${s}/>
        <rect x="13" y="39" width="38" height="14" rx="7" fill="${c1}" ${s}/>${pat}
        <ellipse cx="32" cy="30" rx="14.5" ry="11.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(25.5, 38.5, 29.5, eye, c3)}${renderBlush(21, 43, 33.5)}<ellipse cx="32" cy="33.5" rx="2.5" ry="1.7" fill="${INK}"/>${renderCustomMouth(32, 36.5, mouth)}`;

    case 'pom':
      return `<circle cx="18" cy="35" r="8" fill="${c1}" ${s}/><circle cx="46" cy="35" r="8" fill="${c1}" ${s}/><circle cx="22" cy="45" r="8" fill="${c1}" ${s}/><circle cx="42" cy="45" r="8" fill="${c1}" ${s}/>
        <polygon points="21,23 19,13 28,20" fill="${c1}" ${s}/><polygon points="43,23 45,13 36,20" fill="${c1}" ${s}/>
        <circle cx="32" cy="36" r="15.5" fill="${c1}" ${s}/><circle cx="32" cy="39" r="10.5" fill="${c2}" opacity="0.7"/>${pat}
        ${renderCustomEyes(26, 38, 33, eye, c3)}${renderBlush(21, 43, 37)}<ellipse cx="32" cy="36.5" rx="2.2" ry="1.5" fill="${INK}"/>${renderCustomMouth(32, 39.2, mouth)}`;

    // ALIENS & COSMIC
    case 'alien':
      return `<path d="M24 20 L20 11 M40 20 L44 11" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="20" cy="10.5" r="3" fill="${c3}" ${s}/><circle cx="44" cy="10.5" r="3" fill="${c3}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="3.8" ry="2.8" fill="${c1}" ${s}/><ellipse cx="39" cy="53.5" rx="3.8" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="12" ry="9" fill="${c2}" ${s}/>${pat}
        <ellipse cx="32" cy="31" rx="15.5" ry="13" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(24, 40, 31.5, eye, c3, 2.4)}<circle cx="32" cy="26.5" r="2.6" fill="${INK}"/><circle cx="31.2" cy="25.7" r="0.9" fill="#fff"/>
        ${renderCustomMouth(32, 37.2, mouth)}`;

    case 'saucer':
      return `<path d="M22 46 L16 56 L48 56 L42 46 Z" fill="${c3}" opacity="0.24"/>
        <path d="M18 33 C18 18 46 18 46 33 Z" fill="${c2}" opacity="0.9" ${s}/><circle cx="32" cy="29" r="7.5" fill="${c1}" ${s}/>
        ${renderCustomEyes(29.2, 34.8, 28.5, eye, c3, 1.8)}
        <ellipse cx="32" cy="38" rx="22" ry="7.5" fill="${c1}" ${s}/>
        <circle cx="20" cy="38" r="2.2" fill="${c3}"/><circle cx="32" cy="40.5" r="2.4" fill="${c3}"/><circle cx="44" cy="38" r="2.2" fill="${c3}"/>`;

    case 'slime':
      return `<path d="M15 44 C15 24 22 18 32 18 C42 18 49 24 49 44 C49 52 42 54 32 54 C22 54 15 52 15 44 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="46" rx="12" ry="5.5" fill="${c2}" opacity="0.5"/>${pat}
        <ellipse cx="24" cy="26" rx="4.5" ry="2.4" transform="rotate(-24 24 26)" fill="#fff" opacity="0.55"/>
        ${renderCustomEyes(25.5, 38.5, 36.5, eye, c3)}${renderBlush(20.5, 43.5, 40.5)}${renderCustomMouth(32, 41.5, mouth)}`;

    case 'frog':
      return `<circle cx="22" cy="22" r="6.5" fill="${c1}" ${s}/><circle cx="42" cy="22" r="6.5" fill="${c1}" ${s}/>
        <ellipse cx="23" cy="53" rx="5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="41" cy="53" rx="5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="39" rx="17" ry="14" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="11.5" ry="7.5" fill="${c2}"/>${pat}
        ${renderCustomEyes(22, 42, 22, eye, c3, 2.6)}${renderBlush(20, 44, 36)}${renderCustomMouth(32, 37.5, mouth)}`;

    case 'moth':
      return `<ellipse cx="16" cy="34" rx="10" ry="13" transform="rotate(-22 16 34)" fill="${c2}" ${s}/><ellipse cx="48" cy="34" rx="10" ry="13" transform="rotate(22 48 34)" fill="${c2}" ${s}/>
        <circle cx="15" cy="31" r="3.5" fill="${c3}"/><circle cx="49" cy="31" r="3.5" fill="${c3}"/>
        <path d="M27 20 Q23 12 19 14 M37 20 Q41 12 45 14" stroke="${c3}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="32" cy="38" rx="11.5" ry="14.5" fill="${c1}" ${s}/>${pat}${shine}
        ${renderCustomEyes(27.5, 36.5, 34, eye, c3, 2.5)}${renderBlush(24, 40, 38)}${renderCustomMouth(32, 39.2, mouth)}`;

    case 'cyclops':
      return `<ellipse cx="24" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/>
        <circle cx="32" cy="35" r="16.5" fill="${c1}" ${s}/>${pat}${shine}
        <g class="sprite-eye-blink"><circle cx="32" cy="32" r="8.5" fill="#fff" ${s}/><circle cx="32" cy="32" r="4.6" fill="${c3}"/><circle cx="32" cy="32" r="2.4" fill="${INK}"/><circle cx="30" cy="30" r="1.4" fill="#fff"/></g>
        ${renderCustomMouth(32, 43.5, mouth)}`;

    case 'saturn':
      return `<ellipse cx="32" cy="37" rx="25" ry="7.5" transform="rotate(-14 32 37)" fill="none" stroke="${c3}" stroke-width="4.5" opacity="0.8"/>
        <circle cx="32" cy="35" r="15" fill="${c1}" ${s}/>${pat}${shine}
        <path d="M9 40 Q32 48 55 32" fill="none" stroke="${c2}" stroke-width="3" stroke-linecap="round"/>
        ${renderCustomEyes(26, 38, 32, eye, c3)}${renderBlush(21.5, 42.5, 36)}${renderCustomMouth(32, 37.5, mouth)}`;

    // TOONS
    case 'hare':
      return `<ellipse cx="25" cy="15" rx="4.2" ry="11" transform="rotate(-10 25 15)" fill="${c1}" ${s}/><ellipse cx="39" cy="15" rx="4.2" ry="11" transform="rotate(10 39 15)" fill="${c1}" ${s}/>
        <ellipse cx="25" cy="15.5" rx="2" ry="7" transform="rotate(-10 25 15.5)" fill="${c3}" opacity="0.7"/><ellipse cx="39" cy="15.5" rx="2" ry="7" transform="rotate(10 39 15.5)" fill="${c3}" opacity="0.7"/>
        <ellipse cx="24" cy="53.5" rx="4.8" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4.8" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="12.5" ry="9" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="7.5" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="32" rx="14" ry="11.5" fill="${c1}" ${s}/>
        ${renderCustomEyes(26.5, 37.5, 30.5, eye, c3)}${renderBlush(21.5, 42.5, 34.5)}
        <rect x="29.5" y="36.5" width="5" height="3.8" rx="1" fill="#fff" stroke="${INK}" stroke-width="1.2"/><ellipse cx="32" cy="34.5" rx="2.4" ry="1.6" fill="#fb7185"/>`;

    case 'duck':
      return `<path d="M29 18 Q32 10 36 16 Q39 11 40 19" stroke="${c1}" stroke-width="3" stroke-linecap="round" fill="none"/>
        <ellipse cx="25" cy="54" rx="5" ry="2.6" fill="${c3}" ${s}/><ellipse cx="39" cy="54" rx="5" ry="2.6" fill="${c3}" ${s}/>
        <ellipse cx="32" cy="44" rx="14" ry="10.5" fill="${c1}" ${s}/>${pat}<circle cx="32" cy="30" r="13.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(26, 38, 28.5, eye, c3)}${renderBlush(21, 43, 32)}<ellipse cx="32" cy="35" rx="7.5" ry="3.8" fill="${c3}" ${s}/>`;

    case 'coyote':
      return `<polygon points="17,28 13,10 27,20" fill="${c1}" ${s}/><polygon points="47,28 51,10 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="12.5" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="7.5" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/><polygon points="21,34 43,34 32,44" fill="${c2}"/>
        ${renderCustomEyes(26, 38, 30, eye, c3)}${renderBlush(21, 43, 34)}<circle cx="32" cy="36.5" r="2.4" fill="${INK}"/>${renderCustomMouth(32, 39.5, mouth)}`;

    case 'bear':
      return `<circle cx="19" cy="20" r="5.5" fill="${c1}" ${s}/><circle cx="45" cy="20" r="5.5" fill="${c1}" ${s}/>
        <circle cx="19" cy="20" r="2.6" fill="${c2}"/><circle cx="45" cy="20" r="2.6" fill="${c2}"/>
        <ellipse cx="24" cy="53.5" rx="4.5" ry="3" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4.5" ry="3" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="45" rx="14.5" ry="10" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="9" ry="6.5" fill="${c2}"/>${pat}
        <circle cx="32" cy="31" r="14.5" fill="${c1}" ${s}/><ellipse cx="32" cy="35.5" rx="7" ry="5" fill="${c2}"/>${shine}
        ${renderCustomEyes(25.5, 38.5, 29.5, eye, c3)}${renderBlush(20.5, 43.5, 33.5)}<ellipse cx="32" cy="34" rx="2.4" ry="1.7" fill="${INK}"/>${renderCustomMouth(32, 37, mouth)}`;

    case 'pig':
      return `<polygon points="18,24 15,15 26,20" fill="${c1}" ${s}/><polygon points="46,24 49,15 38,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4.2" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4.2" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="44" rx="14.5" ry="10.5" fill="${c1}" ${s}/>${pat}
        <circle cx="32" cy="31" r="14" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(25.5, 38.5, 29, eye, c3)}${renderBlush(20, 44, 33)}
        <ellipse cx="32" cy="35" rx="5.5" ry="3.8" fill="${c2}" ${s}/><circle cx="30" cy="35" r="1.2" fill="${INK}"/><circle cx="34" cy="35" r="1.2" fill="${INK}"/>`;

    case 'mouse':
      return `<circle cx="17" cy="20" r="7.5" fill="${c1}" ${s}/><circle cx="47" cy="20" r="7.5" fill="${c1}" ${s}/>
        <circle cx="17" cy="20" r="4" fill="${c3}" opacity="0.65"/><circle cx="47" cy="20" r="4" fill="${c3}" opacity="0.65"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="12.5" ry="9" fill="${c1}" ${s}/>${pat}<circle cx="32" cy="32" r="13" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(26, 38, 31, eye, c3)}${renderBlush(21, 43, 35)}<circle cx="32" cy="34.5" r="2" fill="#fb7185"/>${renderCustomMouth(32, 37.5, mouth)}`;

    case 'owl':
      return `<polygon points="18,22 14,13 26,18" fill="${c1}" ${s}/><polygon points="46,22 50,13 38,18" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="39" rx="16" ry="16" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="10.5" ry="9" fill="${c2}"/>${pat}
        <circle cx="25.5" cy="31" r="6" fill="#fff" ${s}/><circle cx="38.5" cy="31" r="6" fill="#fff" ${s}/>
        ${renderCustomEyes(25.5, 38.5, 31, eye, c3, 2.5)}<polygon points="29.5,35.5 34.5,35.5 32,40" fill="${c3}" stroke="${INK}" stroke-width="1.3"/>`;

    // LEGENDS
    case 'jumper':
      return `<ellipse cx="25" cy="54" rx="4.5" ry="2.8" fill="#78350f" ${s}/><ellipse cx="39" cy="54" rx="4.5" ry="2.8" fill="#78350f" ${s}/>
        <rect x="20" y="39" width="24" height="14" rx="6" fill="${c2}" ${s}/>${pat}<circle cx="26" cy="45" r="1.8" fill="${c3}"/><circle cx="38" cy="45" r="1.8" fill="${c3}"/>
        <circle cx="32" cy="30" r="12.5" fill="#fed7aa" ${s}/><path d="M18 26 C18 15 46 15 46 26 Z" fill="${c1}" ${s}/><rect x="17" y="24" width="32" height="4.5" rx="2.2" fill="${c1}" ${s}/>
        <circle cx="32" cy="20.5" r="3" fill="#fff"/><text x="32" y="22.3" text-anchor="middle" font-size="4.8" font-weight="900" fill="${c1}">V</text>
        ${renderCustomEyes(27, 37, 30.5, eye, c3, 2.2)}<path d="M25 35.5 Q28.5 38 32 35.5 Q35.5 38 39 35.5" stroke="#451a03" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;

    case 'speedster':
      return `<polygon points="15,24 8,28 17,32" fill="${c1}" ${s}/><polygon points="15,31 9,36 18,38" fill="${c1}" ${s}/>
        <polygon points="49,24 56,28 47,32" fill="${c1}" ${s}/><polygon points="49,31 55,36 46,38" fill="${c1}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="5.2" ry="3" fill="${c3}" ${s}/><ellipse cx="39" cy="53.5" rx="5.2" ry="3" fill="${c3}" ${s}/>
        <ellipse cx="32" cy="45" rx="12" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="7" ry="6" fill="#fed7aa"/>${pat}
        <circle cx="32" cy="30" r="13.5" fill="${c1}" ${s}/><ellipse cx="32" cy="35" rx="10" ry="5.8" fill="#fed7aa"/>${shine}
        ${renderCustomEyes(27, 37, 29.5, eye, c3)}${renderCustomMouth(32, 36.2, mouth)}`;

    case 'spark':
      return `<polygon points="18,26 11,9 26,20" fill="${c1}" ${s}/><polygon points="13.2,14 11,9 16.5,13" fill="${INK}"/>
        <polygon points="46,26 53,9 38,20" fill="${c1}" ${s}/><polygon points="50.8,14 53,9 47.5,13" fill="${INK}"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13" ry="10" fill="${c1}" ${s}/>${pat}<ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(25.5, 38.5, 30, eye, c3)}${renderBlush(20, 44, 35, c3)}${renderCustomMouth(32, 35.5, mouth)}`;

    case 'block':
      return `<rect x="21" y="49" width="8" height="6" rx="1.5" fill="${c2}" ${s}/><rect x="35" y="49" width="8" height="6" rx="1.5" fill="${c2}" ${s}/>
        <rect x="17" y="36" width="30" height="15" rx="3" fill="${c2}" ${s}/>${pat}
        <rect x="16" y="16" width="32" height="24" rx="4" fill="${c1}" ${s}/><rect x="16" y="16" width="32" height="7" rx="3" fill="${c3}" opacity="0.5"/>
        ${renderCustomEyes(25, 39, 29, eye, c3, 2.6)}${renderCustomMouth(32, 34.5, mouth)}`;

    case 'ghost':
      return `<path d="M16 34 C16 18 48 18 48 34 L48 53 L42 48 L36 53 L32 48 L28 53 L22 48 L16 53 Z" fill="${c1}" ${s}/>${pat}${shine}
        ${renderCustomEyes(25.5, 38.5, 33, eye, c3)}${renderBlush(20.5, 43.5, 37.5)}${renderCustomMouth(32, 39.2, mouth)}`;

    case 'chomper':
      return `<path d="M32 35 L48 25 A18 18 0 1 0 48 45 Z" fill="${c1}" ${s}/>${shine}
        <circle cx="51" cy="35" r="3" fill="${c3}" ${s}/>${renderCustomEyes(27, 35, 26.5, eye, c3, 2.3)}`;

    case 'shroom':
      return `<rect x="22" y="34" width="20" height="19" rx="7" fill="#fef3c7" ${s}/>
        <path d="M12 36 C12 16 52 16 52 36 Z" fill="${c1}" ${s}/>
        <circle cx="22" cy="26" r="4" fill="${c2}"/><circle cx="34" cy="22" r="4.5" fill="${c2}"/><circle cx="44" cy="28" r="3.5" fill="${c2}"/>
        ${renderCustomEyes(27, 37, 42, eye, c3, 2.3)}${renderBlush(23, 41, 45.5)}${renderCustomMouth(32, 46.5, mouth)}`;

    case 'invader':
      return `<path d="M22 16 H26 V20 H38 V16 H42 V20 H46 V24 H50 V38 H46 V32 H42 V42 H36 V48 H32 V42 H28 V48 H22 V42 H18 V32 H14 V38 H10 V24 H14 V20 H18 V16 Z" fill="${c1}" ${s}/>
        ${renderCustomEyes(25, 39, 29, eye, c3, 2.6)}${renderCustomMouth(32, 35.5, mouth)}`;

    case 'knight':
      return `<path d="M26 14 L32 8 L38 14" fill="${c3}" ${s}/><ellipse cx="25" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/><ellipse cx="39" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/>
        <rect x="19" y="38" width="26" height="15" rx="6" fill="${c1}" ${s}/>${pat}<rect x="17" y="16" width="30" height="23" rx="9" fill="${c2}" ${s}/>
        <rect x="21" y="24" width="22" height="9" rx="3.5" fill="${INK}"/><g class="sprite-eye-blink"><circle cx="27" cy="28.5" r="2.3" fill="${c3}"/><circle cx="37" cy="28.5" r="2.3" fill="${c3}"/></g>`;

    // POP
    case 'rocker':
      return `<polygon points="18,22 22,10 29,18 35,9 41,18 47,12 46,24" fill="${c1}" ${s}/><ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="${INK}"/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="${INK}"/>
        <rect x="19" y="39" width="26" height="14" rx="6" fill="#1e293b" ${s}/>${pat}<circle cx="32" cy="30" r="12.5" fill="#fde68a" ${s}/>
        ${renderCustomEyes(27, 37, 29.5, eye, c3, 2.3)}${renderBlush(22.5, 41.5, 33)}${renderCustomMouth(32, 34.8, mouth)}`;

    case 'dj':
      return `<path d="M16 30 C16 14 48 14 48 30" stroke="${c1}" stroke-width="4" fill="none"/><rect x="12" y="25" width="6" height="12" rx="3" fill="${c3}" ${s}/><rect x="46" y="25" width="6" height="12" rx="3" fill="${c3}" ${s}/>
        <ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/>
        <rect x="19" y="39" width="26" height="14" rx="6" fill="${c2}" ${s}/>${pat}<circle cx="32" cy="30" r="12.5" fill="#fed7aa" ${s}/>
        <rect x="21.5" y="26" width="21" height="6.5" rx="3" fill="${INK}"/><rect x="23.5" y="28" width="17" height="2.2" rx="1" fill="${c1}"/>${renderCustomMouth(32, 36, mouth)}`;

    case 'skater':
      return `<rect x="14" y="51" width="36" height="4.5" rx="2.2" fill="${c3}" ${s}/><circle cx="21" cy="56" r="2.4" fill="#f8fafc" ${s}/><circle cx="43" cy="56" r="2.4" fill="#f8fafc" ${s}/>
        <rect x="20" y="38" width="24" height="13" rx="6" fill="${c1}" ${s}/>${pat}<circle cx="32" cy="29" r="12" fill="#fed7aa" ${s}/>
        <path d="M19 25 C19 16 45 16 45 25 Z" fill="${c2}" ${s}/><rect x="33" y="22.5" width="15" height="3.6" rx="1.6" fill="${c1}" ${s}/>
        ${renderCustomEyes(27, 37, 30, eye, c3, 2.2)}${renderCustomMouth(32, 35, mouth)}`;

    case 'sneaker':
      return `<path d="M14 45 L14 27 Q14 23 20 23 L29 23 Q34 32 45 34 Q52 36 52 45 Z" fill="${c1}" ${s}/>
        <rect x="13" y="44" width="40" height="7" rx="3.5" fill="#f8fafc" ${s}/><line x1="25" y1="27" x2="31" y2="27" stroke="#fff" stroke-width="2"/><line x1="27" y1="31" x2="33" y2="31" stroke="#fff" stroke-width="2"/>
        ${renderCustomEyes(22, 33, 37, eye, c3, 2.3)}${renderBlush(18, 38, 40.5)}${renderCustomMouth(28, 41.5, mouth)}`;

    case 'chef':
      return `<path d="M21 22 C16 16 22 10 28 13 C31 8 36 8 38 13 C44 10 49 16 43 22 Z" fill="#fff" ${s}/><rect x="21" y="20" width="22" height="5" rx="2" fill="#f1f5f9" ${s}/>
        <ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="#1e293b"/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="#1e293b"/>
        <rect x="19" y="40" width="26" height="13.5" rx="6" fill="#fff" ${s}/><path d="M25 40 L32 45 L39 40" stroke="${c2}" stroke-width="2.5" fill="none"/>
        <circle cx="32" cy="32" r="11.5" fill="#fed7aa" ${s}/>${renderCustomEyes(27.5, 36.5, 31.5, eye, c3, 2.2)}${renderBlush(23.5, 40.5, 34.5)}${renderCustomMouth(32, 36.5, mouth)}`;

    case 'astro':
      return `<ellipse cx="25" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/><ellipse cx="39" cy="53.5" rx="4.5" ry="2.8" fill="${c2}" ${s}/>
        <rect x="19" y="39" width="26" height="14" rx="6" fill="${c1}" ${s}/>${pat}<circle cx="32" cy="28" r="14.5" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="28.5" rx="10.5" ry="8.5" fill="#0f172a" stroke="${c2}" stroke-width="1.6"/>
        <path d="M24 25 Q28 21.5 34 22.5" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.55"/>
        <g class="sprite-eye-blink"><circle cx="28" cy="29.5" r="2.1" fill="${c3}"/><circle cx="36" cy="29.5" r="2.1" fill="${c3}"/></g>`;

    // BOTS
    case 'crt':
      return `<path d="M25 18 L20 11 M39 18 L44 11" stroke="${c1}" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="22" y="49" width="6.5" height="5.5" rx="2" fill="${c1}" ${s}/><rect x="35.5" y="49" width="6.5" height="5.5" rx="2" fill="${c1}" ${s}/>
        <rect x="14" y="18" width="36" height="31" rx="7" fill="${c1}" ${s}/><rect x="19" y="23" width="26" height="19" rx="4" fill="${c2}" stroke="${INK}" stroke-width="1.4"/>
        <g class="sprite-eye-blink"><circle cx="27" cy="31" r="2.6" fill="${c3}"/><circle cx="37" cy="31" r="2.6" fill="${c3}"/></g>
        <path d="M28 36.5 Q32 39.5 36 36.5" stroke="${c3}" stroke-width="2" stroke-linecap="round" fill="none"/>`;

    case 'cassette':
      return `<rect x="22" y="49" width="6" height="5.5" rx="2" fill="${c1}" ${s}/><rect x="36" y="49" width="6" height="5.5" rx="2" fill="${c1}" ${s}/>
        <rect x="12" y="20" width="40" height="29" rx="5" fill="${c1}" ${s}/><rect x="16" y="25" width="32" height="14" rx="2.5" fill="${c2}"/>
        <circle cx="24" cy="32" r="4" fill="#fff" ${s}/><circle cx="40" cy="32" r="4" fill="#fff" ${s}/>
        <circle cx="24" cy="32" r="1.6" fill="${INK}"/><circle cx="40" cy="32" r="1.6" fill="${INK}"/>
        <polygon points="22,49 25,42 39,42 42,49" fill="${c3}" ${s}/>`;

    case 'floppy':
      return `<rect x="22" y="50" width="6" height="5" rx="2" fill="${c2}" ${s}/><rect x="36" y="50" width="6" height="5" rx="2" fill="${c2}" ${s}/>
        <polygon points="15,17 44,17 49,22 49,50 15,50" fill="${c1}" ${s}/>
        <rect x="22" y="17" width="18" height="11" rx="1.5" fill="#cbd5e1" ${s}/><rect x="33" y="19" width="4" height="7" fill="${INK}"/>
        <rect x="19" y="32" width="26" height="15" rx="2" fill="#f8fafc" ${s}/>
        ${renderCustomEyes(26.5, 37.5, 38.5, eye, c3, 2.2)}${renderCustomMouth(32, 43, mouth)}`;

    case 'tank':
      return `<rect x="12" y="43" width="40" height="10" rx="5" fill="#334155" ${s}/>
        <circle cx="19" cy="48" r="2.6" fill="${c3}"/><circle cx="32" cy="48" r="2.6" fill="${c3}"/><circle cx="45" cy="48" r="2.6" fill="${c3}"/>
        <rect x="17" y="30" width="30" height="14" rx="5" fill="${c1}" ${s}/><rect x="22" y="19" width="20" height="12" rx="4" fill="${c2}" ${s}/>
        <rect x="42" y="23" width="12" height="4.2" rx="2" fill="${c1}" ${s}/>${renderCustomEyes(27, 37, 36.5, eye, c3, 2.3)}`;

    case 'mechcat':
      return `<polygon points="18,26 16,12 28,20" fill="${c2}" ${s}/><polygon points="46,26 48,12 36,20" fill="${c2}" ${s}/>
        <rect x="22" y="49" width="7" height="5.5" rx="2" fill="${c2}" ${s}/><rect x="35" y="49" width="7" height="5.5" rx="2" fill="${c2}" ${s}/>
        <rect x="19" y="38" width="26" height="13" rx="5" fill="${c2}" ${s}/>${pat}<rect x="16" y="19" width="32" height="21" rx="8" fill="${c1}" ${s}/>
        <rect x="21" y="25" width="22" height="9" rx="4" fill="#0f172a"/><g class="sprite-eye-blink"><circle cx="27" cy="29.5" r="2.4" fill="${c3}"/><circle cx="37" cy="29.5" r="2.4" fill="${c3}"/></g>`;

    case 'drone':
      return `<rect x="11" y="18" width="14" height="3.5" rx="1.8" fill="${c3}" ${s}/><rect x="39" y="18" width="14" height="3.5" rx="1.8" fill="${c3}" ${s}/>
        <path d="M18 21 L22 27 M46 21 L42 27" stroke="${INK}" stroke-width="2"/><circle cx="32" cy="36" r="15" fill="${c1}" ${s}/>
        <circle cx="32" cy="36" r="9" fill="#0f172a" stroke="${c2}" stroke-width="1.8"/><g class="sprite-eye-blink"><circle cx="32" cy="36" r="4.5" fill="${c3}"/><circle cx="30.5" cy="34.5" r="1.5" fill="#fff"/></g>`;

    // MYTHIC
    case 'dragon':
      return `<path d="M16 33 L6 21 L12 40 Z M48 33 L58 21 L52 40 Z" fill="${c2}" ${s}/>
        <polygon points="22,20 18,10 27,17" fill="${c3}" ${s}/><polygon points="42,20 46,10 37,17" fill="${c3}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4.5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4.5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13.5" ry="10.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="8" ry="7" fill="${c3}" opacity="0.85"/>${pat}
        <ellipse cx="32" cy="29.5" rx="14" ry="11.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(26, 38, 29, eye, c3)}${renderBlush(21.5, 42.5, 33)}${renderCustomMouth(32, 34.2, mouth)}`;

    case 'phoenix':
      return `<path d="M18 37 Q5 24 12 16 Q19 25 22 30 M46 37 Q59 24 52 16 Q45 25 42 30" fill="${c2}" ${s}/>
        <path d="M27 17 L32 8 L37 17" fill="${c3}" ${s}/><ellipse cx="32" cy="42" rx="13" ry="11.5" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="7.5" ry="7" fill="${c2}"/>${pat}
        <circle cx="32" cy="28" r="12" fill="${c1}" ${s}/>${shine}${renderCustomEyes(27, 37, 27.5, eye, c3)}${renderBlush(23, 41, 31)}<polygon points="29,31.5 35,31.5 32,36" fill="${c2}" stroke="${INK}" stroke-width="1.3"/>`;

    case 'kitsune':
      return `<path d="M44 46 Q56 40 53 26 Q47 33 43 38" fill="${c2}" ${s}/><polygon points="18,26 14,10 27,20" fill="${c1}" ${s}/><polygon points="46,26 50,10 37,20" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="13" ry="9.5" fill="${c1}" ${s}/><ellipse cx="32" cy="46.5" rx="8" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/><path d="M21 35 Q32 30 43 35 Q41 42 32 43 Q23 42 21 35 Z" fill="${c2}"/>
        ${renderCustomEyes(26, 38, 30.5, eye, c3)}${renderBlush(21, 43, 34.5)}<ellipse cx="32" cy="35" rx="2.3" ry="1.6" fill="${INK}"/>${renderCustomMouth(32, 37.8, mouth)}`;

    case 'golem':
      return `<polygon points="20,16 26,8 32,16 38,9 44,16" fill="${c3}" ${s}/><rect x="19" y="48" width="9" height="7" rx="2.5" fill="${c1}" ${s}/><rect x="36" y="48" width="9" height="7" rx="2.5" fill="${c1}" ${s}/>
        <polygon points="15,24 22,16 42,16 49,24 46,49 18,49" fill="${c1}" ${s}/>${pat}
        <g class="sprite-eye-blink"><circle cx="26" cy="28" r="3" fill="${c3}"/><circle cx="38" cy="28" r="3" fill="${c3}"/></g>${renderCustomMouth(32, 35.5, mouth)}`;

    case 'hydra':
      return `<ellipse cx="32" cy="46" rx="15" ry="9" fill="${c1}" ${s}/>${pat}
        <circle cx="19" cy="29" r="8" fill="${c1}" ${s}/><circle cx="45" cy="29" r="8" fill="${c1}" ${s}/><circle cx="32" cy="24" r="9.5" fill="${c2}" ${s}/>
        ${renderCustomEyes(28.5, 35.5, 23.5, eye, c3, 2)}<circle cx="19" cy="28.5" r="2" fill="${INK}"/><circle cx="45" cy="28.5" r="2" fill="${INK}"/>${renderCustomMouth(32, 27.5, mouth)}`;

    // SNACKS (15 totally distinct food silhouettes!)
    case 'boba':
      return `<rect x="29.5" y="7" width="5" height="14" rx="1.8" fill="${c3}" ${s}/><path d="M18 22 L46 22 L42 53 L22 53 Z" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="22" rx="14.5" ry="4" fill="${c2}" ${s}/><circle cx="25" cy="48" r="2.6" fill="${INK}"/><circle cx="32" cy="49" r="2.6" fill="${INK}"/><circle cx="39" cy="48" r="2.6" fill="${INK}"/>
        ${renderCustomEyes(26.5, 37.5, 34, eye, c3)}${renderBlush(22, 42, 37.5)}${renderCustomMouth(32, 38.5, mouth)}`;

    case 'ramen':
      return `<path d="M22 14 Q24 9 22 6 M32 13 Q34 8 32 5 M42 14 Q44 9 42 6" stroke="${c3}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.7"/>
        <ellipse cx="32" cy="28" rx="18" ry="8" fill="${c2}" ${s}/><circle cx="40" cy="26" r="4" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="40" cy="26" r="1.8" fill="#fb7185"/>
        <path d="M14 29 C14 48 22 54 32 54 C42 54 50 48 50 29 Z" fill="${c1}" ${s}/>${pat}
        ${renderCustomEyes(26, 38, 40, eye, c3)}${renderBlush(21, 43, 43.5)}${renderCustomMouth(32, 44.8, mouth)}`;

    case 'taco':
      return `<path d="M13 42 C13 21 51 21 51 42 Z" fill="${c2}" ${s}/><circle cx="24" cy="29" r="4" fill="${c3}"/><circle cx="39" cy="29" r="4" fill="${c3}"/>
        <path d="M11 43 C11 26 53 26 53 43 C53 51 44 53 32 53 C20 53 11 51 11 43 Z" fill="${c1}" ${s}/>${pat}
        ${renderCustomEyes(25.5, 38.5, 40, eye, c3)}${renderBlush(20.5, 43.5, 43.5)}${renderCustomMouth(32, 44.8, mouth)}`;

    case 'donut':
      return `<circle cx="32" cy="35" r="19" fill="${c2}" ${s}/><path d="M14 34 C14 19 50 19 50 34 C47 38 43 35 40 38 C36 41 33 36 29 39 C25 41 21 36 18 38 C15 39 14 36 14 34 Z" fill="${c1}" ${s}/>
        <circle cx="32" cy="35" r="5.5" fill="#090d16"/><rect x="22" y="22" width="4" height="1.8" rx="0.9" transform="rotate(-25 22 22)" fill="${c3}"/><rect x="38" y="22" width="4" height="1.8" rx="0.9" transform="rotate(20 38 22)" fill="#fde047"/>
        ${renderCustomEyes(23, 41, 34, eye, c3, 2.4)}${renderBlush(19, 45, 38)}`;

    case 'sushi':
      return `<rect x="14" y="31" width="36" height="20" rx="8" fill="${c2}" ${s}/>
        <path d="M12 33 C12 20 52 20 52 33 Z" fill="${c1}" ${s}/><path d="M20 24 L24 31 M30 22 L34 31 M40 24 L43 31" stroke="#fff" stroke-width="1.6" opacity="0.5"/>
        <rect x="27" y="22" width="10" height="29" fill="${c3}" ${s}/>
        ${renderCustomEyes(22, 42, 41, eye, c3, 2.3)}${renderBlush(18, 46, 44.5)}${renderCustomMouth(32, 45, mouth)}`;

    case 'pizza':
      return `<path d="M15 20 Q32 13 49 20 L48 26 Q32 20 16 26 Z" fill="${c1}" ${s}/>
        <polygon points="16,25 48,25 32,55" fill="${c2}" ${s}/><circle cx="25" cy="32" r="3.4" fill="${c3}"/><circle cx="38" cy="34" r="3.2" fill="${c3}"/><circle cx="32" cy="45" r="2.8" fill="${c3}"/>
        ${renderCustomEyes(26.5, 37.5, 33, eye, c3, 2.3)}${renderCustomMouth(32, 38, mouth)}`;

    case 'bao':
      return `<path d="M14 42 C14 25 23 19 32 16 C41 19 50 25 50 42 C50 51 42 53 32 53 C22 53 14 51 14 42 Z" fill="${c1}" ${s}/>
        <path d="M27 20 L32 16 L37 20 M32 16 V23" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>${pat}
        ${renderCustomEyes(25.5, 38.5, 36.5, eye, c3)}${renderBlush(20.5, 43.5, 40.5)}${renderCustomMouth(32, 41.5, mouth)}`;

    case 'waffle':
      return `<rect x="14" y="18" width="36" height="34" rx="8" fill="${c1}" ${s}/>
        <path d="M22 22 V48 M32 22 V48 M42 22 V48 M18 28 H46 M18 38 H46" stroke="${c2}" stroke-width="2" opacity="0.55"/>
        <rect x="27" y="16" width="10" height="7" rx="2" fill="#fde047" ${s}/>
        ${renderCustomEyes(25.5, 38.5, 34, eye, c3)}${renderBlush(20.5, 43.5, 38)}${renderCustomMouth(32, 39.5, mouth)}`;

    case 'onigiri':
      return `<path d="M32 14 C38 14 50 38 50 46 C50 52 44 54 32 54 C20 54 14 52 14 46 C14 38 26 14 32 14 Z" fill="${c1}" ${s}/>
        <rect x="23" y="42" width="18" height="12" rx="2" fill="${c2}" ${s}/>
        ${renderCustomEyes(26, 38, 34, eye, c3)}${renderBlush(21, 43, 37.5)}${renderCustomMouth(32, 38.5, mouth)}`;

    case 'cone':
      return `<polygon points="20,34 44,34 32,56" fill="${c2}" ${s}/><path d="M24 34 L34 50 M34 34 L27 46" stroke="${INK}" stroke-width="1.2" opacity="0.45"/>
        <ellipse cx="32" cy="32" rx="14.5" ry="7.5" fill="${c1}" ${s}/><ellipse cx="32" cy="24" rx="11.5" ry="6.5" fill="${c1}" ${s}/><path d="M26 20 Q32 9 38 20 Z" fill="${c1}" ${s}/>
        ${renderCustomEyes(27, 37, 29, eye, c3, 2.2)}${renderBlush(22.5, 41.5, 32)}${renderCustomMouth(32, 33, mouth)}`;

    case 'burger':
      return `<rect x="14" y="44" width="36" height="8" rx="4" fill="${c1}" ${s}/><rect x="12" y="37" width="40" height="7" rx="3" fill="#78350f" ${s}/>
        <path d="M12 36 Q17 32 22 36 Q27 32 32 36 Q37 32 42 36 Q47 32 52 36" stroke="${c2}" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M14 34 C14 17 50 17 50 34 Z" fill="${c1}" ${s}/><circle cx="24" cy="23" r="1.2" fill="#fef3c7"/><circle cx="32" cy="21" r="1.2" fill="#fef3c7"/><circle cx="40" cy="23" r="1.2" fill="#fef3c7"/>
        ${renderCustomEyes(25.5, 38.5, 29.5, eye, c3, 2.3)}${renderCustomMouth(32, 33, mouth)}`;

    case 'croissant':
      return `<path d="M12 41 C12 24 24 19 32 19 C40 19 52 24 52 41 C52 47 45 48 41 44 C38 41 26 41 23 44 C19 48 12 47 12 41 Z" fill="${c1}" ${s}/>
        <path d="M23 22 Q20 34 23 43 M41 22 Q44 34 41 43" stroke="${c2}" stroke-width="2" fill="none"/>
        ${renderCustomEyes(26.5, 37.5, 31, eye, c3, 2.4)}${renderBlush(22, 42, 34.5)}${renderCustomMouth(32, 35.5, mouth)}`;

    case 'soda':
      return `<rect x="19" y="16" width="26" height="37" rx="5" fill="${c1}" ${s}/><ellipse cx="32" cy="16" rx="13" ry="3.5" fill="#cbd5e1" ${s}/>
        <rect x="19" y="25" width="26" height="19" fill="${c2}" opacity="0.5"/>${pat}
        <circle cx="23" cy="11" r="2" fill="${c3}" class="sprite-spark"/><circle cx="38" cy="10" r="1.6" fill="#fff" class="sprite-spark"/>
        ${renderCustomEyes(26.5, 37.5, 33, eye, c3, 2.3)}${renderBlush(22.5, 41.5, 36.5)}${renderCustomMouth(32, 38, mouth)}`;

    case 'chili':
      return `<path d="M32 16 Q35 9 41 11" stroke="${c2}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M24 20 C24 16 40 16 41 23 C43 36 37 51 22 54 C19 54 18 50 22 46 C26 41 24 31 24 20 Z" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(28, 36, 30, eye, c3, 2.2)}${renderBlush(25, 39, 34)}${renderCustomMouth(32, 35.5, mouth)}`;

    // DINOS
    case 'trex':
      return `<path d="M42 46 Q53 45 55 37 L46 40 Z" fill="${c1}" ${s}/><ellipse cx="24" cy="53.5" rx="4.8" ry="2.8" fill="${c1}" ${s}/><ellipse cx="38" cy="53.5" rx="4.8" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="31" cy="44" rx="13" ry="10.5" fill="${c1}" ${s}/><ellipse cx="29" cy="45" rx="7.5" ry="7" fill="${c2}"/>${pat}
        <rect x="17" y="17" width="29" height="21" rx="9" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(24.5, 36.5, 26.5, eye, c3)}${renderBlush(20, 41, 31)}${renderCustomMouth(30, 32.8, mouth)}`;

    case 'stego':
      return `<polygon points="18,24 14,14 23,19" fill="${c2}" ${s}/><polygon points="28,19 32,9 36,19" fill="${c2}" ${s}/><polygon points="41,19 50,14 46,24" fill="${c2}" ${s}/>
        <ellipse cx="23" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="41" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="39" rx="17.5" ry="14" fill="${c1}" ${s}/><ellipse cx="32" cy="44" rx="11" ry="7" fill="${c3}" opacity="0.6"/>${pat}${shine}
        ${renderCustomEyes(25.5, 38.5, 35.5, eye, c3)}${renderBlush(20.5, 43.5, 39.5)}${renderCustomMouth(32, 40.5, mouth)}`;

    case 'trike':
      return `<circle cx="32" cy="27" r="16" fill="${c2}" ${s}/><polygon points="22,19 18,9 26,17" fill="#fff" ${s}/><polygon points="42,19 46,9 38,17" fill="#fff" ${s}/>
        <ellipse cx="24" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="43" rx="14" ry="11" fill="${c1}" ${s}/>${pat}<circle cx="32" cy="31" r="12.5" fill="${c1}" ${s}/>
        ${renderCustomEyes(26.5, 37.5, 30.5, eye, c3)}<polygon points="30,33 34,33 32,27" fill="#fff" ${s}/>${renderCustomMouth(32, 36.5, mouth)}`;

    case 'ptero':
      return `<polygon points="32,33 5,20 14,42" fill="${c2}" ${s}/><polygon points="32,33 59,20 50,42" fill="${c2}" ${s}/>
        <polygon points="28,21 32,8 36,21" fill="${c3}" ${s}/><ellipse cx="32" cy="36" rx="11" ry="13" fill="${c1}" ${s}/>${pat}
        ${renderCustomEyes(27.5, 36.5, 31, eye, c3, 2.3)}<polygon points="28.5,35 35.5,35 32,41" fill="${c3}" ${s}/>`;

    case 'bronto':
      return `<ellipse cx="23" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/><ellipse cx="41" cy="53" rx="4.5" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="15" ry="10" fill="${c1}" ${s}/>${pat}<rect x="26" y="18" width="12" height="24" rx="6" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="20" rx="11.5" ry="8.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(27, 37, 19.5, eye, c3, 2.2)}${renderBlush(23, 41, 22.5)}${renderCustomMouth(32, 23.5, mouth)}`;

    case 'mammoth':
      return `<ellipse cx="16" cy="32" rx="6" ry="9" fill="${c2}" ${s}/><ellipse cx="48" cy="32" rx="6" ry="9" fill="${c2}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4.8" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4.8" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="37" rx="16.5" ry="16" fill="${c1}" ${s}/>${pat}
        <path d="M22 41 Q18 48 25 48 M42 41 Q46 48 39 48" stroke="#fef3c7" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M32 36 Q32 45 36 45" stroke="${c1}" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        ${renderCustomEyes(25.5, 38.5, 31, eye, c3)}${renderBlush(20.5, 43.5, 35)}`;

    case 'kaiju':
      return `<polygon points="27,16 32,7 37,16" fill="${c2}" ${s}/><polygon points="17,22 12,13 22,19" fill="${c2}" ${s}/><polygon points="47,22 52,13 42,19" fill="${c2}" ${s}/>
        <ellipse cx="23" cy="53.5" rx="5" ry="3" fill="${c1}" ${s}/><ellipse cx="41" cy="53.5" rx="5" ry="3" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="43" rx="15" ry="11.5" fill="${c1}" ${s}/><ellipse cx="32" cy="45" rx="9" ry="7.5" fill="${c2}" opacity="0.75"/>${pat}
        <ellipse cx="32" cy="29" rx="14.5" ry="11.5" fill="${c1}" ${s}/>
        ${renderCustomEyes(26, 38, 28, eye, c3)}${renderBlush(21, 43, 32.5)}${renderCustomMouth(32, 34, mouth)}`;

    // FANTASY
    case 'mage':
      return `<ellipse cx="25" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/><ellipse cx="39" cy="53.5" rx="4.2" ry="2.8" fill="${c1}" ${s}/>
        <path d="M18 52 L24 34 L40 34 L46 52 Z" fill="${c1}" ${s}/>${pat}<circle cx="32" cy="32" r="10.5" fill="#0f172a" ${s}/>
        <g class="sprite-eye-blink"><circle cx="28" cy="32" r="2.4" fill="${c3}"/><circle cx="36" cy="32" r="2.4" fill="${c3}"/></g>
        <path d="M13 26 Q32 21 51 26 Q32 30 13 26 Z" fill="${c1}" ${s}/><polygon points="20,25 32,7 44,25" fill="${c1}" ${s}/><rect x="22" y="21" width="20" height="3.2" rx="1.5" fill="${c3}"/>`;

    case 'potion':
      return `<rect x="27" y="10" width="10" height="6" rx="2" fill="#d97706" ${s}/><rect x="25" y="15" width="14" height="6" rx="2" fill="#cbd5e1" ${s}/>
        <circle cx="32" cy="38" r="16.5" fill="#e2e8f0" opacity="0.28" ${s}/><path d="M17 38 A15 15 0 1 0 47 38 Z" fill="${c1}" ${s}/>
        <circle cx="25" cy="35" r="2" fill="${c3}" opacity="0.8"/><circle cx="39" cy="33" r="1.5" fill="#fff" opacity="0.8"/>
        ${renderCustomEyes(26, 38, 41, eye, c3, 2.3)}${renderBlush(21.5, 42.5, 44.5)}${renderCustomMouth(32, 45.5, mouth)}`;

    case 'mimic':
      return `<rect x="15" y="23" width="34" height="29" rx="5" fill="${c1}" ${s}/><rect x="15" y="34" width="34" height="5" fill="${INK}"/>
        <polygon points="20,34 22.5,38.5 25,34" fill="#fff"/><polygon points="39,34 41.5,38.5 44,34" fill="#fff"/>
        <rect x="15" y="23" width="34" height="11" rx="4" fill="${c1}" ${s}/><rect x="28" y="31" width="8" height="8" rx="2" fill="${c2}" ${s}/>
        <g class="sprite-eye-blink"><circle cx="23.5" cy="28.5" r="2.5" fill="${c2}"/><circle cx="40.5" cy="28.5" r="2.5" fill="${c2}"/></g>`;

    case 'goblin':
      return `<polygon points="17,31 7,26 17,36" fill="${c1}" ${s}/><polygon points="47,31 57,26 47,36" fill="${c1}" ${s}/>
        <ellipse cx="24" cy="53.5" rx="4.2" ry="2.8" fill="${c2}" ${s}/><ellipse cx="40" cy="53.5" rx="4.2" ry="2.8" fill="${c2}" ${s}/>
        <ellipse cx="32" cy="45" rx="12.5" ry="9" fill="${c2}" ${s}/>${pat}<ellipse cx="32" cy="31" rx="14.5" ry="12" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(25.5, 38.5, 30.5, eye, c3)}${renderBlush(20.5, 43.5, 34.5)}${renderCustomMouth(32, 35.8, mouth)}`;

    case 'deer':
      return `<path d="M23 20 L18 10 M21 15 L15 14 M41 20 L46 10 M43 15 L49 14" stroke="${c3}" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="24" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/><ellipse cx="40" cy="53.5" rx="4" ry="2.8" fill="${c1}" ${s}/>
        <ellipse cx="32" cy="44" rx="13" ry="10" fill="${c1}" ${s}/><ellipse cx="32" cy="46" rx="8" ry="6" fill="${c2}"/>${pat}
        <ellipse cx="32" cy="30" rx="13.5" ry="11.5" fill="${c1}" ${s}/>${shine}
        ${renderCustomEyes(26.5, 37.5, 30, eye, c3)}${renderBlush(22, 42, 34)}<ellipse cx="32" cy="34" rx="2.3" ry="1.6" fill="${INK}"/>${renderCustomMouth(32, 37, mouth)}`;

    case 'fairy':
      return `<ellipse cx="17" cy="34" rx="9" ry="12" transform="rotate(-28 17 34)" fill="${c2}" opacity="0.82" ${s}/>
        <ellipse cx="47" cy="34" rx="9" ry="12" transform="rotate(28 47 34)" fill="${c2}" opacity="0.82" ${s}/>
        <circle cx="32" cy="35" r="14" fill="${c1}" ${s}/>${pat}${shine}
        ${renderCustomEyes(26.5, 37.5, 34, eye, c3)}${renderBlush(22, 42, 38)}${renderCustomMouth(32, 39, mouth)}`;

    case 'starlord':
    default:
      return `<polygon points="32,10 38.5,24 54,26 42.5,37 45.5,53 32,45.5 18.5,53 21.5,37 10,26 25.5,24" fill="${c1}" ${s}/>
        <circle cx="32" cy="34" r="11" fill="${c2}" opacity="0.45"/>${pat}
        ${renderCustomEyes(27, 37, 32, eye, c3)}${renderBlush(22.5, 41.5, 36)}${renderCustomMouth(32, 37.5, mouth)}`;
  }
}

function renderAccessory(acc: AccessoryId, c1: string, c2: string, c3: string): string {
  const s = `stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"`;
  switch (acc) {
    case 'none':
      return '';
    case 'flower':
      return `<g transform="translate(41,14)"><circle cx="0" cy="-3" r="2.6" fill="#f9a8d4" ${s}/><circle cx="3" cy="0" r="2.6" fill="#f9a8d4" ${s}/><circle cx="0" cy="3" r="2.6" fill="#f9a8d4" ${s}/><circle cx="-3" cy="0" r="2.6" fill="#f9a8d4" ${s}/><circle cx="0" cy="0" r="2" fill="#fde047"/></g>`;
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
    case 'beret':
      return `<ellipse cx="30" cy="16" rx="13" ry="5" transform="rotate(-10 30 16)" fill="#f43f5e" ${s}/><path d="M29 11 L30 7" stroke="#f43f5e" stroke-width="2" stroke-linecap="round"/>`;
    case 'crown':
      return `<polygon points="22,18 24,8 29,14 32,6 35,14 40,8 42,18" fill="#facc15" ${s}/><circle cx="32" cy="14" r="1.8" fill="#f43f5e"/>`;
    case 'angel':
      return `<ellipse cx="32" cy="8.5" rx="9" ry="2.6" fill="none" stroke="#fde047" stroke-width="2.2"/>`;
    case 'holo':
      return `<ellipse cx="32" cy="8.5" rx="10" ry="2.8" fill="none" stroke="#22d3ee" stroke-width="2"/><polygon points="32,3 35,8 32,13 29,8" fill="#f472b6" opacity="0.9"/>`;
    case 'clubvip':
      return `<polygon points="22,17 25,7 30,13 32,5 34,13 39,7 42,17" fill="#34d399" ${s}/><polygon points="32,9 35,13 32,17 29,13" fill="#fde047"/>`;
  }
}

// Lazy cache so building 3,600 completely individual sprites takes < 5ms
const SVG_CACHE = new Map<string, string>();
const DATA_URI_CACHE = new Map<string, string>();

interface InternalSpriteSpec {
  base: BaseCharacter;
  ed: EditionDef;
  c1: string;
  c2: string;
  c3: string;
  eye: EyeStyle;
  mouth: MouthStyle;
  pattern: PatternStyle;
  backAddon: BackAddon;
  prop: PropId;
}

const SPEC_MAP = new Map<string, InternalSpriteSpec>();

export function getSpriteSvgInner(sprite: Pick<ArcadeSprite, 'id'>): string {
  const cached = SVG_CACHE.get(sprite.id);
  if (cached) return cached;
  const spec = SPEC_MAP.get(sprite.id);
  if (!spec) return '';
  const { base, ed, c1, c2, c3, eye, mouth, pattern, backAddon, prop } = spec;
  const svg =
    renderAura(ed.rarity, c1, c2, c3) +
    renderBackAddon(backAddon, c1, c2, c3) +
    renderCharacterBody(base.shape, c1, c2, c3, eye, mouth, pattern) +
    renderAccessory(ed.accessory, c1, c2, c3) +
    renderProp(prop, c3);
  if (SVG_CACHE.size > 600) {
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

// INTERLEAVED BY WAVE: For each series, Wave 0 shows all 15 DIFFERENT species first,
// then Wave 1 shows all 15 DIFFERENT species with unique expressions, patterns, wings, props & shifted palettes!
// Zero consecutive cards ever repeat a species!
function buildCatalog(): ArcadeSprite[] {
  const list: ArcadeSprite[] = [];
  let num = 1;

  for (const seriesMeta of SPRITE_SERIES) {
    const seriesChars = BASE_CHARACTERS.filter((c) => c.series === seriesMeta.id);

    for (let edIdx = 0; edIdx < EDITIONS.length; edIdx++) {
      const ed = EDITIONS[edIdx];
      for (let charIdx = 0; charIdx < seriesChars.length; charIdx++) {
        const base = seriesChars[charIdx];
        const id = `${base.series}-${base.slug}-${ed.id}`;
        const h = hash32(id);

        // Unique per-sprite color harmony: each character keeps its own shifted palette instead of a uniform stamp!
        const extraHue = edIdx === 0 ? 0 : ((h % 38) - 19);
        const [c1, c2, c3] = ed.tintOverride
          ? [
              shiftColor(ed.tintOverride[0], (h % 22) - 11, 0, 0),
              shiftColor(ed.tintOverride[1], (h % 20) - 10, 0, 0),
              shiftColor(ed.tintOverride[2], (h % 20) - 10, 0, 0),
            ]
          : [
              shiftColor(base.p1, ed.hueShift + extraHue, ed.satShift, ed.lightShift),
              shiftColor(base.p2, ed.hueShift + extraHue * 0.6, ed.satShift * 0.7, ed.lightShift * 0.7),
              shiftColor(base.p3, ed.hueShift - extraHue * 0.8, ed.satShift * 0.8, ed.lightShift * 0.5),
            ];

        // Combinatorial individual traits (eyes, mouth, pattern, back wings/cape/tail, held prop)
        const eye = edIdx === 0 ? EYE_STYLES[charIdx % 5] : EYE_STYLES[h % EYE_STYLES.length];
        const mouth = edIdx === 0 ? MOUTH_STYLES[charIdx % 4] : MOUTH_STYLES[(h >>> 4) % MOUTH_STYLES.length];
        const pattern =
          edIdx === 0 && charIdx % 3 === 0
            ? 'none'
            : PATTERN_STYLES[(h >>> 8) % PATTERN_STYLES.length];
        const backAddon: BackAddon =
          ed.rarity === 'mythic' || ed.rarity === 'legendary'
            ? BACK_ADDONS[1 + ((h >>> 12) % (BACK_ADDONS.length - 1))]
            : (h >>> 12) % 10 < 5
              ? BACK_ADDONS[1 + ((h >>> 16) % (BACK_ADDONS.length - 1))]
              : 'none';
        const propDef =
          edIdx === 0 && charIdx % 2 === 0
            ? PROPS[0]
            : PROPS[1 + ((h >>> 20) % (PROPS.length - 1))];

        SPEC_MAP.set(id, {
          base,
          ed,
          c1,
          c2,
          c3,
          eye,
          mouth,
          pattern,
          backAddon,
          prop: propDef.id,
        });

        const displayName = ed.prefix ? `${ed.prefix} ${base.name}` : base.name;
        const propText = propDef.id !== 'none' ? ` + ${propDef.label}` : '';
        const personality = PERSONALITY_IDS[(h >>> 5) % PERSONALITY_IDS.length];
        const seriesItems = FAVORITE_ITEMS_BY_SERIES[base.series];
        const favoriteItem = seriesItems[(h >>> 9) % seriesItems.length];
        const seriesOrigins = ORIGIN_SPOTS[base.series];
        const origin = seriesOrigins[(h >>> 13) % seriesOrigins.length];
        const quirks = PERSONALITY_QUIRKS[personality];
        const quirk = quirks[(h >>> 17) % quirks.length];
        const backstory = `Born in ${origin}, ${displayName} treasures its ${favoriteItem} and ${quirk}.`;

        // Deterministic personality traits (2-3 traits aligned with archetype + series)
        const traitSet = new Set<SpriteTrait>();
        if (personality === 'hyper') {
          traitSet.add((h & 1) ? 'sports_fan' : 'playful');
          traitSet.add((h & 2) ? 'climber' : 'gamer');
        } else if (personality === 'chill') {
          traitSet.add('chill');
          traitSet.add((h & 1) ? 'musician' : 'social');
        } else if (personality === 'mischievous') {
          traitSet.add('rebel');
          traitSet.add((h & 1) ? 'climber' : 'playful');
        } else if (personality === 'shy') {
          traitSet.add((h & 1) ? 'chill' : 'climber');
          traitSet.add((h & 2) ? 'gamer' : 'playful');
        } else if (personality === 'showoff') {
          traitSet.add((h & 1) ? 'musician' : 'sports_fan');
          traitSet.add((h & 2) ? 'social' : 'rebel');
        } else if (personality === 'foodie') {
          traitSet.add('social');
          traitSet.add((h & 1) ? 'chill' : 'playful');
        } else if (personality === 'dreamer') {
          traitSet.add((h & 1) ? 'chill' : 'musician');
          traitSet.add((h & 2) ? 'climber' : 'gamer');
        } else {
          traitSet.add('social');
          traitSet.add((h & 1) ? 'sports_fan' : 'playful');
        }
        if (base.series === 'legends' || base.series === 'bots') traitSet.add('gamer');
        else if (base.series === 'pop') traitSet.add('musician');
        else if (base.series === 'pets' || base.series === 'dinos') traitSet.add('climber');
        else if ((h >>> 21) % 3 === 0) traitSet.add(ALL_TRAITS[(h >>> 23) % ALL_TRAITS.length]);
        const traits = Array.from(traitSet).slice(0, 3);

        // Deterministic 0-2 carried items (strictly gating 'cigarette' to rebel/chill archetypes)
        const itemSet = new Set<CarriedItemId>();
        const itemRoll = (h >>> 11) % 10;
        const itemCount = itemRoll === 0 ? 0 : itemRoll <= 6 ? 1 : 2;
        if (itemCount > 0) {
          if ((traits.includes('rebel') || traits.includes('chill')) && (h >>> 15) % 5 === 0) {
            itemSet.add('cigarette');
          } else if (traits.includes('gamer') && (h >>> 15) % 2 === 0) {
            itemSet.add((h >>> 19) % 2 === 0 ? 'tv' : 'game_console');
          } else if (traits.includes('sports_fan') && (h >>> 15) % 2 === 0) {
            itemSet.add((h >>> 19) % 2 === 0 ? 'soccer_ball' : 'football');
          } else if (traits.includes('musician') && (h >>> 15) % 2 === 0) {
            itemSet.add('boombox');
          } else if (personality === 'foodie' && (h >>> 15) % 2 === 0) {
            itemSet.add('snack');
          } else if (traits.includes('playful') && (h >>> 15) % 3 === 0) {
            itemSet.add('chalk');
          } else if (traits.includes('rebel') && (h >>> 15) % 2 === 0) {
            itemSet.add('skateboard');
          } else {
            itemSet.add(GENERAL_CARRIED_ITEMS[(h >>> 15) % GENERAL_CARRIED_ITEMS.length]);
          }
          if (itemCount === 2) {
            const second = GENERAL_CARRIED_ITEMS[(h >>> 25) % GENERAL_CARRIED_ITEMS.length];
            if (!(second === 'tv' && itemSet.has('game_console')) && !(second === 'game_console' && itemSet.has('tv'))) {
              itemSet.add(second);
            } else {
              itemSet.add('snack');
            }
          }
        }
        const carriedItems = Array.from(itemSet);

        list.push({
          id,
          number: num++,
          name: displayName,
          baseName: base.name,
          edition: ed.label,
          editionId: ed.id,
          accessoryLabel: ed.accessoryLabel,
          propLabel: propDef.label,
          series: base.series,
          rarity: ed.rarity,
          motion: base.motion,
          color: c1,
          accent: c2,
          tagline: `${ed.label} (${ed.accessoryLabel}${propText}) — ${base.note}`,
          personality,
          traits,
          carriedItems,
          favoriteItem,
          backstory,
          get svgInner() {
            return getSpriteSvgInner(this);
          },
        });
      }
    }
  }
  return list;
}

export const ARCADE_SPRITES: readonly ArcadeSprite[] = buildCatalog();

const SPRITE_MAP = new Map<string, ArcadeSprite>(ARCADE_SPRITES.map((s) => [s.id, s]));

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
};

export function getSpriteById(id?: string | null): ArcadeSprite | undefined {
  if (!id) return undefined;
  const direct = SPRITE_MAP.get(id);
  if (direct) return direct;
  const alias = LEGACY_ALIASES[id];
  if (alias) return SPRITE_MAP.get(alias);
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

export function rollCapsuleSprite(
  seriesId: SpriteSeriesId | 'all' = 'all',
  minRarity?: SpriteRarity
): ArcadeSprite {
  const roll = Math.random() * 100;
  let rarity: SpriteRarity = 'common';
  if (minRarity === 'rare') {
    if (roll < 5) rarity = 'mythic';
    else if (roll < 20) rarity = 'legendary';
    else if (roll < 52) rarity = 'epic';
    else rarity = 'rare';
  } else {
    if (roll < 1.5) rarity = 'mythic';
    else if (roll < 7) rarity = 'legendary';
    else if (roll < 20) rarity = 'epic';
    else if (roll < 48) rarity = 'rare';
  }

  const scoped =
    seriesId === 'all' ? ARCADE_SPRITES : ARCADE_SPRITES.filter((s) => s.series === seriesId);
  const pool = scoped.filter((s) => s.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? scoped[0] ?? ARCADE_SPRITES[0];
}

// =========================================================================
// CURATED FEATURED HERO ROSTER (30 Distinct High-Detail Named Archetypes)
// Primary showcase & Starship/Park stars; full ARCADE_SPRITES kept for 100% save compatibility!
// =========================================================================
const PREFERRED_HERO_IDS: readonly string[] = [
  'bots-crt-buddy-classic',
  'ocean-coral-axolotl-classic',
  'mythic-ember-fox-neon',
  'aliens-star-slime-classic',
  'bots-mecha-cat-neon',
  'pop-astro-ace-classic',
  'mythic-emerald-dragon-gold',
  'aliens-void-moth-classic',
  'legends-pixel-ghost-cosmic',
  'legends-time-knight-shadow',
  'toons-anvil-duck-classic',
  'mythic-crystal-golem-classic',
  'mythic-cosmic-phoenix-holo',
  'mythic-frost-kitsune-classic',
  'ocean-hermit-crab-classic',
  'ocean-sea-turtle-neon',
  'aliens-quasar-squid-classic',
  'mythic-moon-owl-classic',
  'bots-neon-drone-classic',
  'aliens-astro-frog-classic',
];

function buildFeaturedHeroRoster(): ArcadeSprite[] {
  const picked: ArcadeSprite[] = [];
  const usedBase = new Set<string>();
  const usedId = new Set<string>();

  for (const id of PREFERRED_HERO_IDS) {
    const found = SPRITE_MAP.get(id);
    if (found && !usedId.has(found.id)) {
      usedId.add(found.id);
      usedBase.add(found.baseName);
      picked.push(found);
    }
  }

  // Round-robin pick distinct classic silhouettes across all series up to exactly 30 Heroes!
  let pass = 0;
  while (picked.length < 30 && pass < 8) {
    for (const s of SPRITE_SERIES) {
      if (picked.length >= 30) break;
      const cand = ARCADE_SPRITES.find(
        (sp) =>
          sp.series === s.id &&
          sp.editionId === 'classic' &&
          !usedId.has(sp.id) &&
          !usedBase.has(sp.baseName)
      );
      if (cand) {
        usedId.add(cand.id);
        usedBase.add(cand.baseName);
        picked.push(cand);
      }
    }
    pass++;
  }
  return picked.slice(0, 30);
}

export const FEATURED_HERO_ROSTER: readonly ArcadeSprite[] = buildFeaturedHeroRoster();

const FEATURED_HERO_SET = new Set<string>(FEATURED_HERO_ROSTER.map((s) => s.id));

export function isFeaturedHero(spriteId: string): boolean {
  return FEATURED_HERO_SET.has(spriteId);
}

// Curated diverse visiting neighborhood crew drawn from the 30 Featured Heroes first so
// emergent combos (TV+Console, Pickup Sports, Hopscotch, Climbing, Smoke Break, Boombox Jam) shine!
export function getShowcaseNeighbors(excludeIds: Set<string>, needed: number): ArcadeSprite[] {
  if (needed <= 0) return [];
  const picked: ArcadeSprite[] = [];
  const used = new Set(excludeIds);

  const tryPick = (predicate: (sp: ArcadeSprite) => boolean) => {
    if (picked.length >= needed) return;
    const found =
      FEATURED_HERO_ROSTER.find((sp) => !used.has(sp.id) && predicate(sp)) ??
      ARCADE_SPRITES.find((sp) => !used.has(sp.id) && sp.editionId === 'classic' && predicate(sp)) ??
      ARCADE_SPRITES.find((sp) => !used.has(sp.id) && predicate(sp));
    if (found) {
      used.add(found.id);
      picked.push(found);
    }
  };

  // Guarantee balanced synergy roles across the neighborhood
  tryPick((s) => s.carriedItems.includes('tv'));
  tryPick((s) => s.carriedItems.includes('game_console'));
  tryPick((s) => s.carriedItems.includes('soccer_ball') && s.traits.includes('sports_fan'));
  tryPick((s) => s.carriedItems.includes('football') && s.traits.includes('sports_fan'));
  tryPick((s) => s.traits.includes('climber') && s.traits.includes('playful'));
  tryPick((s) => s.carriedItems.includes('chalk') && s.traits.includes('playful'));
  tryPick((s) => s.carriedItems.includes('cigarette') && (s.traits.includes('rebel') || s.traits.includes('chill')));
  tryPick((s) => s.carriedItems.includes('boombox') && s.traits.includes('musician'));
  tryPick((s) => s.carriedItems.includes('skateboard'));
  tryPick((s) => s.carriedItems.includes('snack') && s.traits.includes('social'));
  tryPick((s) => s.traits.includes('sports_fan') && s.traits.includes('social'));
  tryPick((s) => s.traits.includes('rebel') && s.traits.includes('gamer'));

  for (const sp of FEATURED_HERO_ROSTER) {
    if (picked.length >= needed) break;
    if (!used.has(sp.id)) {
      used.add(sp.id);
      picked.push(sp);
    }
  }
  return picked;
}
