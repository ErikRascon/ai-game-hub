import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Flame,
  Gift,
  Heart,
  Maximize2,
  Play,
  RotateCcw,
  Shield,
  Shirt,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { ARCADE_SPRITES, getSpriteById, getSpriteSvgDataUri } from '../lib/sprites';
import {
  GEAR_RARITY_META,
  computeSpriteGearStats,
  drawArticulatedSpriteWithGear,
} from '../lib/spriteGear';
import {
  BOUNTY_POOL,
  CRYPT_UPGRADES,
  ECONOMY_EVENT,
  buyCryptUpgrade,
  getSpriteLoadout,
  getTotalUnopenedBoxes,
  getUpgradeCost,
  grantBossEncounterLoot,
  readEconomy,
  recordArcadeRun,
  type ArcadeEconomyState,
  type BossLootResult,
  type CryptUpgradeId,
  type GameRunSummary,
} from '../lib/arcadeEconomy';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import LootBoxModal from './LootBoxModal';
import SpriteWardrobeModal from './SpriteWardrobeModal';

type RoomType = 'start' | 'combat' | 'treasure' | 'shrine' | 'boss';
type EnemyKind = 'slime' | 'skeleton' | 'frost_wisp' | 'shadow_archer' | 'boss';
type UpgradeId = 'orbit_blades' | 'chain_lightning' | 'vampiric_fang' | 'dash_shockwave' | 'twin_shot' | 'stone_skin';

interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  color: string;
}

const UPGRADES: readonly UpgradeDef[] = [
  { id: 'orbit_blades', name: 'Orbiting Spark Blades', desc: '2 spinning blades slice nearby monsters.', color: '#38bdf8' },
  { id: 'chain_lightning', name: 'Chain Lightning', desc: 'Attacks arc to a second nearby foe.', color: '#a855f7' },
  { id: 'vampiric_fang', name: 'Vampiric Fang', desc: 'Heal +6 HP every time you slay a foe.', color: '#f43f5e' },
  { id: 'dash_shockwave', name: 'Dash Shockwave', desc: 'Dashing blasts enemies around you.', color: '#fbbf24' },
  { id: 'twin_shot', name: 'Twin Shot', desc: 'Fire two auto-attacks at once.', color: '#34d399' },
  { id: 'stone_skin', name: 'Stone Skin', desc: '+35 Max HP & +20% armor immediately.', color: '#94a3b8' },
];

interface DungeonRoom {
  id: number;
  gx: number;
  gy: number;
  type: RoomType;
  cleared: boolean;
  visited: boolean;
  chestOpened: boolean;
  crates: Array<{ x: number; y: number; hp: number }>;
  doors: { n?: number; s?: number; e?: number; w?: number };
}

type BossArchetype = 'cinder_warden' | 'frost_archon' | 'void_sovereign';

const BOSS_DEFS: readonly { id: BossArchetype; name: string; color: string; accent: string; attackHint: string }[] = [
  { id: 'cinder_warden', name: 'Cinder Warden', color: '#f97316', accent: '#fef08a', attackHint: 'Radial Fire Rings' },
  { id: 'frost_archon', name: 'Frost Archon', color: '#0ea5e9', accent: '#bae6fd', attackHint: 'Sweeping Ice Beams' },
  { id: 'void_sovereign', name: 'Void Sovereign', color: '#9333ea', accent: '#f0abfc', attackHint: 'Summoned Void Orbs' },
];

interface Enemy {
  id: number;
  kind: EnemyKind;
  bossType?: BossArchetype;
  bossName?: string;
  bossPhase?: 1 | 2;
  telegraphTimer?: number;
  telegraphAngle?: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  r: number;
  shootTimer: number;
  hitFlash: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  dmg: number;
  color: string;
  r: number;
  isFrost?: boolean;
  life: number;
}

interface DropOrb {
  x: number;
  y: number;
  kind: 'xp' | 'gold' | 'heal';
  value: number;
}

interface FloatPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

function generateFloorRooms(floorNum: number): DungeonRoom[] {
  // Clean 6-room layout: Start(1,1) -> West Combat(0,1) -> North-West Treasure(0,0)
  //                                 -> East Combat(2,1) -> North-East Shrine(2,0)
  //                                 -> North Combat(1,0) -> Boss(1,-1)!
  const rooms: DungeonRoom[] = [
    { id: 0, gx: 1, gy: 1, type: 'start', cleared: true, visited: true, chestOpened: false, crates: [], doors: { w: 1, e: 2, n: 3 } },
    { id: 1, gx: 0, gy: 1, type: 'combat', cleared: false, visited: false, chestOpened: false, crates: [], doors: { e: 0, n: 4 } },
    { id: 2, gx: 2, gy: 1, type: 'combat', cleared: false, visited: false, chestOpened: false, crates: [], doors: { w: 0, n: 5 } },
    { id: 3, gx: 1, gy: 0, type: 'combat', cleared: false, visited: false, chestOpened: false, crates: [], doors: { s: 0, w: 4, e: 5, n: 6 } },
    {
      id: 4,
      gx: 0,
      gy: 0,
      type: 'treasure',
      cleared: true,
      visited: false,
      chestOpened: false,
      crates: [
        { x: 240, y: 170, hp: 1 },
        { x: 240, y: 330, hp: 1 },
        { x: 660, y: 170, hp: 1 },
        { x: 660, y: 330, hp: 1 },
      ],
      doors: { s: 1, e: 3 },
    },
    { id: 5, gx: 2, gy: 0, type: 'shrine', cleared: true, visited: false, chestOpened: false, crates: [], doors: { s: 2, w: 3 } },
    { id: 6, gx: 1, gy: -1, type: 'boss', cleared: false, visited: false, chestOpened: false, crates: [], doors: { s: 3 } },
  ];
  // Vary shrine/treasure placement slightly on even floors
  if (floorNum % 2 === 0) {
    rooms[4].type = 'shrine';
    rooms[4].crates = [];
    rooms[5].type = 'treasure';
    rooms[5].crates = [
      { x: 260, y: 180, hp: 1 },
      { x: 640, y: 320, hp: 1 },
    ];
  }
  return rooms;
}

export default function CryptOfSparksGame() {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'levelup' | 'boss_clear' | 'gameover'>('ready');
  const [floor, setFloor] = useState(1);
  const [hp, setHp] = useState(100);
  const [maxHp, setMaxHp] = useState(100);
  const [gold, setGold] = useState(0);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [roomType, setRoomType] = useState<RoomType>('start');
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeDef[]>([]);
  const [dashReady, setDashReady] = useState(true);
  const [skillReady, setSkillReady] = useState(true);
  const [muted, setMuted] = useState(false);
  const [summary, setSummary] = useState<GameRunSummary | null>(null);
  const [bossLoot, setBossLoot] = useState<BossLootResult | null>(null);
  const [lastBossName, setLastBossName] = useState('Cinder Warden');
  const [forgeOpen, setForgeOpen] = useState(false);
  const [forgeMsg, setForgeMsg] = useState('');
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
    triggerDash: () => void;
    triggerSkill: () => void;
    pickUpgrade: (id: UpgradeId) => void;
    buyShrineRelic: (kind: 'atk' | 'hp' | 'heal') => void;
    descendFloor: () => void;
    extractNow: () => void;
  }>({
    triggerDash: () => {},
    triggerSkill: () => {},
    pickUpgrade: () => {},
    buyShrineRelic: () => {},
    descendFloor: () => {},
    extractNow: () => {},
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

  function handleBuyForge(id: CryptUpgradeId, useTokens = false) {
    const res = buyCryptUpgrade(id, useTokens);
    setEconomy(res.economy);
    setWallet(res.wallet);
    if (res.ok) {
      setForgeMsg('Arcane Forge rank upgraded!');
      sfx(784, 0.14, 'triangle', 1046);
    } else {
      setForgeMsg(res.reason || 'Not enough currency');
    }
    window.setTimeout(() => setForgeMsg(''), 2200);
  }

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
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  function startRun() {
    setSummary(null);
    setBossLoot(null);
    setForgeOpen(false);
    setFloor(1);
    setGold(0);
    setLevel(1);
    setScore(0);
    setRoomType('start');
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
    const forge = econ.cryptUpgrades;
    const spriteImg = new Image();
    spriteImg.src = getSpriteSvgDataUri(sprite);

    const W = 900;
    const H = 506;
    const wallPad = 54;

    const keys = new Set<string>();
    const pointer = { active: false, x: W / 2, y: H / 2 };

    const initMaxHp = 100 + gearStats.defense * 2 + forge.vitality * 20;
    setMaxHp(initMaxHp);
    setHp(initMaxHp);

    let floorNum = 1;
    let floorsCleared = 0;
    let bossesDefeated = 0;
    let rooms = generateFloorRooms(1);
    let curRoomIdx = 0;

    const player = {
      x: W / 2,
      y: H / 2,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      hp: initMaxHp,
      maxHp: initMaxHp,
      atk: Math.round((18 + Math.floor(gearStats.defense * 0.25)) * (1 + forge.power * 0.16)),
      critChance: 0.08 + forge.nova * 0.06,
      novaBonus: 1 + forge.nova * 0.18,
      luckBonus: 1 + forge.luck * 0.22,
      armorPct: Math.min(0.52, gearStats.defense * 0.006),
      speed: 235 * (1 + gearStats.speedPct / 100 + forge.haste * 0.06),
      dashCd: 0,
      dashMaxCd: Math.max(0.55, (1.65 - gearStats.speedPct * 0.012) * Math.pow(0.86, forge.haste)),
      dashActive: 0,
      skillCd: 0,
      atkTimer: 0,
      invuln: 0,
      walkPhase: 0,
      xp: 0,
      xpNext: 40,
      lv: 1,
      gold: 0,
      score: 0,
      upgrades: new Set<UpgradeId>(),
    };

    const enemies: Enemy[] = [];
    const bullets: Bullet[] = [];
    const orbs: DropOrb[] = [];
    const popups: FloatPopup[] = [];
    let enemyIdSeq = 1;
    let elapsed = 0;
    let doorGrace = 0;
    let shake = 0;
    let lastTime = performance.now();
    let raf = 0;

    const weaponColor =
      loadout.wrist === 'arcane_rune_gauntlet'
        ? '#a855f7'
        : loadout.wrist === 'ray_wrist_blaster'
          ? '#22d3ee'
          : loadout.back === 'dungeon_torch_cape'
            ? '#fb923c'
            : '#fde047';

    function spawnRoomEnemies(room: DungeonRoom) {
      enemies.length = 0;
      bullets.length = 0;
      orbs.length = 0;
      if (room.cleared) return;

      if (room.type === 'boss') {
        const bDef = BOSS_DEFS[(floorNum - 1) % BOSS_DEFS.length];
        const bHp = 290 + floorNum * 140;
        enemies.push({
          id: enemyIdSeq++,
          kind: 'boss',
          bossType: bDef.id,
          bossName: bDef.name,
          bossPhase: 1,
          telegraphTimer: 0,
          telegraphAngle: 0,
          x: W / 2,
          y: 165,
          hp: bHp,
          maxHp: bHp,
          speed: 74 + floorNum * 8,
          r: 36,
          shootTimer: 1.5,
          hitFlash: 0,
        });
        popups.push({ x: W / 2, y: 112, text: `👑 ${bDef.name.toUpperCase()}!`, color: bDef.color, life: 2.2 });
        return;
      }

      const count = 3 + floorNum + Math.floor(Math.random() * 2);
      const kinds: EnemyKind[] = ['slime', 'skeleton', 'frost_wisp', 'shadow_archer'];
      for (let i = 0; i < count; i++) {
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const ex = 150 + Math.random() * (W - 300);
        const ey = 120 + Math.random() * (H - 240);
        if (Math.hypot(ex - player.x, ey - player.y) < 120) continue;
        const baseHp = kind === 'slime' ? 38 : kind === 'skeleton' ? 52 : 34;
        enemies.push({
          id: enemyIdSeq++,
          kind,
          x: ex,
          y: ey,
          hp: baseHp + floorNum * 16,
          maxHp: baseHp + floorNum * 16,
          speed: kind === 'slime' ? 88 : kind === 'skeleton' ? 105 : 70,
          r: kind === 'skeleton' ? 17 : 15,
          shootTimer: 1.2 + Math.random() * 1.4,
          hitFlash: 0,
        });
      }
      if (enemies.length === 0) room.cleared = true;
    }

    function enterRoom(nextIdx: number, entrySide: 'n' | 's' | 'e' | 'w') {
      curRoomIdx = nextIdx;
      const room = rooms[curRoomIdx];
      room.visited = true;
      setRoomType(room.type);
      doorGrace = 0.45;
      if (entrySide === 's') { player.x = W / 2; player.y = H - wallPad - 36; }
      else if (entrySide === 'n') { player.x = W / 2; player.y = wallPad + 36; }
      else if (entrySide === 'w') { player.x = wallPad + 36; player.y = H / 2; }
      else { player.x = W - wallPad - 36; player.y = H / 2; }
      spawnRoomEnemies(room);
      sfx(340, 0.08, 'sine', 480);
    }

    function finishRun(extracted: boolean) {
      if (phaseRef.current === 'gameover') return;
      phaseRef.current = 'gameover';
      const bonus = extracted ? 180 * Math.max(1, floorsCleared) : 0;
      const finalScore = Math.round(player.score + player.gold * 4 + bonus);
      const res = recordArcadeRun({
        gameId: 'crypt-of-sparks',
        score: finalScore,
        floorsCleared,
        bossesDefeated,
        extracted,
      });
      setSummary(res);
      setEconomy(res.economy);
      setPhase('gameover');
    }

    function triggerDash() {
      if (phaseRef.current !== 'playing' || player.dashCd > 0) return;
      player.dashCd = player.dashMaxCd;
      player.dashActive = 0.18;
      player.invuln = 0.28;
      setDashReady(false);
      sfx(540, 0.1, 'triangle', 880);
      if (player.upgrades.has('dash_shockwave')) {
        shake = 8;
        for (const en of enemies) {
          if (Math.hypot(en.x - player.x, en.y - player.y) < 120) {
            en.hp -= player.atk * 1.5;
            en.hitFlash = 0.2;
          }
        }
        popups.push({ x: player.x, y: player.y - 26, text: 'SHOCKWAVE!', color: '#fbbf24', life: 0.9 });
      }
    }

    function triggerSkill() {
      if (phaseRef.current !== 'playing' || player.skillCd > 0) return;
      player.skillCd = 7.5;
      setSkillReady(false);
      shake = 10;
      sfx(300, 0.22, 'sawtooth', 880);
      const novaBolts = 12 + forge.nova * 2;
      for (let k = 0; k < novaBolts; k++) {
        const ang = (k / novaBolts) * Math.PI * 2;
        bullets.push({
          x: player.x,
          y: player.y - 12,
          vx: Math.cos(ang) * (340 * Math.min(1.35, player.novaBonus)),
          vy: Math.sin(ang) * (340 * Math.min(1.35, player.novaBonus)),
          fromPlayer: true,
          dmg: player.atk * 1.45 * player.novaBonus,
          color: weaponColor,
          r: 7 + forge.nova * 0.6,
          life: 0.65 * Math.min(1.4, player.novaBonus),
        });
      }
      popups.push({ x: player.x, y: player.y - 34, text: '⚡ SPARK NOVA!', color: '#38bdf8', life: 1.0 });
    }

    function pickUpgrade(id: UpgradeId) {
      player.upgrades.add(id);
      if (id === 'stone_skin') {
        player.maxHp += 35;
        player.hp = Math.min(player.maxHp, player.hp + 35);
        player.armorPct = Math.min(0.6, player.armorPct + 0.18);
        setMaxHp(player.maxHp);
        setHp(Math.round(player.hp));
      } else {
        player.atk += 5;
      }
      setPhase('playing');
      sfx(660, 0.14, 'triangle', 990);
    }

    function buyShrineRelic(kind: 'atk' | 'hp' | 'heal') {
      const cost = kind === 'heal' ? 15 : 25;
      if (player.gold < cost) return;
      player.gold -= cost;
      setGold(player.gold);
      if (kind === 'atk') {
        player.atk += 8;
        popups.push({ x: player.x, y: player.y - 30, text: '+8 ATTACK!', color: '#fbbf24', life: 1.1 });
      } else if (kind === 'hp') {
        player.maxHp += 30;
        player.hp += 30;
        setMaxHp(player.maxHp);
        setHp(Math.round(player.hp));
        popups.push({ x: player.x, y: player.y - 30, text: '+30 MAX HP!', color: '#34d399', life: 1.1 });
      } else {
        const healAmt = 65 + Math.round(gearStats.warmth * 0.8);
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        setHp(Math.round(player.hp));
        popups.push({ x: player.x, y: player.y - 30, text: `+${healAmt} HP!`, color: '#4ade80', life: 1.1 });
      }
      sfx(740, 0.14, 'sine', 1046);
    }

    function descendFloor() {
      floorNum += 1;
      setFloor(floorNum);
      rooms = generateFloorRooms(floorNum);
      curRoomIdx = 0;
      setRoomType('start');
      player.x = W / 2;
      player.y = H / 2;
      player.hp = Math.min(player.maxHp, player.hp + 35);
      setHp(Math.round(player.hp));
      enemies.length = 0;
      bullets.length = 0;
      orbs.length = 0;
      setPhase('playing');
      sfx(523, 0.18, 'triangle', 880);
    }

    actionsRef.current = {
      triggerDash,
      triggerSkill,
      pickUpgrade,
      buyShrineRelic,
      descendFloor,
      extractNow: () => finishRun(true),
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (phaseRef.current === 'playing') e.preventDefault();
      }
      if (e.key === ' ') triggerDash();
      if (e.key.toLowerCase() === 'e') triggerSkill();
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const getPos = (cx: number, cy: number) => {
      const rect = canvas.getBoundingClientRect();
      return { x: ((cx - rect.left) / rect.width) * W, y: ((cy - rect.top) / rect.height) * H };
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

      const room = rooms[curRoomIdx];

      if (phaseRef.current === 'playing') {
        elapsed += dt;
        if (doorGrace > 0) doorGrace -= dt;
        if (shake > 0) shake = Math.max(0, shake - dt * 26);
        if (player.invuln > 0) player.invuln -= dt;
        if (player.dashActive > 0) player.dashActive -= dt;
        if (player.dashCd > 0) {
          player.dashCd = Math.max(0, player.dashCd - dt);
          if (player.dashCd === 0) setDashReady(true);
        }
        if (player.skillCd > 0) {
          player.skillCd = Math.max(0, player.skillCd - dt);
          if (player.skillCd === 0) setSkillReady(true);
        }

        // Movement (WASD / Arrows / Touch Drag)
        let mx = 0, my = 0;
        if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
        if (keys.has('arrowright') || keys.has('d')) mx += 1;
        if (keys.has('arrowup') || keys.has('w')) my -= 1;
        if (keys.has('arrowdown') || keys.has('s')) my += 1;

        const moveSpd = player.speed * (player.dashActive > 0 ? 2.4 : 1);
        if (mx !== 0 || my !== 0) {
          const d = Math.hypot(mx, my) || 1;
          player.vx = (mx / d) * moveSpd;
          player.vy = (my / d) * moveSpd;
        } else if (pointer.active) {
          const dx = pointer.x - player.x, dy = pointer.y - player.y, d = Math.hypot(dx, dy);
          if (d > 14) { player.vx = (dx / d) * moveSpd; player.vy = (dy / d) * moveSpd; }
          else { player.vx *= 0.6; player.vy *= 0.6; }
        } else {
          player.vx *= 0.78; player.vy *= 0.78;
        }
        player.x = Math.max(wallPad, Math.min(W - wallPad, player.x + player.vx * dt));
        player.y = Math.max(wallPad, Math.min(H - wallPad, player.y + player.vy * dt));
        if (Math.abs(player.vx) > 8) player.facing = player.vx >= 0 ? 1 : -1;
        player.walkPhase += dt * (Math.hypot(player.vx, player.vy) > 12 ? 15 : 3);

        // Warmth passive healing near Shrine Campfire
        if (room.type === 'shrine' && Math.hypot(player.x - W / 2, player.y - H / 2) < 95 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + (8 + gearStats.warmth * 0.25) * dt);
          setHp(Math.round(player.hp));
        }

        // Treasure Vault Chest & Breakable Crates
        if (room.type === 'treasure') {
          if (!room.chestOpened && Math.hypot(player.x - W / 2, player.y - H / 2) < 42) {
            room.chestOpened = true;
            const bonusGold = Math.round((28 + floorNum * 14) * (1 + gearStats.miningPct / 100));
            player.gold += bonusGold;
            player.score += 180;
            setGold(player.gold);
            setScore(Math.round(player.score));
            orbs.push({ x: W / 2 - 24, y: H / 2, kind: 'heal', value: 35 });
            orbs.push({ x: W / 2 + 24, y: H / 2, kind: 'xp', value: 30 });
            popups.push({ x: W / 2, y: H / 2 - 26, text: `TREASURE +${bonusGold}G!`, color: '#fbbf24', life: 1.4 });
            sfx(660, 0.16, 'triangle', 1046);
          }
          for (let ci = room.crates.length - 1; ci >= 0; ci--) {
            const cr = room.crates[ci];
            if (Math.hypot(player.x - cr.x, player.y - cr.y) < 38) {
              room.crates.splice(ci, 1);
              orbs.push({ x: cr.x, y: cr.y, kind: 'gold', value: 8 + Math.round(gearStats.miningPct * 0.15) });
              sfx(260, 0.08, 'triangle');
            }
          }
        }

        // Auto-Attack Nearest Enemy!
        player.atkTimer -= dt;
        if (player.atkTimer <= 0 && enemies.length > 0) {
          const nearest = [...enemies].sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
          const dist = Math.hypot(nearest.x - player.x, nearest.y - player.y);
          if (dist < 330) {
            player.atkTimer = Math.max(0.24, 0.48 - gearStats.speedPct * 0.003);
            const ang = Math.atan2(nearest.y - (player.y - 12), nearest.x - player.x);
            const shots = player.upgrades.has('twin_shot') ? [-0.14, 0.14] : [0];
            for (const off of shots) {
              bullets.push({
                x: player.x,
                y: player.y - 12,
                vx: Math.cos(ang + off) * 430,
                vy: Math.sin(ang + off) * 430,
                fromPlayer: true,
                dmg: player.atk,
                color: weaponColor,
                r: 6,
                life: 0.9,
              });
            }
            sfx(520, 0.06, 'triangle', 680);
          }
        }

        // Orbiting Spark Blades Upgrade!
        if (player.upgrades.has('orbit_blades')) {
          for (let b = 0; b < 2; b++) {
            const ang = elapsed * 4.5 + b * Math.PI;
            const bx = player.x + Math.cos(ang) * 52;
            const by = player.y - 14 + Math.sin(ang) * 52;
            for (const en of enemies) {
              if (Math.hypot(en.x - bx, en.y - by) < en.r + 12 && en.hitFlash <= 0) {
                en.hp -= player.atk * 0.65;
                en.hitFlash = 0.24;
              }
            }
          }
        }

        // Update Enemies
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          if (en.hitFlash > 0) en.hitFlash -= dt;
          const dx = player.x - en.x, dy = player.y - en.y, d = Math.hypot(dx, dy) || 1;
          if (en.kind === 'frost_wisp' || en.kind === 'shadow_archer') {
            if (d > 190) { en.x += (dx / d) * en.speed * dt; en.y += (dy / d) * en.speed * dt; }
            en.shootTimer -= dt;
            if (en.shootTimer <= 0) {
              en.shootTimer = en.kind === 'frost_wisp' ? 2.1 : 1.7;
              bullets.push({
                x: en.x, y: en.y,
                vx: (dx / d) * 235, vy: (dy / d) * 235,
                fromPlayer: false,
                dmg: 12 + floorNum * 3,
                color: en.kind === 'frost_wisp' ? '#38bdf8' : '#c084fc',
                r: 6,
                isFrost: en.kind === 'frost_wisp',
                life: 2.2,
              });
            }
          } else if (en.kind === 'boss') {
            // Phase 2 Enrage at <= 50% HP!
            if (en.bossPhase === 1 && en.hp <= en.maxHp * 0.5) {
              en.bossPhase = 2;
              en.speed *= 1.24;
              shake = 12;
              popups.push({ x: en.x, y: en.y - 48, text: '⚡ PHASE 2 ENRAGE!', color: '#fef08a', life: 1.8 });
              sfx(220, 0.28, 'sawtooth', 520);
            }
            const spdMult = en.telegraphTimer && en.telegraphTimer > 0 ? 0.35 : 1;
            en.x += (dx / d) * en.speed * spdMult * dt;
            en.y += (dy / d) * en.speed * spdMult * dt;

            if (en.telegraphTimer && en.telegraphTimer > 0) {
              en.telegraphTimer -= dt;
              if (en.telegraphTimer <= 0) {
                const p2 = en.bossPhase === 2;
                if (en.bossType === 'frost_archon') {
                  // Sweeping Ice Beam fan!
                  const baseAng = en.telegraphAngle ?? Math.atan2(dy, dx);
                  const fanCount = p2 ? 7 : 5;
                  for (let k = 0; k < fanCount; k++) {
                    const a = baseAng + (k - (fanCount - 1) / 2) * 0.16;
                    bullets.push({
                      x: en.x, y: en.y, vx: Math.cos(a) * 285, vy: Math.sin(a) * 285,
                      fromPlayer: false, dmg: 14 + floorNum * 3, color: '#38bdf8', r: 7, isFrost: true, life: 2.3,
                    });
                  }
                } else if (en.bossType === 'void_sovereign') {
                  // Summoned Void Orbs + Triple Shadow Bolts!
                  const bolts = p2 ? 12 : 8;
                  for (let k = 0; k < bolts; k++) {
                    const a = (k / bolts) * Math.PI * 2 + elapsed * 1.4;
                    bullets.push({
                      x: en.x, y: en.y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225,
                      fromPlayer: false, dmg: 15 + floorNum * 3, color: '#c084fc', r: 8, life: 2.8,
                    });
                  }
                } else {
                  // Cinder Warden Radial Fire Rings!
                  const ringCount = p2 ? 14 : 9;
                  for (let k = 0; k < ringCount; k++) {
                    const a = (k / ringCount) * Math.PI * 2 + (p2 ? elapsed : 0);
                    bullets.push({
                      x: en.x, y: en.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220,
                      fromPlayer: false, dmg: 14 + floorNum * 3, color: '#fb923c', r: 7.5, life: 2.4,
                    });
                  }
                }
                sfx(310, 0.14, 'sawtooth', 180);
              }
            } else {
              en.shootTimer -= dt;
              if (en.shootTimer <= 0) {
                en.shootTimer = en.bossPhase === 2 ? 1.65 : 2.25;
                en.telegraphTimer = 0.65;
                en.telegraphAngle = Math.atan2(dy, dx);
              }
            }
          } else {
            en.x += (dx / d) * en.speed * dt;
            en.y += (dy / d) * en.speed * dt;
          }

          // Contact damage
          if (player.invuln <= 0 && d < en.r + 18) {
            const rawDmg = en.kind === 'boss' ? 18 : 11 + floorNum * 2;
            const taken = Math.max(3, Math.round(rawDmg * (1 - player.armorPct)));
            player.hp -= taken;
            player.invuln = 0.7;
            shake = 8;
            setHp(Math.max(0, Math.round(player.hp)));
            popups.push({ x: player.x, y: player.y - 30, text: `-${taken}`, color: '#fb7185', life: 0.7 });
            sfx(150, 0.12, 'sawtooth', 90);
            if (player.hp <= 0) { finishRun(false); break; }
          }

          if (en.hp <= 0) {
            enemies.splice(i, 1);
            const isBoss = en.kind === 'boss';
            player.score += isBoss ? 450 * floorNum : 45 * floorNum;
            setScore(Math.round(player.score));
            if (player.upgrades.has('vampiric_fang')) {
              player.hp = Math.min(player.maxHp, player.hp + 6);
              setHp(Math.round(player.hp));
            }
            orbs.push({ x: en.x - 10, y: en.y, kind: 'xp', value: isBoss ? 65 : 18 });
            orbs.push({
              x: en.x + 10,
              y: en.y,
              kind: 'gold',
              value: Math.round((isBoss ? 48 : 7) * (1 + gearStats.miningPct / 100) * player.luckBonus),
            });
            if (Math.random() < 0.18 || isBoss) orbs.push({ x: en.x, y: en.y - 12, kind: 'heal', value: 24 });
            if (isBoss) {
              bossesDefeated += 1;
              floorsCleared = Math.max(floorsCleared, floorNum);
              room.cleared = true;
              const bName = en.bossName || `Floor ${floorNum} Boss`;
              setLastBossName(bName);
              const loot = grantBossEncounterLoot('crypt-of-sparks', bName, floorNum, forge.luck);
              setBossLoot(loot);
              setEconomy(loot.economy);
              setWallet(readWallet());
              sfx(523, 0.22, 'triangle', 1046);
              setPhase('boss_clear');
            }
          }
        }

        if (enemies.length === 0 && !room.cleared) {
          room.cleared = true;
          popups.push({ x: W / 2, y: 120, text: 'ROOM CLEARED! DOORS OPEN', color: '#34d399', life: 1.4 });
          sfx(660, 0.14, 'triangle', 880);
        }

        // Update Bullets
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.life -= dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.life <= 0 || b.x < wallPad - 10 || b.x > W - wallPad + 10 || b.y < wallPad - 10 || b.y > H - wallPad + 10) {
            bullets.splice(i, 1);
            continue;
          }
          if (b.fromPlayer) {
            let hit = false;
            for (const en of enemies) {
              if (Math.hypot(b.x - en.x, b.y - en.y) < en.r + b.r) {
                const isCrit = Math.random() < player.critChance;
                const finalDmg = isCrit ? b.dmg * 1.65 : b.dmg;
                en.hp -= finalDmg;
                en.hitFlash = 0.14;
                if (isCrit) popups.push({ x: en.x, y: en.y - en.r - 10, text: `CRIT ${Math.round(finalDmg)}!`, color: '#fef08a', life: 0.65 });
                hit = true;
                if (player.upgrades.has('chain_lightning')) {
                  const other = enemies.find((o) => o.id !== en.id && Math.hypot(o.x - en.x, o.y - en.y) < 130);
                  if (other) { other.hp -= finalDmg * 0.6; other.hitFlash = 0.14; }
                }
                break;
              }
            }
            if (hit) bullets.splice(i, 1);
          } else if (player.invuln <= 0 && Math.hypot(b.x - player.x, b.y - (player.y - 12)) < 20) {
            bullets.splice(i, 1);
            const frostResist = b.isFrost ? Math.max(0.4, 1 - gearStats.warmth * 0.01) : 1;
            const taken = Math.max(2, Math.round(b.dmg * (1 - player.armorPct) * frostResist));
            player.hp -= taken;
            player.invuln = 0.55;
            shake = 6;
            setHp(Math.max(0, Math.round(player.hp)));
            popups.push({ x: player.x, y: player.y - 28, text: `-${taken}`, color: b.isFrost ? '#38bdf8' : '#fb7185', life: 0.7 });
            if (player.hp <= 0) { finishRun(false); break; }
          }
        }

        // Collect XP, Gold & Heal Orbs!
        for (let i = orbs.length - 1; i >= 0; i--) {
          const o = orbs[i];
          const dx = player.x - o.x, dy = player.y - o.y, d = Math.hypot(dx, dy);
          if (d < 120) { o.x += (dx / (d || 1)) * 280 * dt; o.y += (dy / (d || 1)) * 280 * dt; }
          if (d < 26) {
            orbs.splice(i, 1);
            if (o.kind === 'gold') { player.gold += o.value; setGold(player.gold); }
            else if (o.kind === 'heal') { player.hp = Math.min(player.maxHp, player.hp + o.value); setHp(Math.round(player.hp)); }
            else {
              player.xp += o.value;
              if (player.xp >= player.xpNext) {
                player.xp -= player.xpNext;
                player.xpNext = Math.round(player.xpNext * 1.35);
                player.lv += 1;
                setLevel(player.lv);
                const pool = [...UPGRADES].sort(() => Math.random() - 0.5).slice(0, 3);
                setUpgradeChoices(pool);
                setPhase('levelup');
                sfx(660, 0.16, 'triangle', 1046);
              }
            }
          }
        }

        // Door Transitions when Room Cleared!
        if (room.cleared && doorGrace <= 0) {
          if (room.doors.n !== undefined && Math.abs(player.x - W / 2) < 34 && player.y <= wallPad + 14) {
            enterRoom(room.doors.n, 's');
          } else if (room.doors.s !== undefined && Math.abs(player.x - W / 2) < 34 && player.y >= H - wallPad - 14) {
            enterRoom(room.doors.s, 'n');
          } else if (room.doors.w !== undefined && Math.abs(player.y - H / 2) < 34 && player.x <= wallPad + 14) {
            enterRoom(room.doors.w, 'e');
          } else if (room.doors.e !== undefined && Math.abs(player.y - H / 2) < 34 && player.x >= W - wallPad - 14) {
            enterRoom(room.doors.e, 'w');
          }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 28 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // ================= RENDER DUNGEON FLOOR =================
      ctx!.save();
      if (shake > 0) ctx!.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      // Stone Dungeon Outer Wall & Tiled Floor
      ctx!.fillStyle = '#18142c';
      ctx!.fillRect(0, 0, W, H);
      ctx!.fillStyle = room.type === 'boss' ? '#241428' : room.type === 'shrine' ? '#1c2432' : '#211c3a';
      ctx!.strokeStyle = '#6d5d8c';
      ctx!.lineWidth = 4;
      ctx!.fillRect(wallPad - 16, wallPad - 16, W - (wallPad - 16) * 2, H - (wallPad - 16) * 2);
      ctx!.strokeRect(wallPad - 16, wallPad - 16, W - (wallPad - 16) * 2, H - (wallPad - 16) * 2);

      // Subtle Stone Floor Grid
      ctx!.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx!.lineWidth = 1;
      for (let x = wallPad; x < W - wallPad; x += 48) { ctx!.beginPath(); ctx!.moveTo(x, wallPad - 14); ctx!.lineTo(x, H - wallPad + 14); ctx!.stroke(); }
      for (let y = wallPad; y < H - wallPad; y += 48) { ctx!.beginPath(); ctx!.moveTo(wallPad - 14, y); ctx!.lineTo(W - wallPad + 14, y); ctx!.stroke(); }

      // Draw Doors (Glowing Emerald when open, Amber-Locked during combat)
      const doorColor = room.cleared ? '#34d399' : '#f43f5e';
      if (room.doors.n !== undefined) { ctx!.fillStyle = doorColor; ctx!.fillRect(W / 2 - 28, wallPad - 22, 56, 12); }
      if (room.doors.s !== undefined) { ctx!.fillStyle = doorColor; ctx!.fillRect(W / 2 - 28, H - wallPad + 10, 56, 12); }
      if (room.doors.w !== undefined) { ctx!.fillStyle = doorColor; ctx!.fillRect(wallPad - 22, H / 2 - 28, 12, 56); }
      if (room.doors.e !== undefined) { ctx!.fillStyle = doorColor; ctx!.fillRect(W - wallPad + 10, H / 2 - 28, 12, 56); }

      // Treasure Vault Props
      if (room.type === 'treasure') {
        for (const cr of room.crates) {
          ctx!.fillStyle = '#92400e'; ctx!.strokeStyle = '#fbbf24'; ctx!.lineWidth = 1.6;
          ctx!.fillRect(cr.x - 14, cr.y - 14, 28, 28); ctx!.strokeRect(cr.x - 14, cr.y - 14, 28, 28);
        }
        ctx!.fillStyle = room.chestOpened ? '#475569' : '#f59e0b';
        ctx!.strokeStyle = '#fef08a'; ctx!.lineWidth = 2.5;
        ctx!.beginPath(); ctx!.roundRect(W / 2 - 22, H / 2 - 16, 44, 32, 6); ctx!.fill(); ctx!.stroke();
      }

      // Campfire Shrine Props
      if (room.type === 'shrine') {
        const fg = ctx!.createRadialGradient(W / 2, H / 2, 6, W / 2, H / 2, 110);
        fg.addColorStop(0, 'rgba(251, 146, 60, 0.45)'); fg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx!.fillStyle = fg; ctx!.beginPath(); ctx!.arc(W / 2, H / 2, 110, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = '#f97316'; ctx!.beginPath(); ctx!.arc(W / 2, H / 2, 14 + Math.sin(elapsed * 10) * 2, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = '#fef08a'; ctx!.beginPath(); ctx!.arc(W / 2, H / 2, 7, 0, Math.PI * 2); ctx!.fill();
      }

      // Orbs
      for (const o of orbs) {
        ctx!.fillStyle = o.kind === 'xp' ? '#38bdf8' : o.kind === 'gold' ? '#fbbf24' : '#4ade80';
        ctx!.beginPath(); ctx!.arc(o.x, o.y, 6, 0, Math.PI * 2); ctx!.fill();
      }

      // Enemies & Named Multi-Phase Floor Bosses (with Telegraphed Attack Indicators!)
      for (const en of enemies) {
        if (en.kind === 'boss') {
          const bDef = BOSS_DEFS.find((d) => d.id === en.bossType) ?? BOSS_DEFS[0];
          // Telegraphed danger indicator before boss fires!
          if (en.telegraphTimer && en.telegraphTimer > 0) {
            ctx!.save();
            ctx!.strokeStyle = bDef.accent;
            ctx!.lineWidth = 3;
            ctx!.setLineDash([7, 5]);
            if (en.bossType === 'frost_archon') {
              const ang = en.telegraphAngle ?? 0;
              ctx!.beginPath();
              ctx!.moveTo(en.x, en.y);
              ctx!.lineTo(en.x + Math.cos(ang) * 320, en.y + Math.sin(ang) * 320);
              ctx!.stroke();
            } else {
              ctx!.beginPath();
              ctx!.arc(en.x, en.y, en.r + 36 + Math.sin(elapsed * 22) * 6, 0, Math.PI * 2);
              ctx!.stroke();
            }
            ctx!.restore();
          }
          ctx!.fillStyle = en.hitFlash > 0 ? '#ffffff' : bDef.color;
          ctx!.strokeStyle = en.bossPhase === 2 ? '#fef08a' : '#0f172a';
          ctx!.lineWidth = en.bossPhase === 2 ? 4 : 2.8;
          ctx!.beginPath(); ctx!.arc(en.x, en.y, en.r, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
          // Boss Crown Silhouette
          ctx!.fillStyle = bDef.accent;
          ctx!.beginPath();
          ctx!.moveTo(en.x - 16, en.y - en.r + 2);
          ctx!.lineTo(en.x - 12, en.y - en.r - 12);
          ctx!.lineTo(en.x, en.y - en.r - 4);
          ctx!.lineTo(en.x + 12, en.y - en.r - 12);
          ctx!.lineTo(en.x + 16, en.y - en.r + 2);
          ctx!.closePath();
          ctx!.fill();

          // Top-Center Boss Nameplate & HP Bar!
          const bw = 340, bx = W / 2 - bw / 2, by = 16;
          ctx!.fillStyle = 'rgba(10, 8, 28, 0.88)';
          ctx!.strokeStyle = bDef.color;
          ctx!.lineWidth = 2;
          ctx!.beginPath(); ctx!.roundRect(bx - 12, by - 4, bw + 24, 34, 10); ctx!.fill(); ctx!.stroke();
          ctx!.fillStyle = '#ffffff'; ctx!.font = '900 11.5px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
          ctx!.fillText(`👑 ${en.bossName || 'Floor Boss'} · Phase ${en.bossPhase || 1} (${bDef.attackHint})`, W / 2, by + 10);
          ctx!.fillStyle = '#1e1b4b'; ctx!.fillRect(bx, by + 16, bw, 8);
          ctx!.fillStyle = en.bossPhase === 2 ? '#fef08a' : bDef.color;
          ctx!.fillRect(bx, by + 16, bw * Math.max(0, en.hp / en.maxHp), 8);
        } else {
          ctx!.fillStyle = en.hitFlash > 0 ? '#ffffff' : en.kind === 'slime' ? '#4ade80' : en.kind === 'skeleton' ? '#e2e8f0' : en.kind === 'frost_wisp' ? '#38bdf8' : '#a855f7';
          ctx!.strokeStyle = '#0f172a'; ctx!.lineWidth = 2.2;
          ctx!.beginPath(); ctx!.arc(en.x, en.y, en.r, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
          ctx!.fillStyle = '#0f172a'; ctx!.fillRect(en.x - en.r, en.y - en.r - 10, en.r * 2, 5);
          ctx!.fillStyle = '#fb7185';
          ctx!.fillRect(en.x - en.r, en.y - en.r - 10, en.r * 2 * Math.max(0, en.hp / en.maxHp), 5);
        }
      }

      // Orbiting Spark Blades
      if (player.upgrades.has('orbit_blades')) {
        for (let b = 0; b < 2; b++) {
          const ang = elapsed * 4.5 + b * Math.PI;
          ctx!.fillStyle = '#38bdf8'; ctx!.strokeStyle = '#fef08a'; ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.arc(player.x + Math.cos(ang) * 52, player.y - 14 + Math.sin(ang) * 52, 8, 0, Math.PI * 2);
          ctx!.fill(); ctx!.stroke();
        }
      }

      // Bullets
      for (const b of bullets) {
        ctx!.fillStyle = b.color;
        ctx!.beginPath(); ctx!.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx!.fill();
      }

      // PLAYER EQUIPPED GEARED SPRITE!
      drawArticulatedSpriteWithGear(ctx!, sprite, spriteImg, {
        x: player.x,
        y: player.y + 10,
        size: 58,
        facing: player.facing,
        elapsed,
        walkPhase: player.walkPhase,
        moving: Math.hypot(player.vx, player.vy) > 10,
        loadout,
      });

      // Popups
      for (const p of popups) {
        ctx!.save(); ctx!.globalAlpha = Math.min(1, p.life); ctx!.fillStyle = p.color;
        ctx!.font = '900 15px "Plus Jakarta Sans", sans-serif'; ctx!.textAlign = 'center';
        ctx!.fillText(p.text, p.x, p.y); ctx!.restore();
      }

      // MINI-ROOM DUNGEON MAP (TOP-RIGHT CORNER OF CANVAS!)
      const mmX = W - 118, mmY = 26;
      ctx!.fillStyle = 'rgba(10, 8, 28, 0.84)';
      ctx!.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx!.lineWidth = 1.5;
      ctx!.beginPath(); ctx!.roundRect(mmX - 10, mmY - 8, 102, 82, 10); ctx!.fill(); ctx!.stroke();
      for (const r of rooms) {
        const rx = mmX + r.gx * 28;
        const ry = mmY + (r.gy + 1) * 22;
        ctx!.fillStyle =
          r.id === curRoomIdx
            ? '#fbbf24'
            : r.type === 'boss'
              ? '#e11d48'
              : r.type === 'shrine'
                ? '#34d399'
                : r.type === 'treasure'
                  ? '#38bdf8'
                  : r.visited
                    ? '#6366f1'
                    : 'rgba(255,255,255,0.18)';
        ctx!.fillRect(rx, ry, 22, 15);
      }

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
  }, [runSeed]);

  const cryptBounties = (economy?.activeBounties ?? [])
    .map((b) => ({ active: b, def: BOUNTY_POOL.find((d) => d.id === b.defId) }))
    .filter((x) => x.def && (x.def.metric === 'crypt_floor' || x.def.metric === 'crypt_boss'));
  const totalBoxes = getTotalUnopenedBoxes(economy);

  return (
    <div ref={stageRef} className="cabinet-frame overflow-hidden rounded-3xl border-2 border-amber-400/40">
      {/* Stone & Gold RPG Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 bg-[#1b1535] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <span className="inline-flex items-center gap-1.5 font-display text-sm text-amber-300">
            <Swords className="h-4 w-4" />
            CRYPT OF SPARKS
          </span>
          <span className="rounded-lg bg-rose-500/20 px-2.5 py-1 tabular-nums text-rose-200">
            <Heart className="mr-1 inline h-3 w-3" />{hp}/{maxHp}
          </span>
          <span className="rounded-lg bg-amber-400/15 px-2.5 py-1 tabular-nums text-amber-200">Floor {floor} · Lv.{level}</span>
          <span className="rounded-lg bg-yellow-400/15 px-2.5 py-1 tabular-nums text-yellow-200">{gold}G</span>
          <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 tabular-nums text-cyan-200">{score} Pts</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => actionsRef.current.triggerDash()}
            disabled={!dashReady || phase !== 'playing'}
            className="btn-arcade btn-arcade-cyan rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
          >
            Dash (Space)
          </button>
          <button
            type="button"
            onClick={() => actionsRef.current.triggerSkill()}
            disabled={!skillReady || phase !== 'playing'}
            className="btn-arcade btn-arcade-pink rounded-xl px-2.5 py-1.5 text-xs disabled:opacity-45"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Nova (E)</span>
          </button>
          <button type="button" onClick={() => setWardrobeOpen(true)} className="btn-arcade btn-arcade-indigo rounded-xl px-2.5 py-1.5 text-xs">
            <Shirt className="h-3.5 w-3.5 text-cyan-300" />
          </button>
          <button type="button" onClick={startRun} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Restart">
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} className="btn-arcade btn-arcade-indigo rounded-xl p-1.5" aria-label="Toggle Mute">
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

      {/* Dungeon Arena Canvas */}
      <div className="relative aspect-video w-full bg-[#120e24]">
        <canvas ref={canvasRef} width={900} height={506} className="block h-full w-full touch-none" />

        {/* Shrine Shop Bar (when standing inside a Campfire Shrine room!) */}
        {phase === 'playing' && roomType === 'shrine' && (
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl border border-amber-300/50 bg-[#151034]/95 px-3 py-2 text-xs shadow-2xl">
            <span className="inline-flex items-center gap-1 font-extrabold text-amber-300">
              <Flame className="h-3.5 w-3.5" /> Shrine Relics:
            </span>
            <button type="button" onClick={() => actionsRef.current.buyShrineRelic('atk')} className="btn-arcade btn-arcade-gold rounded-lg px-2.5 py-1 text-[11px]">
              +8 Atk (25G)
            </button>
            <button type="button" onClick={() => actionsRef.current.buyShrineRelic('hp')} className="btn-arcade btn-arcade-mint rounded-lg px-2.5 py-1 text-[11px]">
              +30 Max HP (25G)
            </button>
            <button type="button" onClick={() => actionsRef.current.buyShrineRelic('heal')} className="btn-arcade btn-arcade-cyan rounded-lg px-2.5 py-1 text-[11px]">
              Heal (15G)
            </button>
          </div>
        )}

        {/* Ready Overlay with Persistent Arcane Forge Upgrades Tab! */}
        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#0c0920]/88 p-4 text-center backdrop-blur-sm">
            <div className="mb-3 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#151138] p-1">
              <button
                type="button"
                onClick={() => setForgeOpen(false)}
                className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${!forgeOpen ? 'bg-amber-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Swords className="mr-1 inline h-3.5 w-3.5" />Delve
              </button>
              <button
                type="button"
                onClick={() => setForgeOpen(true)}
                className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${forgeOpen ? 'bg-cyan-400 text-slate-950' : 'text-indigo-200 hover:text-white'}`}
              >
                <Wrench className="mr-1 inline h-3.5 w-3.5" />Arcane Forge ({economy?.dungeonSparks ?? 0}⚡)
              </button>
            </div>

            {!forgeOpen ? (
              <>
                <span className="rounded-full border border-amber-400/45 bg-amber-400/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                  Named Multi-Phase Bosses · Boss-Only Gear
                </span>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-white">CRYPT OF SPARKS</h2>
                <p className="mt-1 max-w-md text-xs text-indigo-100/85">
                  WASD / Arrows / Touch Drag · Space Dash · E Spark Nova. Defeat Cinder Warden, Frost Archon &amp; Void Sovereign for Rare/Holo-Gold Crates &amp; exclusive Boss Gear!
                </p>
                <button type="button" onClick={startRun} className="btn-arcade btn-arcade-gold mt-4 rounded-2xl px-7 py-3 text-sm">
                  <Play className="h-4 w-4" />
                  <span>Enter the Crypt</span>
                </button>
              </>
            ) : (
              <div className="w-full max-w-2xl rounded-2xl border border-cyan-300/35 bg-[#141036]/95 p-3.5 text-left">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="text-amber-300">⚡ {economy?.dungeonSparks ?? 0} Dungeon Sparks</span>
                  <span className="text-cyan-200"><Coins className="mr-0.5 inline h-3.5 w-3.5" />{wallet?.tokens ?? 0}T</span>
                </div>
                {forgeMsg && <div className="mb-2 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-center text-[11px] font-bold text-emerald-200">{forgeMsg}</div>}
                <div className="grid gap-2 sm:grid-cols-2">
                  {CRYPT_UPGRADES.map((u) => {
                    const rank = economy?.cryptUpgrades[u.id] ?? 0;
                    const maxed = rank >= u.maxRank;
                    const sCost = getUpgradeCost(u.baseCurrencyCost, rank);
                    const tCost = getUpgradeCost(u.tokenCostStep, rank);
                    return (
                      <div key={u.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0d0a24] px-3 py-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">{u.name} <span className="text-cyan-300">Lv.{rank}/{u.maxRank}</span></div>
                          <div className="text-[10px] text-indigo-200/80">{u.effectLabel}</div>
                        </div>
                        {maxed ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-extrabold text-emerald-300">MAX</span>
                        ) : (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => handleBuyForge(u.id, false)} className="btn-arcade btn-arcade-cyan rounded-lg px-2 py-1 text-[10px]">{sCost}⚡</button>
                            <button type="button" onClick={() => handleBuyForge(u.id, true)} className="btn-arcade btn-arcade-gold rounded-lg px-2 py-1 text-[10px]">{tCost}T</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 text-center">
                  <button type="button" onClick={startRun} className="btn-arcade btn-arcade-gold rounded-xl px-6 py-2 text-xs">
                    <Play className="h-3.5 w-3.5" /><span>Enter Crypt With Upgrades</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Level-Up Pick 1 of 3 Upgrades */}
        {phase === 'levelup' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#09061a]/85 p-4 backdrop-blur-md">
            <div className="w-full max-w-xl rounded-3xl border-2 border-cyan-400/50 bg-[#16123a] p-5 text-center shadow-2xl">
              <h3 className="font-display text-2xl font-extrabold text-amber-300">Level {level}! Pick 1 Upgrade</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {upgradeChoices.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => actionsRef.current.pickUpgrade(u.id)}
                    className="flex flex-col items-center rounded-2xl border-2 border-indigo-300/30 bg-[#100d2a] p-3.5 text-center transition hover:-translate-y-1 hover:border-amber-300"
                  >
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: u.color }} />
                    <span className="mt-2 font-display text-sm font-extrabold text-white">{u.name}</span>
                    <span className="mt-1 text-[11px] text-indigo-200/85">{u.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Boss Cleared -> Boss Loot Chest Explosion + Descend OR Extract! */}
        {phase === 'boss_clear' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#09061a]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/65 bg-[#18133e] p-5 text-center shadow-2xl">
              <Crown className="mx-auto h-8 w-8 text-amber-300" />
              <h3 className="mt-1 font-display text-2xl font-extrabold text-white">{lastBossName} Vanquished!</h3>
              {bossLoot && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
                    <span className="rounded-xl bg-amber-400/20 px-2.5 py-1 text-amber-200">+{bossLoot.tokensEarned}T</span>
                    <span className="rounded-xl bg-cyan-500/20 px-2.5 py-1 text-cyan-200">+{bossLoot.currencyEarned}⚡ Sparks</span>
                    <span className="rounded-xl border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-amber-100">
                      🎁 +1 {bossLoot.crateTier === 'holo_gold' ? 'Holo-Gold' : 'Rare'} Crate
                    </span>
                  </div>
                  {bossLoot.bossGear && (
                    <div className={`mx-auto max-w-sm rounded-2xl border-2 ${GEAR_RARITY_META[bossLoot.bossGear.rarity].borderClass} bg-[#110d2e] p-2.5`}>
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/70 bg-rose-500/25 px-2 py-0.5 text-[10px] font-extrabold text-rose-100">
                        <Crown className="h-3 w-3 text-amber-300" /> BOSS DROP
                      </span>
                      <div className="mt-1 font-display text-base font-extrabold text-white">{bossLoot.bossGear.name}</div>
                      <div className="text-[11px] text-indigo-200/80">
                        {bossLoot.isDuplicateBossGear ? 'Duplicate → Bonus Tokens refunded!' : 'Unlocked in your Sprite Wardrobe!'}
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => actionsRef.current.descendFloor()} className="btn-arcade btn-arcade-pink rounded-xl px-4 py-2 text-xs">
                  <Swords className="h-3.5 w-3.5" />
                  <span>Floor {floor + 1}</span>
                </button>
                <button type="button" onClick={() => actionsRef.current.extractNow()} className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Bank &amp; Extract</span>
                </button>
                <button type="button" onClick={() => setLootOpen(true)} className="btn-arcade btn-arcade-cyan rounded-xl px-4 py-2 text-xs">
                  <Gift className="h-3.5 w-3.5" />
                  <span>3D Vault ({totalBoxes})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Run Summary Overlay */}
        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#08061a]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/55 bg-[#151138] p-5 text-center shadow-2xl">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-2xl font-extrabold text-white">Delve Complete!</h3>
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
                  <Gift className="h-3.5 w-3.5" />
                  <span>Earned a Gear Loot Box!</span>
                </div>
              )}
              {summary.unlockedAwards.length > 0 && (
                <div className="mt-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  <Award className="mr-1 inline h-3.5 w-3.5" />
                  Unlocked: {summary.unlockedAwards.map((a) => a.title).join(', ')}
                </div>
              )}
              {cryptBounties.length > 0 && (
                <div className="mt-2 space-y-1 text-left text-[11px]">
                  {cryptBounties.map(({ active, def }) => def && (
                    <div key={def.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-indigo-100">
                      <span>Hunt: {def.title}</span>
                      <span className="font-extrabold text-emerald-300">{active.progress}/{def.target}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={startRun} className="btn-arcade btn-arcade-mint rounded-xl px-5 py-2 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /><span>Delve Again</span>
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
