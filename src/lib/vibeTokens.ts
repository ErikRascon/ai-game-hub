import {
  rollCapsuleSprite,
  type ArcadeSprite,
  type SpriteRarity,
  type SpriteSeriesId,
} from './sprites';

export const CAPSULE_COST = 50;
export const LOTTO_COST = 25;
export const CARNIVAL_ENTRY_COST = 10;
export const DUPLICATE_REFUND = 15;
export const DAILY_BONUS_AMOUNT = 40;
export const WELCOME_TOKENS = 60;

const WALLET_KEY = 'vibearcade_wallet_v1';
export const WALLET_EVENT = 'vibearcade:wallet-updated';
export const NEW_SPRITE_ARRIVAL_KEY = 'vibearcade_new_arrival_v1';

export interface VibeWallet {
  version: 1;
  tokens: number;
  lifetimeTokens: number;
  lastDailyClaim: string | null;
  unlocked: Record<string, number>;
  equippedSpriteId: string | null;
  totalSpins: number;
}

function defaultWallet(): VibeWallet {
  return {
    version: 1,
    tokens: WELCOME_TOKENS,
    lifetimeTokens: WELCOME_TOKENS,
    lastDailyClaim: null,
    unlocked: {},
    equippedSpriteId: null,
    totalSpins: 0,
  };
}

export function readWallet(): VibeWallet {
  if (typeof window === 'undefined') return defaultWallet();
  try {
    const raw = window.localStorage.getItem(WALLET_KEY);
    if (!raw) {
      const fresh = defaultWallet();
      window.localStorage.setItem(WALLET_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<VibeWallet>;
    return {
      version: 1,
      tokens:
        typeof parsed.tokens === 'number' && parsed.tokens >= 0
          ? Math.floor(parsed.tokens)
          : WELCOME_TOKENS,
      lifetimeTokens:
        typeof parsed.lifetimeTokens === 'number'
          ? Math.floor(parsed.lifetimeTokens)
          : WELCOME_TOKENS,
      lastDailyClaim: typeof parsed.lastDailyClaim === 'string' ? parsed.lastDailyClaim : null,
      unlocked: parsed.unlocked && typeof parsed.unlocked === 'object' ? parsed.unlocked : {},
      equippedSpriteId:
        typeof parsed.equippedSpriteId === 'string' ? parsed.equippedSpriteId : null,
      totalSpins: typeof parsed.totalSpins === 'number' ? Math.floor(parsed.totalSpins) : 0,
    };
  } catch {
    return defaultWallet();
  }
}

export function saveWallet(wallet: VibeWallet): VibeWallet {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(WALLET_KEY, JSON.stringify(wallet));
      window.dispatchEvent(new CustomEvent(WALLET_EVENT, { detail: wallet }));
    } catch {}
  }
  return wallet;
}

export function awardVibeTokens(amount: number): VibeWallet {
  const safeAmount = Math.max(1, Math.min(150, Math.floor(amount)));
  const wallet = readWallet();
  wallet.tokens += safeAmount;
  wallet.lifetimeTokens += safeAmount;
  return saveWallet(wallet);
}

export function spendVibeTokens(amount: number): { ok: boolean; wallet: VibeWallet } {
  const safeAmount = Math.max(1, Math.min(1000, Math.floor(amount)));
  const wallet = readWallet();
  if (wallet.tokens < safeAmount) {
    return { ok: false, wallet };
  }
  wallet.tokens -= safeAmount;
  return { ok: true, wallet: saveWallet(wallet) };
}

export function unlockHeroSprite(
  spriteId: string,
  tokenCost = 45
): { ok: boolean; wallet: VibeWallet } {
  const wallet = readWallet();
  if (wallet.unlocked[spriteId]) {
    wallet.equippedSpriteId = spriteId;
    return { ok: true, wallet: saveWallet(wallet) };
  }
  const safeCost = Math.max(0, Math.min(1000, Math.floor(tokenCost)));
  if (wallet.tokens < safeCost) {
    return { ok: false, wallet };
  }
  wallet.tokens -= safeCost;
  wallet.unlocked[spriteId] = 1;
  wallet.equippedSpriteId = spriteId;
  try {
    window.localStorage.setItem(NEW_SPRITE_ARRIVAL_KEY, spriteId);
  } catch {}
  return { ok: true, wallet: saveWallet(wallet) };
}

/**
 * Unlocks a Hero Sprite rescued in Deadblock Outpost directly into the Living Sanctuary
 * (or awards +20 Hero Shard Bonus Tokens if already owned).
 */
export function unlockRescuedSprite(spriteId: string): {
  isNew: boolean;
  bonusTokens: number;
  wallet: VibeWallet;
} {
  const wallet = readWallet();
  const prev = wallet.unlocked[spriteId] || 0;
  if (prev === 0) {
    wallet.unlocked[spriteId] = 1;
    if (!wallet.equippedSpriteId) {
      wallet.equippedSpriteId = spriteId;
    }
    try {
      window.localStorage.setItem(NEW_SPRITE_ARRIVAL_KEY, spriteId);
    } catch {}
    return { isNew: true, bonusTokens: 0, wallet: saveWallet(wallet) };
  }
  const bonusTokens = DUPLICATE_REFUND + 5; // +20T Hero Shard bonus!
  wallet.unlocked[spriteId] = prev + 1;
  wallet.tokens += bonusTokens;
  wallet.lifetimeTokens += bonusTokens;
  return { isNew: false, bonusTokens, wallet: saveWallet(wallet) };
}

export function canClaimDailyBonus(wallet: VibeWallet): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return wallet.lastDailyClaim !== today;
}

export function claimDailyBonus(): { claimed: boolean; wallet: VibeWallet } {
  const wallet = readWallet();
  const today = new Date().toISOString().slice(0, 10);
  if (wallet.lastDailyClaim === today) {
    return { claimed: false, wallet };
  }
  wallet.lastDailyClaim = today;
  wallet.tokens += DAILY_BONUS_AMOUNT;
  wallet.lifetimeTokens += DAILY_BONUS_AMOUNT;
  return { claimed: true, wallet: saveWallet(wallet) };
}

export function canClaimFreeStarter(wallet: VibeWallet | null): boolean {
  if (!wallet) return false;
  return Object.keys(wallet.unlocked).length === 0;
}

export function grantSurpriseSprite(
  seriesId: SpriteSeriesId | 'all' = 'all',
  options?: { minRarity?: SpriteRarity }
): {
  sprite: ArcadeSprite;
  isNew: boolean;
  refund: number;
  wallet: VibeWallet;
} {
  const wallet = readWallet();
  wallet.totalSpins += 1;

  const sprite = rollCapsuleSprite(seriesId, options?.minRarity);
  const prevCount = wallet.unlocked[sprite.id] || 0;
  const isNew = prevCount === 0;
  wallet.unlocked[sprite.id] = prevCount + 1;

  let refund = 0;
  if (!isNew) {
    refund = DUPLICATE_REFUND;
    wallet.tokens += refund;
  } else {
    if (!wallet.equippedSpriteId) {
      wallet.equippedSpriteId = sprite.id;
    }
    try {
      window.localStorage.setItem(NEW_SPRITE_ARRIVAL_KEY, sprite.id);
    } catch {}
  }

  return {
    sprite,
    isNew,
    refund,
    wallet: saveWallet(wallet),
  };
}

export function spinCapsule(
  seriesId: SpriteSeriesId | 'all' = 'all',
  options?: { freeStarter?: boolean }
): {
  ok: boolean;
  sprite?: ArcadeSprite;
  isNew?: boolean;
  refund?: number;
  wallet: VibeWallet;
} {
  const wallet = readWallet();
  const isStarter = Boolean(options?.freeStarter) && Object.keys(wallet.unlocked).length === 0;

  if (!isStarter && wallet.tokens < CAPSULE_COST) {
    return { ok: false, wallet };
  }

  if (!isStarter) {
    wallet.tokens -= CAPSULE_COST;
    saveWallet(wallet);
  }

  const granted = grantSurpriseSprite(seriesId);
  return {
    ok: true,
    sprite: granted.sprite,
    isNew: granted.isNew,
    refund: granted.refund,
    wallet: granted.wallet,
  };
}

export function equipSprite(spriteId: string): VibeWallet {
  const wallet = readWallet();
  if (wallet.unlocked[spriteId]) {
    wallet.equippedSpriteId = spriteId;
    return saveWallet(wallet);
  }
  return wallet;
}
