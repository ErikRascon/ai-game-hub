import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Coins,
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

type PowerKind = 'shield' | 'slowmo' | 'magnet' | 'pulse';

interface Hazard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

interface LaserSweep {
  y: number;
  warnTimer: number;
  activeTimer: number;
}

interface Shard {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface PowerOrb {
  x: number;
  y: number;
  kind: PowerKind;
  life: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface TrailPt {
  x: number;
  y: number;
  life: number;
}

export default function CrtOverloadGame() {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [wave, setWave] = useState(1);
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

  function sfx(freq: number, dur = 0.1, type: OscillatorType = 'triangle', endFreq?: number) {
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
      g.gain.setValueAtTime(0.055, now);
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
    setCombo(1);
    setWave(1);
    setPhase('playing');
    setRunSeed((n) => n + 1);
    sfx(523, 0.14, 'triangle', 784);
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
    const keys = new Set<string>();
    const pointer = { active: false, x: W / 2, y: H * 0.65 };

    const player = {
      x: W / 2,
      y: H * 0.65,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      shield: false,
      slowmoTimer: 0,
      magnetTimer: 0,
      invuln: 0,
      walkPhase: 0,
    };

    const hazards: Hazard[] = [];
    const lasers: LaserSweep[] = [];
    const shards: Shard[] = [];
    const orbs: PowerOrb[] = [];
    const floats: FloatText[] = [];
    const trails: TrailPt[] = [];

    let curScore = 0;
    let curCombo = 1;
    let maxCombo = 1;
    let comboDecay = 0;
    let elapsed = 0;
    let hazardTimer = 0.7;
    let laserTimer = 6.5;
    let shardTimer = 0.5;
    let orbTimer = 8.5;
    let bossActive = false;
    let bossTimer = 0;
    let bossFireTimer = 0;
    let bossX = W / 2;
    let nextBossAt = 25;
    let bossWavesCleared = 0;
    let shake = 0;
    let hitStop = 0;
    let running = phase === 'playing';
    let lastTime = performance.now();
    let raf = 0;

    function spawnShard() {
      shards.push({
        x: 64 + Math.random() * (W - 128),
        y: 64 + Math.random() * (H - 128),
        r: 11,
        phase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 4; i++) spawnShard();

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (running) e.preventDefault();
      }
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * W;
      pointer.y = ((clientY - rect.top) / rect.height) * H;
    };
    const onPointerDown = (e: PointerEvent) => {
      pointer.active = true;
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointer.active || e.pointerType === 'mouse') {
        if (e.buttons > 0 || e.pointerType === 'touch') {
          pointer.active = true;
          updatePointer(e.clientX, e.clientY);
        }
      }
    };
    const onPointerUp = () => { pointer.active = false; };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    function finishRun() {
      if (!running) return;
      running = false;
      sfx(190, 0.35, 'sawtooth', 75);
      const res = recordArcadeRun({
        gameId: 'crt-overload',
        score: Math.round(curScore),
        maxCombo,
        bossWaveCleared: bossWavesCleared > 0,
      });
      setSummary(res);
      setEconomy(res.economy);
      setPhase('gameover');
    }

    function loop(now: number) {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (hitStop > 0) {
        hitStop -= rawDt;
      } else if (running) {
        const timeScale = player.slowmoTimer > 0 ? 0.52 : 1;
        const dt = rawDt * timeScale;
        elapsed += rawDt;
        curScore += rawDt * 12;

        if (shake > 0) shake = Math.max(0, shake - rawDt * 28);
        if (player.invuln > 0) player.invuln -= rawDt;
        if (player.slowmoTimer > 0) player.slowmoTimer = Math.max(0, player.slowmoTimer - rawDt);
        if (player.magnetTimer > 0) player.magnetTimer = Math.max(0, player.magnetTimer - rawDt);
        if (comboDecay > 0) {
          comboDecay -= rawDt;
          if (comboDecay <= 0) { curCombo = 1; setCombo(1); }
        }

        // Player Movement (Keyboard + Touch/Mouse Drag)
        let mx = 0, my = 0;
        if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
        if (keys.has('arrowright') || keys.has('d')) mx += 1;
        if (keys.has('arrowup') || keys.has('w')) my -= 1;
        if (keys.has('arrowdown') || keys.has('s')) my += 1;

        const speed = 340;
        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my) || 1;
          player.vx = (mx / len) * speed;
          player.vy = (my / len) * speed;
        } else if (pointer.active) {
          const dx = pointer.x - player.x;
          const dy = pointer.y - player.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const s = Math.min(speed * 1.15, dist * 9);
            player.vx = (dx / dist) * s;
            player.vy = (dy / dist) * s;
          } else {
            player.vx *= 0.6; player.vy *= 0.6;
          }
        } else {
          player.vx *= 0.82;
          player.vy *= 0.82;
        }

        player.x = Math.max(36, Math.min(W - 36, player.x + player.vx * rawDt));
        player.y = Math.max(46, Math.min(H - 28, player.y + player.vy * rawDt));
        if (Math.abs(player.vx) > 8) player.facing = player.vx >= 0 ? 1 : -1;
        player.walkPhase += rawDt * (Math.hypot(player.vx, player.vy) > 12 ? 16 : 4);
        trails.push({ x: player.x, y: player.y - 16, life: 0.24 });

        // Mini-Boss Wave Every 25 Seconds!
        if (!bossActive && elapsed >= nextBossAt) {
          bossActive = true;
          bossTimer = 10;
          bossFireTimer = 0.6;
          nextBossAt += 25;
          setWave((wv) => wv + 1);
          floats.push({ x: W / 2, y: H * 0.28, text: '⚠ MINI-BOSS WAVE!', color: '#f43f5e', life: 1.8 });
          sfx(220, 0.3, 'sawtooth', 440);
          shake = 9;
        }
        if (bossActive) {
          bossTimer -= rawDt;
          bossX = W / 2 + Math.sin(elapsed * 2.2) * (W * 0.34);
          bossFireTimer -= dt;
          if (bossFireTimer <= 0) {
            bossFireTimer = 0.95;
            for (let k = 0; k < 7; k++) {
              const ang = (Math.PI * 0.15) + (k / 6) * Math.PI * 0.7;
              hazards.push({
                x: bossX,
                y: 72,
                vx: Math.cos(ang) * 215,
                vy: Math.sin(ang) * 215,
                r: 9,
                color: '#f43f5e',
              });
            }
          }
          if (bossTimer <= 0) {
            bossActive = false;
            bossWavesCleared += 1;
            curScore += 300;
            hitStop = 0.08;
            shake = 11;
            floats.push({ x: W / 2, y: H * 0.35, text: '⚡ WAVE CLEARED +300!', color: '#34d399', life: 1.8 });
            sfx(660, 0.25, 'triangle', 1046);
          }
        }

        // Spawn Hazards
        hazardTimer -= dt;
        if (hazardTimer <= 0) {
          hazardTimer = Math.max(0.24, 0.78 - elapsed * 0.008);
          const side = Math.floor(Math.random() * 4);
          const spd = 155 + Math.min(180, elapsed * 3.5);
          let hx = 0, hy = 0;
          if (side === 0) { hx = Math.random() * W; hy = -18; }
          else if (side === 1) { hx = W + 18; hy = Math.random() * H; }
          else if (side === 2) { hx = Math.random() * W; hy = H + 18; }
          else { hx = -18; hy = Math.random() * H; }
          const ang = Math.atan2(player.y - hy, player.x - hx) + (Math.random() - 0.5) * 0.45;
          hazards.push({
            x: hx, y: hy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 10 + Math.random() * 6,
            color: side % 2 === 0 ? '#fb7185' : '#f97316',
          });
        }

        // Telegraphed Sweeping Lasers
        laserTimer -= dt;
        if (laserTimer <= 0) {
          laserTimer = Math.max(3.4, 7.2 - elapsed * 0.04);
          lasers.push({ y: 76 + Math.random() * (H - 152), warnTimer: 1.15, activeTimer: 0.55 });
        }

        // Spawn Shards & Power-Up Orbs
        shardTimer -= dt;
        if (shardTimer <= 0 && shards.length < 7) {
          shardTimer = 1.1;
          spawnShard();
        }
        orbTimer -= dt;
        if (orbTimer <= 0 && orbs.length < 2) {
          orbTimer = 9.5;
          const kinds: PowerKind[] = ['shield', 'slowmo', 'magnet', 'pulse'];
          orbs.push({
            x: 90 + Math.random() * (W - 180),
            y: 80 + Math.random() * (H - 160),
            kind: kinds[Math.floor(Math.random() * kinds.length)],
            life: 11,
          });
        }

        // Collect Data Shards
        for (let i = shards.length - 1; i >= 0; i--) {
          const s = shards[i];
          s.phase += rawDt * 5;
          if (player.magnetTimer > 0) {
            const dx = player.x - s.x, dy = player.y - 20 - s.y, d = Math.hypot(dx, dy) || 1;
            if (d < 260) { s.x += (dx / d) * 360 * rawDt; s.y += (dy / d) * 360 * rawDt; }
          }
          if (Math.hypot(s.x - player.x, s.y - (player.y - 20)) < 32) {
            shards.splice(i, 1);
            curCombo = Math.min(10, curCombo + 1);
            if (curCombo > maxCombo) maxCombo = curCombo;
            comboDecay = 3.8;
            const pts = 35 * curCombo;
            curScore += pts;
            setCombo(curCombo);
            floats.push({ x: s.x, y: s.y - 10, text: `+${pts} x${curCombo}`, color: '#38bdf8', life: 0.9 });
            sfx(480 + curCombo * 48, 0.09, 'sine');
          }
        }

        // Smash Power-Up Orbs!
        for (let i = orbs.length - 1; i >= 0; i--) {
          const o = orbs[i];
          o.life -= rawDt;
          if (o.life <= 0) { orbs.splice(i, 1); continue; }
          if (Math.hypot(o.x - player.x, o.y - (player.y - 20)) < 34) {
            orbs.splice(i, 1);
            hitStop = 0.05;
            shake = 7;
            sfx(680, 0.18, 'triangle', 1020);
            if (o.kind === 'shield') {
              player.shield = true;
              floats.push({ x: o.x, y: o.y, text: '🛡️ SHIELD ON!', color: '#34d399', life: 1.2 });
            } else if (o.kind === 'slowmo') {
              player.slowmoTimer = 5.5;
              floats.push({ x: o.x, y: o.y, text: '⏱️ SLOW-MO!', color: '#a855f7', life: 1.2 });
            } else if (o.kind === 'magnet') {
              player.magnetTimer = 7.0;
              floats.push({ x: o.x, y: o.y, text: '🧲 MAGNET!', color: '#fbbf24', life: 1.2 });
            } else {
              const cleared = hazards.length;
              hazards.length = 0;
              curScore += cleared * 30 + 100;
              floats.push({ x: o.x, y: o.y, text: `💥 PULSE CLEAR +${cleared * 30 + 100}!`, color: '#f472b6', life: 1.4 });
            }
          }
        }

        // Update Hazards & Collisions
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.x += hz.vx * dt;
          hz.y += hz.vy * dt;
          if (hz.x < -50 || hz.x > W + 50 || hz.y < -50 || hz.y > H + 50) {
            hazards.splice(i, 1);
            continue;
          }
          if (player.invuln <= 0 && Math.hypot(hz.x - player.x, hz.y - (player.y - 18)) < hz.r + 17) {
            hazards.splice(i, 1);
            if (player.shield) {
              player.shield = false;
              player.invuln = 1.1;
              shake = 10;
              floats.push({ x: player.x, y: player.y - 36, text: '🛡️ SHIELD SAVED!', color: '#34d399', life: 1.1 });
              sfx(320, 0.16, 'triangle', 180);
            } else {
              shake = 14;
              finishRun();
              break;
            }
          }
        }

        // Update Sweeping Lasers
        for (let i = lasers.length - 1; i >= 0; i--) {
          const ls = lasers[i];
          if (ls.warnTimer > 0) {
            ls.warnTimer -= dt;
          } else {
            ls.activeTimer -= dt;
            if (player.invuln <= 0 && Math.abs(player.y - 18 - ls.y) < 16) {
              if (player.shield) {
                player.shield = false;
                player.invuln = 1.1;
                shake = 9;
              } else {
                finishRun();
                break;
              }
            }
            if (ls.activeTimer <= 0) lasers.splice(i, 1);
          }
        }

        setScore(Math.round(curScore));
      }

      // Decay Trails & Floats
      for (let i = trails.length - 1; i >= 0; i--) {
        trails[i].life -= rawDt;
        if (trails[i].life <= 0) trails.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        floats[i].life -= rawDt;
        floats[i].y -= 36 * rawDt;
        if (floats[i].life <= 0) floats.splice(i, 1);
      }

      // ================= RENDER NEON CRT VIEWPORT =================
      ctx!.save();
      if (shake > 0) {
        ctx!.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }
      const bg = ctx!.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a0720');
      bg.addColorStop(1, '#140f3b');
      ctx!.fillStyle = bg;
      ctx!.fillRect(0, 0, W, H);

      // Subtle CRT grid
      ctx!.strokeStyle = player.slowmoTimer > 0 ? 'rgba(168, 85, 247, 0.22)' : 'rgba(56, 189, 248, 0.11)';
      ctx!.lineWidth = 1;
      for (let x = 0; x < W; x += 45) { ctx!.beginPath(); ctx!.moveTo(x, 0); ctx!.lineTo(x, H); ctx!.stroke(); }
      for (let y = 0; y < H; y += 45) { ctx!.beginPath(); ctx!.moveTo(0, y); ctx!.lineTo(W, y); ctx!.stroke(); }

      // Player motion trail
      for (const tr of trails) {
        ctx!.fillStyle = `rgba(56, 189, 248, ${(tr.life * 1.4).toFixed(2)})`;
        ctx!.beginPath();
        ctx!.arc(tr.x, tr.y, 10 * (tr.life / 0.24), 0, Math.PI * 2);
        ctx!.fill();
      }

      // Shards
      for (const s of shards) {
        const pulse = Math.sin(s.phase) * 2.5;
        ctx!.save();
        ctx!.translate(s.x, s.y);
        ctx!.rotate(s.phase * 0.4);
        ctx!.fillStyle = '#38bdf8';
        ctx!.strokeStyle = '#fef08a';
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.moveTo(0, -s.r - pulse);
        ctx!.lineTo(s.r * 0.75, 0);
        ctx!.lineTo(0, s.r + pulse);
        ctx!.lineTo(-s.r * 0.75, 0);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();
        ctx!.restore();
      }

      // Power-Up Orbs
      for (const o of orbs) {
        const col = o.kind === 'shield' ? '#34d399' : o.kind === 'slowmo' ? '#a855f7' : o.kind === 'magnet' ? '#fbbf24' : '#f472b6';
        ctx!.fillStyle = col;
        ctx!.strokeStyle = '#ffffff';
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.arc(o.x, o.y, 15, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#0f172a';
        ctx!.font = '900 10px Inter, sans-serif';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText(o.kind === 'shield' ? 'SHD' : o.kind === 'slowmo' ? 'SLO' : o.kind === 'magnet' ? 'MAG' : 'EMP', o.x, o.y);
      }

      // Mini-Boss Glitch Core
      if (bossActive) {
        ctx!.fillStyle = '#e11d48';
        ctx!.strokeStyle = '#fef08a';
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.roundRect(bossX - 38, 28, 76, 44, 10);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = '#fff';
        ctx!.font = '900 11px Inter, sans-serif';
        ctx!.textAlign = 'center';
        ctx!.fillText(`BOSS ${Math.ceil(bossTimer)}s`, bossX, 54);
      }

      // Sweeping Lasers
      for (const ls of lasers) {
        if (ls.warnTimer > 0) {
          ctx!.strokeStyle = 'rgba(244, 63, 94, 0.75)';
          ctx!.lineWidth = 2;
          ctx!.setLineDash([10, 8]);
          ctx!.beginPath(); ctx!.moveTo(0, ls.y); ctx!.lineTo(W, ls.y); ctx!.stroke();
          ctx!.setLineDash([]);
        } else {
          ctx!.fillStyle = 'rgba(244, 63, 94, 0.85)';
          ctx!.fillRect(0, ls.y - 10, W, 20);
          ctx!.fillStyle = '#ffffff';
          ctx!.fillRect(0, ls.y - 3, W, 6);
        }
      }

      // Hazards
      for (const hz of hazards) {
        ctx!.fillStyle = hz.color;
        ctx!.strokeStyle = '#fef08a';
        ctx!.lineWidth = 1.6;
        ctx!.beginPath();
        ctx!.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
      }

      // PLAYER DECKED-OUT SPRITE (WITH ALL 5 EQUIPPED VISUAL GEAR SLOTS!)
      const loadout = getSpriteLoadout(sprite.id, readEconomy());
      if (player.shield) {
        ctx!.strokeStyle = '#34d399';
        ctx!.lineWidth = 2.8;
        ctx!.beginPath();
        ctx!.arc(player.x, player.y - 22, 34, 0, Math.PI * 2);
        ctx!.stroke();
      }
      drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
        x: player.x,
        y: player.y + 8,
        size: 58,
        facing: player.facing,
        elapsed,
        walkPhase: player.walkPhase,
        moving: Math.hypot(player.vx, player.vy) > 10,
        loadout,
      });

      // Floating Combo Texts
      for (const f of floats) {
        ctx!.save();
        ctx!.globalAlpha = Math.min(1, f.life);
        ctx!.fillStyle = f.color;
        ctx!.font = '900 15px "Plus Jakarta Sans", sans-serif';
        ctx!.textAlign = 'center';
        ctx!.fillText(f.text, f.x, f.y);
        ctx!.restore();
      }

      // Subtle CRT scanlines overlay
      ctx!.fillStyle = 'rgba(0, 0, 0, 0.14)';
      for (let sy = 0; sy < H; sy += 4) ctx!.fillRect(0, sy, W, 1.2);
      ctx!.restore();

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

  const crtBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && (x.def.metric === 'crt_combo' || x.def.metric === 'crt_score'));
  const totalBoxes = getTotalUnopenedBoxes(economy);

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl">
      {/* Top Neon CRT HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-300/20 bg-[#191642] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-extrabold">
          <span className="font-display text-sm text-cyan-300">CRT OVERLOAD</span>
          <span className="rounded-lg bg-[#0e0b26] px-2.5 py-1 tabular-nums text-white">Score: {score}</span>
          <span className="rounded-lg bg-amber-400/15 px-2.5 py-1 tabular-nums text-amber-300">x{combo}</span>
          <span className="rounded-lg bg-pink-500/15 px-2.5 py-1 tabular-nums text-pink-200">Wave {wave}</span>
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

      {/* Curved CRT Bezel Game Frame */}
      <div className="relative aspect-video w-full bg-[#070516] p-2 sm:p-3">
        <div className="relative h-full w-full overflow-hidden rounded-2xl border-4 border-indigo-400/35 shadow-[inset_0_0_40px_rgba(56,189,248,0.25)]">
          <canvas
            ref={canvasRef}
            width={900}
            height={506}
            className="block h-full w-full touch-none"
            aria-label="CRT Overload HTML5 Canvas Game"
          />

          {/* Ready Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09071d]/80 p-4 text-center backdrop-blur-sm">
              <span className="rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-cyan-200">
                Decked-Out Sprite Arena
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-white">CRT OVERLOAD</h2>
              <p className="mt-1 max-w-md text-xs text-indigo-100/85">
                Move with WASD / Arrows or Mouse/Touch Drag. Grab Data Shards for x10 combos, smash Power Orbs (Shield, Slow-Mo, Magnet, Pulse), and survive Mini-Boss waves!
              </p>
              <button type="button" onClick={startRun} className="btn-arcade btn-arcade-mint mt-5 rounded-2xl px-7 py-3 text-sm">
                <Play className="h-4 w-4" />
                <span>Play Now</span>
              </button>
            </div>
          )}

          {/* Post-Game Reward Loop Overlay */}
          {phase === 'gameover' && summary && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#08061a]/88 p-4 backdrop-blur-md">
              <div className="w-full max-w-md rounded-3xl border-2 border-cyan-400/50 bg-[#141038] p-5 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-300" />
                  <h3 className="font-display text-2xl font-extrabold text-white">Run Complete!</h3>
                  {summary.isNewBest && (
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">NEW BEST!</span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-[#0d0a24] p-2.5">
                    <div className="text-[10px] font-bold text-indigo-300">Score</div>
                    <div className="font-display text-lg font-extrabold text-white">{summary.score}</div>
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

                {crtBounties.length > 0 && (
                  <div className="mt-2.5 space-y-1 text-left text-[11px]">
                    {crtBounties.map(({ active, def }) => def && (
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
                    <span>Play Again</span>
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
      </div>

      <LootBoxModal open={lootOpen} onClose={() => setLootOpen(false)} />
      <SpriteWardrobeModal open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} onOpenLootBoxes={() => setLootOpen(true)} />
    </div>
  );
}
