import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Flame,
  Gift,
  Hammer,
  Heart,
  Maximize2,
  Moon,
  Play,
  RotateCcw,
  Shield,
  Shirt,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { ARCADE_SPRITES, FEATURED_HERO_ROSTER, getSpriteById, getSpriteSvgDataUri, type ArcadeSprite } from '../lib/sprites';
import { GEAR_RARITY_META, computeSpriteGearStats, drawArticulatedSpriteWithGear } from '../lib/spriteGear';
import {
  BOUNTY_POOL,
  ECONOMY_EVENT,
  OUTPOST_UPGRADES,
  SUPPLY_META,
  buyOutpostUpgrade,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  getUpgradeCost,
  grantBossEncounterLoot,
  readEconomy,
  recordArcadeRun,
  type ArcadeEconomyState,
  type BossLootResult,
  type GameRunSummary,
  type OutpostUpgradeId,
} from '../lib/arcadeEconomy';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import LootBoxModal from './LootBoxModal';
import SpriteWardrobeModal from './SpriteWardrobeModal';

type StructureKind = 'barricade' | 'turret' | 'beacon' | 'generator';
type ZombieKind = 'shambler' | 'runner' | 'brute' | 'boss_juggernaut' | 'boss_spore';

interface BuildPad {
  id: number;
  x: number;
  y: number;
  kind: StructureKind | null;
  level: number;
  hp: number;
  maxHp: number;
  fireCd: number;
}

interface LootCrate {
  id: number;
  x: number;
  y: number;
  isCar: boolean;
  wood: number;
  scrap: number;
  hasMedkit: boolean;
}

interface StrandedSprite {
  id: string;
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  x: number;
  y: number;
}

interface SquadMember {
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  x: number;
  y: number;
  angle: number;
  fireCd: number;
  facing: 1 | -1;
}

interface Zombie {
  id: number;
  kind: ZombieKind;
  bossName?: string;
  summonCd?: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  r: number;
  hitFlash: number;
}

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  dmg: number;
  life: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export default function DeadblockOutpostGame() {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'dawn_break' | 'gameover'>('ready');
  const [dayNum, setDayNum] = useState(1);
  const [isNight, setIsNight] = useState(false);
  const [phaseTimer, setPhaseTimer] = useState(45);
  const [hp, setHp] = useState(100);
  const [maxHp, setMaxHp] = useState(100);
  const [baseHp, setBaseHp] = useState(200);
  const [wood, setWood] = useState(25);
  const [scrap, setScrap] = useState(20);
  const [squadCount, setSquadCount] = useState(0);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [summary, setSummary] = useState<GameRunSummary | null>(null);
  const [siegeLoot, setSiegeLoot] = useState<BossLootResult | null>(null);
  const [siegeBossName, setSiegeBossName] = useState('');
  const [techOpen, setTechOpen] = useState(false);
  const [techMsg, setTechMsg] = useState('');
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [lootOpen, setLootOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [runSeed, setRunSeed] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const phaseRef = useRef(phase);
  const actionsRef = useRef<{
    buildStructure: (kind: StructureKind) => void;
    startNextDay: () => void;
    extractNow: () => void;
    skipToNight: () => void;
  }>({
    buildStructure: () => {},
    startNextDay: () => {},
    extractNow: () => {},
    skipToNight: () => {},
  });

  mutedRef.current = muted;
  phaseRef.current = phase;

  useEffect(() => {
    const sync = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    sync();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      audioRef.current?.close().catch(() => {});
    };
  }, []);

  function handleBuyTech(id: OutpostUpgradeId, useTokens = false) {
    const res = buyOutpostUpgrade(id, useTokens);
    setEconomy(res.economy);
    setWallet(res.wallet);
    if (res.ok) {
      setTechMsg('Base Tech upgraded!');
      sfx(784, 0.14, 'triangle', 1046);
    } else {
      setTechMsg(res.reason || 'Not enough resources');
    }
    window.setTimeout(() => setTechMsg(''), 2200);
  }

  function sfx(freq: number, dur = 0.09, type: OscillatorType = 'triangle', endFreq?: number) {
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
      g.gain.setValueAtTime(0.048, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  function startRun() {
    const econ = readEconomy();
    const tech = econ.outpostUpgrades;
    setSummary(null);
    setSiegeLoot(null);
    setSiegeBossName('');
    setTechOpen(false);
    setDayNum(1);
    setIsNight(false);
    setPhaseTimer(45);
    setWood(25 + tech.supplies * 15);
    setScrap(20 + tech.supplies * 10);
    setBaseHp(Math.round(200 * (1 + tech.armor * 0.35)));
    setSquadCount(0);
    setScore(0);
    setPhase('playing');
    setRunSeed((n) => n + 1);
    sfx(440, 0.14, 'triangle', 660);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const wallet = readWallet();
    const econ = readEconomy();
    const sprite =
      getSpriteById(wallet.equippedSpriteId) ??
      getSpriteById(Object.keys(wallet.unlocked)[0]) ??
      ARCADE_SPRITES[0];
    const loadout = getSpriteLoadout(sprite.id, econ);
    const gearStats = computeSpriteGearStats(loadout);
    const tech = econ.outpostUpgrades;
    const armorMult = 1 + tech.armor * 0.35;
    const turretRateMult = 1 + tech.turret * 0.2;
    const squadDmgMult = 1 + tech.squad * 0.22;
    const scavengeMult = 1 + tech.scavenge * 0.2;
    const spriteImg = new Image();
    spriteImg.src = getSpriteSvgDataUri(sprite);

    const W = 900;
    const H = 506;
    const cx = W / 2;
    const cy = H / 2;

    const initMaxHp = 100 + gearStats.defense * 2;
    setMaxHp(initMaxHp);
    setHp(initMaxHp);

    const keys = new Set<string>();
    const pointer = { active: false, x: cx, y: cy };

    // 6 Glowing Build Pads forming a defensive ring around the central Base Campfire!
    const pads: BuildPad[] = [
      { id: 0, x: cx - 105, y: cy - 68, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0 },
      { id: 1, x: cx + 105, y: cy - 68, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0 },
      { id: 2, x: cx - 125, y: cy + 6, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0 },
      { id: 3, x: cx + 125, y: cy + 6, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0 },
      { id: 4, x: cx - 95, y: cy + 82, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0 },
      { id: 5, x: cx + 95, y: cy + 82, kind: null, level: 0, hp: 0, maxHp: 0, fireCd: 0 },
    ];

    const crates: LootCrate[] = [];
    const stranded: StrandedSprite[] = [];
    const squad: SquadMember[] = [];
    const zombies: Zombie[] = [];
    const shots: Shot[] = [];
    const popups: Popup[] = [];

    const player = {
      x: cx,
      y: cy + 44,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      hp: initMaxHp,
      maxHp: initMaxHp,
      speed: 230 * (1 + gearStats.speedPct / 100),
      armorPct: Math.min(0.45, gearStats.defense * 0.006),
      fireCd: 0,
      invuln: 0,
      walkPhase: 0,
    };

    let curDay = 1;
    let nightMode = false;
    let timer = 45;
    let curWood = 25 + tech.supplies * 15;
    let curScrap = 20 + tech.supplies * 10;
    let curBaseHp = Math.round(200 * armorMult);
    let curScore = 0;
    let nightsCleared = 0;
    let builtCount = 0;
    let siegeBossDefeatedThisNight = false;
    let activeSiegeBossName = '';
    let rescuedNames: string[] = [];
    let spawnCd = 1.2;
    let zombieIdSeq = 1;
    let elapsed = 0;
    let lastTime = performance.now();
    let raf = 0;

    function populateDayLootAndSurvivors(day: number) {
      crates.length = 0;
      stranded.length = 0;
      // Spawn 6 outer ruined-block supply crates & abandoned cars
      const spots = [
        [95, 95], [795, 92], [115, 420], [785, 418],
        [450, 68], [450, 444], [190, 250], [715, 250],
      ];
      spots.slice(0, 6).forEach(([sx, sy], idx) => {
        crates.push({
          id: Date.now() + idx,
          x: sx + (Math.random() - 0.5) * 36,
          y: sy + (Math.random() - 0.5) * 26,
          isCar: idx % 2 === 1,
          wood: Math.round((10 + day * 3) * (1 + gearStats.miningPct / 100) * scavengeMult),
          scrap: Math.round((8 + day * 3) * (1 + gearStats.miningPct / 100) * scavengeMult),
          hasMedkit: idx === 0 || idx === 4,
        });
      });

      // Spawn 1–2 Stranded Hero Sprites calling 🆘!
      const rescueCount = Math.min(2, 1 + (day % 2));
      for (let r = 0; r < rescueCount; r++) {
        const pick = FEATURED_HERO_ROSTER[Math.floor(Math.random() * FEATURED_HERO_ROSTER.length)] ?? ARCADE_SPRITES[0];
        const img = new Image();
        img.src = getSpriteSvgDataUri(pick);
        const angle = Math.random() * Math.PI * 2;
        stranded.push({
          id: `${pick.id}-${day}-${r}`,
          sprite: pick,
          img,
          x: Math.max(70, Math.min(W - 70, cx + Math.cos(angle) * 320)),
          y: Math.max(70, Math.min(H - 70, cy + Math.sin(angle) * 185)),
        });
      }
    }

    populateDayLootAndSurvivors(1);

    function finishRun() {
      if (phaseRef.current === 'gameover') return;
      phaseRef.current = 'gameover';
      const res = recordArcadeRun({
        gameId: 'deadblock-outpost',
        score: Math.round(curScore + nightsCleared * 260 + rescuedNames.length * 120),
        nightsSurvived: nightsCleared,
        spritesRescued: rescuedNames.length,
        rescuedNames,
        structuresBuilt: builtCount,
      });
      setSummary(res);
      setEconomy(res.economy);
      setPhase('gameover');
    }

    function buildStructure(kind: StructureKind) {
      if (phaseRef.current !== 'playing') return;
      const costWood = kind === 'barricade' ? 15 : kind === 'beacon' ? 15 : 0;
      const costScrap = kind === 'turret' ? 20 : kind === 'beacon' ? 10 : kind === 'generator' ? 25 : 0;
      if (curWood < costWood || curScrap < costScrap) {
        popups.push({ x: player.x, y: player.y - 28, text: 'NEED MORE LOOT!', color: '#fb7185', life: 0.9 });
        return;
      }

      // Find nearest empty pad (or nearest upgradeable barricade)
      const candidates = pads
        .filter((p) => p.kind === null || (kind === 'barricade' && p.kind === 'barricade' && p.level === 1))
        .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
      const pad = candidates[0];
      if (!pad) {
        popups.push({ x: player.x, y: player.y - 28, text: 'ALL PADS FULL!', color: '#fbbf24', life: 0.9 });
        return;
      }

      curWood -= costWood;
      curScrap -= costScrap;
      setWood(curWood);
      setScrap(curScrap);

      if (pad.kind === 'barricade' && kind === 'barricade') {
        pad.level = 2;
        pad.maxHp = Math.round(220 * armorMult);
        pad.hp = pad.maxHp;
        popups.push({ x: pad.x, y: pad.y - 22, text: 'STEEL BARRICADE!', color: '#38bdf8', life: 1.1 });
      } else {
        pad.kind = kind;
        pad.level = 1;
        pad.maxHp = Math.round((kind === 'barricade' ? 130 : 90) * armorMult);
        pad.hp = pad.maxHp;
        pad.fireCd = 0;
        popups.push({ x: pad.x, y: pad.y - 22, text: `BUILT ${kind.toUpperCase()}!`, color: '#34d399', life: 1.1 });
      }
      builtCount += 1;
      curScore += 80;
      setScore(Math.round(curScore));
      sfx(520, 0.12, 'triangle', 760);
    }

    function startNextDay() {
      curDay += 1;
      nightMode = false;
      timer = 45;
      setDayNum(curDay);
      setIsNight(false);
      setPhaseTimer(45);
      // Supply Generators produce dawn bonus resources!
      const gens = pads.filter((p) => p.kind === 'generator').length;
      if (gens > 0) {
        curWood += gens * 12;
        curScrap += gens * 12;
        setWood(curWood);
        setScrap(curScrap);
      }
      // Heal squad & player slightly at dawn
      player.hp = Math.min(player.maxHp, player.hp + 30 + Math.round(gearStats.warmth * 0.4));
      setHp(Math.round(player.hp));
      populateDayLootAndSurvivors(curDay);
      setPhase('playing');
      sfx(580, 0.16, 'sine', 880);
    }

    actionsRef.current = {
      buildStructure,
      startNextDay,
      extractNow: finishRun,
      skipToNight: () => {
        if (!nightMode && phaseRef.current === 'playing') {
          timer = 0.1;
        }
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (phaseRef.current === 'playing') e.preventDefault();
      }
      if (e.key === '1') buildStructure('barricade');
      else if (e.key === '2') buildStructure('turret');
      else if (e.key === '3') buildStructure('beacon');
      else if (e.key === '4') buildStructure('generator');
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const getPos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return { x: ((clientX - rect.left) / rect.width) * W, y: ((clientY - rect.top) / rect.height) * H };
    };
    const onPointerDown = (e: PointerEvent) => {
      pointer.active = true;
      const p = getPos(e.clientX, e.clientY);
      pointer.x = p.x; pointer.y = p.y;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointer.active) return;
      const p = getPos(e.clientX, e.clientY);
      pointer.x = p.x; pointer.y = p.y;
    };
    const onPointerUp = () => { pointer.active = false; };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    function loop(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (phaseRef.current === 'playing') {
        elapsed += dt;
        timer -= dt;
        setPhaseTimer(Math.max(0, Math.ceil(timer)));

        // Day -> Night / Night -> Dawn Transitions!
        if (timer <= 0) {
          if (!nightMode) {
            nightMode = true;
            siegeBossDefeatedThisNight = false;
            activeSiegeBossName = '';
            timer = 26 + curDay * 4;
            setIsNight(true);
            setSiegeLoot(null);
            // Every 3rd Night spawns an APEX SIEGE BOSS!
            if (curDay % 3 === 0) {
              const isSpore = curDay >= 6 && (curDay / 3) % 2 === 0;
              const bName = isSpore ? 'Spore Titan' : 'Juggernaut Brute';
              activeSiegeBossName = bName;
              const bHp = 480 + curDay * 110;
              zombies.push({
                id: zombieIdSeq++,
                kind: isSpore ? 'boss_spore' : 'boss_juggernaut',
                bossName: bName,
                summonCd: 4.5,
                x: W + 24,
                y: cy,
                hp: bHp,
                maxHp: bHp,
                speed: isSpore ? 40 : 46,
                r: 32,
                hitFlash: 0,
              });
              popups.push({ x: cx, y: 112, text: `⚠️ APEX SIEGE: ${bName.toUpperCase()}!`, color: '#f43f5e', life: 2.6 });
              sfx(110, 0.45, 'sawtooth', 75);
            } else {
              popups.push({ x: cx, y: 120, text: `🌙 NIGHT ${curDay} — HOLD THE LINE!`, color: '#f59e0b', life: 2.0 });
              sfx(180, 0.35, 'sawtooth', 120);
            }
          } else {
            // Survived the Night!!
            zombies.length = 0;
            nightsCleared += 1;
            curScore += 320 * curDay;
            setScore(Math.round(curScore));
            if (curDay % 3 === 0 && !siegeBossDefeatedThisNight) {
              const bName = activeSiegeBossName || 'Apex Siege Boss';
              setSiegeBossName(bName);
              const loot = grantBossEncounterLoot('deadblock-outpost', bName, Math.max(1, Math.floor(curDay / 3)));
              setSiegeLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
            }
            setPhase('dawn_break');
            sfx(523, 0.16, 'triangle', 1046);
          }
        }

        if (player.invuln > 0) player.invuln -= dt;

        // Movement
        let mx = 0, my = 0;
        if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
        if (keys.has('arrowright') || keys.has('d')) mx += 1;
        if (keys.has('arrowup') || keys.has('w')) my -= 1;
        if (keys.has('arrowdown') || keys.has('s')) my += 1;

        if (mx !== 0 || my !== 0) {
          const d = Math.hypot(mx, my) || 1;
          player.vx = (mx / d) * player.speed;
          player.vy = (my / d) * player.speed;
        } else if (pointer.active) {
          const dx = pointer.x - player.x, dy = pointer.y - player.y, d = Math.hypot(dx, dy);
          if (d > 14) { player.vx = (dx / d) * player.speed; player.vy = (dy / d) * player.speed; }
          else { player.vx *= 0.6; player.vy *= 0.6; }
        } else {
          player.vx *= 0.78; player.vy *= 0.78;
        }
        player.x = Math.max(36, Math.min(W - 36, player.x + player.vx * dt));
        player.y = Math.max(40, Math.min(H - 36, player.y + player.vy * dt));
        if (Math.abs(player.vx) > 8) player.facing = player.vx >= 0 ? 1 : -1;
        player.walkPhase += dt * (Math.hypot(player.vx, player.vy) > 12 ? 15 : 3);

        // Warmth Beacon + Base Campfire gentle night regen
        const beaconCount = pads.filter((p) => p.kind === 'beacon').length;
        if (Math.hypot(player.x - cx, player.y - cy) < 120 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + (3 + beaconCount * 4 + gearStats.warmth * 0.12) * dt);
          setHp(Math.round(player.hp));
        }

        // Scavenge Crates & Abandoned Cars!
        for (let i = crates.length - 1; i >= 0; i--) {
          const cr = crates[i];
          if (Math.hypot(player.x - cr.x, player.y - cr.y) < 38) {
            crates.splice(i, 1);
            curWood += cr.wood;
            curScrap += cr.scrap;
            curScore += 55;
            setWood(curWood);
            setScrap(curScrap);
            setScore(Math.round(curScore));
            if (cr.hasMedkit) {
              player.hp = Math.min(player.maxHp, player.hp + 25);
              setHp(Math.round(player.hp));
            }
            popups.push({ x: cr.x, y: cr.y - 16, text: `+${cr.wood}W +${cr.scrap}S`, color: '#fbbf24', life: 1.1 });
            sfx(620, 0.1, 'triangle', 840);
          }
        }

        // Rescue Stranded Sprites (`🆘`) -> Immediately join Survivor Squad!
        for (let i = stranded.length - 1; i >= 0; i--) {
          const st = stranded[i];
          if (Math.hypot(player.x - st.x, player.y - st.y) < 42) {
            stranded.splice(i, 1);
            squad.push({
              sprite: st.sprite,
              img: st.img,
              x: st.x,
              y: st.y,
              angle: (squad.length * Math.PI * 2) / 5,
              fireCd: 0.4,
              facing: 1,
            });
            rescuedNames.push(st.sprite.name);
            setSquadCount(squad.length);
            curScore += 140;
            setScore(Math.round(curScore));
            popups.push({ x: st.x, y: st.y - 26, text: `RESCUED ${st.sprite.name}!`, color: '#34d399', life: 1.5 });
            sfx(523, 0.14, 'sine', 880);
          }
        }

        // Player Auto-Shoot Nearest Zombie!
        player.fireCd -= dt;
        if (player.fireCd <= 0 && zombies.length > 0) {
          const target = [...zombies].sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
          if (Math.hypot(target.x - player.x, target.y - player.y) < 340) {
            player.fireCd = 0.34;
            const ang = Math.atan2(target.y - player.y, target.x - player.x);
            shots.push({
              x: player.x, y: player.y - 10,
              vx: Math.cos(ang) * 480, vy: Math.sin(ang) * 480,
              color: '#fde047', dmg: 22 + Math.floor(gearStats.defense * 0.3), life: 0.85,
            });
            sfx(420, 0.05, 'triangle', 260);
          }
        }

        // Rescued Squad Patrol, Shoot Zombies & Repair Barricades!
        squad.forEach((m, idx) => {
          m.angle += dt * 0.7;
          const tx = cx + Math.cos(m.angle + idx) * 76;
          const ty = cy + Math.sin(m.angle + idx) * 60;
          const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1;
          if (d > 8) { m.x += (dx / d) * 145 * dt; m.y += (dy / d) * 145 * dt; m.facing = dx >= 0 ? 1 : -1; }
          // Repair damaged barricades passively!
          const dmgPad = pads.find((p) => p.kind && p.hp < p.maxHp);
          if (dmgPad) dmgPad.hp = Math.min(dmgPad.maxHp, dmgPad.hp + 5 * dt);

          m.fireCd -= dt;
          if (m.fireCd <= 0 && zombies.length > 0) {
            const z = [...zombies].sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
            if (Math.hypot(z.x - m.x, z.y - m.y) < 280) {
              m.fireCd = 0.62;
              const ang = Math.atan2(z.y - m.y, z.x - m.x);
              shots.push({ x: m.x, y: m.y - 10, vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440, color: '#38bdf8', dmg: Math.round(14 * squadDmgMult), life: 0.75 });
            }
          }
        });

        // Auto-Turrets Fire at Incoming Zombies!
        for (const pad of pads) {
          if (pad.kind !== 'turret') continue;
          pad.fireCd -= dt;
          if (pad.fireCd <= 0 && zombies.length > 0) {
            const z = [...zombies].sort((a, b) => Math.hypot(a.x - pad.x, a.y - pad.y) - Math.hypot(b.x - pad.x, b.y - pad.y))[0];
            if (Math.hypot(z.x - pad.x, z.y - pad.y) < 310) {
              pad.fireCd = Math.max(0.18, 0.42 / turretRateMult);
              const ang = Math.atan2(z.y - pad.y, z.x - pad.x);
              shots.push({ x: pad.x, y: pad.y - 8, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, color: '#34d399', dmg: Math.round(18 * (1 + tech.turret * 0.12)), life: 0.7 });
              sfx(680, 0.04, 'sine', 420);
            }
          }
        }

        // Night Zombie Spawner (Shamblers, Fast Runners, Heavy Brutes!)
        if (nightMode) {
          spawnCd -= dt;
          if (spawnCd <= 0) {
            spawnCd = Math.max(0.42, 1.35 - curDay * 0.14);
            const edge = Math.floor(Math.random() * 4);
            const zx = edge === 0 ? Math.random() * W : edge === 1 ? W + 16 : edge === 2 ? Math.random() * W : -16;
            const zy = edge === 0 ? -16 : edge === 1 ? Math.random() * H : edge === 2 ? H + 16 : Math.random() * H;
            const roll = Math.random();
            const kind: ZombieKind = curDay >= 2 && roll < 0.2 ? 'brute' : roll < 0.52 ? 'runner' : 'shambler';
            zombies.push({
              id: zombieIdSeq++,
              kind,
              x: zx, y: zy,
              hp: kind === 'brute' ? 110 + curDay * 25 : kind === 'runner' ? 32 + curDay * 8 : 48 + curDay * 12,
              maxHp: kind === 'brute' ? 110 + curDay * 25 : kind === 'runner' ? 32 + curDay * 8 : 48 + curDay * 12,
              speed: kind === 'runner' ? 118 : kind === 'brute' ? 54 : 74,
              r: kind === 'brute' ? 22 : kind === 'runner' ? 13 : 15,
              hitFlash: 0,
            });
          }
        }

        // Update Zombies
        for (let i = zombies.length - 1; i >= 0; i--) {
          const z = zombies[i];
          if (z.hitFlash > 0) z.hitFlash -= dt;
          const dx = cx - z.x, dy = cy - z.y, dBase = Math.hypot(dx, dy) || 1;

          const isSiegeBoss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';
          if (z.kind === 'boss_spore') {
            z.summonCd = (z.summonCd ?? 4.5) - dt;
            if (z.summonCd <= 0) {
              z.summonCd = 5.5;
              for (const oy of [-28, 28]) {
                zombies.push({
                  id: zombieIdSeq++, kind: 'runner', x: z.x - 12, y: z.y + oy,
                  hp: 28 + curDay * 6, maxHp: 28 + curDay * 6, speed: 122, r: 13, hitFlash: 0,
                });
              }
              popups.push({ x: z.x, y: z.y - 36, text: 'SPORE SWARM!', color: '#4ade80', life: 1.1 });
            }
          }

          // Blocked by Barricade / Structure!
          const blockingPad = pads.find((p) => p.kind && Math.hypot(p.x - z.x, p.y - z.y) < z.r + 22);
          if (blockingPad) {
            blockingPad.hp -= (isSiegeBoss ? 40 : z.kind === 'brute' ? 24 : 14) * dt;
            if (blockingPad.hp <= 0) {
              blockingPad.kind = null; blockingPad.level = 0;
              popups.push({ x: blockingPad.x, y: blockingPad.y, text: 'BREACHED!', color: '#fb7185', life: 1.0 });
            }
          } else {
            z.x += (dx / dBase) * z.speed * dt;
            z.y += (dy / dBase) * z.speed * dt;
          }

          // Hit Player
          if (player.invuln <= 0 && Math.hypot(player.x - z.x, player.y - z.y) < z.r + 18) {
            const taken = Math.max(3, Math.round((isSiegeBoss ? 22 : 12) * (1 - player.armorPct)));
            player.hp -= taken; player.invuln = 0.6;
            setHp(Math.max(0, Math.round(player.hp)));
            if (player.hp <= 0) { finishRun(); break; }
          }

          // Hit Base Campfire
          if (dBase < 34) {
            curBaseHp -= (isSiegeBoss ? 36 : z.kind === 'brute' ? 24 : 14) * dt;
            setBaseHp(Math.max(0, Math.round(curBaseHp)));
            if (curBaseHp <= 0) { finishRun(); break; }
          }

          if (z.hp <= 0) {
            zombies.splice(i, 1);
            curScore += isSiegeBoss ? 420 : z.kind === 'brute' ? 65 : 25;
            setScore(Math.round(curScore));
            if (isSiegeBoss) {
              siegeBossDefeatedThisNight = true;
              const bName = z.bossName || 'Apex Siege Boss';
              setSiegeBossName(bName);
              const loot = grantBossEncounterLoot('deadblock-outpost', bName, Math.max(1, Math.floor(curDay / 3)));
              setSiegeLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
              popups.push({ x: z.x, y: z.y - 34, text: `👑 ${bName.toUpperCase()} SLAIN! AIR-DROP!`, color: '#fbbf24', life: 2.2 });
              sfx(523, 0.24, 'triangle', 1046);
            }
          }
        }

        // Update Shots
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.life <= 0) { shots.splice(i, 1); continue; }
          for (const z of zombies) {
            if (Math.hypot(z.x - s.x, z.y - s.y) < z.r + 7) {
              z.hp -= s.dmg; z.hitFlash = 0.14;
              shots.splice(i, 1);
              break;
            }
          }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 28 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // ================= RENDER DEADBLOCK OUTPOST =================
      ctx!.fillStyle = nightMode ? '#141724' : '#283142';
      ctx!.fillRect(0, 0, W, H);
      // Ruined City Asphalt Grid
      ctx!.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx!.lineWidth = 1.5;
      for (let x = 0; x < W; x += 75) { ctx!.beginPath(); ctx!.moveTo(x, 0); ctx!.lineTo(x, H); ctx!.stroke(); }
      for (let y = 0; y < H; y += 75) { ctx!.beginPath(); ctx!.moveTo(0, y); ctx!.lineTo(W, y); ctx!.stroke(); }

      // Central Outpost Perimeter Circle
      ctx!.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx!.lineWidth = 2;
      ctx!.setLineDash([8, 6]);
      ctx!.beginPath(); ctx!.arc(cx, cy, 138, 0, Math.PI * 2); ctx!.stroke();
      ctx!.setLineDash([]);

      // Central Base Campfire
      const cg = ctx!.createRadialGradient(cx, cy, 6, cx, cy, nightMode ? 175 : 95);
      cg.addColorStop(0, 'rgba(251, 146, 60, 0.5)');
      cg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx!.fillStyle = cg;
      ctx!.beginPath(); ctx!.arc(cx, cy, nightMode ? 175 : 95, 0, Math.PI * 2); ctx!.fill();
      ctx!.fillStyle = '#f97316';
      ctx!.beginPath(); ctx!.arc(cx, cy, 15 + Math.sin(elapsed * 10) * 2, 0, Math.PI * 2); ctx!.fill();
      ctx!.fillStyle = '#fef08a';
      ctx!.beginPath(); ctx!.arc(cx, cy, 7, 0, Math.PI * 2); ctx!.fill();

      // Build Pads & Constructed Outpost Structures!
      for (const pad of pads) {
        if (!pad.kind) {
          ctx!.strokeStyle = 'rgba(251, 191, 36, 0.45)';
          ctx!.lineWidth = 1.8;
          ctx!.setLineDash([4, 4]);
          ctx!.beginPath(); ctx!.roundRect(pad.x - 18, pad.y - 14, 36, 28, 6); ctx!.stroke();
          ctx!.setLineDash([]);
        } else {
          ctx!.fillStyle =
            pad.kind === 'barricade' ? (pad.level >= 2 ? '#94a3b8' : '#b45309')
              : pad.kind === 'turret' ? '#10b981'
                : pad.kind === 'beacon' ? '#f59e0b'
                  : '#38bdf8';
          ctx!.strokeStyle = '#09071a'; ctx!.lineWidth = 2;
          ctx!.beginPath(); ctx!.roundRect(pad.x - 19, pad.y - 15, 38, 30, 6); ctx!.fill(); ctx!.stroke();
          ctx!.fillStyle = '#0f172a'; ctx!.font = '900 9px Inter, sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText(pad.kind === 'barricade' ? (pad.level >= 2 ? 'STL' : 'BAR') : pad.kind === 'turret' ? 'TUR' : pad.kind === 'beacon' ? 'BCN' : 'GEN', pad.x, pad.y + 3);
          // HP bar
          ctx!.fillStyle = '#0f172a'; ctx!.fillRect(pad.x - 16, pad.y - 22, 32, 4);
          ctx!.fillStyle = '#34d399'; ctx!.fillRect(pad.x - 16, pad.y - 22, 32 * Math.max(0, pad.hp / pad.maxHp), 4);
        }
      }

      // Supply Crates & Abandoned Cars
      for (const cr of crates) {
        ctx!.fillStyle = cr.isCar ? '#475569' : '#d97706';
        ctx!.strokeStyle = '#fef08a'; ctx!.lineWidth = 1.8;
        ctx!.beginPath(); ctx!.roundRect(cr.x - (cr.isCar ? 22 : 14), cr.y - 12, cr.isCar ? 44 : 28, 24, 5); ctx!.fill(); ctx!.stroke();
      }

      // Stranded Sprites Calling 🆘!
      for (const st of stranded) {
        if (st.img.complete && st.img.naturalWidth > 0) {
          ctx!.drawImage(st.img, st.x - 24, st.y - 38, 48, 48);
        }
        ctx!.fillStyle = '#f43f5e';
        ctx!.beginPath(); ctx!.roundRect(st.x - 18, st.y - 54, 36, 17, 8); ctx!.fill();
        ctx!.fillStyle = '#fff'; ctx!.font = '900 10px Inter, sans-serif'; ctx!.textAlign = 'center';
        ctx!.fillText('🆘', st.x, st.y - 42);
      }

      // Rescued Survivor Squad
      for (const m of squad) {
        if (m.img.complete && m.img.naturalWidth > 0) {
          ctx!.drawImage(m.img, m.x - 22, m.y - 34, 44, 44);
        }
        ctx!.strokeStyle = '#34d399'; ctx!.lineWidth = 2;
        ctx!.beginPath(); ctx!.ellipse(m.x, m.y + 6, 14, 5, 0, 0, Math.PI * 2); ctx!.stroke();
      }

      // Zombies & Apex Siege Bosses (with Top Boss HP Bar + Warning Spotlight!)
      let activeBoss: Zombie | null = null;
      for (const z of zombies) {
        const isBoss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';
        if (isBoss) activeBoss = z;
        ctx!.fillStyle =
          z.hitFlash > 0
            ? '#ffffff'
            : z.kind === 'boss_juggernaut'
              ? '#e11d48'
              : z.kind === 'boss_spore'
                ? '#22c55e'
                : z.kind === 'brute'
                  ? '#9333ea'
                  : z.kind === 'runner'
                    ? '#f59e0b'
                    : '#4ade80';
        ctx!.strokeStyle = isBoss ? '#fef08a' : '#09071a';
        ctx!.lineWidth = isBoss ? 3.5 : 2;
        ctx!.beginPath(); ctx!.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
      }
      if (activeBoss) {
        const bw = 340, bx = W / 2 - bw / 2, by = 14;
        ctx!.fillStyle = 'rgba(20, 8, 18, 0.9)';
        ctx!.strokeStyle = '#f43f5e';
        ctx!.lineWidth = 2;
        ctx!.beginPath(); ctx!.roundRect(bx - 12, by - 2, bw + 24, 34, 10); ctx!.fill(); ctx!.stroke();
        ctx!.fillStyle = '#fef08a'; ctx!.font = '900 11.5px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
        ctx!.fillText(`⚠️ APEX SIEGE BOSS: ${(activeBoss.bossName || 'SIEGE BOSS').toUpperCase()}`, W / 2, by + 11);
        ctx!.fillStyle = '#1e1b4b'; ctx!.fillRect(bx, by + 17, bw, 8);
        ctx!.fillStyle = '#f43f5e'; ctx!.fillRect(bx, by + 17, bw * Math.max(0, activeBoss.hp / activeBoss.maxHp), 8);
      }

      // Shots
      for (const s of shots) {
        ctx!.fillStyle = s.color;
        ctx!.beginPath(); ctx!.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx!.fill();
      }

      // DECKED-OUT PLAYER SPRITE!
      drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
        x: player.x,
        y: player.y + 10,
        size: 56,
        facing: player.facing,
        elapsed,
        walkPhase: player.walkPhase,
        moving: Math.hypot(player.vx, player.vy) > 10,
        loadout,
      });

      // Night Atmosphere Overlay + Flashlight Cone + Warmth Beacon Glow!
      if (nightMode) {
        ctx!.save();
        ctx!.fillStyle = 'rgba(7, 9, 24, 0.42)';
        ctx!.fillRect(0, 0, W, H);
        ctx!.globalCompositeOperation = 'lighter';
        // Flashlight cone from player
        const fl = ctx!.createRadialGradient(player.x, player.y - 10, 12, player.x, player.y - 10, 145);
        fl.addColorStop(0, 'rgba(254, 249, 195, 0.28)');
        fl.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx!.fillStyle = fl;
        ctx!.beginPath(); ctx!.arc(player.x, player.y - 10, 145, 0, Math.PI * 2); ctx!.fill();
        for (const pad of pads) {
          if (pad.kind !== 'beacon') continue;
          const bg = ctx!.createRadialGradient(pad.x, pad.y, 8, pad.x, pad.y, 130);
          bg.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
          bg.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx!.fillStyle = bg;
          ctx!.beginPath(); ctx!.arc(pad.x, pad.y, 130, 0, Math.PI * 2); ctx!.fill();
        }
        ctx!.restore();
      }

      for (const p of popups) {
        ctx!.save(); ctx!.globalAlpha = Math.min(1, p.life); ctx!.fillStyle = p.color;
        ctx!.font = '900 14px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
        ctx!.fillText(p.text, p.x, p.y); ctx!.restore();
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
  }, [runSeed]);

  const dbBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && (x.def.metric === 'deadblock_night' || x.def.metric === 'deadblock_rescue'));
  const totalBoxes = getTotalUnopenedBoxes(economy);

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl border-2 border-amber-500/45">
      {/* Amber & Hazard Survivor Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-[#1c172c] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <span className="font-display text-sm text-amber-400">DEADBLOCK OUTPOST</span>
          <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${isNight ? 'bg-indigo-600/40 text-indigo-100' : 'bg-amber-400/20 text-amber-200'}`}>
            {isNight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>{isNight ? `Night ${dayNum}` : `Day ${dayNum}`} · {phaseTimer}s</span>
          </span>
          <span className="rounded-lg bg-rose-500/20 px-2 py-1 tabular-nums text-rose-200"><Heart className="mr-0.5 inline h-3 w-3" />{hp}/{maxHp}</span>
          <span className="rounded-lg bg-orange-500/20 px-2 py-1 tabular-nums text-orange-200"><Flame className="mr-0.5 inline h-3 w-3" />Base {baseHp}</span>
          <span className="rounded-lg bg-amber-900/50 px-2 py-1 tabular-nums text-amber-200">🪵{wood}</span>
          <span className="rounded-lg bg-slate-700/70 px-2 py-1 tabular-nums text-cyan-200">⚙️{scrap}</span>
          <span className="rounded-lg bg-emerald-500/20 px-2 py-1 tabular-nums text-emerald-200"><Users className="mr-0.5 inline h-3 w-3" />{squadCount}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isNight && phase === 'playing' && (
            <button type="button" onClick={() => actionsRef.current.skipToNight()} className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-[11px]">
              Start Night &rarr;
            </button>
          )}
          <button type="button" onClick={() => setWardrobeOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl p-1.5" aria-label="Wardrobe">
            <Shirt className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={startRun} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Restart">
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Mute">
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

      {/* Survival Arena Canvas */}
      <div className="relative aspect-video w-full bg-[#131722]">
        <canvas ref={canvasRef} width={900} height={506} className="block h-full w-full touch-none" />

        {/* Quick-Build Bar (Hotkeys 1–4 or Tap!) */}
        {phase === 'playing' && (
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 flex-wrap items-center gap-1.5 rounded-2xl border border-amber-400/45 bg-[#121028]/92 px-3 py-1.5 text-[11px] shadow-2xl backdrop-blur-md">
            <span className="inline-flex items-center gap-1 font-extrabold text-amber-300">
              <Hammer className="h-3.5 w-3.5" /> Build:
            </span>
            <button type="button" onClick={() => actionsRef.current.buildStructure('barricade')} className="btn-arcade btn-arcade-gold rounded-lg px-2 py-1 text-[10.5px]">
              [1] Barricade (15W)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('turret')} className="btn-arcade btn-arcade-mint rounded-lg px-2 py-1 text-[10.5px]">
              [2] Turret (20S)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('beacon')} className="btn-arcade btn-arcade-pink rounded-lg px-2 py-1 text-[10.5px]">
              [3] Beacon (15W 10S)
            </button>
            <button type="button" onClick={() => actionsRef.current.buildStructure('generator')} className="btn-arcade btn-arcade-cyan rounded-lg px-2 py-1 text-[10.5px]">
              [4] Gen (25S)
            </button>
          </div>
        )}

        {/* Ready Overlay with Persistent Base Tech Upgrades Tab! */}
        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#0d101b]/88 p-4 text-center backdrop-blur-sm">
            <div className="mb-3 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#151234] p-1">
              <button
                type="button"
                onClick={() => setTechOpen(false)}
                className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${!techOpen ? 'bg-amber-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Shield className="mr-1 inline h-3.5 w-3.5" />Deploy
              </button>
              <button
                type="button"
                onClick={() => setTechOpen(true)}
                className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${techOpen ? 'bg-cyan-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Wrench className="mr-1 inline h-3.5 w-3.5" />Base Tech ({economy?.outpostScrap ?? 0}⚙️)
              </button>
            </div>

            {!techOpen ? (
              <>
                <span className="rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                  Every 3rd Night · Apex Siege Boss &amp; Air-Drop Boss Gear
                </span>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-white">DEADBLOCK OUTPOST</h2>
                <p className="mt-1 max-w-md text-xs text-indigo-100/85">
                  Scavenge Wood &amp; Scrap by Day, rescue 🆘 Hero Sprites, press 1–4 to fortify, and survive Night 3 Juggernaut Brute &amp; Night 6 Spore Titan sieges for exclusive Boss Gear!
                </p>
                <button type="button" onClick={startRun} className="btn-arcade btn-arcade-gold mt-4 rounded-2xl px-7 py-3 text-sm">
                  <Play className="h-4 w-4" />
                  <span>Deploy to Outpost</span>
                </button>
              </>
            ) : (
              <div className="w-full max-w-2xl rounded-2xl border border-amber-400/35 bg-[#151234]/95 p-3.5 text-left">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="text-cyan-200">⚙️ {economy?.outpostScrap ?? 0} Outpost Scrap</span>
                  <span className="text-amber-200"><Coins className="mr-0.5 inline h-3.5 w-3.5" />{wallet?.tokens ?? 0}T</span>
                </div>
                {techMsg && <div className="mb-2 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-center text-[11px] font-bold text-emerald-200">{techMsg}</div>}
                <div className="grid gap-2 sm:grid-cols-2">
                  {OUTPOST_UPGRADES.map((u) => {
                    const rank = economy?.outpostUpgrades[u.id] ?? 0;
                    const maxed = rank >= u.maxRank;
                    const sCost = getUpgradeCost(u.baseCurrencyCost, rank);
                    const tCost = getUpgradeCost(u.tokenCostStep, rank);
                    return (
                      <div key={u.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0d0a24] px-3 py-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">{u.name} <span className="text-amber-300">Lv.{rank}/{u.maxRank}</span></div>
                          <div className="text-[10px] text-indigo-200/80">{u.effectLabel}</div>
                        </div>
                        {maxed ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-extrabold text-emerald-300">MAX</span>
                        ) : (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => handleBuyTech(u.id, false)} className="btn-arcade btn-arcade-cyan rounded-lg px-2 py-1 text-[10px]">{sCost}⚙️</button>
                            <button type="button" onClick={() => handleBuyTech(u.id, true)} className="btn-arcade btn-arcade-gold rounded-lg px-2 py-1 text-[10px]">{tCost}T</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 text-center">
                  <button type="button" onClick={startRun} className="btn-arcade btn-arcade-gold rounded-xl px-6 py-2 text-xs">
                    <Play className="h-3.5 w-3.5" /><span>Deploy With Base Tech</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dawn Survived -> Siege Boss Air-Drop Celebration + Continue OR Extract! */}
        {phase === 'dawn_break' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f1c]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/65 bg-[#171336] p-5 text-center shadow-2xl">
              {siegeLoot ? <Crown className="mx-auto h-8 w-8 text-amber-300" /> : <Sun className="mx-auto h-8 w-8 text-amber-300" />}
              <h3 className="mt-1.5 font-display text-2xl font-extrabold text-white">
                {siegeLoot ? `${siegeBossName} Repelled!` : `Night ${dayNum} Survived!`}
              </h3>
              {siegeLoot ? (
                <div className="mt-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
                    <span className="rounded-xl bg-amber-400/20 px-2.5 py-1 text-amber-200">+{siegeLoot.tokensEarned}T</span>
                    <span className="rounded-xl bg-cyan-500/20 px-2.5 py-1 text-cyan-200">+{siegeLoot.currencyEarned}⚙️ Scrap</span>
                    <span className="rounded-xl border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-amber-100">
                      🪂 +1 Air-Drop Crate
                    </span>
                  </div>
                  {siegeLoot.bossGear && (
                    <div className={`mx-auto max-w-sm rounded-2xl border-2 ${GEAR_RARITY_META[siegeLoot.bossGear.rarity].borderClass} bg-[#110d2e] p-2.5`}>
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/70 bg-rose-500/25 px-2 py-0.5 text-[10px] font-extrabold text-rose-100">
                        <Crown className="h-3 w-3 text-amber-300" /> BOSS DROP
                      </span>
                      <div className="mt-1 font-display text-base font-extrabold text-white">{siegeLoot.bossGear.name}</div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-xs text-indigo-100/85">
                  Your {squadCount}-sprite squad held the outpost! Keep rebuilding for Night 3/6 Siege Boss air-drops, or extract now.
                </p>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => actionsRef.current.startNextDay()} className="btn-arcade btn-arcade-mint rounded-xl px-4 py-2 text-xs">
                  <Sun className="h-3.5 w-3.5" />
                  <span>Day {dayNum + 1}</span>
                </button>
                <button type="button" onClick={() => actionsRef.current.extractNow()} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Extract &amp; Bank</span>
                </button>
                <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl px-4 py-2 text-xs">
                  <Gift className="h-3.5 w-3.5" />
                  <span>3D Vault ({totalBoxes})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Post-Run Summary */}
        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#080a16]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/55 bg-[#151234] p-5 text-center shadow-2xl">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-2xl font-extrabold text-white">Outpost Report</h3>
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

              {summary.rescuedNames && summary.rescuedNames.length > 0 && (
                <div className="mt-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  🆘 Rescued Squad: {summary.rescuedNames.slice(0, 4).join(', ')}
                </div>
              )}

              {summary.suppliesEarned.length > 0 && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[11px] font-bold">
                  {summary.suppliesEarned.map((s) => (
                    <span key={s.id} className="rounded-lg bg-white/10 px-2 py-0.5 text-amber-100">
                      {SUPPLY_META[s.id].icon} +{s.qty} {SUPPLY_META[s.id].label}
                    </span>
                  ))}
                </div>
              )}

              {summary.unlockedAwards.length > 0 && (
                <div className="mt-2 rounded-xl border border-amber-300/45 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-100">
                  <Award className="mr-1 inline h-3.5 w-3.5" />
                  Unlocked: {summary.unlockedAwards.map((a) => a.title).join(', ')}
                </div>
              )}

              {dbBounties.length > 0 && (
                <div className="mt-2 space-y-1 text-left text-[11px]">
                  {dbBounties.map(({ active, def }) => def && (
                    <div key={def.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-indigo-100">
                      <span>Hunt: {def.title}</span>
                      <span className="font-extrabold text-emerald-300">{active.progress}/{def.target}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={startRun} className="btn-arcade btn-arcade-mint rounded-xl px-5 py-2 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /><span>Deploy Again</span>
                </button>
                <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-gold rounded-xl px-5 py-2 text-xs">
                  <Gift className="h-3.5 w-3.5" /><span>Open Loot Box ({totalBoxes})</span>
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
