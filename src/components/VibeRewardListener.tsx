import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins } from 'lucide-react';
import {
  WALLET_EVENT,
  awardVibeTokens,
  readWallet,
  spendVibeTokens,
} from '../lib/vibeTokens';

interface WalletToast {
  id: number;
  delta: number;
  reason: string;
}

export default function VibeRewardListener() {
  const [toast, setToast] = useState<WalletToast | null>(null);
  const lastRewardAtRef = useRef<number>(0);

  useEffect(() => {
    function broadcastWalletToIframes(tokens: number) {
      document.querySelectorAll('iframe').forEach((frame) => {
        try {
          frame.contentWindow?.postMessage(
            { type: 'VIBEARCADE_WALLET', tokens },
            window.location.origin
          );
        } catch {}
      });
    }

    function handleWalletUpdate() {
      broadcastWalletToIframes(readWallet().tokens);
    }

    function handleMessage(event: MessageEvent) {
      // Strictly accept messages only from same-origin first-party games
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | {
            type?: string;
            amount?: number;
            reason?: string;
            source?: string;
            requestId?: string | number;
          }
        | null;
      if (!data || typeof data.type !== 'string') return;

      // 1. Iframe asks for current live wallet balance
      if (data.type === 'VIBEARCADE_REQUEST_WALLET') {
        const tokens = readWallet().tokens;
        try {
          (event.source as Window | null)?.postMessage(
            { type: 'VIBEARCADE_WALLET', tokens },
            window.location.origin
          );
        } catch {}
        return;
      }

      // 2. Carnival Midway booth spends real tokens to start a play / buy quarters
      if (data.type === 'VIBEARCADE_SPEND') {
        const amount = Math.max(1, Math.min(100, Math.floor(Number(data.amount) || 0)));
        const res = spendVibeTokens(amount);
        try {
          (event.source as Window | null)?.postMessage(
            {
              type: 'VIBEARCADE_SPEND_RESULT',
              ok: res.ok,
              tokens: res.wallet.tokens,
              requestId: data.requestId,
            },
            window.location.origin
          );
        } catch {}
        if (res.ok) {
          const label = String(data.reason || data.source || 'Carnival Booth').slice(0, 48);
          setToast({ id: Date.now(), delta: -amount, reason: label });
        }
        return;
      }

      // 3. Game awards Vibe Tokens
      if (data.type === 'VIBEARCADE_REWARD') {
        const now = Date.now();
        if (now - lastRewardAtRef.current < 900) return;
        lastRewardAtRef.current = now;

        const amount = Math.max(1, Math.min(150, Math.floor(Number(data.amount) || 0)));
        if (!amount) return;

        const reason = String(data.reason || data.source || 'Arcade Bonus').slice(0, 48);
        const updated = awardVibeTokens(amount);
        broadcastWalletToIframes(updated.tokens);
        setToast({ id: now, delta: amount, reason });
      }
    }

    window.addEventListener('message', handleMessage);
    window.addEventListener(WALLET_EVENT, handleWalletUpdate);
    // Immediately sync any already-loaded or loading game iframes on mount
    const syncFrames = () => broadcastWalletToIframes(readWallet().tokens);
    syncFrames();
    const frames = Array.from(document.querySelectorAll('iframe'));
    frames.forEach((f) => f.addEventListener('load', syncFrames));
    const retryTimer = window.setTimeout(syncFrames, 650);
    return () => {
      window.clearTimeout(retryTimer);
      frames.forEach((f) => f.removeEventListener('load', syncFrames));
      window.removeEventListener('message', handleMessage);
      window.removeEventListener(WALLET_EVENT, handleWalletUpdate);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  const isSpend = toast.delta < 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-xs font-bold shadow-2xl shadow-black/70 backdrop-blur-xl ${
        isSpend
          ? 'border-pink-400/55 bg-[#1b1442]/95 text-pink-100'
          : 'border-amber-300/60 bg-[#191642]/95 text-amber-100'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          isSpend ? 'bg-pink-500/20 text-pink-300' : 'bg-amber-400/20 text-amber-300'
        }`}
      >
        <Coins className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <div className={isSpend ? 'font-extrabold text-pink-200' : 'font-extrabold text-amber-200'}>
          {isSpend ? `${toast.delta} Vibe Tokens` : `+${toast.delta} Vibe Tokens!`}
        </div>
        <div className="text-[11px] font-medium text-indigo-200/80">{toast.reason}</div>
      </div>
      {!isSpend && (
        <a
          href="/prizes"
          className="btn-arcade btn-arcade-gold ml-1 rounded-xl px-3 py-1.5 text-[11px]"
        >
          <span>Vend</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
