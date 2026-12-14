import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  drawArticulatedSpriteWithGear,
  getGearById,
  type SpriteGearLoadout,
} from '../../lib/spriteGear';
import { getSpriteSvgDataUri, type ArcadeSprite } from '../../lib/sprites';

export interface HeroCutout3DProps {
  sprite: ArcadeSprite;
  loadout?: SpriteGearLoadout;
  position?: [number, number, number];
  scale?: number;
  facing?: 1 | -1;
  moving?: boolean;
  happyEyes?: boolean;
  /** Subtle tilt/billboard toward camera Y so cutout reads crisply from diorama angle */
  billboardY?: boolean;
  /** Cast real alpha-tested 3D shadow onto the ground/deck */
  castShadow?: boolean;
  onClick?: () => void;
}

const TEX_SIZE = 256;

/**
 * Signature HD-2D Cutout Sprite rendered inside a real 3D Three.js / R3F scene.
 * Draws the full articulated Hero Sprite + all 5 visual gear slots (head, shoulders,
 * back, pants, wrist) onto a crisp high-res CanvasTexture, standing upright in 3D space
 * with an alpha-tested custom depth material so its actual gear silhouette casts real
 * 3D shadows and picks up dark sci-fi rim lighting + Bloom!
 */
export default function HeroCutout3D({
  sprite,
  loadout = {},
  position = [0, 0, 0],
  scale = 1.65,
  facing = 1,
  moving = true,
  happyEyes = false,
  billboardY = false,
  castShadow = true,
  onClick,
}: HeroCutout3DProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const elapsedRef = useRef(0);
  const frameSkipRef = useRef(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const loadoutKey = JSON.stringify(loadout);

  // Detect highest rarity glow on equipped gear for subtle HD-2D emissive rim boost
  const auraColor = useMemo(() => {
    let best: 'none' | 'epic' | 'holo_gold' = 'none';
    for (const id of Object.values(loadout)) {
      if (!id) continue;
      const g = getGearById(id);
      if (!g) continue;
      if (g.rarity === 'holo_gold') {
        best = 'holo_gold';
        break;
      }
      if (g.rarity === 'epic') best = 'epic';
    }
    if (best === 'holo_gold') return '#fbbf24';
    if (best === 'epic') return '#d946ef';
    return null;
  }, [loadoutKey]);

  const { canvas, ctx, texture } = useMemo(() => {
    if (typeof document === 'undefined') {
      return { canvas: null, ctx: null, texture: null };
    }
    const c = document.createElement('canvas');
    c.width = TEX_SIZE;
    c.height = TEX_SIZE;
    const context = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return { canvas: c, ctx: context, texture: tex };
  }, []);

  // Load SVG character sprite image cleanly
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.src = getSpriteSvgDataUri(sprite);
    imgRef.current = img;
    return () => {
      imgRef.current = null;
    };
  }, [sprite.id]);

  // Dispose GPU texture strictly on unmount
  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    elapsedRef.current += dt;
    frameSkipRef.current += 1;

    // Redraw CanvasTexture at ~30fps for crisp articulated motion + low GPU upload overhead
    if (ctx && canvas && texture && (frameSkipRef.current % 2 === 0 || frameSkipRef.current <= 3)) {
      const elapsed = elapsedRef.current;
      ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
      drawArticulatedSpriteWithGear(ctx, sprite, imgRef.current, {
        x: TEX_SIZE / 2,
        y: TEX_SIZE - 26,
        size: 138,
        facing,
        elapsed,
        moving,
        walkPhase: elapsed * 3.6,
        happyEyes: happyEyes || Math.sin(elapsed * 0.85) > 0.72,
        loadout,
      });
      texture.needsUpdate = true;
    }

    if (groupRef.current && billboardY) {
      groupRef.current.rotation.y = Math.atan2(
        state.camera.position.x - groupRef.current.position.x,
        state.camera.position.z - groupRef.current.position.z
      );
    }
  });

  if (!texture) return null;

  return (
    <group ref={groupRef} position={position}>
      {/* Upright HD-2D Cutout Quad anchored at feet (y = 0) */}
      <mesh
        position={[0, scale * 0.48, 0]}
        castShadow={castShadow}
        receiveShadow
        onClick={(e) => {
          if (!onClick) return;
          e.stopPropagation();
          onClick();
        }}
      >
        <planeGeometry args={[scale, scale]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.38}
          side={THREE.DoubleSide}
          roughness={0.58}
          metalness={0.08}
          emissive={auraColor ? new THREE.Color(auraColor) : new THREE.Color('#0b1120')}
          emissiveIntensity={auraColor ? 0.18 : 0.08}
        />
        {/* Alpha-tested depth material so the REAL Hero + Gear silhouette casts crisp 3D shadows! */}
        {castShadow && (
          <meshDepthMaterial
            attach="customDepthMaterial"
            depthPacking={THREE.RGBADepthPacking}
            map={texture}
            alphaTest={0.38}
          />
        )}
      </mesh>

      {/* Subtle Ground Rim Halo for Epic / Holo-Gold Geared Heroes */}
      {auraColor && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[scale * 0.24, scale * 0.34, 32]} />
          <meshBasicMaterial
            color={auraColor}
            transparent
            opacity={0.45}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
