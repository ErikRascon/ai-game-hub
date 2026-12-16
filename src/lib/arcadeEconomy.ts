import {
  GEAR_CATALOG,
  GEAR_RARITY_META,
  computeSpriteGearStats,
  getBossGearBySource,
  getGearById,
  type GearItem,
  type GearRarity,
  type GearSlot,
  type SpriteGearLoadout,
} from './spriteGear';
import { getSpriteById, type ArcadeSprite } from './sprites';
import {
  awardVibeTokens,
  grantSurpriseSprite,
  readWallet,
  spendVibeTokens,
  unlockRescuedSprite,
  type VibeWallet,
} from './vibeTokens';

export type LootBoxTier = 'common' | 'rare' | 'holo_gold';
export type KeyShardKind = 'standard' | 'rare' | 'holo';

export interface VaultKeyShards {
  standard: number;
  rare: number;
  holo: number;
}

export const SHARD_FORGE_COSTS: Record<LootBoxTier, number> = {
  common: 100,
  rare: 250,
  holo_gold: 500,
};

export const SHARD_PACK_OFFERS: Record<
  LootBoxTier,
  { shardKind: KeyShardKind; shards: number; tokenCost: number; label: string }
> = {
  common: { shardKind: 'standard', shards: 40, tokenCost: 35, label: 'Standard Shards' },
  rare: { shardKind: 'rare', shards: 65, tokenCost: 65, label: 'Rare Shards' },
  holo_gold: { shardKind: 'holo', shards: 100, tokenCost: 110, label: 'Holo Shards' },
};

export function getShardKeyForTier(tier: LootBoxTier): KeyShardKind {
  if (tier === 'holo_gold') return 'holo';
  if (tier === 'rare') return 'rare';
  return 'standard';
}

export function getTotalKeyShards(econ: ArcadeEconomyState | null): number {
  if (!econ?.keyShards) return 0;
  return (econ.keyShards.standard || 0) + (econ.keyShards.rare || 0) + (econ.keyShards.holo || 0);
}

export type SupplyItemId =
  | 'snack_ration'
  | 'water_canteen'
  | 'campfire_kit'
  | 'medkit'
  | 'pickaxe'
  | 'umbrella';

export interface SupplyMeta {
  id: SupplyItemId;
  label: string;
  icon: string;
  description: string;
  shopCost: number;
  bundleQty: number;
}

export const SUPPLY_META: Record<SupplyItemId, SupplyMeta> = {
  snack_ration: {
    id: 'snack_ration',
    label: 'Trail Snack',
    icon: '🍖',
    description: 'Restores +45 Hunger & +10 Health when gifted to a sprite.',
    shopCost: 12,
    bundleQty: 3,
  },
  water_canteen: {
    id: 'water_canteen',
    label: 'Spring Canteen',
    icon: '💧',
    description: 'Restores +50 Thirst — clutch during Heatwaves.',
    shopCost: 12,
    bundleQty: 3,
  },
  campfire_kit: {
    id: 'campfire_kit',
    label: 'Campfire Kit',
    icon: '🔥',
    description: 'Place a crackling Campfire anywhere in Sprite World for warmth.',
    shopCost: 20,
    bundleQty: 2,
  },
  medkit: {
    id: 'medkit',
    label: 'Pixel Medkit',
    icon: '🩹',
    description: 'Heals +60 Health and wakes up dazed sprites instantly.',
    shopCost: 18,
    bundleQty: 2,
  },
  pickaxe: {
    id: 'pickaxe',
    label: 'Crystal Pickaxe',
    icon: '⛏️',
    description: 'Gift to a sprite to boost their Crystal Quarry coin yield.',
    shopCost: 15,
    bundleQty: 2,
  },
  umbrella: {
    id: 'umbrella',
    label: 'Storm Umbrella',
    icon: '☂️',
    description: 'Keeps sprites dry and happy during Rainstorms.',
    shopCost: 14,
    bundleQty: 2,
  },
};

export const LOOT_BOX_META: Record<
  LootBoxTier,
  {
    id: LootBoxTier;
    label: string;
    cost: number;
    badgeClass: string;
    cardGradient: string;
    accent: string;
    oddsText: string;
  }
> = {
  common: {
    id: 'common',
    label: 'Arcade Crate',
    cost: 35,
    badgeClass: 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200',
    cardGradient: 'from-emerald-500/25 via-[#1d184b] to-[#120f31]',
    accent: '#34d399',
    oddsText: '1 Gear (Rare/Epic chance) + Supplies + Tokens',
  },
  rare: {
    id: 'rare',
    label: 'Neon Supply Drop',
    cost: 75,
    badgeClass: 'border-cyan-400/65 bg-cyan-500/20 text-cyan-200',
    cardGradient: 'from-cyan-500/30 via-[#1f1952] to-[#120f31]',
    accent: '#22d3ee',
    oddsText: 'High Rare/Epic Gear + Campfire Kit + Sprite chance',
  },
  holo_gold: {
    id: 'holo_gold',
    label: 'Holo-Gold Vault',
    cost: 160,
    badgeClass: 'border-amber-300/80 bg-amber-400/25 text-amber-100',
    cardGradient: 'from-amber-400/35 via-fuchsia-500/20 to-[#141036]',
    accent: '#fbbf24',
    oddsText: 'Guaranteed Epic or Holo-Gold Gear + Mega Supplies',
  },
};

export interface AwardDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardGearId?: string;
  rewardTokens?: number;
  rewardBox?: LootBoxTier;
}

export const AWARDS_CATALOG: readonly AwardDef[] = [
  {
    id: 'first_drip',
    title: 'First Drip',
    description: 'Equip your first piece of gear on any sprite.',
    icon: '✨',
    rewardTokens: 15,
  },
  {
    id: 'full_drip',
    title: 'Full Drip',
    description: 'Equip all 5 slots (Head, Shoulders, Back, Pants, Wrist) on a sprite.',
    icon: '👑',
    rewardGearId: 'holo_crown',
    rewardBox: 'holo_gold',
  },
  {
    id: 'blizzard_survivor',
    title: 'Blizzard Survivor',
    description: 'Weather a Cold Snap / Blizzard in Sprite World.',
    icon: '❄️',
    rewardGearId: 'thermal_cloak',
    rewardTokens: 35,
  },
  {
    id: 'alien_repeller',
    title: 'Alien Repeller',
    description: 'Repel a UFO or Alien Scout invasion in Sprite World.',
    icon: '🛸',
    rewardGearId: 'alien_antennae',
    rewardBox: 'rare',
  },
  {
    id: 'boar_bouncer',
    title: 'Woods Guardian',
    description: 'Shoo away a Wild Boar, Raccoon, or Grizzly Cub.',
    icon: '🐾',
    rewardGearId: 'spike_pauldrons',
    rewardTokens: 30,
  },
  {
    id: 'quarry_tycoon',
    title: 'Quarry Tycoon',
    description: 'Watch sprites mine ore 5 times in Crystal Quarry.',
    icon: '⛏️',
    rewardGearId: 'miners_headlamp',
    rewardTokens: 25,
  },
  {
    id: 'warm_hearth',
    title: 'Warm Hearth',
    description: 'Place 2 Campfires in Sprite World.',
    icon: '🏕️',
    rewardTokens: 30,
    rewardBox: 'common',
  },
  {
    id: 'good_neighbor',
    title: 'Good Neighbor',
    description: 'Witness or gift 3 survival supply shares.',
    icon: '🤝',
    rewardGearId: 'explorer_backpack',
    rewardTokens: 20,
  },
  {
    id: 'unbox_rookie',
    title: 'Crate Cracker',
    description: 'Open your first Gear Loot Box.',
    icon: '🎁',
    rewardTokens: 20,
  },
  {
    id: 'unbox_collector',
    title: 'Vault Hunter',
    description: 'Open 5 Gear Loot Boxes.',
    icon: '💎',
    rewardBox: 'rare',
  },
  {
    id: 'gear_hoarder',
    title: 'Style Icon',
    description: 'Collect 10 unique visual gear pieces.',
    icon: '🧥',
    rewardBox: 'holo_gold',
  },
  {
    id: 'arcade_regular',
    title: 'Outpost Veteran',
    description: 'Complete 3 runs in Deadblock Outpost.',
    icon: '🕹️',
    rewardGearId: 'retro_headphones',
    rewardTokens: 30,
  },
  {
    id: 'night_3_survivor',
    title: 'Night 3 Survivor',
    description: 'Hold the line through Night 3 in Deadblock Outpost.',
    icon: '🗼',
    rewardGearId: 'survivor_vest',
    rewardBox: 'rare',
  },
  {
    id: 'squad_leader',
    title: 'Squad Leader',
    description: 'Rescue 5 stranded sprites in Deadblock Outpost.',
    icon: '🆘',
    rewardGearId: 'outpost_radio_pack',
    rewardTokens: 50,
  },
  {
    id: 'master_builder',
    title: 'Master Builder',
    description: 'Build 6 defenses or beacons in Deadblock Outpost.',
    icon: '🔨',
    rewardGearId: 'scavenger_pants',
    rewardBox: 'rare',
  },
  {
    id: 'siege_breaker',
    title: 'Siege Breaker',
    description: 'Defeat an Apex Siege Boss in Deadblock Outpost.',
    icon: '👑',
    rewardGearId: 'knight_visor',
    rewardBox: 'holo_gold',
  },
  {
    id: 'crypt_delver',
    title: 'Reactor Delver',
    description: 'Clear Floor 1 and defeat a Floor Boss in Crypt of Sparks 3D.',
    icon: '⚡',
    rewardGearId: 'dungeon_torch_cape',
    rewardTokens: 45,
  },
  {
    id: 'crypt_sovereign',
    title: 'Void Breaker',
    description: 'Clear Floor 3 (Void Sovereign) in Crypt of Sparks 3D.',
    icon: '🌌',
    rewardGearId: 'arcane_rune_gauntlet',
    rewardBox: 'rare',
  },
  {
    id: 'starfall_hattrick',
    title: 'Starfall Hat-Trick',
    description: 'Score 3+ goals in a single Starfall Blitz 3D match.',
    icon: '⚽',
    rewardGearId: 'track_pants',
    rewardTokens: 40,
  },
  {
    id: 'starfall_champion',
    title: 'Apex Blitz Champion',
    description: 'Win Tier 3 (Apex Final) in the Starfall Blitz 3D Gauntlet.',
    icon: '🏆',
    rewardGearId: 'neon_visor',
    rewardBox: 'holo_gold',
  },
];

export type BountyMetric =
  | 'equip_slots'
  | 'mine_coins'
  | 'place_campfire'
  | 'repel_threat'
  | 'share_supply'
  | 'world_synergy'
  | 'world_supply_pod'
  | 'deadblock_night'
  | 'deadblock_rescue'
  | 'deadblock_build'
  | 'deadblock_barrels'
  | 'deadblock_no_breach'
  | 'crypt_floor'
  | 'crypt_boss'
  | 'starfall_goals'
  | 'starfall_wins';

export interface BountyDef {
  id: string;
  category: 'world' | 'arcade';
  title: string;
  description: string;
  metric: BountyMetric;
  target: number;
  jumpHref: string;
  jumpLabel: string;
  rewardTokens: number;
  rewardShards: number;
  rewardShardTier: KeyShardKind;
  rewardBox?: LootBoxTier;
}

export const BOUNTY_POOL: readonly BountyDef[] = [
  // WORLD & SANCTUARY TACTICAL CONTRACTS
  {
    id: 'b_synergy_3',
    category: 'world',
    title: 'Sanctuary Spark',
    description: 'Witness 3 Sanctuary synergy events (dance circles, sparring, console jams).',
    metric: 'world_synergy',
    target: 3,
    jumpHref: '/',
    jumpLabel: 'Visit Sanctuary',
    rewardTokens: 45,
    rewardShards: 70,
    rewardShardTier: 'standard',
  },
  {
    id: 'b_pod_2',
    category: 'world',
    title: 'Orbital Pod Cracker',
    description: 'Tap & crack open 2 Orbital Supply Pods in the Sanctuary.',
    metric: 'world_supply_pod',
    target: 2,
    jumpHref: '/',
    jumpLabel: 'Drop Flare',
    rewardTokens: 55,
    rewardShards: 85,
    rewardShardTier: 'rare',
  },
  {
    id: 'b_equip_3',
    category: 'world',
    title: 'Deck Out a Hero',
    description: 'Equip 3+ gear slots on any Hero in the Wardrobe.',
    metric: 'equip_slots',
    target: 3,
    jumpHref: '/vault',
    jumpLabel: 'Open Armory',
    rewardTokens: 35,
    rewardShards: 55,
    rewardShardTier: 'standard',
  },
  {
    id: 'b_mine_3',
    category: 'world',
    title: 'Crystal Shift',
    description: 'Watch Heroes mine ore 3 times in the Quarry or Mining Bay.',
    metric: 'mine_coins',
    target: 3,
    jumpHref: '/',
    jumpLabel: 'Visit Quarry',
    rewardTokens: 35,
    rewardShards: 50,
    rewardShardTier: 'standard',
  },
  {
    id: 'b_repel_1',
    category: 'world',
    title: 'Sanctuary Defender',
    description: 'Repel a Wild Beast or Orbital Drone Raid in the Sanctuary.',
    metric: 'repel_threat',
    target: 1,
    jumpHref: '/',
    jumpLabel: 'Defend Park',
    rewardTokens: 50,
    rewardShards: 75,
    rewardShardTier: 'rare',
  },
  // FLAGSHIP DEADBLOCK OUTPOST TACTICAL CONTRACTS
  {
    id: 'b_deadblock_barrels',
    category: 'arcade',
    title: 'Chain Reaction',
    description: 'Detonate 3 Explosive Fuel Barrels in West Convoy to blast swarms.',
    metric: 'deadblock_barrels',
    target: 3,
    jumpHref: '/play',
    jumpLabel: 'Deploy Outpost',
    rewardTokens: 55,
    rewardShards: 95,
    rewardShardTier: 'rare',
  },
  {
    id: 'b_deadblock_no_breach',
    category: 'arcade',
    title: 'Fortress Hold',
    description: 'Survive Night 2+ in Deadblock Outpost with 0 breached barricades.',
    metric: 'deadblock_no_breach',
    target: 1,
    jumpHref: '/play',
    jumpLabel: 'Deploy Outpost',
    rewardTokens: 70,
    rewardShards: 125,
    rewardShardTier: 'rare',
  },
  {
    id: 'b_deadblock_rescue2',
    category: 'arcade',
    title: 'Extraction Squad',
    description: 'Rescue 2 stranded Heroes in Deadblock Outpost.',
    metric: 'deadblock_rescue',
    target: 2,
    jumpHref: '/play',
    jumpLabel: 'Deploy Outpost',
    rewardTokens: 50,
    rewardShards: 75,
    rewardShardTier: 'standard',
  },
  {
    id: 'b_deadblock_build4',
    category: 'arcade',
    title: 'Fortify the Perimeter',
    description: 'Build 4 barricades, auto-turrets, or beacons in Deadblock Outpost.',
    metric: 'deadblock_build',
    target: 4,
    jumpHref: '/play',
    jumpLabel: 'Deploy Outpost',
    rewardTokens: 50,
    rewardShards: 80,
    rewardShardTier: 'rare',
  },
  {
    id: 'b_deadblock_night3',
    category: 'arcade',
    title: 'Apex Siege Hunter',
    description: 'Push through Night 3 & defeat the Apex Siege Boss.',
    metric: 'deadblock_night',
    target: 3,
    jumpHref: '/play?game=deadblock-outpost',
    jumpLabel: 'Deploy Outpost',
    rewardTokens: 90,
    rewardShards: 145,
    rewardShardTier: 'holo',
    rewardBox: 'rare',
  },
  {
    id: 'b_crypt_floor1',
    category: 'arcade',
    title: 'Reactor Crypt Breach',
    description: 'Clear Floor 1 & extract from Crypt of Sparks 3D.',
    metric: 'crypt_floor',
    target: 1,
    jumpHref: '/play?game=crypt-of-sparks',
    jumpLabel: 'Enter Crypt 3D',
    rewardTokens: 60,
    rewardShards: 95,
    rewardShardTier: 'rare',
  },
  {
    id: 'b_crypt_boss',
    category: 'arcade',
    title: 'Spark Core Slayer',
    description: 'Defeat 2 Reactor Floor Bosses in Crypt of Sparks 3D.',
    metric: 'crypt_boss',
    target: 2,
    jumpHref: '/play?game=crypt-of-sparks',
    jumpLabel: 'Enter Crypt 3D',
    rewardTokens: 85,
    rewardShards: 135,
    rewardShardTier: 'holo',
    rewardBox: 'rare',
  },
  {
    id: 'b_starfall_goals',
    category: 'arcade',
    title: 'Plasma Striker',
    description: 'Score 4 goals across Starfall Blitz 3D matches.',
    metric: 'starfall_goals',
    target: 4,
    jumpHref: '/play?game=starfall-blitz',
    jumpLabel: 'Play Starfall 3D',
    rewardTokens: 55,
    rewardShards: 85,
    rewardShardTier: 'standard',
  },
  {
    id: 'b_starfall_win2',
    category: 'arcade',
    title: 'Gauntlet Contender',
    description: 'Win 2 Championship matches in Starfall Blitz 3D.',
    metric: 'starfall_wins',
    target: 2,
    jumpHref: '/play?game=starfall-blitz',
    jumpLabel: 'Play Starfall 3D',
    rewardTokens: 75,
    rewardShards: 120,
    rewardShardTier: 'rare',
  },
];

export interface ActiveBounty {
  defId: string;
  progress: number;
  claimed: boolean;
}

export type CryptUpgradeId = 'vitality' | 'power' | 'nova' | 'haste' | 'luck';
export type OutpostUpgradeId = 'armor' | 'turret' | 'squad' | 'scavenge' | 'supplies';

export interface MetaUpgradeDef<TId extends string> {
  id: TId;
  name: string;
  effectLabel: string;
  maxRank: number;
  baseCurrencyCost: number;
  tokenCostStep: number;
}

export const CRYPT_UPGRADES: readonly MetaUpgradeDef<CryptUpgradeId>[] = [
  { id: 'vitality', name: 'Max Vitality', effectLabel: '+20 Max HP / rank', maxRank: 5, baseCurrencyCost: 25, tokenCostStep: 20 },
  { id: 'power', name: 'Weapon Power', effectLabel: '+16% Attack DMG / rank', maxRank: 5, baseCurrencyCost: 30, tokenCostStep: 25 },
  { id: 'nova', name: 'Crit & Nova Radius', effectLabel: '+18% Nova AoE & Crit / rank', maxRank: 5, baseCurrencyCost: 28, tokenCostStep: 22 },
  { id: 'haste', name: 'Dash Haste', effectLabel: '-14% Dash CD & +6% Spd / rank', maxRank: 5, baseCurrencyCost: 25, tokenCostStep: 20 },
  { id: 'luck', name: 'Treasure Luck', effectLabel: '+22% Gold & Boss Drop Odds / rank', maxRank: 5, baseCurrencyCost: 30, tokenCostStep: 25 },
];

export const OUTPOST_UPGRADES: readonly MetaUpgradeDef<OutpostUpgradeId>[] = [
  { id: 'armor', name: 'Barricade Armor', effectLabel: '+35% Wall & Base HP / rank', maxRank: 5, baseCurrencyCost: 25, tokenCostStep: 20 },
  { id: 'turret', name: 'Turret Fire Rate', effectLabel: '+20% Turret DPS / rank', maxRank: 5, baseCurrencyCost: 30, tokenCostStep: 25 },
  { id: 'squad', name: 'Squad Damage', effectLabel: '+22% Rescued Squad DMG / rank', maxRank: 5, baseCurrencyCost: 28, tokenCostStep: 22 },
  { id: 'scavenge', name: 'Scavenge Yield', effectLabel: '+20% Crate Wood & Scrap / rank', maxRank: 5, baseCurrencyCost: 25, tokenCostStep: 20 },
  { id: 'supplies', name: 'Starting Supplies', effectLabel: '+15 Wood & +10 Scrap / rank', maxRank: 5, baseCurrencyCost: 24, tokenCostStep: 20 },
];

export interface ArcadeEconomyState {
  version: 1;
  points: number;
  dungeonSparks: number;
  outpostScrap: number;
  cryptUpgrades: Record<CryptUpgradeId, number>;
  outpostUpgrades: Record<OutpostUpgradeId, number>;
  ownedGear: Record<string, number>;
  loadouts: Record<string, SpriteGearLoadout>;
  supplies: Record<SupplyItemId, number>;
  lootBoxes: Record<LootBoxTier, number>;
  keyShards: VaultKeyShards;
  bossCores: number;
  awards: Record<string, string>;
  activeBounties: ActiveBounty[];
  bestScores: Record<string, number>;
  stats: {
    gamesPlayed: number;
    boxesOpened: number;
    campfiresPlaced: number;
    threatsRepelled: number;
    coinsMined: number;
    sharesObserved: number;
    blizzardsSurvived: number;
    crtBestCombo: number;
    turfTotalGoals: number;
    cryptBossesDefeated: number;
    cryptMaxFloor: number;
    deadblockMaxNight: number;
    deadblockRescues: number;
    deadblockBuilds: number;
    deadblockBossesDefeated: number;
    starfallGoals?: number;
    starfallWins?: number;
    starfallMaxTier?: number;
  };
  dailyCheckIn?: {
    streak: number;
    lastClaimDay: string | null;
  };
  wingmanIds?: string[];
}

const ECONOMY_KEY = 'vibearcade_economy_v1';
export const ECONOMY_EVENT = 'vibearcade:economy-updated';
export const OPEN_LOOTBOX_EVENT = 'vibearcade:open-lootbox';
export const OPEN_WARDROBE_EVENT = 'vibearcade:open-wardrobe';
export const WORLD_TICKER_EVENT = 'vibearcade:world-ticker';

export function emitWorldTicker(message: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(WORLD_TICKER_EVENT, { detail: { message } }));
}

export function getPlayerLevel(points: number): { level: number; nextLevelPts: number; pct: number } {
  const level = Math.max(1, Math.floor(Math.sqrt(Math.max(0, points) / 120)) + 1);
  const currFloor = (level - 1) * (level - 1) * 120;
  const nextLevelPts = level * level * 120;
  const pct = Math.min(100, Math.round(((points - currFloor) / Math.max(1, nextLevelPts - currFloor)) * 100));
  return { level, nextLevelPts, pct };
}

function defaultEconomy(): ArcadeEconomyState {
  return {
    version: 1,
    points: 0,
    dungeonSparks: 30,
    outpostScrap: 30,
    cryptUpgrades: { vitality: 0, power: 0, nova: 0, haste: 0, luck: 0 },
    outpostUpgrades: { armor: 0, turret: 0, squad: 0, scavenge: 0, supplies: 0 },
    ownedGear: {
      cozy_beanie: 1,
      arcade_sweatband: 1,
    },
    loadouts: {},
    supplies: {
      snack_ration: 4,
      water_canteen: 4,
      campfire_kit: 3,
      medkit: 2,
      pickaxe: 2,
      umbrella: 2,
    },
    lootBoxes: {
      common: 1, // Welcome Starter Gear Crate!
      rare: 0,
      holo_gold: 0,
    },
    keyShards: {
      standard: 25,
      rare: 0,
      holo: 0,
    },
    bossCores: 0,
    awards: {},
    activeBounties: [
      { defId: 'b_deadblock_barrels', progress: 0, claimed: false },
      { defId: 'b_deadblock_no_breach', progress: 0, claimed: false },
      { defId: 'b_synergy_3', progress: 0, claimed: false },
      { defId: 'b_pod_2', progress: 0, claimed: false },
    ],
    bestScores: {},
    stats: {
      gamesPlayed: 0,
      boxesOpened: 0,
      campfiresPlaced: 0,
      threatsRepelled: 0,
      coinsMined: 0,
      sharesObserved: 0,
      blizzardsSurvived: 0,
      crtBestCombo: 0,
      turfTotalGoals: 0,
      cryptBossesDefeated: 0,
      cryptMaxFloor: 0,
      deadblockMaxNight: 0,
      deadblockRescues: 0,
      deadblockBuilds: 0,
      deadblockBossesDefeated: 0,
      starfallGoals: 0,
      starfallWins: 0,
      starfallMaxTier: 0,
    },
    dailyCheckIn: {
      streak: 0,
      lastClaimDay: null,
    },
    wingmanIds: [],
  };
}

export function readEconomy(): ArcadeEconomyState {
  if (typeof window === 'undefined') return defaultEconomy();
  try {
    const raw = window.localStorage.getItem(ECONOMY_KEY);
    if (!raw) {
      const fresh = defaultEconomy();
      window.localStorage.setItem(ECONOMY_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<ArcadeEconomyState>;
    const def = defaultEconomy();
    return {
      version: 1,
      points: typeof parsed.points === 'number' && parsed.points >= 0 ? Math.floor(parsed.points) : 0,
      dungeonSparks:
        typeof parsed.dungeonSparks === 'number' && parsed.dungeonSparks >= 0
          ? Math.floor(parsed.dungeonSparks)
          : def.dungeonSparks,
      outpostScrap:
        typeof parsed.outpostScrap === 'number' && parsed.outpostScrap >= 0
          ? Math.floor(parsed.outpostScrap)
          : def.outpostScrap,
      cryptUpgrades: {
        ...def.cryptUpgrades,
        ...(parsed.cryptUpgrades && typeof parsed.cryptUpgrades === 'object' ? parsed.cryptUpgrades : {}),
      },
      outpostUpgrades: {
        ...def.outpostUpgrades,
        ...(parsed.outpostUpgrades && typeof parsed.outpostUpgrades === 'object' ? parsed.outpostUpgrades : {}),
      },
      ownedGear: parsed.ownedGear && typeof parsed.ownedGear === 'object' ? { ...parsed.ownedGear } : def.ownedGear,
      loadouts: parsed.loadouts && typeof parsed.loadouts === 'object' ? { ...parsed.loadouts } : {},
      supplies: {
        ...def.supplies,
        ...(parsed.supplies && typeof parsed.supplies === 'object' ? parsed.supplies : {}),
      },
      lootBoxes: {
        ...def.lootBoxes,
        ...(parsed.lootBoxes && typeof parsed.lootBoxes === 'object' ? parsed.lootBoxes : {}),
      },
      keyShards: {
        standard:
          typeof parsed.keyShards?.standard === 'number' && parsed.keyShards.standard >= 0
            ? Math.floor(parsed.keyShards.standard)
            : def.keyShards.standard,
        rare:
          typeof parsed.keyShards?.rare === 'number' && parsed.keyShards.rare >= 0
            ? Math.floor(parsed.keyShards.rare)
            : def.keyShards.rare,
        holo:
          typeof parsed.keyShards?.holo === 'number' && parsed.keyShards.holo >= 0
            ? Math.floor(parsed.keyShards.holo)
            : def.keyShards.holo,
      },
      bossCores:
        typeof parsed.bossCores === 'number' && parsed.bossCores >= 0
          ? Math.floor(parsed.bossCores)
          : 0,
      awards: parsed.awards && typeof parsed.awards === 'object' ? { ...parsed.awards } : {},
      activeBounties: (() => {
        if (!Array.isArray(parsed.activeBounties) || parsed.activeBounties.length === 0) {
          return def.activeBounties;
        }
        const validIds = new Set(BOUNTY_POOL.map((b) => b.id));
        const kept = parsed.activeBounties.filter((b) => validIds.has(b.defId));
        const seen = new Set(kept.map((b) => b.defId));
        for (const fallback of def.activeBounties) {
          if (kept.length >= 4) break;
          if (!seen.has(fallback.defId)) {
            kept.push({ ...fallback });
            seen.add(fallback.defId);
          }
        }
        return kept.length > 0 ? kept : def.activeBounties;
      })(),
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? { ...parsed.bestScores } : {},
      stats: {
        ...def.stats,
        ...(parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}),
      },
      dailyCheckIn:
        parsed.dailyCheckIn && typeof parsed.dailyCheckIn === 'object'
          ? {
              streak:
                typeof parsed.dailyCheckIn.streak === 'number' && parsed.dailyCheckIn.streak >= 0
                  ? Math.floor(parsed.dailyCheckIn.streak)
                  : 0,
              lastClaimDay:
                typeof parsed.dailyCheckIn.lastClaimDay === 'string'
                  ? parsed.dailyCheckIn.lastClaimDay
                  : null,
            }
          : { streak: 0, lastClaimDay: null },
      wingmanIds: Array.isArray(parsed.wingmanIds)
        ? parsed.wingmanIds.filter((id): id is string => typeof id === 'string').slice(0, 2)
        : [],
    };
  } catch {
    return defaultEconomy();
  }
}

export function saveEconomy(state: ArcadeEconomyState): ArcadeEconomyState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ECONOMY_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent(ECONOMY_EVENT, { detail: state }));
    } catch {}
  }
  return state;
}

export function getTotalUnopenedBoxes(econ: ArcadeEconomyState | null): number {
  if (!econ) return 0;
  return (econ.lootBoxes.common || 0) + (econ.lootBoxes.rare || 0) + (econ.lootBoxes.holo_gold || 0);
}

export function getSpriteLoadout(spriteId: string, econ?: ArcadeEconomyState): SpriteGearLoadout {
  const state = econ ?? readEconomy();
  return state.loadouts[spriteId] ?? {};
}

export function grantAward(state: ArcadeEconomyState, awardId: string): AwardDef | null {
  if (state.awards[awardId]) return null;
  const def = AWARDS_CATALOG.find((a) => a.id === awardId);
  if (!def) return null;
  state.awards[awardId] = new Date().toISOString();
  if (def.rewardGearId) {
    state.ownedGear[def.rewardGearId] = (state.ownedGear[def.rewardGearId] || 0) + 1;
  }
  if (def.rewardBox) {
    state.lootBoxes[def.rewardBox] = (state.lootBoxes[def.rewardBox] || 0) + 1;
  }
  if (def.rewardTokens) {
    awardVibeTokens(def.rewardTokens);
  }
  return def;
}

export function checkAllAwards(state: ArcadeEconomyState): AwardDef[] {
  const newlyUnlocked: AwardDef[] = [];
  const tryUnlock = (cond: boolean, id: string) => {
    if (!cond) return;
    const unlocked = grantAward(state, id);
    if (unlocked) newlyUnlocked.push(unlocked);
  };

  let maxSlots = 0;
  for (const loadout of Object.values(state.loadouts)) {
    const count = computeSpriteGearStats(loadout).equippedCount;
    if (count > maxSlots) maxSlots = count;
  }

  tryUnlock(maxSlots >= 1, 'first_drip');
  tryUnlock(maxSlots >= 5, 'full_drip');
  tryUnlock(Object.keys(state.ownedGear).length >= 10, 'gear_hoarder');
  tryUnlock(state.stats.boxesOpened >= 1, 'unbox_rookie');
  tryUnlock(state.stats.boxesOpened >= 5, 'unbox_collector');
  tryUnlock(state.stats.campfiresPlaced >= 2, 'warm_hearth');
  tryUnlock(state.stats.coinsMined >= 5, 'quarry_tycoon');
  tryUnlock(state.stats.sharesObserved >= 3, 'good_neighbor');
  tryUnlock(state.stats.blizzardsSurvived >= 1, 'blizzard_survivor');
  tryUnlock(state.stats.gamesPlayed >= 3, 'arcade_regular');
  tryUnlock(state.stats.deadblockBossesDefeated >= 1, 'siege_breaker');

  return newlyUnlocked;
}

export function bumpBountyMetric(
  state: ArcadeEconomyState,
  metric: BountyMetric,
  value: number,
  mode: 'add' | 'max' = 'add'
) {
  for (const b of state.activeBounties) {
    if (b.claimed) continue;
    const def = BOUNTY_POOL.find((d) => d.id === b.defId);
    if (!def || def.metric !== metric) continue;
    b.progress = mode === 'max' ? Math.max(b.progress, value) : b.progress + value;
    if (b.progress > def.target) b.progress = def.target;
  }
}

export function equipGearOnSprite(
  spriteId: string,
  slot: GearSlot,
  gearId: string | null
): { economy: ArcadeEconomyState; unlockedAwards: AwardDef[] } {
  const state = readEconomy();
  if (gearId && !state.ownedGear[gearId]) {
    return { economy: state, unlockedAwards: [] };
  }
  const current = { ...(state.loadouts[spriteId] ?? {}) };
  if (!gearId) {
    delete current[slot];
  } else {
    current[slot] = gearId;
  }
  state.loadouts[spriteId] = current;

  const equippedCount = computeSpriteGearStats(current).equippedCount;
  bumpBountyMetric(state, 'equip_slots', equippedCount, 'max');
  const unlockedAwards = checkAllAwards(state);
  return { economy: saveEconomy(state), unlockedAwards };
}

export function randomizeSpriteLoadout(
  spriteId: string
): { economy: ArcadeEconomyState; unlockedAwards: AwardDef[] } {
  const state = readEconomy();
  const next: SpriteGearLoadout = {};
  const ownedIds = Object.keys(state.ownedGear).filter((id) => state.ownedGear[id] > 0);
  for (const slot of ['head', 'shoulders', 'back', 'pants', 'wrist'] as const) {
    const candidates = ownedIds
      .map((id) => getGearById(id))
      .filter((g): g is GearItem => Boolean(g && g.slot === slot));
    if (candidates.length > 0) {
      next[slot] = candidates[Math.floor(Math.random() * candidates.length)].id;
    }
  }
  state.loadouts[spriteId] = next;
  const equippedCount = computeSpriteGearStats(next).equippedCount;
  bumpBountyMetric(state, 'equip_slots', equippedCount, 'max');
  const unlockedAwards = checkAllAwards(state);
  return { economy: saveEconomy(state), unlockedAwards };
}

export function consumeSupply(itemId: SupplyItemId): { ok: boolean; economy: ArcadeEconomyState } {
  const state = readEconomy();
  if ((state.supplies[itemId] || 0) <= 0) return { ok: false, economy: state };
  state.supplies[itemId] -= 1;
  if (itemId === 'campfire_kit') {
    state.stats.campfiresPlaced += 1;
    bumpBountyMetric(state, 'place_campfire', 1, 'add');
  } else {
    state.stats.sharesObserved += 1;
    bumpBountyMetric(state, 'share_supply', 1, 'add');
  }
  checkAllAwards(state);
  return { ok: true, economy: saveEconomy(state) };
}

export function recordWorldMilestone(
  kind: 'mine' | 'share' | 'blizzard' | 'animal_repel' | 'ufo_repel' | 'synergy' | 'supply_pod'
): {
  economy: ArcadeEconomyState;
  unlockedAwards: AwardDef[];
  grantedBox: LootBoxTier | null;
  grantedGear: GearItem | null;
  shardsEarned: { kind: KeyShardKind; amount: number } | null;
} {
  const state = readEconomy();
  let grantedBox: LootBoxTier | null = null;
  let grantedGear: GearItem | null = null;
  let shardsEarned: { kind: KeyShardKind; amount: number } | null = null;

  if (kind === 'mine') {
    state.stats.coinsMined += 1;
    state.points += 15;
    state.keyShards.standard += 8;
    shardsEarned = { kind: 'standard', amount: 8 };
    bumpBountyMetric(state, 'mine_coins', 1, 'add');
  } else if (kind === 'share') {
    state.stats.sharesObserved += 1;
    state.points += 20;
    state.keyShards.standard += 10;
    shardsEarned = { kind: 'standard', amount: 10 };
    bumpBountyMetric(state, 'share_supply', 1, 'add');
  } else if (kind === 'synergy') {
    state.points += 25;
    state.keyShards.standard += 14;
    shardsEarned = { kind: 'standard', amount: 14 };
    bumpBountyMetric(state, 'world_synergy', 1, 'add');
  } else if (kind === 'supply_pod') {
    state.points += 45;
    state.keyShards.standard += 28;
    state.keyShards.rare += 14;
    awardVibeTokens(15);
    shardsEarned = { kind: 'rare', amount: 14 };
    bumpBountyMetric(state, 'world_supply_pod', 1, 'add');
  } else if (kind === 'blizzard') {
    state.stats.blizzardsSurvived += 1;
    state.points += 50;
    state.keyShards.standard += 25;
    shardsEarned = { kind: 'standard', amount: 25 };
  } else if (kind === 'animal_repel') {
    state.stats.threatsRepelled += 1;
    state.points += 75;
    state.keyShards.standard += 35;
    state.keyShards.rare += 18;
    shardsEarned = { kind: 'rare', amount: 18 };
    bumpBountyMetric(state, 'repel_threat', 1, 'add');
    const a = grantAward(state, 'boar_bouncer');
    if (a?.rewardGearId) grantedGear = getGearById(a.rewardGearId) ?? null;
  } else if (kind === 'ufo_repel') {
    state.stats.threatsRepelled += 1;
    state.points += 140;
    state.keyShards.rare += 55;
    state.keyShards.holo += 25;
    shardsEarned = { kind: 'rare', amount: 55 };
    bumpBountyMetric(state, 'repel_threat', 1, 'add');
    const a = grantAward(state, 'alien_repeller');
    if (a?.rewardGearId) grantedGear = getGearById(a.rewardGearId) ?? null;
    if (Math.random() < 0.22) {
      grantedBox = 'rare';
      state.lootBoxes.rare += 1;
    }
    if (Math.random() < 0.28 && !state.ownedGear.ray_wrist_blaster) {
      state.ownedGear.ray_wrist_blaster = 1;
      grantedGear = getGearById('ray_wrist_blaster') ?? grantedGear;
    }
  }

  const unlockedAwards = checkAllAwards(state);
  return { economy: saveEconomy(state), unlockedAwards, grantedBox, grantedGear, shardsEarned };
}

export type EmbeddedGameId = 'deadblock-outpost' | 'crypt-of-sparks' | 'starfall-blitz';

export interface GameRunSummary {
  gameId: EmbeddedGameId;
  score: number;
  pointsEarned: number;
  tokensEarned: number;
  sparksEarned?: number;
  scrapEarned?: number;
  bossGearDropped?: GearItem | null;
  isNewBest: boolean;
  boxEarned: LootBoxTier | null;
  bankedBoxes?: LootBoxTier[];
  forfeitedBoxesCount?: number;
  extracted?: boolean;
  shardsEarned?: VaultKeyShards;
  bossCoresEarned?: number;
  suppliesEarned: Array<{ id: SupplyItemId; qty: number }>;
  rescuedNames?: string[];
  newlyUnlockedHeroes?: string[];
  rescueBonusTokens?: number;
  unlockedAwards: AwardDef[];
  economy: ArcadeEconomyState;
}

export function getUpgradeCost(baseCost: number, currentRank: number): number {
  return Math.round(baseCost * (1 + currentRank * 0.75));
}

export function buyCryptUpgrade(
  upgradeId: CryptUpgradeId,
  payWithTokens = false
): { ok: boolean; reason?: string; economy: ArcadeEconomyState; wallet: VibeWallet } {
  const def = CRYPT_UPGRADES.find((u) => u.id === upgradeId);
  const state = readEconomy();
  if (!def) return { ok: false, reason: 'Invalid upgrade', economy: state, wallet: readWallet() };
  const rank = state.cryptUpgrades[upgradeId] || 0;
  if (rank >= def.maxRank) return { ok: false, reason: 'Max rank reached', economy: state, wallet: readWallet() };

  if (payWithTokens) {
    const tCost = getUpgradeCost(def.tokenCostStep, rank);
    const spent = spendVibeTokens(tCost);
    if (!spent.ok) return { ok: false, reason: `Need ${tCost}T`, economy: state, wallet: spent.wallet };
    state.cryptUpgrades[upgradeId] = rank + 1;
    return { ok: true, economy: saveEconomy(state), wallet: spent.wallet };
  }

  const sCost = getUpgradeCost(def.baseCurrencyCost, rank);
  if (state.dungeonSparks < sCost) {
    return { ok: false, reason: `Need ${sCost} Sparks`, economy: state, wallet: readWallet() };
  }
  state.dungeonSparks -= sCost;
  state.cryptUpgrades[upgradeId] = rank + 1;
  return { ok: true, economy: saveEconomy(state), wallet: readWallet() };
}

export function buyOutpostUpgrade(
  upgradeId: OutpostUpgradeId,
  payWithTokens = false
): { ok: boolean; reason?: string; economy: ArcadeEconomyState; wallet: VibeWallet } {
  const def = OUTPOST_UPGRADES.find((u) => u.id === upgradeId);
  const state = readEconomy();
  if (!def) return { ok: false, reason: 'Invalid upgrade', economy: state, wallet: readWallet() };
  const rank = state.outpostUpgrades[upgradeId] || 0;
  if (rank >= def.maxRank) return { ok: false, reason: 'Max rank reached', economy: state, wallet: readWallet() };

  if (payWithTokens) {
    const tCost = getUpgradeCost(def.tokenCostStep, rank);
    const spent = spendVibeTokens(tCost);
    if (!spent.ok) return { ok: false, reason: `Need ${tCost}T`, economy: state, wallet: spent.wallet };
    state.outpostUpgrades[upgradeId] = rank + 1;
    return { ok: true, economy: saveEconomy(state), wallet: spent.wallet };
  }

  const scCost = getUpgradeCost(def.baseCurrencyCost, rank);
  if (state.outpostScrap < scCost) {
    return { ok: false, reason: `Need ${scCost} Outpost Scrap`, economy: state, wallet: readWallet() };
  }
  state.outpostScrap -= scCost;
  state.outpostUpgrades[upgradeId] = rank + 1;
  return { ok: true, economy: saveEconomy(state), wallet: readWallet() };
}

export interface BossLootResult {
  tokensEarned: number;
  currencyEarned: number;
  crateTier: LootBoxTier;
  rareShardsEarned: number;
  holoShardsEarned: number;
  bossCoreEarned: number;
  bossGear: GearItem | null;
  isDuplicateBossGear: boolean;
  economy: ArcadeEconomyState;
}

export function grantBossEncounterLoot(
  gameId: EmbeddedGameId,
  bossName: string,
  tierLevel: number,
  luckRank = 0,
  bankCrateImmediately = false
): BossLootResult {
  const state = readEconomy();
  const tokensEarned = 32 + tierLevel * 14;
  const currencyEarned = 28 + tierLevel * 14;
  const rareShardsEarned = 70 + tierLevel * 20;
  const holoShardsEarned = 40 + tierLevel * 20;
  awardVibeTokens(tokensEarned);
  if (gameId === 'crypt-of-sparks') {
    state.dungeonSparks += currencyEarned;
    state.stats.cryptBossesDefeated += 1;
    bumpBountyMetric(state, 'crypt_boss', 1, 'add');
  } else if (gameId === 'starfall-blitz') {
    state.outpostScrap += Math.round(currencyEarned * 0.5);
    state.dungeonSparks += Math.round(currencyEarned * 0.5);
  } else {
    state.outpostScrap += currencyEarned;
    state.stats.deadblockBossesDefeated += 1;
  }
  state.bossCores = (state.bossCores || 0) + 1;
  state.keyShards.rare += rareShardsEarned;
  state.keyShards.holo += holoShardsEarned;
  state.supplies.campfire_kit = (state.supplies.campfire_kit || 0) + 1;
  state.supplies.medkit = (state.supplies.medkit || 0) + 1;

  const crateTier: LootBoxTier = tierLevel >= 3 ? 'holo_gold' : 'rare';
  if (bankCrateImmediately) {
    state.lootBoxes[crateTier] = (state.lootBoxes[crateTier] || 0) + 1;
  }

  // Roll exclusive Boss-Only / Champion Gear (preferring unowned drops; dupes add salvageable spare!)
  let bossGear: GearItem | null = null;
  let isDuplicateBossGear = false;
  const bossPool = getBossGearBySource(gameId);
  const dropOdds = Math.min(0.95, 0.58 + luckRank * 0.08 + (tierLevel - 1) * 0.12);
  if (bossPool.length > 0 && Math.random() < dropOdds) {
    const unowned = bossPool.filter((g) => !state.ownedGear[g.id]);
    const pickPool = unowned.length > 0 ? unowned : bossPool;
    bossGear = pickPool[Math.floor(Math.random() * pickPool.length)];
    if (state.ownedGear[bossGear.id]) {
      isDuplicateBossGear = true;
      state.ownedGear[bossGear.id] = (state.ownedGear[bossGear.id] || 1) + 1;
      awardVibeTokens(Math.round(GEAR_RARITY_META[bossGear.rarity].dupeTokens * 0.4));
    } else {
      state.ownedGear[bossGear.id] = 1;
    }
  }

  checkAllAwards(state);
  const saved = saveEconomy(state);
  emitWorldTicker(
    bossGear && !isDuplicateBossGear
      ? `👑 BOSS DROP! Defeated ${bossName} & claimed ${bossGear.name} + 1 Boss Core!`
      : `🔥 Defeated ${bossName} for +1 Boss Trophy Core & +${rareShardsEarned} Rare / +${holoShardsEarned} Holo Shards!`
  );

  return {
    tokensEarned,
    currencyEarned,
    crateTier,
    rareShardsEarned,
    holoShardsEarned,
    bossCoreEarned: 1,
    bossGear,
    isDuplicateBossGear,
    economy: saved,
  };
}

export function recordArcadeRun(input: {
  gameId: EmbeddedGameId;
  score: number;
  maxCombo?: number;
  goals?: number;
  feverTriggered?: boolean;
  bossWaveCleared?: boolean;
  floorsCleared?: number;
  bossesDefeated?: number;
  extracted?: boolean;
  nightsSurvived?: number;
  spritesRescued?: number;
  rescuedIds?: string[];
  rescuedNames?: string[];
  structuresBuilt?: number;
  barrelsDetonated?: number;
  zeroBreachNight?: boolean;
  riskMultiplier?: number;
  unbankedCrates?: LootBoxTier[];
  matchesWon?: number;
  championshipTier?: number;
}): GameRunSummary {
  const state = readEconomy();
  const prevBest = state.bestScores[input.gameId] || 0;
  const isNewBest = input.score > prevBest;
  if (isNewBest) state.bestScores[input.gameId] = Math.floor(input.score);

  const extracted = Boolean(input.extracted);
  const riskMult = Math.max(1, Math.min(3.5, input.riskMultiplier ?? 1));
  const nights = input.nightsSurvived || 0;

  const pointsEarned = Math.max(30, Math.floor(input.score * 0.55));
  const tokensEarned = Math.max(10, Math.min(140, Math.floor((12 + input.score / 26) * (extracted ? 1.15 : 0.85))));
  state.points += pointsEarned;
  state.stats.gamesPlayed += 1;
  awardVibeTokens(tokensEarned);

  const extraAwards: AwardDef[] = [];
  const suppliesEarned: Array<{ id: SupplyItemId; qty: number }> = [];
  let sparksEarned = 0;
  let scrapEarned = 0;
  const newlyUnlockedHeroes: string[] = [];
  let rescueBonusTokens = 0;
  const shardsEarned: VaultKeyShards = { standard: 0, rare: 0, holo: 0 };
  const bankedBoxes: LootBoxTier[] = [];
  let forfeitedBoxesCount = 0;

  if (input.gameId === 'deadblock-outpost') {
    const rescued = input.spritesRescued || 0;
    const built = input.structuresBuilt || 0;
    const barrels = input.barrelsDetonated || 0;
    scrapEarned = Math.max(12, Math.floor((14 + nights * 16 + rescued * 8 + input.score / 55) * (extracted ? 1.1 : 0.85)));
    state.outpostScrap += scrapEarned;
    if (nights > state.stats.deadblockMaxNight) state.stats.deadblockMaxNight = nights;
    state.stats.deadblockRescues += rescued;
    state.stats.deadblockBuilds += built;
    bumpBountyMetric(state, 'deadblock_night', nights, 'max');
    bumpBountyMetric(state, 'deadblock_rescue', rescued, 'add');
    bumpBountyMetric(state, 'deadblock_build', built, 'add');
    if (barrels > 0) bumpBountyMetric(state, 'deadblock_barrels', barrels, 'add');
    if (input.zeroBreachNight && nights >= 2) bumpBountyMetric(state, 'deadblock_no_breach', 1, 'max');

    if (nights >= 3) {
      const a = grantAward(state, 'night_3_survivor');
      if (a) extraAwards.push(a);
    }
    if (state.stats.deadblockRescues >= 5) {
      const a = grantAward(state, 'squad_leader');
      if (a) extraAwards.push(a);
    }
    if (state.stats.deadblockBuilds >= 6) {
      const a = grantAward(state, 'master_builder');
      if (a) extraAwards.push(a);
    }

    // Push-Your-Luck Key Shard Payout (100% on Extraction, 40% recovery if wiped!)
    const retention = extracted ? 1.0 : 0.4;
    const rawStd = Math.round((24 + nights * 34 + rescued * 12 + Math.min(80, input.score / 30)) * riskMult);
    const rawRare = nights >= 1 ? Math.round((16 + nights * 30 + barrels * 8) * riskMult) : Math.round(barrels * 6);
    const rawHolo = nights >= 2 ? Math.round((nights * 22 + (input.bossesDefeated ?? 0) * 35) * riskMult) : 0;

    shardsEarned.standard = Math.max(8, Math.round(rawStd * retention));
    shardsEarned.rare = Math.round(rawRare * retention);
    shardsEarned.holo = Math.round(rawHolo * retention);

    state.keyShards.standard += shardsEarned.standard;
    state.keyShards.rare += shardsEarned.rare;
    state.keyShards.holo += shardsEarned.holo;

    // Unbanked Run Crates: Banked safely ONLY when player extracts!
    const runCrates: LootBoxTier[] = [...(input.unbankedCrates ?? [])];
    if (extracted) {
      if (nights >= 4) runCrates.push('holo_gold');
      else if (nights >= 2 && runCrates.length === 0) runCrates.push('rare');
      for (const tier of runCrates) {
        state.lootBoxes[tier] = (state.lootBoxes[tier] || 0) + 1;
        bankedBoxes.push(tier);
      }
    } else {
      forfeitedBoxesCount = runCrates.length;
    }

    // Feed Survival Supplies directly back into Sanctuary Stash
    const snackQty = Math.max(1, nights + 1);
    state.supplies.snack_ration = (state.supplies.snack_ration || 0) + snackQty;
    suppliesEarned.push({ id: 'snack_ration', qty: snackQty });
    if (nights >= 1) {
      state.supplies.campfire_kit = (state.supplies.campfire_kit || 0) + 1;
      suppliesEarned.push({ id: 'campfire_kit', qty: 1 });
    }
    if (nights >= 2) {
      state.supplies.medkit = (state.supplies.medkit || 0) + 1;
      suppliesEarned.push({ id: 'medkit', qty: 1 });
    }

    // Unlock rescued Hero Sprites directly into the Living Sanctuary (if Night 1+ survived or extracted!)
    if ((nights >= 1 || extracted) && input.rescuedIds && input.rescuedIds.length > 0) {
      const uniqueIds = Array.from(new Set(input.rescuedIds));
      for (const sid of uniqueIds) {
        const res = unlockRescuedSprite(sid);
        const sp = getSpriteById(sid);
        if (res.isNew) {
          newlyUnlockedHeroes.push(sp?.name ?? sid);
        } else if (res.bonusTokens > 0) {
          rescueBonusTokens += res.bonusTokens;
        }
      }
    }

    if (newlyUnlockedHeroes.length > 0) {
      emitWorldTicker(
        `🎉 Rescued ${newlyUnlockedHeroes.slice(0, 3).join(', ')} joined the Living Sanctuary!`
      );
    } else if (extracted && bankedBoxes.length > 0) {
      emitWorldTicker(
        `🚁 Extracted Night ${nights} with +${shardsEarned.standard + shardsEarned.rare + shardsEarned.holo} Shards & ${bankedBoxes.length} Crate${bankedBoxes.length > 1 ? 's' : ''}!`
      );
    } else if (forfeitedBoxesCount > 0) {
      emitWorldTicker(
        `💀 Overrun on Night ${nights + 1} — ${forfeitedBoxesCount} unbanked crate${forfeitedBoxesCount > 1 ? 's' : ''} lost in the fog!`
      );
    } else {
      emitWorldTicker(`🗼 Outpost Run complete · +${shardsEarned.standard + shardsEarned.rare + shardsEarned.holo} Vault Key Shards recovered!`);
    }
  } else if (input.gameId === 'crypt-of-sparks') {
    const floors = input.floorsCleared || 0;
    const bosses = input.bossesDefeated || 0;
    sparksEarned = Math.max(14, Math.floor((16 + floors * 20 + bosses * 16 + input.score / 50) * (extracted ? 1.15 : 0.85)));
    state.dungeonSparks += sparksEarned;
    if (floors > state.stats.cryptMaxFloor) state.stats.cryptMaxFloor = floors;
    bumpBountyMetric(state, 'crypt_floor', floors, 'max');
    if (floors >= 1) {
      const a = grantAward(state, 'crypt_delver');
      if (a) extraAwards.push(a);
    }
    if (floors >= 3) {
      const a = grantAward(state, 'crypt_sovereign');
      if (a) extraAwards.push(a);
    }

    const retention = extracted ? 1.0 : 0.4;
    const rawStd = Math.round((26 + floors * 38 + Math.min(85, input.score / 28)) * riskMult);
    const rawRare = floors >= 1 ? Math.round((22 + floors * 34 + bosses * 18) * riskMult) : Math.round(input.score / 60);
    const rawHolo = floors >= 2 ? Math.round((floors * 26 + bosses * 34) * riskMult) : 0;

    shardsEarned.standard = Math.max(10, Math.round(rawStd * retention));
    shardsEarned.rare = Math.round(rawRare * retention);
    shardsEarned.holo = Math.round(rawHolo * retention);

    state.keyShards.standard += shardsEarned.standard;
    state.keyShards.rare += shardsEarned.rare;
    state.keyShards.holo += shardsEarned.holo;

    const runCrates: LootBoxTier[] = [...(input.unbankedCrates ?? [])];
    if (extracted) {
      if (floors >= 3) runCrates.push('holo_gold');
      else if (floors >= 2 && runCrates.length === 0) runCrates.push('rare');
      for (const tier of runCrates) {
        state.lootBoxes[tier] = (state.lootBoxes[tier] || 0) + 1;
        bankedBoxes.push(tier);
      }
    } else {
      forfeitedBoxesCount = runCrates.length;
    }

    const medQty = Math.max(1, floors);
    state.supplies.medkit = (state.supplies.medkit || 0) + medQty;
    suppliesEarned.push({ id: 'medkit', qty: medQty });
    emitWorldTicker(
      extracted
        ? `⚡ Warp-Extracted Floor ${floors} in Crypt of Sparks 3D (+${shardsEarned.standard + shardsEarned.rare + shardsEarned.holo} Shards)!`
        : `⚡ Reactor Crypt run ended · +${shardsEarned.standard + shardsEarned.rare + shardsEarned.holo} recovery Key Shards!`
    );
  } else if (input.gameId === 'starfall-blitz') {
    const goals = input.goals || 0;
    const wins = input.matchesWon || 0;
    const tierReached = input.championshipTier || 1;
    state.stats.starfallGoals = (state.stats.starfallGoals || 0) + goals;
    state.stats.starfallWins = (state.stats.starfallWins || 0) + wins;
    if (tierReached > (state.stats.starfallMaxTier || 0)) state.stats.starfallMaxTier = tierReached;
    bumpBountyMetric(state, 'starfall_goals', goals, 'add');
    bumpBountyMetric(state, 'starfall_wins', wins, 'add');

    if (goals >= 3) {
      const a = grantAward(state, 'starfall_hattrick');
      if (a) extraAwards.push(a);
    }
    if (wins >= 3 || (extracted && tierReached >= 3)) {
      const a = grantAward(state, 'starfall_champion');
      if (a) extraAwards.push(a);
    }

    const retention = extracted ? 1.0 : 0.4;
    const rawStd = Math.round((24 + goals * 18 + wins * 34) * riskMult);
    const rawRare = Math.round((12 + wins * 36 + goals * 10) * riskMult);
    const rawHolo = wins >= 2 ? Math.round((wins * 32 + tierReached * 28) * riskMult) : 0;

    shardsEarned.standard = Math.max(10, Math.round(rawStd * retention));
    shardsEarned.rare = Math.round(rawRare * retention);
    shardsEarned.holo = Math.round(rawHolo * retention);

    state.keyShards.standard += shardsEarned.standard;
    state.keyShards.rare += shardsEarned.rare;
    state.keyShards.holo += shardsEarned.holo;

    const runCrates: LootBoxTier[] = [...(input.unbankedCrates ?? [])];
    if (extracted) {
      if (wins >= 3) runCrates.push('holo_gold');
      else if (wins >= 2 && runCrates.length === 0) runCrates.push('rare');
      for (const tier of runCrates) {
        state.lootBoxes[tier] = (state.lootBoxes[tier] || 0) + 1;
        bankedBoxes.push(tier);
      }
    } else {
      forfeitedBoxesCount = runCrates.length;
    }

    state.supplies.snack_ration = (state.supplies.snack_ration || 0) + Math.max(1, wins + 1);
    suppliesEarned.push({ id: 'snack_ration', qty: Math.max(1, wins + 1) });
    emitWorldTicker(
      extracted
        ? `⚽ Starfall Blitz 3D Gauntlet Banked (${wins}W · ${goals}G · +${shardsEarned.standard + shardsEarned.rare + shardsEarned.holo} Shards)!`
        : `⚽ Starfall Blitz 3D match finished · +${shardsEarned.standard + shardsEarned.rare + shardsEarned.holo} Key Shards!`
    );
  }

  const boxEarned: LootBoxTier | null = bankedBoxes.includes('holo_gold')
    ? 'holo_gold'
    : bankedBoxes.includes('rare')
      ? 'rare'
      : bankedBoxes.includes('common')
        ? 'common'
        : null;

  const unlockedAwards = [...extraAwards, ...checkAllAwards(state)];
  const saved = saveEconomy(state);
  return {
    gameId: input.gameId,
    score: input.score,
    pointsEarned,
    tokensEarned,
    sparksEarned: sparksEarned || undefined,
    scrapEarned: scrapEarned || undefined,
    isNewBest,
    boxEarned,
    bankedBoxes: bankedBoxes.length > 0 ? bankedBoxes : undefined,
    forfeitedBoxesCount: forfeitedBoxesCount > 0 ? forfeitedBoxesCount : undefined,
    extracted,
    shardsEarned,
    bossCoresEarned: input.bossesDefeated || undefined,
    suppliesEarned,
    rescuedNames: input.rescuedNames,
    newlyUnlockedHeroes: newlyUnlockedHeroes.length > 0 ? newlyUnlockedHeroes : undefined,
    rescueBonusTokens: rescueBonusTokens > 0 ? rescueBonusTokens : undefined,
    unlockedAwards,
    economy: saved,
  };
}

export function claimBounty(bountyDefId: string): {
  ok: boolean;
  tokensAwarded: number;
  shardsAwarded: number;
  shardTier: KeyShardKind;
  boxAwarded: LootBoxTier | null;
  economy: ArcadeEconomyState;
} {
  const state = readEconomy();
  const idx = state.activeBounties.findIndex((b) => b.defId === bountyDefId && !b.claimed);
  if (idx === -1) {
    return { ok: false, tokensAwarded: 0, shardsAwarded: 0, shardTier: 'standard', boxAwarded: null, economy: state };
  }
  const active = state.activeBounties[idx];
  const def = BOUNTY_POOL.find((d) => d.id === active.defId);
  if (!def || active.progress < def.target) {
    return { ok: false, tokensAwarded: 0, shardsAwarded: 0, shardTier: 'standard', boxAwarded: null, economy: state };
  }

  const tokensAwarded = def.rewardTokens;
  const shardsAwarded = def.rewardShards;
  awardVibeTokens(tokensAwarded);
  state.keyShards[def.rewardShardTier] = (state.keyShards[def.rewardShardTier] || 0) + shardsAwarded;
  if (def.rewardBox) {
    state.lootBoxes[def.rewardBox] = (state.lootBoxes[def.rewardBox] || 0) + 1;
  }
  state.points += 120;

  // Cycle in a fresh contract of the same category
  const activeIds = new Set(state.activeBounties.map((b) => b.defId));
  const replacement =
    BOUNTY_POOL.find((d) => d.category === def.category && !activeIds.has(d.id)) ??
    BOUNTY_POOL.find((d) => d.category === def.category && d.id !== def.id) ??
    def;

  state.activeBounties[idx] = { defId: replacement.id, progress: 0, claimed: false };
  checkAllAwards(state);
  return {
    ok: true,
    tokensAwarded,
    shardsAwarded,
    shardTier: def.rewardShardTier,
    boxAwarded: def.rewardBox ?? null,
    economy: saveEconomy(state),
  };
}

export interface LootBoxDropResult {
  ok: boolean;
  tier: LootBoxTier;
  gear?: GearItem;
  isDuplicateGear?: boolean;
  dupeRefundTokens?: number;
  bonusTokens: number;
  supplies: Array<{ id: SupplyItemId; qty: number }>;
  bonusSprite?: ArcadeSprite;
  unlockedAwards: AwardDef[];
  economy: ArcadeEconomyState;
}

function rollGearForTier(tier: LootBoxTier): GearItem {
  const r = Math.random() * 100;
  let rarity: GearRarity = 'common';
  if (tier === 'holo_gold') {
    rarity = r < 45 ? 'holo_gold' : 'epic';
  } else if (tier === 'rare') {
    if (r < 6) rarity = 'holo_gold';
    else if (r < 32) rarity = 'epic';
    else if (r < 85) rarity = 'rare';
    else rarity = 'common';
  } else {
    if (r < 1.5) rarity = 'holo_gold';
    else if (r < 10) rarity = 'epic';
    else if (r < 42) rarity = 'rare';
    else rarity = 'common';
  }
  const eligible =
    tier === 'holo_gold'
      ? GEAR_CATALOG.filter((g) => g.rarity === rarity)
      : GEAR_CATALOG.filter((g) => g.rarity === rarity && !g.bossDrop);
  const pool = eligible.length > 0 ? eligible : GEAR_CATALOG.filter((g) => g.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? GEAR_CATALOG[0];
}

export function openLootBox(tier: LootBoxTier): LootBoxDropResult {
  const state = readEconomy();
  if ((state.lootBoxes[tier] || 0) <= 0) {
    return { ok: false, tier, bonusTokens: 0, supplies: [], unlockedAwards: [], economy: state };
  }

  state.lootBoxes[tier] -= 1;
  state.stats.boxesOpened += 1;

  // 1. Roll 5-Slot Equippable Gear — duplicates store a Salvageable Spare + partial token refund!
  const gear = rollGearForTier(tier);
  const alreadyOwned = (state.ownedGear[gear.id] || 0) > 0;
  let dupeRefundTokens = 0;
  if (alreadyOwned) {
    state.ownedGear[gear.id] = (state.ownedGear[gear.id] || 1) + 1;
    dupeRefundTokens = Math.round(GEAR_RARITY_META[gear.rarity].dupeTokens * 0.45);
    awardVibeTokens(dupeRefundTokens);
  } else {
    state.ownedGear[gear.id] = 1;
  }

  // 2. Roll Survival Supplies + Campfire Kits
  const supplyPool: SupplyItemId[] = ['snack_ration', 'water_canteen', 'campfire_kit', 'medkit', 'pickaxe', 'umbrella'];
  const supplyDraws = tier === 'holo_gold' ? 3 : tier === 'rare' ? 2 : 1;
  const supplies: Array<{ id: SupplyItemId; qty: number }> = [];
  for (let i = 0; i < supplyDraws; i++) {
    const pick =
      i === 0 && tier !== 'common'
        ? 'campfire_kit'
        : supplyPool[Math.floor(Math.random() * supplyPool.length)];
    const qty = tier === 'holo_gold' ? 2 : 1;
    state.supplies[pick] = (state.supplies[pick] || 0) + qty;
    const existing = supplies.find((s) => s.id === pick);
    if (existing) existing.qty += qty;
    else supplies.push({ id: pick, qty });
  }

  // 3. Roll Bonus Tokens
  const bonusTokens =
    tier === 'holo_gold'
      ? 45 + Math.floor(Math.random() * 45)
      : tier === 'rare'
        ? 22 + Math.floor(Math.random() * 24)
        : 10 + Math.floor(Math.random() * 14);
  awardVibeTokens(bonusTokens);

  // 4. Chance for a Surprise Unlockable Sprite!
  let bonusSprite: ArcadeSprite | undefined;
  const spriteChance = tier === 'holo_gold' ? 0.55 : tier === 'rare' ? 0.3 : 0.16;
  if (Math.random() < spriteChance) {
    const granted = grantSurpriseSprite('all', tier === 'common' ? undefined : { minRarity: 'rare' });
    bonusSprite = granted.sprite;
  }

  const unlockedAwards = checkAllAwards(state);
  const saved = saveEconomy(state);

  return {
    ok: true,
    tier,
    gear,
    isDuplicateGear: alreadyOwned,
    dupeRefundTokens,
    bonusTokens,
    supplies,
    bonusSprite,
    unlockedAwards,
    economy: saved,
  };
}

// =========================================================================
// SHOP HELPERS (USED ON /vault ARMORY & VAULT SHOP!)
// =========================================================================
export function getFeaturedShopGear(): GearItem[] {
  const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const picks: GearItem[] = [];
  const slots: GearSlot[] = ['head', 'shoulders', 'back', 'pants', 'wrist'];
  slots.forEach((slot, idx) => {
    const pool = GEAR_CATALOG.filter((g) => g.slot === slot);
    picks.push(pool[(daySeed + idx * 2) % pool.length]);
  });
  // Add 1 rotating Epic / Holo-Gold spotlight
  const highPool = GEAR_CATALOG.filter((g) => g.rarity === 'epic' || g.rarity === 'holo_gold');
  const spotlight = highPool[daySeed % highPool.length];
  if (spotlight && !picks.some((p) => p.id === spotlight.id)) {
    picks.push(spotlight);
  }
  return picks;
}

export function buyLootBox(tier: LootBoxTier): { ok: boolean; wallet: VibeWallet; economy: ArcadeEconomyState } {
  const cost = LOOT_BOX_META[tier].cost;
  const spent = spendVibeTokens(cost);
  if (!spent.ok) return { ok: false, wallet: spent.wallet, economy: readEconomy() };
  const state = readEconomy();
  state.lootBoxes[tier] = (state.lootBoxes[tier] || 0) + 1;
  return { ok: true, wallet: spent.wallet, economy: saveEconomy(state) };
}

// =========================================================================
// PHASE 5: VAULT KEY SHARD FORGE, BOSS CORES & ARMORY SALVAGE FORGE
// =========================================================================
export function forgeCrateFromShards(tier: LootBoxTier): {
  ok: boolean;
  reason?: string;
  economy: ArcadeEconomyState;
} {
  const state = readEconomy();
  const shardKey = getShardKeyForTier(tier);
  const cost = SHARD_FORGE_COSTS[tier];
  const have = state.keyShards[shardKey] || 0;
  if (have < cost) {
    return { ok: false, reason: `Need ${cost - have} more ${shardKey} Shards`, economy: state };
  }
  state.keyShards[shardKey] = have - cost;
  state.lootBoxes[tier] = (state.lootBoxes[tier] || 0) + 1;
  state.points += 35;
  emitWorldTicker(`⚒️ Forged 1 ${LOOT_BOX_META[tier].label} in the 3D Vault!`);
  return { ok: true, economy: saveEconomy(state) };
}

export function convertTokensToShards(tier: LootBoxTier): {
  ok: boolean;
  reason?: string;
  shardsAdded: number;
  wallet: VibeWallet;
  economy: ArcadeEconomyState;
} {
  const offer = SHARD_PACK_OFFERS[tier];
  const spent = spendVibeTokens(offer.tokenCost);
  if (!spent.ok) {
    return { ok: false, reason: `Need ${offer.tokenCost}T`, shardsAdded: 0, wallet: spent.wallet, economy: readEconomy() };
  }
  const state = readEconomy();
  state.keyShards[offer.shardKind] = (state.keyShards[offer.shardKind] || 0) + offer.shards;
  return { ok: true, shardsAdded: offer.shards, wallet: spent.wallet, economy: saveEconomy(state) };
}

export function redeemBossCore(mode: 'rare_crate' | 'holo_shards'): {
  ok: boolean;
  reason?: string;
  economy: ArcadeEconomyState;
} {
  const state = readEconomy();
  if ((state.bossCores || 0) < 1) {
    return { ok: false, reason: 'Defeat an Apex Siege Boss to earn a Core', economy: state };
  }
  state.bossCores -= 1;
  if (mode === 'rare_crate') {
    state.lootBoxes.rare = (state.lootBoxes.rare || 0) + 1;
    emitWorldTicker('👑 Redeemed 1 Boss Trophy Core for a Neon Supply Drop!');
  } else {
    state.keyShards.holo = (state.keyShards.holo || 0) + 150;
    emitWorldTicker('👑 Forged 1 Boss Trophy Core into +150 Holo Key Shards!');
  }
  return { ok: true, economy: saveEconomy(state) };
}

export function salvageDuplicateGear(gearId: string): {
  ok: boolean;
  reason?: string;
  shardKind: KeyShardKind;
  shardsYielded: number;
  economy: ArcadeEconomyState;
} {
  const state = readEconomy();
  const item = getGearById(gearId);
  const count = state.ownedGear[gearId] || 0;
  if (!item || count <= 1) {
    return { ok: false, reason: 'No duplicate spare to salvage', shardKind: 'standard', shardsYielded: 0, economy: state };
  }
  state.ownedGear[gearId] = count - 1;
  let shardKind: KeyShardKind = 'standard';
  let shardsYielded = 40;
  if (item.rarity === 'holo_gold') {
    shardKind = 'holo';
    shardsYielded = 180;
  } else if (item.rarity === 'epic') {
    shardKind = 'holo';
    shardsYielded = 105;
  } else if (item.rarity === 'rare') {
    shardKind = 'rare';
    shardsYielded = 70;
  }
  state.keyShards[shardKind] = (state.keyShards[shardKind] || 0) + shardsYielded;
  return { ok: true, shardKind, shardsYielded, economy: saveEconomy(state) };
}

export function buyMerchantDeal(
  kind: 'gear' | 'shards' | 'supplies',
  gearId?: string
): {
  ok: boolean;
  reason?: string;
  summary?: string;
  wallet: VibeWallet;
  economy: ArcadeEconomyState;
} {
  const state = readEconomy();
  if (kind === 'gear' && gearId) {
    const item = getGearById(gearId);
    if (!item) return { ok: false, reason: 'Sold out', wallet: readWallet(), economy: state };
    const discountedCost = Math.max(18, Math.round(item.shopCost * 0.65));
    const spent = spendVibeTokens(discountedCost);
    if (!spent.ok) return { ok: false, reason: `Need ${discountedCost}T`, wallet: spent.wallet, economy: state };
    state.ownedGear[item.id] = (state.ownedGear[item.id] || 0) + 1;
    checkAllAwards(state);
    return {
      ok: true,
      summary: `Bought ${item.name} (-35% deal!)`,
      wallet: spent.wallet,
      economy: saveEconomy(state),
    };
  }
  if (kind === 'shards') {
    const spent = spendVibeTokens(40);
    if (!spent.ok) return { ok: false, reason: 'Need 40T', wallet: spent.wallet, economy: state };
    state.keyShards.rare += 65;
    state.keyShards.standard += 30;
    return {
      ok: true,
      summary: '+65 Rare & +30 Standard Key Shards!',
      wallet: spent.wallet,
      economy: saveEconomy(state),
    };
  }
  const spent = spendVibeTokens(22);
  if (!spent.ok) return { ok: false, reason: 'Need 22T', wallet: spent.wallet, economy: state };
  state.supplies.campfire_kit += 2;
  state.supplies.medkit += 2;
  state.supplies.snack_ration += 3;
  return {
    ok: true,
    summary: 'Merchant Survival Bundle claimed!',
    wallet: spent.wallet,
    economy: saveEconomy(state),
  };
}

export function buyFeaturedGear(gearId: string): {
  ok: boolean;
  reason?: string;
  wallet: VibeWallet;
  economy: ArcadeEconomyState;
} {
  const item = getGearById(gearId);
  const state = readEconomy();
  if (!item) return { ok: false, reason: 'Invalid gear', wallet: readWallet(), economy: state };
  if (state.ownedGear[gearId]) return { ok: false, reason: 'Already owned', wallet: readWallet(), economy: state };
  const spent = spendVibeTokens(item.shopCost);
  if (!spent.ok) return { ok: false, reason: 'Need more Tokens', wallet: spent.wallet, economy: state };
  state.ownedGear[gearId] = 1;
  checkAllAwards(state);
  return { ok: true, wallet: spent.wallet, economy: saveEconomy(state) };
}

export function buySupplyBundle(supplyId: SupplyItemId): {
  ok: boolean;
  wallet: VibeWallet;
  economy: ArcadeEconomyState;
} {
  const meta = SUPPLY_META[supplyId];
  const spent = spendVibeTokens(meta.shopCost);
  if (!spent.ok) return { ok: false, wallet: spent.wallet, economy: readEconomy() };
  const state = readEconomy();
  state.supplies[supplyId] = (state.supplies[supplyId] || 0) + meta.bundleQty;
  return { ok: true, wallet: spent.wallet, economy: saveEconomy(state) };
}

// =========================================================================
// PHASE 3: DAILY SUPPLY DROP STREAK (DAYS 1-7) & SEEDED DAILY OPERATION
// =========================================================================
export interface DailyStreakReward {
  day: number; // 1..7
  tokens: number;
  supplyId?: SupplyItemId;
  supplyQty?: number;
  boxTier?: LootBoxTier;
  highlight?: string;
}

export const DAILY_STREAK_REWARDS: readonly DailyStreakReward[] = [
  { day: 1, tokens: 25, supplyId: 'snack_ration', supplyQty: 2 },
  { day: 2, tokens: 35, supplyId: 'campfire_kit', supplyQty: 1 },
  { day: 3, tokens: 50, boxTier: 'rare', highlight: 'Rare Crate!' },
  { day: 4, tokens: 45, supplyId: 'medkit', supplyQty: 2 },
  { day: 5, tokens: 60, supplyId: 'campfire_kit', supplyQty: 2 },
  { day: 6, tokens: 75, boxTier: 'common', highlight: 'Bonus Crate' },
  { day: 7, tokens: 120, boxTier: 'holo_gold', highlight: 'Holo-Gold Vault!' },
];

export function getUtcDateKey(offsetDays = 0): string {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

export interface DailyCheckInStatus {
  canClaim: boolean;
  todayKey: string;
  currentStreak: number; // active streak count (0..7)
  nextDayNum: number; // 1..7 day that claiming today grants
  reward: DailyStreakReward;
}

export function getDailyCheckInStatus(econ?: ArcadeEconomyState | null): DailyCheckInStatus {
  const state = econ ?? readEconomy();
  const todayKey = getUtcDateKey(0);
  const yesterdayKey = getUtcDateKey(-1);
  const last = state.dailyCheckIn?.lastClaimDay ?? null;
  const savedStreak = state.dailyCheckIn?.streak ?? 0;

  if (last === todayKey) {
    const active = Math.max(1, Math.min(7, savedStreak || 1));
    const nextDayNum = active >= 7 ? 1 : active + 1;
    return {
      canClaim: false,
      todayKey,
      currentStreak: active,
      nextDayNum,
      reward: DAILY_STREAK_REWARDS[active - 1],
    };
  }

  const keptStreak = last === yesterdayKey ? savedStreak : 0;
  const nextDayNum = keptStreak >= 7 ? 1 : keptStreak + 1;
  return {
    canClaim: true,
    todayKey,
    currentStreak: keptStreak,
    nextDayNum,
    reward: DAILY_STREAK_REWARDS[nextDayNum - 1],
  };
}

export function claimDailySupplyDrop(): {
  ok: boolean;
  dayClaimed: number;
  reward: DailyStreakReward;
  wallet: VibeWallet;
  economy: ArcadeEconomyState;
} {
  const state = readEconomy();
  const status = getDailyCheckInStatus(state);
  if (!status.canClaim) {
    return {
      ok: false,
      dayClaimed: status.currentStreak,
      reward: status.reward,
      wallet: readWallet(),
      economy: state,
    };
  }

  const reward = status.reward;
  const wallet = awardVibeTokens(reward.tokens);
  if (reward.supplyId && reward.supplyQty) {
    state.supplies[reward.supplyId] = (state.supplies[reward.supplyId] || 0) + reward.supplyQty;
  }
  if (reward.boxTier) {
    state.lootBoxes[reward.boxTier] = (state.lootBoxes[reward.boxTier] || 0) + 1;
  }
  state.points += 40 + status.nextDayNum * 10;
  state.dailyCheckIn = {
    streak: status.nextDayNum,
    lastClaimDay: status.todayKey,
  };
  checkAllAwards(state);
  const saved = saveEconomy(state);
  emitWorldTicker(
    reward.boxTier
      ? `🎁 Day ${status.nextDayNum} Supply Drop claimed: +${reward.tokens}T & ${LOOT_BOX_META[reward.boxTier].label}!`
      : `🎁 Day ${status.nextDayNum} Supply Drop claimed: +${reward.tokens}T & supplies!`
  );

  return {
    ok: true,
    dayClaimed: status.nextDayNum,
    reward,
    wallet,
    economy: saved,
  };
}

/** Deterministic Mulberry32 PRNG for shared UTC Daily Operations */
export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DailyOperationSpec {
  dateKey: string;
  codename: string;
  modifierId: 'swift_runners' | 'heavy_salvage' | 'overclock_turrets' | 'blood_moon';
  modifierTitle: string;
  modifierDesc: string;
  runnerBias: number;
  salvageMult: number;
  turretMult: number;
  zombieHpMult: number;
  scoreBonusMult: number;
}

const OP_PREFIX = ['NEON', 'IRON', 'SOLAR', 'SHADOW', 'CRYO', 'APEX', 'PULSE', 'VOID'];
const OP_SUFFIX = ['BREACH', 'CITADEL', 'OUTPOST', 'VANGUARD', 'SIEGE', 'ECLIPSE', 'PROTOCOL', 'DAWN'];

const DAILY_MODIFIERS: readonly Omit<DailyOperationSpec, 'dateKey' | 'codename'>[] = [
  {
    modifierId: 'heavy_salvage',
    modifierTitle: 'Heavy Salvage',
    modifierDesc: '+35% crate Wood & Scrap, +15% zombie HP',
    runnerBias: 0.45,
    salvageMult: 1.35,
    turretMult: 1.0,
    zombieHpMult: 1.15,
    scoreBonusMult: 1.15,
  },
  {
    modifierId: 'overclock_turrets',
    modifierTitle: 'Overclocked Turrets',
    modifierDesc: '+30% Turret fire rate, faster wave spawns',
    runnerBias: 0.56,
    salvageMult: 1.05,
    turretMult: 1.3,
    zombieHpMult: 1.1,
    scoreBonusMult: 1.2,
  },
  {
    modifierId: 'swift_runners',
    modifierTitle: 'Hyper Runners',
    modifierDesc: 'High runner swarm, +25% score multiplier',
    runnerBias: 0.68,
    salvageMult: 1.15,
    turretMult: 1.1,
    zombieHpMult: 0.95,
    scoreBonusMult: 1.25,
  },
  {
    modifierId: 'blood_moon',
    modifierTitle: 'Blood Moon Siege',
    modifierDesc: 'Tougher brutes & bosses, +30% score multiplier',
    runnerBias: 0.42,
    salvageMult: 1.25,
    turretMult: 1.12,
    zombieHpMult: 1.25,
    scoreBonusMult: 1.3,
  },
];

export function getDailyOperationSpec(dateKey = getUtcDateKey(0)): DailyOperationSpec {
  const rng = createSeededRng(`vibearcade-daily-op-${dateKey}`);
  const p = OP_PREFIX[Math.floor(rng() * OP_PREFIX.length)];
  const s = OP_SUFFIX[Math.floor(rng() * OP_SUFFIX.length)];
  const mod = DAILY_MODIFIERS[Math.floor(rng() * DAILY_MODIFIERS.length)];
  return {
    dateKey,
    codename: `OP-${p}-${s}`,
    ...mod,
  };
}

// =========================================================================
// PHASE 4: WINGMAN SQUAD ASSIGNMENT & ONBOARDING REWARDS
// =========================================================================
export function setWingmanIds(ids: string[]): ArcadeEconomyState {
  const state = readEconomy();
  const clean = Array.from(new Set(ids.filter((id) => typeof id === 'string' && id.length > 0))).slice(0, 2);
  state.wingmanIds = clean;
  return saveEconomy(state);
}

/**
 * Returns up to 2 unlocked Wingman Hero Sprites (excluding the active Hero):
 * honors manually assigned wingmen first, then auto-picks highest-geared unlocked heroes!
 */
export function getActiveWingmen(
  activeHeroId: string,
  wallet: VibeWallet | null,
  econ: ArcadeEconomyState | null
): ArcadeSprite[] {
  if (!wallet || !econ) return [];
  const seenResolved = new Set<string>([activeHeroId]);
  const unlockedSprites: ArcadeSprite[] = [];
  for (const id of Object.keys(wallet.unlocked)) {
    const sp = getSpriteById(id);
    if (sp && !seenResolved.has(sp.id)) {
      seenResolved.add(sp.id);
      unlockedSprites.push(sp);
    }
  }
  if (unlockedSprites.length === 0) return [];

  const scoreSprite = (sp: ArcadeSprite) => {
    const st = computeSpriteGearStats(getSpriteLoadout(sp.id, econ));
    return st.equippedCount * 100 + st.defense + st.warmth + st.speedPct + st.miningPct;
  };

  const chosen: ArcadeSprite[] = [];
  const seen = new Set<string>([activeHeroId]);
  for (const wid of econ.wingmanIds ?? []) {
    const sp = getSpriteById(wid);
    if (!sp || seen.has(sp.id) || !unlockedSprites.some((u) => u.id === sp.id)) continue;
    chosen.push(sp);
    seen.add(sp.id);
    if (chosen.length >= 2) break;
  }

  if (chosen.length < 2) {
    const ranked = [...unlockedSprites]
      .filter((sp) => !seen.has(sp.id))
      .sort((a, b) => scoreSprite(b) - scoreSprite(a));
    for (const sp of ranked) {
      chosen.push(sp);
      seen.add(sp.id);
      if (chosen.length >= 2) break;
    }
  }
  return chosen;
}

export function grantOnboardingStarterCrate(): ArcadeEconomyState {
  const state = readEconomy();
  const totalBoxes = getTotalUnopenedBoxes(state);
  const ownedGearCount = Object.keys(state.ownedGear).length;
  if (totalBoxes === 0 && ownedGearCount <= 2) {
    state.lootBoxes.common = (state.lootBoxes.common || 0) + 1;
    return saveEconomy(state);
  }
  return state;
}

export function claimOnboardingReward(): { tokensAwarded: number; wallet: VibeWallet; economy: ArcadeEconomyState } {
  const tokensAwarded = 100;
  const wallet = awardVibeTokens(tokensAwarded);
  const state = readEconomy();
  state.points += 150;
  const saved = saveEconomy(state);
  emitWorldTicker('🎓 Onboarding Complete! +100 Vibe Tokens awarded — welcome to VibeArcade!');
  return { tokensAwarded, wallet, economy: saved };
}
