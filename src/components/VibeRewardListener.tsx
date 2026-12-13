import { useEffect, useRef, useState } from 'react';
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
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-amber-400/60 bg-slate-950/95 px-4 py-3 text-xs font-extrabold text-amber-200 shadow-2xl shadow-amber-950/40 backdrop-blur"
    >
      <span className="text-base" aria-hidden="true">🪙</span>
      <div>
        <div>+{toast.amount} Vibe Tokens!</div>
        <div className="text-[11px] font-medium text-slate-400">{toast.reason}</div>
      </div>
      <a
        href="/prizes"
        className="ml-2 rounded-md bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-amber-300"
      >
        Spin →
      </a>
    </div>
  );
}
