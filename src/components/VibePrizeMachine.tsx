import { useEffect, useRef, useState } from 'react';
import {
  ARCADE_SPRITES,
  RARITY_CONFIG,
  getSpriteById,
  type ArcadeSprite,
} from '../lib/sprites';
import {
  CAPSULE_COST,
  DAILY_BONUS_AMOUNT,
  DUPLICATE_REFUND,
  WALLET_EVENT,
  canClaimDailyBonus,
  claimDailyBonus,
  equipSprite,
  readWallet,
  spinCapsule,
  type VibeWallet,
} from '../lib/vibeTokens';

export default function VibePrizeMachine() {
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lastDrop, setLastDrop] = useState<{
    sprite: ArcadeSprite;
    isNew: boolean;
    refund: number;
  } | null>(null);
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [statusMsg, setStatusMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setWallet(readWallet());
    const sync = () => setWallet(readWallet());
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener('storage', sync);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  function playNotes(notes: Array<[number, number, number]>, type: OscillatorType = 'triangle') {
    if (muted || typeof window === 'undefined') return;
    try {
      let ctx = audioCtxRef.current;
      if (!ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        ctx = new AudioCtor();
        audioCtxRef.current = ctx;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const base = ctx.currentTime;
      for (const [freq, startOffset, dur] of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, base + startOffset);
        gain.gain.setValueAtTime(0.08, base + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, base + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(base + startOffset);
        osc.stop(base + startOffset + dur + 0.02);
      }
    } catch {}
  }

  function handleDailyClaim() {
    const res = claimDailyBonus();
    setWallet(res.wallet);
    if (res.claimed) {
      playNotes([
        [523.25, 0, 0.1],
        [659.25, 0.09, 0.12],
        [783.99, 0.18, 0.18],
      ]);
      setStatusMsg(`+${DAILY_BONUS_AMOUNT} Vibe Tokens claimed!`);
    } else {
      setStatusMsg('Daily bonus already claimed today — come back tomorrow!');
    }
  }

  function handleSpin() {
    if (spinning || !wallet) return;
    if (wallet.tokens < CAPSULE_COST) {
      setStatusMsg(`Need ${CAPSULE_COST - wallet.tokens} more Vibe Tokens — play any game to earn more!`);
      return;
    }

    setSpinning(true);
    setStatusMsg('');
    // Tactile crank SFX
    playNotes([
      [260, 0, 0.08],
      [330, 0.12, 0.08],
      [390, 0.24, 0.08],
      [480, 0.36, 0.12],
    ]);

    window.setTimeout(() => {
      const result = spinCapsule();
      setWallet(result.wallet);
      setSpinning(false);

      if (result.ok && result.sprite) {
        setLastDrop({
          sprite: result.sprite,
          isNew: Boolean(result.isNew),
          refund: result.refund || 0,
        });
        if (result.sprite.rarity === 'legendary' || result.sprite.rarity === 'epic') {
          playNotes([
            [523.25, 0, 0.1],
            [659.25, 0.1, 0.1],
            [783.99, 0.2, 0.12],
            [1046.5, 0.32, 0.3],
          ]);
        } else {
          playNotes([
            [440, 0, 0.1],
            [587.33, 0.1, 0.12],
            [783.99, 0.2, 0.18],
          ]);
        }
      }
    }, 680);
  }

  function handleEquip(spriteId: string) {
    const updated = equipSprite(spriteId);
    setWallet(updated);
    setStatusMsg('Equipped as your VibeArcade avatar!');
  }

  async function handleShareCollection() {
    if (!wallet || typeof window === 'undefined') return;
    const unlockedIds = Object.keys(wallet.unlocked);
    const equipped = getSpriteById(wallet.equippedSpriteId);
    const text = `🪙 My VibeArcade Trophy Shelf: ${unlockedIds.length}/${ARCADE_SPRITES.length} Arcade Sprites collected!${
      equipped ? ` Avatar: ${equipped.name}` : ''
    }\nPlay free & spin capsules: ${window.location.origin}/prizes`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {}
  }

  const unlockedCount = wallet ? Object.keys(wallet.unlocked).length : 0;
  const equippedSprite = getSpriteById(wallet?.equippedSpriteId);
  const dailyAvailable = wallet ? canClaimDailyBonus(wallet) : false;

  const visibleSprites = ARCADE_SPRITES.filter((s) => {
    const owned = Boolean(wallet?.unlocked[s.id]);
    if (filter === 'unlocked') return owned;
    if (filter === 'locked') return !owned;
    return true;
  });

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Interactive Capsule Machine */}
      <section className="lg:col-span-5">
        <div className="rounded-3xl border border-amber-400/35 bg-slate-900 p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-3.5 py-1 text-sm font-black text-amber-200">
              <span>🪙</span>
              <span>{wallet ? wallet.tokens.toLocaleString() : '60'} Vibe Tokens</span>
            </div>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-300 hover:border-emerald-500/50"
            >
              {muted ? '🔇 Muted' : '🔊 SFX'}
            </button>
          </div>

          {/* Animated Arcade Capsule Dome */}
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/90 p-6 text-center">
            {lastDrop && !spinning ? (
              <div className="flex flex-col items-center">
                <span
                  className={`rounded-full border px-3 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                    RARITY_CONFIG[lastDrop.sprite.rarity].badgeClass
                  }`}
                >
                  {RARITY_CONFIG[lastDrop.sprite.rarity].label} • {lastDrop.isNew ? 'NEW!' : `DUPE (+${lastDrop.refund} 🪙)`}
                </span>
                <div
                  className="mt-3 flex h-28 w-28 items-center justify-center rounded-full border border-slate-700 bg-slate-900"
                  style={{
                    boxShadow: `0 0 36px ${RARITY_CONFIG[lastDrop.sprite.rarity].glow}`,
                  }}
                >
                  <svg
                    viewBox="0 0 64 64"
                    className="h-20 w-20"
                    role="img"
                    aria-label={lastDrop.sprite.name}
                    dangerouslySetInnerHTML={{ __html: lastDrop.sprite.svgInner }}
                  />
                </div>
                <h2 className="mt-3 text-xl font-black text-white">
                  {lastDrop.sprite.name}
                </h2>
                <p className="mt-1 text-xs text-slate-400">{lastDrop.sprite.tagline}</p>

                <button
                  type="button"
                  onClick={() => handleEquip(lastDrop.sprite.id)}
                  disabled={wallet?.equippedSpriteId === lastDrop.sprite.id}
                  className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-60"
                >
                  {wallet?.equippedSpriteId === lastDrop.sprite.id
                    ? '✓ Equipped as Avatar'
                    : 'Equip as Avatar'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center py-3">
                <div
                  className={`relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-emerald-400/50 bg-gradient-to-b from-slate-900 to-slate-950 shadow-inner ${
                    spinning ? 'animate-bounce' : ''
                  }`}
                >
                  <span className="text-5xl" aria-hidden="true">
                    {spinning ? '✨' : '🎁'}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-white">
                  {spinning ? 'Cranking Capsule...' : 'Vibe Capsule Machine'}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Free tokens earned by playing. Unlock all {ARCADE_SPRITES.length} arcade sprites.
                </p>
              </div>
            )}
          </div>

          {/* Primary Spin & Daily Check-in Actions */}
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || !wallet || wallet.tokens < CAPSULE_COST}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-400 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {spinning
                ? 'Opening Capsule...'
                : `Spin Capsule (${CAPSULE_COST} 🪙)`}
            </button>

            <button
              type="button"
              onClick={handleDailyClaim}
              disabled={!dailyAvailable}
              className={`w-full rounded-xl border px-4 py-2.5 text-xs font-extrabold transition ${
                dailyAvailable
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                  : 'border-slate-800 bg-slate-950 text-slate-500'
              }`}
            >
              {dailyAvailable
                ? `⚡ Claim Free Daily Check-In (+${DAILY_BONUS_AMOUNT} 🪙)`
                : '✓ Daily Check-In Claimed Today'}
            </button>
          </div>

          {statusMsg && (
            <p role="status" className="mt-3 text-center text-xs font-semibold text-emerald-300">
              {statusMsg}
            </p>
          )}

          {/* Transparent Odds Disclosure */}
          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-400">
            <div className="font-bold text-slate-300">Transparent Drop Rates (Free Tokens Only)</div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              <span>Common 55%</span>
              <span className="text-cyan-300">Rare 28%</span>
              <span className="text-violet-300">Epic 13%</span>
              <span className="text-amber-300">Legendary 4%</span>
            </div>
            <div className="mt-1 text-slate-500">
              Duplicates automatically refund +{DUPLICATE_REFUND} 🪙. No real money or crypto.
            </div>
          </div>
        </div>
      </section>

      {/* Right: Sprite Trophy Shelf */}
      <section className="lg:col-span-7">
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-white">
                Sprite Trophy Shelf ({unlockedCount}/{ARCADE_SPRITES.length})
              </h2>
              <p className="text-xs text-slate-400">
                {equippedSprite
                  ? `Active Avatar: ${equippedSprite.name}`
                  : 'Click any unlocked sprite to wear it as your header avatar.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs font-semibold">
                {(['all', 'unlocked', 'locked'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`rounded-md px-2.5 py-1 capitalize transition ${
                      filter === tab
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleShareCollection}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300"
              >
                {copied ? 'Copied!' : 'Share Shelf ↗'}
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {visibleSprites.map((sprite) => {
              const count = wallet?.unlocked[sprite.id] || 0;
              const owned = count > 0;
              const isEquipped = wallet?.equippedSpriteId === sprite.id;
              const rarity = RARITY_CONFIG[sprite.rarity];

              return (
                <button
                  key={sprite.id}
                  type="button"
                  disabled={!owned}
                  onClick={() => owned && handleEquip(sprite.id)}
                  className={`flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                    isEquipped
                      ? 'border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-950/30'
                      : owned
                        ? 'border-slate-800 bg-slate-950/90 hover:border-emerald-500/50'
                        : 'border-slate-800/60 bg-slate-950/40 opacity-50'
                  }`}
                >
                  <div className="flex h-14 w-14 items-center justify-center">
                    <svg
                      viewBox="0 0 64 64"
                      className={`h-12 w-12 ${owned ? '' : 'brightness-0 invert opacity-25'}`}
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{ __html: sprite.svgInner }}
                    />
                  </div>
                  <div className="mt-2 truncate w-full text-xs font-extrabold text-white">
                    {owned ? sprite.name : '???'}
                  </div>
                  <span
                    className={`mt-1 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${rarity.badgeClass}`}
                  >
                    {rarity.label}
                  </span>
                  {owned && (
                    <span className="mt-1 text-[10px] font-semibold text-emerald-300">
                      {isEquipped ? '★ Equipped' : `x${count} • Equip`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
