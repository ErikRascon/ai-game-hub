import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Flame,
  Gift,
  Pickaxe,
  Shield,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  ARCADE_SPRITES,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
} from '../lib/sprites';
import {
  GEAR_CATALOG,
  GEAR_RARITY_META,
  GEAR_SLOTS,
  computeSpriteGearStats,
  drawArticulatedSpriteWithGear,
  getGearById,
  type GearRarity,
  type GearSlot,
} from '../lib/spriteGear';
import {
  ECONOMY_EVENT,
  equipGearOnSprite,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  randomizeSpriteLoadout,
  readEconomy,
  type ArcadeEconomyState,
  type AwardDef,
} from '../lib/arcadeEconomy';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  initialSpriteId?: string | null;
  onOpenLootBoxes?: () => void;
}

export default function SpriteWardrobeModal({
  open,
  onClose,
  initialSpriteId,
  onOpenLootBoxes,
}: Props) {
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [activeSpriteId, setActiveSpriteId] = useState<string>('');
  const [slotFilter, setSlotFilter] = useState<GearSlot | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<GearRarity | 'all'>('all');
  const [awardBanner, setAwardBanner] = useState<AwardDef | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const sync = () => {
      const e = readEconomy();
      const w = readWallet();
      setEconomy(e);
      setWallet(w);
    };
    sync();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
    };
  }, [open]);

  const selectableSprites = useMemo<ArcadeSprite[]>(() => {
    const owned = wallet
      ? Object.keys(wallet.unlocked)
          .map((id) => getSpriteById(id))
          .filter((s): s is ArcadeSprite => Boolean(s))
      : [];
    const extras: ArcadeSprite[] = [];
    if (initialSpriteId) {
      const init = getSpriteById(initialSpriteId);
      if (init && !owned.some((s) => s.id === init.id)) extras.push(init);
    }
    const merged = [...extras, ...owned];
    return merged.length > 0 ? merged.slice(0, 30) : [ARCADE_SPRITES[0]];
  }, [wallet, initialSpriteId]);

  useEffect(() => {
    if (!open) return;
    if (initialSpriteId && getSpriteById(initialSpriteId)) {
      setActiveSpriteId(initialSpriteId);
    } else if (wallet?.equippedSpriteId && getSpriteById(wallet.equippedSpriteId)) {
      setActiveSpriteId(wallet.equippedSpriteId);
    } else if (selectableSprites[0]) {
      setActiveSpriteId(selectableSprites[0].id);
    }
  }, [open, initialSpriteId, wallet?.equippedSpriteId, selectableSprites]);

  const activeSprite = useMemo(
    () => getSpriteById(activeSpriteId) ?? selectableSprites[0] ?? ARCADE_SPRITES[0],
    [activeSpriteId, selectableSprites]
  );

  const loadout = useMemo(
    () => (economy ? getSpriteLoadout(activeSprite.id, economy) : {}),
    [economy, activeSprite.id]
  );

  const stats = useMemo(() => computeSpriteGearStats(loadout), [loadout]);

  // Live 60fps Animated Sprite + 5-Slot Gear Canvas Preview!
  useEffect(() => {
    if (!open) return;
    const img = new Image();
    img.src = getSpriteSvgDataUri(activeSprite);
    spriteImgRef.current = img;

    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    let last = performance.now();

    function draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = 220;
      const h = 210;
      if (canvas!.width !== w * dpr || canvas!.height !== h * dpr) {
        canvas!.width = w * dpr;
        canvas!.height = h * dpr;
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, w, h);

      // Spotlight backdrop
      const grad = ctx!.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, 95);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      grad.addColorStop(0.6, 'rgba(168, 85, 247, 0.14)');
      grad.addColorStop(1, 'rgba(15, 12, 41, 0)');
      ctx!.fillStyle = grad;
      ctx!.fillRect(0, 0, w, h);

      // Floor pedestal
      ctx!.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx!.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx!.lineWidth = 1.6;
      ctx!.beginPath();
      ctx!.ellipse(w / 2, h * 0.82, 58, 16, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();

      const hop = Math.abs(Math.sin(t * 3.4)) * 7;
      const facing: 1 | -1 = Math.sin(t * 0.7) >= -0.35 ? 1 : -1;

      drawArticulatedSpriteWithGear(ctx!, activeSprite, spriteImgRef.current ?? undefined, {
        x: w / 2,
        y: h * 0.8 - hop,
        size: 112,
        facing,
        elapsed: t,
        phase: t * 3,
        walkPhase: t * 8,
        moving: true,
        hopHeight: hop,
        blinkClosed: t % 3.6 > 3.45,
        loadout,
      });

      raf = window.requestAnimationFrame(draw);
    }

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [open, activeSprite, loadout]);

  const filteredGear = useMemo(() => {
    const owned = economy?.ownedGear ?? {};
    return GEAR_CATALOG.filter((g) => {
      if (slotFilter !== 'all' && g.slot !== slotFilter) return false;
      if (rarityFilter !== 'all' && g.rarity !== rarityFilter) return false;
      return true;
    }).sort((a, b) => {
      const ownA = owned[a.id] ? 1 : 0;
      const ownB = owned[b.id] ? 1 : 0;
      if (ownA !== ownB) return ownB - ownA;
      const order: Record<GearRarity, number> = { holo_gold: 4, epic: 3, rare: 2, common: 1 };
      return order[b.rarity] - order[a.rarity];
    });
  }, [economy, slotFilter, rarityFilter]);

  if (!open || !economy) return null;

  const totalBoxes = getTotalUnopenedBoxes(economy);
  const ownedCount = Object.keys(economy.ownedGear).filter((k) => economy.ownedGear[k] > 0).length;

  function handleEquipToggle(slot: GearSlot, gearId: string) {
    const isEquipped = loadout[slot] === gearId;
    const res = equipGearOnSprite(activeSprite.id, slot, isEquipped ? null : gearId);
    setEconomy(res.economy);
    if (res.unlockedAwards.length > 0) setAwardBanner(res.unlockedAwards[0]);
  }

  function handleRandomize() {
    const res = randomizeSpriteLoadout(activeSprite.id);
    setEconomy(res.economy);
    if (res.unlockedAwards.length > 0) setAwardBanner(res.unlockedAwards[0]);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070516]/85 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Sprite Gear Wardrobe"
    >
      <div className="cabinet-frame flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-300/20 bg-[#191642] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold text-white">
              Sprite Wardrobe
            </h2>
            <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
              {ownedCount} / {GEAR_CATALOG.length} Gear Unlocked
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenLootBoxes && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLootBoxes();
                }}
                className="btn-arcade btn-arcade-gold rounded-xl px-3 py-1.5 text-xs"
              >
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Loot Boxes ({totalBoxes})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Wardrobe"
              className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-indigo-100 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Award Unlock Banner */}
        {awardBanner && (
          <div className="flex items-center justify-between gap-2 border-b border-amber-300/35 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-100">
            <span>
              {awardBanner.icon} Award Unlocked: <strong>{awardBanner.title}</strong> — {awardBanner.description}
            </span>
            <button
              type="button"
              onClick={() => setAwardBanner(null)}
              className="rounded px-1.5 py-0.5 text-amber-200 hover:bg-white/10"
            >
              ×
            </button>
          </div>
        )}

        {/* Main 2-Column Content */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-12">
          {/* LEFT: Live Animated Sprite Preview + 5 Slot Boxes + Perk Bars */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            {/* Sprite Selector */}
            <div className="flex items-center justify-between gap-2">
              <select
                value={activeSprite.id}
                onChange={(e) => setActiveSpriteId(e.target.value)}
                aria-label="Choose sprite to deck out"
                className="min-w-0 flex-1 rounded-xl border border-indigo-300/30 bg-[#100d2a] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-400"
              >
                {selectableSprites.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleRandomize}
                className="btn-arcade btn-arcade-indigo shrink-0 rounded-xl px-3 py-1.5 text-xs"
              >
                <Shuffle className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                <span>Randomize Fit</span>
              </button>
            </div>

            {/* 60fps Live Preview Stage */}
            <div className="relative flex flex-col items-center justify-center rounded-2xl border border-indigo-300/25 bg-[#100d2b] p-3">
              <canvas
                ref={previewCanvasRef}
                className="h-[210px] w-[220px]"
                aria-label={`Live preview of ${activeSprite.name} wearing equipped gear`}
              />
              <div className="mt-1 text-center">
                <div className="font-display text-sm font-extrabold text-white">{activeSprite.name}</div>
                <div className="text-[11px] font-semibold text-indigo-200/70">
                  {stats.equippedCount} / 5 Slots Equipped
                </div>
              </div>
            </div>

            {/* 5 Equippable Slot Boxes */}
            <div className="grid grid-cols-5 gap-1.5">
              {GEAR_SLOTS.map((slot) => {
                const eq = getGearById(loadout[slot.id]);
                const active = slotFilter === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSlotFilter(active ? 'all' : slot.id)}
                    className={`relative flex flex-col items-center justify-center rounded-xl border p-2 text-center transition ${
                      active
                        ? 'border-cyan-300 bg-cyan-500/20'
                        : eq
                          ? `${GEAR_RARITY_META[eq.rarity].borderClass} bg-[#181444]`
                          : 'border-indigo-300/20 bg-[#100d2a] hover:border-indigo-300/45'
                    }`}
                  >
                    <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-indigo-200/75">
                      {slot.short}
                    </span>
                    <span
                      className="mt-1 h-4 w-4 rounded-full border border-white/40"
                      style={{ backgroundColor: eq ? eq.primaryColor : 'rgba(255,255,255,0.08)' }}
                    />
                    <span className="mt-1 w-full truncate text-[9.5px] font-bold text-white">
                      {eq ? eq.name.split(' ')[0] : 'Empty'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Functional Survival & World Perk Totals */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-indigo-300/20 bg-[#110e2d] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-orange-300">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  Warmth
                </span>
                <span className="font-extrabold tabular-nums text-white">+{stats.warmth}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-rose-300">
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  Defense
                </span>
                <span className="font-extrabold tabular-nums text-white">+{stats.defense}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  Speed
                </span>
                <span className="font-extrabold tabular-nums text-white">+{stats.speedPct}%</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-cyan-300">
                  <Pickaxe className="h-3.5 w-3.5" aria-hidden="true" />
                  Mining
                </span>
                <span className="font-extrabold tabular-nums text-white">+{stats.miningPct}%</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Filterable Gear Inventory Grid */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            {/* Slot & Rarity Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setSlotFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    slotFilter === 'all' ? 'bg-cyan-400 text-slate-950' : 'bg-[#100d2a] text-indigo-200 hover:text-white'
                  }`}
                >
                  All Slots
                </button>
                {GEAR_SLOTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlotFilter(s.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      slotFilter === s.id ? 'bg-cyan-400 text-slate-950' : 'bg-[#100d2a] text-indigo-200 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as GearRarity | 'all')}
                aria-label="Filter by rarity"
                className="rounded-lg border border-indigo-300/25 bg-[#100d2a] px-2.5 py-1 text-[11px] font-bold text-white outline-none"
              >
                <option value="all">All Rarities</option>
                <option value="common">Common</option>
                <option value="rare">Rare</option>
                <option value="epic">Epic</option>
                <option value="holo_gold">Holo-Gold</option>
              </select>
            </div>

            {/* Gear Cards */}
            <div className="grid max-h-[430px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredGear.map((item) => {
                const owned = Boolean(economy.ownedGear[item.id]);
                const equipped = loadout[item.slot] === item.id;
                const rMeta = GEAR_RARITY_META[item.rarity];
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-3 transition ${
                      equipped
                        ? 'border-emerald-400/75 bg-emerald-500/12'
                        : owned
                          ? `${rMeta.borderClass} bg-[#141038]`
                          : 'border-white/8 bg-[#0e0b24]/75 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/30 shadow-inner"
                            style={{
                              background: `linear-gradient(135deg, ${item.primaryColor}, ${item.accentColor})`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="truncate font-display text-xs font-extrabold text-white">
                              {item.name}
                            </div>
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-indigo-300/75">
                              {item.slot}
                            </div>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold ${rMeta.badgeClass}`}>
                          {rMeta.label}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[11px] text-indigo-200/80">{item.description}</p>

                      {/* Stat Micro-Pills */}
                      <div className="mt-2 flex flex-wrap gap-1 text-[10px] font-bold">
                        {item.perks.warmth > 0 && (
                          <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-orange-200">+{item.perks.warmth} Warmth</span>
                        )}
                        {item.perks.defense > 0 && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-200">+{item.perks.defense} Def</span>
                        )}
                        {item.perks.speedPct > 0 && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-200">+{item.perks.speedPct}% Spd</span>
                        )}
                        {item.perks.miningPct > 0 && (
                          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-cyan-200">+{item.perks.miningPct}% Mine</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => handleEquipToggle(item.slot, item.id)}
                          className={`btn-arcade w-full justify-center rounded-xl px-3 py-1.5 text-xs ${
                            equipped ? 'btn-arcade-indigo' : 'btn-arcade-mint'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                              <span>Equipped (Unequip)</span>
                            </>
                          ) : (
                            <span>Equip</span>
                          )}
                        </button>
                      ) : (
                        <a
                          href="/prizes#gear-shop"
                          className="inline-flex w-full items-center justify-center rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/20"
                        >
                          {item.exclusiveSource ? `Unlock: ${item.exclusiveSource}` : `Find in Boxes / Shop (${item.shopCost}T)`}
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
