import { useEffect, useState } from 'react';
import { Coins } from 'lucide-react';
import { getSpriteById } from '../lib/sprites';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import SpriteAvatar from './SpriteAvatar';

export default function HeaderVibePill() {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);

  useEffect(() => {
    setWallet(readWallet());
    const onUpdate = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener(WALLET_EVENT, onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, []);

  const sprite = getSpriteById(wallet?.equippedSpriteId);

  return (
    <a
      href="/prizes"
      title="Vibe Tokens & 3,600-Sprite Vault"
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-200 transition hover:border-amber-300/60 hover:bg-amber-400/15"
    >
      {sprite ? (
        <SpriteAvatar sprite={sprite} className="h-5 w-5 shrink-0" />
      ) : (
        <Coins className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
      )}
      <span>{wallet ? wallet.tokens.toLocaleString() : '60'}</span>
    </a>
  );
}
