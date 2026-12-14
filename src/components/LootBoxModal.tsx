import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Coins, ExternalLink, Gift, Hammer, X } from 'lucide-react';
import {
  ECONOMY_EVENT,
  LOOT_BOX_META,
  SHARD_FORGE_COSTS,
  forgeCrateFromShards,
  getShardKeyForTier,
  readEconomy,
  type ArcadeEconomyState,
  type LootBoxTier,
} from '../lib/arcadeEconomy';
import { playSfx } from '../lib/audioEngine';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';

const VaultCrate3D = lazy(() => import('./VaultCrate3D'));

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
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Pick starting tier ONLY when the modal opens — never mid-reveal when crate count drops to 0.
  useEffect(() => {
    if (!open) return;
    const e = readEconomy();
    setEconomy(e);
    setWallet(readWallet());
    if (initialTier) setSelectedTier(initialTier);
    else if (e.lootBoxes.holo_gold > 0) setSelectedTier('holo_gold');
    else if (e.lootBoxes.rare > 0) setSelectedTier('rare');
    else setSelectedTier('common');
  }, [open, initialTier]);

  useEffect(() => {
    if (!open) return;
    const sync = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && economy && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/88 p-2.5 backdrop-blur-md sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="3D Holographic Loot Vault"
        >
          <motion.div
            initial={{ scale: 0.93, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="cabinet-frame w-full max-w-3xl overflow-hidden rounded-3xl border border-cyan-300/35 shadow-[0_0_60px_rgba(34,211,238,0.2)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#141036] px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <Gift className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-base font-extrabold text-white">3D Loot Vault</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/45 bg-amber-400/15 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-amber-200">
                  <Coins className="h-3 w-3" aria-hidden="true" />
                  {wallet?.tokens.toLocaleString() ?? 0}T
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/vault"
                  onClick={() => playSfx('ui_tab')}
                  className="inline-flex items-center gap-1 rounded-xl border border-cyan-300/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-extrabold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <span>Armory</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('ui_click');
                    onClose();
                  }}
                  aria-label="Close Loot Vault"
                  className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-indigo-100 hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-[#0f0c29] p-2.5">
              {TIERS.map((tier) => {
                const m = LOOT_BOX_META[tier];
                const count = economy.lootBoxes[tier] || 0;
                const shardKey = getShardKeyForTier(tier);
                const have = economy.keyShards[shardKey] || 0;
                const need = SHARD_FORGE_COSTS[tier];
                const pct = Math.min(100, Math.round((have / need) * 100));
                const canForge = have >= need;
                const active = selectedTier === tier;
                return (
                  <div
                    key={tier}
                    onClick={() => {
                      playSfx('ui_tab');
                      setSelectedTier(tier);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedTier(tier);
                    }}
                    className={`flex cursor-pointer flex-col gap-1.5 rounded-2xl border px-3 py-2 text-left transition ${
                      active
                        ? 'border-white/60 bg-white/12 shadow-lg'
                        : 'border-white/10 bg-[#171340]/60 hover:border-cyan-300/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-display text-xs font-extrabold text-white">{m.label}</span>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${m.badgeClass}`}>
                        ×{count}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                        <div
                          className={`h-full rounded-full transition-all ${canForge ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {canForge ? (
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            const r = forgeCrateFromShards(tier);
                            setEconomy(r.economy);
                            if (r.ok) {
                              setSelectedTier(tier);
                              playSfx('ui_equip');
                            }
                          }}
                          className="inline-flex items-center gap-0.5 rounded-md bg-emerald-400 px-1.5 py-0.5 text-[9.5px] font-black text-slate-950 transition hover:bg-emerald-300"
                        >
                          <Hammer className="h-2.5 w-2.5" /> Forge
                        </button>
                      ) : (
                        <span className="text-[9.5px] font-bold tabular-nums text-indigo-200/80">
                          {have}/{need}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <Suspense
              fallback={
                <div className="flex h-[300px] w-full flex-col items-center justify-center gap-2 bg-[#0a0720] text-xs font-extrabold text-cyan-200">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-300" />
                  <span>LOADING 3D VAULT...</span>
                </div>
              }
            >
              <VaultCrate3D
                selectedTier={selectedTier}
                onSelectTier={setSelectedTier}
                compact
                onClose={onClose}
              />
            </Suspense>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
