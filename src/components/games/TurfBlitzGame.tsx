import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Flame,
  Gift,
  Maximize2,
  Play,
  RotateCcw,
  Shirt,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ARCADE_SPRITES, getSpriteById, getSpriteSvgDataUri } from '../../lib/sprites';
import { drawArticulatedSpriteWithGear } from '../../lib/spriteGear';
import {
  BOUNTY_POOL,
  ECONOMY_EVENT,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  readEconomy,
  recordArcadeRun,
  type ArcadeEconomyState,
  type GameRunSummary,
} from '../../lib/arcadeEconomy';
import { readWallet, WALLET_EVENT } from '../../lib/vibeTokens';
import LootBoxModal from '../LootBoxModal';
import SpriteWardrobeModal from '../SpriteWardrobeModal';

interface RivalDef {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
}

interface KickTrail {
  x: number;
  y: number;
  r: number;
  color: string;
  life: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export default function TurfBlitzGame() {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [goals, setGoals] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [combo, setCombo] = useState(1);
  const [feverPct, setFeverPct] = useState(0);
  const [feverActive, setFeverActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [summary, setSummary] = useState<GameRunSummary | null>(null);
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [lootOpen, setLootOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [runSeed, setRunSeed] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  mutedRef.current = muted;

  useEffect(() => {
    const sync = () => setEconomy(readEconomy());
    sync();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      audioRef.current?.close().catch(() => {});
    };
  }, []);

  function sfx(freq: number, dur = 0.12, type: OscillatorType = 'triangle', endFreq?: number) {
    if (mutedRef.current || typeof window === 'undefined') return;
    try {
      let ctx = audioRef.current;
      if (!ctx) {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        ctx = new Ctor();
        audioRef.current = ctx;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  function startRun() {
    setSummary(null);
    setScore(0);
    setGoals(0);
    setTimeLeft(60);
    setCombo(1);
    setFeverPct(0);
    setFeverActive(false);
    setPhase('playing');
    setRunSeed((n) => n + 1);
    // Referee whistle!
    sfx(1560, 0.16, 'sine', 1620);
    window.setTimeout(() => sfx(1660, 0.22, 'sine', 1500), 180);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const wallet = readWallet();
    const sprite =
      getSpriteById(wallet.equippedSpriteId) ??
      getSpriteById(Object.keys(wallet.unlocked)[0]) ??
      ARCADE_SPRITES[0];
    const spriteImg = new Image();
    spriteImg.src = getSpriteSvgDataUri(sprite);

    const W = 900;
    const H = 506;
    const goalTop = 148;
    const goalBottom = 358;
    const goalLineX = W - 64;

    const keys = new Set<string>();
    const player = { x: 240, y: H / 2, vx: 0, vy: 0, facing: 1 as 1 | -1, walkPhase: 0 };
    const ball = { x: 274, y: H / 2, vx: 0, vy: 0, held: true, golden: false };
    const goalie = { x: goalLineX - 18, y: H / 2, vy: 155 };
    const targetRing = { y: H / 2, r: 30 };
    const rivals: RivalDef[] = [
      { x: 470, y: 170, vx: 0, vy: 120, color: '#f43f5e' },
      { x: 610, y: 340, vx: 0, vy: -140, color: '#a855f7' },
    ];
    const trails: KickTrail[] = [];
    const popups: Popup[] = [];

    let charging = false;
    let charge = 0;
    let aimX = goalLineX;
    let aimY = H / 2;
    let curScore = 0;
    let curGoals = 0;
    let curCombo = 1;
    let curFever = 0;
    let feverTimer = 0;
    let feverEver = false;
    let clock = 60;
    let elapsed = 0;
    let running = phase === 'playing';
    let lastTime = performance.now();
    let raf = 0;

    function resetBall(makeGolden = false) {
      ball.held = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.golden = makeGolden || Math.random() < 0.24;
      player.x = 210 + Math.random() * 80;
      player.y = 140 + Math.random() * (H - 280);
      ball.x = player.x + 28;
      ball.y = player.y;
      targetRing.y = goalTop + 42 + Math.random() * (goalBottom - goalTop - 84);
    }

    function shootBall() {
      if (!ball.held) return;
      ball.held = false;
      const dx = aimX - ball.x;
      const dy = aimY - ball.y;
      const d = Math.hypot(dx, dy) || 1;
      const power = (490 + charge * 420) * (feverTimer > 0 ? 1.25 : 1);
      ball.vx = (dx / d) * power;
      ball.vy = (dy / d) * power;
      charging = false;
      charge = 0;
      sfx(170, 0.12, 'triangle', 90);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (running) e.preventDefault();
      }
      if (e.key === ' ' && ball.held && running) {
        charging = true;
        aimX = goalLineX;
        aimY = targetRing.y;
      }
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && charging && running) shootBall();
      keys.delete(e.key.toLowerCase());
    };

    const getPos = (cx: number, cy: number) => {
      const rect = canvas.getBoundingClientRect();
      return { x: ((cx - rect.left) / rect.width) * W, y: ((cy - rect.top) / rect.height) * H };
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!running) return;
      const p = getPos(e.clientX, e.clientY);
      aimX = p.x;
      aimY = p.y;
      if (ball.held) charging = true;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!running) return;
      const p = getPos(e.clientX, e.clientY);
      aimX = p.x;
      aimY = p.y;
    };
    const onPointerUp = () => {
      if (charging && running) shootBall();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    function finishMatch() {
      if (!running) return;
      running = false;
      sfx(1560, 0.25, 'sine', 1420);
      const res = recordArcadeRun({
        gameId: 'turf-blitz',
        score: Math.round(curScore),
        goals: curGoals,
        feverTriggered: feverEver,
      });
      setSummary(res);
      setEconomy(res.economy);
      setPhase('gameover');
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (running) {
        clock -= dt;
        if (clock <= 0) {
          clock = 0;
          setTimeLeft(0);
          finishMatch();
        } else {
          setTimeLeft(Math.ceil(clock));
        }

        if (feverTimer > 0) {
          feverTimer -= dt;
          if (feverTimer <= 0) {
            feverTimer = 0;
            curFever = 0;
            setFeverActive(false);
            setFeverPct(0);
          }
        }

        if (charging) charge = Math.min(1, charge + dt * 1.45);

        // Player Dribbling
        let mx = 0, my = 0;
        if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
        if (keys.has('arrowright') || keys.has('d')) mx += 1;
        if (keys.has('arrowup') || keys.has('w')) my -= 1;
        if (keys.has('arrowdown') || keys.has('s')) my += 1;
        const spd = feverTimer > 0 ? 330 : 275;
        if (mx !== 0 || my !== 0) {
          const d = Math.hypot(mx, my) || 1;
          player.vx = (mx / d) * spd;
          player.vy = (my / d) * spd;
        } else {
          player.vx *= 0.8;
          player.vy *= 0.8;
        }
        player.x = Math.max(52, Math.min(W - 220, player.x + player.vx * dt));
        player.y = Math.max(58, Math.min(H - 42, player.y + player.vy * dt));
        if (Math.abs(player.vx) > 6) player.facing = player.vx >= 0 ? 1 : -1;
        player.walkPhase += dt * (Math.hypot(player.vx, player.vy) > 10 ? 15 : 3);

        // Goalie patrol
        goalie.y += goalie.vy * dt;
        if (goalie.y < goalTop + 26 || goalie.y > goalBottom - 26) goalie.vy *= -1;

        // Rival Defenders
        for (const r of rivals) {
          r.y += r.vy * dt;
          if (r.y < 76 || r.y > H - 76) r.vy *= -1;
        }

        // Ball Physics
        if (ball.held) {
          ball.x = player.x + player.facing * 26;
          ball.y = player.y - 4;
        } else {
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          ball.vx *= Math.pow(0.86, dt);
          ball.vy *= Math.pow(0.86, dt);
          trails.push({
            x: ball.x,
            y: ball.y,
            r: ball.golden || feverTimer > 0 ? 12 : 8,
            color: feverTimer > 0 ? '#fb923c' : ball.golden ? '#fde047' : '#38bdf8',
            life: 0.25,
          });

          // Blocked by rival defender
          for (const r of rivals) {
            if (Math.hypot(ball.x - r.x, ball.y - r.y) < 28) {
              ball.vx = -Math.abs(ball.vx) * 0.55;
              curCombo = 1; setCombo(1);
              popups.push({ x: r.x, y: r.y - 24, text: 'BLOCKED!', color: '#fb7185', life: 0.9 });
              sfx(160, 0.1, 'sawtooth');
              resetBall();
              break;
            }
          }

          // Saved by Goalie
          if (!ball.held && Math.hypot(ball.x - goalie.x, ball.y - goalie.y) < 30) {
            curCombo = 1; setCombo(1);
            popups.push({ x: goalie.x - 20, y: goalie.y - 26, text: 'SAVED!', color: '#f97316', life: 1.0 });
            sfx(210, 0.14, 'triangle', 140);
            resetBall();
          }

          // GOAL CHECK!
          if (!ball.held && ball.x >= goalLineX && ball.y >= goalTop && ball.y <= goalBottom) {
            const hitRing = Math.abs(ball.y - targetRing.y) <= targetRing.r + 14;
            const mult = (feverTimer > 0 ? 2 : 1) * curCombo;
            const base = (hitRing ? 220 : 120) + (ball.golden ? 180 : 0);
            const pts = base * mult;
            curScore += pts;
            curGoals += 1;
            curCombo = Math.min(6, curCombo + 1);
            setScore(Math.round(curScore));
            setGoals(curGoals);
            setCombo(curCombo);

            if (feverTimer <= 0) {
              curFever = Math.min(100, curFever + (ball.golden ? 50 : hitRing ? 38 : 26));
              setFeverPct(curFever);
              if (curFever >= 100) {
                feverTimer = 10;
                feverEver = true;
                setFeverActive(true);
                popups.push({ x: W / 2, y: H * 0.25, text: '🔥 FEVER TIME 2x!!', color: '#fbbf24', life: 1.8 });
                sfx(784, 0.22, 'triangle', 1174);
              }
            }

            popups.push({
              x: goalLineX - 60,
              y: ball.y - 20,
              text: hitRing ? `TOP BINS!! +${pts}` : ball.golden ? `GOLDEN GOAL!! +${pts}` : `GOAL!! +${pts}`,
              color: hitRing || ball.golden ? '#fde047' : '#34d399',
              life: 1.3,
            });
            // Crowd cheer synth!
            sfx(523, 0.14, 'triangle', 784);
            window.setTimeout(() => sfx(880, 0.2, 'sine', 1046), 110);
            resetBall();
          } else if (!ball.held && (ball.x > W + 10 || ball.x < -10 || ball.y < -10 || ball.y > H + 10 || Math.hypot(ball.vx, ball.vy) < 40)) {
            curCombo = 1; setCombo(1);
            resetBall();
          }
        }
      }

      for (let i = trails.length - 1; i >= 0; i--) {
        trails[i].life -= dt;
        if (trails[i].life <= 0) trails.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 34 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // ================= RENDER VIBRANT STREET PITCH =================
      ctx!.fillStyle = feverTimer > 0 ? '#1b4d38' : '#14532d';
      ctx!.fillRect(0, 0, W, H);
      // Mowed stripes
      ctx!.fillStyle = 'rgba(255,255,255,0.045)';
      for (let sx = 0; sx < W; sx += 90) ctx!.fillRect(sx, 0, 45, H);

      // Crisp Pitch Markings
      ctx!.strokeStyle = feverTimer > 0 ? 'rgba(253, 224, 71, 0.65)' : 'rgba(255, 255, 255, 0.45)';
      ctx!.lineWidth = 2.5;
      ctx!.strokeRect(26, 26, goalLineX - 26, H - 52);
      ctx!.beginPath(); ctx!.moveTo(W / 2 - 20, 26); ctx!.lineTo(W / 2 - 20, H - 26); ctx!.stroke();
      ctx!.beginPath(); ctx!.arc(W / 2 - 20, H / 2, 62, 0, Math.PI * 2); ctx!.stroke();
      // Penalty Box
      ctx!.strokeRect(goalLineX - 150, goalTop - 42, 150, goalBottom - goalTop + 84);

      // Goal Net + Shifting Bonus Target Ring!
      ctx!.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx!.strokeStyle = '#38bdf8';
      ctx!.lineWidth = 4;
      ctx!.fillRect(goalLineX, goalTop, 42, goalBottom - goalTop);
      ctx!.strokeRect(goalLineX, goalTop, 42, goalBottom - goalTop);

      // Glowing Target Ring inside Goal!
      ctx!.strokeStyle = '#fde047';
      ctx!.lineWidth = 3.5;
      ctx!.beginPath();
      ctx!.arc(goalLineX + 12, targetRing.y, targetRing.r + Math.sin(elapsed * 7) * 3, 0, Math.PI * 2);
      ctx!.stroke();
      ctx!.fillStyle = '#fde047';
      ctx!.font = '900 10px Inter, sans-serif';
      ctx!.textAlign = 'center';
      ctx!.fillText('2x', goalLineX + 12, targetRing.y + 3);

      // Aim Line & Charge Bar when holding shot
      if (ball.held && running) {
        ctx!.save();
        ctx!.strokeStyle = charging ? '#fde047' : 'rgba(255,255,255,0.35)';
        ctx!.lineWidth = charging ? 3 : 1.6;
        ctx!.setLineDash([8, 6]);
        ctx!.beginPath();
        ctx!.moveTo(ball.x, ball.y);
        ctx!.lineTo(aimX, aimY);
        ctx!.stroke();
        ctx!.restore();
        if (charging) {
          ctx!.fillStyle = '#0f172a';
          ctx!.fillRect(player.x - 28, player.y + 16, 56, 8);
          ctx!.fillStyle = charge > 0.75 ? '#fb7185' : '#34d399';
          ctx!.fillRect(player.x - 27, player.y + 17, 54 * charge, 6);
        }
      }

      // Rival Defenders
      for (const r of rivals) {
        ctx!.fillStyle = r.color;
        ctx!.strokeStyle = '#09071a';
        ctx!.lineWidth = 2.5;
        ctx!.beginPath();
        ctx!.arc(r.x, r.y, 19, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#fff';
        ctx!.fillRect(r.x - 7, r.y - 5, 4, 4);
        ctx!.fillRect(r.x + 3, r.y - 5, 4, 4);
      }

      // Goalie
      ctx!.fillStyle = '#f59e0b';
      ctx!.strokeStyle = '#09071a';
      ctx!.lineWidth = 2.5;
      ctx!.beginPath();
      ctx!.roundRect(goalie.x - 14, goalie.y - 24, 28, 48, 8);
      ctx!.fill();
      ctx!.stroke();

      // Kick Trails
      for (const tr of trails) {
        ctx!.save();
        ctx!.globalAlpha = tr.life * 3;
        ctx!.fillStyle = tr.color;
        ctx!.beginPath();
        ctx!.arc(tr.x, tr.y, tr.r * (tr.life / 0.25), 0, Math.PI * 2);
        ctx!.fill();
        ctx!.restore();
      }

      // Ball (Classic or Golden Hunt Ball!)
      ctx!.fillStyle = ball.golden ? '#fde047' : '#ffffff';
      ctx!.strokeStyle = ball.golden ? '#f97316' : '#0f172a';
      ctx!.lineWidth = 2;
      ctx!.beginPath();
      ctx!.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();

      // DECKED-OUT PLAYER SPRITE WITH ALL 5 EQUIPPED GEAR SLOTS!
      const loadout = getSpriteLoadout(sprite.id, readEconomy());
      drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
        x: player.x,
        y: player.y + 12,
        size: 62,
        facing: player.facing,
        elapsed,
        walkPhase: player.walkPhase,
        moving: Math.hypot(player.vx, player.vy) > 10,
        loadout,
      });

      // Popups
      for (const p of popups) {
        ctx!.save();
        ctx!.globalAlpha = Math.min(1, p.life);
        ctx!.fillStyle = p.color;
        ctx!.font = '900 18px "Plus Jakarta Sans", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.fillText(p.text, p.x, p.y);
        ctx!.restore();
      }

      raf = window.requestAnimationFrame(loop);
    }

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [phase, runSeed]);

  const turfBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && (x.def.metric === 'turf_goals' || x.def.metric === 'turf_fever'));
  const totalBoxes = getTotalUnopenedBoxes(economy);

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl">
      {/* Top Scoreboard Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-300/20 bg-[#191642] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <span className="font-display text-sm text-emerald-300">TURF BLITZ</span>
          <span className="rounded-lg bg-[#0e0b26] px-2.5 py-1 tabular-nums text-white">{timeLeft}s</span>
          <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 tabular-nums text-emerald-200">⚽ {goals}</span>
          <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 tabular-nums text-cyan-200">Score: {score}</span>
          <span className="rounded-lg bg-amber-400/15 px-2.5 py-1 tabular-nums text-amber-200">x{combo}</span>
          <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${feverActive ? 'bg-orange-500 text-slate-950 animate-pulse' : 'bg-white/10 text-orange-200'}`}>
            <Flame className="h-3.5 w-3.5" />
            <span>{feverActive ? 'FEVER 2x!' : `${feverPct}%`}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setWardrobeOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl px-2.5 py-1.5 text-xs">
            <Shirt className="h-3.5 w-3.5" /><span>Gear</span>
          </button>
          <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-gold rounded-xl px-2.5 py-1.5 text-xs">
            <Gift className="h-3.5 w-3.5" /><span>Boxes ({totalBoxes})</span>
          </button>
          <button type="button" onClick={startRun} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Restart">
            <RotateCcw className="h-3.5 w-3.5 text-cyan-300" />
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Toggle Audio">
            {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
              else stageRef.current?.requestFullscreen?.().catch(() => {});
            }}
            className="btn-arcade btn-arcade-indigo rounded-xl p-1.5"
            aria-label="Fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
          </button>
        </div>
      </div>

      {/* Pitch Canvas */}
      <div className="relative aspect-video w-full bg-[#0a291a]">
        <canvas
          ref={canvasRef}
          width={900}
          height={506}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="Turf Blitz Street Soccer Canvas Game"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09071d]/80 p-4 text-center backdrop-blur-sm">
            <span className="rounded-full border border-emerald-400/45 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
              60-Second Street Soccer Showdown
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white">TURF BLITZ</h2>
            <p className="mt-1 max-w-md text-xs text-indigo-100/85">
              Dribble with WASD / Arrows. Aim with mouse/touch &amp; hold click (or Spacebar) to blast power shots past the goalie into the 2x Golden Ring. Catch Golden Hunt Balls to trigger FEVER TIME!
            </p>
            <button type="button" onClick={startRun} className="btn-arcade btn-arcade-mint mt-5 rounded-2xl px-7 py-3 text-sm">
              <Play className="h-4 w-4" />
              <span>Kick Off!</span>
            </button>
          </div>
        )}

        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#08061a]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-emerald-400/50 bg-[#141038] p-5 text-center shadow-2xl">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-2xl font-extrabold text-white">Full Time!</h3>
                {summary.isNewBest && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">NEW BEST!</span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[#0d0a24] p-2.5">
                  <div className="text-[10px] font-bold text-emerald-300">Goals / Score</div>
                  <div className="font-display text-lg font-extrabold text-white">{goals} · {summary.score}</div>
                </div>
                <div className="rounded-xl bg-[#0d0a24] p-2.5">
                  <div className="text-[10px] font-bold text-cyan-300">Points</div>
                  <div className="font-display text-lg font-extrabold text-cyan-200">+{summary.pointsEarned}</div>
                </div>
                <div className="rounded-xl bg-[#0d0a24] p-2.5">
                  <div className="text-[10px] font-bold text-amber-300">Tokens</div>
                  <div className="font-display text-lg font-extrabold text-amber-200">+{summary.tokensEarned}T</div>
                </div>
              </div>

              {summary.boxEarned && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-100">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Earned 1 Gear Loot Box!</span>
                </div>
              )}

              {summary.unlockedAwards.length > 0 && (
                <div className="mt-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  <Award className="mr-1 inline h-3.5 w-3.5" />
                  Award Unlocked: {summary.unlockedAwards.map((a) => a.title).join(', ')}
                </div>
              )}

              {turfBounties.length > 0 && (
                <div className="mt-2.5 space-y-1 text-left text-[11px]">
                  {turfBounties.map(({ active, def }) => def && (
                    <div key={def.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-indigo-100">
                      <span>Hunt: {def.title}</span>
                      <span className="font-extrabold text-emerald-300">{active.progress}/{def.target}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={startRun} className="btn-arcade btn-arcade-mint rounded-xl px-5 py-2 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Rematch</span>
                </button>
                <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-gold rounded-xl px-5 py-2 text-xs">
                  <Gift className="h-3.5 w-3.5" />
                  <span>Open Loot Box! ({totalBoxes})</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <LootBoxModal open={lootOpen} onClose={() => setLootOpen(false)} />
      <SpriteWardrobeModal open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} onOpenLootBoxes={() => setLootOpen(true)} />
    </div>
  );
}
