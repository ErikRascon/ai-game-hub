import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  ARCADE_SPRITES,
  getSpriteById,
  type ArcadeSprite,
  type SpritePersonalityId,
} from '../lib/sprites';
import { WALLET_EVENT, equipSprite, readWallet, type VibeWallet } from '../lib/vibeTokens';
import SpriteAvatar from './SpriteAvatar';

const CHEERS_BY_PERSONALITY: Record<SpritePersonalityId, readonly string[]> = {
  hyper: ['NEW RECORD!!', 'FASTER!!', 'UNSTOPPABLE!', 'LET’S GOOO!'],
  chill: ['Smooth moves.', 'Clean play.', 'Easy vibes.', 'Nice one.'],
  mischievous: ['Rigged for us!', 'Hehe nice!', 'Take the loot!', 'Sneaky win!'],
  shy: ['Yay you did it!', 'So good ♥', 'Whoa nice!', 'Go you!'],
  showoff: ['Too easy!', 'Watch this!', 'MVP energy!', 'Pure style!'],
  foodie: ['Snack money!', 'Boba funded!', 'Tasty win!', 'Sweet!'],
  dreamer: ['Cosmic luck!', 'Pure magic!', 'Starry run!', 'Whoa!'],
  loyal: ['Crushing it!', 'Best team!', 'Right behind ya!', 'Victory!!'],
};

const IDLE_LINES: Record<SpritePersonalityId, string> = {
  hyper: 'Ready?! Go go go!',
  chill: 'I’ve got snacks ready.',
  mischievous: 'Let’s win it all.',
  shy: 'I’m cheering for you!',
  showoff: 'Show ’em how it’s done!',
  foodie: 'Win us some treats!',
  dreamer: 'Good vibes ahead...',
  loyal: 'You got this!',
};

export default function GameSpriteSidekick() {
  const [hydrated, setHydrated] = useState(false);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [cheer, setCheer] = useState<string>('');
  const [jumping, setJumping] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const w = readWallet();
    setWallet(w);
    const active = getSpriteById(w.equippedSpriteId) ?? getSpriteById(Object.keys(w.unlocked)[0]);
    if (active) setCheer(IDLE_LINES[active.personality]);

    const sync = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);

    const onMsg = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || !event.data) return;
      const t = event.data.type;
      if (t === 'VIBEARCADE_REWARD' || t === 'VIBEARCADE_SCORE' || t === 'VIBEARCADE_SPEND') {
        const curW = readWallet();
        const sp = getSpriteById(curW.equippedSpriteId) ?? getSpriteById(Object.keys(curW.unlocked)[0]) ?? ARCADE_SPRITES[0];
        const lines = CHEERS_BY_PERSONALITY[sp.personality];
        if (t === 'VIBEARCADE_SPEND') {
          setCheer('Good luck!!');
        } else {
          setCheer(lines[Math.floor(Math.random() * lines.length)]);
        }
        setJumping(true);
        window.setTimeout(() => setJumping(false), 700);
      }
    };
    window.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('message', onMsg);
    };
  }, []);

  const unlockedSprites: ArcadeSprite[] = [];
  if (hydrated && wallet) {
    for (const id of Object.keys(wallet.unlocked)) {
      const sp = getSpriteById(id);
      if (sp) unlockedSprites.push(sp);
    }
  }

  const active =
    (hydrated && getSpriteById(wallet?.equippedSpriteId)) ||
    unlockedSprites[0] ||
    null;

  if (!hydrated) return null;

  if (!active) {
    return (
      <a
        href="/world"
        className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/20"
      >
        <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
        <span>Hatch a Free Sprite Co-Pilot &rarr;</span>
      </a>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* Active Cheering Sprite Co-Pilot */}
      <div className="flex items-center gap-2 rounded-2xl border border-cyan-300/35 bg-[#121034] px-2.5 py-1.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d194d] transition-transform duration-300 ${
            jumping ? '-translate-y-2 scale-110' : ''
          }`}
        >
          <SpriteAvatar sprite={active} className="h-8 w-8" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[11px] font-extrabold text-white">{active.name}</div>
          <div className="truncate text-[11px] font-bold text-amber-300">
            &ldquo;{cheer || IDLE_LINES[active.personality]}&rdquo;
          </div>
        </div>
      </div>

      {/* Quick 1-click Squad Switcher (up to 4 other unlocked sprites!) */}
      {unlockedSprites.length > 1 && (
        <div className="flex items-center gap-1">
          {unlockedSprites
            .filter((s) => s.id !== active.id)
            .slice(0, 4)
            .map((sp) => (
              <button
                key={sp.id}
                type="button"
                title={`Switch co-pilot to ${sp.name}`}
                onClick={() => {
                  const next = equipSprite(sp.id);
                  setWallet(next);
                  setCheer(IDLE_LINES[sp.personality]);
                  setJumping(true);
                  window.setTimeout(() => setJumping(false), 550);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-300/20 bg-[#121034] opacity-75 transition hover:scale-110 hover:border-cyan-300/60 hover:opacity-100"
              >
                <SpriteAvatar sprite={sp} className="h-7 w-7" animate={false} />
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
