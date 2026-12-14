export const OUTPOST_W = 1560;
export const OUTPOST_H = 900;
export const OUTPOST_CX = OUTPOST_W / 2; // 780
export const OUTPOST_CY = OUTPOST_H / 2; // 450
export const OUTPOST_SCALE = 1 / 30; // 52 x 30 world units

export interface CoverObstacle {
  id: string;
  sector: 'subway' | 'highway' | 'solar';
  kind: 'bunker_wall' | 'truck' | 'ridge_wall';
  x: number; // center x
  y: number; // center y
  w: number; // full width
  h: number; // full depth
  height3d: number;
}

export interface OutpostSectorZone {
  id: 'plaza' | 'subway' | 'highway' | 'solar';
  label: string;
  x: number;
  y: number;
  accent: string;
}

export const OUTPOST_SECTORS: readonly OutpostSectorZone[] = [
  { id: 'plaza', label: 'CENTRAL PLAZA', x: OUTPOST_CX, y: OUTPOST_CY, accent: '#f59e0b' },
  { id: 'subway', label: 'NORTH SUBWAY RUIN', x: OUTPOST_CX, y: 140, accent: '#f43f5e' },
  { id: 'highway', label: 'WEST CONVOY HIGHWAY', x: 260, y: OUTPOST_CY, accent: '#fb923c' },
  { id: 'solar', label: 'EAST SOLAR RELAY', x: 1300, y: OUTPOST_CY, accent: '#22d3ee' },
];

export const OUTPOST_BUILD_PAD_COORDS: readonly [number, number][] = [
  [OUTPOST_CX - 122, OUTPOST_CY - 82],
  [OUTPOST_CX + 122, OUTPOST_CY - 82],
  [OUTPOST_CX - 154, OUTPOST_CY + 8],
  [OUTPOST_CX + 154, OUTPOST_CY + 8],
  [OUTPOST_CX - 110, OUTPOST_CY + 96],
  [OUTPOST_CX + 110, OUTPOST_CY + 96],
];

export const OUTPOST_EXTRACTION_BEACON = {
  x: OUTPOST_CX,
  y: OUTPOST_CY - 128,
} as const;

export const OUTPOST_COVER: readonly CoverObstacle[] = [
  // North Collapsed Subway / Bunker Ruin pillars & concrete walls
  { id: 'sub_w1', sector: 'subway', kind: 'bunker_wall', x: 615, y: 175, w: 120, h: 30, height3d: 1.5 },
  { id: 'sub_w2', sector: 'subway', kind: 'bunker_wall', x: 945, y: 175, w: 120, h: 30, height3d: 1.5 },
  { id: 'sub_w3', sector: 'subway', kind: 'bunker_wall', x: 780, y: 108, w: 88, h: 28, height3d: 1.35 },

  // West Abandoned Highway Convoy trucks
  { id: 'hwy_t1', sector: 'highway', kind: 'truck', x: 255, y: 295, w: 112, h: 46, height3d: 1.3 },
  { id: 'hwy_t2', sector: 'highway', kind: 'truck', x: 335, y: 565, w: 116, h: 46, height3d: 1.3 },
  { id: 'hwy_t3', sector: 'highway', kind: 'truck', x: 175, y: 695, w: 104, h: 44, height3d: 1.25 },

  // East Solar Relay & Turret Ridge cover barriers
  { id: 'sol_r1', sector: 'solar', kind: 'ridge_wall', x: 1215, y: 315, w: 34, h: 110, height3d: 1.25 },
  { id: 'sol_r2', sector: 'solar', kind: 'ridge_wall', x: 1215, y: 585, w: 34, h: 110, height3d: 1.25 },
];

export const OUTPOST_SUBWAY_VENTS: readonly [number, number][] = [
  [540, 82],
  [1020, 82],
];

export const OUTPOST_BARREL_SPOTS: readonly [number, number][] = [
  [210, 385],
  [380, 445],
  [270, 625],
  [650, 235],
  [920, 235],
  [1140, 450],
];

export const OUTPOST_SOLAR_NODE_COORDS: readonly [number, number][] = [
  [1325, 325],
  [1325, 575],
];

export const OUTPOST_LOOT_SPOTS: readonly { x: number; y: number; isCar: boolean; sector: string }[] = [
  // North Subway high-density scrap
  { x: 565, y: 125, isCar: false, sector: 'subway' },
  { x: 780, y: 64, isCar: false, sector: 'subway' },
  { x: 995, y: 125, isCar: false, sector: 'subway' },
  // West Convoy highway salvage
  { x: 155, y: 235, isCar: true, sector: 'highway' },
  { x: 245, y: 475, isCar: true, sector: 'highway' },
  { x: 375, y: 745, isCar: false, sector: 'highway' },
  // East Solar Relay salvage
  { x: 1385, y: 215, isCar: false, sector: 'solar' },
  { x: 1395, y: 455, isCar: true, sector: 'solar' },
  { x: 1365, y: 705, isCar: false, sector: 'solar' },
  // South Perimeter salvage
  { x: 645, y: 790, isCar: true, sector: 'plaza' },
  { x: 925, y: 790, isCar: false, sector: 'plaza' },
];

export function resolveCoverCollision(
  x: number,
  y: number,
  radius: number
): { x: number; y: number; collided: boolean } {
  let nx = x;
  let ny = y;
  let collided = false;
  for (const c of OUTPOST_COVER) {
    const hw = c.w * 0.5;
    const hh = c.h * 0.5;
    const closestX = Math.max(c.x - hw, Math.min(nx, c.x + hw));
    const closestY = Math.max(c.y - hh, Math.min(ny, c.y + hh));
    const dx = nx - closestX;
    const dy = ny - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < radius * radius) {
      collided = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        const push = radius - dist;
        nx += (dx / dist) * push;
        ny += (dy / dist) * push;
      } else {
        // Center fell inside AABB — push along shallowest axis
        const penX = hw + radius - Math.abs(nx - c.x);
        const penY = hh + radius - Math.abs(ny - c.y);
        if (penX < penY) nx += nx >= c.x ? penX : -penX;
        else ny += ny >= c.y ? penY : -penY;
      }
    }
  }
  return { x: nx, y: ny, collided };
}

export function getSectorNameAt(x: number, y: number): string {
  if (y < 235 && x > 430 && x < 1130) return 'North Subway Ruin';
  if (x < 460) return 'West Highway Convoy';
  if (x > 1100) return 'East Solar Relay';
  return 'Central Outpost Plaza';
}
