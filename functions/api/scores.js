const ALLOWED_GAMES = new Set([
  'crypt-of-sparks',
  'deadblock-outpost',
  'starfall-blitz',
  'crt-overload',
  'turf-blitz',
  'stacker-tower',
  'neon-claw',
  'coin-dozer',
  'vibe-jokers',
  'prism-blocks',
  'neon-turf',
  'pulse-dash',
  'ricochet-swarm',
  'viper-orbit',
  'vibe-defense',
  'drift-circuit',
  'vibe-beatbox',
  'neon-survivors',
  'neon-drop-merge',
  'neon-dodge',
  'neon-pulse-dodger',
  'gridpulse-daily',
  'vibeforge-idle',
  'cryptdeck-mini',
]);

const MAX_SCORE_BY_GAME = {
  'crypt-of-sparks': 10000000,
  'deadblock-outpost': 10000000,
  'starfall-blitz': 10000000,
  'crt-overload': 5000000,
  'turf-blitz': 5000000,
  'stacker-tower': 500000,
  'neon-claw': 500000,
  'coin-dozer': 5000000,
  'vibe-jokers': 50000000,
  'prism-blocks': 10000000,
  'neon-turf': 500000,
  'pulse-dash': 500000,
  'ricochet-swarm': 10000000,
  'viper-orbit': 5000000,
  'vibe-defense': 5000000,
  'drift-circuit': 1000000,
  'vibe-beatbox': 1000000,
  'neon-survivors': 5000000,
  'neon-drop-merge': 500000,
  'neon-dodge': 500000,
  'neon-pulse-dodger': 500000,
  'gridpulse-daily': 100000,
  'vibeforge-idle': 1000000000,
  'cryptdeck-mini': 100000,
};

const BLOCKED_INITIALS = new Set([
  'ASS', 'FUK', 'FUC', 'SHT', 'DIK', 'COK', 'CUM', 'FAG', 'NIG', 'KYS', 'SEX', 'TIT', 'BCH', 'CNT',
]);

const INITIALS_RE = /^[A-Z0-9]{2,3}$/;
const SPRITE_RE = /^[a-z0-9-]{0,40}$/;
const SYNC_CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getUtcDayKey(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) {
    return json({ entries: [], scope: 'all', dayKey: getUtcDayKey() });
  }

  const url = new URL(request.url);
  const gameId = (url.searchParams.get('gameId') || '').trim();
  const rawScope = url.searchParams.get('scope');
  const scope = rawScope === 'daily' ? 'daily' : rawScope === 'weekly' ? 'weekly' : 'all';

  if (!ALLOWED_GAMES.has(gameId)) {
    return json({ error: 'Invalid or unsupported gameId' }, 400);
  }

  const dayKey = getUtcDayKey(0);
  const weekStartKey = getUtcDayKey(-6);

  let query;
  if (scope === 'daily') {
    query = env.DB.prepare(
      `SELECT id, initials, score, sprite_id AS spriteId, is_supporter AS isSupporter, created_at AS createdAt
       FROM game_scores
       WHERE game_id = ? AND day_key = ?
       ORDER BY score DESC, created_at ASC
       LIMIT 10`
    ).bind(gameId, dayKey);
  } else if (scope === 'weekly') {
    query = env.DB.prepare(
      `SELECT id, initials, score, sprite_id AS spriteId, is_supporter AS isSupporter, created_at AS createdAt
       FROM game_scores
       WHERE game_id = ? AND day_key >= ?
       ORDER BY score DESC, created_at ASC
       LIMIT 10`
    ).bind(gameId, weekStartKey);
  } else {
    query = env.DB.prepare(
      `SELECT id, initials, score, sprite_id AS spriteId, is_supporter AS isSupporter, created_at AS createdAt
       FROM game_scores
       WHERE game_id = ?
       ORDER BY score DESC, created_at ASC
       LIMIT 10`
    ).bind(gameId);
  }

  const { results } = await query.all();

  return json({
    gameId,
    scope,
    dayKey,
    weekStartKey,
    entries: (results || []).map((r) => ({
      id: Number(r.id),
      initials: String(r.initials || 'PLY'),
      score: Number(r.score || 0),
      spriteId: String(r.spriteId || ''),
      isSupporter: Boolean(r.isSupporter),
      createdAt: String(r.createdAt || ''),
    })),
  });
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) {
    return json({ error: 'Leaderboard database unavailable' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const gameId = String(body?.gameId || '').trim();
  if (!ALLOWED_GAMES.has(gameId)) {
    return json({ error: 'Unsupported game for leaderboard' }, 400);
  }

  const initials = String(body?.initials || body?.tag || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);

  if (!INITIALS_RE.test(initials) || BLOCKED_INITIALS.has(initials)) {
    return json({ error: 'Please enter 2-3 clean arcade initials (A-Z, 0-9).' }, 400);
  }

  const rawScore = Number(body?.score);
  const maxAllowed = MAX_SCORE_BY_GAME[gameId] || 1000000;
  if (!Number.isFinite(rawScore) || rawScore <= 0 || rawScore > maxAllowed) {
    return json({ error: 'Score out of valid range.' }, 400);
  }
  const score = Math.floor(rawScore);

  const spriteId = String(body?.spriteId || '').trim().toLowerCase();
  const safeSpriteId = SPRITE_RE.test(spriteId) ? spriteId : '';
  const syncCode = String(body?.syncCode || '').trim().toUpperCase();
  const dayKey = getUtcDayKey(0);

  let isSupporter = 0;
  if (SYNC_CODE_RE.test(syncCode)) {
    const prof = await env.DB.prepare(
      'SELECT is_supporter FROM player_profiles WHERE sync_code = ?'
    )
      .bind(syncCode)
      .first()
      .catch(() => null);
    if (prof?.is_supporter) isSupporter = 1;
  }

  await env.DB.prepare(
    `INSERT INTO game_scores (game_id, initials, score, sprite_id, day_key, is_supporter)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(gameId, initials, score, safeSpriteId, dayKey, isSupporter)
    .run();

  const rankRow = await env.DB.prepare(
    `SELECT COUNT(*) + 1 AS rank
     FROM game_scores
     WHERE game_id = ? AND score > ?`
  )
    .bind(gameId, score)
    .first();

  return json({
    ok: true,
    gameId,
    initials,
    score,
    rank: Number(rankRow?.rank || 1),
    isSupporter: Boolean(isSupporter),
    dayKey,
  });
}
