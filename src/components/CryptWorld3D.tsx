import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CRYPT_CX,
  CRYPT_CY,
  CRYPT_H,
  CRYPT_SCALE,
  CRYPT_W,
  DOOR_POSITIONS,
  type CryptCrystal,
  type CryptCryoVent,
  type CryptInteractable,
  type CryptPod,
  type CryptRoomKind,
  type DoorDir,
} from '../lib/cryptMap';
import type { RectObstacle } from '../lib/hd2dActionKit';
import type { GfxQuality } from '../lib/gfxPrefs';
import {
  Hd2dBloomPostFx,
  Hd2dCombatFx3D,
  Hd2dHeroCutout3D,
  Hd2dLookAheadCameraRig,
  Hd2dSpritePool3D,
  type Hd2dBaseBridgeRef,
  type Hd2dUnitSpriteSnap,
} from './hd2d/Hd2dActionPrimitives';

export type CryptEnemyKind =
  | 'spark_drone'
  | 'cryo_wisp'
  | 'void_archer'
  | 'reactor_golem'
  | 'boss_cinder'
  | 'boss_cryo'
  | 'boss_void';

export interface CryptEnemySnap {
  id: number;
  kind: CryptEnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  r: number;
  hitFlash: number;
}

export interface CryptShotSnap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  isEnemy?: boolean;
}

export interface CryptGemSnap {
  x: number;
  y: number;
  color: string;
}

export interface CryptTelegraphSnap {
  x: number;
  y: number;
  r: number;
  progress: number; // 0..1
  color: string;
}

export interface Crypt3DStateRef extends Hd2dBaseBridgeRef {
  roomId: number;
  roomKind: CryptRoomKind;
  roomCleared: boolean;
  doors: Partial<Record<DoorDir, number>>;
  obstacles: RectObstacle[];
  cryoVents: CryptCryoVent[];
  crystals: CryptCrystal[];
  pods: CryptPod[];
  interactables: CryptInteractable[];
  wingmen: Hd2dUnitSpriteSnap[];
  enemies: CryptEnemySnap[];
  shots: CryptShotSnap[];
  gems: CryptGemSnap[];
  telegraphs: CryptTelegraphSnap[];
  shieldDrones: number;
}

interface Props {
  stateRef: React.MutableRefObject<Crypt3DStateRef | null>;
  quality: GfxQuality;
  onReady: () => void;
}

const MAX_OBSTACLES = 6;
const MAX_CRYSTALS = 4;
const MAX_PODS = 4;
const MAX_VENTS = 3;
const MAX_INTERACTABLES = 3;
const MAX_ENEMIES = 28;
const MAX_SHOTS = 64;
const MAX_GEMS = 24;
const MAX_TELEGRAPHS = 6;

const wx = (x: number) => (x - CRYPT_CX) * CRYPT_SCALE;
const wz = (y: number) => (y - CRYPT_CY) * CRYPT_SCALE;

function createCryptFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 610;
  const ctx = c.getContext('2d')!;

  // Dark metallic sci-fi reactor deck
  const bg = ctx.createRadialGradient(512, 305, 40, 512, 305, 580);
  bg.addColorStop(0, '#221c42');
  bg.addColorStop(0.55, '#16122e');
  bg.addColorStop(1, '#0c091c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Grate tiling
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.14)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= c.width; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, c.height); ctx.stroke();
  }
  for (let y = 0; y <= c.height; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke();
  }

  // Glowing reactor energy conduits crossing the center
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.34)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 305); ctx.lineTo(c.width, 305);
  ctx.moveTo(512, 0); ctx.lineTo(512, c.height);
  ctx.stroke();

  // Central summoning / reactor core circle
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.52)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(512, 305, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer perimeter caution border
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, c.width - 52, c.height - 52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCryptEnemyTexture(kind: CryptEnemyKind): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const isBoss = kind.startsWith('boss_');

  const pal: Record<CryptEnemyKind, { body: string; rim: string; eye: string }> = {
    spark_drone: { body: '#6d28d9', rim: '#c084fc', eye: '#fde047' },
    cryo_wisp: { body: '#0284c7', rim: '#67e8f9', eye: '#e0f2fe' },
    void_archer: { body: '#be185d', rim: '#f472b6', eye: '#fef08a' },
    reactor_golem: { body: '#b45309', rim: '#fbbf24', eye: '#f43f5e' },
    boss_cinder: { body: '#c2410c', rim: '#fde047', eye: '#fef08a' },
    boss_cryo: { body: '#0369a1', rim: '#67e8f9', eye: '#ffffff' },
    boss_void: { body: '#581c87', rim: '#e879f9', eye: '#22d3ee' },
  };
  const col = pal[kind];

  ctx.save();
  ctx.translate(80, 140);
  ctx.scale(1.22, 1.22);

  // Floating energy thruster shadow/legs
  ctx.fillStyle = col.rim;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.ellipse(0, -14, isBoss ? 28 : 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Armored body silhouette
  ctx.fillStyle = col.body;
  ctx.strokeStyle = isBoss ? col.rim : '#09071a';
  ctx.lineWidth = isBoss ? 4.5 : 3.5;
  ctx.beginPath();
  if (isBoss) {
    ctx.moveTo(0, -104);
    ctx.lineTo(36, -74);
    ctx.lineTo(28, -22);
    ctx.lineTo(-28, -22);
    ctx.lineTo(-36, -74);
    ctx.closePath();
  } else if (kind === 'cryo_wisp') {
    ctx.arc(0, -58, 25, 0, Math.PI * 2);
  } else if (kind === 'reactor_golem') {
    ctx.roundRect(-30, -82, 60, 58, 12);
  } else {
    ctx.roundRect(-24, -76, 48, 50, 16);
  }
  ctx.fill();
  ctx.stroke();

  // Boss crown horns / crystal crest
  if (isBoss) {
    ctx.fillStyle = col.rim;
    for (const sx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.moveTo(sx - 7, -86);
      ctx.lineTo(sx, -110);
      ctx.lineTo(sx + 7, -86);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Glowing visor & eyes
  ctx.fillStyle = '#09071a';
  ctx.beginPath();
  ctx.roundRect(-18, -66, 36, 16, 6);
  ctx.fill();
  ctx.fillStyle = col.eye;
  ctx.beginPath();
  ctx.arc(-8, -58, isBoss ? 5.5 : 4.2, 0, Math.PI * 2);
  ctx.arc(8, -58, isBoss ? 5.5 : 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function CryptRoomStage3D({ stateRef, quality }: { stateRef: Props['stateRef']; quality: GfxQuality }) {
  const floorTex = useMemo(() => createCryptFloorTexture(), []);
  const obsRefs = useRef<Array<THREE.Group | null>>([]);
  const crystalRefs = useRef<Array<THREE.Mesh | null>>([]);
  const podRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ventRefs = useRef<Array<THREE.Mesh | null>>([]);
  const interRefs = useRef<Array<THREE.Group | null>>([]);
  const doorRefs = useRef<Record<DoorDir, THREE.Mesh | null>>({ N: null, S: null, E: null, W: null });
  const droneRefs = useRef<Array<THREE.Mesh | null>>([]);
  const roomLightRef = useRef<THREE.PointLight>(null);
  const playerLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => () => floorTex.dispose(), [floorTex]);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;

    // Dynamic room lighting tint based on room kind
    if (roomLightRef.current) {
      const col =
        st.roomKind === 'boss'
          ? '#f43f5e'
          : st.roomKind === 'cryo'
            ? '#22d3ee'
            : st.roomKind === 'medbay'
              ? '#34d399'
              : st.roomKind === 'treasure'
                ? '#fbbf24'
                : '#a855f7';
      roomLightRef.current.color.set(col);
      roomLightRef.current.intensity = 6.2 + Math.sin(t * 4) * 0.8;
    }
    if (playerLightRef.current) {
      playerLightRef.current.position.set(wx(st.player.x), 2.1, wz(st.player.y));
      playerLightRef.current.intensity = 4.5 + st.player.muzzleFlash * 5.2;
    }

    // Energy Bulkhead Doors (green when room cleared, crimson when locked!)
    (['N', 'S', 'E', 'W'] as const).forEach((dir) => {
      const m = doorRefs.current[dir];
      if (!m) return;
      const exists = st.doors[dir] !== undefined;
      m.visible = exists;
      if (exists) {
        const mat = m.material as THREE.MeshBasicMaterial;
        if (st.roomCleared) mat.color.setRGB(0.35, 2.35, 1.35);
        else mat.color.setRGB(2.4, 0.3, 0.45);
      }
    });

    // Cover Pillars
    for (let i = 0; i < MAX_OBSTACLES; i++) {
      const g = obsRefs.current[i];
      if (!g) continue;
      const o = st.obstacles[i];
      if (!o) { g.visible = false; continue; }
      g.visible = true;
      g.position.set(wx(o.x), 0.72, wz(o.y));
      g.scale.set(o.w * CRYPT_SCALE, 1.44, o.h * CRYPT_SCALE);
    }

    // Volatile Plasma Crystals
    for (let i = 0; i < MAX_CRYSTALS; i++) {
      const m = crystalRefs.current[i];
      if (!m) continue;
      const cr = st.crystals[i];
      if (!cr || cr.hp <= 0) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(wx(cr.x), 0.85 + Math.sin(t * 4 + i) * 0.14, wz(cr.y));
      m.rotation.y = t * 1.8;
      const sc = cr.hitFlash > 0 ? 1.25 : 1;
      m.scale.setScalar(sc);
    }

    // Destructible Supply Pods
    for (let i = 0; i < MAX_PODS; i++) {
      const m = podRefs.current[i];
      if (!m) continue;
      const p = st.pods[i];
      if (!p || p.hp <= 0) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(wx(p.x), 0.45, wz(p.y));
    }

    // Cryo Vents
    for (let i = 0; i < MAX_VENTS; i++) {
      const m = ventRefs.current[i];
      if (!m) continue;
      const v = st.cryoVents[i];
      if (!v) { m.visible = false; continue; }
      m.visible = true;
      const rWorld = v.r * CRYPT_SCALE;
      m.position.set(wx(v.x), 0.05, wz(v.y));
      m.scale.set(rWorld, rWorld, 1);
      m.rotation.z = t * 0.85;
    }

    // Treasure Chest / Cursed Shrine / Med-Bay Station
    for (let i = 0; i < MAX_INTERACTABLES; i++) {
      const g = interRefs.current[i];
      if (!g) continue;
      const it = st.interactables[i];
      if (!it || it.used) { g.visible = false; continue; }
      g.visible = true;
      g.position.set(wx(it.x), 0, wz(it.y));
      g.rotation.y = it.kind === 'chest' ? 0 : t * 1.4;
      const orb = g.children[1] as THREE.Mesh | undefined;
      if (orb) {
        const mat = orb.material as THREE.MeshBasicMaterial;
        if (it.kind === 'chest') mat.color.setRGB(2.4, 1.85, 0.35);
        else if (it.kind === 'med_station') mat.color.setRGB(0.35, 2.35, 1.35);
        else mat.color.setRGB(2.3, 0.35, 1.85);
      }
    }

    // Orbiting Shield Drones (Boon!)
    for (let i = 0; i < 3; i++) {
      const d = droneRefs.current[i];
      if (!d) continue;
      if (i >= st.shieldDrones) { d.visible = false; continue; }
      d.visible = true;
      const ang = t * 3.8 + (i * Math.PI * 2) / Math.max(1, st.shieldDrones);
      d.position.set(wx(st.player.x) + Math.cos(ang) * 2.1, 0.95, wz(st.player.y) + Math.sin(ang) * 2.1);
      d.rotation.y = t * 4;
    }
  });

  const floorW = CRYPT_W * CRYPT_SCALE + 2;
  const floorH = CRYPT_H * CRYPT_SCALE + 2;
  const halfW = (CRYPT_W * CRYPT_SCALE) * 0.5;
  const halfH = (CRYPT_H * CRYPT_SCALE) * 0.5;

  return (
    <>
      <fog attach="fog" args={['#09061a', 26, 68]} />
      <hemisphereLight args={['#a5b4fc', '#0b0820', 0.65]} />
      <directionalLight
        position={[-10, 22, 12]}
        intensity={1.35}
        color="#c7d2fe"
        castShadow
        shadow-mapSize-width={quality === 'high' ? 1024 : 512}
        shadow-mapSize-height={quality === 'high' ? 1024 : 512}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0006}
      />
      <pointLight ref={roomLightRef} position={[0, 5.2, 0]} color="#a855f7" intensity={6} distance={28} decay={1.5} />
      <pointLight ref={playerLightRef} position={[0, 2.2, 0]} color="#e0f2fe" intensity={4.5} distance={14} decay={1.6} />

      {/* Reactor Crypt Metallic Grate Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[floorW, floorH]} />
        <meshStandardMaterial map={floorTex} roughness={0.78} metalness={0.32} />
      </mesh>

      {/* Perimeter Reactor Bulkhead Walls */}
      <mesh position={[0, 0.85, -halfH]} castShadow receiveShadow>
        <boxGeometry args={[floorW, 1.7, 0.7]} />
        <meshStandardMaterial color="#1e1b3a" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.85, halfH]} castShadow receiveShadow>
        <boxGeometry args={[floorW, 1.7, 0.7]} />
        <meshStandardMaterial color="#1e1b3a" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[-halfW, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1.7, floorH]} />
        <meshStandardMaterial color="#1e1b3a" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[halfW, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1.7, floorH]} />
        <meshStandardMaterial color="#1e1b3a" metalness={0.65} roughness={0.38} />
      </mesh>

      {/* 4 Energy Bulkhead Doors */}
      {(['N', 'S', 'E', 'W'] as const).map((dir) => {
        const dp = DOOR_POSITIONS[dir];
        const horiz = dir === 'N' || dir === 'S';
        return (
          <mesh
            key={dir}
            visible={false}
            position={[wx(dp.x), 0.75, wz(dp.y)]}
            ref={(el) => { doorRefs.current[dir] = el; }}
          >
            <boxGeometry args={horiz ? [3.6, 1.5, 0.9] : [0.9, 1.5, 3.6]} />
            <meshBasicMaterial color={[0.35, 2.35, 1.35]} toneMapped={false} />
          </mesh>
        );
      })}

      {/* Pooled Cover Pillars */}
      {Array.from({ length: MAX_OBSTACLES }, (_, i) => (
        <group key={`obs-${i}`} visible={false} ref={(el) => { obsRefs.current[i] = el; }}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#27224a" metalness={0.55} roughness={0.42} />
          </mesh>
        </group>
      ))}

      {/* Pooled Volatile Plasma Crystals (Shootable AoE!) */}
      {Array.from({ length: MAX_CRYSTALS }, (_, i) => (
        <mesh key={`crys-${i}`} visible={false} castShadow ref={(el) => { crystalRefs.current[i] = el; }}>
          <octahedronGeometry args={[0.62, 0]} />
          <meshBasicMaterial color={[2.4, 0.55, 2.1]} toneMapped={false} />
        </mesh>
      ))}

      {/* Pooled Destructible Supply Pods */}
      {Array.from({ length: MAX_PODS }, (_, i) => (
        <mesh key={`pod-${i}`} visible={false} castShadow ref={(el) => { podRefs.current[i] = el; }}>
          <cylinderGeometry args={[0.42, 0.48, 0.9, 8]} />
          <meshStandardMaterial color="#b45309" metalness={0.48} roughness={0.45} />
        </mesh>
      ))}

      {/* Pooled Cryo Vents */}
      {Array.from({ length: MAX_VENTS }, (_, i) => (
        <mesh key={`vent-${i}`} visible={false} rotation={[-Math.PI / 2, 0, 0]} ref={(el) => { ventRefs.current[i] = el; }}>
          <ringGeometry args={[0.72, 1.0, 28]} />
          <meshBasicMaterial color={[0.35, 2.1, 2.5]} transparent opacity={0.52} toneMapped={false} />
        </mesh>
      ))}

      {/* Pooled Relic Chests / Shrines / Med-Bay */}
      {Array.from({ length: MAX_INTERACTABLES }, (_, i) => (
        <group key={`inter-${i}`} visible={false} ref={(el) => { interRefs.current[i] = el; }}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.65, 0.8, 0.7, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.32} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <octahedronGeometry args={[0.48, 0]} />
            <meshBasicMaterial color={[2.4, 1.85, 0.35]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Orbiting Shield Drones */}
      {[0, 1, 2].map((i) => (
        <mesh key={`drone-${i}`} visible={false} ref={(el) => { droneRefs.current[i] = el; }}>
          <octahedronGeometry args={[0.3, 0]} />
          <meshBasicMaterial color={[0.4, 2.3, 2.6]} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function CryptEntities3D({ stateRef }: { stateRef: Props['stateRef'] }) {
  const enemySlotsRef = useRef<Array<{
    grp: THREE.Group | null;
    mesh: THREE.Mesh | null;
    mat: THREE.MeshStandardMaterial | null;
    depth: THREE.MeshDepthMaterial | null;
    bossRing: THREE.Mesh | null;
  }>>([]);
  const shotRefs = useRef<Array<THREE.Mesh | null>>([]);
  const gemRefs = useRef<Array<THREE.Mesh | null>>([]);
  const teleRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  const textures = useMemo<Record<CryptEnemyKind, THREE.CanvasTexture>>(
    () => ({
      spark_drone: createCryptEnemyTexture('spark_drone'),
      cryo_wisp: createCryptEnemyTexture('cryo_wisp'),
      void_archer: createCryptEnemyTexture('void_archer'),
      reactor_golem: createCryptEnemyTexture('reactor_golem'),
      boss_cinder: createCryptEnemyTexture('boss_cinder'),
      boss_cryo: createCryptEnemyTexture('boss_cryo'),
      boss_void: createCryptEnemyTexture('boss_void'),
    }),
    []
  );

  useEffect(() => () => { Object.values(textures).forEach((t) => t.dispose()); }, [textures]);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;

    // Enemies & Floor Bosses
    for (let i = 0; i < MAX_ENEMIES; i++) {
      const slot = enemySlotsRef.current[i];
      if (!slot || !slot.grp || !slot.mesh || !slot.mat || !slot.depth) continue;
      const e = st.enemies[i];
      if (!e) { slot.grp.visible = false; continue; }
      slot.grp.visible = true;
      const isBoss = e.kind.startsWith('boss_');
      const sc = isBoss ? 3.25 : e.kind === 'reactor_golem' ? 2.25 : 1.7;
      slot.grp.position.set(wx(e.x), Math.abs(Math.sin(t * 7 + e.id)) * 0.14, wz(e.y));
      slot.mesh.scale.set(sc, sc, 1);
      slot.mesh.position.y = sc * 0.48;
      const tex = textures[e.kind];
      if (slot.mat.map !== tex) {
        slot.mat.map = tex;
        slot.mat.emissiveMap = tex;
        slot.depth.map = tex;
        slot.mat.needsUpdate = true;
        slot.depth.needsUpdate = true;
      }
      slot.mat.emissiveIntensity = e.hitFlash > 0 ? 2.6 : isBoss ? 0.92 : 0.5;
      if (slot.bossRing) {
        slot.bossRing.visible = isBoss;
        if (isBoss) slot.bossRing.scale.setScalar(1 + Math.sin(t * 7) * 0.14);
      }
    }

    // Plasma Shots
    for (let i = 0; i < MAX_SHOTS; i++) {
      const m = shotRefs.current[i];
      if (!m) continue;
      const s = st.shots[i];
      if (!s) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(wx(s.x), 0.72, wz(s.y));
      m.rotation.y = -Math.atan2(s.vy, s.vx) + Math.PI * 0.5;
      tmpCol.set(s.color).multiplyScalar(2.2);
      (m.material as THREE.MeshBasicMaterial).color.copy(tmpCol);
    }

    // Spark XP Gems
    for (let i = 0; i < MAX_GEMS; i++) {
      const m = gemRefs.current[i];
      if (!m) continue;
      const g = st.gems[i];
      if (!g) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(wx(g.x), 0.42 + Math.sin(t * 7 + i) * 0.12, wz(g.y));
      m.rotation.y = t * 3.5;
    }

    // Telegraphed Boss Ground AoE Danger Rings
    for (let i = 0; i < MAX_TELEGRAPHS; i++) {
      const m = teleRefs.current[i];
      if (!m) continue;
      const tg = st.telegraphs[i];
      if (!tg) { m.visible = false; continue; }
      m.visible = true;
      const rW = tg.r * CRYPT_SCALE;
      m.position.set(wx(tg.x), 0.08, wz(tg.y));
      m.scale.set(rW * (0.4 + tg.progress * 0.6), rW * (0.4 + tg.progress * 0.6), 1);
      const mat = m.material as THREE.MeshBasicMaterial;
      tmpCol.set(tg.color).multiplyScalar(2.3);
      mat.color.copy(tmpCol);
      mat.opacity = 0.28 + tg.progress * 0.62;
    }
  });

  return (
    <>
      {Array.from({ length: MAX_ENEMIES }, (_, i) => (
        <group
          key={`en-${i}`}
          visible={false}
          ref={(el) => {
            enemySlotsRef.current[i] = {
              ...(enemySlotsRef.current[i] ?? { mesh: null, mat: null, depth: null, bossRing: null }),
              grp: el,
            };
          }}
        >
          <mesh rotation={[-0.25, 0, 0]} castShadow ref={(el) => { if (enemySlotsRef.current[i]) enemySlotsRef.current[i].mesh = el; }}>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              ref={(el) => { if (enemySlotsRef.current[i]) enemySlotsRef.current[i].mat = el; }}
              map={textures.spark_drone}
              emissiveMap={textures.spark_drone}
              emissive="#ffffff"
              emissiveIntensity={0.5}
              transparent
              alphaTest={0.2}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
            <meshDepthMaterial
              attach="customDepthMaterial"
              depthPacking={THREE.RGBADepthPacking}
              alphaTest={0.2}
              ref={(el) => { if (enemySlotsRef.current[i]) enemySlotsRef.current[i].depth = el; }}
              map={textures.spark_drone}
            />
          </mesh>
          <mesh visible={false} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} ref={(el) => { if (enemySlotsRef.current[i]) enemySlotsRef.current[i].bossRing = el; }}>
            <ringGeometry args={[1.35, 1.65, 32]} />
            <meshBasicMaterial color="#f97316" transparent opacity={0.88} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: MAX_SHOTS }, (_, i) => (
        <mesh key={`sh-${i}`} visible={false} ref={(el) => { shotRefs.current[i] = el; }}>
          <boxGeometry args={[0.15, 0.15, 0.62]} />
          <meshBasicMaterial color={[2.2, 1.5, 2.5]} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: MAX_GEMS }, (_, i) => (
        <mesh key={`gm-${i}`} visible={false} ref={(el) => { gemRefs.current[i] = el; }}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshBasicMaterial color={[0.45, 2.35, 2.5]} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: MAX_TELEGRAPHS }, (_, i) => (
        <mesh key={`tg-${i}`} visible={false} rotation={[-Math.PI / 2, 0, 0]} ref={(el) => { teleRefs.current[i] = el; }}>
          <ringGeometry args={[0.78, 1.0, 28]} />
          <meshBasicMaterial color={[2.4, 0.45, 0.35]} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export default function CryptWorld3D({ stateRef, quality, onReady }: Props) {
  return (
    <Canvas
      shadows
      resize={{ debounce: 0 }}
      dpr={quality === 'high' ? [1, 1.6] : 1}
      camera={{ fov: 35, near: 0.5, far: 130, position: [0, 17.6, 18.2] }}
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
      <color attach="background" args={['#09061a']} />
      <Hd2dLookAheadCameraRig
        stateRef={stateRef}
        worldW={CRYPT_W}
        worldH={CRYPT_H}
        scale={CRYPT_SCALE}
        camHeight={17.6}
        camBackZ={18.2}
        clampX={9}
        clampZ={6.2}
        trackStrength={0.62}
        onReady={onReady}
      />
      <CryptRoomStage3D stateRef={stateRef} quality={quality} />
      <Hd2dCombatFx3D
        stateRef={stateRef}
        worldW={CRYPT_W}
        worldH={CRYPT_H}
        scale={CRYPT_SCALE}
        laserColor={[0.75, 0.45, 2.5]}
      />
      <Hd2dHeroCutout3D
        stateRef={stateRef}
        worldW={CRYPT_W}
        worldH={CRYPT_H}
        scale={CRYPT_SCALE}
        ringColor={[0.85, 0.55, 2.5]}
        showLightCone
      />
      <Hd2dSpritePool3D
        stateRef={stateRef}
        getList={(st) => st.wingmen}
        worldW={CRYPT_W}
        worldH={CRYPT_H}
        scale={CRYPT_SCALE}
        maxSlots={2}
      />
      <CryptEntities3D stateRef={stateRef} />
      <Hd2dBloomPostFx quality={quality} intensity={0.85} />
    </Canvas>
  );
}
