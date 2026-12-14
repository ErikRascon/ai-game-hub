import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins } from 'lucide-react';
import {
  ARCADE_SPRITES,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
} from '../lib/sprites';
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

function serializeSprite(sp: ArcadeSprite) {
  return {
    id: sp.id,
    name: sp.name,
    personality: sp.personality,
    favoriteItem: sp.favoriteItem,
    color: sp.color,
    svgDataUri: getSpriteSvgDataUri(sp),
  };
}

function buildSpritesPayload() {
  const wallet = readWallet();
  const ownedIds = Object.keys(wallet.unlocked);
  const ownedSprites = ownedIds
    .map((id) => getSpriteById(id))
    .filter((s): s is ArcadeSprite => Boolean(s));

  const active =
    getSpriteById(wallet.equippedSpriteId) ??
    ownedSprites[0] ??
    ARCADE_SPRITES[0];

  const rosterPool =
    ownedSprites.length >= 4
      ? ownedSprites.slice(0, 8)
      : [...ownedSprites, ...ARCADE_SPRITES.filter((_, i) => i % 97 === 0).slice(0, 6)].slice(0, 8);

  return {
    type: 'VIBEARCADE_SPRITES',
    active: serializeSprite(active),
    roster: rosterPool.map(serializeSprite),
  };
}

export default function VibeRewardListener() {
  const [toast, setToast] = useState<WalletToast | null>(null);
  const lastRewardAtRef = useRef<number>(0);

  useEffect(() => {
    function broadcastStateToIframes(tokens: number) {
      const spritesPayload = buildSpritesPayload();
      document.querySelectorAll('iframe').forEach((frame) => {
        try {
          frame.contentWindow?.postMessage(
            { type: 'VIBEARCADE_WALLET', tokens },
            window.location.origin
          );
          frame.contentWindow?.postMessage(spritesPayload, window.location.origin);
        } catch {}
      });
    }

    function handleWalletUpdate() {
      broadcastStateToIframes(readWallet().tokens);
    }

    function handleMessage(event: MessageEvent) {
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

      if (data.type === 'VIBEARCADE_REQUEST_WALLET') {
        const tokens = readWallet().tokens;
        try {
          const target = event.source as Window | null;
          target?.postMessage({ type: 'VIBEARCADE_WALLET', tokens }, window.location.origin);
          target?.postMessage(buildSpritesPayload(), window.location.origin);
        } catch {}
        return;
      }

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
        if (res.ok && amount >= 3) {
          const label = String(data.reason || data.source || 'Carnival').slice(0, 42);
          setToast({ id: Date.now(), delta: -amount, reason: label });
        }
        return;
      }

      if (data.type === 'VIBEARCADE_REWARD') {
        const now = Date.now();
        if (now - lastRewardAtRef.current < 700) return;
        lastRewardAtRef.current = now;

        const amount = Math.max(1, Math.min(150, Math.floor(Number(data.amount) || 0)));
        if (!amount) return;

        const reason = String(data.reason || data.source || 'Arcade').slice(0, 42);
        const updated = awardVibeTokens(amount);
        broadcastStateToIframes(updated.tokens);
        setToast({ id: now, delta: amount, reason });
      }
    }

    window.addEventListener('message', handleMessage);
    window.addEventListener(WALLET_EVENT, handleWalletUpdate);
    const syncFrames = () => broadcastStateToIframes(readWallet().tokens);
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
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  const isSpend = toast.delta < 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 text-xs font-bold shadow-2xl shadow-black/70 backdrop-blur-xl ${
        isSpend
          ? 'border-pink-400/55 bg-[#1b1442]/95 text-pink-100'
          : 'border-amber-300/60 bg-[#191642]/95 text-amber-100'
      }`}
    >
      <Coins className={`h-4 w-4 shrink-0 ${isSpend ? 'text-pink-300' : 'text-amber-300'}`} aria-hidden="true" />
      <span className={isSpend ? 'font-extrabold text-pink-200' : 'font-extrabold text-amber-200'}>
        {isSpend ? `${toast.delta}T` : `+${toast.delta}T`}
      </span>
      <span className="text-[11px] font-medium text-indigo-200/80">{toast.reason}</span>
      {!isSpend && (
        <a href="/prizes" className="btn-arcade btn-arcade-gold ml-1 rounded-xl px-2.5 py-1 text-[11px]">
          <span>Vend</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
