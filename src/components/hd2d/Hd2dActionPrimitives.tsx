import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { drawArticulatedSpriteWithGear, type SpriteGearLoadout } from '../../lib/spriteGear';
import { type ArcadeSprite } from '../../lib/sprites';
import type { GfxQuality } from '../../lib/gfxPrefs';

export interface Hd2dHeroSnap {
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
  chargeLevel?: number;
  victory?: boolean;
}

export interface Hd2dUnitSpriteSnap {
  id: string;
  sprite: ArcadeSprite;
  img: HTMLImageElement;
  x: number;
  y: number;
  facing?: 1 | -1;
  loadout?: SpriteGearLoadout;
  ringRgb?: [number, number, number];
  dazed?: boolean;
  recoil?: number;
  speedNorm?: number;
  dashing?: boolean;
  battleBrows?: boolean;
}

export interface Hd2dBlastFxSnap {
  x: number;
  y: number;
  radius: number;
  age: number;
  maxAge: number;
  color: string;
}

export interface Hd2dDashGhostSnap {
  x: number;
  y: number;
  life: number;
}

export interface Hd2dBaseBridgeRef {
  elapsed: number;
  cameraShake: number;
  aimX: number;
  aimY: number;
  showAimReticle: boolean;
  player: Hd2dHeroSnap;
  sprite: ArcadeSprite;
  spriteImg: HTMLImageElement | undefined;
  loadout: SpriteGearLoadout;
  blasts: Hd2dBlastFxSnap[];
  dashGhosts: Hd2dDashGhostSnap[];
  raycastToArena: ((ndcX: number, ndcY: number) => { x: number; y: number } | null) | null;
  projectToNorm: ((ax: number, ay: number, lift?: number) => { nx: number; ny: number } | null) | null;
}

// =============================================================================
// REUSABLE VELOCITY + AIM LOOK-AHEAD CAMERA RIG + GROUND RAYCAST / PROJECTION
// =============================================================================
export function Hd2dLookAheadCameraRig<T extends Hd2dBaseBridgeRef>({
  stateRef,
  worldW,
  worldH,
  scale,
  camHeight = 18.2,
  camBackZ = 18.8,
  clampX = 18,
  clampZ = 10,
  trackStrength = 1,
  onReady,
}: {
  stateRef: React.MutableRefObject<T | null>;
  worldW: number;
  worldH: number;
  scale: number;
  camHeight?: number;
  camBackZ?: number;
  clampX?: number;
  clampZ?: number;
  trackStrength?: number;
  onReady: () => void;
}) {
  const { camera } = useThree();
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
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
        x: Math.max(16, Math.min(worldW - 16, hit.x / scale + cx)),
        y: Math.max(16, Math.min(worldH - 16, hit.z / scale + cy)),
      };
    },
    [camera, raycaster, groundPlane, tmpHit, worldW, worldH, scale, cx, cy]
  );

  const projectFn = useMemo(
    () => (ax: number, ay: number, lift = 1.4) => {
      tmpProj.set((ax - cx) * scale, lift, (ay - cy) * scale);
      tmpProj.project(camera);
      return {
        nx: (tmpProj.x + 1) * 0.5,
        ny: (1 - tmpProj.y) * 0.5,
      };
    },
    [camera, tmpProj, cx, cy, scale]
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

      const px = (st.player.x - cx) * scale * trackStrength;
      const pz = (st.player.y - cy) * scale * trackStrength;
      const velLeadX = (st.player.vx / 260) * 1.45 * trackStrength;
      const velLeadZ = (st.player.vy / 260) * 1.05 * trackStrength;
      const aimLeadX = st.showAimReticle ? Math.cos(st.player.aimAngle) * 1.3 * trackStrength : 0;
      const aimLeadZ = st.showAimReticle ? Math.sin(st.player.aimAngle) * 0.9 * trackStrength : 0;

      const wantX = Math.max(-clampX, Math.min(clampX, px + velLeadX + aimLeadX));
      const wantZ = Math.max(-clampZ, Math.min(clampZ, pz + velLeadZ + aimLeadZ));
      targetRef.current.x += (wantX - targetRef.current.x) * Math.min(1, dt * 6.4);
      targetRef.current.z += (wantZ - targetRef.current.z) * Math.min(1, dt * 6.4);

      if (st.cameraShake > 0.01) {
        const s = st.cameraShake * 0.4;
        shakeX = Math.sin(st.elapsed * 64) * s;
        shakeZ = Math.cos(st.elapsed * 53) * s;
      }
    }

    camera.position.set(targetRef.current.x + shakeX, camHeight, targetRef.current.z + camBackZ + shakeZ);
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
// REUSABLE 320x320 GEARED HERO CUTOUT WITH ALPHA-TESTED CAST SHADOWS
// =============================================================================
export function Hd2dHeroCutout3D<T extends Hd2dBaseBridgeRef>({
  stateRef,
  worldW,
  worldH,
  scale,
  ringColor = [0.45, 1.85, 2.4],
  showLightCone = false,
}: {
  stateRef: React.MutableRefObject<T | null>;
  worldW: number;
  worldH: number;
  scale: number;
  ringColor?: [number, number, number];
  showLightCone?: boolean;
}) {
  const { gl } = useThree();
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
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
    groupRef.current.position.set((st.player.x - cx) * scale, 0, (st.player.y - cy) * scale);

    if (coneRef.current) {
      coneRef.current.visible = showLightCone;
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
        chargeLevel: st.player.chargeLevel ?? st.player.muzzleFlash,
        hitFlash: st.player.hitFlash,
        victory: st.player.victory,
        battleBrows: true,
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
          emissiveIntensity={0.72}
          transparent
          alphaTest={0.08}
          side={THREE.DoubleSide}
          roughness={0.75}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.56, 0.7, 28]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.82} toneMapped={false} />
      </mesh>
      <group ref={coneRef} position={[0, 0.45, 0]} visible={false}>
        <mesh position={[0, -0.22, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[1.55, 4.3, 14, 1, true]} />
          <meshBasicMaterial
            color="#e0f2fe"
            transparent
            opacity={0.14}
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
// REUSABLE 256x256 POOLED GEARED WINGMEN / RIVALS CUTOUTS
// =============================================================================
export function Hd2dSpritePool3D<T extends Hd2dBaseBridgeRef>({
  stateRef,
  getList,
  worldW,
  worldH,
  scale,
  maxSlots,
  defaultRingRgb = [2.35, 1.8, 0.35],
}: {
  stateRef: React.MutableRefObject<T | null>;
  getList: (st: T) => Hd2dUnitSpriteSnap[];
  worldW: number;
  worldH: number;
  scale: number;
  maxSlots: number;
  defaultRingRgb?: [number, number, number];
}) {
  const { gl } = useThree();
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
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
    const list = getList(st);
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
      const bob = item.dazed ? 0 : Math.abs(Math.sin(t * 6.5 + i)) * 0.14;
      grp.position.set((item.x - cx) * scale, bob, (item.y - cy) * scale);

      const rMat = ringMatsRef.current[i];
      if (rMat) {
        const rgb = item.dazed ? [1.6, 0.45, 0.45] : item.ringRgb ?? defaultRingRgb;
        rMat.color.setRGB(rgb[0], rgb[1], rgb[2]);
      }

      const p = pool[i];
      const loaded = Boolean(item.img && item.img.complete && item.img.naturalWidth > 0);
      const facing = item.facing ?? 1;
      const animTick = frameRef.current % 3 === i % 3;
      if (p.ctx && (p.lastId !== item.id || (loaded && !p.imgLoaded) || p.lastFacing !== facing || animTick)) {
        p.lastId = item.id;
        p.imgLoaded = loaded;
        p.lastFacing = facing;
        p.ctx.clearRect(0, 0, 256, 256);
        drawArticulatedSpriteWithGear(p.ctx, item.sprite, item.img, {
          x: 128,
          y: 222,
          size: 160,
          facing,
          elapsed: t,
          walkPhase: t * 8.5 + i,
          moving: !item.dazed && (item.speedNorm ?? 0.6) > 0.1,
          speedNorm: item.speedNorm ?? 0.6,
          dashing: Boolean(item.dashing),
          recoil: item.recoil ?? 0,
          surprised: Boolean(item.dazed),
          battleBrows: Boolean(item.battleBrows && !item.dazed),
          loadout: item.loadout,
        });
        p.tex.needsUpdate = true;
      }
    }
  });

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
          <mesh position={[0, 1.24, 0]} rotation={[-0.25, 0, 0]} castShadow customDepthMaterial={p.depthMat}>
            <planeGeometry args={[2.5, 2.5]} />
            <meshStandardMaterial
              map={p.tex}
              emissiveMap={p.tex}
              emissive="#ffffff"
              emissiveIntensity={0.68}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[0.5, 0.64, 24]} />
            <meshBasicMaterial
              ref={(el) => {
                ringMatsRef.current[i] = el;
              }}
              color={defaultRingRgb}
              transparent
              opacity={0.85}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}

// =============================================================================
// REUSABLE GROUND AIM RETICLE, LASER SIGHTLINE, DASH GHOSTS & BLAST WAVES
// =============================================================================
export function Hd2dCombatFx3D<T extends Hd2dBaseBridgeRef>({
  stateRef,
  worldW,
  worldH,
  scale,
  maxBlasts = 10,
  maxGhosts = 10,
  laserColor = [0.35, 2.0, 2.4] as [number, number, number],
}: {
  stateRef: React.MutableRefObject<T | null>;
  worldW: number;
  worldH: number;
  scale: number;
  maxBlasts?: number;
  maxGhosts?: number;
  laserColor?: [number, number, number];
}) {
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
  const blastRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ghostRefs = useRef<Array<THREE.Mesh | null>>([]);
  const reticleRef = useRef<THREE.Group>(null);
  const laserRef = useRef<THREE.Mesh>(null);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;

    for (let i = 0; i < maxBlasts; i++) {
      const m = blastRefs.current[i];
      if (!m) continue;
      const bl = st.blasts[i];
      if (!bl) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      const pct = Math.min(1, bl.age / Math.max(0.05, bl.maxAge));
      const worldR = bl.radius * scale * (0.25 + pct * 0.92);
      m.position.set((bl.x - cx) * scale, 0.35, (bl.y - cy) * scale);
      m.scale.set(worldR, worldR * 0.34, worldR);
      const mat = m.material as THREE.MeshBasicMaterial;
      tmpCol.set(bl.color).multiplyScalar(2.2);
      mat.color.copy(tmpCol);
      mat.opacity = Math.max(0, (1 - pct) * 0.65);
    }

    for (let i = 0; i < maxGhosts; i++) {
      const m = ghostRefs.current[i];
      if (!m) continue;
      const gh = st.dashGhosts[i];
      if (!gh) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set((gh.x - cx) * scale, 0.72, (gh.y - cy) * scale);
      (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, Math.min(0.65, gh.life * 2.2));
    }

    if (reticleRef.current) {
      reticleRef.current.visible = st.showAimReticle;
      if (st.showAimReticle) {
        reticleRef.current.position.set((st.aimX - cx) * scale, 0.06, (st.aimY - cy) * scale);
        reticleRef.current.rotation.y = t * 2.4;
      }
    }

    if (laserRef.current) {
      laserRef.current.visible = st.showAimReticle;
      if (st.showAimReticle) {
        const px = (st.player.x - cx) * scale;
        const pz = (st.player.y - cy) * scale;
        const ax = (st.aimX - cx) * scale;
        const az = (st.aimY - cy) * scale;
        const dx = ax - px;
        const dz = az - pz;
        const rawDist = Math.hypot(dx, dz);
        const dist = Math.min(11, rawDist);
        if (dist > 0.6) {
          laserRef.current.position.set(
            px + (dx / Math.max(0.01, rawDist)) * (dist * 0.5),
            0.52,
            pz + (dz / Math.max(0.01, rawDist)) * (dist * 0.5)
          );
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
      {Array.from({ length: maxBlasts }, (_, i) => (
        <mesh
          key={`blast-${i}`}
          visible={false}
          ref={(el) => {
            blastRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial color={[2.5, 1.2, 0.3]} transparent opacity={0.5} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: maxGhosts }, (_, i) => (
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
      <group ref={reticleRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.56, 4]} />
          <meshBasicMaterial color={laserColor} transparent opacity={0.85} toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[0.12, 12]} />
          <meshBasicMaterial color={[2.4, 2.1, 0.45]} toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={laserRef} visible={false}>
        <boxGeometry args={[0.04, 0.04, 1]} />
        <meshBasicMaterial color={laserColor} transparent opacity={0.34} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

export function Hd2dBloomPostFx({ quality, intensity = 0.82 }: { quality: GfxQuality; intensity?: number }) {
  if (quality !== 'high') return null;
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.22} intensity={intensity} />
    </EffectComposer>
  );
}
