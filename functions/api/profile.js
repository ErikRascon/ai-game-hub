const SYNC_CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const SPRITE_RE = /^[a-z0-9-]{0,40}$/;
const DATE_RE = /^(\d{4}-\d{2}-\d{2})?$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function generateSyncCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 8; i++) {
    if (i === 4) out += '-';
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

function sanitizeUnlocked(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 4000) break;
    if (!SPRITE_RE.test(k) || !k) continue;
    const n = Math.floor(Number(v) || 0);
    if (n > 0 && n <= 999) {
      clean[k] = n;
      count++;
    }
  }
  return clean;
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) {
    return json({ error: 'Cloud Save database unavailable' }, 503);
  }

  const url = new URL(request.url);
  const code = (url.searchParams.get('code') || '').trim().toUpperCase();
  if (!SYNC_CODE_RE.test(code)) {
    return json({ error: 'Invalid Sync Code format (expected XXXX-XXXX).' }, 400);
  }

  const row = await env.DB.prepare(
    `SELECT sync_code, tokens, unlocked_json, equipped_sprite_id, daily_streak, last_daily_claim, is_supporter, updated_at
     FROM player_profiles
     WHERE sync_code = ?`
  )
    .bind(code)
    .first();

  if (!row) {
    return json({ error: 'Sync Code not found. Check spelling or create a new Cloud Save.' }, 404);
  }

  let unlocked = {};
  try {
    unlocked = sanitizeUnlocked(JSON.parse(row.unlocked_json || '{}'));
  } catch {}

  return json({
    ok: true,
    profile: {
      syncCode: String(row.sync_code),
      tokens: Number(row.tokens || 0),
      unlocked,
      equippedSpriteId: String(row.equipped_sprite_id || ''),
      dailyStreak: Number(row.daily_streak || 0),
      lastDailyClaim: String(row.last_daily_claim || ''),
      isSupporter: Boolean(row.is_supporter),
      updatedAt: String(row.updated_at || ''),
    },
  });
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) {
    return json({ error: 'Cloud Save database unavailable' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  let code = String(body?.syncCode || '').trim().toUpperCase();
  if (!code) {
    code = generateSyncCode();
  } else if (!SYNC_CODE_RE.test(code)) {
    return json({ error: 'Invalid Sync Code format (expected XXXX-XXXX).' }, 400);
  }

  const tokens = Math.max(0, Math.min(50000, Math.floor(Number(body?.tokens) || 0)));
  const unlocked = sanitizeUnlocked(body?.unlocked);
  const equippedSpriteId = SPRITE_RE.test(String(body?.equippedSpriteId || ''))
    ? String(body?.equippedSpriteId || '')
    : '';
  const dailyStreak = Math.max(0, Math.min(3650, Math.floor(Number(body?.dailyStreak) || 0)));
  const rawClaim = String(body?.lastDailyClaim || '').trim();
  const lastDailyClaim = DATE_RE.test(rawClaim) ? rawClaim : '';

  // Server-authoritative is_supporter preservation (never client-writable)
  await env.DB.prepare(
    `INSERT INTO player_profiles (sync_code, tokens, unlocked_json, equipped_sprite_id, daily_streak, last_daily_claim, is_supporter, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'))
     ON CONFLICT(sync_code) DO UPDATE SET
       tokens = excluded.tokens,
       unlocked_json = excluded.unlocked_json,
       equipped_sprite_id = excluded.equipped_sprite_id,
       daily_streak = excluded.daily_streak,
       last_daily_claim = excluded.last_daily_claim,
       updated_at = datetime('now')`
  )
    .bind(
      code,
      tokens,
      JSON.stringify(unlocked),
      equippedSpriteId,
      dailyStreak,
      lastDailyClaim
    )
    .run();

  const saved = await env.DB.prepare(
    `SELECT is_supporter, updated_at FROM player_profiles WHERE sync_code = ?`
  )
    .bind(code)
    .first();

  return json({
    ok: true,
    syncCode: code,
    isSupporter: Boolean(saved?.is_supporter),
    updatedAt: String(saved?.updated_at || ''),
  });
}
