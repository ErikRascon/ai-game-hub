import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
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
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    aimAngle: number;
    walkPhase: number;
    muzzleFlash: number;
  };
  sprite: ArcadeSprite;
  spriteImg: HTMLImageElement | undefined;
  loadout: SpriteGearLoadout;
  pads: OutpostPadSnap[];
  crates: OutpostCrateSnap[];
  stranded: OutpostSpriteSnap[];
  squad: OutpostSpriteSnap[];
  zombies: OutpostZombieSnap[];
  shots: OutpostShotSnap[];
  // Populated by OutpostWorld3D for pixel-exact raycasting & floating overlay projection
  raycastToArena: ((ndcX: number, ndcY: number) => { x: number; y: number } | null) | null;
  projectToNorm: ((ax: number, ay: number, lift?: number) => { nx: number; ny: number } | null) | null;
}

interface Props {
  stateRef: React.MutableRefObject<Outpost3DStateRef | null>;
  quality: GfxQuality;
  onReady: () => void;
}

const ARENA_W = 900;
const ARENA_H = 506;
const CX = ARENA_W / 2;
const CY = ARENA_H / 2;
const SCALE = 1 / 30; // 30 x 16.87 world units

const MAX_CRATES = 8;
const MAX_STRANDED = 4;
const MAX_SQUAD = 12;
const MAX_ZOMBIES = 44;
const MAX_SHOTS = 48;

function toWorldX(ax: number): number {
  return (ax - CX) * SCALE;
}
function toWorldZ(ay: number): number {
  return (ay - CY) * SCALE;
}

// =============================================================================
// PROCEDURAL PBR COMPOUND GROUND TEXTURE + HD-2D ZOMBIE CUTOUT SPRITES
// =============================================================================
function createOutpostGroundTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext('2d')!;

  // Weathered industrial dark sci-fi compound concrete
  const bg = ctx.createRadialGradient(512, 288, 30, 512, 288, 560);
  bg.addColorStop(0, '#2a3246');
  bg.addColorStop(0.55, '#1e2436');
  bg.addColorStop(1, '#121623');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 576);

  // Concrete slab expansion grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 576);
    ctx.stroke();
  }
  for (let y = 0; y <= 576; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Subtle asphalt scuff / rubble grain
  for (let i = 0; i < 420; i++) {
    const rx = ((i * 293) % 1024);
    const ry = ((i * 197) % 576);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(15, 23, 42, 0.28)' : 'rgba(148, 163, 184, 0.08)';
    ctx.fillRect(rx, ry, 4 + (i % 6), 3 + (i % 5));
  }

  // Painted yellow/amber quarantine perimeter ring matching gameplay r=138px
  const ringR = (138 / ARENA_W) * 1024;
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.58)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(512, 288, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer warning lane border
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 976, 528);

  // Scorched central campfire hearth base
  const pit = ctx.createRadialGradient(512, 288, 6, 512, 288, 44);
  pit.addColorStop(0, '#09090f');
  pit.addColorStop(0.65, 'rgba(30, 27, 46, 0.72)');
  pit.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pit;
  ctx.beginPath();
  ctx.arc(512, 288, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createZombieCutoutTexture(kind: OutpostZombieKind): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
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
  ctx.translate(64, 114);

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

  // Hunched torso & armored shoulders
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

  // Spikes / spore pods on bosses & brutes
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

  // Menacing brow & glowing emissive eyes
  ctx.fillStyle = '#09071a';
  ctx.beginPath();
  ctx.roundRect(-18, -64, 36, 15, 6);
  ctx.fill();

  ctx.fillStyle = eyeCol;
  ctx.beginPath();
  ctx.arc(-8, -56, isBoss ? 5.5 : 4, 0, Math.PI * 2);
  ctx.arc(8, -56, isBoss ? 5.5 : 4, 0, Math.PI * 2);
  ctx.fill();

  // Snarling mouth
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
// CAMERA RIG + RAYCAST / PROJECTION BRIDGE
// =============================================================================
function TacticalCameraRig({ stateRef, onReady }: { stateRef: Props['stateRef']; onReady: () => void }) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0.3, 0));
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
        x: Math.max(20, Math.min(ARENA_W - 20, hit.x / SCALE + CX)),
        y: Math.max(20, Math.min(ARENA_H - 20, hit.z / SCALE + CY)),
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
    if (st) {
      if (!st.raycastToArena) st.raycastToArena = raycastFn;
      if (!st.projectToNorm) st.projectToNorm = projectFn;
      const px = toWorldX(st.player.x) * 0.28;
      const pz = toWorldZ(st.player.y) * 0.22;
      targetRef.current.x += (px - targetRef.current.x) * Math.min(1, dt * 4.5);
      targetRef.current.z += (pz - targetRef.current.z) * Math.min(1, dt * 4.5);
    }
    camera.position.set(targetRef.current.x, 17.5, targetRef.current.z + 18.2);
    camera.lookAt(targetRef.current.x, 0.2, targetRef.current.z - 0.4);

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
      scene.fog.near = 26 - nb * 8;
      scene.fog.far = 62 - nb * 16;
    }

    if (sunRef.current) {
      sunRef.current.intensity = 2.15 - nb * 1.55;
      sunRef.current.color.copy(daySun).lerp(nightMoon, nb);
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = 0.85 - nb * 0.56;
    }
    if (fireLightRef.current) {
      const flick = 0.9 + Math.sin(t * 14) * 0.1 + Math.cos(t * 23) * 0.05;
      fireLightRef.current.intensity = (3.4 + nb * 7.5) * flick;
    }
    if (playerLightRef.current && st) {
      const px = toWorldX(st.player.x);
      const pz = toWorldZ(st.player.y);
      const fx = Math.cos(st.player.aimAngle) * 2.2;
      const fz = Math.sin(st.player.aimAngle) * 2.2;
      playerLightRef.current.position.set(px + fx, 1.8, pz + fz);
      playerLightRef.current.intensity = (0.6 + nb * 6.2) + st.player.muzzleFlash * 5.0;
    }

    // Warmth Beacon dynamic night point lights
    if (st) {
      const beacons = st.pads.filter((p) => p.kind === 'beacon');
      for (let i = 0; i < 3; i++) {
        const bl = beaconLightsRef.current[i];
        if (!bl) continue;
        const b = beacons[i];
        if (b) {
          bl.position.set(toWorldX(b.x), 2.2, toWorldZ(b.y));
          bl.intensity = (2.2 + nb * 5.4) * (0.94 + Math.sin(t * 8 + i) * 0.06);
        } else {
          bl.intensity = 0;
        }
      }

      if (bossLightRef.current) {
        const boss = st.zombies.find((z) => z.kind === 'boss_juggernaut' || z.kind === 'boss_spore');
        if (boss) {
          bossLightRef.current.position.set(toWorldX(boss.x), 3.0, toWorldZ(boss.y));
          bossLightRef.current.color.set(boss.kind === 'boss_spore' ? '#4ade80' : '#f43f5e');
          bossLightRef.current.intensity = 6.5 + Math.sin(t * 9) * 1.5;
        } else {
          bossLightRef.current.intensity = 0;
        }
      }
    }
  });

  return (
    <>
      <fog attach="fog" args={['#192136', 24, 58]} />
      <hemisphereLight ref={hemiRef} args={['#93c5fd', '#0f172a', 0.85]} />
      <directionalLight
        ref={sunRef}
        position={[-12, 22, 10]}
        intensity={2.1}
        castShadow
        shadow-mapSize-width={quality === 'high' ? 1024 : 512}
        shadow-mapSize-height={quality === 'high' ? 1024 : 512}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={2}
        shadow-camera-far={54}
        shadow-bias={-0.0006}
      />
      <pointLight ref={fireLightRef} position={[0, 2.2, 0]} color="#fb923c" intensity={4} distance={15} decay={1.6} />
      <pointLight ref={playerLightRef} position={[0, 1.8, 1.5]} color="#fef9c3" intensity={1} distance={11} decay={1.7} />
      {[0, 1, 2].map((i) => (
        <pointLight
          key={i}
          ref={(el) => {
            beaconLightsRef.current[i] = el;
          }}
          color="#fbbf24"
          intensity={0}
          distance={12}
          decay={1.6}
        />
      ))}
      <pointLight ref={bossLightRef} color="#f43f5e" intensity={0} distance={13} decay={1.6} />
    </>
  );
}

// =============================================================================
// RUINED COMPOUND ARCHITECTURE + CENTRAL BASE CAMPFIRE
// =============================================================================
function OutpostCompound({ stateRef }: { stateRef: Props['stateRef'] }) {
  const groundTex = useMemo(() => createOutpostGroundTexture(), []);
  const flameOuterRef = useRef<THREE.Mesh>(null);
  const flameInnerRef = useRef<THREE.Mesh>(null);

  useEffect(() => () => groundTex.dispose(), [groundTex]);

  useFrame(() => {
    const t = stateRef.current?.elapsed ?? 0;
    if (flameOuterRef.current) {
      flameOuterRef.current.scale.set(1, 0.9 + Math.sin(t * 14) * 0.18, 1);
      flameOuterRef.current.rotation.y = t * 1.4;
    }
    if (flameInnerRef.current) {
      flameInnerRef.current.scale.set(1, 0.95 + Math.cos(t * 18) * 0.2, 1);
    }
  });

  // Ruined concrete perimeter wall segments around the compound edges
  const walls: Array<[number, number, number, number, number]> = [
    [-11, -8.5, 6.2, 1.4, 0.65],
    [11, -8.5, 6.2, 1.2, 0.65],
    [-11, 8.5, 5.5, 1.1, 0.65],
    [11, 8.5, 5.5, 1.3, 0.65],
    [-15.1, -4.6, 0.7, 1.3, 4.6],
    [-15.1, 4.6, 0.7, 1.1, 4.6],
    [15.1, -4.6, 0.7, 1.2, 4.6],
    [15.1, 4.6, 0.7, 1.4, 4.6],
  ];

  return (
    <group>
      {/* Main PBR Concrete Compound Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[34, 21]} />
        <meshStandardMaterial map={groundTex} roughness={0.84} metalness={0.14} />
      </mesh>

      {/* Ruined Perimeter Walls */}
      {walls.map(([x, z, w, h, d], idx) => (
        <mesh key={idx} position={[x, h * 0.5, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#273046" roughness={0.85} metalness={0.25} />
        </mesh>
      ))}

      {/* 4 Corner Perimeter Watch Pylons with Emissive Amber Beacons */}
      {[
        [-14.4, -7.8],
        [14.4, -7.8],
        [-14.4, 7.8],
        [14.4, 7.8],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.22, 3.2, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 3.3, 0]}>
            <sphereGeometry args={[0.2, 8, 8]} />
            <meshBasicMaterial color={[2.1, 1.2, 0.2]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Central Base Campfire Pit */}
      <group position={[0, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <torusGeometry args={[0.78, 0.14, 6, 14]} />
          <meshStandardMaterial color="#475569" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[1.1, 0.18, 0.26]} />
          <meshStandardMaterial color="#78350f" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[0, -1.1, 0]} castShadow>
          <boxGeometry args={[1.1, 0.18, 0.26]} />
          <meshStandardMaterial color="#5c280b" roughness={0.95} />
        </mesh>
        <mesh ref={flameOuterRef} position={[0, 0.65, 0]}>
          <coneGeometry args={[0.48, 1.15, 7]} />
          <meshBasicMaterial color={[2.3, 0.95, 0.2]} toneMapped={false} />
        </mesh>
        <mesh ref={flameInnerRef} position={[0, 0.48, 0]}>
          <coneGeometry args={[0.25, 0.72, 6]} />
          <meshBasicMaterial color={[2.6, 2.3, 0.8]} toneMapped={false} />
        </mesh>
      </group>
    </group>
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
          {/* Glowing Empty Holographic Build Pad */}
          <mesh
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].emptyPad = el; }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.03, 0]}
          >
            <ringGeometry args={[0.58, 0.72, 4]} />
            <meshBasicMaterial color={[1.6, 1.15, 0.25]} transparent opacity={0.62} toneMapped={false} />
          </mesh>

          {/* Wood Barricade (Level 1) */}
          <group
            visible={false}
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].woodWall = el; }}
          >
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.45, 0.9, 0.52]} />
              <meshStandardMaterial color="#b45309" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.95, 0]} castShadow>
              <boxGeometry args={[1.55, 0.18, 0.3]} />
              <meshStandardMaterial color="#78350f" roughness={0.9} />
            </mesh>
          </group>

          {/* Steel Barricade (Level 2 Armored Wall) */}
          <group
            visible={false}
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].steelWall = el; }}
          >
            <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.56, 1.12, 0.62]} />
              <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.82, 0.33]}>
              <boxGeometry args={[1.35, 0.12, 0.04]} />
              <meshBasicMaterial color={[0.45, 1.6, 2.2]} toneMapped={false} />
            </mesh>
          </group>

          {/* Rotating 3D Auto-Turret */}
          <group
            visible={false}
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].turret = el; }}
          >
            <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.48, 0.68, 0.52, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
            </mesh>
            <group
              position={[0, 0.66, 0]}
              ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].turretHead = el; }}
            >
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
              {/* Emissive Muzzle Flash */}
              <mesh
                visible={false}
                position={[0, 0.04, 1.02]}
                ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].turretFlash = el; }}
              >
                <sphereGeometry args={[0.26, 8, 8]} />
                <meshBasicMaterial color={[0.6, 2.5, 1.5]} toneMapped={false} />
              </mesh>
            </group>
          </group>

          {/* 3D Warmth Beacon Tower */}
          <group
            visible={false}
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].beacon = el; }}
          >
            <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.52, 1.36, 6]} />
              <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
            </mesh>
            <mesh
              position={[0, 1.56, 0]}
              ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].beaconOrb = el; }}
            >
              <octahedronGeometry args={[0.36, 1]} />
              <meshBasicMaterial color={[2.4, 1.45, 0.3]} toneMapped={false} />
            </mesh>
          </group>

          {/* 3D Supply Generator */}
          <group
            visible={false}
            ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].gen = el; }}
          >
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.15, 0.84, 0.88]} />
              <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh
              position={[0, 0.96, 0]}
              ref={(el) => { if (padRefs.current[idx]) padRefs.current[idx].genCore = el; }}
            >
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
// 3D SALVAGE CRATES & ABANDONED VEHICLES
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
          {/* Abandoned Sci-Fi Salvage Rover */}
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
          {/* Industrial Salvage Supply Crate */}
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
// PLAYER HD-2D GEARED HERO CUTOUT + 3D NIGHT FLASHLIGHT CONE
// =============================================================================
function PlayerCutout3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const groupRef = useRef<THREE.Group>(null);
  const coneRef = useRef<THREE.Group>(null);
  const frameRef = useRef(0);

  const { ctx2d, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return { ctx2d: c.getContext('2d'), tex: t };
  }, []);

  const depthMat = useMemo(() => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.map = tex;
    m.alphaTest = 0.38;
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
      ctx2d.clearRect(0, 0, 256, 256);
      drawArticulatedSpriteWithGear(ctx2d, st.sprite, st.spriteImg, {
        x: 128,
        y: 222,
        size: 146,
        facing: st.player.facing,
        elapsed: st.elapsed,
        walkPhase: st.player.walkPhase,
        moving: Math.hypot(st.player.vx, st.player.vy) > 10,
        battleBrows: st.nightMode,
        loadout: st.loadout,
      });
      tex.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Upright HD-2D Geared Hero Cutout casting real 3D shadow! */}
      <mesh position={[0, 1.38, 0]} rotation={[-0.25, 0, 0]} castShadow customDepthMaterial={depthMat}>
        <planeGeometry args={[2.8, 2.8]} />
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
      {/* Tactical Hero Ground Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.56, 0.68, 28]} />
        <meshBasicMaterial color={[0.45, 1.85, 2.4]} transparent opacity={0.78} toneMapped={false} />
      </mesh>
      {/* 3D Night Flashlight Beam Cone (apex near player at -Y->-Z, wide beam fanning forward to +Z!) */}
      <group ref={coneRef} position={[0, 0.45, 0]} visible={false}>
        <mesh position={[0, -0.22, 2.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[1.65, 4.4, 16, 1, true]} />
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
// POOLED SQUAD & STRANDED HERO CUTOUTS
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
  const meshesRef = useRef<Array<THREE.Group | null>>([]);
  const ringMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const frameRef = useRef(0);
  const pool = useMemo(
    () =>
      Array.from({ length: maxSlots }, () => {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 160;
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
        depthMat.map = tex;
        depthMat.alphaTest = 0.35;
        return { ctx: c.getContext('2d'), tex, depthMat, lastId: '', imgLoaded: false, lastFacing: 1 as 1 | -1 };
      }),
    [maxSlots]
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

      // Color wingmen gold-amber, rescued survivors emerald, stranded crimson!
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
      const animTick = item.isWingman && frameRef.current % 5 === i % 5;
      if (p.ctx && (p.lastId !== item.id || (loaded && !p.imgLoaded) || p.lastFacing !== facing || animTick)) {
        p.lastId = item.id;
        p.imgLoaded = loaded;
        p.lastFacing = facing;
        p.ctx.clearRect(0, 0, 160, 160);
        drawArticulatedSpriteWithGear(p.ctx, item.sprite, item.img, {
          x: 80,
          y: 138,
          size: item.isWingman ? 104 : 96,
          facing,
          elapsed: t,
          walkPhase: t * 8 + i,
          moving: kind === 'squad' && !item.dazed,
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
          <mesh position={[0, 1.15, 0]} rotation={[-0.25, 0, 0]} castShadow customDepthMaterial={p.depthMat}>
            <planeGeometry args={[2.3, 2.3]} />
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
// POOLED HD-2D ZOMBIES & APEX SIEGE BOSSES + BOSS TELEGRAPH RINGS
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
      const sc = isBoss ? 3.2 : z.kind === 'brute' ? 2.2 : z.kind === 'runner' ? 1.45 : 1.65;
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
        slot.mat.emissiveIntensity = isBoss ? 0.82 : 0.42;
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
          {/* Pulsing Apex Siege Boss Telegraph Ring */}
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
      tmpCol.set(s.color).multiplyScalar(2.1); // Push above Bloom threshold 1.0!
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
          <boxGeometry args={[0.14, 0.14, 0.58]} />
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
      camera={{ fov: 35, near: 0.5, far: 120, position: [0, 17.5, 18.2] }}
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
      <BuildPads3D stateRef={stateRef} />
      <Crates3D stateRef={stateRef} />
      <PlayerCutout3D stateRef={stateRef} />
      <SpritePool3D stateRef={stateRef} kind="squad" maxSlots={MAX_SQUAD} />
      <SpritePool3D stateRef={stateRef} kind="stranded" maxSlots={MAX_STRANDED} />
      <Zombies3D stateRef={stateRef} />
      <Shots3D stateRef={stateRef} />
      {quality === 'high' && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.22} intensity={0.8} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
