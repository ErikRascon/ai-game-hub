import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, Share2, Sparkles, X } from 'lucide-react';
import {
  getPlayerLevel,
  getSpriteLoadout,
  readEconomy,
  type ArcadeEconomyState,
} from '../lib/arcadeEconomy';
import { playSfx } from '../lib/audioEngine';
import {
  GEAR_CATALOG,
  GEAR_RARITY_META,
  GEAR_SLOTS,
  computeSpriteGearStats,
  getGearById,
  drawArticulatedSpriteWithGear,
  type GearRarity,
} from '../lib/spriteGear';
import {
  FEATURED_HERO_ROSTER,
  RARITY_CONFIG,
  getSpriteById,
  getSpriteSvgDataUri,
  type ArcadeSprite,
} from '../lib/sprites';
import { readWallet } from '../lib/vibeTokens';

export interface FlexRunContext {
  score?: number;
  nightsSurvived?: number;
  rescuedNames?: string[];
  dailyOpCode?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  spriteId?: string | null;
  runContext?: FlexRunContext | null;
}

const RARITY_STROKE: Record<GearRarity, string> = {
  common: '#64748b',
  rare: '#22d3ee',
  epic: '#d946ef',
  holo_gold: '#fbbf24',
};

const RARITY_BG: Record<GearRarity, string> = {
  common: 'rgba(30, 41, 59, 0.72)',
  rare: 'rgba(8, 51, 68, 0.78)',
  epic: 'rgba(74, 4, 78, 0.78)',
  holo_gold: 'rgba(69, 26, 3, 0.82)',
};

export default function HeroShareModal({ open, onClose, spriteId, runContext }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [hero, setHero] = useState<ArcadeSprite>(FEATURED_HERO_ROSTER[0]);

  useEffect(() => {
    if (!open) return;
    const econ = readEconomy();
    const wallet = readWallet();
    setEconomy(econ);
    const chosen =
      getSpriteById(spriteId) ??
      getSpriteById(wallet.equippedSpriteId) ??
      FEATURED_HERO_ROSTER[0];
    setHero(chosen);
    setCopied(false);
    setDownloaded(false);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, spriteId, onClose]);

  const loadout = useMemo(
    () => (economy ? getSpriteLoadout(hero.id, economy) : {}),
    [economy, hero.id]
  );
  const gearStats = useMemo(() => computeSpriteGearStats(loadout), [loadout]);
  const levelInfo = useMemo(() => getPlayerLevel(economy?.points ?? 0), [economy?.points]);

  // Render crisp 1200x630 Hero & Squad Flex Card onto Canvas
  useEffect(() => {
    if (!open || !economy) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 630;
    canvas.width = W;
    canvas.height = H;

    const img = new Image();
    img.src = getSpriteSvgDataUri(hero);

    const paint = () => {
      ctx.clearRect(0, 0, W, H);

      // 1. Dark Sci-Fi Gradient Backdrop + Atmospheric Spotlights
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#070516');
      bg.addColorStop(0.55, '#120d32');
      bg.addColorStop(1, '#081124');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const spot1 = ctx.createRadialGradient(290, 320, 20, 290, 320, 330);
      spot1.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
      spot1.addColorStop(0.55, 'rgba(139, 92, 246, 0.14)');
      spot1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot1;
      ctx.fillRect(0, 0, W, H);

      const spot2 = ctx.createRadialGradient(960, 140, 10, 960, 140, 380);
      spot2.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
      spot2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot2;
      ctx.fillRect(0, 0, W, H);

      // Perspective Sci-Fi Floor Grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1.5;
      for (let y = 440; y <= H; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let i = -3; i <= 12; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 120, 440);
        ctx.lineTo(i * 170 - 200, H);
        ctx.stroke();
      }

      // Outer Holographic Frame
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(24, 24, W - 48, H - 48, 30);
      ctx.stroke();

      // 2. Left Hero Pedestal Showcase
      ctx.fillStyle = 'rgba(9, 8, 28, 0.72)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(54, 62, 430, 506, 26);
      ctx.fill();
      ctx.stroke();

      // Glowing Pedestal Ellipse
      ctx.fillStyle = 'rgba(5, 4, 18, 0.65)';
      ctx.beginPath();
      ctx.ellipse(269, 442, 128, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(269, 440, 122, 30, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Large Live-Rendered 5-Slot Decked-Out Hero Sprite
      drawArticulatedSpriteWithGear(ctx, hero, img, {
        x: 269,
        y: 438,
        size: 230,
        facing: 1,
        elapsed: 0.4,
        happyEyes: true,
        loadout,
      });

      // Hero Rarity & Name Badge
      const rCfg = RARITY_CONFIG[hero.rarity];
      ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(194, 86, 150, 30, 15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 14px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rCfg.label.toUpperCase(), 269, 101);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 34px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(hero.name, 269, 506);

      ctx.fillStyle = '#67e8f9';
      ctx.font = '800 17px Inter, sans-serif';
      ctx.fillText(`LV.${levelInfo.level} · ${gearStats.equippedCount}/5 SLOTS DECKED`, 269, 540);

      // 3. Right Panel — Header, Run Highlight & 5-Slot Loadout Grid
      ctx.textAlign = 'left';
      ctx.fillStyle = '#22d3ee';
      ctx.font = '800 16px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(
        runContext?.dailyOpCode
          ? `VIBEARCADE.GG · DAILY OPERATION ${runContext.dailyOpCode}`
          : 'VIBEARCADE.GG · HERO & SQUAD FLEX CARD',
        522,
        88
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 40px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(
        runContext?.score
          ? `OUTPOST SCORE ${runContext.score.toLocaleString()}`
          : `${hero.name.toUpperCase()} LOADOUT`,
        522,
        136
      );

      // 5 Equipped Gear Slot Cards
      GEAR_SLOTS.forEach((slot, idx) => {
        const gear = getGearById(loadout[slot.id]);
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 522 + col * 316;
        const by = 174 + row * 82;
        const bw = idx === 4 ? 616 : 300;
        const bh = 68;

        ctx.fillStyle = gear ? RARITY_BG[gear.rarity] : 'rgba(15, 23, 42, 0.58)';
        ctx.strokeStyle = gear ? RARITY_STROKE[gear.rarity] : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '800 12px Inter, sans-serif';
        ctx.fillText(slot.label.toUpperCase(), bx + 16, by + 22);

        if (gear) {
          ctx.fillStyle = RARITY_STROKE[gear.rarity];
          ctx.textAlign = 'right';
          ctx.fillText(GEAR_RARITY_META[gear.rarity].label.toUpperCase(), bx + bw - 16, by + 22);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 20px "Plus Jakarta Sans", Inter, sans-serif';
          ctx.fillText(gear.name, bx + 16, by + 48);
        } else {
          ctx.fillStyle = '#475569';
          ctx.font = '700 18px Inter, sans-serif';
          ctx.fillText('Empty Slot', bx + 16, by + 48);
        }
      });

      // Bottom Stat Chips Row
      const bestNight = Math.max(economy.stats.deadblockMaxNight || 0, runContext?.nightsSurvived || 0);
      const gearOwned = Object.keys(economy.ownedGear).length;
      const statCards = [
        { label: 'BEST NIGHT', val: bestNight > 0 ? `Night ${bestNight}` : 'Ready', col: '#fbbf24' },
        { label: 'DEF / WARMTH', val: `+${gearStats.defense} / +${gearStats.warmth}`, col: '#38bdf8' },
        { label: 'GEAR VAULT', val: `${gearOwned}/${GEAR_CATALOG.length}`, col: '#d946ef' },
        {
          label: runContext?.rescuedNames?.length ? 'SQUAD RESCUED' : 'TOTAL PTS',
          val: runContext?.rescuedNames?.length
            ? `${runContext.rescuedNames.length} Heroes`
            : economy.points.toLocaleString(),
          col: '#34d399',
        },
      ];

      statCards.forEach((sc, idx) => {
        const sx = 522 + idx * 158;
        const sy = 438;
        ctx.fillStyle = 'rgba(13, 10, 36, 0.88)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(sx, sy, 146, 76, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '800 11px Inter, sans-serif';
        ctx.fillText(sc.label, sx + 14, sy + 24);
        ctx.fillStyle = sc.col;
        ctx.font = '900 22px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText(sc.val, sx + 14, sy + 54);
      });

      // Footer Branding & URL
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText('HD-2D Sanctuary & Survival · Free to Play', 522, 554);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#67e8f9';
      ctx.font = '800 16px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText('ai-game-hub.pages.dev', W - 54, 554);
    };

    paint();
    img.onload = paint;
    const t = window.setTimeout(paint, 160);
    return () => window.clearTimeout(t);
  }, [open, economy, hero, loadout, gearStats, levelInfo, runContext]);

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    playSfx('ui_equip');
    const link = document.createElement('a');
    link.download = `vibearcade-${hero.id}-flex.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2400);
  }

  async function handleCopySummary() {
    if (!economy) return;
    playSfx('ui_click');
    const equippedList = GEAR_SLOTS.map((s) => {
      const g = getGearById(loadout[s.id]);
      return g ? `${s.short}: ${g.name}` : null;
    })
      .filter(Boolean)
      .join(' · ');
    const bestNight = Math.max(economy.stats.deadblockMaxNight || 0, runContext?.nightsSurvived || 0);
    const lines = [
      runContext?.dailyOpCode
        ? `🛡️ VibeArcade.gg · Daily Op ${runContext.dailyOpCode}`
        : `✨ VibeArcade.gg · Hero Flex Card`,
      `Hero: ${hero.name} (Lv.${levelInfo.level} · ${gearStats.equippedCount}/5 Gear)`,
      equippedList ? `Gear: ${equippedList}` : `Gear: Starter Kit`,
      runContext?.score
        ? `Deadblock Outpost Score: ${runContext.score.toLocaleString()} (Night ${runContext.nightsSurvived ?? 0})`
        : `Deadblock Best Night: ${bestNight}`,
      `Play free: https://ai-game-hub.pages.dev/`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {}
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060414]/88 p-3 backdrop-blur-md sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Hero & Squad Flex Card"
        >
          <motion.div
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-cyan-400/40 bg-[#0d0a24] shadow-[0_0_55px_rgba(34,211,238,0.2)]"
          >
            <div className="flex items-center justify-between border-b border-white/12 bg-[#141038] px-4 py-3">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-sm font-extrabold text-white sm:text-base">
                  Hero &amp; Squad Flex Card
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSfx('ui_click');
                  onClose();
                }}
                aria-label="Close Share Flex Card"
                className="rounded-xl border border-white/15 bg-white/8 p-1.5 text-slate-200 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4">
              <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#070516] shadow-2xl">
                <canvas
                  ref={canvasRef}
                  className="block aspect-[1200/630] w-full"
                  aria-label={`${hero.name} Shareable Flex Card`}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-200/80">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  1200×630 crisp PNG ready for Discord, X, or group chat
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="btn-arcade btn-arcade-indigo rounded-xl px-4 py-2 text-xs"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied Summary!' : 'Copy Share Summary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="btn-arcade btn-arcade-cyan rounded-xl px-4 py-2 text-xs"
                  >
                    {downloaded ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                    <span>{downloaded ? 'Downloaded PNG!' : 'Download PNG'}</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
