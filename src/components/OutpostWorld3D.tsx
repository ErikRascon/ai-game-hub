import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import {
  OUTPOST_COVER,
  OUTPOST_CX,
  OUTPOST_CY,
  OUTPOST_EXTRACTION_BEACON,
  OUTPOST_H,
  OUTPOST_SCALE,
  OUTPOST_SUBWAY_VENTS,
  OUTPOST_W,
} from '../lib/outpostMap';
import { drawArticulatedSpriteWithGear, type SpriteGearLoadout } from '../lib/spriteGear';
import { type ArcadeSprite } from '../lib/sprites';
import type { GfxQuality } from '../lib/gfxPrefs';

export type OutpostStructureKind = 'barricade' | 'turret' | 'beacon' | 'generator';
export type OutpostZombieKind = 'shambler' | 'runner' | 'brute' | 'boss_juggernaut' | 'boss_spore';

export interface OutpostPadSnap {
  id: number;
  x: number;
  y: number;
  kind: OutpostStructureKind | null;
  level: number;
  hp: number;
  maxHp: number;
  aimAngle: number;
  muzzleFlash: number;
}

export interface OutpostCrateSnap {
  id: number;
  x: number;
  y: number;
  isCar: boolean;
}

export interface OutpostBarrelSnap {
  id: number;
  x: number;
  y: number;
  hp: number;
  hitFlash: number;
}

export interface OutpostSolarNodeSnap {
  id: number;
  x: number;
  y: number;
  charge: number; // 0..1
  overcharged: boolean;
}

export interface OutpostBlastSnap {
  x: number;
  y: number;
  radius: number;
  age: number;
  maxAge: number;
  color: string;
}

export interface OutpostDashGhostSnap {
  x: number;
  y: number;
  life: number;
}

export interface OutpostSpriteSnap {
  id: string;
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  x: number;
  y: number;
  facing?: 1 | -1;
  loadout?: SpriteGearLoadout;
  isWingman?: boolean;
  dazed?: boolean;
  recoil?: number;
}

export interface OutpostZombieSnap {
  id: number;
  kind: OutpostZombieKind;
  bossName?: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  r: number;
  hitFlash: number;
}

export interface OutpostShotSnap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
}

export interface Outpost3DStateRef {
  elapsed: number;
  nightMode: boolean;
  solarOverdrive: boolean;
  cameraShake: number;
  aimX: number;
  aimY: number;
  showAimReticle: boolean;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    aimAngle: number;
    walkPhase: number;
    muzzleFlash: number;
    dashing: boolean;
    hitFlash: number;
    recoil: number;
    speedNorm: number;
  };
  sprite: ArcadeSprite;
  spriteImg: HTMLImageElement | undefined;
  loadout: SpriteGearLoadout;
  pads: OutpostPadSnap[];
  crates: OutpostCrateSnap[];
  barrels: OutpostBarrelSnap[];
  solarNodes: OutpostSolarNodeSnap[];
  blasts: OutpostBlastSnap[];
  dashGhosts: OutpostDashGhostSnap[];
  stranded: OutpostSpriteSnap[];
  squad: OutpostSpriteSnap[];
  zombies: OutpostZombieSnap[];
  shots: OutpostShotSnap[];
  raycastToArena: ((ndcX: number, ndcY: number) => { x: number; y: number } | null) | null;
  projectToNorm: ((ax: number, ay: number, lift?: number) => { nx: number; ny: number } | null) | null;
}

interface Props {
  stateRef: React.MutableRefObject<Outpost3DStateRef | null>;
  quality: GfxQuality;
  onReady: () => void;
}

const MAX_CRATES = 12;
const MAX_BARRELS = 8;
const MAX_BLASTS = 10;
const MAX_GHOSTS = 10;
const MAX_STRANDED = 4;
const MAX_SQUAD = 12;
const MAX_ZOMBIES = 56;
const MAX_SHOTS = 64;

function toWorldX(ax: number): number {
  return (ax - OUTPOST_CX) * OUTPOST_SCALE;
}
function toWorldZ(ay: number): number {
  return (ay - OUTPOST_CY) * OUTPOST_SCALE;
}

// =============================================================================
// PROCEDURAL PBR 4-SECTOR COMPOUND FLOOR TEXTURE + HD-2D ZOMBIE CUTOUTS
// =============================================================================
function createOutpostGroundTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 896;
  const ctx = c.getContext('2d')!;
  const sx = c.width / OUTPOST_W;
  const sy = c.height / OUTPOST_H;

  // Dark weathered concrete base
  const bg = ctx.createRadialGradient(
    OUTPOST_CX * sx,
    OUTPOST_CY * sy,
    40,
    OUTPOST_CX * sx,
    OUTPOST_CY * sy,
    820
  );
  bg.addColorStop(0, '#2a334a');
  bg.addColorStop(0.5, '#1d2438');
  bg.addColorStop(1, '#101524');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // West Abandoned Highway Convoy asphalt strip
  ctx.fillStyle = 'rgba(15, 20, 32, 0.56)';
  ctx.fillRect(45 * sx, 60 * sy, 395 * sx, 780 * sy);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(245 * sx, 75 * sy);
  ctx.lineTo(245 * sx, 825 * sy);
  ctx.stroke();
  ctx.setLineDash([]);

  // North Collapsed Subway / Bunker Ruin concrete platform & tracks
  ctx.fillStyle = 'rgba(30, 22, 42, 0.52)';
  ctx.fillRect(465 * sx, 38 * sy, 630 * sx, 196 * sy);
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.38)';
  ctx.lineWidth = 3;
  ctx.strokeRect(475 * sx, 46 * sy, 610 * sx, 180 * sy);
  // Dual rusted transit rail lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(490 * sx, 94 * sy);
  ctx.lineTo(1070 * sx, 94 * sy);
  ctx.moveTo(490 * sx, 120 * sy);
  ctx.lineTo(1070 * sx, 120 * sy);
  ctx.stroke();

  // East Solar Relay & Turret Ridge tech deck + power conduits
  ctx.fillStyle = 'rgba(14, 34, 52, 0.45)';
  ctx.fillRect(1110 * sx, 120 * sy, 405 * sx, 660 * sy);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.36)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1325 * sx, 325 * sy);
  ctx.lineTo(935 * sx, 450 * sy);
  ctx.moveTo(1325 * sx, 575 * sy);
  ctx.lineTo(935 * sx, 450 * sy);
  ctx.stroke();

  // Concrete slab expansion grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= c.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y <= c.height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }

  // Subtle weathered rubble grain
  for (let i = 0; i < 620; i++) {
    const rx = (i * 317) % c.width;
    const ry = (i * 223) % c.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(10, 14, 26, 0.28)' : 'rgba(148, 163, 184, 0.07)';
    ctx.fillRect(rx, ry, 4 + (i % 6), 3 + (i % 5));
  }

  // Central Outpost Plaza quarantine ring
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(OUTPOST_CX * sx, OUTPOST_CY * sy, 178 * sx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Extraction Beacon pad decal
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(OUTPOST_EXTRACTION_BEACON.x * sx, OUTPOST_EXTRACTION_BEACON.y * sy, 28 * sx, 0, Math.PI * 2);
  ctx.stroke();

  // Outer compound perimeter hazard line
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, c.width - 48, c.height - 48);

  // Scorched central campfire pit
  const pit = ctx.createRadialGradient(
    OUTPOST_CX * sx,
    OUTPOST_CY * sy,
    6,
    OUTPOST_CX * sx,
    OUTPOST_CY * sy,
    46
  );
  pit.addColorStop(0, '#09090f');
  pit.addColorStop(0.65, 'rgba(30, 27, 46, 0.72)');
  pit.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pit;
  ctx.beginPath();
  ctx.arc(OUTPOST_CX * sx, OUTPOST_CY * sy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createZombieCutoutTexture(kind: OutpostZombieKind): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const isBoss = kind === 'boss_juggernaut' || kind === 'boss_spore';

  const bodyCol =
    kind === 'boss_juggernaut'
      ? '#be123c'
      : kind === 'boss_spore'
        ? '#15803d'
        : kind === 'brute'
          ? '#7e22ce'
          : kind === 'runner'
            ? '#d97706'
            : '#22c55e';
  const hiCol =
    kind === 'boss_juggernaut'
      ? '#fb7185'
      : kind === 'boss_spore'
        ? '#4ade80'
        : kind === 'brute'
          ? '#c084fc'
          : kind === 'runner'
            ? '#fcd34d'
            : '#86efac';
  const eyeCol =
    kind === 'boss_juggernaut'
      ? '#fef08a'
      : kind === 'boss_spore'
        ? '#a3e635'
        : '#f43f5e';

  ctx.save();
  ctx.translate(80, 142);
  ctx.scale(1.22, 1.22);

  // Legs
  ctx.strokeStyle = '#09071a';
  ctx.lineWidth = isBoss ? 14 : 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -28);
  ctx.lineTo(-18, -6);
  ctx.moveTo(14, -28);
  ctx.lineTo(18, -6);
  ctx.stroke();

  // Torso
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = isBoss ? '#fef08a' : '#09071a';
  ctx.lineWidth = isBoss ? 4.5 : 3.5;
  ctx.beginPath();
  if (kind === 'boss_juggernaut' || kind === 'brute') {
    ctx.roundRect(-34, -84, 68, 60, 18);
  } else if (kind === 'runner') {
    ctx.roundRect(-22, -74, 44, 48, 16);
  } else {
    ctx.roundRect(-26, -78, 52, 54, 16);
  }
  ctx.fill();
  ctx.stroke();

  // Cel highlight
  ctx.fillStyle = hiCol;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(-6, -68, isBoss ? 22 : 14, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (kind === 'boss_juggernaut') {
    ctx.fillStyle = '#fef08a';
    for (const sx of [-28, 0, 28]) {
      ctx.beginPath();
      ctx.moveTo(sx - 8, -82);
      ctx.lineTo(sx, -104);
      ctx.lineTo(sx + 8, -82);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'boss_spore') {
    ctx.fillStyle = '#bef264';
    for (const [sx, sy, sr] of [[-24, -86, 11], [22, -84, 10], [0, -94, 12]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Visor/brow + glowing eyes
  ctx.fillStyle = '#09071a';
  ctx.beginPath();
  ctx.roundRect(-18, -64, 36, 15, 6);
  ctx.fill();

  ctx.fillStyle = eyeCol;
  ctx.beginPath();
  ctx.arc(-8, -56, isBoss ? 5.5 : 4, 0, Math.PI * 2);
  ctx.arc(8, -56, isBoss ? 5.5 : 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09071a';
  ctx.beginPath();
  ctx.roundRect(-12, -43, 24, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-8, -43, 4, 4);
  ctx.fillRect(4, -43, 4, 4);

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// =============================================================================
// VELOCITY + AIM LOOK-AHEAD CAMERA RIG + MICRO-SHAKE + RAYCAST BRIDGE
// =============================================================================
function TacticalCameraRig({ stateRef, onReady }: { stateRef: Props['stateRef']; onReady: () => void }) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0.2, 0));
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const groundPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const tmpHit = useMemo(() => new THREE.Vector3(), []);
  const tmpProj = useMemo(() => new THREE.Vector3(), []);
  const readyCount = useRef(0);
  const firedReady = useRef(false);

  const raycastFn = useMemo(
    () => (ndcX: number, ndcY: number) => {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const hit = raycaster.ray.intersectPlane(groundPlane, tmpHit);
      if (!hit) return null;
      return {
        x: Math.max(24, Math.min(OUTPOST_W - 24, hit.x / OUTPOST_SCALE + OUTPOST_CX)),
        y: Math.max(24, Math.min(OUTPOST_H - 24, hit.z / OUTPOST_SCALE + OUTPOST_CY)),
      };
    },
    [camera, raycaster, groundPlane, tmpHit]
  );

  const projectFn = useMemo(
    () => (ax: number, ay: number, lift = 1.4) => {
      tmpProj.set(toWorldX(ax), lift, toWorldZ(ay));
      tmpProj.project(camera);
      return {
        nx: (tmpProj.x + 1) * 0.5,
        ny: (1 - tmpProj.y) * 0.5,
      };
    },
    [camera, tmpProj]
  );

  useEffect(() => {
    const st = stateRef.current;
    if (st) {
      st.raycastToArena = raycastFn;
      st.projectToNorm = projectFn;
    }
    return () => {
      if (stateRef.current) {
        stateRef.current.raycastToArena = null;
        stateRef.current.projectToNorm = null;
      }
    };
  }, [stateRef, raycastFn, projectFn]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const st = stateRef.current;
    let shakeX = 0;
    let shakeZ = 0;
    if (st) {
      if (!st.raycastToArena) st.raycastToArena = raycastFn;
      if (!st.projectToNorm) st.projectToNorm = projectFn;

      // Smooth player tracking + velocity & aim look-ahead clamped cleanly inside the compound
      const px = toWorldX(st.player.x);
      const pz = toWorldZ(st.player.y);
      const velLeadX = (st.player.vx / 260) * 1.5;
      const velLeadZ = (st.player.vy / 260) * 1.1;
      const aimLeadX = st.showAimReticle ? Math.cos(st.player.aimAngle) * 1.45 : 0;
      const aimLeadZ = st.showAimReticle ? Math.sin(st.player.aimAngle) * 1.05 : 0;

      const wantX = Math.max(-18.5, Math.min(18.5, px + velLeadX + aimLeadX));
      const wantZ = Math.max(-9.8, Math.min(9.8, pz + velLeadZ + aimLeadZ));
      targetRef.current.x += (wantX - targetRef.current.x) * Math.min(1, dt * 6.2);
      targetRef.current.z += (wantZ - targetRef.current.z) * Math.min(1, dt * 6.2);

      if (st.cameraShake > 0.01) {
        const s = st.cameraShake * 0.42;
        shakeX = Math.sin(st.elapsed * 64) * s;
        shakeZ = Math.cos(st.elapsed * 53) * s;
      }
    }

    camera.position.set(targetRef.current.x + shakeX, 17.8, targetRef.current.z + 18.4 + shakeZ);
    camera.lookAt(targetRef.current.x + shakeX * 0.4, 0.25, targetRef.current.z - 0.5);

    if (!firedReady.current) {
      readyCount.current += 1;
      if (readyCount.current >= 3) {
        firedReady.current = true;
        onReady();
      }
    }
  });

  return null;
}

// =============================================================================
// DYNAMIC DAY / NIGHT & COMBAT LIGHTING + ATMOSPHERIC FOG
// =============================================================================
function OutpostLighting({ stateRef, quality }: { stateRef: Props['stateRef']; quality: GfxQuality }) {
  const { scene } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const playerLightRef = useRef<THREE.PointLight>(null);
  const beaconLightsRef = useRef<Array<THREE.PointLight | null>>([]);
  const bossLightRef = useRef<THREE.PointLight>(null);
  const nightBlendRef = useRef(0);

  const dayBg = useMemo(() => new THREE.Color('#192136'), []);
  const nightBg = useMemo(() => new THREE.Color('#050712'), []);
  const curBg = useMemo(() => new THREE.Color('#192136'), []);
  const daySun = useMemo(() => new THREE.Color('#ffeed6'), []);
  const nightMoon = useMemo(() => new THREE.Color('#5a72cc'), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const st = stateRef.current;
    const isNight = Boolean(st?.nightMode);
    const targetBlend = isNight ? 1 : 0;
    nightBlendRef.current += (targetBlend - nightBlendRef.current) * Math.min(1, dt * 2.4);
    const nb = nightBlendRef.current;
    const t = st?.elapsed ?? 0;

    curBg.copy(dayBg).lerp(nightBg, nb);
    scene.background = curBg;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(curBg);
      scene.fog.near = 28 - nb * 8;
      scene.fog.far = 72 - nb * 18;
    }

    if (sunRef.current) {
      sunRef.current.intensity = 2.15 - nb * 1.55;
      sunRef.current.color.copy(daySun).lerp(nightMoon, nb);
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = 0.88 - nb * 0.56;
    }
    if (fireLightRef.current) {
      const flick = 0.9 + Math.sin(t * 14) * 0.1 + Math.cos(t * 23) * 0.05;
      fireLightRef.current.intensity = (3.6 + nb * 7.8) * flick;
    }
    if (playerLightRef.current && st) {
      const px = toWorldX(st.player.x);
      const pz = toWorldZ(st.player.y);
      const fx = Math.cos(st.player.aimAngle) * 2.2;
      const fz = Math.sin(st.player.aimAngle) * 2.2;
      playerLightRef.current.position.set(px + fx, 1.8, pz + fz);
      playerLightRef.current.intensity = (0.7 + nb * 6.4) + st.player.muzzleFlash * 6.2;
    }

    if (st) {
      const beacons = st.pads.filter((p) => p.kind === 'beacon');
      for (let i = 0; i < 3; i++) {
        const bl = beaconLightsRef.current[i];
        if (!bl) continue;
        const b = beacons[i];
        if (b) {
          bl.position.set(toWorldX(b.x), 2.2, toWorldZ(b.y));
          bl.intensity = (2.2 + nb * 5.6) * (0.94 + Math.sin(t * 8 + i) * 0.06);
        } else {
          bl.intensity = 0;
        }
      }

      if (bossLightRef.current) {
        const boss = st.zombies.find((z) => z.kind === 'boss_juggernaut' || z.kind === 'boss_spore');
        if (boss) {
          bossLightRef.current.position.set(toWorldX(boss.x), 3.0, toWorldZ(boss.y));
          bossLightRef.current.color.set(boss.kind === 'boss_spore' ? '#4ade80' : '#f43f5e');
          bossLightRef.current.intensity = 6.8 + Math.sin(t * 9) * 1.5;
        } else {
          bossLightRef.current.intensity = 0;
        }
      }
    }
  });

  return (
    <>
      <fog attach="fog" args={['#192136', 28, 72]} />
      <hemisphereLight ref={hemiRef} args={['#93c5fd', '#0f172a', 0.88]} />
      <directionalLight
        ref={sunRef}
        position={[-16, 26, 14]}
        intensity={2.15}
        castShadow
        shadow-mapSize-width={quality === 'high' ? 1024 : 512}
        shadow-mapSize-height={quality === 'high' ? 1024 : 512}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-near={2}
        shadow-camera-far={70}
        shadow-bias={-0.0006}
      />
      <pointLight ref={fireLightRef} position={[0, 2.2, 0]} color="#fb923c" intensity={4} distance={16} decay={1.6} />
      <pointLight ref={playerLightRef} position={[0, 1.8, 1.5]} color="#fef9c3" intensity={1} distance={12} decay={1.6} />
      {[0, 1, 2].map((i) => (
        <pointLight
          key={i}
          ref={(el) => {
            beaconLightsRef.current[i] = el;
          }}
          color="#fbbf24"
          intensity={0}
          distance={13}
          decay={1.6}
        />
      ))}
      <pointLight ref={bossLightRef} color="#f43f5e" intensity={0} distance={14} decay={1.6} />
    </>
  );
}

// =============================================================================
// 4-SECTOR COMPOUND ARCHITECTURE, COVER OBSTACLES & EXTRACTION BEACON
// =============================================================================
function OutpostCompound({ stateRef }: { stateRef: Props['stateRef'] }) {
  const groundTex = useMemo(() => createOutpostGroundTexture(), []);
  const flameOuterRef = useRef<THREE.Mesh>(null);
  const flameInnerRef = useRef<THREE.Mesh>(null);
  const extractRingRef = useRef<THREE.Mesh>(null);

  useEffect(() => () => groundTex.dispose(), [groundTex]);

  useFrame(() => {
    const st = stateRef.current;
    const t = st?.elapsed ?? 0;
    if (flameOuterRef.current) {
      flameOuterRef.current.scale.set(1, 0.9 + Math.sin(t * 14) * 0.18, 1);
      flameOuterRef.current.rotation.y = t * 1.4;
    }
    if (flameInnerRef.current) {
      flameInnerRef.current.scale.set(1, 0.95 + Math.cos(t * 18) * 0.2, 1);
    }
    if (extractRingRef.current) {
      extractRingRef.current.rotation.z = t * 1.2;
      const pulse = 1 + Math.sin(t * 4.5) * 0.08;
      extractRingRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const floorW = OUTPOST_W * OUTPOST_SCALE + 4;
  const floorH = OUTPOST_H * OUTPOST_SCALE + 4;

  return (
    <group>
      {/* Main 4-Sector PBR Concrete Compound Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[floorW, floorH]} />
        <meshStandardMaterial map={groundTex} roughness={0.84} metalness={0.14} />
      </mesh>

      {/* 4 Sector Cover Structures (Subway Bunker Walls, Highway Convoy Trucks, Solar Ridge Barriers) */}
      {OUTPOST_COVER.map((c) => {
        const wx = toWorldX(c.x);
        const wz = toWorldZ(c.y);
        const ww = c.w * OUTPOST_SCALE;
        const wd = c.h * OUTPOST_SCALE;
        if (c.kind === 'truck') {
          return (
            <group key={c.id} position={[wx, 0, wz]}>
              {/* Wrecked Convoy Cargo Bed */}
              <mesh position={[-ww * 0.12, c.height3d * 0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[ww * 0.72, c.height3d * 0.9, wd * 0.92]} />
                <meshStandardMaterial color="#3b475f" metalness={0.55} roughness={0.52} />
              </mesh>
              {/* Armored Cab */}
              <mesh position={[ww * 0.34, c.height3d * 0.38, 0]} castShadow receiveShadow>
                <boxGeometry args={[ww * 0.3, c.height3d * 0.76, wd * 0.84]} />
                <meshStandardMaterial color="#9a3412" metalness={0.42} roughness={0.58} />
              </mesh>
              {/* Dim Hazard Headlight Strip */}
              <mesh position={[ww * 0.49, 0.32, 0]}>
                <boxGeometry args={[0.06, 0.14, wd * 0.65]} />
                <meshBasicMaterial color={[2.1, 1.35, 0.35]} toneMapped={false} />
              </mesh>
            </group>
          );
        }
        return (
          <group key={c.id} position={[wx, 0, wz]}>
            <mesh position={[0, c.height3d * 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[ww, c.height3d, wd]} />
              <meshStandardMaterial
                color={c.kind === 'ridge_wall' ? '#1e3a52' : '#2a3044'}
                roughness={0.82}
                metalness={0.32}
              />
            </mesh>
            <mesh position={[0, c.height3d + 0.04, 0]}>
              <boxGeometry args={[ww * 0.86, 0.08, wd * 0.5]} />
              <meshBasicMaterial
                color={c.kind === 'ridge_wall' ? [0.35, 1.65, 2.2] : [2.0, 0.45, 0.55]}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* North Subway Ambush Vents */}
      {OUTPOST_SUBWAY_VENTS.map(([vx, vy], idx) => (
        <group key={idx} position={[toWorldX(vx), 0.06, toWorldZ(vy)]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.1, 1.25]} />
            <meshStandardMaterial color="#090714" roughness={0.95} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.68, 0.86, 4]} />
            <meshBasicMaterial color={[2.2, 0.3, 0.45]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Central Extraction Beacon Pad */}
      <group position={[toWorldX(OUTPOST_EXTRACTION_BEACON.x), 0.04, toWorldZ(OUTPOST_EXTRACTION_BEACON.y)]}>
        <mesh ref={extractRingRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.85, 1.05, 6]} />
          <meshBasicMaterial color={[0.35, 2.15, 1.35]} transparent opacity={0.78} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.25, 0.36, 0.4, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* 4 Outer Sector Watch Pylons */}
      {[
        [-24.2, -13.5],
        [24.2, -13.5],
        [-24.2, 13.5],
        [24.2, 13.5],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.24, 3.6, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 3.7, 0]}>
            <sphereGeometry args={[0.24, 8, 8]} />
            <meshBasicMaterial color={[2.1, 1.2, 0.25]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Central Base Campfire Pit */}
      <group position={[0, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <torusGeometry args={[0.82, 0.14, 6, 14]} />
          <meshStandardMaterial color="#475569" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[1.15, 0.18, 0.26]} />
          <meshStandardMaterial color="#78350f" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[0, -1.1, 0]} castShadow>
          <boxGeometry args={[1.15, 0.18, 0.26]} />
          <meshStandardMaterial color="#5c280b" roughness={0.95} />
        </mesh>
        <mesh ref={flameOuterRef} position={[0, 0.68, 0]}>
          <coneGeometry args={[0.5, 1.2, 7]} />
          <meshBasicMaterial color={[2.3, 0.95, 0.2]} toneMapped={false} />
        </mesh>
        <mesh ref={flameInnerRef} position={[0, 0.5, 0]}>
          <coneGeometry args={[0.26, 0.74, 6]} />
          <meshBasicMaterial color={[2.6, 2.3, 0.8]} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

// =============================================================================
// SHOOTABLE 3D EXPLOSIVE FUEL BARRELS & EAST SOLAR RELAY POWER NODES
// =============================================================================
function TacticalWorldInteractables3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const barrelRefs = useRef<Array<THREE.Group | null>>([]);
  const solarOrbRefs = useRef<Array<THREE.Mesh | null>>([]);
  const solarRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const blastRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ghostRefs = useRef<Array<THREE.Mesh | null>>([]);
  const reticleRef = useRef<THREE.Group>(null);
  const laserRef = useRef<THREE.Mesh>(null);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;

    // 1. Explosive Fuel Barrels
    for (let i = 0; i < MAX_BARRELS; i++) {
      const g = barrelRefs.current[i];
      if (!g) continue;
      const b = st.barrels[i];
      if (!b || b.hp <= 0) {
        g.visible = false;
        continue;
      }
      g.visible = true;
      g.position.set(toWorldX(b.x), 0, toWorldZ(b.y));
      const pulse = b.hitFlash > 0 ? 1.18 : 1 + Math.sin(t * 5 + b.id) * 0.03;
      g.scale.set(pulse, pulse, pulse);
    }

    // 2. Solar Relay Power Nodes
    st.solarNodes.forEach((node, idx) => {
      const orb = solarOrbRefs.current[idx];
      const ring = solarRingRefs.current[idx];
      if (orb) {
        orb.rotation.y = t * (node.overcharged ? 4.8 : 1.5);
        orb.scale.setScalar(node.overcharged ? 1.18 + Math.sin(t * 9) * 0.12 : 0.85 + node.charge * 0.25);
        (orb.material as THREE.MeshBasicMaterial).color.setRGB(
          node.overcharged ? 0.45 : 0.25,
          node.overcharged ? 2.35 : 1.1 + node.charge * 0.8,
          node.overcharged ? 2.65 : 1.4 + node.charge * 1.0
        );
      }
      if (ring) {
        ring.rotation.z = -t * (node.overcharged ? 3.2 : 0.8);
        ring.scale.setScalar(0.85 + node.charge * 0.4);
      }
    });

    // 3. Explosive Blast & Pulse Grenade Shockwaves
    for (let i = 0; i < MAX_BLASTS; i++) {
      const m = blastRefs.current[i];
      if (!m) continue;
      const bl = st.blasts[i];
      if (!bl) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      const pct = Math.min(1, bl.age / Math.max(0.05, bl.maxAge));
      const worldR = bl.radius * OUTPOST_SCALE * (0.25 + pct * 0.92);
      m.position.set(toWorldX(bl.x), 0.35, toWorldZ(bl.y));
      m.scale.set(worldR, worldR * 0.32, worldR);
      const mat = m.material as THREE.MeshBasicMaterial;
      tmpCol.set(bl.color).multiplyScalar(2.2);
      mat.color.copy(tmpCol);
      mat.opacity = Math.max(0, (1 - pct) * 0.65);
    }

    // 4. Dash Cyan Afterimage Ghosts
    for (let i = 0; i < MAX_GHOSTS; i++) {
      const m = ghostRefs.current[i];
      if (!m) continue;
      const gh = st.dashGhosts[i];
      if (!gh) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set(toWorldX(gh.x), 0.72, toWorldZ(gh.y));
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, Math.min(0.65, gh.life * 2.2));
    }

    // 5. Desktop Ground Aim Reticle & Laser Sightline
    if (reticleRef.current) {
      reticleRef.current.visible = st.showAimReticle;
      if (st.showAimReticle) {
        reticleRef.current.position.set(toWorldX(st.aimX), 0.06, toWorldZ(st.aimY));
        reticleRef.current.rotation.y = t * 2.4;
      }
    }
    if (laserRef.current) {
      laserRef.current.visible = st.showAimReticle;
      if (st.showAimReticle) {
        const px = toWorldX(st.player.x);
        const pz = toWorldZ(st.player.y);
        const ax = toWorldX(st.aimX);
        const az = toWorldZ(st.aimY);
        const dx = ax - px;
        const dz = az - pz;
        const dist = Math.min(11, Math.hypot(dx, dz));
        if (dist > 0.6) {
          laserRef.current.position.set(px + (dx / Math.max(0.01, Math.hypot(dx, dz))) * (dist * 0.5), 0.52, pz + (dz / Math.max(0.01, Math.hypot(dx, dz))) * (dist * 0.5));
          laserRef.current.rotation.y = -Math.atan2(dz, dx) + Math.PI * 0.5;
          laserRef.current.scale.set(1, 1, dist);
        } else {
          laserRef.current.visible = false;
        }
      }
    }
  });

  return (
    <>
      {/* Shootable Red Explosive Fuel Barrels */}
      {Array.from({ length: MAX_BARRELS }, (_, i) => (
        <group
          key={`barrel-${i}`}
          visible={false}
          ref={(el) => {
            barrelRefs.current[i] = el;
          }}
        >
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.38, 0.96, 12]} />
            <meshStandardMaterial color="#dc2626" metalness={0.45} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.16, 12]} />
            <meshBasicMaterial color={[2.3, 1.5, 0.25]} toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshBasicMaterial color={[2.5, 0.35, 0.3]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* 2 East Solar Relay Towers */}
      {[
        [1325, 325],
        [1325, 575],
      ].map(([sx, sy], idx) => (
        <group key={`solar-${idx}`} position={[toWorldX(sx), 0, toWorldZ(sy)]}>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.3, 0.62, 1.8, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh
            position={[0, 2.08, 0]}
            ref={(el) => {
              solarOrbRefs.current[idx] = el;
            }}
          >
            <octahedronGeometry args={[0.45, 0]} />
            <meshBasicMaterial color={[0.35, 2.0, 2.5]} toneMapped={false} />
          </mesh>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.06, 0]}
            ref={(el) => {
              solarRingRefs.current[idx] = el;
            }}
          >
            <ringGeometry args={[1.35, 1.55, 24]} />
            <meshBasicMaterial color={[0.35, 1.85, 2.4]} transparent opacity={0.58} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Explosion / Pulse Grenade Shockwaves */}
      {Array.from({ length: MAX_BLASTS }, (_, i) => (
        <mesh
          key={`blast-${i}`}
          visible={false}
          ref={(el) => {
            blastRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[1, 18, 12]} />
          <meshBasicMaterial color={[2.5, 1.2, 0.3]} transparent opacity={0.5} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}

      {/* Tactical Dash Cyan Afterimages */}
      {Array.from({ length: MAX_GHOSTS }, (_, i) => (
        <mesh
          key={`ghost-${i}`}
          visible={false}
          ref={(el) => {
            ghostRefs.current[i] = el;
          }}
        >
          <cylinderGeometry args={[0.42, 0.42, 1.4, 10]} />
          <meshBasicMaterial color={[0.3, 2.1, 2.5]} transparent opacity={0.45} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}

      {/* Cursor Ground Aim Reticle */}
      <group ref={reticleRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.56, 4]} />
          <meshBasicMaterial color={[0.4, 2.2, 2.5]} transparent opacity={0.85} toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[0.12, 12]} />
          <meshBasicMaterial color={[2.4, 2.1, 0.45]} toneMapped={false} />
        </mesh>
      </group>

      {/* Subtle Laser Sightline */}
      <mesh ref={laserRef} visible={false}>
        <boxGeometry args={[0.04, 0.04, 1]} />
        <meshBasicMaterial color={[0.35, 2.0, 2.4]} transparent opacity={0.32} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

// =============================================================================
// 6 BUILD PADS & REAL 3D STRUCTURES (BARRICADE, ROTATING TURRET, BEACON, GEN)
// =============================================================================
function BuildPads3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const padRefs = useRef<Array<{
    root: THREE.Group | null;
    emptyPad: THREE.Mesh | null;
    woodWall: THREE.Group | null;
    steelWall: THREE.Group | null;
    turret: THREE.Group | null;
    turretHead: THREE.Group | null;
    turretFlash: THREE.Mesh | null;
    beacon: THREE.Group | null;
    beaconOrb: THREE.Mesh | null;
    gen: THREE.Group | null;
    genCore: THREE.Mesh | null;
  }>>([]);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;
    st.pads.forEach((pad, idx) => {
      const r = padRefs.current[idx];
      if (!r || !r.root) return;
      r.root.position.set(toWorldX(pad.x), 0, toWorldZ(pad.y));
      if (r.emptyPad) r.emptyPad.visible = pad.kind === null;
      if (r.woodWall) r.woodWall.visible = pad.kind === 'barricade' && pad.level < 2;
      if (r.steelWall) r.steelWall.visible = pad.kind === 'barricade' && pad.level >= 2;
      if (r.turret) {
        r.turret.visible = pad.kind === 'turret';
        if (pad.kind === 'turret' && r.turretHead) {
          r.turretHead.rotation.y = -pad.aimAngle + Math.PI * 0.5;
        }
        if (r.turretFlash) {
          r.turretFlash.visible = pad.kind === 'turret' && pad.muzzleFlash > 0;
        }
      }
      if (r.beacon) {
        r.beacon.visible = pad.kind === 'beacon';
        if (r.beaconOrb && pad.kind === 'beacon') {
          r.beaconOrb.scale.setScalar(0.92 + Math.sin(t * 7 + idx) * 0.14);
        }
      }
      if (r.gen) {
        r.gen.visible = pad.kind === 'generator';
        if (r.genCore && pad.kind === 'generator') {
          r.genCore.rotation.y = t * 3.5;
        }
      }
    });
  });

  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <group
          key={idx}
          ref={(el) => {
            padRefs.current[idx] = {
              ...(padRefs.current[idx] ?? {
                emptyPad: null, woodWall: null, steelWall: null,
                turret: null, turretHead: null, turretFlash: null,
                beacon: null, beaconOrb: null, gen: null, genCore: null,
              }),
              root: el,
            };
          }}
        >
          <mesh
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].emptyPad = el; }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.03, 0]}
          >
            <ringGeometry args={[0.6, 0.76, 4]} />
            <meshBasicMaterial color={[1.6, 1.15, 0.25]} transparent opacity={0.65} toneMapped={false} />
          </mesh>

          <group visible={false} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].woodWall = el; }}>
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.5, 0.92, 0.54]} />
              <meshStandardMaterial color="#b45309" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.96, 0]} castShadow>
              <boxGeometry args={[1.6, 0.18, 0.3]} />
              <meshStandardMaterial color="#78350f" roughness={0.9} />
            </mesh>
          </group>

          <group visible={false} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].steelWall = el; }}>
            <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.62, 1.14, 0.64]} />
              <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.84, 0.34]}>
              <boxGeometry args={[1.4, 0.12, 0.04]} />
              <meshBasicMaterial color={[0.45, 1.65, 2.25]} toneMapped={false} />
            </mesh>
          </group>

          <group visible={false} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].turret = el; }}>
            <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.48, 0.68, 0.52, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
            </mesh>
            <group position={[0, 0.66, 0]} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].turretHead = el; }}>
              <mesh castShadow>
                <boxGeometry args={[0.62, 0.42, 0.72]} />
                <meshStandardMaterial color="#10b981" metalness={0.55} roughness={0.35} />
              </mesh>
              <mesh position={[-0.14, 0.04, 0.58]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.07, 0.62, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0.14, 0.04, 0.58]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.07, 0.62, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh
                visible={false}
                position={[0, 0.04, 1.02]}
                ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].turretFlash = el; }}
              >
                <sphereGeometry args={[0.28, 8, 8]} />
                <meshBasicMaterial color={[0.6, 2.5, 1.5]} toneMapped={false} />
              </mesh>
            </group>
          </group>

          <group visible={false} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].beacon = el; }}>
            <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.52, 1.36, 6]} />
              <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
            </mesh>
            <mesh position={[0, 1.56, 0]} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].beaconOrb = el; }}>
              <octahedronGeometry args={[0.36, 1]} />
              <meshBasicMaterial color={[2.4, 1.45, 0.3]} toneMapped={false} />
            </mesh>
          </group>

          <group visible={false} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].gen = el; }}>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.15, 0.84, 0.88]} />
              <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.96, 0]} ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].genCore = el; }}>
              <octahedronGeometry args={[0.32, 0]} />
              <meshBasicMaterial color={[0.35, 1.85, 2.45]} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}

// =============================================================================
// 3D SALVAGE CRATES & ABANDONED ROVERS
// =============================================================================
function Crates3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const slotsRef = useRef<Array<{ grp: THREE.Group | null; car: THREE.Group | null; box: THREE.Group | null }>>([]);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    for (let i = 0; i < MAX_CRATES; i++) {
      const slot = slotsRef.current[i];
      if (!slot || !slot.grp) continue;
      const cr = st.crates[i];
      if (!cr) {
        slot.grp.visible = false;
        continue;
      }
      slot.grp.visible = true;
      slot.grp.position.set(toWorldX(cr.x), 0, toWorldZ(cr.y));
      if (slot.car) slot.car.visible = cr.isCar;
      if (slot.box) slot.box.visible = !cr.isCar;
    }
  });

  return (
    <>
      {Array.from({ length: MAX_CRATES }, (_, i) => (
        <group
          key={i}
          visible={false}
          ref={(el) => {
            slotsRef.current[i] = { ...(slotsRef.current[i] ?? { car: null, box: null }), grp: el };
          }}
        >
          <group ref={(el) => { if (slotsRef.current[i]) slotsRef.current[i].car = el; }}>
            <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.55, 0.48, 0.92]} />
              <meshStandardMaterial color="#475569" metalness={0.62} roughness={0.48} />
            </mesh>
            <mesh position={[-0.1, 0.68, 0]} castShadow>
              <boxGeometry args={[0.85, 0.34, 0.78]} />
              <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.96, 0]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshBasicMaterial color={[2.2, 1.75, 0.4]} toneMapped={false} />
            </mesh>
          </group>
          <group ref={(el) => { if (slotsRef.current[i]) slotsRef.current[i].box = el; }}>
            <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.8, 0.82]} />
              <meshStandardMaterial color="#b45309" roughness={0.65} metalness={0.28} />
            </mesh>
            <mesh position={[0, 0.82, 0]}>
              <boxGeometry args={[0.96, 0.08, 0.86]} />
              <meshBasicMaterial color={[2.1, 1.65, 0.35]} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}

// =============================================================================
// 320x320 PLAYER HD-2D GEARED HERO CUTOUT + 3D NIGHT FLASHLIGHT CONE
// =============================================================================
function PlayerCutout3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const coneRef = useRef<THREE.Group>(null);
  const frameRef = useRef(0);

  const { ctx2d, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 320;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return { ctx2d: c.getContext('2d'), tex: t };
  }, [gl]);

  const depthMat = useMemo(() => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.map = tex;
    m.alphaTest = 0.36;
    return m;
  }, [tex]);

  useEffect(
    () => () => {
      tex.dispose();
      depthMat.dispose();
    },
    [tex, depthMat]
  );

  useFrame(() => {
    const st = stateRef.current;
    if (!st || !groupRef.current) return;
    groupRef.current.position.set(toWorldX(st.player.x), 0, toWorldZ(st.player.y));

    if (coneRef.current) {
      coneRef.current.visible = st.nightMode;
      coneRef.current.rotation.y = -st.player.aimAngle + Math.PI * 0.5;
    }

    frameRef.current += 1;
    if (ctx2d && (frameRef.current === 1 || frameRef.current % 2 === 0)) {
      ctx2d.clearRect(0, 0, 320, 320);
      drawArticulatedSpriteWithGear(ctx2d, st.sprite, st.spriteImg, {
        x: 160,
        y: 278,
        size: 184,
        facing: st.player.facing,
        elapsed: st.elapsed,
        walkPhase: st.player.walkPhase,
        moving: Math.hypot(st.player.vx, st.player.vy) > 10,
        speedNorm: st.player.speedNorm,
        dashing: st.player.dashing,
        recoil: st.player.recoil,
        chargeLevel: st.player.muzzleFlash,
        hitFlash: st.player.hitFlash,
        battleBrows: st.nightMode,
        loadout: st.loadout,
      });
      tex.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, 1.42, 0]} rotation={[-0.25, 0, 0]} castShadow customDepthMaterial={depthMat}>
        <planeGeometry args={[2.9, 2.9]} />
        <meshStandardMaterial
          map={tex}
          emissiveMap={tex}
          emissive="#ffffff"
          emissiveIntensity={0.68}
          transparent
          alphaTest={0.08}
          side={THREE.DoubleSide}
          roughness={0.75}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.56, 0.68, 28]} />
        <meshBasicMaterial color={[0.45, 1.85, 2.4]} transparent opacity={0.78} toneMapped={false} />
      </mesh>
      <group ref={coneRef} position={[0, 0.45, 0]} visible={false}>
        <mesh position={[0, -0.22, 2.45]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[1.7, 4.7, 16, 1, true]} />
          <meshBasicMaterial
            color="#fef9c3"
            transparent
            opacity={0.16}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

// =============================================================================
// 256x256 POOLED SQUAD & STRANDED HERO CUTOUTS
// =============================================================================
function SpritePool3D({
  stateRef,
  kind,
  maxSlots,
}: {
  stateRef: Props['stateRef'];
  kind: 'squad' | 'stranded';
  maxSlots: number;
}) {
  const { gl } = useThree();
  const meshesRef = useRef<Array<THREE.Group | null>>([]);
  const ringMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const frameRef = useRef(0);
  const pool = useMemo(
    () =>
      Array.from({ length: maxSlots }, () => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
        depthMat.map = tex;
        depthMat.alphaTest = 0.35;
        return { ctx: c.getContext('2d'), tex, depthMat, lastId: '', imgLoaded: false, lastFacing: 1 as 1 | -1 };
      }),
    [maxSlots, gl]
  );

  useEffect(
    () => () => {
      pool.forEach((p) => {
        p.tex.dispose();
        p.depthMat.dispose();
      });
    },
    [pool]
  );

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    frameRef.current += 1;
    const list = kind === 'squad' ? st.squad : st.stranded;
    const t = st.elapsed;
    for (let i = 0; i < maxSlots; i++) {
      const grp = meshesRef.current[i];
      if (!grp) continue;
      const item = list[i];
      if (!item) {
        grp.visible = false;
        continue;
      }
      grp.visible = true;
      const bob = item.dazed ? 0 : Math.abs(Math.sin(t * 6 + i)) * 0.14;
      grp.position.set(toWorldX(item.x), bob, toWorldZ(item.y));

      const rMat = ringMatsRef.current[i];
      if (rMat) {
        if (kind === 'stranded') rMat.color.setRGB(2.4, 0.35, 0.65);
        else if (item.dazed) rMat.color.setRGB(1.6, 0.5, 0.5);
        else if (item.isWingman) rMat.color.setRGB(2.35, 1.8, 0.35);
        else rMat.color.setRGB(0.35, 2.0, 1.25);
      }

      const p = pool[i];
      const loaded = Boolean(item.img && item.img.complete && item.img.naturalWidth > 0);
      const facing = item.facing ?? 1;
      const animTick = kind === 'squad' && frameRef.current % 4 === i % 4;
      if (p.ctx && (p.lastId !== item.id || (loaded && !p.imgLoaded) || p.lastFacing !== facing || animTick)) {
        p.lastId = item.id;
        p.imgLoaded = loaded;
        p.lastFacing = facing;
        p.ctx.clearRect(0, 0, 256, 256);
        drawArticulatedSpriteWithGear(p.ctx, item.sprite, item.img, {
          x: 128,
          y: 222,
          size: item.isWingman ? 162 : 148,
          facing,
          elapsed: t,
          walkPhase: t * 8 + i,
          moving: kind === 'squad' && !item.dazed,
          speedNorm: kind === 'squad' && !item.dazed ? 0.65 : 0,
          recoil: item.recoil ?? 0,
          happyEyes: kind === 'squad' && !item.dazed,
          surprised: kind === 'stranded' || Boolean(item.dazed),
          battleBrows: Boolean(item.isWingman && st.nightMode && !item.dazed),
          loadout: item.loadout,
        });
        p.tex.needsUpdate = true;
      }
    }
  });

  const ringColor: [number, number, number] = kind === 'squad' ? [0.35, 2.0, 1.25] : [2.4, 0.35, 0.65];

  return (
    <>
      {pool.map((p, i) => (
        <group
          key={i}
          visible={false}
          ref={(el) => {
            meshesRef.current[i] = el;
          }}
        >
          <mesh position={[0, 1.2, 0]} rotation={[-0.25, 0, 0]} castShadow customDepthMaterial={p.depthMat}>
            <planeGeometry args={[2.4, 2.4]} />
            <meshStandardMaterial
              map={p.tex}
              emissiveMap={p.tex}
              emissive="#ffffff"
              emissiveIntensity={0.65}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[0.48, 0.62, 24]} />
            <meshBasicMaterial
              ref={(el) => {
                ringMatsRef.current[i] = el;
              }}
              color={ringColor}
              transparent
              opacity={0.82}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}

// =============================================================================
// POOLED HD-2D ZOMBIES & APEX SIEGE BOSSES
// =============================================================================
function Zombies3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const slotsRef = useRef<Array<{
    grp: THREE.Group | null;
    mesh: THREE.Mesh | null;
    mat: THREE.MeshStandardMaterial | null;
    depth: THREE.MeshDepthMaterial | null;
    bossRing: THREE.Mesh | null;
  }>>([]);

  const textures = useMemo<Record<OutpostZombieKind, THREE.CanvasTexture>>(
    () => ({
      shambler: createZombieCutoutTexture('shambler'),
      runner: createZombieCutoutTexture('runner'),
      brute: createZombieCutoutTexture('brute'),
      boss_juggernaut: createZombieCutoutTexture('boss_juggernaut'),
      boss_spore: createZombieCutoutTexture('boss_spore'),
    }),
    []
  );

  useEffect(
    () => () => {
      Object.values(textures).forEach((t) => t.dispose());
    },
    [textures]
  );

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;
    for (let i = 0; i < MAX_ZOMBIES; i++) {
      const slot = slotsRef.current[i];
      if (!slot || !slot.grp || !slot.mesh || !slot.mat || !slot.depth) continue;
      const z = st.zombies[i];
      if (!z) {
        slot.grp.visible = false;
        continue;
      }
      slot.grp.visible = true;
      const isBoss = z.kind === 'boss_juggernaut' || z.kind === 'boss_spore';
      const sc = isBoss ? 3.2 : z.kind === 'brute' ? 2.2 : z.kind === 'runner' ? 1.48 : 1.68;
      const bob = Math.abs(Math.sin(t * (z.kind === 'runner' ? 13 : 7) + z.id)) * 0.14;
      slot.grp.position.set(toWorldX(z.x), bob, toWorldZ(z.y));
      slot.mesh.scale.set(sc, sc, 1);
      slot.mesh.position.y = sc * 0.48;

      const tex = textures[z.kind];
      if (slot.mat.map !== tex) {
        slot.mat.map = tex;
        slot.mat.emissiveMap = tex;
        slot.depth.map = tex;
        slot.mat.needsUpdate = true;
        slot.depth.needsUpdate = true;
      }
      if (z.hitFlash > 0) {
        slot.mat.emissive.set('#ffffff');
        slot.mat.emissiveIntensity = 2.6;
      } else {
        slot.mat.emissive.set('#ffffff');
        slot.mat.emissiveIntensity = isBoss ? 0.85 : 0.44;
      }

      if (slot.bossRing) {
        slot.bossRing.visible = isBoss;
        if (isBoss) {
          const pulse = 1 + Math.sin(t * 7) * 0.14;
          slot.bossRing.scale.setScalar(pulse);
          (slot.bossRing.material as THREE.MeshBasicMaterial).color.set(
            z.kind === 'boss_spore' ? '#4ade80' : '#f43f5e'
          );
        }
      }
    }
  });

  return (
    <>
      {Array.from({ length: MAX_ZOMBIES }, (_, i) => (
        <group
          key={i}
          visible={false}
          ref={(el) => {
            slotsRef.current[i] = {
              ...(slotsRef.current[i] ?? { mesh: null, mat: null, depth: null, bossRing: null }),
              grp: el,
            };
          }}
        >
          <mesh
            rotation={[-0.25, 0, 0]}
            castShadow
            ref={(el) => {
              if (slotsRef.current[i]) slotsRef.current[i].mesh = el;
            }}
          >
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              ref={(el) => {
                if (slotsRef.current[i]) slotsRef.current[i].mat = el;
              }}
              map={textures.shambler}
              emissiveMap={textures.shambler}
              emissive="#ffffff"
              emissiveIntensity={0.45}
              transparent
              alphaTest={0.2}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
            <meshDepthMaterial
              attach="customDepthMaterial"
              depthPacking={THREE.RGBADepthPacking}
              alphaTest={0.2}
              ref={(el) => {
                if (slotsRef.current[i]) slotsRef.current[i].depth = el;
              }}
              map={textures.shambler}
            />
          </mesh>
          <mesh
            visible={false}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.05, 0]}
            ref={(el) => {
              if (slotsRef.current[i]) slotsRef.current[i].bossRing = el;
            }}
          >
            <ringGeometry args={[1.35, 1.65, 32]} />
            <meshBasicMaterial color="#f43f5e" transparent opacity={0.85} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

// =============================================================================
// BLOOMING 3D PLASMA SHOTS
// =============================================================================
function Shots3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const meshesRef = useRef<Array<THREE.Mesh | null>>([]);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    for (let i = 0; i < MAX_SHOTS; i++) {
      const m = meshesRef.current[i];
      if (!m) continue;
      const s = st.shots[i];
      if (!s) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set(toWorldX(s.x), 0.72, toWorldZ(s.y));
      m.rotation.y = -Math.atan2(s.vy, s.vx) + Math.PI * 0.5;
      tmpCol.set(s.color).multiplyScalar(2.15);
      (m.material as THREE.MeshBasicMaterial).color.copy(tmpCol);
    }
  });

  return (
    <>
      {Array.from({ length: MAX_SHOTS }, (_, i) => (
        <mesh
          key={i}
          visible={false}
          ref={(el) => {
            meshesRef.current[i] = el;
          }}
        >
          <boxGeometry args={[0.14, 0.14, 0.62]} />
          <meshBasicMaterial color={[2.2, 2.0, 0.5]} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export default function OutpostWorld3D({ stateRef, quality, onReady }: Props) {
  return (
    <Canvas
      shadows
      resize={{ debounce: 0 }}
      dpr={quality === 'high' ? [1, 1.6] : 1}
      camera={{ fov: 35, near: 0.5, far: 140, position: [0, 17.8, 18.4] }}
      gl={{
        antialias: quality === 'high',
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={({ gl }) => {
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    >
      <TacticalCameraRig stateRef={stateRef} onReady={onReady} />
      <OutpostLighting stateRef={stateRef} quality={quality} />
      <OutpostCompound stateRef={stateRef} />
      <TacticalWorldInteractables3D stateRef={stateRef} />
      <BuildPads3D stateRef={stateRef} />
      <Crates3D stateRef={stateRef} />
      <PlayerCutout3D stateRef={stateRef} />
      <SpritePool3D stateRef={stateRef} kind="squad" maxSlots={MAX_SQUAD} />
      <SpritePool3D stateRef={stateRef} kind="stranded" maxSlots={MAX_STRANDED} />
      <Zombies3D stateRef={stateRef} />
      <Shots3D stateRef={stateRef} />
      {quality === 'high' && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.22} intensity={0.82} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
