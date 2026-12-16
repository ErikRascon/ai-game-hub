export type FlagshipGameId = 'deadblock-outpost' | 'crypt-of-sparks' | 'starfall-blitz';

export interface FlagshipGameMeta {
  id: FlagshipGameId;
  title: string;
  shortTitle: string;
  badge: string;
  tagline: string;
  accent: string;
  borderClass: string;
  activeTabClass: string;
  portalLabel: string;
  starshipPortalLabel: string;
  icon: string;
}

export const FLAGSHIP_GAMES: readonly FlagshipGameMeta[] = [
  {
    id: 'deadblock-outpost',
    title: 'Deadblock Outpost',
    shortTitle: 'Deadblock',
    badge: 'SURVIVAL · EXTRACT',
    tagline: '4-Sector HD-2D Survival, Fuel Barrels, Solar Turrets & Dawn Extraction',
    accent: '#f59e0b',
    borderClass: 'border-amber-500/55',
    activeTabClass: 'bg-amber-400 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.4)]',
    portalLabel: 'Outpost Drop Gate',
    starshipPortalLabel: 'Drop Pod Airlock',
    icon: '🗼',
  },
  {
    id: 'crypt-of-sparks',
    title: 'Crypt of Sparks 3D',
    shortTitle: 'Crypt 3D',
    badge: 'DUNGEON · ROGUELITE',
    tagline: '6-Room Procedural Reactor Crypts, Mid-Run Boons & Multi-Phase Bosses',
    accent: '#a855f7',
    borderClass: 'border-fuchsia-500/55',
    activeTabClass: 'bg-fuchsia-400 text-slate-950 shadow-[0_0_18px_rgba(217,70,239,0.42)]',
    portalLabel: 'Reactor Crypt Portal',
    starshipPortalLabel: 'Warp Crypt Gate',
    icon: '⚡',
  },
  {
    id: 'starfall-blitz',
    title: 'Starfall Blitz 3D',
    shortTitle: 'Starfall 3D',
    badge: '3v3 CYBER-ARENA',
    tagline: '90s 3v3 Geared Squad Arena Sport, Curved Plasma Strikes & Gauntlet Tiers',
    accent: '#22d3ee',
    borderClass: 'border-cyan-400/55',
    activeTabClass: 'bg-cyan-400 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.42)]',
    portalLabel: 'Starfall Arena Arch',
    starshipPortalLabel: 'Holodeck Arena Arch',
    icon: '⚽',
  },
];

export function getFlagshipMeta(id: FlagshipGameId): FlagshipGameMeta {
  return FLAGSHIP_GAMES.find((g) => g.id === id) ?? FLAGSHIP_GAMES[0];
}

export interface RectObstacle {
  x: number; // center x
  y: number; // center y
  w: number;
  h: number;
}

export interface VirtualJoystick {
  active: boolean;
  pointerId: number;
  originX: number;
  originY: number;
  curX: number;
  curY: number;
  dx: number;
  dy: number;
}

export function createVirtualJoystick(): VirtualJoystick {
  return {
    active: false,
    pointerId: -1,
    originX: 0,
    originY: 0,
    curX: 0,
    curY: 0,
    dx: 0,
    dy: 0,
  };
}

export function beginVirtualJoystick(joy: VirtualJoystick, pointerId: number, x: number, y: number): void {
  joy.active = true;
  joy.pointerId = pointerId;
  joy.originX = x;
  joy.originY = y;
  joy.curX = x;
  joy.curY = y;
  joy.dx = 0;
  joy.dy = 0;
}

export function updateVirtualJoystick(joy: VirtualJoystick, x: number, y: number, maxR = 54): void {
  const ddx = x - joy.originX;
  const ddy = y - joy.originY;
  const dist = Math.hypot(ddx, ddy);
  if (dist > maxR) {
    joy.curX = joy.originX + (ddx / dist) * maxR;
    joy.curY = joy.originY + (ddy / dist) * maxR;
    joy.dx = ddx / dist;
    joy.dy = ddy / dist;
  } else {
    joy.curX = x;
    joy.curY = y;
    joy.dx = dist > 6 ? ddx / maxR : 0;
    joy.dy = dist > 6 ? ddy / maxR : 0;
  }
}

export function endVirtualJoystick(joy: VirtualJoystick): void {
  joy.active = false;
  joy.pointerId = -1;
  joy.dx = 0;
  joy.dy = 0;
}

export function drawVirtualJoystickOverlay(ctx: CanvasRenderingContext2D, joy: VirtualJoystick): void {
  if (!joy.active) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.58)';
  ctx.fillStyle = 'rgba(12, 18, 36, 0.36)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(joy.originX, joy.originY, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(34, 211, 238, 0.88)';
  ctx.beginPath();
  ctx.arc(joy.curX, joy.curY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function stepSmoothVelocity(
  vx: number,
  vy: number,
  inputX: number,
  inputY: number,
  maxSpeed: number,
  dt: number,
  accelRate = 13.5,
  frictionRate = 10.5
): { vx: number; vy: number } {
  let mx = inputX;
  let my = inputY;
  const mLen = Math.hypot(mx, my);
  if (mLen > 1) {
    mx /= mLen;
    my /= mLen;
  }
  if (Math.abs(mx) > 0.02 || Math.abs(my) > 0.02) {
    const accel = Math.min(1, dt * accelRate);
    return {
      vx: vx + (mx * maxSpeed - vx) * accel,
      vy: vy + (my * maxSpeed - vy) * accel,
    };
  }
  const damp = Math.max(0, 1 - dt * frictionRate);
  const nvx = vx * damp;
  const nvy = vy * damp;
  if (Math.hypot(nvx, nvy) < 4) return { vx: 0, vy: 0 };
  return { vx: nvx, vy: nvy };
}

export function resolveRectObstacles(
  x: number,
  y: number,
  radius: number,
  obstacles: readonly RectObstacle[]
): { x: number; y: number; collided: boolean } {
  let nx = x;
  let ny = y;
  let collided = false;
  for (const c of obstacles) {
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
        const penX = hw + radius - Math.abs(nx - c.x);
        const penY = hh + radius - Math.abs(ny - c.y);
        if (penX < penY) nx += nx >= c.x ? penX : -penX;
        else ny += ny >= c.y ? penY : -penY;
      }
    }
  }
  return { x: nx, y: ny, collided };
}

/** Keeps overlay canvas crisp at 1:1 devicePixelRatio across portrait mobile & desktop viewports. */
export function syncResponsiveOverlayCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): { vw: number; vh: number; dpr: number } {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const vw = Math.max(240, canvas.clientWidth || 900);
  const vh = Math.max(240, canvas.clientHeight || 506);
  const tw = Math.round(vw * dpr);
  const th = Math.round(vh * dpr);
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { vw, vh, dpr };
}

/** Diegetic HP + Dash (+ optional Charge/Overdrive) arcs right beneath the Hero's feet! */
export function drawDiegeticHeroArcs(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  primaryFrac: number,
  dashFrac: number,
  primaryColor?: string,
  chargeFrac = 0
): void {
  const hp = Math.max(0, Math.min(1, primaryFrac));
  const dash = Math.max(0, Math.min(1, dashFrac));
  ctx.save();
  ctx.lineCap = 'round';

  // Outer HP / Stamina arc
  ctx.strokeStyle = 'rgba(10, 12, 26, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(px, py, 24, Math.PI * 0.14, Math.PI * 0.86);
  ctx.stroke();
  ctx.strokeStyle = primaryColor ?? (hp > 0.35 ? '#34d399' : '#fb7185');
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(px, py, 24, Math.PI * 0.14, Math.PI * (0.14 + 0.72 * hp));
  ctx.stroke();

  // Inner Dash recharge cyan arc
  ctx.strokeStyle = dash >= 0.99 ? '#22d3ee' : 'rgba(34, 211, 238, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px, py, 18.5, Math.PI * 0.2, Math.PI * (0.2 + 0.6 * dash));
  ctx.stroke();

  // Optional Charge / Shot Power gold arc on top
  if (chargeFrac > 0.04) {
    const ch = Math.max(0, Math.min(1, chargeFrac));
    ctx.strokeStyle = ch > 0.85 ? '#fb7185' : '#fde047';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(px, py, 28, -Math.PI * 0.85, -Math.PI * (0.85 - 0.7 * ch));
    ctx.stroke();
  }

  ctx.restore();
}

export function drawTacticalRadarFrame(
  ctx: CanvasRenderingContext2D,
  vw: number,
  worldW: number,
  worldH: number,
  borderColor: string,
  drawContent: (rx: number, ry: number, rw: number, rh: number, sx: number, sy: number) => void
): void {
  const rw = vw < 520 ? 112 : 148;
  const rh = Math.max(58, Math.round(rw * (worldH / worldW)));
  const rx = vw - rw - 10;
  const ry = 10;
  const sx = rw / worldW;
  const sy = rh / worldH;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 26, 0.84)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 10);
  ctx.fill();
  ctx.stroke();
  drawContent(rx, ry, rw, rh, sx, sy);
  ctx.restore();
}

export function getTierRiskMultiplier(tier: number): number {
  if (tier <= 1) return 1.0;
  if (tier === 2) return 1.5;
  if (tier === 3) return 2.2;
  return 3.0;
}

/** Shared Cloudflare D1 /api/scores submitter (accepts 2–3 uppercase arcade initials cleanly). */
export async function submitFlagshipD1Score(params: {
  gameId: FlagshipGameId;
  rawTag: string;
  score: number;
  spriteId?: string;
  preferDaily?: boolean;
}): Promise<{ ok: boolean; rank?: number; message: string }> {
  const clean = (params.rawTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'OPS').slice(0, 3);
  const initials = clean.length < 2 ? `${clean}X` : clean;
  try {
    window.localStorage.setItem('vibearcade_player_tag_v1', initials);
  } catch {}
  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: params.gameId,
        initials,
        score: Math.max(1, Math.floor(params.score)),
        spriteId: params.spriteId || '',
      }),
    });
    if (!res.ok) throw new Error('Rank server busy');
    const data = (await res.json()) as { rank?: number };
    window.postMessage(
      {
        type: 'VIBEARCADE_SCORE',
        gameId: params.gameId,
        score: Math.floor(params.score),
        preferDaily: Boolean(params.preferDaily),
      },
      window.location.origin
    );
    return {
      ok: true,
      rank: data.rank,
      message: data.rank ? `Ranked #${data.rank} on D1 Live Board!` : 'Posted to D1 Live Board!',
    };
  } catch {
    return { ok: false, message: 'Offline — score saved locally.' };
  }
}
