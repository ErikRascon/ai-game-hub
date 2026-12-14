import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Gift, Shirt, Sparkles, Swords, X } from 'lucide-react';
import {
  claimOnboardingReward,
  getTotalUnopenedBoxes,
  grantOnboardingStarterCrate,
  type ArcadeEconomyState,
} from '../lib/arcadeEconomy';
import { playSfx } from '../lib/audioEngine';

const ONBOARDING_KEY = 'vibearcade_onboarding_v1';

interface OnboardingState {
  dismissed: boolean;
  completed: boolean;
  rewardClaimed: boolean;
}

function readOnboardingState(): OnboardingState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<OnboardingState>;
    return {
      dismissed: Boolean(p.dismissed),
      completed: Boolean(p.completed),
      rewardClaimed: Boolean(p.rewardClaimed),
    };
  } catch {
    return null;
  }
}

function saveOnboardingState(next: OnboardingState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(next));
  } catch {}
}

export function resetOnboardingGuide() {
  saveOnboardingState({
    dismissed: false,
    completed: false,
    rewardClaimed: readOnboardingState()?.rewardClaimed ?? false,
  });
}

interface Props {
  economy: ArcadeEconomyState | null;
  hydrated: boolean;
  hidden?: boolean;
  replayTick?: number;
  onOpenVault: () => void;
  onOpenWardrobe: () => void;
  onDeployOutpost: () => void;
  onStepChange?: (step: 0 | 1 | 2 | 3) => void;
}

export default function OnboardingBanner({
  economy,
  hydrated,
  hidden = false,
  replayTick = 0,
  onOpenVault,
  onOpenWardrobe,
  onDeployOutpost,
  onStepChange,
}: Props) {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);

  const metrics = useMemo(() => {
    if (!economy) return { boxesOpened: 0, equippedSlots: 0, maxNight: 0, totalBoxes: 0 };
    let equippedSlots = 0;
    for (const lo of Object.values(economy.loadouts || {})) {
      if (!lo) continue;
      equippedSlots += Object.values(lo).filter(Boolean).length;
    }
    return {
      boxesOpened: economy.stats.boxesOpened || 0,
      equippedSlots,
      maxNight: economy.stats.deadblockMaxNight || 0,
      totalBoxes: getTotalUnopenedBoxes(economy),
    };
  }, [economy]);

  // Initialize first-visit state & auto-grant free starter crate if somehow 0 crates
  useEffect(() => {
    if (!hydrated || !economy) return;
    let saved = readOnboardingState();
    const isAlreadyDone =
      metrics.boxesOpened >= 1 && metrics.equippedSlots >= 1 && metrics.maxNight >= 1;

    if (!saved) {
      if (isAlreadyDone) {
        // Silent auto-complete for returning veterans
        saved = { dismissed: true, completed: true, rewardClaimed: true };
        saveOnboardingState(saved);
      } else {
        saved = { dismissed: false, completed: false, rewardClaimed: false };
        saveOnboardingState(saved);
        if (metrics.totalBoxes === 0 && metrics.boxesOpened === 0) {
          grantOnboardingStarterCrate();
        }
      }
    }
    setState(saved);
  }, [hydrated, economy !== null, replayTick]);

  // Determine current active step (1, 2, 3, or 0 if done/dismissed)
  const activeStep: 0 | 1 | 2 | 3 = useMemo(() => {
    if (!state || state.dismissed) return 0;
    if (metrics.boxesOpened === 0) return 1;
    if (metrics.equippedSlots === 0) return 2;
    if (metrics.maxNight < 1) return 3;
    return 0;
  }, [state, metrics]);

  // Trigger +100T completion bonus the first time all 3 steps finish!
  useEffect(() => {
    if (!state || state.dismissed) return;
    const allDone = metrics.boxesOpened >= 1 && metrics.equippedSlots >= 1 && metrics.maxNight >= 1;
    if (allDone && !state.completed) {
      if (!state.rewardClaimed) {
        claimOnboardingReward();
        playSfx('daily_claim');
      }
      const next: OnboardingState = { dismissed: false, completed: true, rewardClaimed: true };
      saveOnboardingState(next);
      setState(next);
      setJustCompleted(true);
    }
  }, [state, metrics]);

  useEffect(() => {
    onStepChange?.(hidden ? 0 : activeStep);
  }, [activeStep, hidden, onStepChange]);

  function handleDismiss() {
    playSfx('ui_click');
    const next: OnboardingState = {
      dismissed: true,
      completed: state?.completed ?? false,
      rewardClaimed: state?.rewardClaimed ?? false,
    };
    saveOnboardingState(next);
    setState(next);
    setJustCompleted(false);
  }

  const visible = !hidden && Boolean(state && !state.dismissed && (activeStep > 0 || justCompleted));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.12 } }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          role="region"
          aria-label="Quick Start Guide"
          className="absolute left-3 top-[112px] z-20 w-[308px] max-w-[calc(100%-1.5rem)] rounded-2xl border border-cyan-300/45 bg-[#0e0b29]/90 p-2.5 shadow-[0_0_28px_rgba(34,211,238,0.18)] backdrop-blur-xl md:top-[66px]"
        >
          {justCompleted ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                  <Award className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <div className="text-[11px] font-extrabold text-amber-200">
                    Commander Ready · +100T!
                  </div>
                  <div className="text-[10px] text-indigo-200/80">
                    Onboarding bonus credited to your Vault.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                className="btn-arcade btn-arcade-mint shrink-0 rounded-xl px-2.5 py-1 text-[10.5px]"
              >
                Nice!
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
                    Quick Start · Step {activeStep}/3
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 w-4 rounded-full transition ${
                          n < activeStep
                            ? 'bg-emerald-400'
                            : n === activeStep
                              ? 'bg-cyan-300'
                              : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="rounded-lg px-1.5 py-0.5 text-[10px] font-bold text-slate-400 transition hover:bg-white/10 hover:text-white"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    aria-label="Dismiss Quick Start"
                    className="rounded-lg p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="min-w-0 text-xs font-extrabold leading-snug text-white">
                  {activeStep === 1 && 'Crack open your Starter Vault Crate'}
                  {activeStep === 2 && 'Equip your new gear in the Wardrobe'}
                  {activeStep === 3 && 'Deploy to Deadblock & survive Night 1 (+100T)'}
                </div>

                {activeStep === 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ui_click');
                      onOpenVault();
                    }}
                    className="btn-arcade btn-arcade-gold shrink-0 rounded-xl px-2.5 py-1.5 text-[10.5px]"
                  >
                    <Gift className="h-3 w-3" />
                    <span>Open Vault</span>
                  </button>
                )}
                {activeStep === 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ui_click');
                      onOpenWardrobe();
                    }}
                    className="btn-arcade btn-arcade-cyan shrink-0 rounded-xl px-2.5 py-1.5 text-[10.5px]"
                  >
                    <Shirt className="h-3 w-3" />
                    <span>Equip Gear</span>
                  </button>
                )}
                {activeStep === 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('portal');
                      onDeployOutpost();
                    }}
                    className="btn-arcade btn-arcade-mint shrink-0 rounded-xl px-2.5 py-1.5 text-[10.5px]"
                  >
                    <Swords className="h-3 w-3" />
                    <span>Deploy</span>
                  </button>
                )}
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
