import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Gem,
  Gift,
  Info,
  Music,
  Swords,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ECONOMY_EVENT,
  getPlayerLevel,
  getSpriteLoadout,
  getTotalKeyShards,
  getTotalUnopenedBoxes,
  readEconomy,
  type ArcadeEconomyState,
} from '../lib/arcadeEconomy';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  toggleMusicEnabled,
  toggleSfxEnabled,
  type AudioPrefs,
} from '../lib/audioEngine';
import { drawArticulatedSpriteWithGear } from '../lib/spriteGear';
import { ARCADE_SPRITES, getSpriteById, getSpriteSvgDataUri } from '../lib/sprites';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';

function normalizePath(p: string): string {
  if (!p) return '/';
  const clean = p.replace(/\/+$/, '') || '/';
  return clean;
}

export default function GameClientChrome() {
  const [hydrated, setHydrated] = useState(false);
  const [pathname, setPathname] = useState('/');
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [audio, setAudio] = useState<AudioPrefs>({ sfxEnabled: true, musicEnabled: true, masterVolume: 0.72 });
  const portraitRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setHydrated(true);
    const syncRoute = () => setPathname(normalizePath(window.location.pathname));
    const syncState = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    const syncAudio = () => setAudio(readAudioPrefs());

    syncRoute();
    syncState();
    syncAudio();

    const onRouteChange = () => {
      syncRoute();
      syncState();
    };

    document.addEventListener('astro:page-load', onRouteChange);
    document.addEventListener('astro:after-swap', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener(ECONOMY_EVENT, syncState);
    window.addEventListener(WALLET_EVENT, syncState);
    window.addEventListener(AUDIO_EVENT, syncAudio);
    window.addEventListener('storage', syncState);

    return () => {
      document.removeEventListener('astro:page-load', onRouteChange);
      document.removeEventListener('astro:after-swap', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener(ECONOMY_EVENT, syncState);
      window.removeEventListener(WALLET_EVENT, syncState);
      window.removeEventListener(AUDIO_EVENT, syncAudio);
      window.removeEventListener('storage', syncState);
    };
  }, []);

  const activeHero = useMemo(() => {
    if (!wallet) return ARCADE_SPRITES[0];
    return (
      getSpriteById(wallet.equippedSpriteId) ??
      getSpriteById(Object.keys(wallet.unlocked)[0]) ??
      ARCADE_SPRITES[0]
    );
  }, [wallet]);

  const loadout = useMemo(
    () => (economy ? getSpriteLoadout(activeHero.id, economy) : {}),
    [activeHero.id, economy]
  );

  // Crisp geared mini-portrait rendered live on state/gear change
  useEffect(() => {
    if (!hydrated) return;
    const canvas = portraitRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = 32;
    canvas.width = Math.round(sz * dpr);
    canvas.height = Math.round(sz * dpr);

    const img = new Image();
    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sz, sz);
      drawArticulatedSpriteWithGear(ctx, activeHero, img, {
        x: sz / 2,
        y: sz - 2,
        size: 24,
        facing: 1,
        elapsed: 0.4,
        walkPhase: 0,
        moving: false,
        happyEyes: true,
        loadout,
      });
    };
    img.onload = render;
    img.src = getSpriteSvgDataUri(activeHero);
    render();
  }, [hydrated, activeHero, loadout]);

  const totalBoxes = getTotalUnopenedBoxes(economy);
  const totalShards = getTotalKeyShards(economy);
  const playerLevel = getPlayerLevel(economy?.points ?? 0);

  const navTabs = [
    {
      href: '/',
      label: 'Sanctuary',
      icon: Trees,
      active: pathname === '/',
      activeClass: 'bg-emerald-400 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.45)]',
    },
    {
      href: '/play',
      label: 'Outpost',
      icon: Swords,
      active: pathname.startsWith('/play'),
      activeClass: 'bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.45)]',
    },
    {
      href: '/vault',
      label: '3D Vault',
      icon: Gift,
      active: pathname.startsWith('/vault'),
      activeClass: 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.45)]',
      badge: hydrated && totalBoxes > 0 ? totalBoxes : 0,
    },
    {
      href: '/privacy',
      label: 'Info',
      icon: Info,
      active: pathname.startsWith('/privacy'),
      activeClass: 'bg-indigo-300 text-slate-950',
    },
  ];

  const shardTooltip = economy
    ? `Vault Key Shards — Std: ${economy.keyShards.standard} · Rare: ${economy.keyShards.rare} · Holo: ${economy.keyShards.holo}`
    : 'Vault Key Shards';

  return (
    <header
      aria-label="VibeArcade Persistent Client Bar"
      className="fixed inset-x-0 top-0 z-40 flex h-12 items-center justify-between gap-1.5 border-b border-white/12 bg-[#0a081e]/92 px-2 text-slate-100 shadow-lg backdrop-blur-xl sm:gap-2 sm:px-4"
    >
      {/* Left: Active Geared Hero Portrait + Brand + Level */}
      <a
        href="/vault"
        onClick={() => playSfx('ui_tab')}
        title={`${activeHero.name} · Lv.${playerLevel.level} — Open 3D Vault & Armory`}
        className="flex min-w-0 shrink-0 items-center gap-2 rounded-xl border border-white/12 bg-white/5 p-0.5 transition hover:border-cyan-300/55 sm:py-1 sm:pl-1 sm:pr-2"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-cyan-300/40 bg-[#171340]">
          <canvas ref={portraitRef} style={{ width: 28, height: 28 }} aria-label={activeHero.name} />
        </span>
        <div className="hidden leading-none md:block">
          <div className="font-display text-xs font-extrabold tracking-tight text-white">
            VibeArcade<span className="text-cyan-300">.gg</span>
          </div>
          <div className="mt-0.5 text-[9.5px] font-extrabold text-cyan-200/85">
            Lv.{hydrated ? playerLevel.level : 1} · {hydrated ? activeHero.name : 'Hero'}
          </div>
        </div>
      </a>

      {/* Center: Instant 1-Tap Navigation Tabs */}
      <nav aria-label="Primary Client Navigation" className="flex min-w-0 items-center gap-0.5 rounded-2xl border border-white/10 bg-[#110d2c]/90 p-0.5 sm:gap-1 sm:p-1">
        {navTabs.map((t) => {
          const IconComp = t.icon;
          const isPrivacy = t.href === '/privacy';
          return (
            <a
              key={t.href}
              href={t.href}
              aria-current={t.active ? 'page' : undefined}
              onClick={() => playSfx('ui_tab')}
              className={`relative shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1 text-[10.5px] font-extrabold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                isPrivacy ? 'hidden sm:inline-flex' : 'inline-flex'
              } ${t.active ? t.activeClass : 'text-indigo-200/85 hover:bg-white/10 hover:text-white'}`}
            >
              <IconComp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t.href === '/vault' ? (
                  <>
                    <span className="hidden sm:inline">3D </span>Vault
                  </>
                ) : (
                  t.label
                )}
              </span>
              {t.badge ? (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[9px] font-black text-white">
                  {t.badge}
                </span>
              ) : null}
            </a>
          );
        })}
      </nav>

      {/* Right: Live Tokens, Vault Key Shards & Quick Audio Controls */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <a
          href="/vault"
          onClick={() => playSfx('ui_click')}
          title="Vibe Tokens"
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-amber-300/40 bg-amber-400/12 px-1.5 py-1 text-[10.5px] font-extrabold tabular-nums text-amber-200 transition hover:bg-amber-400/20 sm:px-2 sm:text-[11px]"
        >
          <Coins className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{hydrated && wallet ? wallet.tokens.toLocaleString() : '—'}T</span>
        </a>

        <a
          href="/vault"
          onClick={() => playSfx('ui_click')}
          title={shardTooltip}
          className="hidden items-center gap-1 whitespace-nowrap rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-2 py-1 text-[11px] font-extrabold tabular-nums text-cyan-200 transition hover:bg-cyan-500/22 sm:inline-flex"
        >
          <Gem className="h-3 w-3 shrink-0 text-cyan-300" aria-hidden="true" />
          <span>{hydrated ? totalShards.toLocaleString() : '0'}</span>
        </a>

        <button
          type="button"
          onClick={() => {
            const next = toggleSfxEnabled();
            setAudio(next);
            if (next.sfxEnabled) playSfx('ui_click');
          }}
          aria-label={audio.sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          title={audio.sfxEnabled ? 'SFX On (click to mute)' : 'SFX Muted'}
          className="rounded-xl border border-white/12 bg-white/6 p-1.5 text-emerald-300 transition hover:border-cyan-300/50 hover:bg-white/12"
        >
          {audio.sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
        </button>

        <button
          type="button"
          onClick={() => {
            const next = toggleMusicEnabled();
            setAudio(next);
            playSfx('ui_click');
          }}
          aria-label={audio.musicEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
          title={audio.musicEnabled ? 'Ambient On' : 'Ambient Off'}
          className={`hidden rounded-xl border p-1.5 transition sm:inline-flex ${
            audio.musicEnabled
              ? 'border-violet-400/45 bg-violet-500/18 text-violet-200 hover:bg-violet-500/28'
              : 'border-white/12 bg-white/6 text-slate-400 hover:bg-white/12'
          }`}
        >
          <Music className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
