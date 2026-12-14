import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Coins,
  Crown,
  Flame,
  Hammer,
  Pickaxe,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ECONOMY_EVENT,
  LOOT_BOX_META,
  SHARD_FORGE_COSTS,
  SHARD_PACK_OFFERS,
  SUPPLY_META,
  convertTokensToShards,
  equipGearOnSprite,
  forgeCrateFromShards,
  getShardKeyForTier,
  getSpriteLoadout,
  openLootBox,
  readEconomy,
  type ArcadeEconomyState,
  type LootBoxDropResult,
  type LootBoxTier,
} from '../lib/arcadeEconomy';
import {
  AUDIO_EVENT,
  playSfx,
  readAudioPrefs,
  toggleSfxEnabled,
} from '../lib/audioEngine';
import {
  GEAR_RARITY_META,
  drawArticulatedSpriteWithGear,
  drawGearShowcase,
  type GearRarity,
} from '../lib/spriteGear';
import { ARCADE_SPRITES, getSpriteById, getSpriteSvgDataUri } from '../lib/sprites';
import { readWallet, WALLET_EVENT, type VibeWallet } from '../lib/vibeTokens';
import SpriteAvatar from './SpriteAvatar';

interface Props {
  selectedTier: LootBoxTier;
  onSelectTier?: (tier: LootBoxTier) => void;
  compact?: boolean;
  onClose?: () => void;
}

type VaultStage = 'idle' | 'charging' | 'blasting' | 'revealed';

const TIER_COLORS: Record<LootBoxTier, { hex: number; css: string; ringHex: number; beamCss: string }> = {
  common: { hex: 0x22d3ee, css: '#22d3ee', ringHex: 0x38bdf8, beamCss: 'rgba(34, 211, 238, 0.55)' },
  rare: { hex: 0x3b82f6, css: '#3b82f6', ringHex: 0x60a5fa, beamCss: 'rgba(59, 130, 246, 0.65)' },
  holo_gold: { hex: 0xfbbf24, css: '#fbbf24', ringHex: 0xfde047, beamCss: 'rgba(251, 191, 36, 0.78)' },
};

const RARITY_BEAM: Record<GearRarity, { hex: number; css: string; glow: string }> = {
  common: { hex: 0x22d3ee, css: '#22d3ee', glow: 'rgba(34, 211, 238, 0.55)' },
  rare: { hex: 0x3b82f6, css: '#60a5fa', glow: 'rgba(59, 130, 246, 0.68)' },
  epic: { hex: 0xa855f7, css: '#c084fc', glow: 'rgba(168, 85, 247, 0.75)' },
  holo_gold: { hex: 0xfbbf24, css: '#fde047', glow: 'rgba(251, 191, 36, 0.88)' },
};

export default function VaultCrate3D({ selectedTier, onSelectTier, compact = false, onClose }: Props) {
  const [economy, setEconomy] = useState<ArcadeEconomyState | null>(null);
  const [wallet, setWallet] = useState<VibeWallet | null>(null);
  const [stage, setStage] = useState<VaultStage>('idle');
  const [drop, setDrop] = useState<LootBoxDropResult | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [equippedNow, setEquippedNow] = useState(false);
  const [muted, setMuted] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [webglFailed, setWebglFailed] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; shineX: number }>({ rx: 0, ry: 0, shineX: 50 });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gearRevealCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniSpriteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const revealTimeoutRef = useRef<number | null>(null);
  const openingLockRef = useRef<boolean>(false);

  const stageRef = useRef<VaultStage>('idle');
  const tierRef = useRef<LootBoxTier>(selectedTier);
  const chargeRef = useRef<number>(0);
  const holdingRef = useRef<boolean>(false);
  const autoChargeRef = useRef<boolean>(false);
  const blastTimeRef = useRef<number>(0);
  const revealColorRef = useRef<number>(TIER_COLORS[selectedTier].hex);
  const dragSpinRef = useRef<{ active: boolean; lastX: number; lastY: number; rotY: number; rotX: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
    rotY: 0.45,
    rotX: 0.22,
  });

  stageRef.current = stage;
  tierRef.current = selectedTier;

  // Sync wallet, economy & global audio prefs
  useEffect(() => {
    const sync = () => {
      setEconomy(readEconomy());
      setWallet(readWallet());
    };
    const syncAudio = () => {
      setMuted(!readAudioPrefs().sfxEnabled);
    };
    sync();
    syncAudio();
    window.addEventListener(ECONOMY_EVENT, sync);
    window.addEventListener(WALLET_EVENT, sync);
    window.addEventListener(AUDIO_EVENT, syncAudio);
    return () => {
      window.removeEventListener(ECONOMY_EVENT, sync);
      window.removeEventListener(WALLET_EVENT, sync);
      window.removeEventListener(AUDIO_EVENT, syncAudio);
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
        revealTimeoutRef.current = null;
      }
    };
  }, []);

  // Reset crate cleanly ONLY when the player really picks a different tier than the one just opened
  const dropTierRef = useRef<LootBoxTier | null>(null);
  dropTierRef.current = drop?.tier ?? null;
  useEffect(() => {
    if (stageRef.current === 'revealed' && dropTierRef.current !== selectedTier) {
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
        revealTimeoutRef.current = null;
      }
      openingLockRef.current = false;
      stageRef.current = 'idle';
      setStage('idle');
      setDrop(null);
      setEquippedNow(false);
      chargeRef.current = 0;
      blastTimeRef.current = 0;
    }
    revealColorRef.current = TIER_COLORS[selectedTier].hex;
  }, [selectedTier]);

  function triggerCrateExplosion() {
    // Synchronous guard prevents double-opening on 120Hz/144Hz monitors before React commits!
    if (openingLockRef.current || stageRef.current === 'blasting' || stageRef.current === 'revealed') return;
    openingLockRef.current = true;
    chargeRef.current = 0;
    holdingRef.current = false;
    autoChargeRef.current = false;

    const res = openLootBox(tierRef.current);
    setEconomy(res.economy);
    setWallet(readWallet());
    if (!res.ok) {
      openingLockRef.current = false;
      stageRef.current = 'idle';
      setStage('idle');
      setStatusMsg(`Forge a ${LOOT_BOX_META[tierRef.current].label} with Key Shards to crack it open!`);
      return;
    }

    const beamHex = res.gear ? RARITY_BEAM[res.gear.rarity].hex : TIER_COLORS[tierRef.current].hex;
    revealColorRef.current = beamHex;
    blastTimeRef.current = 0;
    stageRef.current = 'blasting';
    setDrop(res);
    setRevealSeq((n) => n + 1);
    setEquippedNow(false);
    setStatusMsg('');
    setStage('blasting');

    playSfx('loot_open', res.gear && (res.gear.rarity === 'epic' || res.gear.rarity === 'holo_gold') ? 1.15 : 1);

    if (revealTimeoutRef.current !== null) window.clearTimeout(revealTimeoutRef.current);
    revealTimeoutRef.current = window.setTimeout(() => {
      revealTimeoutRef.current = null;
      stageRef.current = 'revealed';
      setStage('revealed');
    }, 600);
  }

  const ready = Boolean(economy && wallet);

  // =========================================================================
  // CLIENT-ONLY THREE.JS 3D HOLOGRAPHIC VAULT ENGINE (ZERO SSR, 1 WEBGL CTX)
  // =========================================================================
  useEffect(() => {
    if (!ready || webglFailed) return;
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;
    let cleanupFns: Array<() => void> = [];

    import('three')
      .then((THREE) => {
        if (cancelled || !mountRef.current) return;
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
          const gl = renderer.getContext();
          if (!gl || gl.isContextLost()) {
            renderer.dispose();
            setWebglFailed(true);
            return;
          }
        } catch {
          setWebglFailed(true);
          return;
        }

        const w = Math.max(260, container.clientWidth || 640);
        const h = Math.max(220, container.clientHeight || 360);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
        camera.position.set(0, 1.35, 5.2);
        camera.lookAt(0, 0.25, 0);

        // Studio Rim & Core Lights
        const ambLight = new THREE.AmbientLight(0x8b93d6, 0.85);
        scene.add(ambLight);
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
        keyLight.position.set(4, 6, 5);
        scene.add(keyLight);
        const rimLight = new THREE.PointLight(0x22d3ee, 5.5, 14);
        rimLight.position.set(-3, 2.5, -2.5);
        scene.add(rimLight);
        const coreLight = new THREE.PointLight(0xfbbf24, 4.5, 10);
        coreLight.position.set(0, 0.4, 0.8);
        scene.add(coreLight);

        // Shared geometries & materials list for clean unmount disposal
        const disposables: Array<{ dispose: () => void }> = [];
        const track = <T extends { dispose: () => void }>(item: T): T => {
          disposables.push(item);
          return item;
        };

        // 1. NEON HOLOGRAPHIC PEDESTAL BASE
        const pedestalGroup = new THREE.Group();
        pedestalGroup.position.set(0, -1.25, 0);
        scene.add(pedestalGroup);

        const baseCyl = new THREE.Mesh(
          track(new THREE.CylinderGeometry(1.55, 1.82, 0.28, 36)),
          track(new THREE.MeshStandardMaterial({ color: 0x16123a, metalness: 0.72, roughness: 0.28 }))
        );
        pedestalGroup.add(baseCyl);

        const ringMat = track(
          new THREE.MeshBasicMaterial({ color: TIER_COLORS[tierRef.current].ringHex, transparent: true, opacity: 0.9 })
        );
        const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.65, 0.045, 12, 48)), ringMat);
        outerRing.rotation.x = Math.PI / 2;
        outerRing.position.y = 0.16;
        pedestalGroup.add(outerRing);

        const orbitRingMat = track(
          new THREE.MeshBasicMaterial({ color: TIER_COLORS[tierRef.current].hex, transparent: true, opacity: 0.55 })
        );
        const orbitRing1 = new THREE.Mesh(track(new THREE.TorusGeometry(1.92, 0.025, 10, 48)), orbitRingMat);
        orbitRing1.position.y = 1.45;
        pedestalGroup.add(orbitRing1);

        const orbitRing2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.48, 0.02, 10, 48)), orbitRingMat);
        orbitRing2.position.y = 1.45;
        pedestalGroup.add(orbitRing2);

        // 2. FACETED 3D SCI-FI LOOT CRATE (WITH DETACHABLE LID + 4 BLAST PANELS!)
        const crateGroup = new THREE.Group();
        crateGroup.position.set(0, 0.25, 0);
        scene.add(crateGroup);

        const hullMat = track(
          new THREE.MeshStandardMaterial({
            color: 0x1e194b,
            metalness: 0.65,
            roughness: 0.24,
          })
        );
        const seamMat = track(
          new THREE.MeshStandardMaterial({
            color: TIER_COLORS[tierRef.current].hex,
            emissive: TIER_COLORS[tierRef.current].hex,
            emissiveIntensity: 1.3,
            metalness: 0.4,
            roughness: 0.2,
          })
        );
        const coreCube = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.62, 1)), seamMat);
        crateGroup.add(coreCube);

        // 4 Blastable Side Armor Panels
        const panelGeo = track(new THREE.BoxGeometry(1.26, 1.15, 0.14));
        const panels: Array<{ mesh: InstanceType<typeof THREE.Mesh>; dir: [number, number, number] }> = [
          { mesh: new THREE.Mesh(panelGeo, hullMat), dir: [0, 0, 1] },
          { mesh: new THREE.Mesh(panelGeo, hullMat), dir: [0, 0, -1] },
          { mesh: new THREE.Mesh(panelGeo, hullMat), dir: [1, 0, 0] },
          { mesh: new THREE.Mesh(panelGeo, hullMat), dir: [-1, 0, 0] },
        ];
        panels.forEach((p, idx) => {
          p.mesh.position.set(p.dir[0] * 0.66, 0, p.dir[2] * 0.66);
          if (idx >= 2) p.mesh.rotation.y = Math.PI / 2;
          crateGroup.add(p.mesh);
        });

        // Glowing corner pillars & center lock emblem
        const pillarGeo = track(new THREE.BoxGeometry(0.18, 1.38, 0.18));
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const pil = new THREE.Mesh(pillarGeo, seamMat);
            pil.position.set(sx * 0.66, 0, sz * 0.66);
            crateGroup.add(pil);
          }
        }

        // Top Lid Mesh (blasts upward on open!)
        const lidMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.98, 0.24, 4)), hullMat);
        lidMesh.rotation.y = Math.PI / 4;
        lidMesh.position.set(0, 0.72, 0);
        crateGroup.add(lidMesh);

        // 3. RADIAL SHOCKWAVE + TOWERING VERTICAL RARITY LIGHT BEAM!
        const shockMat = track(
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, side: THREE.DoubleSide })
        );
        const shockRing = new THREE.Mesh(track(new THREE.RingGeometry(0.4, 0.75, 36)), shockMat);
        shockRing.rotation.x = -Math.PI / 2;
        shockRing.position.set(0, -1.05, 0);
        scene.add(shockRing);

        const beamMat = track(
          new THREE.MeshBasicMaterial({
            color: TIER_COLORS[tierRef.current].hex,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        const beamMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 1.35, 9, 28, 1, true)), beamMat);
        beamMesh.position.set(0, 3.2, 0);
        scene.add(beamMesh);

        // 4. VOLUMETRIC ENERGY SPARK PARTICLES
        const sparkCount = 96;
        const sparkPos = new Float32Array(sparkCount * 3);
        const sparkMeta: Array<{ ang: number; rad: number; y: number; spd: number }> = [];
        for (let i = 0; i < sparkCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 1.1 + Math.random() * 1.9;
          const y = -1.1 + Math.random() * 3.1;
          sparkMeta.push({ ang, rad, y, spd: 0.45 + Math.random() * 0.9 });
          sparkPos[i * 3] = Math.cos(ang) * rad;
          sparkPos[i * 3 + 1] = y;
          sparkPos[i * 3 + 2] = Math.sin(ang) * rad;
        }
        const sparkGeo = track(new THREE.BufferGeometry());
        sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
        const sparkMat = track(
          new THREE.PointsMaterial({ color: 0xfef08a, size: 0.085, transparent: true, opacity: 0.85 })
        );
        const sparks = new THREE.Points(sparkGeo, sparkMat);
        scene.add(sparks);

        const onResize = () => {
          if (!mountRef.current) return;
          const nw = Math.max(260, mountRef.current.clientWidth || 640);
          const nh = Math.max(220, mountRef.current.clientHeight || 360);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        };
        window.addEventListener('resize', onResize);

        let lastMs = performance.now();
        let elapsed = 0;
        let chargeToneTimer = 0;

        const animate = (now: number) => {
          if (cancelled) return;
          const dt = Math.min(0.05, (now - lastMs) / 1000);
          lastMs = now;
          elapsed += dt;

          const curStage = stageRef.current;
          const tierCol = TIER_COLORS[tierRef.current].hex;
          const activeHex = curStage === 'blasting' || curStage === 'revealed' ? revealColorRef.current : tierCol;

          ringMat.color.setHex(activeHex);
          orbitRingMat.color.setHex(activeHex);
          beamMat.color.setHex(activeHex);
          rimLight.color.setHex(activeHex);
          coreLight.color.setHex(activeHex);

          // Charge update (hold OR auto-charge click)
          if (curStage === 'charging' || holdingRef.current || autoChargeRef.current) {
            chargeRef.current = Math.min(1, chargeRef.current + dt * (autoChargeRef.current ? 1.25 : 0.92));
            chargeToneTimer -= dt;
            if (chargeToneTimer <= 0) {
              chargeToneTimer = 0.16;
              playSfx('loot_charge', 0.55 + chargeRef.current * 0.45);
            }
            if (chargeRef.current >= 1) {
              triggerCrateExplosion();
            }
          } else if (curStage === 'idle' && chargeRef.current > 0) {
            chargeRef.current = Math.max(0, chargeRef.current - dt * 1.4);
          }

          const ch = chargeRef.current;
          orbitRing1.rotation.x = elapsed * (0.7 + ch * 3.8);
          orbitRing1.rotation.y = elapsed * (0.55 + ch * 2.4);
          orbitRing2.rotation.z = -elapsed * (0.9 + ch * 4.2);
          orbitRing2.rotation.x = Math.PI * 0.35 + Math.sin(elapsed) * 0.25;

          if (curStage === 'idle' || curStage === 'charging') {
            crateGroup.visible = true;
            // Reset panel positions cleanly
            panels.forEach((p) => {
              p.mesh.position.set(p.dir[0] * (0.66 + ch * 0.09), 0, p.dir[2] * (0.66 + ch * 0.09));
              p.mesh.rotation.x = 0;
              p.mesh.rotation.z = 0;
            });
            lidMesh.position.set(0, 0.72 + ch * 0.18, 0);
            lidMesh.rotation.z = 0;

            if (!dragSpinRef.current.active) {
              dragSpinRef.current.rotY += dt * (0.62 + ch * 8.5);
              dragSpinRef.current.rotX += (0.22 - dragSpinRef.current.rotX) * dt * 3;
            }
            const shake = ch > 0.05 ? (Math.random() - 0.5) * 0.14 * ch : 0;
            crateGroup.position.set(shake, 0.25 + Math.sin(elapsed * 2.4) * 0.14 + ch * 0.15, shake * 0.5);
            crateGroup.rotation.set(dragSpinRef.current.rotX + shake, dragSpinRef.current.rotY, shake);
            crateGroup.scale.setScalar(1 + ch * 0.12);

            seamMat.color.setHex(ch > 0.6 ? 0xffffff : tierCol);
            seamMat.emissive.setHex(ch > 0.6 ? 0xfef08a : tierCol);
            seamMat.emissiveIntensity = 1.25 + ch * 4.2;
            beamMat.opacity = ch * 0.22;
            shockMat.opacity = 0;
            camera.position.set(0, 1.35, 5.2 - ch * 0.45);
            camera.lookAt(0, 0.25, 0);
          } else if (curStage === 'blasting') {
            blastTimeRef.current += dt;
            const bt = Math.min(1, blastTimeRef.current / 0.6);
            crateGroup.visible = bt < 0.92;
            panels.forEach((p) => {
              p.mesh.position.set(p.dir[0] * (0.7 + bt * 5.2), bt * 1.4, p.dir[2] * (0.7 + bt * 5.2));
              p.mesh.rotation.x += dt * 7;
              p.mesh.rotation.z += dt * 5;
            });
            lidMesh.position.set(0, 0.8 + bt * 6.5, 0);
            lidMesh.rotation.z += dt * 9;
            coreCube.scale.setScalar(Math.max(0.01, 1 - bt * 1.1));

            // Expanding shockwave + towering Light Pillar + camera micro-shake!
            shockRing.scale.setScalar(1 + bt * 5.5);
            shockMat.opacity = (1 - bt) * 0.85;
            beamMat.opacity = Math.min(0.62, bt * 1.4);
            const camShake = (1 - bt) * 0.16;
            camera.position.set((Math.random() - 0.5) * camShake, 1.35 + (Math.random() - 0.5) * camShake, 5.1);
            camera.lookAt(0, 0.35, 0);
          } else {
            // Stage 3: Revealed — open pedestal with glowing light pillar behind the levitating gear!
            crateGroup.visible = false;
            coreCube.scale.setScalar(1);
            shockMat.opacity = 0;
            beamMat.opacity = 0.28 + Math.sin(elapsed * 3.5) * 0.06;
            beamMesh.rotation.y = elapsed * 0.45;
            camera.position.set(0, 1.35, 5.2);
            camera.lookAt(0, 0.35, 0);
          }

          // Update volumetric sparks (inward vortex on charge, burst on open, rising motes on reveal!)
          const posAttr = sparkGeo.getAttribute('position');
          for (let i = 0; i < sparkCount; i++) {
            const m = sparkMeta[i];
            m.ang += dt * (m.spd + ch * 3.5);
            if (curStage === 'charging' || ch > 0.08) {
              m.rad = Math.max(0.25, m.rad - dt * (1.2 + ch * 1.8));
              if (m.rad <= 0.3) m.rad = 2.6;
            } else if (curStage === 'blasting') {
              m.rad += dt * 4.8;
            } else {
              m.y += dt * 0.55;
              if (m.y > 2.4) {
                m.y = -1.1;
                m.rad = 1.0 + Math.random() * 1.7;
              }
            }
            posAttr.setXYZ(i, Math.cos(m.ang) * m.rad, m.y, Math.sin(m.ang) * m.rad);
          }
          posAttr.needsUpdate = true;
          sparkMat.color.setHex(curStage === 'revealed' ? activeHex : 0xfef08a);

          renderer.render(scene, camera);
          rafId = window.requestAnimationFrame(animate);
        };

        rafId = window.requestAnimationFrame(animate);
        cleanupFns.push(() => {
          window.removeEventListener('resize', onResize);
          window.cancelAnimationFrame(rafId);
          disposables.forEach((d) => d.dispose());
          renderer.dispose();
          if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
        });
      })
      .catch(() => {
        if (!cancelled) setWebglFailed(true);
      });

    return () => {
      cancelled = true;
      cleanupFns.forEach((fn) => fn());
    };
  }, [webglFailed, ready]);

  // 2D Canvas Fallback if WebGL is unavailable
  useEffect(() => {
    if (!ready || !webglFailed) return;
    const canvas = fallbackCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const startMs = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 300;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const col = TIER_COLORS[tierRef.current].css;
      // Glowing pedestal + animated hex crate
      const g = ctx.createRadialGradient(w / 2, h * 0.56, 10, w / 2, h * 0.56, 130);
      g.addColorStop(0, `${col}66`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.74, 88, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (stageRef.current !== 'revealed') {
        const bob = Math.sin(elapsed * 3) * 8;
        ctx.fillStyle = '#1c1747';
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(w / 2 - 48, h * 0.42 - 48 + bob, 96, 96, 16);
        ctx.fill();
        ctx.stroke();
      }
      if (stageRef.current === 'charging' || autoChargeRef.current) {
        chargeRef.current = Math.min(1, chargeRef.current + 0.025);
        if (chargeRef.current >= 1) triggerCrateExplosion();
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [webglFailed, ready]);

  // Stage 3: Live Hovering Gear Levitation Canvas (drawGearShowcase!)
  useEffect(() => {
    if (stage !== 'revealed' || !drop?.gear) return;
    const canvas = gearRevealCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = compact ? 168 : 208;
    canvas.width = Math.round(sz * dpr);
    canvas.height = Math.round(sz * dpr);
    let raf = 0;
    const startMs = performance.now();
    const gear = drop.gear;
    const loop = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sz, sz);
      drawGearShowcase(ctx, gear, sz / 2, sz / 2, sz * 0.88, elapsed);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [stage, drop, revealSeq, compact]);

  // Mini live preview of active sprite wearing the newly unboxed gear!
  const activeSprite =
    getSpriteById(wallet?.equippedSpriteId) ??
    getSpriteById(Object.keys(wallet?.unlocked ?? {})[0]) ??
    ARCADE_SPRITES[0];

  useEffect(() => {
    if (stage !== 'revealed' || !drop?.gear) return;
    const canvas = miniSpriteCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = 64;
    canvas.width = Math.round(sz * dpr);
    canvas.height = Math.round(sz * dpr);

    const img = new Image();
    img.src = getSpriteSvgDataUri(activeSprite);
    const baseLoadout = economy ? getSpriteLoadout(activeSprite.id, economy) : {};
    const previewLoadout = { ...baseLoadout, [drop.gear.slot]: drop.gear.id };

    let raf = 0;
    const startMs = performance.now();
    const loop = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sz, sz);
      drawArticulatedSpriteWithGear(ctx, activeSprite, img, {
        x: sz / 2,
        y: sz - 6,
        size: 46,
        facing: 1,
        elapsed,
        dancing: true,
        happyEyes: true,
        loadout: previewLoadout,
      });
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [stage, drop, activeSprite, economy]);

  if (!economy || !wallet) return null;

  const meta = LOOT_BOX_META[selectedTier];
  const ownedOfTier = economy.lootBoxes[selectedTier] || 0;
  const revealRarity = drop?.gear?.rarity ?? 'rare';
  const revealMeta = GEAR_RARITY_META[revealRarity];
  const revealBeam = RARITY_BEAM[revealRarity];

  function beginHoldCharge() {
    if (stage !== 'idle') return;
    if (ownedOfTier <= 0) {
      setStatusMsg(`Buy a ${meta.label} (${meta.cost}T) below first!`);
      return;
    }
    setStatusMsg('');
    holdingRef.current = true;
    autoChargeRef.current = false;
    setStage('charging');
  }

  function releaseHoldCharge() {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    // Quick tap smoothly completes auto-charge so single click feels ultra responsive!
    if (stageRef.current === 'charging') {
      autoChargeRef.current = true;
    }
  }

  function handleForgeOrTopUp(tier: LootBoxTier) {
    const econ = readEconomy();
    const shardKey = getShardKeyForTier(tier);
    const have = econ.keyShards[shardKey] || 0;
    const need = SHARD_FORGE_COSTS[tier];
    if (have >= need) {
      const res = forgeCrateFromShards(tier);
      setEconomy(res.economy);
      if (res.ok) {
        onSelectTier?.(tier);
        setStatusMsg(`Forged 1 ${LOOT_BOX_META[tier].label}!`);
        playSfx('ui_equip');
      }
      return;
    }
    const pack = SHARD_PACK_OFFERS[tier];
    const res = convertTokensToShards(tier);
    setWallet(res.wallet);
    setEconomy(res.economy);
    if (res.ok) {
      setStatusMsg(`+${res.shardsAdded} ${pack.label} forged!`);
      playSfx('ui_click');
    } else {
      setStatusMsg(res.reason || `Need ${pack.tokenCost}T`);
    }
  }

  function handleEquipNow() {
    if (!drop?.gear) return;
    const res = equipGearOnSprite(activeSprite.id, drop.gear.slot, drop.gear.id);
    setEconomy(res.economy);
    setEquippedNow(true);
    playSfx('ui_equip');
  }

  function handleOpenAnother() {
    if (revealTimeoutRef.current !== null) {
      window.clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
    openingLockRef.current = false;
    setDrop(null);
    setEquippedNow(false);
    chargeRef.current = 0;
    blastTimeRef.current = 0;
    if ((readEconomy().lootBoxes[selectedTier] || 0) > 0) {
      autoChargeRef.current = true;
      stageRef.current = 'charging';
      setStage('charging');
    } else {
      stageRef.current = 'idle';
      setStage('idle');
    }
  }

  function handleStagePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (stage === 'revealed') {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ rx: -ny * 22, ry: nx * 24, shineX: 50 + nx * 80 });
      return;
    }
    if (!dragSpinRef.current.active) return;
    const dx = e.clientX - dragSpinRef.current.lastX;
    const dy = e.clientY - dragSpinRef.current.lastY;
    dragSpinRef.current.lastX = e.clientX;
    dragSpinRef.current.lastY = e.clientY;
    dragSpinRef.current.rotY += dx * 0.014;
    dragSpinRef.current.rotX = Math.max(-0.6, Math.min(0.85, dragSpinRef.current.rotX + dy * 0.01));
  }

  return (
    <div className="relative flex flex-col">
      {/* 3D HOLOGRAPHIC PEDESTAL STAGE */}
      <div
        onPointerDown={(e) => {
          if (stage === 'idle') {
            dragSpinRef.current.active = true;
            dragSpinRef.current.lastX = e.clientX;
            dragSpinRef.current.lastY = e.clientY;
          }
        }}
        onPointerMove={handleStagePointerMove}
        onPointerUp={() => {
          dragSpinRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragSpinRef.current.active = false;
          setTilt({ rx: 0, ry: 0, shineX: 50 });
        }}
        className={`relative w-full overflow-hidden bg-[radial-gradient(ellipse_at_center,_rgba(49,46,129,0.52)_0%,_rgba(12,9,32,0.96)_72%)] ${
          compact ? 'h-[280px] sm:h-[320px]' : 'h-[340px] sm:h-[400px]'
        } select-none ${stage === 'idle' ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        {/* Top-Right Mute Button */}
        <button
          type="button"
          onClick={() => {
            const next = toggleSfxEnabled();
            setMuted(!next.sfxEnabled);
            if (next.sfxEnabled) playSfx('ui_click');
          }}
          aria-label={muted ? 'Unmute Vault SFX' : 'Mute Vault SFX'}
          className="absolute right-3 top-3 z-20 rounded-xl border border-white/15 bg-[#120e32]/75 p-2 text-indigo-100 backdrop-blur-md transition hover:border-cyan-300/60"
        >
          {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
        </button>

        {/* Three.js WebGL Mount OR 2D Canvas Fallback */}
        {webglFailed ? (
          <canvas ref={fallbackCanvasRef} className="block h-full w-full" />
        ) : (
          <div ref={mountRef} className="h-full w-full" />
        )}

        {/* Stage 3: Rotating God-Rays + Levitating 3D-Tilt Gear Showcase! */}
        {stage === 'revealed' && drop?.gear && (
          <motion.div
            key={`${drop.gear.id}-${revealSeq}`}
            initial={{ scale: 0.42, y: 38, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center"
          >
            {/* Rotating Light Pillar God-Rays */}
            <div
              className="absolute h-64 w-64 animate-[spin_14s_linear_infinite] rounded-full opacity-55 blur-xl"
              style={{
                background: `conic-gradient(from 0deg, transparent, ${revealBeam.css}, transparent, ${revealBeam.css}, transparent)`,
              }}
            />
            <div
              className="relative flex items-center justify-center transition-transform duration-150 ease-out"
              style={{
                transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              {/* Holographic Foil Glint Ring */}
              <div
                className="absolute inset-2 rounded-full opacity-45 blur-md"
                style={{
                  background: `radial-gradient(circle at ${tilt.shineX}% 30%, #ffffff, ${revealBeam.glow} 55%, transparent 75%)`,
                }}
              />
              <canvas
                key={`gear-cvs-${drop.gear.id}-${revealSeq}`}
                ref={gearRevealCanvasRef}
                style={{ width: compact ? 168 : 208, height: compact ? 168 : 208 }}
                className="relative z-10 drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
              />
            </div>
            <div className="relative z-10 -mt-1 rounded-full border border-white/20 bg-[#0b0822]/85 px-3 py-0.5 text-[10.5px] font-extrabold tracking-wide text-white shadow-lg backdrop-blur-md">
              {drop.gear.name} · <span className="uppercase text-cyan-300">{drop.gear.slot}</span>
            </div>
          </motion.div>
        )}

        {/* Idle / Charging CTA Dock Floating Over Pedestal Bottom */}
        {stage !== 'revealed' && (
          <div className="absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4">
            {statusMsg && (
              <span className="rounded-full border border-amber-300/50 bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-100 backdrop-blur-md">
                {statusMsg}
              </span>
            )}
            {ownedOfTier > 0 ? (
              <button
                type="button"
                onPointerDown={beginHoldCharge}
                onPointerUp={releaseHoldCharge}
                onPointerLeave={releaseHoldCharge}
                onClick={() => {
                  if (stageRef.current === 'idle') {
                    setStatusMsg('');
                    autoChargeRef.current = true;
                    setStage('charging');
                  }
                }}
                disabled={stage === 'blasting'}
                className="btn-arcade btn-arcade-gold rounded-2xl px-7 py-3 text-sm shadow-[0_0_32px_rgba(251,191,36,0.45)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {stage === 'blasting'
                    ? 'UNLEASHING...'
                    : stage === 'charging'
                      ? 'CHARGING VAULT...'
                      : `Open ${meta.label} (${ownedOfTier})`}
                </span>
              </button>
            ) : (() => {
              const shardKey = getShardKeyForTier(selectedTier);
              const haveShards = economy?.keyShards[shardKey] ?? 0;
              const needShards = SHARD_FORGE_COSTS[selectedTier];
              const canForge = haveShards >= needShards;
              const pack = SHARD_PACK_OFFERS[selectedTier];
              return (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#0c0922]/85 px-3 py-1 text-[11px] font-extrabold text-cyan-200 backdrop-blur-md">
                    <span className="tabular-nums">
                      Key Shards: {haveShards} / {needShards}
                    </span>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all"
                        style={{ width: `${Math.min(100, Math.round((haveShards / needShards) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleForgeOrTopUp(selectedTier)}
                      className={`btn-arcade rounded-2xl px-5 py-2.5 text-xs shadow-xl sm:text-sm ${
                        canForge ? 'btn-arcade-mint' : 'btn-arcade-cyan'
                      }`}
                    >
                      {canForge ? (
                        <>
                          <Hammer className="h-4 w-4" aria-hidden="true" />
                          <span>Forge {meta.label} ({needShards} Shards)!</span>
                        </>
                      ) : (
                        <>
                          <Coins className="h-4 w-4" aria-hidden="true" />
                          <span>+{pack.shards} Shards · {pack.tokenCost}T</span>
                        </>
                      )}
                    </button>
                    <a
                      href="/play"
                      className="inline-flex items-center gap-1 rounded-2xl border border-amber-300/45 bg-amber-500/15 px-4 py-2.5 text-xs font-extrabold text-amber-100 backdrop-blur-md transition hover:bg-amber-500/25"
                    >
                      <span>Earn in Outpost</span>
                    </a>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* STAGE 3 RAZOR-CLEAN REVEAL BAR */}
      {stage === 'revealed' && drop && (
        <div className="border-t border-white/15 bg-[#120e32]/96 px-4 py-3.5 backdrop-blur-xl sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Mini Equipped Sprite Preview + Item Title + Rarity/Boss Badges + Stat Chips */}
            <div className="flex items-center gap-3">
              {drop.gear && (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/35 bg-[#1b164b]">
                  <canvas ref={miniSpriteCanvasRef} style={{ width: 64, height: 64 }} />
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {drop.gear && (
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${revealMeta.badgeClass}`}>
                      {revealMeta.label}
                    </span>
                  )}
                  {drop.gear?.bossDrop && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/70 bg-rose-500/25 px-2 py-0.5 text-[10px] font-extrabold uppercase text-rose-100">
                      <Crown className="h-3 w-3 text-amber-300" /> BOSS DROP
                    </span>
                  )}
                  {drop.gear && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-200">
                      {drop.gear.slot}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 font-display text-lg font-extrabold text-white">
                  {drop.gear ? drop.gear.name : 'Vault Jackpot'}
                </div>

                {/* Compact Stat Chips + Bonus Drops */}
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                  {drop.gear && drop.gear.perks.warmth > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-orange-500/20 px-2 py-0.5 text-orange-200">
                      <Flame className="h-3 w-3" />+{drop.gear.perks.warmth}
                    </span>
                  )}
                  {drop.gear && drop.gear.perks.defense > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-cyan-500/20 px-2 py-0.5 text-cyan-200">
                      <Shield className="h-3 w-3" />+{drop.gear.perks.defense}
                    </span>
                  )}
                  {drop.gear && drop.gear.perks.speedPct > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                      <Zap className="h-3 w-3" />+{drop.gear.perks.speedPct}%
                    </span>
                  )}
                  {drop.gear && drop.gear.perks.miningPct > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-500/20 px-2 py-0.5 text-amber-200">
                      <Pickaxe className="h-3 w-3" />+{drop.gear.perks.miningPct}%
                    </span>
                  )}
                  <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-400/15 px-2 py-0.5 text-amber-200">
                    +{drop.bonusTokens + (drop.dupeRefundTokens ?? 0)}T
                  </span>
                  {drop.isDuplicateGear && (
                    <span className="rounded-lg border border-fuchsia-400/45 bg-fuchsia-500/15 px-2 py-0.5 text-fuchsia-200">
                      +1 Spare (Salvage in Armory)
                    </span>
                  )}
                  {drop.supplies.map((s) => (
                    <span key={s.id} className="rounded-lg bg-white/10 px-2 py-0.5 text-indigo-100">
                      {SUPPLY_META[s.id].icon}+{s.qty}
                    </span>
                  ))}
                  {drop.bonusSprite && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-pink-400/50 bg-pink-500/20 px-2 py-0.5 text-pink-100">
                      <SpriteAvatar sprite={drop.bonusSprite} className="h-4 w-4" animate={false} />
                      <span>{drop.bonusSprite.name}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Instant Equip Now + Open Another */}
            <div className="flex flex-wrap items-center gap-2">
              {drop.gear && !drop.isDuplicateGear && (
                <button
                  type="button"
                  onClick={handleEquipNow}
                  disabled={equippedNow}
                  className="btn-arcade btn-arcade-mint rounded-xl px-4 py-2 text-xs"
                >
                  {equippedNow ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Equipped</span>
                    </>
                  ) : (
                    <span>Equip Now</span>
                  )}
                </button>
              )}
              {ownedOfTier > 0 ? (
                <button
                  type="button"
                  onClick={handleOpenAnother}
                  className="btn-arcade btn-arcade-gold rounded-xl px-4 py-2 text-xs"
                >
                  Open Another ({ownedOfTier})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (revealTimeoutRef.current !== null) {
                      window.clearTimeout(revealTimeoutRef.current);
                      revealTimeoutRef.current = null;
                    }
                    openingLockRef.current = false;
                    stageRef.current = 'idle';
                    setDrop(null);
                    setStage('idle');
                    chargeRef.current = 0;
                  }}
                  className="btn-arcade btn-arcade-indigo rounded-xl px-4 py-2 text-xs"
                >
                  Reset Vault
                </button>
              )}
              {onClose && (
                <button type="button" onClick={onClose} className="btn-arcade btn-arcade-indigo rounded-xl px-3.5 py-2 text-xs">
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
