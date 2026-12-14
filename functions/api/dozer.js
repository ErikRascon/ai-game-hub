const BOARD_ID = 'main';
const REFILL_INTERVAL_SEC = 600; // Auto-refresh fresh loot every 10 minutes
const MAX_ITEMS = 68;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function makeFreshItems(seedOffset = 0) {
  const items = [];
  let seq = Date.now() + seedOffset;
  const nextId = () => `i_${(seq++).toString(36)}`;

  // 1. Place 1 gleaming MEGA Prize Box (+35T) right near mid-front
  items.push({
    id: nextId(),
    nx: 0.48 + (Math.random() - 0.5) * 0.16,
    ny: 0.62 + Math.random() * 0.12,
    kind: 'mega',
    val: 35,
  });

  // 2. Place 4 glowing '?' Mystery Boxes (+18T) spread across mid & front
  for (let i = 0; i < 4; i++) {
    items.push({
      id: nextId(),
      nx: 0.16 + i * 0.22 + (Math.random() - 0.5) * 0.08,
      ny: 0.42 + (i % 2) * 0.26 + Math.random() * 0.1,
      kind: 'box',
      val: 18,
    });
  }

  // 3. Place 4 Gold Bars (+10T) & 5 Cyan Gems (+6T)
  for (let i = 0; i < 4; i++) {
    items.push({
      id: nextId(),
      nx: 0.14 + Math.random() * 0.72,
      ny: 0.34 + Math.random() * 0.48,
      kind: 'bar',
      val: 10,
    });
  }
  for (let i = 0; i < 5; i++) {
    items.push({
      id: nextId(),
      nx: 0.12 + Math.random() * 0.76,
      ny: 0.3 + Math.random() * 0.54,
      kind: 'gem',
      val: 6,
    });
  }

  // 4. Fill with 32 shiny Vibe Tokens (+1T each) creating juicy chain-reaction stacks!
  for (let i = 0; i < 32; i++) {
    items.push({
      id: nextId(),
      nx: 0.1 + Math.random() * 0.8,
      ny: 0.24 + Math.random() * 0.66,
      kind: 'token',
      val: 1,
    });
  }
  return items;
}

function topUpIfLow(items) {
  const specials = items.filter((it) => it.kind !== 'token').length;
  const hasMega = items.some((it) => it.kind === 'mega');
  let changed = false;
  let seq = Date.now();
  const nextId = () => `r_${(seq++).toString(36)}`;

  if (!hasMega && items.length < MAX_ITEMS) {
    items.push({
      id: nextId(),
      nx: 0.35 + Math.random() * 0.3,
      ny: 0.28 + Math.random() * 0.12,
      kind: 'mega',
      val: 35,
    });
    changed = true;
  }

  if (specials < 6) {
    const needed = 6 - specials;
    for (let i = 0; i < needed && items.length < MAX_ITEMS; i++) {
      const roll = Math.random();
      const kind = roll < 0.4 ? 'box' : roll < 0.7 ? 'bar' : 'gem';
      const val = kind === 'box' ? 18 : kind === 'bar' ? 10 : 6;
      items.push({
        id: nextId(),
        nx: 0.14 + Math.random() * 0.72,
        ny: 0.25 + Math.random() * 0.18,
        kind,
        val,
      });
      changed = true;
    }
  }

  if (items.length < 30) {
    const addTokens = Math.min(14, MAX_ITEMS - items.length);
    for (let i = 0; i < addTokens; i++) {
      items.push({
        id: nextId(),
        nx: 0.12 + Math.random() * 0.76,
        ny: 0.24 + Math.random() * 0.28,
        kind: 'token',
        val: 1,
      });
      changed = true;
    }
  }

  return changed;
}

function sanitizeItems(raw) {
  if (!Array.isArray(raw)) return null;
  const ALLOWED = { token: 1, gem: 6, bar: 10, box: 18, mega: 35 };
  const clean = [];
  for (let i = 0; i < Math.min(raw.length, MAX_ITEMS); i++) {
    const it = raw[i];
    if (!it || typeof it !== 'object') continue;
    const kind = typeof it.kind === 'string' && Object.prototype.hasOwnProperty.call(ALLOWED, it.kind)
      ? it.kind
      : 'token';
    const nx = Number(it.nx);
    const ny = Number(it.ny);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
    clean.push({
      id: String(it.id || `c_${i}`).slice(0, 24),
      nx: Math.max(0.05, Math.min(0.95, Math.round(nx * 1000) / 1000)),
      ny: Math.max(0.14, Math.min(0.96, Math.round(ny * 1000) / 1000)),
      kind,
      val: ALLOWED[kind],
    });
  }
  return clean;
}

async function ensureTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS coin_dozer_state (
        id TEXT PRIMARY KEY,
        items_json TEXT NOT NULL,
        board_epoch INTEGER NOT NULL DEFAULT 1,
        total_drops INTEGER NOT NULL DEFAULT 0,
        refreshed_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    )
    .run();
}

async function loadOrInitBoard(db) {
  await ensureTable(db);
  const nowSec = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare('SELECT items_json, board_epoch, total_drops, refreshed_at, updated_at FROM coin_dozer_state WHERE id = ?')
    .bind(BOARD_ID)
    .first();

  if (!row) {
    const items = makeFreshItems();
    await db
      .prepare(
        'INSERT INTO coin_dozer_state (id, items_json, board_epoch, total_drops, refreshed_at, updated_at) VALUES (?, ?, 1, 0, ?, ?)'
      )
      .bind(BOARD_ID, JSON.stringify(items), nowSec, nowSec)
      .run();
    return {
      items,
      boardEpoch: 1,
      totalDrops: 0,
      refreshedAt: nowSec,
      updatedAt: nowSec,
    };
  }

  let items = [];
  try {
    items = sanitizeItems(JSON.parse(row.items_json)) || [];
  } catch {
    items = [];
  }

  let boardEpoch = Number(row.board_epoch) || 1;
  let refreshedAt = Number(row.refreshed_at) || nowSec;
  let updatedAt = Number(row.updated_at) || nowSec;
  const totalDrops = Number(row.total_drops) || 0;

  // Periodic fresh board refill so every visitor always finds exciting prizes!
  if (nowSec - refreshedAt >= REFILL_INTERVAL_SEC || items.length < 18) {
    items = makeFreshItems(boardEpoch);
    boardEpoch += 1;
    refreshedAt = nowSec;
    updatedAt = nowSec;
    await db
      .prepare(
        'UPDATE coin_dozer_state SET items_json = ?, board_epoch = ?, refreshed_at = ?, updated_at = ? WHERE id = ?'
      )
      .bind(JSON.stringify(items), boardEpoch, refreshedAt, updatedAt, BOARD_ID)
      .run();
  } else if (topUpIfLow(items)) {
    updatedAt = nowSec;
    await db
      .prepare('UPDATE coin_dozer_state SET items_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(items), updatedAt, BOARD_ID)
      .run();
  }

  return { items, boardEpoch, totalDrops, refreshedAt, updatedAt };
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json({
      items: makeFreshItems(),
      boardEpoch: 1,
      totalDrops: 0,
      nextRefillInSec: REFILL_INTERVAL_SEC,
      updatedAt: Math.floor(Date.now() / 1000),
      shared: false,
    });
  }
  try {
    const state = await loadOrInitBoard(env.DB);
    const nowSec = Math.floor(Date.now() / 1000);
    return json({
      items: state.items,
      boardEpoch: state.boardEpoch,
      totalDrops: state.totalDrops,
      nextRefillInSec: Math.max(0, REFILL_INTERVAL_SEC - (nowSec - state.refreshedAt)),
      updatedAt: state.updatedAt,
      shared: true,
    });
  } catch (err) {
    return json({ error: 'Could not load shared board' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return json({ ok: true, shared: false });
  }
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return json({ error: 'Invalid payload' }, 400);
    }

    const current = await loadOrInitBoard(env.DB);
    const clientEpoch = Number(body.boardEpoch) || current.boardEpoch;
    const nowSec = Math.floor(Date.now() / 1000);

    // If board refreshed while client was playing, return the fresh board instead of overwriting
    if (clientEpoch < current.boardEpoch) {
      return json({
        ok: true,
        refreshed: true,
        items: current.items,
        boardEpoch: current.boardEpoch,
        totalDrops: current.totalDrops,
        nextRefillInSec: Math.max(0, REFILL_INTERVAL_SEC - (nowSec - current.refreshedAt)),
        updatedAt: current.updatedAt,
      });
    }

    const cleanItems = sanitizeItems(body.items);
    if (!cleanItems) {
      return json({ error: 'Invalid items list' }, 400);
    }

    topUpIfLow(cleanItems);
    const dropsDelta = Math.max(0, Math.min(25, Math.floor(Number(body.dropsDelta) || 0)));
    const nextDrops = current.totalDrops + dropsDelta;

    await env.DB
      .prepare(
        'UPDATE coin_dozer_state SET items_json = ?, total_drops = ?, updated_at = ? WHERE id = ?'
      )
      .bind(JSON.stringify(cleanItems), nextDrops, nowSec, BOARD_ID)
      .run();

    return json({
      ok: true,
      items: cleanItems,
      boardEpoch: current.boardEpoch,
      totalDrops: nextDrops,
      nextRefillInSec: Math.max(0, REFILL_INTERVAL_SEC - (nowSec - current.refreshedAt)),
      updatedAt: nowSec,
    });
  } catch (err) {
    return json({ error: 'Failed to sync shared board' }, 500);
  }
}
