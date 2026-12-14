import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ECONOMY_EVENT,
  LOOT_BOX_META,
  SUPPLY_META,
  buyLootBox,
  equipGearOnSprite,
  openLootBox,
  readEconomy,
  type ArcadeEconomyState,
  type LootBoxDropResult,
  type LootBoxTier,
} from '../lib/arcadeEconomy';
import { GEAR_RARITY_META } from '../lib/spriteGear';
import { ARCADE_SPRITES, getSpriteById } from '../lib/sprites';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import SpriteAvatar from './SpriteAvatar';

interface Props {
  open: boolean;
  onClose: () => void;
  initialTier?: LootBoxTier;
}

const TIERS: readonly LootBoxTier[] = ['common', 'rare', 'holo_gold'];

export default function LootBoxModal({ open, onClose, initialTier }: Props) {
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [selectedTier, setSelectedTier] = useState<LootBoxTier>(initialTier ?? 'common');
  const [phase, setPhase] = useState<'ready' | 'shaking' | 'revealed'>('ready');
  const [drop, setDrop] = useState<LootBoxDropResult | null>(null);
  const [equippedNow, setEquippedNow] = useState(false);
  const [muted, setMuted] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!open) return;
    const sync = () => {
      const e = readEconomy();
      const w = readWallet();
      setEconomy(e);
      setWallet(w);
      if (!initialTier) {
        if (e.lootBoxes.holo_gold > 0) setSelectedTier('holo_gold');
        else if (e.lootBoxes.rare > 0) setSelectedTier('rare');
        else setSelectedTier('common');
      } else {
        setSelectedTier(initialTier);
      }
    };
    sync();
    setPhase('ready');
    setDrop(null);
    setEquippedNow(false);
    setStatusMsg('');
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
    };
  }, [open, initialTier]);

  function playTone(freq: number, dur = 0.14, type: OscillatorType = 'triangle', delay = 0) {
    if (muted || typeof window === 'undefined') return;
    try {
      let ctx = audioRef.current;
      if (!ctx) {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        ctx = new Ctor();
        audioRef.current = ctx;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, start + dur);
      g.gain.setValueAtTime(0.06, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    } catch {}
  }

  function handleUnbox() {
    if (!economy || phase === 'shaking') return;
    if ((economy.lootBoxes[selectedTier] || 0) <= 0) {
      setStatusMsg('Buy a crate below or earn one from Arcade & Bounties!');
      return;
    }
    setStatusMsg('');
    setPhase('shaking');
    setEquippedNow(false);
    playTone(330, 0.12, 'triangle', 0);
    playTone(440, 0.12, 'triangle', 0.16);
    playTone(554, 0.14, 'triangle', 0.34);
    playTone(659, 0.18, 'triangle', 0.54);

    window.setTimeout(() => {
      const res = openLootBox(selectedTier);
      setEconomy(res.economy);
      setWallet(readWallet());
      if (res.ok) {
        setDrop(res);
        setPhase('revealed');
        playTone(784, 0.18, 'sine', 0);
        playTone(1046, 0.28, 'triangle', 0.12);
      } else {
        setPhase('ready');
      }
    }, 900);
  }

  function handleQuickBuy(tier: LootBoxTier) {
    const res = buyLootBox(tier);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) {
      setSelectedTier(tier);
      setStatusMsg(`Purchased 1 ${LOOT_BOX_META[tier].label}!`);
      playTone(660, 0.12, 'sine');
    } else {
      setStatusMsg(`Need ${LOOT_BOX_META[tier].cost} Vibe Tokens (play Arcade games to earn free Tokens!).`);
    }
  }

  function handleEquipDroppedGear() {
    if (!drop?.gear) return;
    const w = readWallet();
    const targetSpriteId =
      w.equippedSpriteId || Object.keys(w.unlocked)[0] || ARCADE_SPRITES[0].id;
    const res = equipGearOnSprite(targetSpriteId, drop.gear.slot, drop.gear.id);
    setEconomy(res.economy);
    setEquippedNow(true);
    playTone(880, 0.16, 'triangle');
  }

  if (!open || !economy) return null;

  const meta = LOOT_BOX_META[selectedTier];
  const ownedOfTier = economy.lootBoxes[selectedTier] || 0;
  const activeSprite =
    getSpriteById(wallet?.equippedSpriteId) ??
    getSpriteById(Object.keys(wallet?.unlocked ?? {})[0]) ??
    ARCADE_SPRITES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070516]/85 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Gear Loot Box Unboxing"
    >
      <div className="cabinet-frame w-full max-w-2xl overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-indigo-300/20 bg-[#191642] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold text-white">Gear Loot Boxes</h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/45 bg-amber-400/15 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-amber-200">
              <Coins className="h-3 w-3" aria-hidden="true" />
              {wallet?.tokens.toLocaleString() ?? 0}T
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute fanfare' : 'Mute fanfare'}
              className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-indigo-100 hover:bg-white/15"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Loot Boxes"
              className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-indigo-100 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tier Selector Strip */}
        <div className="grid grid-cols-3 gap-2 border-b border-indigo-300/15 bg-[#120f31] p-3">
          {TIERS.map((tier) => {
            const m = LOOT_BOX_META[tier];
            const count = economy.lootBoxes[tier] || 0;
            const active = selectedTier === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  setSelectedTier(tier);
                  setPhase('ready');
                  setDrop(null);
                  setStatusMsg('');
                }}
                className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                  active
                    ? 'border-white/60 bg-white/12 shadow-lg'
                    : 'border-indigo-300/20 bg-[#171340]/60 hover:border-cyan-300/45'
                }`}
              >
                <span className="font-display text-xs font-extrabold text-white">{m.label}</span>
                <span className={`mt-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${m.badgeClass}`}>
                  Owned: {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Unboxing Stage */}
        <div className={`bg-gradient-to-b ${meta.cardGradient} p-5 text-center`}>
          {phase !== 'revealed' ? (
            <div className="flex flex-col items-center py-4">
              <div
                className={`relative flex h-32 w-32 items-center justify-center rounded-3xl border-2 border-white/40 bg-[#130f36]/90 shadow-2xl transition-transform ${
                  phase === 'shaking' ? 'animate-bounce scale-110' : 'hover:scale-105'
                }`}
                style={{ boxShadow: `0 0 42px ${meta.accent}66` }}
              >
                <Gift
                  className="h-16 w-16"
                  style={{ color: meta.accent }}
                  aria-hidden="true"
                />
                {phase === 'shaking' && (
                  <Sparkles className="absolute -right-2 -top-2 h-7 w-7 animate-spin text-amber-300" />
                )}
              </div>

              <h3 className="mt-4 font-display text-xl font-extrabold text-white">{meta.label}</h3>
              <p className="mt-1 max-w-md text-xs text-indigo-100/85">{meta.oddsText}</p>

              {statusMsg && (
                <p className="mt-2 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
                  {statusMsg}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {ownedOfTier > 0 ? (
                  <button
                    type="button"
                    onClick={handleUnbox}
                    disabled={phase === 'shaking'}
                    className="btn-arcade btn-arcade-gold rounded-2xl px-7 py-3 text-sm"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>{phase === 'shaking' ? 'Cracking Open...' : `Open ${meta.label} (${ownedOfTier})`}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleQuickBuy(selectedTier)}
                    className="btn-arcade btn-arcade-cyan rounded-2xl px-6 py-3 text-sm"
                  >
                    <Coins className="h-4 w-4" aria-hidden="true" />
                    <span>Buy 1 {meta.label} ({meta.cost}T)</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            drop && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-100">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unboxed Rewards!</span>
                </div>

                {/* Primary 5-Slot Gear Drop Card */}
                {drop.gear && (
                  <div
                    className={`mx-auto max-w-md rounded-2xl border-2 ${GEAR_RARITY_META[drop.gear.rarity].borderClass} bg-[#110d2e]/95 p-4 text-left shadow-2xl`}
                    style={{ boxShadow: `0 0 32px ${GEAR_RARITY_META[drop.gear.rarity].glow}` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-11 w-11 shrink-0 rounded-xl border-2 border-white/40"
                          style={{
                            background: `linear-gradient(135deg, ${drop.gear.primaryColor}, ${drop.gear.accentColor})`,
                          }}
                        />
                        <div>
                          <div className="font-display text-base font-extrabold text-white">
                            {drop.gear.name}
                          </div>
                          <div className="text-[11px] font-bold uppercase tracking-wide text-indigo-300">
                            {drop.gear.slot} Slot
                          </div>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${GEAR_RARITY_META[drop.gear.rarity].badgeClass}`}
                      >
                        {GEAR_RARITY_META[drop.gear.rarity].label}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-indigo-100/85">{drop.gear.description}</p>

                    {drop.isDuplicateGear ? (
                      <div className="mt-2.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200">
                        Already Owned → Converted to +{drop.dupeRefundTokens} Bonus Tokens!
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEquipDroppedGear}
                        disabled={equippedNow}
                        className="btn-arcade btn-arcade-mint mt-3 w-full justify-center rounded-xl py-2 text-xs"
                      >
                        {equippedNow ? (
                          <>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>Equipped on {activeSprite.name}!</span>
                          </>
                        ) : (
                          <span>Equip Now on {activeSprite.name}!</span>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* Bonus Supplies + Tokens + Surprise Sprite Row */}
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300/45 bg-amber-400/15 px-3 py-1.5 text-amber-200">
                    <Coins className="h-3.5 w-3.5" aria-hidden="true" />+{drop.bonusTokens} Tokens
                  </span>
                  {drop.supplies.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-emerald-100"
                    >
                      <span>{SUPPLY_META[s.id].icon}</span>
                      <span>
                        +{s.qty} {SUPPLY_META[s.id].label}
                      </span>
                    </span>
                  ))}
                  {drop.bonusSprite && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/50 bg-pink-500/20 px-3 py-1 text-pink-100">
                      <SpriteAvatar sprite={drop.bonusSprite} className="h-5 w-5" animate={false} />
                      <span>Bonus Sprite: {drop.bonusSprite.name}!</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {ownedOfTier > 0 ? (
                    <button
                      type="button"
                      onClick={handleUnbox}
                      className="btn-arcade btn-arcade-gold rounded-xl px-5 py-2 text-xs"
                    >
                      Open Another ({ownedOfTier} left)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPhase('ready')}
                      className="btn-arcade btn-arcade-indigo rounded-xl px-5 py-2 text-xs"
                    >
                      Back to Crates
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-arcade btn-arcade-mint rounded-xl px-5 py-2 text-xs"
                  >
                    Done
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
