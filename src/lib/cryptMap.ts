import type { RectObstacle } from './hd2dActionKit';

export const CRYPT_W = 1040;
export const CRYPT_H = 620;
export const CRYPT_CX = CRYPT_W / 2; // 520
export const CRYPT_CY = CRYPT_H / 2; // 310
export const CRYPT_SCALE = 1 / 28; // ~37.1 x 22.1 world units

export type CryptRoomKind = 'entry' | 'combat' | 'cryo' | 'treasure' | 'medbay' | 'boss';
export type DoorDir = 'N' | 'S' | 'E' | 'W';

export interface CryptCryoVent {
  id: string;
  x: number;
  y: number;
  r: number;
}

export interface CryptCrystal {
  id: string;
  x: number;
  y: number;
  hp: number;
  hitFlash: number;
}

export interface CryptPod {
  id: string;
  x: number;
  y: number;
  hp: number;
  hitFlash: number;
}

export interface CryptInteractable {
  id: string;
  kind: 'chest' | 'cursed_shrine' | 'med_station';
  x: number;
  y: number;
  used: boolean;
}

export interface CryptRoomDef {
  id: number;
  gx: number; // grid x (0..3)
  gy: number; // grid y (0..2)
  kind: CryptRoomKind;
  label: string;
  doors: Partial<Record<DoorDir, number>>; // dir -> target room id
  cleared: boolean;
  visited: boolean;
  obstacles: RectObstacle[];
  cryoVents: CryptCryoVent[];
  crystals: CryptCrystal[];
  pods: CryptPod[];
  interactables: CryptInteractable[];
}

export const DOOR_POSITIONS: Record<DoorDir, { x: number; y: number; spawnX: number; spawnY: number }> = {
  N: { x: CRYPT_CX, y: 42, spawnX: CRYPT_CX, spawnY: CRYPT_H - 96 },
  S: { x: CRYPT_CX, y: CRYPT_H - 42, spawnX: CRYPT_CX, spawnY: 96 },
  W: { x: 42, y: CRYPT_CY, spawnX: CRYPT_W - 96, spawnY: CRYPT_CY },
  E: { x: CRYPT_W - 42, y: CRYPT_CY, spawnX: 96, spawnY: CRYPT_CY },
};

export interface CryptFloorBossSpec {
  kind: 'boss_cinder' | 'boss_cryo' | 'boss_void';
  name: string;
  subtitle: string;
  accent: string;
  hpBase: number;
}

export function getCryptBossForFloor(floor: number): CryptFloorBossSpec {
  const mod = ((floor - 1) % 3);
  if (mod === 0) {
    return {
      kind: 'boss_cinder',
      name: 'Cinder Warden',
      subtitle: 'Radial Solar Plasma Rings',
      accent: '#f97316',
      hpBase: 460 + floor * 150,
    };
  }
  if (mod === 1) {
    return {
      kind: 'boss_cryo',
      name: 'Cryo Archon',
      subtitle: 'Frost Nova & Drone Swarm',
      accent: '#22d3ee',
      hpBase: 540 + floor * 170,
    };
  }
  return {
    kind: 'boss_void',
    name: 'Void Sovereign',
    subtitle: 'Arcane Barrage & Rift Orbs',
    accent: '#c084fc',
    hpBase: 640 + floor * 200,
  };
}

/**
 * Generates a connected 6-room Reactor Crypt floor with deterministic RNG support:
 *   [0 Entry] -> [1 Combat] -> [2 Cryo] -> [5 Boss Sanctum]
 *                    |             |
 *              [3 Treasure]   [4 Med-Bay]
 */
export function generateCryptFloor(floor: number, rng: () => number): CryptRoomDef[] {
  const swapBranches = rng() > 0.5;
  const makePillars = (variant: number): RectObstacle[] => {
    if (variant === 0) {
      return [
        { x: 310, y: 205, w: 68, h: 68 },
        { x: 730, y: 205, w: 68, h: 68 },
        { x: 310, y: 415, w: 68, h: 68 },
        { x: 730, y: 415, w: 68, h: 68 },
      ];
    }
    if (variant === 1) {
      return [
        { x: 380, y: 310, w: 54, h: 145 },
        { x: 660, y: 310, w: 54, h: 145 },
      ];
    }
    return [
      { x: 520, y: 200, w: 150, h: 42 },
      { x: 520, y: 420, w: 150, h: 42 },
    ];
  };

  const rooms: CryptRoomDef[] = [
    {
      id: 0,
      gx: 0,
      gy: 1,
      kind: 'entry',
      label: `Floor ${floor} Airlock`,
      doors: { E: 1 },
      cleared: true,
      visited: true,
      obstacles: [],
      cryoVents: [],
      crystals: [],
      pods: [
        { id: `p0a-${floor}`, x: 240, y: 180, hp: 20, hitFlash: 0 },
        { id: `p0b-${floor}`, x: 240, y: 440, hp: 20, hitFlash: 0 },
      ],
      interactables: [],
    },
    {
      id: 1,
      gx: 1,
      gy: 1,
      kind: 'combat',
      label: 'Plasma Reactor Hall',
      doors: { W: 0, E: 2, [swapBranches ? 'S' : 'N']: 3 },
      cleared: false,
      visited: false,
      obstacles: makePillars(Math.floor(rng() * 3)),
      cryoVents: [],
      crystals: [
        { id: `c1a-${floor}`, x: 430, y: 220, hp: 16, hitFlash: 0 },
        { id: `c1b-${floor}`, x: 610, y: 400, hp: 16, hitFlash: 0 },
      ],
      pods: [
        { id: `p1a-${floor}`, x: 185, y: 140, hp: 20, hitFlash: 0 },
        { id: `p1b-${floor}`, x: 855, y: 480, hp: 20, hitFlash: 0 },
      ],
      interactables: [],
    },
    {
      id: 2,
      gx: 2,
      gy: 1,
      kind: 'cryo',
      label: 'Cryo Conduit Bay',
      doors: { W: 1, E: 5, [swapBranches ? 'N' : 'S']: 4 },
      cleared: false,
      visited: false,
      obstacles: makePillars((Math.floor(rng() * 2) + 1) % 3),
      cryoVents: [
        { id: `v2a-${floor}`, x: 350, y: 310, r: 96 },
        { id: `v2b-${floor}`, x: 690, y: 310, r: 96 },
      ],
      crystals: [
        { id: `c2a-${floor}`, x: 520, y: 170, hp: 16, hitFlash: 0 },
        { id: `c2b-${floor}`, x: 520, y: 450, hp: 16, hitFlash: 0 },
      ],
      pods: [{ id: `p2a-${floor}`, x: 840, y: 150, hp: 20, hitFlash: 0 }],
      interactables: [],
    },
    {
      id: 3,
      gx: 1,
      gy: swapBranches ? 2 : 0,
      kind: 'treasure',
      label: 'Relic Vault & Shrine',
      doors: { [swapBranches ? 'N' : 'S']: 1 },
      cleared: false,
      visited: false,
      obstacles: [
        { x: 300, y: 310, w: 58, h: 90 },
        { x: 740, y: 310, w: 58, h: 90 },
      ],
      cryoVents: [],
      crystals: [{ id: `c3a-${floor}`, x: 520, y: 200, hp: 16, hitFlash: 0 }],
      pods: [
        { id: `p3a-${floor}`, x: 220, y: 160, hp: 20, hitFlash: 0 },
        { id: `p3b-${floor}`, x: 820, y: 160, hp: 20, hitFlash: 0 },
      ],
      interactables: [
        { id: `chest-${floor}`, kind: 'chest', x: 430, y: 310, used: false },
        { id: `shrine-${floor}`, kind: 'cursed_shrine', x: 610, y: 310, used: false },
      ],
    },
    {
      id: 4,
      gx: 2,
      gy: swapBranches ? 0 : 2,
      kind: 'medbay',
      label: 'Nano Med-Bay Forge',
      doors: { [swapBranches ? 'S' : 'N']: 2 },
      cleared: true,
      visited: false,
      obstacles: [],
      cryoVents: [],
      crystals: [],
      pods: [
        { id: `p4a-${floor}`, x: 310, y: 210, hp: 20, hitFlash: 0 },
        { id: `p4b-${floor}`, x: 730, y: 210, hp: 20, hitFlash: 0 },
        { id: `p4c-${floor}`, x: 520, y: 455, hp: 20, hitFlash: 0 },
      ],
      interactables: [{ id: `med-${floor}`, kind: 'med_station', x: 520, y: 310, used: false }],
    },
    {
      id: 5,
      gx: 3,
      gy: 1,
      kind: 'boss',
      label: `${getCryptBossForFloor(floor).name} Sanctum`,
      doors: { W: 2 },
      cleared: false,
      visited: false,
      obstacles: [
        { x: 290, y: 190, w: 58, h: 58 },
        { x: 290, y: 430, w: 58, h: 58 },
        { x: 750, y: 190, w: 58, h: 58 },
        { x: 750, y: 430, w: 58, h: 58 },
      ],
      cryoVents: floor % 3 === 2 ? [{ id: `vb-${floor}`, x: 520, y: 310, r: 108 }] : [],
      crystals: [
        { id: `cb1-${floor}`, x: 520, y: 135, hp: 18, hitFlash: 0 },
        { id: `cb2-${floor}`, x: 520, y: 485, hp: 18, hitFlash: 0 },
      ],
      pods: [],
      interactables: [],
    },
  ];

  return rooms;
}
