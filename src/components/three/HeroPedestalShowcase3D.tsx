import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Sparkles as DreiSparkles } from '@react-three/drei';
import * as THREE from 'three';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  toggleSfxEnabled,
  type AudioPrefs,
} from '../../lib/audioEngine';
import type { SpriteGearLoadout } from '../../lib/spriteGear';
import type { ArcadeSprite } from '../../lib/sprites';
import Hd2dStageShell, {
  readGfxQuality,
  saveGfxQuality,
  type GfxQuality,
} from './Hd2dStageShell';
import HeroCutout3D from './HeroCutout3D';

function SciFiPedestalDeck({ accentHex }: { accentHex: string }) {
  const ringRef = useRef<THREE.Mesh | null>(null);
  const pulseRef = useRef(0);

  const neonColor = useMemo(() => {
    const c = new THREE.Color(accentHex);
    c.multiplyScalar(1.85); // Push above luminanceThreshold=1.0 for selective Bloom!
    return c;
  }, [accentHex]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    pulseRef.current += dt;
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.35;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Main Lit Dark-Sci-Fi Ground Floor (receives real 3D Hero shadow!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]} receiveShadow>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#0b0c1d" roughness={0.82} metalness={0.35} />
      </mesh>

      {/* Beveled Metallic Pedestal Base */}
      <mesh position={[0, -0.09, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.42, 1.62, 0.18, 32]} />
        <meshStandardMaterial color="#171b33" roughness={0.42} metalness={0.72} />
      </mesh>

      {/* Inner Matte Shadow Catcher Deck */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.34, 32]} />
        <meshStandardMaterial color="#10152a" roughness={0.74} metalness={0.28} />
      </mesh>

      {/* Emissive Blooming Trim Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[1.34, 1.42, 48]} />
        <meshBasicMaterial color={neonColor} toneMapped={false} />
      </mesh>

      {/* Stylized Dark Sci-Fi Tech Pillars in Background */}
      {[-2.8, 2.8].map((px, idx) => (
        <group key={px} position={[px, 0.85, -2.35]} rotation={[0, idx === 0 ? 0.35 : -0.35, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.42, 2.1, 0.42]} />
            <meshStandardMaterial color="#161b30" roughness={0.55} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.2, 0.22]}>
            <boxGeometry args={[0.07, 1.35, 0.02]} />
            <meshBasicMaterial color={neonColor} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Subtle Floating Atmospheric Embers */}
      <DreiSparkles
        count={28}
        scale={[5.5, 2.8, 4.5]}
        position={[0, 1.2, 0]}
        size={1.8}
        speed={0.35}
        opacity={0.6}
        color={accentHex}
      />
    </group>
  );
}

interface Props {
  sprite: ArcadeSprite;
  loadout: SpriteGearLoadout;
  onDeckOut?: () => void;
}

export default function HeroPedestalShowcase3D({ sprite, loadout, onDeckOut }: Props) {
  const [quality, setQuality] = useState<GfxQuality>('high');
  const [audio, setAudio] = useState<AudioPrefs>({ sfxEnabled: true, musicEnabled: true, masterVolume: 0.72 });

  useEffect(() => {
    setQuality(readGfxQuality());
    setAudio(readAudioPrefs());
    const syncAudio = () => setAudio(readAudioPrefs());
    window.addEventListener(AUDIO_EVENT, syncAudio);
    return () => window.removeEventListener(AUDIO_EVENT, syncAudio);
  }, []);

  const accentHex =
    sprite.rarity === 'mythic'
      ? '#f43f5e'
      : sprite.rarity === 'legendary'
        ? '#fbbf24'
        : sprite.rarity === 'epic'
          ? '#d946ef'
          : '#22d3ee';

  function handleToggleQuality() {
    const next: GfxQuality = quality === 'high' ? 'low' : 'high';
    setQuality(saveGfxQuality(next));
    playSfx('ui_click');
  }

  function handleToggleAudio() {
    const next = toggleSfxEnabled();
    setAudio(next);
    if (next.sfxEnabled) playSfx('ui_equip');
  }

  return (
    <div className="relative h-[260px] w-full overflow-hidden rounded-3xl border border-cyan-400/25 bg-[#070615] shadow-[0_0_45px_rgba(34,211,238,0.14)] sm:h-[300px]">
      <Hd2dStageShell
        cameraPosition={[0, 1.95, 4.15]}
        cameraFov={34}
        quality={quality}
        bloomIntensity={0.7}
      >
        <SciFiPedestalDeck accentHex={accentHex} />
        <HeroCutout3D
          sprite={sprite}
          loadout={loadout}
          position={[0, 0.02, 0]}
          scale={1.82}
          moving
          billboardY
          castShadow
          onClick={() => {
            playSfx('ui_equip');
            onDeckOut?.();
          }}
        />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI * 0.25}
          maxPolarAngle={Math.PI * 0.46}
          autoRotate
          autoRotateSpeed={0.55}
          target={[0, 0.75, 0]}
        />
      </Hd2dStageShell>

      {/* Top-Left HD-2D Live Badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-[#09081c]/85 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200 backdrop-blur-md">
          <Sparkles className="h-3 w-3 text-amber-300" />
          HD-2D 3D Stage · {sprite.name}
        </span>
      </div>

      {/* Top-Right Graphics + Audio Quick Controls */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleToggleQuality}
          className="rounded-xl border border-white/15 bg-[#09081c]/85 px-2.5 py-1 text-[10px] font-extrabold text-indigo-100 backdrop-blur-md transition hover:border-cyan-300/60"
        >
          GFX: {quality === 'high' ? 'HIGH · BLOOM' : 'LOW · ECO'}
        </button>
        <button
          type="button"
          onClick={handleToggleAudio}
          aria-label={audio.sfxEnabled ? 'Mute SFX' : 'Unmute SFX'}
          className="rounded-xl border border-white/15 bg-[#09081c]/85 p-1.5 text-cyan-200 backdrop-blur-md transition hover:border-cyan-300/60"
        >
          {audio.sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
        </button>
      </div>

      {/* Bottom Hint */}
      <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#09081c]/75 px-3 py-1 text-[10px] font-bold text-slate-300 backdrop-blur-md">
        Drag to orbit · Real 3D lighting &amp; shadow cutout
      </div>
    </div>
  );
}
