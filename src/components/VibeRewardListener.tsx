import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins } from 'lucide-react';
import { awardVibeTokens } from '../lib/vibeTokens';

interface RewardToast {
  id: number;
  amount: number;
  reason: string;
}

export default function VibeRewardListener() {
  const [toast, setToast] = useState<RewardToast | null>(null);
  const lastRewardAtRef = useRef<number>(0);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Strictly accept rewards only from same-origin first-party games
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type?: string; amount?: number; reason?: string }
        | null;
      if (!data || data.type !== 'VIBEARCADE_REWARD') return;

      const now = Date.now();
      if (now - lastRewardAtRef.current < 1200) return;
      lastRewardAtRef.current = now;

      const amount = Math.max(1, Math.min(50, Math.floor(Number(data.amount) || 0)));
      if (!amount) return;

      const reason = String(data.reason || 'Arcade Bonus').slice(0, 48);
      awardVibeTokens(amount);
      setToast({ id: now, amount, reason });
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-amber-400/40 bg-[#0c1220]/95 px-4 py-3 text-xs font-semibold text-amber-100 shadow-2xl shadow-black/60 backdrop-blur-md"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
        <Coins className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <div className="font-bold text-amber-200">+{toast.amount} Vibe Tokens</div>
        <div className="text-[11px] font-normal text-slate-400">{toast.reason}</div>
      </div>
      <a
        href="/prizes"
        className="ml-1 inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-amber-300"
      >
        <span>Spin</span>
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}
