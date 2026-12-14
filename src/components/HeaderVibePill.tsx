import { useEffect, useState } from 'react';
import { Coins, Gift } from 'lucide-react';
import { getSpriteById } from '../lib/sprites';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import { ECONOMY_EVENT, getTotalUnopenedBoxes, readEconomy } from '../lib/arcadeEconomy';
import SpriteAvatar from './SpriteAvatar';

export default function HeaderVibePill() {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [boxCount, setBoxCount] = useState(0);

  useEffect(() => {
    const sync = () => {
      setWallet(readWallet());
      setBoxCount(getTotalUnopenedBoxes(readEconomy()));
    };
    sync();
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const sprite = getSpriteById(wallet?.equippedSpriteId);

  return (
    <div className="flex items-center gap-1.5">
      {boxCount > 0 && (
        <a
          href="/prizes#gear-shop"
          title="Unopened Gear Loot Boxes"
          className="inline-flex items-center gap-1 rounded-full border border-cyan-300/60 bg-cyan-500/20 px-2.5 py-1 text-xs font-extrabold tabular-nums text-cyan-100 shadow-md shadow-cyan-500/20 transition hover:scale-105 hover:border-cyan-200"
        >
          <Gift className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
          <span>{boxCount}</span>
        </a>
      )}
      <a
        href="/prizes"
        title="Vibe Tokens & Gear Shop"
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-b from-amber-400/25 to-amber-500/15 px-3 py-1 text-xs font-extrabold tabular-nums text-amber-100 shadow-md shadow-amber-500/20 transition hover:scale-105 hover:border-amber-200"
      >
        {sprite ? (
          <SpriteAvatar sprite={sprite} className="h-5 w-5 shrink-0" />
        ) : (
          <Coins className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
        )}
        <span>{wallet ? wallet.tokens.toLocaleString() : '60'}</span>
      </a>
    </div>
  );
}
