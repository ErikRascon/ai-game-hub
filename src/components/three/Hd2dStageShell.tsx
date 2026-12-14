import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';

export type GfxQuality = 'high' | 'low';

const GFX_QUALITY_KEY = 'vibearcade_gfx_quality_v1';
export const GFX_QUALITY_EVENT = 'vibearcade:gfx-quality';

export function readGfxQuality(): GfxQuality {
  if (typeof window === 'undefined') return 'high';
  try {
    const saved = window.localStorage.getItem(GFX_QUALITY_KEY);
    if (saved === 'low' || saved === 'high') return saved;
  } catch {}
  return 'high';
}

export function saveGfxQuality(next: GfxQuality): GfxQuality {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GFX_QUALITY_KEY, next);
      window.dispatchEvent(new CustomEvent(GFX_QUALITY_EVENT, { detail: next }));
    } catch {}
  }
  return next;
}

function detectWebGlSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const test = document.createElement('canvas');
    return Boolean(test.getContext('webgl2') || test.getContext('webgl'));
  } catch {
    return false;
  }
}

export interface Hd2dStageShellProps {
  children: ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  cameraFov?: number;
  background?: string;
  fogColor?: string;
  fogNear?: number;
  fogFar?: number;
  bloomIntensity?: number;
  bloomThreshold?: number;
  quality?: GfxQuality;
  fallback?: ReactNode;
}

/**
 * Shared HD-2D Dark Sci-Fi Three.js / R3F Stage Shell.
 * Configures real directional shadow mapping, atmospheric fog, selective emissive Bloom
 * (auto-disabled in Low graphics mode for mobile battery saver), WebGL detection, and
 * capped DPR (<=1.75) for smooth 60fps across desktop and mobile.
 */
export default function Hd2dStageShell({
  children,
  className = 'h-full w-full',
  cameraPosition = [0, 3.1, 5.4],
  cameraFov = 36,
  background = '#070615',
  fogColor = '#08071a',
  fogNear = 8,
  fogFar = 24,
  bloomIntensity = 0.72,
  bloomThreshold = 1.0,
  quality,
  fallback,
}: Hd2dStageShellProps) {
  const [mounted, setMounted] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const [storedQuality, setStoredQuality] = useState<GfxQuality>('high');

  useEffect(() => {
    setMounted(true);
    setWebglOk(detectWebGlSupport());
    setStoredQuality(readGfxQuality());
    const onSync = () => setStoredQuality(readGfxQuality());
    window.addEventListener(GFX_QUALITY_EVENT, onSync);
    return () => window.removeEventListener(GFX_QUALITY_EVENT, onSync);
  }, []);

  const activeQuality = quality ?? storedQuality;

  if (!mounted) {
    return (
      <div className={`flex items-center justify-center bg-[#070615] ${className}`}>
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
      </div>
    );
  }

  if (!webglOk) {
    return (
      <div className={`flex items-center justify-center bg-[#070615] p-4 text-center text-xs text-slate-300 ${className}`}>
        {fallback ?? <span>WebGL unavailable on this device — switching to lightweight 2D view.</span>}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Canvas
        shadows
        dpr={activeQuality === 'high' ? [1, 1.75] : [1, 1.15]}
        camera={{ position: cameraPosition, fov: cameraFov, near: 0.1, far: 120 }}
        gl={{
          antialias: activeQuality === 'high',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <color attach="background" args={[background]} />
        <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

        {/* Dark Sci-Fi Three-Point Diorama Lighting Rig */}
        <hemisphereLight args={['#38bdf8', '#09071a', 0.65]} />
        <ambientLight intensity={0.28} color="#94a3b8" />
        <directionalLight
          position={[4.5, 7.5, 4.2]}
          intensity={2.15}
          color="#e0f2fe"
          castShadow
          shadow-mapSize-width={activeQuality === 'high' ? 1024 : 512}
          shadow-mapSize-height={activeQuality === 'high' ? 1024 : 512}
          shadow-camera-near={0.5}
          shadow-camera-far={28}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-bias={-0.0005}
        />
        <pointLight position={[-3.2, 2.6, -2.5]} intensity={1.8} distance={12} color="#f59e0b" />
        <pointLight position={[3.2, 1.8, -2.0]} intensity={1.4} distance={10} color="#22d3ee" />

        <Suspense fallback={null}>
          {children}
          {activeQuality === 'high' && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                luminanceThreshold={bloomThreshold}
                intensity={bloomIntensity}
              />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
