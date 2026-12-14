import { useEffect, useMemo, useState } from 'react';
import { Check, Coins, Gift, Shirt, ShoppingBag, Sparkles } from 'lucide-react';
import {
  ECONOMY_EVENT,
  LOOT_BOX_META,
  SUPPLY_META,
  buyFeaturedGear,
  buyLootBox,
  buySupplyBundle,
  getFeaturedShopGear,
  getTotalUnopenedBoxes,
  readEconomy,
  type ArcadeEconomyState,
  type LootBoxTier,
  type SupplyItemId,
} from '../lib/arcadeEconomy';
import { GEAR_RARITY_META } from '../lib/spriteGear';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import LootBoxModal from './LootBoxModal';
import SpriteWardrobeModal from './SpriteWardrobeModal';

const BOX_TIERS: readonly LootBoxTier[] = ['common', 'rare', 'holo_gold'];
const SUPPLY_IDS: readonly SupplyItemId[] = [
  'campfire_kit',
  'snack_ration',
  'water_canteen',
  'medkit',
  'pickaxe',
  'umbrella',
];

export default function GearShopPanel() {
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [tab, setTab] = useState<'boxes' | 'gear' | 'supplies'>('boxes');
  const [notice, setNotice] = useState('');
  const [lootOpen, setLootOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  const featuredGear = useMemo(() => getFeaturedShopGear(), []);

  useEffect(() => {
    const sync = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    sync();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!economy || !wallet) return null;

  const totalBoxes = getTotalUnopenedBoxes(economy);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  }

  function handleBuyBox(tier: LootBoxTier) {
    const res = buyLootBox(tier);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) {
      flash(`Bought 1 ${LOOT_BOX_META[tier].label}! Click Open Boxes to unbox!`);
    } else {
      flash(`Need ${LOOT_BOX_META[tier].cost} Tokens — play CRT Overload or Turf Blitz!`);
    }
  }

  function handleBuyGear(gearId: string, name: string) {
    const res = buyFeaturedGear(gearId);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) flash(`Unlocked ${name}! Equip it in Wardrobe!`);
    else flash(res.reason || 'Could not purchase gear.');
  }

  function handleBuySupply(id: SupplyItemId) {
    const res = buySupplyBundle(id);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) flash(`Added +${SUPPLY_META[id].bundleQty} ${SUPPLY_META[id].label} to your Supply Stash!`);
    else flash(`Need ${SUPPLY_META[id].shopCost} Tokens for ${SUPPLY_META[id].label}.`);
  }

  return (
    <section id="gear-shop" aria-label="Gear and Supply Shop" className="cabinet-frame mt-6 rounded-3xl p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
            Gear, Crates &amp; Survival Shop
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/45 bg-amber-400/15 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-amber-200">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            {wallet.tokens.toLocaleString()}T
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setWardrobeOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl px-3.5 py-1.5 text-xs">
            <Shirt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Wardrobe</span>
          </button>
          <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-gold rounded-xl px-3.5 py-1.5 text-xs">
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Boxes ({totalBoxes})</span>
          </button>
        </div>
      </div>

      {/* Shop Category Tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {[
          { id: 'boxes', label: 'Gear Loot Boxes' },
          { id: 'gear', label: 'Featured 5-Slot Gear' },
          { id: 'supplies', label: 'Campfires & Supplies' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'boxes' | 'gear' | 'supplies')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
              tab === t.id
                ? 'bg-cyan-400 text-slate-950'
                : 'border border-indigo-300/20 bg-[#100d2a] text-indigo-200 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-cyan-300/45 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-100">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {tab === 'boxes' && (
        <div className="grid gap-3 md:grid-cols-3">
          {BOX_TIERS.map((tier) => {
            const m = LOOT_BOX_META[tier];
            const owned = economy.lootBoxes[tier] || 0;
            return (
              <div
                key={tier}
                className={`flex flex-col justify-between rounded-2xl border border-indigo-300/25 bg-gradient-to-b ${m.cardGradient} p-4`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-extrabold text-white">{m.label}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${m.badgeClass}`}>
                      Owned: {owned}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-indigo-100/80">{m.oddsText}</p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBuyBox(tier)}
                    className="btn-arcade btn-arcade-cyan flex-1 justify-center rounded-xl py-2 text-xs"
                  >
                    <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Buy ({m.cost}T)</span>
                  </button>
                  {owned > 0 && (
                    <button
                      type="button"
                      onClick={() => setLootOpen(true)}
                      className="btn-arcade btn-arcade-gold rounded-xl px-3.5 py-2 text-xs"
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'gear' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featuredGear.map((item) => {
            const owned = Boolean(economy.ownedGear[item.id]);
            const rMeta = GEAR_RARITY_META[item.rarity];
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border ${rMeta.borderClass} bg-[#120f31] p-3.5`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-8 w-8 shrink-0 rounded-lg border border-white/30"
                        style={{ background: `linear-gradient(135deg, ${item.primaryColor}, ${item.accentColor})` }}
                      />
                      <div>
                        <div className="font-display text-sm font-extrabold text-white">{item.name}</div>
                        <div className="text-[10px] font-bold uppercase text-indigo-300/75">{item.slot} Slot</div>
                      </div>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold ${rMeta.badgeClass}`}>
                      {rMeta.label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-indigo-200/80">{item.description}</p>
                </div>

                <div className="mt-3 pt-2">
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => setWardrobeOpen(true)}
                      className="btn-arcade btn-arcade-mint w-full justify-center rounded-xl py-1.5 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Owned · Equip in Wardrobe</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuyGear(item.id, item.name)}
                      className="btn-arcade btn-arcade-gold w-full justify-center rounded-xl py-1.5 text-xs"
                    >
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Buy ({item.shopCost}T)</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'supplies' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPLY_IDS.map((id) => {
            const meta = SUPPLY_META[id];
            const qty = economy.supplies[id] || 0;
            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-2xl border border-indigo-300/20 bg-[#120f31] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-extrabold text-white">
                      {meta.icon} {meta.label}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-300">
                      In Stash: {qty}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-indigo-200/80">{meta.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleBuySupply(id)}
                  className="btn-arcade btn-arcade-mint mt-3 w-full justify-center rounded-xl py-1.5 text-xs"
                >
                  <span>
                    Buy +{meta.bundleQty} Pack ({meta.shopCost}T)
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <LootBoxModal open={lootOpen} onClose={() => setLootOpen(false)} />
      <SpriteWardrobeModal
        open={wardrobeOpen}
        onClose={() => setWardrobeOpen(false)}
        onOpenLootBoxes={() => setLootOpen(true)}
      />
    </section>
  );
}
