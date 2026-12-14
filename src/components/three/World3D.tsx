import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { drawArticulatedSpriteWithGear, getGearById, type SpriteGearLoadout } from '../../lib/spriteGear';
import {
  WORLD_WIDTH,
  getTimeOfDayInfo,
  getWorldPortals,
  type SimActor,
  type WorldLayout,
  type WorldSimState,
} from '../../lib/spriteWorldEngine';

/**
 * HD-2D Dark Sci-Fi Lit Diorama Renderer for `/` (Living Sanctuary).
 *
 * Uses an oblique orthographic projection matched 1:1 to the spriteWorldEngine
 * coordinate plane:
 *   screenX = X - camX,   screenY = Z - Y
 * where X = horizontal world coordinate, Y = vertical height above the floor,
 * and Z = ground depth (sim y). Every pointer interaction, drag, minimap jump,
 * emote bubble, and world toy aligns pixel-for-pixel while real 3D lighting,
 * dynamic campfire/portal/headlamp point lights, atmospheric horizon mist,
 * PBR ground & sci-fi props, alpha-tested 3D Hero shadows, and selective Bloom
 * bring the HD-2D diorama to life!
 */

export interface World3DClickRing {
  x: number;
  z: number;
  color: string;
  born: number;
}

export interface World3DControl {
  backdrop: HTMLCanvasElement;
  floorCanvas: HTMLCanvasElement;
  isFloorDirty(): boolean;
  clearFloorDirty(): void;
  getView(): { w: number; h: number; camX: number; zoom: number };
  getLayout(): WorldLayout;
  getSim(): WorldSimState;
  getActors(): SimActor[];
  getImg(id: string): HTMLImageElement | undefined;
  getLoadout(id: string): SpriteGearLoadout | undefined;
  getFlags(): {
    elapsed: number;
    dancing: boolean;
    dragId: string | null;
    selectedId: string | null;
    hoveredPortal: string | null;
    clickRing: World3DClickRing | null;
  };
}

interface Props {
  ctl: World3DControl;
  quality: 'high' | 'low';
  onReady: () => void;
}

const POOL_LIGHTS = 8;

// -----------------------------------------------------------------------------
// Oblique Orthographic Camera Rig (1:1 pixel match + smooth zoom & subtle tilt)
// -----------------------------------------------------------------------------
function ObliqueRig({ ctl }: { ctl: World3DControl }) {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.position.set(0, 0, 0);
    camera.matrixAutoUpdate = false;
    camera.matrix.identity();
    camera.matrixWorld.identity();
    camera.matrixWorldInverse.identity();
  }, [camera]);

  useFrame(() => {
    const view = ctl.getView();
    const w = Math.max(1, size.width);
    const h = Math.max(1, size.height);
    const z = Math.max(0.85, Math.min(1.85, view.zoom || 1));
    // Anchor zoom right in the heart of the walkable ground plane (72% H) so sprites stay framed!
    const pivotY = h * 0.72;
    // Subtle diorama tilt shift when zooming closer for tactile 3D presence
    const tilt = 1 + (z - 1) * 0.14;
    const zMin = -420;
    const zMax = h + 720;
    const range = zMax - zMin;
    camera.projectionMatrix.set(
      (2 * z) / w, 0, 0, (-2 * z * view.camX) / w - z,
      0, (2 * z * tilt) / h, (-2 * z) / h, 1 - (2 * pivotY * (1 - z)) / h,
      0, 0, -2 / range, 1 + (2 * zMin) / range,
      0, 0, 0, 1
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.matrixWorldInverse.identity();
  }, -100);
  return null;
}

// -----------------------------------------------------------------------------
// Parallax Sky & Horizon Plane (fixed 1024x512 CanvasTexture — zero resize bugs!)
// -----------------------------------------------------------------------------
function SkyBackdrop({ ctl }: { ctl: World3DControl }) {
  const { size } = useThree();
  const meshRef = useRef<THREE.Mesh>(null);

  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(ctl.backdrop);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }, [ctl]);

  useFrame(() => {
    const { camX, zoom } = ctl.getView();
    const layout = ctl.getLayout();
    const mesh = meshRef.current;
    if (mesh) {
      const vw = Math.max(1, size.width);
      const z = Math.max(0.85, zoom || 1);
      const topPad = 140;
      const skyH = layout.horizonY + 14 + topPad;
      const skyW = vw / Math.min(1, z) + 80;
      // Cover Y in [0, layout.horizonY + 14 + topPad] so zooming out never reveals a top seam!
      mesh.position.set(camX + vw * 0.5, skyH * 0.5, layout.horizonY - 8);
      mesh.scale.set(skyW, skyH, 1);
    }
    tex.needsUpdate = true;
  });

  useEffect(
    () => () => {
      tex.dispose();
    },
    [tex]
  );

  return (
    <mesh ref={meshRef} frustumCulled={false} renderOrder={-100}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

// -----------------------------------------------------------------------------
// Real Lit PBR 3D Ground Plane (receives dynamic point lights + soft 3D shadows)
// -----------------------------------------------------------------------------
function LitGroundPlane({ ctl }: { ctl: World3DControl }) {
  const [dims, setDims] = useState(() => {
    const l = ctl.getLayout();
    return { horizonY: l.horizonY, h: l.h, biome: l.biome };
  });

  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(ctl.floorCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }, [ctl]);

  useEffect(
    () => () => {
      tex.dispose();
    },
    [tex]
  );

  useFrame(() => {
    const l = ctl.getLayout();
    if (Math.abs(l.h - dims.h) > 1 || l.biome !== dims.biome) {
      setDims({ horizonY: l.horizonY, h: l.h, biome: l.biome });
    }
    if (ctl.isFloorDirty()) {
      tex.needsUpdate = true;
      ctl.clearFloorDirty();
    }
  });

  const floorH = Math.max(80, dims.h - dims.horizonY + 160);
  const centerZ = dims.horizonY + floorH * 0.5;
  const isShip = dims.biome === 'starship';

  return (
    <group>
      {/* Main PBR Lit Ground Deck */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[WORLD_WIDTH * 0.5, 0, centerZ]}
        receiveShadow
      >
        <planeGeometry args={[WORLD_WIDTH + 60, floorH]} />
        <meshStandardMaterial
          map={tex}
          roughness={isShip ? 0.44 : 0.86}
          metalness={isShip ? 0.52 : 0.08}
        />
      </mesh>

      {/* Soft Horizon Depth-Fog Mist Strip blending floor cleanly into sunset/space sky */}
      <mesh position={[WORLD_WIDTH * 0.5, 22, dims.horizonY + 2]} renderOrder={-20}>
        <planeGeometry args={[WORLD_WIDTH + 200, 48]} />
        <meshBasicMaterial
          color={isShip ? '#1d2452' : '#2a1848'}
          transparent
          opacity={isShip ? 0.26 : 0.2}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle Neon Horizon Trim Line on Starship Deck */}
      {isShip && (
        <mesh position={[WORLD_WIDTH * 0.5, 2.5, dims.horizonY + 2]}>
          <boxGeometry args={[WORLD_WIDTH, 2.2, 2.2]} />
          <meshBasicMaterial color={[0.45, 1.35, 1.95]} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Dynamic Lighting Rig (Sun/Moon Shadow Caster + Rim Fill + Pooled Point Lights)
// -----------------------------------------------------------------------------
function LightRig({ ctl, quality }: { ctl: World3DControl; quality: 'high' | 'low' }) {
  const { size } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const pointRefs = useRef<Array<THREE.PointLight | null>>([]);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const sun = sunRef.current;
    if (!sun) return;
    const cam = sun.shadow.camera;
    const ext = size.width * 0.65 + 240;
    cam.left = -ext;
    cam.right = ext;
    cam.top = 780;
    cam.bottom = -780;
    cam.near = 1;
    cam.far = 2600;
    cam.updateProjectionMatrix();
  }, [size.width]);

  useFrame(() => {
    const { w, h, camX } = ctl.getView();
    const sim = ctl.getSim();
    const layout = ctl.getLayout();
    const actors = ctl.getActors();
    const flags = ctl.getFlags();
    const isShip = layout.biome === 'starship';
    const tod = getTimeOfDayInfo(sim.timeOfDay);
    const dark = tod.darkness;
    const cx = camX + w * 0.5;
    const cz = (layout.minY + layout.maxY) * 0.5;

    const sun = sunRef.current;
    if (sun) {
      sun.target.position.set(cx, 0, cz);
      sun.target.updateMatrixWorld();
      sun.position.set(cx - 340, 560, cz - 340);
      sun.intensity = isShip ? 1.15 : Math.max(0.55, 2.25 - dark * 1.45);
      sun.color.set(
        isShip
          ? '#a5d8ff'
          : tod.phase === 'sunset'
            ? '#ffb47d'
            : dark > 0.5
              ? '#8da6ff'
              : '#fff3d6'
      );
    }

    const fill = fillRef.current;
    if (fill) {
      fill.target.position.set(cx, 0, cz);
      fill.target.updateMatrixWorld();
      fill.position.set(cx + 280, 420, cz + 520);
      const skyTint =
        sim.skyEvent === 'aurora'
          ? '#34d399'
          : sim.skyEvent === 'nebula_surge'
            ? '#e879f9'
            : sim.skyEvent === 'meteor_shower'
              ? '#fbbf24'
              : null;
      fill.intensity = (isShip ? 0.95 : 1.25) - dark * (skyTint ? 0.35 : 0.65);
      fill.color.set(skyTint ?? (isShip ? '#818cf8' : dark > 0.5 ? '#6366f1' : '#dbeafe'));
    }

    const hemi = hemiRef.current;
    if (hemi) {
      hemi.intensity = (isShip ? 0.85 : 1.05) - dark * 0.45;
      hemi.color.set(isShip ? '#60a5fa' : tod.phase === 'sunset' ? '#fdba74' : '#bae6fd');
      hemi.groundColor.set(isShip ? '#0f172a' : '#1e1b4b');
    }

    // Dynamic pooled point lights: Campfires, Portals, Store, Crystals, UFO, Headlamps!
    const cand: Array<{ x: number; y: number; z: number; color: string; power: number }> = [];
    const flicker = 0.92 + Math.sin(flags.elapsed * 14) * 0.08;

    for (const f of sim.campfires) {
      cand.push({
        x: f.x,
        y: 44,
        z: f.y + 18,
        color: isShip ? '#38bdf8' : '#fb923c',
        power: (2.3 + dark * 2.1) * flicker,
      });
    }

    for (const p of getWorldPortals(layout.biome)) {
      cand.push({
        x: p.x,
        y: 72,
        z: p.ny * h + 28,
        color: p.accent,
        power: (flags.hoveredPortal === p.id ? 3.2 : 1.75) + dark * 1.3,
      });
    }

    cand.push({
      x: layout.store.x,
      y: 54,
      z: layout.store.y + 38,
      color: isShip ? '#38bdf8' : '#fde68a',
      power: 1.25 + dark * 1.9,
    });

    for (const o of layout.oreNodes) {
      cand.push({
        x: o.x,
        y: 34,
        z: o.y + 14,
        color: o.color,
        power: 0.95 + dark * 1.15,
      });
    }

    if (sim.ufo) {
      cand.push({
        x: sim.ufo.x,
        y: 120,
        z: layout.minY + 40,
        color: isShip ? '#f43f5e' : '#4ade80',
        power: 3.0,
      });
    }

    for (const pod of sim.supplyPods) {
      cand.push({
        x: pod.x,
        y: 42 + pod.dropY * 0.35,
        z: pod.y + 12,
        color: '#22d3ee',
        power: 2.35,
      });
    }

    if (sim.merchant) {
      cand.push({
        x: sim.merchant.x,
        y: 52,
        z: sim.merchant.y + 16,
        color: '#fbbf24',
        power: 2.2,
      });
    }

    for (const toy of sim.floorToys) {
      cand.push({
        x: toy.x,
        y: 36,
        z: toy.y + 10,
        color:
          toy.kind === 'supply_flare'
            ? '#f43f5e'
            : toy.kind === 'bounce_pad'
              ? '#34d399'
              : toy.kind === 'neon_boombox'
                ? '#f472b6'
                : '#22d3ee',
        power: 1.8,
      });
    }

    for (const a of actors) {
      if (a.x < camX - 140 || a.x > camX + w + 140) continue;
      const lo = ctl.getLoadout(a.sprite.id);
      const head = getGearById(lo?.head);
      if (head && (head.id === 'miners_headlamp' || head.rarity === 'holo_gold')) {
        cand.push({
          x: a.x + a.facing * 20,
          y: 52 + a.hopHeight,
          z: a.y + 18,
          color: head.id === 'miners_headlamp' ? '#fef08a' : '#fbbf24',
          power: 1.1 + dark * 1.65,
        });
      }
    }

    cand.sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx));

    for (let i = 0; i < POOL_LIGHTS; i++) {
      const pl = pointRefs.current[i];
      if (!pl) continue;
      const c = cand[i];
      if (!c || c.x < camX - 320 || c.x > camX + w + 320) {
        pl.intensity = 0;
        continue;
      }
      pl.position.set(c.x, c.y, c.z);
      tmpColor.set(c.color);
      pl.color.copy(tmpColor);
      // Calibrated for pixel-space distances with decay=1 so glow pool feels silky & rich
      pl.intensity = c.power * 165;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={['#bae6fd', '#1e1b4b', 1.0]} />
      <directionalLight
        ref={sunRef}
        castShadow
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-bias={-0.0006}
        shadow-normalBias={0.6}
      />
      <directionalLight ref={fillRef} />
      {Array.from({ length: POOL_LIGHTS }, (_, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            pointRefs.current[i] = el;
          }}
          intensity={0}
          distance={380}
          decay={1}
        />
      ))}
    </>
  );
}

// -----------------------------------------------------------------------------
// Reusable PBR Dark Sci-Fi Building Blocks
// -----------------------------------------------------------------------------
interface BoxProps {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  y?: number;
  color: string;
  emissive?: string;
  ei?: number;
  metalness?: number;
  roughness?: number;
  cast?: boolean;
}

function Box({
  x,
  z,
  w,
  h,
  d,
  y = 0,
  color,
  emissive,
  ei = 1.8,
  metalness = 0.25,
  roughness = 0.65,
  cast = true,
}: BoxProps) {
  return (
    <mesh position={[x, y + h * 0.5, z - d * 0.5]} castShadow={cast} receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? ei : 0}
        toneMapped={!emissive}
      />
    </mesh>
  );
}

function FacetedBlob({
  x,
  y,
  z,
  r,
  color,
  emissive,
  ei = 1.6,
  sy = 1,
  seg = 1,
}: {
  x: number;
  y: number;
  z: number;
  r: number;
  color: string;
  emissive?: string;
  ei?: number;
  sy?: number;
  seg?: number;
}) {
  return (
    <mesh position={[x, y, z]} scale={[1, sy, 1]} castShadow receiveShadow>
      <icosahedronGeometry args={[r, seg]} />
      <meshStandardMaterial
        color={color}
        flatShading
        roughness={0.82}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? ei : 0}
        toneMapped={!emissive}
      />
    </mesh>
  );
}

// -----------------------------------------------------------------------------
// Stylized 3D Trees / Starship Catwalks, Props, Portals, Campfires & Threats
// -----------------------------------------------------------------------------
function Tree3D({
  tree,
  ship,
  ctl,
}: {
  tree: WorldLayout['trees'][number];
  ship: boolean;
  ctl: World3DControl;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const shaking = ctl.getSim().treeShake[tree.id];
    g.position.x = shaking ? Math.sin(ctl.getFlags().elapsed * 36) * 3.5 : 0;
  });

  const z = tree.baseY;
  const trunkH = tree.baseY - (tree.trunkTopY + 14);

  if (ship) {
    const railH = tree.baseY - tree.trunkTopY;
    const platBottom = tree.baseY - (tree.trunkTopY + 11);
    const rungs: number[] = [];
    for (let ry = 12; ry < railH - 8; ry += 16) rungs.push(ry);
    return (
      <group ref={groupRef}>
        <Box x={tree.x - 10} z={z} w={4.5} h={railH} d={4.5} color="#64748b" metalness={0.75} roughness={0.32} />
        <Box x={tree.x + 10} z={z} w={4.5} h={railH} d={4.5} color="#64748b" metalness={0.75} roughness={0.32} />
        {rungs.map((ry) => (
          <Box key={ry} x={tree.x} z={z} w={20} h={3} d={3} y={ry} color="#94a3b8" metalness={0.7} />
        ))}
        <Box
          x={tree.x}
          z={z + 10}
          w={96}
          h={13}
          d={36}
          y={platBottom}
          color="#1e293b"
          metalness={0.7}
          roughness={0.35}
        />
        <Box
          x={tree.x}
          z={z + 11}
          w={92}
          h={2.6}
          d={2.6}
          y={platBottom + 10}
          color="#38bdf8"
          emissive="#38bdf8"
          ei={2.1}
          cast={false}
        />
        <Box
          x={tree.x}
          z={z + 10}
          w={90}
          h={2.2}
          d={2.2}
          y={platBottom + 27}
          color="#22d3ee"
          emissive="#22d3ee"
          ei={1.8}
          cast={false}
        />
      </group>
    );
  }

  const canopyY = tree.baseY - (tree.trunkTopY - 8);
  return (
    <group ref={groupRef}>
      <mesh position={[tree.x, trunkH * 0.5, z - 6]} castShadow receiveShadow>
        <cylinderGeometry args={[9, 14, trunkH, 7]} />
        <meshStandardMaterial color="#713f12" roughness={0.95} flatShading />
      </mesh>
      {tree.perches.map((p) => (
        <Box
          key={p.id}
          x={(tree.x + p.x) * 0.5}
          z={z - 4}
          w={Math.abs(p.x - tree.x) + 10}
          h={6}
          d={6}
          y={tree.baseY - p.y - 8}
          color="#854d0e"
          cast={false}
        />
      ))}
      <FacetedBlob x={tree.x - 25} y={canopyY + 11} z={z - 8} r={29} color="#15803d" />
      <FacetedBlob x={tree.x + 25} y={canopyY + 11} z={z - 8} r={29} color="#15803d" />
      <FacetedBlob x={tree.x} y={canopyY + 30} z={z - 4} r={34} color="#16a34a" />
      <FacetedBlob x={tree.x - 5} y={canopyY + 4} z={z + 6} r={23} color="#22c55e" />
    </group>
  );
}

function Portals3D({ ctl, layout }: { ctl: World3DControl; layout: WorldLayout }) {
  const ship = layout.biome === 'starship';
  const lampRef = useRef<THREE.MeshStandardMaterial>(null);
  const glowRef = useRef<THREE.MeshStandardMaterial>(null);
  const sweepRef = useRef<THREE.Mesh>(null);
  const vaultCoreRef = useRef<THREE.Mesh>(null);
  const holoScreenRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const t = ctl.getFlags().elapsed;
    const hovId = ctl.getFlags().hoveredPortal;
    if (lampRef.current) {
      lampRef.current.emissive.set(Math.sin(t * 7.5) > 0 ? '#f59e0b' : '#ef4444');
      lampRef.current.emissiveIntensity = hovId === 'deadblock-outpost' ? 3.4 : 2.2;
    }
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = hovId === 'deadblock-outpost' ? 3.0 : 1.75;
    }
    if (sweepRef.current) {
      sweepRef.current.rotation.z = Math.sin(t * 1.7) * 0.48;
    }
    if (vaultCoreRef.current) {
      vaultCoreRef.current.rotation.y = t * 1.8;
      vaultCoreRef.current.rotation.x = Math.sin(t * 1.1) * 0.25;
      vaultCoreRef.current.position.y = 54 + Math.sin(t * 3.4) * 5.5;
    }
    if (holoScreenRef.current) {
      holoScreenRef.current.emissiveIntensity = (hovId === 'daily-holoboard' ? 2.8 : 1.7) + Math.sin(t * 5) * 0.25;
    }
  });

  return (
    <>
      {getWorldPortals(layout.biome).map((p) => {
        const z = p.ny * layout.h;

        // 1. 3D VAULT BEACON — Hovering Holographic Loot Obelisk
        if (p.id === 'vault-beacon') {
          return (
            <group key={p.id}>
              {/* Armored Hexagonal Pedestal */}
              <mesh position={[p.x, 12, z]} castShadow receiveShadow>
                <cylinderGeometry args={[20, 28, 24, 6]} />
                <meshStandardMaterial color="#161d34" metalness={0.78} roughness={0.3} />
              </mesh>
              <mesh position={[p.x, 25, z]}>
                <cylinderGeometry args={[17, 17, 3, 6]} />
                <meshBasicMaterial color={[0.4, 2.0, 2.4]} toneMapped={false} />
              </mesh>
              {/* Orbiting Hovering Holographic Crate Crystal */}
              <mesh ref={vaultCoreRef} position={[p.x, 54, z]} castShadow>
                <octahedronGeometry args={[16, 0]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#22d3ee"
                  emissiveIntensity={2.3}
                  metalness={0.4}
                  roughness={0.2}
                  toneMapped={false}
                />
              </mesh>
              {/* Glowing Floor Holo Ring (perspective ellipse!) */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 1.6, z + 4]} scale={[1, 0.34, 1]}>
                <ringGeometry args={[28, 37, 28]} />
                <meshBasicMaterial color={[0.35, 1.9, 2.3]} transparent opacity={0.58} toneMapped={false} />
              </mesh>
            </group>
          );
        }

        // 2. DAILY OP HOLOBOARD — Twin-Pillar Sci-Fi Tactical Screen
        if (p.id === 'daily-holoboard') {
          return (
            <group key={p.id}>
              <Box x={p.x - 28} z={z} w={6} h={66} d={8} color="#1e293b" metalness={0.72} roughness={0.34} />
              <Box x={p.x + 28} z={z} w={6} h={66} d={8} color="#1e293b" metalness={0.72} roughness={0.34} />
              {/* Billboard Frame */}
              <Box x={p.x} z={z - 1} w={68} h={40} d={7} y={32} color="#11162b" metalness={0.68} roughness={0.35} />
              {/* Emissive Violet/Cyan Holographic Screen */}
              <mesh position={[p.x, 52, z + 3]}>
                <planeGeometry args={[58, 30]} />
                <meshStandardMaterial
                  ref={holoScreenRef}
                  color="#c084fc"
                  emissive="#a855f7"
                  emissiveIntensity={1.85}
                  toneMapped={false}
                />
              </mesh>
              {/* Top Telemetry Antenna Bar */}
              <Box x={p.x} z={z - 1} w={54} h={3.5} d={4} y={73} color="#22d3ee" emissive="#22d3ee" ei={2.0} cast={false} />
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 1.6, z + 4]} scale={[1, 0.34, 1]}>
                <ringGeometry args={[30, 38, 28]} />
                <meshBasicMaterial color={[1.5, 0.55, 2.3]} transparent opacity={0.55} toneMapped={false} />
              </mesh>
            </group>
          );
        }

        // 3. OUTPOST DROP GATE / DROP POD AIRLOCK (Deadblock Outpost Flagship Portal)
        return ship ? (
          <group key={p.id}>
            <Box x={p.x} z={z} w={74} h={78} d={34} color="#161d34" metalness={0.75} roughness={0.32} />
            <Box x={p.x} z={z + 2} w={64} h={6} d={4} y={70} color="#f59e0b" emissive="#f59e0b" ei={1.8} cast={false} />
            <Box x={p.x} z={z + 1} w={42} h={50} d={3} y={4} color="#090d1e" emissive="#fbbf24" ei={1.1} cast={false} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 1.5, z + 6]} scale={[1, 0.34, 1]}>
              <ringGeometry args={[32, 42, 32]} />
              <meshBasicMaterial color={[1.6, 0.95, 0.15]} transparent opacity={0.55} toneMapped={false} />
            </mesh>
            <mesh position={[p.x, 64, z + 4]}>
              <sphereGeometry args={[5.5, 12, 12]} />
              <meshStandardMaterial
                ref={lampRef}
                color="#f59e0b"
                emissive="#f59e0b"
                emissiveIntensity={2.6}
                toneMapped={false}
              />
            </mesh>
          </group>
        ) : (
          <group key={p.id}>
            <Box x={p.x - 18} z={z} w={5.5} h={58} d={5.5} color="#78350f" />
            <Box x={p.x + 18} z={z} w={5.5} h={58} d={5.5} color="#78350f" />
            <Box x={p.x} z={z - 2} w={60} h={28} d={36} y={50} color="#1e293b" metalness={0.62} roughness={0.38} />
            <Box x={p.x} z={z - 2} w={66} h={5} d={40} y={78} color="#334155" metalness={0.65} />
            <mesh position={[p.x, 57, z + 1]}>
              <boxGeometry args={[50, 5.5, 2.5]} />
              <meshStandardMaterial
                ref={glowRef}
                color="#f59e0b"
                emissive="#f59e0b"
                emissiveIntensity={2.0}
                toneMapped={false}
              />
            </mesh>
            <mesh ref={sweepRef} position={[p.x, 58, z + 10]}>
              <coneGeometry args={[36, 92, 16, 1, true]} />
              <meshBasicMaterial
                color="#fbbf24"
                transparent
                opacity={0.14}
                side={THREE.DoubleSide}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[p.x, 86, z - 2]}>
              <sphereGeometry args={[4.5, 10, 10]} />
              <meshStandardMaterial
                ref={lampRef}
                color="#f59e0b"
                emissive="#f59e0b"
                emissiveIntensity={2.5}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function Campfires3D({ ctl, ship }: { ctl: World3DControl; ship: boolean }) {
  const [ids, setIds] = useState<string>('');
  const flameRefs = useRef<Record<string, THREE.Mesh | null>>({});

  useFrame(() => {
    const sim = ctl.getSim();
    const key = sim.campfires.map((f) => `${f.id}:${Math.round(f.x)}:${Math.round(f.y)}`).join('|');
    if (key !== ids) setIds(key);
    const t = ctl.getFlags().elapsed;
    for (const f of sim.campfires) {
      const m = flameRefs.current[f.id];
      if (m) {
        const s = 1 + Math.sin(t * 12 + f.x) * 0.18 + Math.sin(t * 21) * 0.08;
        m.scale.set(1, s, 1);
      }
    }
  });

  const fires = ctl.getSim().campfires;
  return (
    <>
      {fires.map((f) => (
        <group key={f.id}>
          {ship ? (
            <>
              <mesh position={[f.x, 5, f.y - 4]} castShadow>
                <torusGeometry args={[18, 4, 8, 20]} />
                <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.32} />
              </mesh>
              <mesh
                position={[f.x, 18, f.y - 4]}
                ref={(el) => {
                  flameRefs.current[f.id] = el;
                }}
              >
                <octahedronGeometry args={[10.5, 1]} />
                <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.6} toneMapped={false} />
              </mesh>
            </>
          ) : (
            <>
              <Box x={f.x} z={f.y + 4} w={34} h={6} d={9} color="#78350f" />
              <Box x={f.x} z={f.y + 1} w={10} h={6} d={26} color="#5c280b" />
              <mesh
                position={[f.x, 16, f.y - 2]}
                ref={(el) => {
                  flameRefs.current[f.id] = el;
                }}
                castShadow
              >
                <coneGeometry args={[10.5, 25, 7]} />
                <meshStandardMaterial color="#f97316" emissive="#fb923c" emissiveIntensity={2.6} toneMapped={false} />
              </mesh>
              <mesh position={[f.x, 12, f.y - 1]}>
                <coneGeometry args={[5.5, 15, 6]} />
                <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={3.2} toneMapped={false} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </>
  );
}

function Threats3D({ ctl, ship }: { ctl: World3DControl; ship: boolean }) {
  const waRef = useRef<THREE.Group>(null);
  const ufoRef = useRef<THREE.Group>(null);
  const [hasThreat, setHasThreat] = useState({ wa: false, ufo: false, scoutCount: 0 });

  useFrame(() => {
    const sim = ctl.getSim();
    const waOn = Boolean(sim.wildAnimal);
    const ufoOn = Boolean(sim.ufo);
    const sc = sim.ufo?.scouts.length ?? 0;
    if (waOn !== hasThreat.wa || ufoOn !== hasThreat.ufo || sc !== hasThreat.scoutCount) {
      setHasThreat({ wa: waOn, ufo: ufoOn, scoutCount: sc });
    }
    if (waRef.current && sim.wildAnimal) {
      const wa = sim.wildAnimal;
      waRef.current.position.set(wa.x, 0, wa.y);
      waRef.current.scale.x = wa.facing;
    }
    if (ufoRef.current && sim.ufo) {
      const u = sim.ufo;
      const layout = ctl.getLayout();
      const groundZ = layout.minY + 35;
      const elev = Math.max(80, groundZ - u.y);
      ufoRef.current.position.set(u.x, elev, groundZ);
      ufoRef.current.rotation.y = ctl.getFlags().elapsed * 1.4;
    }
  });

  const ufo = ctl.getSim().ufo;
  return (
    <>
      {hasThreat.wa && (
        <group ref={waRef}>
          {ship ? (
            <>
              <mesh position={[0, 17, 0]} castShadow>
                <boxGeometry args={[40, 30, 26]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.32} />
              </mesh>
              <mesh position={[12, 19, 13.5]}>
                <sphereGeometry args={[5.5, 10, 10]} />
                <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.8} toneMapped={false} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, 16, 0]} scale={[1.35, 0.85, 0.9]} castShadow>
              <icosahedronGeometry args={[18, 1]} />
              <meshStandardMaterial color="#7c2d12" flatShading roughness={0.9} />
            </mesh>
          )}
        </group>
      )}

      {hasThreat.ufo && ufo && (
        <>
          <group ref={ufoRef}>
            {/* Glowing Saucer Hull */}
            <mesh castShadow>
              <cylinderGeometry args={[18, 44, 14, 24]} />
              <meshStandardMaterial color={ship ? '#1e293b' : '#475569'} metalness={0.82} roughness={0.22} />
            </mesh>
            <mesh position={[0, 10, 0]}>
              <sphereGeometry args={[19, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial
                color={ship ? '#ef4444' : '#38bdf8'}
                emissive={ship ? '#ef4444' : '#38bdf8'}
                emissiveIntensity={2.1}
                toneMapped={false}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]}>
              <ringGeometry args={[36, 44, 24]} />
              <meshBasicMaterial
                color={ship ? [2.1, 0.3, 0.5] : [0.3, 2.0, 0.8]}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
            {/* Glowing Tractor Beam Cone */}
            {ufo.beamActive && (
              <mesh position={[0, -76, 0]}>
                <coneGeometry args={[52, 140, 20, 1, true]} />
                <meshBasicMaterial
                  color={ship ? '#f43f5e' : '#4ade80'}
                  transparent
                  opacity={0.18}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            )}
          </group>
          {ufo.scouts.map((sc) => (
            <mesh key={sc.id} position={[sc.x, 16, sc.y]} castShadow>
              <octahedronGeometry args={[12, 1]} />
              <meshStandardMaterial
                color={ship ? '#f43f5e' : '#4ade80'}
                emissive={ship ? '#f43f5e' : '#4ade80'}
                emissiveIntensity={1.8}
                toneMapped={false}
              />
            </mesh>
          ))}
        </>
      )}
    </>
  );
}

function EventProps3D({ ctl }: { ctl: World3DControl }) {
  const [key, setKey] = useState('');
  const screenRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const evs = ctl.getSim().events;
    const k = evs
      .filter((e) => (e.kind === 'tv_console' && e.phase !== 'approach') || e.kind === 'boombox_jam')
      .map((e) => e.id)
      .join('|');
    if (k !== key) setKey(k);
    const tv = evs.find((e) => e.kind === 'tv_console');
    if (tv && tv.kind === 'tv_console' && screenRef.current) {
      screenRef.current.emissive.setHSL(tv.screenHue / 360, 0.9, 0.6);
    }
  });

  const evs = ctl.getSim().events;
  return (
    <>
      {evs.map((ev) => {
        if (ev.kind === 'tv_console' && ev.phase !== 'approach') {
          return (
            <group key={ev.id}>
              <Box x={ev.x} z={ev.y} w={42} h={30} d={16} color="#1e293b" metalness={0.5} />
              <mesh position={[ev.x - 2, 15, ev.y + 0.8]}>
                <planeGeometry args={[28, 19]} />
                <meshStandardMaterial
                  ref={screenRef}
                  color="#ffffff"
                  emissive="#38bdf8"
                  emissiveIntensity={2.3}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        }
        if (ev.kind === 'boombox_jam') {
          return (
            <Box
              key={ev.id}
              x={ev.x}
              z={ev.y}
              w={46}
              h={22}
              d={14}
              color="#1e1b4b"
              emissive="#f472b6"
              ei={0.95}
              metalness={0.55}
            />
          );
        }
        return null;
      })}
    </>
  );
}

// -----------------------------------------------------------------------------
// Volumetric Floating Embers / Fireflies (Selective Bloom Atmosphere!)
// -----------------------------------------------------------------------------
function AtmosphericMotes({ ctl, ship }: { ctl: World3DControl; ship: boolean }) {
  const count = 72;
  const ptsRef = useRef<THREE.Points>(null);

  const { geo, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s: Array<{ x: number; y: number; z: number; spd: number; ph: number }> = [];
    for (let i = 0; i < count; i++) {
      const x = Math.random() * WORLD_WIDTH;
      const y = 24 + Math.random() * 170;
      const z = 420 + Math.random() * 240;
      s.push({ x, y, z, spd: 0.4 + Math.random() * 0.9, ph: Math.random() * Math.PI * 2 });
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo: g, seeds: s };
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(() => {
    const pts = ptsRef.current;
    if (!pts) return;
    const t = ctl.getFlags().elapsed;
    const layout = ctl.getLayout();
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const m = seeds[i];
      const mx = (m.x + Math.sin(t * m.spd + m.ph) * 28 + WORLD_WIDTH) % WORLD_WIDTH;
      const my = m.y + Math.cos(t * m.spd * 1.3 + m.ph) * 14;
      const mz = layout.minY + ((m.z - 420) / 240) * Math.max(40, layout.maxY - layout.minY);
      attr.setXYZ(i, mx, my, mz);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ptsRef} geometry={geo}>
      <pointsMaterial
        color={ship ? '#67e8f9' : '#fde047'}
        size={4.2}
        sizeAttenuation={false}
        transparent
        opacity={0.78}
        toneMapped={false}
      />
    </points>
  );
}

function StoreSign3D({ x, y, z, ship }: { x: number; y: number; z: number; ship: boolean }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#090d20';
      ctx.fillRect(0, 0, 256, 48);
      ctx.strokeStyle = ship ? '#22d3ee' : '#f472b6';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, 250, 42);
      ctx.fillStyle = ship ? '#f9a8d4' : '#fef08a';
      ctx.font = '900 22px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ship ? 'NEON CANTEEN' : 'CORNER STORE', 128, 25);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [ship]);

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={[x, y, z]}>
      <planeGeometry args={[124, 23]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Props3D({ ctl }: { ctl: World3DControl }) {
  const [layout, setLayout] = useState<WorldLayout>(() => ctl.getLayout());
  useFrame(() => {
    const l = ctl.getLayout();
    if (l.biome !== layout.biome || Math.abs(l.h - layout.h) > 1) setLayout(l);
  });

  const ship = layout.biome === 'starship';
  const { store } = layout;

  return (
    <group>
      {/* Corner Store / Neon Canteen (High-Craft Sci-Fi Building) */}
      <group>
        <Box
          x={store.x}
          z={store.y}
          w={162}
          h={78}
          d={38}
          color={ship ? '#141a35' : '#1e1b4b'}
          metalness={ship ? 0.72 : 0.35}
          roughness={ship ? 0.32 : 0.6}
        />
        {/* Rooftop Tech Rim + Blinking Comms Spire */}
        <Box x={store.x} z={store.y} w={170} h={6} d={44} y={78} color="#0f172a" metalness={0.7} />
        <Box x={store.x + 56} z={store.y - 10} w={4} h={22} d={4} y={84} color="#94a3b8" metalness={0.8} cast={false} />
        <mesh position={[store.x + 56, 108, store.y - 12]}>
          <sphereGeometry args={[3.6, 10, 10]} />
          <meshBasicMaterial color={[2.2, 0.35, 0.55]} toneMapped={false} />
        </mesh>

        {!ship &&
          Array.from({ length: 8 }, (_, i) => (
            <Box
              key={i}
              x={store.x - 71.75 + i * 20.5}
              z={store.y + 16}
              w={20.5}
              h={14}
              d={18}
              y={22}
              color={i % 2 === 0 ? '#ec4899' : '#f8fafc'}
            />
          ))}
        {/* Illuminated Crisp 3D Neon Signboard + Warm Glow Windows */}
        <StoreSign3D x={store.x} y={59} z={store.y + 1.2} ship={ship} />
        <Box
          x={store.x}
          z={store.y + 3}
          w={128}
          h={2.4}
          d={2}
          y={71}
          color={ship ? '#22d3ee' : '#f472b6'}
          emissive={ship ? '#22d3ee' : '#f472b6'}
          ei={1.9}
          cast={false}
        />
        <Box
          x={store.x - 36}
          z={store.y + 1.5}
          w={46}
          h={22}
          d={2}
          y={2}
          color="#fde68a"
          emissive={ship ? '#38bdf8' : '#fde68a'}
          ei={1.35}
          cast={false}
        />
        <Box
          x={store.x + 36}
          z={store.y + 1.5}
          w={46}
          h={22}
          d={2}
          y={2}
          color="#fde68a"
          emissive={ship ? '#38bdf8' : '#fde68a'}
          ei={1.35}
          cast={false}
        />
      </group>

      {layout.walls.map((wl) => (
        <group key={wl.id}>
          <Box
            x={wl.x}
            z={wl.y}
            w={54}
            h={46}
            d={18}
            color={ship ? '#1e293b' : '#3b2845'}
            metalness={ship ? 0.72 : 0.2}
          />
          {ship && (
            <Box x={wl.x} z={wl.y + 1} w={36} h={4} d={2} y={34} color="#38bdf8" emissive="#38bdf8" ei={2.0} cast={false} />
          )}
        </group>
      ))}

      {layout.benches.map((b) => (
        <group key={b.id}>
          <Box
            x={b.x}
            z={b.y}
            w={68}
            h={8}
            d={12}
            y={5}
            color={ship ? '#1e293b' : '#b45309'}
            metalness={ship ? 0.7 : 0.15}
          />
          <Box
            x={b.x}
            z={b.y - 8}
            w={64}
            h={9}
            d={5}
            y={13}
            color={ship ? '#1e293b' : '#92400e'}
            emissive={ship ? '#22d3ee' : undefined}
            ei={1.1}
          />
          <Box x={b.x - 28} z={b.y} w={5} h={5} d={5} color="#0f172a" cast={false} />
          <Box x={b.x + 28} z={b.y} w={5} h={5} d={5} color="#0f172a" cast={false} />
        </group>
      ))}

      {layout.bushes.map((b) =>
        ship ? (
          <group key={b.id}>
            <Box x={b.x} z={b.y} w={42} h={24} d={22} color="#0f172a" metalness={0.68} />
            <FacetedBlob x={b.x} y={29} z={b.y - 8} r={10} color="#4ade80" emissive="#34d399" ei={1.55} />
          </group>
        ) : (
          <group key={b.id}>
            <FacetedBlob x={b.x} y={14} z={b.y - 4} r={18} color="#15803d" />
            <FacetedBlob x={b.x - 12} y={10} z={b.y + 2} r={13} color="#16a34a" />
            <FacetedBlob x={b.x + 12} y={10} z={b.y + 2} r={13} color="#16a34a" />
            <FacetedBlob x={b.x + 4} y={18} z={b.y + 12} r={3.4} color="#c084fc" emissive="#c084fc" ei={1.5} seg={0} />
            <FacetedBlob x={b.x - 7} y={22} z={b.y + 10} r={3.4} color="#c084fc" emissive="#c084fc" ei={1.5} seg={0} />
          </group>
        )
      )}

      {/* Glowing Crystal Ore Nodes / Space-Crystal Asteroids */}
      {layout.oreNodes.map((o) => (
        <group key={o.id}>
          <mesh position={[o.x, 6, o.y - 4]} scale={[1, 0.44, 0.48]} castShadow receiveShadow>
            <cylinderGeometry args={[30, 34, 16, 9]} />
            <meshStandardMaterial color={ship ? '#1e293b' : '#334155'} roughness={0.85} metalness={0.35} flatShading />
          </mesh>
          <mesh position={[o.x - 8, 22, o.y - 4]} rotation={[0.12, 0.2, 0.18]} castShadow>
            <coneGeometry args={[9, 36, 5]} />
            <meshStandardMaterial color={o.color} emissive={o.color} emissiveIntensity={1.65} flatShading toneMapped={false} />
          </mesh>
          <mesh position={[o.x + 9, 25, o.y - 2]} rotation={[-0.1, 0.5, -0.15]} castShadow>
            <coneGeometry args={[8.5, 42, 5]} />
            <meshStandardMaterial color={o.color} emissive={o.color} emissiveIntensity={1.95} flatShading toneMapped={false} />
          </mesh>
        </group>
      ))}

      {layout.trees.map((t) => (
        <Tree3D key={t.id} tree={t} ship={ship} ctl={ctl} />
      ))}

      <Portals3D ctl={ctl} layout={layout} />
      <Campfires3D ctl={ctl} ship={ship} />
      <EventProps3D ctl={ctl} />
      <Threats3D ctl={ctl} ship={ship} />
      <AtmosphericMotes ctl={ctl} ship={ship} />
    </group>
  );
}

// -----------------------------------------------------------------------------
// HD-2D Geared Hero Cutout Sprite in 3D (casts real alpha-tested 3D shadow!)
// -----------------------------------------------------------------------------
function ActorBillboard({ ctl, actor }: { ctl: World3DControl; actor: SimActor }) {
  const { gl } = useThree();
  const S = Math.round(actor.size * 2.9);
  const feetPx = Math.round(S * 0.78);
  const TEX = 256;

  const { ctx2d, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = TEX;
    c.height = TEX;
    const cx = c.getContext('2d');
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    t.generateMipmaps = false;
    return { ctx2d: cx, tex: t };
  }, [TEX, gl]);

  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const blobRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef(0);
  const imgReadyRef = useRef(false);

  const depthMat = useMemo(() => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.map = tex;
    m.alphaTest = 0.4;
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
    const g = groupRef.current;
    if (!g) return;
    const { w, camX } = ctl.getView();
    const visible = actor.x > camX - 150 && actor.x < camX + w + 150;
    g.visible = visible;
    if (!visible) return;

    const layout = ctl.getLayout();
    const sim = ctl.getSim();
    const flags = ctl.getFlags();
    const isShip = layout.biome === 'starship';
    const isPerched = actor.state === 'tree_perch';
    const climbing = isPerched || actor.state === 'climb_up';
    const perchedTree = climbing && actor.treeId ? layout.trees.find((tr) => tr.id === actor.treeId) : null;
    const groundZ = perchedTree ? perchedTree.baseY + 4 : actor.y;
    const shake = isPerched && actor.treeId && sim.treeShake[actor.treeId] ? Math.sin(flags.elapsed * 36) * 4.5 : 0;
    const drawX = actor.x + shake;
    const bounce = isPerched ? 0 : Math.abs(Math.sin(actor.phase)) * 3;
    const drawYScreen = actor.y - actor.hopHeight - bounce;
    const elev = groundZ - drawYScreen;

    g.position.set(drawX, elev, groundZ);

    if (blobRef.current) {
      blobRef.current.visible = !isPerched;
      blobRef.current.position.set(0, -elev + 0.8, 0);
    }
    if (ringRef.current) {
      ringRef.current.visible = flags.selectedId === actor.sprite.id;
      ringRef.current.position.set(0, -elev + 1.1, 0);
    }

    const img = ctl.getImg(actor.sprite.id);
    const nowLoaded = Boolean(img && img.complete && img.naturalWidth > 0);
    const forceDraw = frameRef.current === 0 || (nowLoaded && !imgReadyRef.current);
    if (nowLoaded) imgReadyRef.current = true;

    frameRef.current += 1;
    if (ctx2d && (forceDraw || frameRef.current % 2 === 0)) {
      const k = TEX / S;
      const spd = Math.hypot(actor.vx, actor.vy);
      ctx2d.setTransform(k, 0, 0, k, 0, 0);
      ctx2d.clearRect(0, 0, S, S);
      drawArticulatedSpriteWithGear(ctx2d, actor.sprite, img, {
        x: S * 0.5,
        y: feetPx,
        size: actor.size,
        facing: actor.facing,
        elapsed: flags.elapsed,
        phase: actor.phase,
        walkPhase: actor.walkPhase,
        moving: spd > 6,
        speedNorm: Math.min(1.4, spd / 110),
        dashing: actor.hopHeight > 22,
        victory: actor.state === 'happy' && actor.hopHeight > 4,
        dancing: flags.dancing,
        grabbed: flags.dragId === actor.sprite.id,
        perched: isPerched,
        smoking: actor.state === 'smoke_break',
        napping: actor.state === 'tree_nap' || actor.state === 'rest' || actor.state === 'dazed',
        gaming: Boolean(
          actor.eventId &&
            sim.events.some((e) => e.id === actor.eventId && e.kind === 'tv_console' && e.phase === 'playing')
        ),
        mining: actor.state === 'mine_ore',
        hopHeight: actor.hopHeight,
        blinkClosed: actor.blinkDuration > 0 || actor.faceMood === 'sleepy',
        happyEyes: actor.faceMood === 'happy',
        battleBrows: actor.state === 'defend_threat' || actor.state === 'mine_ore',
        talkOpen: actor.talkTimer > 0,
        surprised: actor.faceMood === 'surprised',
        teamColor: actor.team ? (actor.team === 'A' ? '#22d3ee' : '#f472b6') : null,
        umbrellaOpen: sim.weather === 'rain' && actor.bag.hasUmbrella && !isPerched && !isShip,
        loadout: ctl.getLoadout(actor.sprite.id),
      });
      tex.needsUpdate = true;
    }

    // Dynamic lighting response: sprites dim smoothly at night so campfires & beacons really illuminate them!
    const dark = getTimeOfDayInfo(sim.timeOfDay).darkness;
    if (matRef.current) matRef.current.emissiveIntensity = 0.85 - dark * 0.42;
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, S * 0.28, 0]} castShadow customDepthMaterial={depthMat}>
        <planeGeometry args={[S, S]} />
        <meshStandardMaterial
          ref={matRef}
          map={tex}
          emissiveMap={tex}
          emissive="#ffffff"
          emissiveIntensity={0.85}
          transparent
          alphaTest={0.04}
          roughness={0.85}
          metalness={0.05}
          toneMapped={false}
        />
      </mesh>
      <mesh
        ref={blobRef}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[actor.size * 0.31, actor.size * 0.1, 1]}
        renderOrder={-5}
      >
        <circleGeometry args={[1, 20]} />
        <meshBasicMaterial color="#050316" transparent opacity={0.36} depthWrite={false} />
      </mesh>
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[actor.size * 0.42, actor.size * 0.14, 1]}
        visible={false}
        renderOrder={-4}
      >
        <ringGeometry args={[0.88, 1, 28]} />
        <meshBasicMaterial color={[1.8, 1.65, 0.45]} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function ActorLayer({ ctl }: { ctl: World3DControl }) {
  const [list, setList] = useState<SimActor[]>(() => ctl.getActors());
  const lastRef = useRef<SimActor[]>(list);
  useFrame(() => {
    const cur = ctl.getActors();
    if (cur !== lastRef.current) {
      lastRef.current = cur;
      setList(cur);
    }
  });
  return (
    <>
      {list.map((a) => (
        <ActorBillboard key={a.sprite.id} ctl={ctl} actor={a} />
      ))}
    </>
  );
}

// -----------------------------------------------------------------------------
// Interactive 3D Click Selection Ring (Blooming ripple on sprites/fires/portals)
// -----------------------------------------------------------------------------
function ClickPulseRing3D({ ctl }: { ctl: World3DControl }) {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const outerMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const innerMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const flags = ctl.getFlags();
    const ring = flags.clickRing;
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    if (!ring) {
      outer.visible = false;
      inner.visible = false;
      return;
    }
    const age = flags.elapsed - ring.born;
    const dur = 0.78;
    if (age < 0 || age > dur) {
      outer.visible = false;
      inner.visible = false;
      return;
    }
    const p = age / dur;
    const ease = 1 - Math.pow(1 - p, 3);
    const rOuter = 16 + ease * 62;
    const rInner = 10 + ease * 36;

    outer.visible = true;
    inner.visible = true;
    outer.position.set(ring.x, 1.8, ring.z);
    inner.position.set(ring.x, 2.0, ring.z);
    outer.scale.set(rOuter, rOuter * 0.34, 1);
    inner.scale.set(rInner, rInner * 0.34, 1);

    tmpCol.set(ring.color || '#22d3ee').multiplyScalar(2.1);
    if (outerMatRef.current) {
      outerMatRef.current.color.copy(tmpCol);
      outerMatRef.current.opacity = (1 - p) * 0.92;
    }
    if (innerMatRef.current) {
      innerMatRef.current.color.copy(tmpCol);
      innerMatRef.current.opacity = Math.max(0, (1 - p * 1.25) * 0.85);
    }
  });

  return (
    <>
      <mesh ref={outerRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2}>
        <ringGeometry args={[0.78, 1.0, 36]} />
        <meshBasicMaterial ref={outerMatRef} color={[0.4, 2.0, 2.3]} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={innerRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2}>
        <ringGeometry args={[0.7, 0.96, 32]} />
        <meshBasicMaterial ref={innerMatRef} color={[1.0, 2.2, 2.4]} transparent opacity={0.8} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

// -----------------------------------------------------------------------------
// Phase 5 Dynamic 3D World Objects: Orbital Supply Pods, Scrap Merchant & 3D Floor Toys
// -----------------------------------------------------------------------------
function DynamicSanctuaryObjects3D({ ctl }: { ctl: World3DControl }) {
  const [sig, setSig] = useState('');
  const podRefs = useRef<Record<string, THREE.Group | null>>({});
  const dummyRefs = useRef<Record<string, THREE.Group | null>>({});
  const merchCrystalRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const sim = ctl.getSim();
    const t = ctl.getFlags().elapsed;
    const nextSig = [
      sim.supplyPods.map((p) => `${p.id}:${p.landed ? 1 : 0}`).join(','),
      sim.merchant ? sim.merchant.id : 'none',
      sim.floorToys.map((ft) => ft.id).join(','),
    ].join('|');
    if (nextSig !== sig) setSig(nextSig);

    for (const pod of sim.supplyPods) {
      const grp = podRefs.current[pod.id];
      if (grp) {
        grp.position.set(pod.x, 14 + pod.dropY * 0.65, pod.y);
        grp.rotation.y = t * 1.4;
      }
    }
    for (const toy of sim.floorToys) {
      if (toy.kind === 'target_dummy') {
        const g = dummyRefs.current[toy.id];
        if (g) {
          g.rotation.z = toy.hitFlash > 0 ? Math.sin(t * 48) * 0.28 * toy.hitFlash : Math.sin(t * 2.5) * 0.04;
        }
      }
    }
    if (merchCrystalRef.current) {
      merchCrystalRef.current.rotation.y = t * 2.1;
      merchCrystalRef.current.position.y = 66 + Math.sin(t * 3.5) * 4;
    }
  });

  const sim = ctl.getSim();

  return (
    <>
      {/* 1. Parachuting Orbital Supply Pods */}
      {sim.supplyPods.map((pod) => (
        <group key={pod.id}>
          <group
            ref={(el) => {
              podRefs.current[pod.id] = el;
            }}
            position={[pod.x, 14 + pod.dropY * 0.65, pod.y]}
          >
            <mesh castShadow>
              <octahedronGeometry args={[17, 0]} />
              <meshStandardMaterial color="#162040" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh>
              <boxGeometry args={[26, 6, 26]} />
              <meshBasicMaterial color={[0.4, 2.2, 2.6]} toneMapped={false} />
            </mesh>
            {!pod.landed && (
              <mesh position={[0, 42, 0]}>
                <sphereGeometry args={[24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                <meshBasicMaterial color="#e0f2fe" transparent opacity={0.72} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pod.x, 1.8, pod.y]} scale={[1, 0.34, 1]}>
            <ringGeometry args={[20, 28, 24]} />
            <meshBasicMaterial color={[0.35, 2.2, 2.5]} transparent opacity={0.78} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* 2. Wandering Scrap Merchant Stall */}
      {sim.merchant && (
        <group position={[sim.merchant.x, 0, sim.merchant.y]}>
          <Box x={0} z={0} w={74} h={28} d={36} color="#1e1b4b" metalness={0.5} roughness={0.45} />
          <Box x={0} z={2} w={84} h={10} d={42} y={44} color="#b45309" roughness={0.75} />
          <Box x={-32} z={0} w={5} h={46} d={5} color="#78350f" />
          <Box x={32} z={0} w={5} h={46} d={5} color="#78350f" />
          <Box x={0} z={4} w={62} h={5} d={4} y={29} color="#fbbf24" emissive="#fbbf24" ei={2.1} cast={false} />
          <mesh ref={merchCrystalRef} position={[0, 66, 0]}>
            <octahedronGeometry args={[10, 0]} />
            <meshBasicMaterial color={[2.4, 1.85, 0.35]} toneMapped={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.8, 4]} scale={[1, 0.34, 1]}>
            <ringGeometry args={[36, 44, 28]} />
            <meshBasicMaterial color={[2.2, 1.65, 0.35]} transparent opacity={0.62} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* 3. Interactive 3D Floor Toys */}
      {sim.floorToys.map((toy) => {
        if (toy.kind === 'target_dummy') {
          return (
            <group
              key={toy.id}
              position={[toy.x, 0, toy.y]}
              ref={(el) => {
                dummyRefs.current[toy.id] = el;
              }}
            >
              <mesh position={[0, 4, 0]}>
                <cylinderGeometry args={[14, 18, 8, 10]} />
                <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 26, 0]}>
                <cylinderGeometry args={[10, 8, 32, 8]} />
                <meshBasicMaterial color={[0.4, 2.0, 2.5]} transparent opacity={0.82} toneMapped={false} />
              </mesh>
              <mesh position={[0, 48, 0]}>
                <sphereGeometry args={[9, 10, 10]} />
                <meshBasicMaterial color={[2.4, 0.45, 0.65]} toneMapped={false} />
              </mesh>
            </group>
          );
        }
        if (toy.kind === 'bounce_pad') {
          return (
            <group key={toy.id} position={[toy.x, 0, toy.y]}>
              <mesh position={[0, 4, 0]} scale={[1, 1, 0.45]}>
                <cylinderGeometry args={[24, 28, 7, 16]} />
                <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 8, 0]} scale={[1, 0.45, 1]}>
                <ringGeometry args={[12, 22, 20]} />
                <meshBasicMaterial color={[0.4, 2.4, 1.5]} toneMapped={false} />
              </mesh>
            </group>
          );
        }
        if (toy.kind === 'neon_boombox') {
          return (
            <group key={toy.id} position={[toy.x, 0, toy.y]}>
              <Box x={0} z={0} w={36} h={20} d={16} color="#1e1b4b" metalness={0.65} roughness={0.32} />
              <mesh position={[-10, 10, 9]}>
                <circleGeometry args={[6.5, 14]} />
                <meshBasicMaterial color={[2.4, 0.65, 1.65]} toneMapped={false} />
              </mesh>
              <mesh position={[10, 10, 9]}>
                <circleGeometry args={[6.5, 14]} />
                <meshBasicMaterial color={[0.45, 2.1, 2.5]} toneMapped={false} />
              </mesh>
            </group>
          );
        }
        // supply_flare
        return (
          <group key={toy.id} position={[toy.x, 0, toy.y]}>
            <mesh position={[0, 8, 0]}>
              <cylinderGeometry args={[4, 5, 16, 8]} />
              <meshBasicMaterial color={[2.5, 0.45, 0.55]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 95, 0]}>
              <cylinderGeometry args={[3, 10, 175, 10, 1, true]} />
              <meshBasicMaterial color={[2.5, 0.65, 0.55]} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const done = useRef(0);
  const fired = useRef(false);
  useFrame(() => {
    done.current += 1;
    if (done.current >= 3 && !fired.current) {
      fired.current = true;
      onReady();
    }
  });
  return null;
}

export default function World3D({ ctl, quality, onReady }: Props) {
  return (
    <Canvas
      orthographic
      shadows
      resize={{ debounce: 0 }}
      dpr={quality === 'high' ? [1, 1.6] : 1}
      camera={{ near: 0.1, far: 10, position: [0, 0, 0] }}
      gl={{
        antialias: quality === 'high',
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={({ gl }) => {
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#09071e']} />
      <ObliqueRig ctl={ctl} />
      <SkyBackdrop ctl={ctl} />
      <LitGroundPlane ctl={ctl} />
      <LightRig ctl={ctl} quality={quality} />
      <Props3D ctl={ctl} />
      <DynamicSanctuaryObjects3D ctl={ctl} />
      <ClickPulseRing3D ctl={ctl} />
      <ActorLayer ctl={ctl} />
      <ReadySignal onReady={onReady} />
      {quality === 'high' && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.22} intensity={0.78} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
