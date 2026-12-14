import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Cloud,
  Coins,
  Crown,
  Flame,
  Gift,
  Hammer,
  Lock,
  Pickaxe,
  Recycle,
  Share2,
  Shield,
  Shirt,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ECONOMY_EVENT,
  LOOT_BOX_META,
  SHARD_FORGE_COSTS,
  SHARD_PACK_OFFERS,
  SUPPLY_META,
  buyFeaturedGear,
  buySupplyBundle,
  convertTokensToShards,
  forgeCrateFromShards,
  getDailyCheckInStatus,
  getFeaturedShopGear,
  getShardKeyForTier,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  readEconomy,
  redeemBossCore,
  salvageDuplicateGear,
  type ArcadeEconomyState,
  type LootBoxTier,
  type SupplyItemId,
} from '../lib/arcadeEconomy';
import {
  GEAR_CATALOG,
  GEAR_RARITY_META,
  GEAR_SLOTS,
  drawArticulatedSpriteWithGear,
  type GearSlot,
  type SpriteGearLoadout,
} from '../lib/spriteGear';
import {
  FEATURED_HERO_ROSTER,
  RARITY_CONFIG,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
} from '../lib/sprites';
import { playSfx, startAmbientScene } from '../lib/audioEngine';
import {
  WALLET_EVENT,
  equipSprite,
  readWallet,
  unlockHeroSprite,
  type VibeWallet,
} from '../lib/vibeTokens';
import GearPreviewCanvas from './GearPreviewCanvas';
import SpriteWardrobeModal from './SpriteWardrobeModal';
import CloudSyncPanel from './CloudSyncPanel';
import DailyDropModal from './DailyDropModal';
import HeroShareModal from './HeroShareModal';

// Lazy-loaded 3D stages so Three.js + R3F + Postprocessing never block initial page paint
const VaultCrate3D = lazy(() => import('./VaultCrate3D'));
const HeroPedestalShowcase3D = lazy(() => import('./three/HeroPedestalShowcase3D'));

function Stage3DSkeleton({ label = 'Initializing 3D Holographic Stage...' }: { label?: string }) {
  return (
    <div className="flex h-[320px] w-full flex-col items-center justify-center gap-2.5 bg-[#09071d] text-xs font-extrabold text-cyan-200/80 sm:h-[380px]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-300" />
      <span className="tracking-wide uppercase">{label}</span>
    </div>
  );
}

const BOX_TIERS: readonly LootBoxTier[] = ['common', 'rare', 'holo_gold'];
const SUPPLY_IDS: readonly SupplyItemId[] = ['campfire_kit', 'snack_ration', 'water_canteen', 'medkit'];

function HeroLiveCardCanvas({
  sprite,
  loadout,
  locked,
}: {
  sprite: ArcadeSprite;
  loadout: SpriteGearLoadout;
  locked: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sz = 112;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(sz * dpr);
    canvas.height = Math.round(sz * dpr);

    const img = new Image();
    img.src = getSpriteSvgDataUri(sprite);

    let visible = true;
    const obs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    obs?.observe(canvas);

    let raf = 0;
    const startMs = performance.now();
    const tick = (now: number) => {
      if (visible) {
        const elapsed = (now - startMs) / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, sz, sz);
        // Ground contact shadow
        ctx.fillStyle = 'rgba(5, 4, 18, 0.45)';
        ctx.beginPath();
        ctx.ellipse(sz / 2, sz - 12, 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        if (locked) ctx.globalAlpha = 0.72;
        drawArticulatedSpriteWithGear(ctx, sprite, img, {
          x: sz / 2,
          y: sz - 12,
          size: 66,
          facing: 1,
          elapsed,
          moving: !locked,
          walkPhase: elapsed * 3.2,
          happyEyes: !locked && Math.sin(elapsed * 0.9) > 0.65,
          loadout,
        });
        ctx.restore();
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      obs?.disconnect();
    };
  }, [sprite, loadout, locked]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 112, height: 112 }}
      className="mx-auto block select-none"
      aria-label={sprite.name}
    />
  );
}

export default function GearShopPanel() {
  const [hydrated, setHydrated] = useState(false);
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [tab, setTab] = useState<'vault' | 'armory' | 'heroes'>('vault');
  const [selectedTier, setSelectedTier] = useState<LootBoxTier>('common');
  const [slotFilter, setSlotFilter] = useState<GearSlot | 'featured'>('featured');
  const [notice, setNotice] = useState('');
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [wardrobeSpriteId, setWardrobeSpriteId] = useState<string | null>(null);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [dailyDropOpen, setDailyDropOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareSpriteId, setShareSpriteId] = useState<string | null>(null);
  const [navigatingAway, setNavigatingAway] = useState(false);

  const featuredGear = useMemo(() => getFeaturedShopGear(), []);
  const dailyStatus = useMemo(
    () => (hydrated ? getDailyCheckInStatus(economy) : null),
    [economy, hydrated]
  );

  useEffect(() => {
    setHydrated(true);
    const sync = () => {
      const e = readEconomy();
      setEconomy(e);
      setWallet(readWallet());
    };
    sync();
    startAmbientScene('vault');
    const initialE = readEconomy();
    if (initialE.lootBoxes.holo_gold > 0) setSelectedTier('holo_gold');
    else if (initialE.lootBoxes.rare > 0) setSelectedTier('rare');

    const onBeforeNav = () => setNavigatingAway(true);
    document.addEventListener('astro:before-preparation', onBeforeNav);
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      document.removeEventListener('astro:before-preparation', onBeforeNav);
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const armoryItems = useMemo(() => {
    if (slotFilter === 'featured') {
      // Rotating featured + Boss Drop showcase!
      const bossPicks = GEAR_CATALOG.filter((g) => g.bossDrop);
      const merged = [...featuredGear];
      for (const b of bossPicks) {
        if (!merged.some((m) => m.id === b.id)) merged.push(b);
      }
      return merged;
    }
    return GEAR_CATALOG.filter((g) => g.slot === slotFilter);
  }, [featuredGear, slotFilter]);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2400);
  }

  function handleForgeCrate(tier: LootBoxTier) {
    const res = forgeCrateFromShards(tier);
    setEconomy(res.economy);
    if (res.ok) {
      setSelectedTier(tier);
      playSfx('ui_equip');
      flash(`⚒️ Forged 1 ${LOOT_BOX_META[tier].label}!`);
    } else {
      flash(res.reason || 'Need more Key Shards');
    }
  }

  function handleBuyShardPack(tier: LootBoxTier) {
    const pack = SHARD_PACK_OFFERS[tier];
    const res = convertTokensToShards(tier);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) {
      setSelectedTier(tier);
      playSfx('ui_click');
      flash(`+${res.shardsAdded} ${pack.label}`);
    } else {
      flash(res.reason || `Need ${pack.tokenCost}T`);
    }
  }

  function handleRedeemBossCore(mode: 'rare_crate' | 'holo_shards') {
    const res = redeemBossCore(mode);
    setEconomy(res.economy);
    if (res.ok) {
      if (mode === 'rare_crate') setSelectedTier('rare');
      playSfx('ui_equip');
      flash(mode === 'rare_crate' ? '👑 Core → Neon Supply Drop!' : '👑 Core → +150 Holo Shards!');
    } else {
      flash(res.reason || 'Need 1 Boss Core');
    }
  }

  function handleSalvageDuplicate(gearId: string, name: string) {
    const res = salvageDuplicateGear(gearId);
    setEconomy(res.economy);
    if (res.ok) {
      playSfx('ui_equip');
      const lbl = res.shardKind === 'holo' ? 'Holo' : res.shardKind === 'rare' ? 'Rare' : 'Std';
      flash(`♻️ Salvaged ${name} → +${res.shardsYielded} ${lbl} Shards!`);
    } else {
      flash(res.reason || 'No spare copy');
    }
  }

  const duplicateGearList = useMemo(() => {
    if (!economy) return [];
    return GEAR_CATALOG.filter((g) => (economy.ownedGear[g.id] || 0) > 1).map((g) => ({
      item: g,
      spares: (economy.ownedGear[g.id] || 1) - 1,
    }));
  }, [economy]);

  function handleBuyGear(gearId: string, name: string) {
    const res = buyFeaturedGear(gearId);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) flash(`Unlocked ${name}`);
    else flash(res.reason || 'Need more Tokens');
  }

  function handleBuySupply(id: SupplyItemId) {
    const res = buySupplyBundle(id);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) flash(`+${SUPPLY_META[id].bundleQty} ${SUPPLY_META[id].label}`);
    else flash(`Need ${SUPPLY_META[id].shopCost}T`);
  }

  function handleSetActiveOrUnlock(hero: ArcadeSprite, isUnlocked: boolean) {
    if (isUnlocked) {
      setWallet(equipSprite(hero.id));
      flash(`${hero.name} Active`);
      return;
    }
    const cost = hero.rarity === 'mythic' ? 120 : hero.rarity === 'legendary' ? 90 : hero.rarity === 'epic' ? 65 : 40;
    const res = unlockHeroSprite(hero.id, cost);
    setWallet(res.wallet);
    if (res.ok) flash(`Unlocked ${hero.name}!`);
    else flash(`Need ${cost}T`);
  }

  const totalBoxes = getTotalUnopenedBoxes(economy);
  const activeHero = useMemo(
    () =>
      (wallet?.equippedSpriteId ? getSpriteById(wallet.equippedSpriteId) : null) ??
      FEATURED_HERO_ROSTER[0],
    [wallet?.equippedSpriteId]
  );
  const activeHeroLoadout = useMemo(
    () => (economy ? getSpriteLoadout(activeHero.id, economy) : {}),
    [activeHero.id, economy]
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0a0720] text-slate-100">
      {/* ========== SLIM VAULT SUB-BAR (Persistent GameClientChrome handles primary nav, tokens & shards) ========== */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#120e32]/88 px-3 py-1.5 backdrop-blur-xl sm:px-5">
        {/* 3 VISUAL-FIRST SHOWROOM TABS */}
        <nav aria-label="Armory and Vault Sections" className="flex items-center gap-1 rounded-2xl border border-white/12 bg-[#0b0822] p-1">
          {[
            { id: 'vault' as const, label: '3D Vault', icon: Gift },
            { id: 'armory' as const, label: 'Armory Shop', icon: ShoppingBag },
            { id: 'heroes' as const, label: 'Hero Roster', icon: Users },
          ].map((item) => {
            const IconComp = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSfx('ui_tab');
                  setTab(item.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                  active
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-md'
                    : 'text-indigo-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <IconComp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSfx('ui_click');
              setCloudOpen(true);
            }}
            aria-label="Cloud Save Sync"
            title="Cloud Save Sync"
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-extrabold text-slate-200 transition hover:border-emerald-300/60 hover:text-white"
          >
            <Cloud className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span className="hidden sm:inline">Cloud Save</span>
          </button>

          {dailyStatus && (
            <button
              type="button"
              onClick={() => {
                playSfx('ui_click');
                setDailyDropOpen(true);
              }}
              aria-label="Daily Supply Drop"
              title="Daily Supply Drop Streak"
              className={`relative inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
                dailyStatus.canClaim
                  ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100 hover:border-cyan-200'
                  : 'border-white/15 bg-white/8 text-slate-200 hover:border-white/30'
              }`}
            >
              {dailyStatus.canClaim && (
                <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-80" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
                </span>
              )}
              <Calendar className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span className="hidden sm:inline">
                {dailyStatus.canClaim ? `Day ${dailyStatus.nextDayNum}` : `${dailyStatus.currentStreak}d`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle Floating Toast Pill */}
      {notice && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2 rounded-full border border-cyan-300/60 bg-[#141038]/95 px-4 py-1.5 text-xs font-extrabold text-cyan-100 shadow-2xl backdrop-blur-md">
          <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
          {notice}
        </div>
      )}

      {/* ========== MAIN FULL-VIEWPORT SHOWROOM BODY ========== */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* TAB 1: FULL-STAGE 3D HOLOGRAPHIC VAULT (DEFAULT) */}
        {tab === 'vault' && hydrated && economy && (
          <motion.div
            key="tab-vault"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="mx-auto flex h-full max-w-5xl flex-col justify-between p-3 sm:p-5"
          >
            <div className="overflow-hidden rounded-3xl border border-cyan-300/30 bg-[#110d2e] shadow-[0_0_60px_rgba(34,211,238,0.14)]">
              {!navigatingAway && (
                <Suspense fallback={<Stage3DSkeleton label="Powering 3D Loot Vault..." />}>
                  <VaultCrate3D selectedTier={selectedTier} onSelectTier={setSelectedTier} />
                </Suspense>
              )}
            </div>

            {/* Docked Vault Key Shard Forge & Crate Cards */}
            <div className="mt-3 space-y-2.5">
              {/* Boss Trophy Core Exchange Banner (always visible when > 0, or compact goal pill) */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-400/35 bg-gradient-to-r from-rose-500/15 via-[#17123c] to-amber-500/12 px-3.5 py-2">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <Crown className="h-4 w-4 text-amber-300" />
                  <span className="text-white">
                    Boss Trophy Cores: <span className="tabular-nums text-amber-300">{economy.bossCores || 0}</span>
                  </span>
                  <span className="hidden text-[11px] font-semibold text-indigo-200/75 sm:inline">
                    Slay Outpost Apex Siege Bosses to earn Cores
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={(economy.bossCores || 0) < 1}
                    onClick={() => handleRedeemBossCore('rare_crate')}
                    className="rounded-xl border border-cyan-300/50 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-extrabold text-cyan-100 transition hover:bg-cyan-500/30 disabled:opacity-40"
                  >
                    1 Core → Rare Crate
                  </button>
                  <button
                    type="button"
                    disabled={(economy.bossCores || 0) < 1}
                    onClick={() => handleRedeemBossCore('holo_shards')}
                    className="rounded-xl border border-amber-300/55 bg-amber-500/20 px-2.5 py-1 text-[11px] font-extrabold text-amber-100 transition hover:bg-amber-500/30 disabled:opacity-40"
                  >
                    1 Core → +150 Holo Shards
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {BOX_TIERS.map((tier) => {
                  const m = LOOT_BOX_META[tier];
                  const owned = economy.lootBoxes[tier] || 0;
                  const shardKey = getShardKeyForTier(tier);
                  const haveShards = economy.keyShards[shardKey] || 0;
                  const needShards = SHARD_FORGE_COSTS[tier];
                  const pct = Math.min(100, Math.round((haveShards / needShards) * 100));
                  const canForge = haveShards >= needShards;
                  const pack = SHARD_PACK_OFFERS[tier];
                  const active = selectedTier === tier;
                  return (
                    <div
                      key={tier}
                      onClick={() => setSelectedTier(tier)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedTier(tier);
                      }}
                      className={`flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border-2 bg-gradient-to-r ${m.cardGradient} px-3.5 py-2.5 transition ${
                        active
                          ? 'border-white/75 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                          : 'border-white/12 hover:border-cyan-300/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-display text-sm font-extrabold text-white">{m.label}</div>
                          <span className={`mt-0.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${m.badgeClass}`}>
                            ×{owned} Ready
                          </span>
                        </div>
                        {canForge ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleForgeCrate(tier);
                            }}
                            className="btn-arcade btn-arcade-mint shrink-0 rounded-xl px-3 py-1.5 text-xs"
                          >
                            <Hammer className="h-3.5 w-3.5" />
                            <span>Forge!</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuyShardPack(tier);
                            }}
                            className="btn-arcade btn-arcade-cyan shrink-0 rounded-xl px-2.5 py-1.5 text-[11px]"
                            title={`Convert ${pack.tokenCost} Tokens into +${pack.shards} ${pack.label}`}
                          >
                            <Coins className="h-3 w-3" />
                            <span>+{pack.shards} · {pack.tokenCost}T</span>
                          </button>
                        )}
                      </div>
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold">
                          <span className="text-indigo-200/80">{pack.label}</span>
                          <span className="tabular-nums text-white">
                            {haveShards} / {needShards}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                          <div
                            className={`h-full rounded-full transition-all ${canForge ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-amber-300'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: VISUAL-ONLY ARMORY SHOP (LIVE HOVERING ANIMATED GEAR PREVIEWS!) */}
        {tab === 'armory' && hydrated && economy && (
          <motion.div
            key="tab-armory"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="mx-auto max-w-6xl space-y-4 p-3 sm:p-5"
          >
            {/* Armory Salvage Forge (Melt duplicate gear or excess Tokens into targeted Key Shards) */}
            <div className="rounded-2xl border border-fuchsia-400/30 bg-gradient-to-r from-[#17123d] via-[#130f33] to-cyan-950/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                  <Recycle className="h-4 w-4 text-fuchsia-300" />
                  <span>Armory Salvage Forge</span>
                  <span className="rounded-full border border-cyan-300/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] tabular-nums text-cyan-200">
                    Std {economy.keyShards.standard} · Rare {economy.keyShards.rare} · Holo {economy.keyShards.holo}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleBuyShardPack('rare')}
                    className="rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-extrabold text-cyan-200 transition hover:bg-cyan-500/25"
                  >
                    +65 Rare Shards · 65T
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuyShardPack('holo_gold')}
                    className="rounded-xl border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 transition hover:bg-amber-500/25"
                  >
                    +100 Holo Shards · 110T
                  </button>
                </div>
              </div>
              {duplicateGearList.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
                  <span className="text-[10.5px] font-bold text-fuchsia-200/85">Duplicate Spares:</span>
                  {duplicateGearList.map(({ item, spares }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSalvageDuplicate(item.id, item.name)}
                      className="inline-flex items-center gap-1 rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/18 px-2.5 py-1 text-[10.5px] font-extrabold text-fuchsia-100 transition hover:bg-fuchsia-500/30"
                    >
                      <Recycle className="h-3 w-3 text-fuchsia-300" />
                      <span>
                        {item.name} (×{spares}) → Salvage
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Compact Slot Filter Pills + Wardrobe Shortcut */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSlotFilter('featured')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    slotFilter === 'featured'
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-white/12 bg-[#141036] text-indigo-200 hover:text-white'
                  }`}
                >
                  Featured &amp; Boss
                </button>
                {GEAR_SLOTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlotFilter(s.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      slotFilter === s.id
                        ? 'bg-cyan-400 text-slate-950'
                        : 'border border-white/12 bg-[#141036] text-indigo-200 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setWardrobeSpriteId(wallet?.equippedSpriteId ?? FEATURED_HERO_ROSTER[0].id);
                  setWardrobeOpen(true);
                }}
                className="btn-arcade btn-arcade-cyan rounded-xl px-3.5 py-1.5 text-xs"
              >
                <Shirt className="h-3.5 w-3.5" />
                <span>Wardrobe</span>
              </button>
            </div>

            {/* Visual Gear Showcase Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {armoryItems.map((item) => {
                const owned = Boolean(economy.ownedGear[item.id]);
                const rMeta = GEAR_RARITY_META[item.rarity];
                return (
                  <div
                    key={item.id}
                    className={`group flex flex-col justify-between overflow-hidden rounded-2xl border-2 ${rMeta.borderClass} bg-gradient-to-b from-[#171340] to-[#0f0c28] p-3 transition hover:-translate-y-0.5`}
                    style={{ boxShadow: `0 0 24px ${rMeta.glow.replace('0.85', '0.22').replace('0.65', '0.18').replace('0.55', '0.16')}` }}
                  >
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-1">
                      <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold uppercase ${rMeta.badgeClass}`}>
                        {rMeta.label}
                      </span>
                      {item.bossDrop ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-400/60 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-100">
                          <Crown className="h-2.5 w-2.5 text-amber-300" /> BOSS
                        </span>
                      ) : (
                        <span className="text-[9.5px] font-bold uppercase text-indigo-300/75">{item.slot}</span>
                      )}
                    </div>

                    {/* Live Animated Hovering Gear Preview */}
                    <div className="my-1 flex items-center justify-center">
                      <GearPreviewCanvas gear={item} size={118} />
                    </div>

                    <div>
                      <div className="truncate text-center font-display text-sm font-extrabold text-white">
                        {item.name}
                      </div>

                      {/* Compact Stat Icons */}
                      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1 text-[10px] font-extrabold">
                        {item.perks.warmth > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-orange-500/18 px-1.5 py-0.5 text-orange-200">
                            <Flame className="h-2.5 w-2.5" />+{item.perks.warmth}
                          </span>
                        )}
                        {item.perks.defense > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-cyan-500/18 px-1.5 py-0.5 text-cyan-200">
                            <Shield className="h-2.5 w-2.5" />+{item.perks.defense}
                          </span>
                        )}
                        {item.perks.speedPct > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/18 px-1.5 py-0.5 text-emerald-200">
                            <Zap className="h-2.5 w-2.5" />+{item.perks.speedPct}%
                          </span>
                        )}
                        {item.perks.miningPct > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/18 px-1.5 py-0.5 text-amber-200">
                            <Pickaxe className="h-2.5 w-2.5" />+{item.perks.miningPct}%
                          </span>
                        )}
                      </div>

                      {/* Single Action Button */}
                      <div className="mt-2.5">
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              setWardrobeSpriteId(wallet?.equippedSpriteId ?? FEATURED_HERO_ROSTER[0].id);
                              setWardrobeOpen(true);
                            }}
                            className="btn-arcade btn-arcade-mint w-full justify-center rounded-xl py-1.5 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Owned</span>
                          </button>
                        ) : item.bossDrop ? (
                          <a
                            href="/play"
                            className="btn-arcade btn-arcade-pink w-full justify-center rounded-xl py-1.5 text-xs"
                          >
                            <Crown className="h-3 w-3" />
                            <span>Hunt Boss</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBuyGear(item.id, item.name)}
                            className="btn-arcade btn-arcade-gold w-full justify-center rounded-xl py-1.5 text-xs"
                          >
                            <Coins className="h-3 w-3" />
                            <span>{item.shopCost}T</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact Survival Supply Dock */}
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
              {SUPPLY_IDS.map((id) => {
                const s = SUPPLY_META[id];
                const qty = economy.supplies[id] || 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleBuySupply(id)}
                    className="flex items-center justify-between rounded-2xl border border-white/12 bg-[#130f33] px-3 py-2.5 text-xs font-extrabold transition hover:border-emerald-400/55"
                  >
                    <span>
                      {s.icon} {s.label} <span className="text-emerald-300">×{qty}</span>
                    </span>
                    <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 text-[11px] text-amber-200">
                      +{s.bundleQty} · {s.shopCost}T
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* TAB 3: LIVE HD-2D 3D HERO STAGE + CURATED 30-HERO ROSTER GALLERY */}
        {tab === 'heroes' && hydrated && economy && wallet && (
          <motion.div
            key="tab-heroes"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="mx-auto max-w-6xl space-y-4 p-3 sm:p-5"
          >
            {!navigatingAway && (
              <Suspense fallback={<Stage3DSkeleton label="Loading HD-2D 3D Hero Stage..." />}>
                <HeroPedestalShowcase3D
                  sprite={activeHero}
                  loadout={activeHeroLoadout}
                  onDeckOut={() => {
                    setWardrobeSpriteId(activeHero.id);
                    setWardrobeOpen(true);
                  }}
                />
              </Suspense>
            )}

            {/* Active Hero Flex Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-400/25 bg-[#120e32]/90 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-100">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>
                  Featured Hero: <strong className="text-white">{activeHero.name}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWardrobeSpriteId(activeHero.id);
                    setWardrobeOpen(true);
                  }}
                  className="btn-arcade btn-arcade-indigo rounded-xl px-3.5 py-1.5 text-xs"
                >
                  <Shirt className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Deck Out</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('ui_click');
                    setShareSpriteId(activeHero.id);
                    setShareOpen(true);
                  }}
                  className="btn-arcade btn-arcade-cyan rounded-xl px-3.5 py-1.5 text-xs"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share Flex</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {FEATURED_HERO_ROSTER.map((hero) => {
                const isUnlocked = Boolean(wallet.unlocked[hero.id]);
                const isActive = wallet.equippedSpriteId === hero.id;
                const loadout = getSpriteLoadout(hero.id, economy);
                const rCfg = RARITY_CONFIG[hero.rarity];
                const unlockCost =
                  hero.rarity === 'mythic' ? 120 : hero.rarity === 'legendary' ? 90 : hero.rarity === 'epic' ? 65 : 40;

                return (
                  <div
                    key={hero.id}
                    className={`flex flex-col justify-between rounded-2xl border-2 bg-gradient-to-b from-[#171340] to-[#0f0c28] p-2.5 transition ${
                      isActive
                        ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.28)]'
                        : isUnlocked
                          ? 'border-white/18 hover:border-cyan-300/55'
                          : 'border-white/8 hover:border-amber-300/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${rCfg.badgeClass}`}>
                        {rCfg.label}
                      </span>
                      {isActive ? (
                        <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                          ACTIVE
                        </span>
                      ) : !isUnlocked ? (
                        <Lock className="h-3 w-3 text-slate-400" />
                      ) : null}
                    </div>

                    <HeroLiveCardCanvas sprite={hero} loadout={loadout} locked={!isUnlocked} />

                    <div className="mt-1 text-center">
                      <div className="truncate font-display text-xs font-extrabold text-white">{hero.name}</div>
                      <div className="mt-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setWardrobeSpriteId(hero.id);
                            setWardrobeOpen(true);
                          }}
                          className="btn-arcade btn-arcade-cyan flex-1 justify-center rounded-xl py-1.5 text-[10.5px]"
                        >
                          <Shirt className="h-3 w-3" />
                          <span>Deck Out</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetActiveOrUnlock(hero, isUnlocked)}
                          disabled={isActive}
                          className={`btn-arcade rounded-xl px-2 py-1.5 text-[10.5px] disabled:opacity-50 ${
                            isUnlocked ? 'btn-arcade-mint' : 'btn-arcade-gold'
                          }`}
                        >
                          {isActive ? <Check className="h-3 w-3" /> : isUnlocked ? 'Use' : `${unlockCost}T`}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      <SpriteWardrobeModal
        open={wardrobeOpen}
        onClose={() => setWardrobeOpen(false)}
        initialSpriteId={wardrobeSpriteId}
        onOpenLootBoxes={() => {
          setWardrobeOpen(false);
          setTab('vault');
        }}
      />

      <DailyDropModal
        open={dailyDropOpen}
        onClose={() => setDailyDropOpen(false)}
        onOpenVault={() => setTab('vault')}
      />

      <HeroShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        spriteId={shareSpriteId ?? activeHero.id}
      />

      {/* Optional Cloudflare D1 Cloud Save Sync Modal */}
      <AnimatePresence>
        {cloudOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/85 p-3 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Cloud Save Sync"
          >
            <motion.div
              initial={{ scale: 0.94, y: 14, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 10, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="relative w-full max-w-lg rounded-3xl border border-emerald-400/35 bg-[#0e0b26] p-4 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setCloudOpen(false)}
                aria-label="Close Cloud Save"
                className="absolute right-4 top-4 rounded-xl border border-white/15 bg-white/8 p-1.5 text-slate-200 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
              <CloudSyncPanel />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
