import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { GfxQuality } from '../lib/gfxPrefs';
import {
  Hd2dBloomPostFx,
  Hd2dCombatFx3D,
  Hd2dHeroCutout3D,
  Hd2dSpritePool3D,
  type Hd2dBaseBridgeRef,
  type Hd2dUnitSpriteSnap,
} from './hd2d/Hd2dActionPrimitives';

export const ARENA_W = 1280;
export const ARENA_H = 720;
export const ARENA_CX = ARENA_W / 2;
export const ARENA_CY = ARENA_H / 2;
export const ARENA_SCALE = 1 / 28; // ~45.7 x 25.7 3D units

export type StarfallHazardKind = 'boost_strips' | 'laser_gates' | 'gravity_well';
export type OverdriveOrbKind = 'hyper_magnet' | 'shockwave_tackle' | 'mega_strike' | 'speed_surge';

export interface BumperSnap {
  x: number;
  y: number;
  r: number;
  flash: number;
}

export interface PitchPickupSnap {
  id: string;
  x: number;
  y: number;
  kind: 'shard' | 'token';
}

export interface BallTrailSnap {
  x: number;
  y: number;
  z: number;
  life: number;
}

export interface Starfall3DStateRef extends Hd2dBaseBridgeRef {
  tier: number;
  hazardKind: StarfallHazardKind;
  hazardPhase: number;
  goalFlashTeam: 'none' | 'player' | 'rival';
  goalFlashTimer: number;
  ball: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    spin: number;
    superCharged: boolean;
    ownerTeam: 'none' | 'player' | 'rival';
  };
  ballTrail: BallTrailSnap[];
  bumpers: BumperSnap[];
  overdriveOrb: {
    active: boolean;
    kind: OverdriveOrbKind;
    x: number;
    y: number;
  };
  pickups: PitchPickupSnap[];
  wingmen: Hd2dUnitSpriteSnap[];
  rivals: Hd2dUnitSpriteSnap[];
}

function buildPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Deep obsidian cyber-deck base
    const grad = ctx.createLinearGradient(0, 0, 1024, 576);
    grad.addColorStop(0, '#09142b');
    grad.addColorStop(0.5, '#0b1024');
    grad.addColorStop(1, '#1b0d28');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 576);

    // Subtle stadium turf striping
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.032)' : 'rgba(244, 63, 94, 0.025)';
      ctx.fillRect(i * 64, 0, 64, 576);
    }

    // Fine tech grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 576);
      ctx.stroke();
    }
    for (let y = 0; y <= 576; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    const padX = Math.round((78 / ARENA_W) * 1024);
    const padY = Math.round((70 / ARENA_H) * 576);
    const pitchW = 1024 - padX * 2;
    const pitchH = 576 - padY * 2;

    // Left / right team half tint glow
    const leftTint = ctx.createRadialGradient(padX + 40, 288, 20, padX + 120, 288, 290);
    leftTint.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
    leftTint.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = leftTint;
    ctx.fillRect(padX, padY, pitchW * 0.5, pitchH);

    const rightTint = ctx.createRadialGradient(1024 - padX - 40, 288, 20, 1024 - padX - 120, 288, 290);
    rightTint.addColorStop(0, 'rgba(244, 63, 94, 0.16)');
    rightTint.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = rightTint;
    ctx.fillRect(512, padY, pitchW * 0.5, pitchH);

    // Outer pitch border
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(padX, padY, pitchW, pitchH);

    // Center line + glowing center Overdrive ring
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(512, padY);
    ctx.lineTo(512, 576 - padY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(512, 288, 76, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.68)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(512, 288, 34, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Penalty boxes (cyan left, rose right)
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, 288 - 105, 118, 210);
    ctx.beginPath();
    ctx.arc(padX + 118, 288, 52, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
    ctx.strokeRect(1024 - padX - 118, 288 - 105, 118, 210);
    ctx.beginPath();
    ctx.arc(1024 - padX - 118, 288, 52, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    // Subtle chevron markings along top & bottom lanes
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2.5;
    for (const laneY of [118, 458]) {
      for (let x = 280; x <= 744; x += 58) {
        ctx.beginPath();
        ctx.moveTo(x - 10, laneY - 12);
        ctx.lineTo(x + 6, laneY);
        ctx.lineTo(x - 10, laneY + 12);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function StarfallStadiumCameraRig({
  stateRef,
  onReady,
}: {
  stateRef: React.MutableRefObject<Starfall3DStateRef | null>;
  onReady: () => void;
}) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0.2, 0));
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const groundPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const tmpHit = useMemo(() => new THREE.Vector3(), []);
  const tmpProj = useMemo(() => new THREE.Vector3(), []);
  const readyFrames = useRef(0);
  const firedReady = useRef(false);

  const raycastFn = useMemo(
    () => (ndcX: number, ndcY: number) => {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const hit = raycaster.ray.intersectPlane(groundPlane, tmpHit);
      if (!hit) return null;
      return {
        x: Math.max(20, Math.min(ARENA_W - 20, hit.x / ARENA_SCALE + ARENA_CX)),
        y: Math.max(20, Math.min(ARENA_H - 20, hit.z / ARENA_SCALE + ARENA_CY)),
      };
    },
    [camera, raycaster, groundPlane, tmpHit]
  );

  const projectFn = useMemo(
    () => (ax: number, ay: number, lift = 1.4) => {
      tmpProj.set((ax - ARENA_CX) * ARENA_SCALE, lift, (ay - ARENA_CY) * ARENA_SCALE);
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

      // Sports camera blends Hero (58%) + Ball (42%) so passes and goals stay crystal clear!
      const px = (st.player.x - ARENA_CX) * ARENA_SCALE;
      const pz = (st.player.y - ARENA_CY) * ARENA_SCALE;
      const bx = (st.ball.x - ARENA_CX) * ARENA_SCALE;
      const bz = (st.ball.y - ARENA_CY) * ARENA_SCALE;
      const focusX = px * 0.58 + bx * 0.42;
      const focusZ = pz * 0.58 + bz * 0.42;

      const wantX = Math.max(-10.5, Math.min(10.5, focusX * 0.72));
      const wantZ = Math.max(-5.2, Math.min(5.2, focusZ * 0.65));
      targetRef.current.x += (wantX - targetRef.current.x) * Math.min(1, dt * 6.5);
      targetRef.current.z += (wantZ - targetRef.current.z) * Math.min(1, dt * 6.5);

      if (st.cameraShake > 0.01) {
        const s = st.cameraShake * 0.44;
        shakeX = Math.sin(st.elapsed * 66) * s;
        shakeZ = Math.cos(st.elapsed * 54) * s;
      }
    }

    camera.position.set(targetRef.current.x + shakeX, 19.8, targetRef.current.z + 20.6 + shakeZ);
    camera.lookAt(targetRef.current.x + shakeX * 0.35, 0.2, targetRef.current.z - 0.8);

    if (!firedReady.current) {
      readyFrames.current += 1;
      if (readyFrames.current >= 3) {
        firedReady.current = true;
        onReady();
      }
    }
  });

  return null;
}

function StadiumArchitecture3D({
  stateRef,
}: {
  stateRef: React.MutableRefObject<Starfall3DStateRef | null>;
}) {
  const pitchTex = useMemo(() => buildPitchTexture(), []);
  const leftGoalLightRef = useRef<THREE.PointLight>(null);
  const rightGoalLightRef = useRef<THREE.PointLight>(null);
  const bumperRefs = useRef<Array<THREE.Group | null>>([]);
  const bumperRingMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const overdriveOrbRef = useRef<THREE.Group>(null);
  const overdriveMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const boostGroupRef = useRef<THREE.Group>(null);
  const laserGroupRef = useRef<THREE.Group>(null);
  const gravityGroupRef = useRef<THREE.Group>(null);
  const pickupRefs = useRef<Array<THREE.Mesh | null>>([]);

  useEffect(() => () => pitchTex.dispose(), [pitchTex]);

  const fieldW = ARENA_W * ARENA_SCALE;
  const fieldH = ARENA_H * ARENA_SCALE;
  const wallX = (ARENA_CX - 78) * ARENA_SCALE;
  const wallZ = (ARENA_CY - 70) * ARENA_SCALE;
  const goalHalfZ = 95 * ARENA_SCALE; // y in [265, 455] => half width 95

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = st.elapsed;

    // Goal celebration lights
    if (leftGoalLightRef.current) {
      const flash = st.goalFlashTeam === 'rival' && st.goalFlashTimer > 0 ? 4.8 : 1.7 + Math.sin(t * 3) * 0.25;
      leftGoalLightRef.current.intensity = flash;
    }
    if (rightGoalLightRef.current) {
      const flash = st.goalFlashTeam === 'player' && st.goalFlashTimer > 0 ? 4.8 : 1.7 + Math.sin(t * 3 + 1.2) * 0.25;
      rightGoalLightRef.current.intensity = flash;
    }

    // Bounce bumpers pulse on ricochet
    for (let i = 0; i < 4; i++) {
      const grp = bumperRefs.current[i];
      const mat = bumperRingMats.current[i];
      const bmp = st.bumpers[i];
      if (!grp || !bmp) continue;
      grp.position.set((bmp.x - ARENA_CX) * ARENA_SCALE, 0, (bmp.y - ARENA_CY) * ARENA_SCALE);
      const s = 1 + bmp.flash * 0.34;
      grp.scale.set(s, 1 + bmp.flash * 0.2, s);
      if (mat) {
        if (bmp.flash > 0.05) {
          mat.color.setRGB(3.1, 2.5, 0.65);
        } else {
          mat.color.setRGB(0.35, 2.0, 2.5);
        }
      }
    }

    // Mid-field Overdrive Orb
    if (overdriveOrbRef.current) {
      overdriveOrbRef.current.visible = st.overdriveOrb.active;
      if (st.overdriveOrb.active) {
        overdriveOrbRef.current.position.set(
          (st.overdriveOrb.x - ARENA_CX) * ARENA_SCALE,
          1.15 + Math.sin(t * 4.5) * 0.22,
          (st.overdriveOrb.y - ARENA_CY) * ARENA_SCALE
        );
        overdriveOrbRef.current.rotation.y = t * 2.6;
        overdriveOrbRef.current.rotation.x = Math.sin(t * 2.1) * 0.4;
        if (overdriveMatRef.current) {
          if (st.overdriveOrb.kind === 'mega_strike') overdriveMatRef.current.color.setRGB(2.9, 1.5, 0.3);
          else if (st.overdriveOrb.kind === 'hyper_magnet') overdriveMatRef.current.color.setRGB(2.1, 0.55, 2.9);
          else if (st.overdriveOrb.kind === 'shockwave_tackle') overdriveMatRef.current.color.setRGB(2.8, 0.45, 0.9);
          else overdriveMatRef.current.color.setRGB(0.35, 2.6, 2.2);
        }
      }
    }

    // Active rotating Arena Hazard visuals
    if (boostGroupRef.current) {
      boostGroupRef.current.visible = st.hazardKind === 'boost_strips';
    }
    if (laserGroupRef.current) {
      const showLaser = st.hazardKind === 'laser_gates';
      laserGroupRef.current.visible = showLaser;
      if (showLaser) {
        const pulse = 0.8 + Math.sin(t * 14) * 0.2;
        laserGroupRef.current.scale.set(1, pulse, 1);
      }
    }
    if (gravityGroupRef.current) {
      const showGrav = st.hazardKind === 'gravity_well';
      gravityGroupRef.current.visible = showGrav;
      if (showGrav) {
        gravityGroupRef.current.rotation.y = t * 2.8;
      }
    }

    // Bonus pitch pickups (Mining gear!)
    for (let i = 0; i < 6; i++) {
      const m = pickupRefs.current[i];
      if (!m) continue;
      const pk = st.pickups[i];
      if (!pk) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set(
        (pk.x - ARENA_CX) * ARENA_SCALE,
        0.78 + Math.sin(t * 5 + i) * 0.16,
        (pk.y - ARENA_CY) * ARENA_SCALE
      );
      m.rotation.y = t * 3.1 + i;
      const mat = m.material as THREE.MeshBasicMaterial;
      if (pk.kind === 'shard') mat.color.setRGB(0.45, 2.45, 2.75);
      else mat.color.setRGB(2.85, 2.15, 0.45);
    }
  });

  const sideWallLen = wallZ - goalHalfZ;

  return (
    <group>
      {/* Main holographic turf plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[fieldW, fieldH]} />
        <meshStandardMaterial map={pitchTex} roughness={0.62} metalness={0.34} />
      </mesh>

      {/* Deep outer stadium surround */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <planeGeometry args={[fieldW + 40, fieldH + 40]} />
        <meshStandardMaterial color="#040511" roughness={0.95} metalness={0.1} />
      </mesh>

      {/* Top & Bottom Illuminated Perimeter Walls */}
      {[-wallZ, wallZ].map((wz, idx) => (
        <group key={`horiz-wall-${idx}`} position={[0, 0.48, wz]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[wallX * 2 + 0.8, 0.95, 0.55]} />
            <meshStandardMaterial color="#182040" roughness={0.4} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.34, idx === 0 ? 0.3 : -0.3]}>
            <boxGeometry args={[wallX * 2, 0.12, 0.08]} />
            <meshBasicMaterial color={[0.45, 1.9, 2.45]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Left & Right Side Walls (split cleanly around the Goal Mouths) */}
      {[-wallX, wallX].map((wx, sideIdx) => {
        const isLeft = sideIdx === 0;
        const accent: [number, number, number] = isLeft ? [0.35, 2.15, 2.65] : [2.65, 0.45, 0.95];
        return (
          <group key={`side-wall-${sideIdx}`}>
            {[-1, 1].map((sign) => (
              <group key={sign} position={[wx, 0.48, sign * (goalHalfZ + sideWallLen * 0.5)]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.55, 0.95, sideWallLen]} />
                  <meshStandardMaterial color="#182040" roughness={0.42} metalness={0.65} />
                </mesh>
                <mesh position={[isLeft ? 0.3 : -0.3, 0.34, 0]}>
                  <boxGeometry args={[0.08, 0.12, sideWallLen - 0.2]} />
                  <meshBasicMaterial color={accent} toneMapped={false} />
                </mesh>
              </group>
            ))}

            {/* 3D Illuminated Goal Gate */}
            <group position={[wx + (isLeft ? -1.15 : 1.15), 0, 0]}>
              {/* Goal posts */}
              {[-goalHalfZ, goalHalfZ].map((gz, pIdx) => (
                <mesh key={pIdx} position={[isLeft ? 1.1 : -1.1, 1.5, gz]} castShadow>
                  <cylinderGeometry args={[0.16, 0.18, 3.0, 12]} />
                  <meshBasicMaterial color={accent} toneMapped={false} />
                </mesh>
              ))}
              {/* Top Crossbar */}
              <mesh position={[isLeft ? 1.1 : -1.1, 2.95, 0]}>
                <boxGeometry args={[0.26, 0.24, goalHalfZ * 2 + 0.32]} />
                <meshBasicMaterial color={accent} toneMapped={false} />
              </mesh>
              {/* Holographic Goal Net Back & Roof */}
              <mesh position={[isLeft ? -1.05 : 1.05, 1.48, 0]}>
                <boxGeometry args={[0.14, 2.95, goalHalfZ * 2]} />
                <meshBasicMaterial color={accent} transparent opacity={0.28} toneMapped={false} />
              </mesh>
              <mesh position={[0, 2.94, 0]}>
                <boxGeometry args={[2.25, 0.08, goalHalfZ * 2]} />
                <meshBasicMaterial color={accent} transparent opacity={0.2} toneMapped={false} />
              </mesh>
              {/* Goal Floor Glow Pad */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
                <planeGeometry args={[2.2, goalHalfZ * 2]} />
                <meshBasicMaterial color={accent} transparent opacity={0.18} toneMapped={false} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* Goal Beacon Lights */}
      <pointLight ref={leftGoalLightRef} position={[-wallX - 0.8, 3.5, 0]} color="#22d3ee" intensity={1.8} distance={15} decay={2} />
      <pointLight ref={rightGoalLightRef} position={[wallX + 0.8, 3.5, 0]} color="#fb7185" intensity={1.8} distance={15} decay={2} />

      {/* 4 Neon Elastic Bounce Bumpers */}
      {Array.from({ length: 4 }, (_, i) => (
        <group
          key={`bumper-${i}`}
          ref={(el) => {
            bumperRefs.current[i] = el;
          }}
        >
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.88, 1.04, 1.15, 6]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.98, 0.14, 10, 20]} />
            <meshBasicMaterial
              ref={(el) => {
                bumperRingMats.current[i] = el;
              }}
              color={[0.35, 2.0, 2.5]}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 1.18, 0]}>
            <cylinderGeometry args={[0.36, 0.42, 0.12, 12]} />
            <meshBasicMaterial color={[2.4, 1.9, 0.45]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Center Overdrive Pedestal + Hovering Power Orb */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[1.05, 1.38, 28]} />
        <meshBasicMaterial color={[1.65, 0.65, 2.55]} transparent opacity={0.72} toneMapped={false} />
      </mesh>
      <group ref={overdriveOrbRef} visible={false}>
        <mesh>
          <octahedronGeometry args={[0.68, 0]} />
          <meshBasicMaterial ref={overdriveMatRef} color={[2.8, 1.6, 0.35]} toneMapped={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.96, 0.07, 8, 24]} />
          <meshBasicMaterial color={[2.5, 2.5, 2.8]} transparent opacity={0.85} toneMapped={false} />
        </mesh>
      </group>

      {/* HAZARD 1: Speed Boost Strips (top & bottom flank lanes) */}
      <group ref={boostGroupRef} visible={false}>
        {[-7.55, 7.55].map((zPos, i) => (
          <group key={i} position={[0, 0.04, zPos]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[14.8, 1.65]} />
              <meshBasicMaterial color={[0.25, 2.4, 2.0]} transparent opacity={0.34} toneMapped={false} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <planeGeometry args={[14.2, 0.35]} />
              <meshBasicMaterial color={[1.2, 2.8, 2.5]} transparent opacity={0.75} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* HAZARD 2: Mid-Field Laser Gates (top & bottom mid-field pylons) */}
      <group ref={laserGroupRef} visible={false}>
        {[-5.65, 5.65].map((zPos, i) => (
          <group key={i} position={[0, 0, zPos]}>
            <mesh position={[0, 0.85, -2.0]} castShadow>
              <cylinderGeometry args={[0.28, 0.34, 1.7, 8]} />
              <meshStandardMaterial color="#312e81" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.85, 2.0]} castShadow>
              <cylinderGeometry args={[0.28, 0.34, 1.7, 8]} />
              <meshStandardMaterial color="#312e81" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <boxGeometry args={[0.18, 0.24, 3.9]} />
              <meshBasicMaterial color={[2.9, 0.35, 1.1]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <boxGeometry args={[0.14, 0.14, 3.9]} />
              <meshBasicMaterial color={[2.8, 0.8, 0.35]} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* HAZARD 3: Center Swirling Gravity Well */}
      <group ref={gravityGroupRef} visible={false} position={[0, 0.08, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.8, 4.1, 32]} />
          <meshBasicMaterial color={[1.8, 0.45, 2.9]} transparent opacity={0.35} toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[3.9, 4.25, 32]} />
          <meshBasicMaterial color={[0.6, 2.2, 2.9]} transparent opacity={0.75} toneMapped={false} />
        </mesh>
      </group>

      {/* Bonus Pitch Shard & Token Pickups */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh
          key={`pk-${i}`}
          visible={false}
          ref={(el) => {
            pickupRefs.current[i] = el;
          }}
        >
          <octahedronGeometry args={[0.42, 0]} />
          <meshBasicMaterial color={[2.8, 2.1, 0.45]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function PlasmaBall3D({
  stateRef,
}: {
  stateRef: React.MutableRefObject<Starfall3DStateRef | null>;
}) {
  const ballGrpRef = useRef<THREE.Group>(null);
  const ballCoreMat = useRef<THREE.MeshBasicMaterial>(null);
  const ballShadowRef = useRef<THREE.Mesh>(null);
  const ballLightRef = useRef<THREE.PointLight>(null);
  const trailRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(() => {
    const st = stateRef.current;
    if (!st) return;
    const b = st.ball;
    const bx = (b.x - ARENA_CX) * ARENA_SCALE;
    const bz = (b.y - ARENA_CY) * ARENA_SCALE;
    const by = 0.52 + b.z * ARENA_SCALE;

    if (ballGrpRef.current) {
      ballGrpRef.current.position.set(bx, by, bz);
      ballGrpRef.current.rotation.x += b.vy * 0.00045;
      ballGrpRef.current.rotation.z -= b.vx * 0.00045;
      ballGrpRef.current.rotation.y += b.spin * 0.025 + 0.03;
    }
    if (ballShadowRef.current) {
      ballShadowRef.current.position.set(bx, 0.04, bz);
      const shrink = Math.max(0.45, 1 - b.z / 160);
      ballShadowRef.current.scale.set(shrink, shrink, 1);
    }
    if (ballCoreMat.current) {
      if (b.superCharged) ballCoreMat.current.color.setRGB(3.2, 2.1, 0.35);
      else if (b.ownerTeam === 'player') ballCoreMat.current.color.setRGB(0.45, 2.75, 3.1);
      else if (b.ownerTeam === 'rival') ballCoreMat.current.color.setRGB(3.0, 0.45, 1.0);
      else ballCoreMat.current.color.setRGB(2.4, 2.6, 2.9);
    }
    if (ballLightRef.current) {
      ballLightRef.current.position.set(bx, by + 0.6, bz);
      ballLightRef.current.color.set(
        b.superCharged ? '#fbbf24' : b.ownerTeam === 'rival' ? '#fb7185' : '#38bdf8'
      );
      ballLightRef.current.intensity = b.superCharged ? 3.2 : 1.9;
    }

    for (let i = 0; i < 10; i++) {
      const tm = trailRefs.current[i];
      if (!tm) continue;
      const tr = st.ballTrail[i];
      if (!tr) {
        tm.visible = false;
        continue;
      }
      tm.visible = true;
      tm.position.set((tr.x - ARENA_CX) * ARENA_SCALE, 0.48 + tr.z * ARENA_SCALE, (tr.y - ARENA_CY) * ARENA_SCALE);
      const sc = Math.max(0.15, tr.life * 1.15);
      tm.scale.setScalar(sc);
      const mat = tm.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.min(0.75, tr.life * 1.8);
      if (b.superCharged) mat.color.setRGB(3.0, 1.8, 0.35);
      else mat.color.setRGB(0.45, 2.35, 2.9);
    }
  });

  return (
    <>
      <group ref={ballGrpRef}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.52, 1]} />
          <meshBasicMaterial ref={ballCoreMat} color={[2.4, 2.6, 2.9]} toneMapped={false} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.6, 0]} />
          <meshBasicMaterial color="#0f172a" wireframe transparent opacity={0.55} />
        </mesh>
      </group>
      <mesh ref={ballShadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.58, 16]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <pointLight ref={ballLightRef} color="#38bdf8" intensity={2.0} distance={9} decay={2} />

      {Array.from({ length: 10 }, (_, i) => (
        <mesh
          key={`btrail-${i}`}
          visible={false}
          ref={(el) => {
            trailRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.36, 8, 8]} />
          <meshBasicMaterial color={[0.45, 2.35, 2.9]} transparent opacity={0.5} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export default function StarfallArena3D({
  stateRef,
  quality,
  onReady,
}: {
  stateRef: React.MutableRefObject<Starfall3DStateRef | null>;
  quality: GfxQuality;
  onReady: () => void;
}) {
  return (
    <Canvas
      shadows={quality === 'high' ? 'percentage' : false}
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 19.8, 20.6], fov: 39, near: 0.5, far: 140 }}
      gl={{ antialias: quality === 'high', powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#060818']} />
      <fog attach="fog" args={['#060818', 32, 86]} />
      <ambientLight intensity={0.78} color="#93c5fd" />
      <hemisphereLight args={['#38bdf8', '#1e1b4b', 0.72]} />
      <directionalLight
        position={[14, 24, 16]}
        intensity={1.55}
        color="#f8fafc"
        castShadow={quality === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 10, 0]} color="#a855f7" intensity={1.8} distance={34} decay={2} />

      <StarfallStadiumCameraRig stateRef={stateRef} onReady={onReady} />
      <StadiumArchitecture3D stateRef={stateRef} />
      <PlasmaBall3D stateRef={stateRef} />
      <Hd2dHeroCutout3D
        stateRef={stateRef}
        worldW={ARENA_W}
        worldH={ARENA_H}
        scale={ARENA_SCALE}
        ringColor={[0.35, 2.2, 2.75]}
        showLightCone={false}
      />
      <Hd2dSpritePool3D
        stateRef={stateRef}
        getList={(st) => st.wingmen}
        worldW={ARENA_W}
        worldH={ARENA_H}
        scale={ARENA_SCALE}
        maxSlots={2}
        defaultRingRgb={[0.45, 2.3, 1.8]}
      />
      <Hd2dSpritePool3D
        stateRef={stateRef}
        getList={(st) => st.rivals}
        worldW={ARENA_W}
        worldH={ARENA_H}
        scale={ARENA_SCALE}
        maxSlots={3}
        defaultRingRgb={[2.75, 0.45, 0.95]}
      />
      <Hd2dCombatFx3D
        stateRef={stateRef}
        worldW={ARENA_W}
        worldH={ARENA_H}
        scale={ARENA_SCALE}
        laserColor={[0.35, 2.25, 2.7]}
      />
      <Hd2dBloomPostFx quality={quality} intensity={0.85} />
    </Canvas>
  );
}
